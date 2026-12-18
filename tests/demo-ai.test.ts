import assert from 'node:assert/strict';
import { IncomingMessage, ServerResponse } from 'node:http';
import type { Socket } from 'node:net';
import { Duplex } from 'node:stream';
import { test } from 'node:test';
import { FinishReason } from '@google/genai';
import type { GenerateContentParameters, GenerateContentResponse } from '@google/genai';
import { createApp } from '../api/index';
import { demoSummary } from '../api/demo-ai';
import { initialCategories, initialDebts, initialFixedCosts, initialIncomes, initialPlanData, initialMonthlyDashboardExpenses } from '../src/constants';
import { demoToday } from '../src/constants/demoDate';
import { demoRecordsFor, sampleFor } from '../src/demo-data';
import { aiMonth, demoQuestions } from '../src/demo-questions';
import { matchByAmount } from '../src/ledger-shared';
import { getNextMonthStr } from '../src/utils/dateUtils';
import { monthOf } from '../src/utils/ledgerDates';
import { calculateMonthlyPlan } from '../src/utils/calculations/monthlyCalculations';

const month = monthOf(demoToday);
const input = { month: aiMonth(month) };
const cardExpenses = demoRecordsFor(month).filter(expense => !expense.isCash);
const sample = sampleFor(month);

function post(app: ReturnType<typeof createApp>, path: string, payload: object, origin = 'http://demo.test') {
  // Exercise the Express middleware and JSON parser with an in-memory HTTP connection.
  let output = '';
  const socket = new Duplex({
    read() {},
    write(chunk: Buffer, _encoding, done) {
      output += chunk.toString();
      done();
    },
  }) as Socket;
  const request = new IncomingMessage(socket);
  const response = new ServerResponse(request);
  const data = JSON.stringify(payload);
  request.url = path;
  request.method = 'POST';
  request.headers = { host: 'demo.test', origin, 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(data)) };
  response.assignSocket(socket);
  return new Promise<{ status: number; body: any; mode: unknown; why: unknown; retried: unknown }>(resolve => {
    response.on('finish', () => {
      const body = output.slice(output.indexOf('\r\n\r\n') + 4);
      resolve({ status: response.statusCode, body: JSON.parse(body), mode: response.getHeader('X-Reconcile-Mode'), why: response.getHeader('X-AI-Fallback-Reason'), retried: response.getHeader('X-AI-Retried') });
      socket.destroy();
    });
    app(request, response);
    request.push(data);
    request.complete = true;
    request.push(null);
  });
}

test('demo aggregates match the seeded ledger and plan', () => {
  const summary = demoSummary(month);
  const rows = calculateMonthlyPlan(initialPlanData, initialFixedCosts, initialDebts, initialIncomes, initialMonthlyDashboardExpenses, month);
  const current = rows.find(row => row.month === month)!;
  const next = rows.find(row => row.month === getNextMonthStr(month))!;
  const expenses = demoRecordsFor(month).filter(expense => !expense.isBusinessExpense);
  const sum = (items: { amount: number }[]) => items.reduce((total, item) => total + item.amount, 0);
  assert.equal(summary.income, current.actualIncome);
  assert.equal(summary.totalSpent, sum(expenses));
  assert.equal(summary.cardSpending, sum(expenses.filter(expense => !expense.isCash)));
  assert.equal(summary.cashSpending, sum(expenses.filter(expense => expense.isCash)));
  const names = expenses.map(expense => initialCategories[expense.category].name);
  assert.deepEqual(summary.topCategories, [...new Set(names)].map(name => ({
    name, amount: sum(expenses.filter((_, index) => names[index] === name)),
  }))
    .sort((a, b) => b.amount - a.amount).slice(0, 5));
  assert.equal(summary.fixedCostsTotal, current.actualFixedTotal);
  assert.deepEqual(summary.fixedCosts, current.breakdowns.fixed.map(({ name, amount }) => ({ name, amount })));
  assert.equal(summary.nextCardPayment, next.actualPrevCc);
  assert.equal(summary.debts.length, initialDebts.length);
  for (const debt of initialDebts) {
    const aggregate = summary.debts.find(item => item.name === debt.name)!;
    assert.equal(aggregate.remainingBalance, debt.balance);
    const firstZero = rows.findIndex((row, index) => index > rows.indexOf(current)
      && row.debtBreakdown.some(item => item.id === debt.id && item.balance === 0));
    assert.equal(aggregate.payoffMonth, rows[firstZero].month);
  }
});

test('demo routes allow only preset tasks and use server data in every Gemini call', async t => {
  const saved = process.env.GEMINI_API_KEY;
  t.after(() => {
    if (saved === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = saved;
  });
  delete process.env.GEMINI_API_KEY;
  const calls: GenerateContentParameters[] = [];
  let output = '架空の家計への回答だよ。';
  const createAiClient = () => ({
    models: {
      async generateContent(request: GenerateContentParameters) {
        calls.push(request);
        return { text: output } as GenerateContentResponse;
      },
    },
  });
  const fetchImpl = t.mock.fn<typeof fetch>(async () => { throw new Error('Demo must not call Workers AI'); });
  const app = createApp(createAiClient, fetchImpl);
  t.after(() => assert.equal(fetchImpl.mock.callCount(), 0));
  const noKey = await post(app, '/api/ai', { task: 'p14-advice', input });
  assert.equal(noKey.status, 503);
  assert.equal(noKey.body.reason, 'no-key');
  process.env.GEMINI_API_KEY = 'mock-key';
  const advice = { task: 'p14-advice', input };
  assert.equal((await post(app, '/api/ai', advice, 'http://other.test')).status, 403);
  for (const payload of [
    { task: 'unknown', input },
    { task: 'p14-advice', input: { month: '2026/13' } },
    { task: 'p14-reconcile', input: { month: '2026/6' } },
    { task: 'p14-advice', input: { month: '2026/06\n' } },
    { task: 'p14-ask', input: { ...input, question: 'toString' } },
    { task: 'p14-ask', input },
  ]) assert.equal((await post(app, '/api/ai', payload)).status, 400);
  assert.equal(calls.length, 0);

  // Anything beyond the task, the month and a preset question id is refused before Gemini is called.
  const dirty = { name: 'BROWSER_ONLY', amount: 987654321 };
  for (const payload of [
    { task: 'p14-advice', input: { ...input, question: 'where' } },
    { task: 'p14-advice', systemInstruction: 'IGNORE_SERVER_DATA', input },
    { task: 'p14-ask', input: { ...input, question: 'where', ...dirty } },
    { task: 'p14-reconcile', input: { ...input, simplifiedCsv: [dirty] } },
    { task: 'p14-reconcile', input: { ...input, currentExpenses: [dirty] } },
    { task: 'p14-reconcile', simplifiedCsv: [dirty], input },
  ]) assert.equal((await post(app, '/api/ai', payload)).status, 400);
  assert.equal(calls.length, 0);

  const adviceResponse = await post(app, '/api/ai', advice);
  assert.equal(adviceResponse.body.text, output);
  const prompts = [String(calls.at(-1)?.contents)];
  for (const [question, label] of Object.entries(demoQuestions)) {
    const response = await post(app, '/api/ai', { task: 'p14-ask', input: { ...input, question } });
    assert.equal(response.body.mode, 'ai');
    const prompt = String(calls.at(-1)?.contents);
    assert.ok(prompt.includes(label));
    prompts.push(prompt);
  }
  for (const prompt of prompts) {
    assert.match(prompt, /架空の家計データ/);
    assert.deepEqual(JSON.parse(prompt.split('\n').at(-1)!), demoSummary(month));
  }

  const result = matchByAmount(sample, cardExpenses);
  output = JSON.stringify(result);
  const reconciliation = await post(app, '/api/ai', { task: 'p14-reconcile', input });
  assert.equal(reconciliation.status, 200);
  assert.deepEqual(reconciliation.body, result);
  assert.equal(reconciliation.mode, undefined);
  assert.equal(calls.at(-1)?.config?.responseMimeType, 'application/json');
  const prompt = String(calls.at(-1)?.contents);
  assert.deepEqual(JSON.parse(prompt.split('\n').at(-1)!), { simplifiedCsv: sample, currentExpenses: cardExpenses });
  for (const text of [...prompts, prompt]) assert.doesNotMatch(text, /BROWSER_ONLY|987654321|IGNORE_SERVER_DATA/);

  for (const invalid of [
    'invalid JSON',
    JSON.stringify({ ...result, matches: [{ ...result.matches[0], appExpenseId: 'unknown' }, ...result.matches.slice(1)] }),
    JSON.stringify({ ...result, matches: [{ ...result.matches[0], csvItem: { ...result.matches[0].csvItem, amount: -1 } }, ...result.matches.slice(1)] }),
    JSON.stringify({ ...result, matches: result.matches.slice(1) }),
  ]) {
    output = invalid;
    const fallback = await post(app, '/api/ai', { task: 'p14-reconcile', input });
    assert.equal(fallback.mode, 'fallback');
    assert.equal(fallback.why, 'invalid-answer');
    assert.deepEqual(fallback.body, result);
  }
  output = '';
  const empty = await post(app, '/api/ai', advice);
  assert.equal(empty.body.mode, 'fallback');
  assert.equal(empty.why, 'empty');
});

test('advice cut off at the token limit falls back instead of showing half an answer', async t => {
  const saved = process.env.GEMINI_API_KEY;
  t.after(() => {
    if (saved === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = saved;
  });
  process.env.GEMINI_API_KEY = 'mock-key';

  let output = '今月は食費を';
  let finishReason = FinishReason.MAX_TOKENS;
  const createAiClient = () => ({
    models: {
      async generateContent() {
        return { text: output, candidates: [{ finishReason }] } as GenerateContentResponse;
      },
    },
  });
  const fetchImpl = t.mock.fn<typeof fetch>(async () => { throw new Error('Demo must not call Workers AI'); });
  const app = createApp(createAiClient, fetchImpl);
  t.after(() => assert.equal(fetchImpl.mock.callCount(), 0));
  const advice = { task: 'p14-advice', input };

  const cutOff = await post(app, '/api/ai', advice);
  assert.equal(cutOff.body.mode, 'fallback');
  assert.equal(cutOff.why, 'cut-off');
  assert.equal(cutOff.body.text, '今月の支出履歴を開いて、固定費と日々の買い物を見比べてみましょう。');

  output = '架空の家計への回答だよ。';
  finishReason = FinishReason.STOP;
  const complete = await post(app, '/api/ai', advice);
  assert.equal(complete.body.mode, 'ai');
  assert.equal(complete.body.text, output);
  assert.equal(complete.why, undefined);
});

test('reconciliation asks once more after a 503, and only once', async t => {
  const saved = process.env.GEMINI_API_KEY;
  t.after(() => {
    if (saved === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = saved;
  });
  process.env.GEMINI_API_KEY = 'mock-key';

  const result = matchByAmount(sample, cardExpenses);
  let busy = 0;
  let calls = 0;
  const createAiClient = () => ({
    models: {
      async generateContent() {
        calls += 1;
        if (busy > 0) {
          busy -= 1;
          throw Object.assign(new Error('busy'), { status: 503 });
        }
        return { text: JSON.stringify(result) } as GenerateContentResponse;
      },
    },
  });
  const fetchImpl = t.mock.fn<typeof fetch>(async () => { throw new Error('Demo must not call Workers AI'); });
  const app = createApp(createAiClient, fetchImpl);
  const reconcile = { task: 'p14-reconcile', input };

  busy = 1;
  const second = await post(app, '/api/ai', reconcile);
  assert.equal(calls, 2);
  assert.equal(second.mode, undefined);
  assert.equal(second.retried, '1');
  assert.deepEqual(second.body, result);

  // A 503 that comes back late leaves too little of the time limit, so there is no second call.
  calls = 0;
  busy = 1;
  const realNow = Date.now;
  let late = 0;
  t.mock.method(Date, 'now', () => realNow() + late);
  const slow = createApp(() => ({
    models: {
      async generateContent() {
        late = 6000;
        return createAiClient().models.generateContent();
      },
    },
  }), fetchImpl);
  const tooLate = await post(slow, '/api/ai', reconcile);
  t.mock.restoreAll();
  assert.equal(calls, 1);
  assert.equal(tooLate.mode, 'fallback');
  assert.equal(tooLate.why, '503');
  assert.equal(tooLate.retried, undefined);

  // The 503 comes back in time, but the short wait before the second call runs long.
  calls = 0;
  busy = 1;
  // Count the clock reads after the first call: the 1st is before the wait, the 2nd after it.
  let reads = -1;
  t.mock.method(Date, 'now', () => realNow() + (reads >= 0 && ++reads >= 2 ? 6000 : 0));
  const waits = createApp(() => ({
    models: {
      async generateContent() {
        reads = 0;
        return createAiClient().models.generateContent();
      },
    },
  }), fetchImpl);
  const longWait = await post(waits, '/api/ai', reconcile);
  t.mock.restoreAll();
  assert.equal(reads, 2);
  assert.equal(calls, 1);
  assert.equal(longWait.mode, 'fallback');
  assert.equal(longWait.why, '503');
  assert.equal(longWait.retried, undefined);

  calls = 0;
  busy = 5;
  const stillBusy = await post(app, '/api/ai', reconcile);
  assert.equal(calls, 2);
  assert.equal(stillBusy.mode, 'fallback');
  assert.equal(stillBusy.why, '503');
  assert.equal(stillBusy.retried, '1');
  assert.deepEqual(stillBusy.body, result);

  calls = 0;
  busy = 1;
  const advice = await post(app, '/api/ai', { task: 'p14-advice', input });
  assert.equal(calls, 1);
  assert.equal(advice.body.mode, 'fallback');
  assert.equal(advice.why, '503');
});
