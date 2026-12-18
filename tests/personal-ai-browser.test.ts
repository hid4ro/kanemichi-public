import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allowPersonalAi, setAiConsent, storedAiConsent, workersNo, workersYes } from '../src/ai-consent';
import { reconcile } from '../src/ledger-data';
import { reconciliationCandidates } from '../src/ledger-shared';
import { requestMonthAdvice, requestMonthlyMemo } from '../src/personal-ai-requests';

test('real-mode requests send only route inputs and anonymize advice and chat category totals', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async (url: string, _init?: RequestInit) =>
    Response.json(url.endsWith('/memo') ? { memo: '今月のメモ' } : { matches: [], additions: [] }));
  const amounts = { month: '2026/12', income: 1000, payments: 500, balance: 500 };
  const food = { id: 'card', category: 'food', memo: 'ショップ', amount: 100, date: '12/1' };
  const expenses = [food, { ...food, category: 'private-id', amount: 50 },
    { ...food, category: 'private-id', amount: 70 }, { ...food, category: 'other-private-id', amount: 25 }];
  const turns = Array.from({ length: 14 }, (_, index) => ({ role: 'user' as const, text: index + 'あ'.repeat(2000), imageUrl: 'unused' }));
  await requestMonthAdvice(amounts, expenses, '', []);
  await requestMonthAdvice(amounts, expenses, '質問', turns);
  assert.equal(await requestMonthlyMemo('2026/12', 1000, 500, 500, () => true), '今月のメモ');

  const csvRow = { date: '2026-12-01', name: 'ショップ', amount: 100, category: 'private-id' };
  const secondRow = { date: '2026-12-25', name: '別のショップ', amount: 200 };
  const boundaryExpenses = ['11/28', '12/4', '12/22', '12/28'].map(date => ({ ...food, id: date, date }));
  await reconcile([csvRow, secondRow], [food, ...boundaryExpenses, { ...food, id: 'cash', isCash: true },
    { ...food, id: 'between', date: '12/12' }], {
    source: 'file', useAi: true, month: '2026/12', categories: {
      food: { name: '私が変更した食費名' }, 'private-id': { name: '独自の秘密の名前' },
    },
  }, () => true);

  const requests = fetch.mock.calls.map(({ arguments: [path, init] }) => {
    assert.doesNotMatch(String(init?.body), /systemInstruction|userName|aiMemory|private-id|独自の秘密の名前|私が変更した食費名/);
    return [path, JSON.parse(String(init?.body))];
  });
  const summary = { ...amounts, categories: [['食費', 100], ['独自カテゴリ1', 120], ['独自カテゴリ2', 25]] };
  assert.deepEqual(requests, [
    ['/api/ai/advice', { summary }],
    ['/api/ai/chat', { summary, userMsg: '質問', history: turns.slice(-12).map(({ role, text }) => ({ role, text: text.slice(0, 2000) })) }],
    ['/api/ai/memo', { monthStr: '2026/12', actualIncome: 1000, totalPay: 500, balance: 500 }],
    ['/api/ai/reconcile-csv', {
      simplifiedCsv: [{ date: csvRow.date, name: csvRow.name, amount: csvRow.amount }, secondRow],
      currentExpenses: [food, ...boundaryExpenses].map(({ id, date, memo, amount }) => ({ id, date, memo, amount })),
      categories: ['food'], month: '2026/12',
    }],
  ]);
});

test('unreadable statement dates contribute no reconciliation window', () => {
  const rows = ['2026-12-32', '不明'].map(date => ({ date, name: 'ショップ', amount: 100 }));
  const expenses = [{ date: '2027-01-01' }, { date: '2026-12-12' }];
  assert.deepEqual(reconciliationCandidates(rows, expenses, '2026/12'), []);
});

test('AI consent ignores legacy answers and follows each account, including guest', t => {
  const previous = Object.getOwnPropertyDescriptors(globalThis);
  const entries = new Map<string, string>([
    ['kanemichi:ai-consent', 'workers-yes'], ['kanemichi:ai-consent:user:A', 'workers-yes'],
    ['kanemichi:ai-consent:guest', workersYes],
  ]);
  const storage = (data = new Map<string, string>()) => ({
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
  });
  const confirm = t.mock.fn(() => true);
  Object.defineProperties(globalThis, {
    localStorage: { configurable: true, value: storage(entries) },
    sessionStorage: { configurable: true, value: storage() },
    navigator: { configurable: true, value: { onLine: true } },
    window: { configurable: true, value: { confirm } },
  });
  t.after(() => {
    for (const key of ['localStorage', 'sessionStorage', 'navigator', 'window']) {
      if (previous[key]) Object.defineProperty(globalThis, key, previous[key]);
      else Reflect.deleteProperty(globalThis, key);
    }
  });

  assert.equal(allowPersonalAi(true, undefined), false);
  assert.equal(confirm.mock.callCount(), 0);
  assert.equal(storedAiConsent('A'), '');
  assert.equal(entries.has('kanemichi:ai-consent'), false);
  assert.equal(allowPersonalAi(true, 'A'), true);
  assert.equal(storedAiConsent('A'), workersYes);
  assert.equal(storedAiConsent('B'), '');
  assert.equal(storedAiConsent(null), '');
  assert.equal(entries.has('kanemichi:ai-consent:guest'), false);

  confirm.mock.mockImplementation(() => false);
  assert.equal(allowPersonalAi(true, 'B'), false);
  assert.equal(storedAiConsent('B'), workersNo);
  assert.equal(storedAiConsent(null), '');
  assert.equal(allowPersonalAi(true, null), false);
  assert.equal(confirm.mock.callCount(), 3);
  setAiConsent(null, workersYes);
  assert.equal(storedAiConsent(null), workersYes);
  assert.equal(storedAiConsent('B'), workersNo);
  setAiConsent('A', '');
  assert.equal(storedAiConsent('A'), '');
  assert.equal(storedAiConsent(null), workersYes);
  assert.equal(storedAiConsent('B'), workersNo);

  assert.equal(allowPersonalAi(true, null), true);
  assert.equal(confirm.mock.callCount(), 3);
  assert.equal(entries.has('kanemichi:ai-consent:guest'), false);
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: storage() });
  assert.equal(storedAiConsent(null), '');
  assert.equal(storedAiConsent('B'), workersNo);
  assert.equal(allowPersonalAi(true, null), false);
  assert.equal(confirm.mock.callCount(), 4);
  assert.equal(entries.has('kanemichi:ai-consent:guest'), false);
});

test('monthly memo withholds answers and fallback errors when the account switches away and back', async t => {
  let generation = 0;
  const startRequest = () => {
    const initialGeneration = generation;
    return () => generation === initialGeneration;
  };
  const fetch = t.mock.method(globalThis, 'fetch', () => new Promise<Response>(() => {}));
  for (const response of [Response.json({ memo: 'Aのメモ' }), new Response(null, { status: 503 })]) {
    let resolveAnswer!: (response: Response) => void;
    fetch.mock.mockImplementation(() => new Promise(resolve => { resolveAnswer = resolve; }));
    const memo = requestMonthlyMemo('2026/12', 1000, 500, 500, startRequest());
    generation++; // A → B
    generation++; // B → A
    resolveAnswer(response);
    assert.equal(await memo, undefined);
  }
});

test('CSV reconciliation withholds proposals and local fallback when the account switches away and back', async t => {
  let generation = 0;
  const startRequest = () => {
    const initialGeneration = generation;
    return () => generation === initialGeneration;
  };
  const csvItem = { date: '2026-12-01', name: 'ショップ', amount: 100 };
  const expense = { id: 'card', category: 'food', memo: '記録', amount: 100, date: '12/1' };
  const proposal = {
    matches: [{ csvItem, appExpenseId: expense.id, confidence: 'high', proposedAction: 'update_name', reason: '一致' }],
    additions: [],
  };
  const options = { source: 'file', useAi: true, month: '2026/12' } as const;
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(proposal));
  assert.equal((await reconcile([csvItem], [expense], options, startRequest()))?.matches[0].proposedAction, 'update_name');

  for (const response of [Response.json(proposal), new Response(null, { status: 503 })]) {
    let resolveAnswer!: (response: Response) => void;
    fetch.mock.mockImplementation(() => new Promise(resolve => { resolveAnswer = resolve; }));
    const result = reconcile([csvItem], [expense], options, startRequest());
    generation++; // A → B
    generation++; // B → A
    resolveAnswer(response);
    assert.equal(await result, undefined);
  }
});
