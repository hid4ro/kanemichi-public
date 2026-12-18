import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBackStack } from '../src/back-close';

// A session history that starts on its last entry. Deferred work and traversals run later, as in a browser,
// and a traversal lands only after the deferred work that was already waiting.
function browser(entries: { url: string; state: unknown }[] = [{ url: '/#now', state: null }]) {
  let index = entries.length - 1;
  let pop = () => {};
  const tasks: (() => void)[] = [];
  const traversals: (() => void)[] = [];
  const history = {
    get state() { return entries[index].state; },
    pushState(next: unknown, _unused: string, url?: string | URL | null) {
      entries.splice(index + 1);
      entries.push({ url: url ? String(url) : entries[index].url, state: next });
      index += 1;
    },
    replaceState(next: unknown, _unused: string, url?: string | URL | null) {
      entries[index] = { url: url ? String(url) : entries[index].url, state: next };
    },
    back() { traversals.push(() => { if (index) { index -= 1; pop(); } }); },
  };
  const settle = () => { while (tasks.length || traversals.length) (tasks.shift() ?? traversals.shift())!(); };
  const open = createBackStack({
    history, url: () => entries[index].url, onPop: handler => { pop = handler; }, defer: task => tasks.push(task),
  });
  // A dialog as React mounts it: closing it unmounts it, which unregisters it.
  function dialog(refuse = false) {
    const state = { open: true, closed: 0 };
    const unregister = open(() => {
      state.closed += 1;
      if (refuse) return;
      state.open = false;
      unregister();
    });
    return Object.assign(state, { button() { state.open = false; unregister(); } });
  }
  return {
    entries, history, settle, dialog, position: () => index,
    runDeferred() { while (tasks.length) tasks.shift()!(); },
    pressBack() { history.back(); settle(); },
  };
}

test('opening a dialog adds one entry at the same address, and back closes only the dialog', () => {
  const page = browser();
  page.settle();
  assert.equal(page.entries.length, 1);
  const sheet = page.dialog();
  page.settle();
  assert.deepEqual(page.entries.map(entry => entry.url), ['/#now', '/#now']);
  assert.equal(page.position(), 1);

  page.pressBack();
  assert.equal(sheet.open, false);
  assert.equal(sheet.closed, 1);
  assert.equal(page.position(), 0);
});

test('closing with the dialog button takes its entry out without closing anything else', () => {
  const page = browser();
  page.history.pushState(null, '', '/#plan');
  const first = page.dialog();
  page.settle();
  assert.equal(page.position(), 2);

  first.button();
  const second = page.dialog();
  page.settle();
  assert.equal(page.position(), 2, 'closing one dialog and opening another keeps the single entry');

  second.button();
  page.settle();
  assert.equal(page.position(), 1);
  assert.equal(second.closed, 0);

  page.pressBack();
  assert.equal(page.position(), 0, 'the next back goes to the previous tab');
  assert.equal(page.entries[page.position()].url, '/#now');
});

test('a dialog opened while the entry is being removed waits for it', () => {
  const page = browser();
  const first = page.dialog();
  page.settle();
  first.button();
  page.settle();
  assert.equal(page.position(), 0);

  const second = page.dialog();
  page.settle();
  second.button();
  page.runDeferred();
  const third = page.dialog();
  page.settle();
  assert.equal(page.entries.length, 2);
  assert.equal(page.position(), 1);
  page.pressBack();
  assert.equal(third.open, false);
  assert.equal(second.closed, 0);
  assert.equal(page.position(), 0);
});

test('with two dialogs open, back closes the top one and the other keeps an entry', () => {
  const page = browser();
  const below = page.dialog();
  const above = page.dialog();
  page.settle();
  assert.equal(page.entries.length, 2);

  page.pressBack();
  assert.deepEqual([below.open, above.open], [true, false]);
  assert.equal(page.position(), 1);

  page.pressBack();
  assert.equal(below.open, false);
  assert.equal(page.position(), 0);
});

test('a dialog that refuses to close keeps its entry', () => {
  const page = browser();
  const login = page.dialog(true);
  page.settle();
  page.pressBack();
  assert.equal(login.closed, 1);
  assert.equal(login.open, true);
  assert.equal(page.position(), 1);
});

test('the button keeps the address the dialog had when it closes', () => {
  const page = browser();
  const guide = page.dialog();
  page.settle();
  page.history.replaceState(page.history.state, '', '/#plan');
  guide.button();
  page.settle();
  assert.equal(page.position(), 0);
  assert.equal(page.entries[0].url, '/#plan');
});

test('a dialog entry left over after a reload is stepped out of', () => {
  const page = browser();
  page.dialog();
  page.settle();
  const reloaded = browser(structuredClone(page.entries));
  assert.equal(reloaded.position(), 1);
  reloaded.settle();
  assert.equal(reloaded.position(), 0);

  const sheet = reloaded.dialog();
  reloaded.settle();
  assert.equal(reloaded.position(), 1);
  reloaded.pressBack();
  assert.equal(sheet.open, false);
});
