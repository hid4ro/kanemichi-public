import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { setImmediate } from 'node:timers/promises';
import { test } from 'node:test';
import type { ReactElement } from 'react';
import type { AiTurn } from '../src/personal-ai-requests';

// Run the hooks without a DOM and control when a render commits relative to auth events.
const hookModule = 'data:text/javascript,' + encodeURIComponent(`
  const slots = [];
  let index = 0;
  let effects = [];
  export function render(hooks) {
    index = 0;
    return hooks();
  }
  export function commit() {
    for (const effect of effects.splice(0)) effect();
  }
  export function useState(initial) {
    const slot = index++;
    if (!(slot in slots)) slots[slot] = typeof initial === 'function' ? initial() : initial;
    return [slots[slot], value => { slots[slot] = value; }];
  }
  export function useRef(initial) {
    const slot = index++;
    return slots[slot] ??= { current: initial };
  }
  export function useEffect(effect, dependencies) {
    const slot = index++;
    const previous = slots[slot];
    if (!previous || dependencies.some((value, i) => !Object.is(value, previous[i]))) {
      slots[slot] = dependencies;
      effects.push(effect);
    }
  }
  export const useLayoutEffect = useEffect;
  export const useId = () => 'chat';
`);
const authModule = 'data:text/javascript,' + encodeURIComponent(`
  let authChanged;
  export const supabase = { auth: {
    onAuthStateChange(callback) { authChanged = callback; }
  } };
  export const onAuthStateChange = callback => supabase.auth.onAuthStateChange(callback);
  export const emit = id => authChanged(id === null ? null : { id });
  export const displayName = () => '';
  export const signInWith = () => {};
  export const downloadBackup = () => {};
  export const listBackups = () => {};
  export const signOut = () => {};
  export const uploadBackup = () => {};
`);

test('auth generations invalidate pending advice even before the account change commits', async t => {
  const loader = registerHooks({
    resolve(specifier, context, next) {
      if (specifier.endsWith('/lib/supabase')) return { url: authModule, shortCircuit: true };
      if (specifier === 'react' && /\/(DemoAuth|useMonthAdvice)\.tsx$/.test(context.parentURL ?? '')) {
        return { url: hookModule, shortCircuit: true };
      }
      return next(specifier, context);
    },
  });
  t.after(() => loader.deregister());

  const storage = { getItem: () => null, setItem() {}, removeItem() {} };
  for (const [key, value] of Object.entries({
    localStorage: storage, navigator: { onLine: true }, window: { confirm: () => true },
  })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else Reflect.deleteProperty(globalThis, key);
    });
  }

  const { useCloudAccount } = await import('../src/DemoAuth');
  const { useMonthAdvice } = await import('../src/hooks/useMonthAdvice');
  const { emit } = await import(authModule);
  const { render, commit } = await import(hookModule) as { render: <T>(hooks: () => T) => T; commit: () => void };
  const month = '2026/12';
  const draw = () => render(() => {
    const cloud = useCloudAccount({} as Parameters<typeof useCloudAccount>[0], () => {});
    const advice = useMonthAdvice(true, cloud, () => ({
      amounts: { month, income: 1000, payments: 500, balance: 500 }, expenses: [],
    }));
    return { cloud, advice };
  });
  const initial = draw();
  commit();
  assert.equal(initial.cloud.getAiAccount(), undefined);
  for (const [id, generation] of [[null, 1], ['A', 2], ['A', 2]] as const) {
    emit(id);
    assert.equal(initial.cloud.getAiAccount(), id);
    assert.equal(initial.cloud.getAiGeneration(), generation);
  }

  let resolveAnswer!: (response: Response) => void;
  const fetch = t.mock.method(globalThis, 'fetch', () => new Promise<Response>(resolve => { resolveAnswer = resolve; }));
  const answer = () => new Response('data: {"text":"Aへの回答"}\n');
  const props = () => (draw().advice.sheet as ReactElement<{ history: AiTurn[]; notice: string }>).props;
  for (const response of [answer(), new Response(null, { status: 503 })]) {
    const { cloud, advice } = draw();
    commit();
    const generation = cloud.getAiGeneration();
    advice.ask(month);
    assert.equal(draw().advice.pending, true);
    emit('B');
    emit('A');
    assert.equal(cloud.getAiAccount(), 'A');
    assert.equal(cloud.getAiGeneration(), generation + 2);
    resolveAnswer(response);
    await setImmediate();
    assert.deepEqual(props().history, []);
    assert.equal(props().notice, '');
    commit();
    assert.equal(draw().advice.sheet, '');
    assert.equal(draw().advice.pending, false);
  }

  draw().advice.ask(month);
  resolveAnswer(answer());
  await setImmediate();
  assert.deepEqual(props().history, [{ role: 'model', text: 'Aへの回答' }]);
  assert.equal(fetch.mock.callCount(), 3);
});
