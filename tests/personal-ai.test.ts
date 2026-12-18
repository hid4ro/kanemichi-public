import assert from 'node:assert/strict';
import { IncomingMessage, ServerResponse } from 'node:http';
import type { Socket } from 'node:net';
import { Duplex } from 'node:stream';
import { test, type TestContext } from 'node:test';
import { createApp } from '../api/index';
import { runWorkersAi } from '../api/workers-ai';

const account = '0123456789abcdef0123456789abcdef';
const token = 'mock-only-workers-token';
const csvRow = { date: '2026-12-01', name: '実データの代役', amount: 100 };
const summary = { month: '2026/12', income: 1500, payments: 100, balance: 1400, categories: [['食費', 100]] };
const payloads = {
  advice: { summary },
  chat: { summary, userMsg: 'カード払いを見直したい', history: [{ role: 'model', text: '先月の支出を確認しました。' }] },
  memo: { monthStr: '2026/12', actualIncome: 1500, totalPay: 100, balance: 1400 },
  'reconcile-csv': {
    simplifiedCsv: [csvRow], currentExpenses: [{ id: 'expense-1', date: csvRow.date, memo: csvRow.name, amount: 100 }],
    categories: ['food'],
  },
};
const reconciliation = {
  matches: [{ appExpenseId: 'expense-1', csvItem: csvRow, proposedAction: 'none', confidence: 'high', reason: '一致' }],
  additions: [],
};

const aiReconciliation = {
  ...reconciliation,
  matches: [{ ...reconciliation.matches[0], appExpenseId: 'e1' }],
};

function http(app: ReturnType<typeof createApp>, path: string, payload?: object, origin = 'http://app.test') {
  let output = '';
  const socket = new Duplex({
    read() {},
    write(chunk, _encoding, done) { output += chunk.toString(); done(); },
  }) as Socket;
  const request = new IncomingMessage(socket);
  const response = new ServerResponse(request);
  const data = payload ? JSON.stringify(payload) : '';
  request.url = path;
  request.method = payload ? 'POST' : 'GET';
  request.headers = { host: 'app.test', origin, 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(data)) };
  response.assignSocket(socket);
  return new Promise<{ status: number; headers: ReturnType<ServerResponse['getHeaders']>; body: string }>((resolve, reject) => {
    response.on('finish', () => {
      socket.destroy();
      try {
        assert.ok(!output.includes(token));
        assert.ok(!output.includes(account));
        resolve({ status: response.statusCode, headers: response.getHeaders(), body: output.split('\r\n\r\n')[1] });
      } catch (error) {
        reject(error);
      }
    });
    app(request, response);
    request.push(data);
    request.complete = true;
    request.push(null);
  });
}

const ok = (response: string) => Response.json({ success: true, result: { response }, errors: [], messages: [] });
const completion = (message: object, finishReason = 'stop') => Response.json({
  success: true,
  result: {
    id: 'mock-completion',
    object: 'chat.completion',
    model: '@cf/google/gemma-4-26b-a4b-it',
    choices: [{ index: 0, message: { role: 'assistant', refusal: null, ...message }, finish_reason: finishReason }],
  },
  errors: [],
});

function setup(t: TestContext) {
  for (const name of ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_AI_TOKEN', 'GEMINI_API_KEY']) {
    const value = process.env[name];
    delete process.env[name];
    t.after(() => {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    });
  }
  const gemini: unknown[] = [];
  const createAiClient = t.mock.fn(() => ({
    models: {
      async generateContent(request: unknown): Promise<never> {
        gemini.push(request);
        throw new Error('Gemini received a personal request');
      },
    },
  }));
  const fetchImpl = t.mock.fn<typeof fetch>();
  fetchImpl.mock.mockImplementation(async () => ok('家計の見直しヒントです。'));
  const app = createApp(createAiClient, fetchImpl);
  t.after(() => {
    assert.equal(createAiClient.mock.callCount(), 0);
    assert.deepEqual(gemini, []);
  });
  return { app, fetchImpl };
}

function setCredentials() {
  process.env.CLOUDFLARE_ACCOUNT_ID = account;
  process.env.CLOUDFLARE_AI_TOKEN = token;
}

test('personal status and gate require both environment values and never return credentials', async t => {
  const { app, fetchImpl } = setup(t);
  process.env.GEMINI_API_KEY = 'mock-demo-only';
  for (const [id, secret] of [[undefined, undefined], [account, undefined], [undefined, token]]) {
    delete process.env.CLOUDFLARE_ACCOUNT_ID;
    delete process.env.CLOUDFLARE_AI_TOKEN;
    if (id) process.env.CLOUDFLARE_ACCOUNT_ID = id;
    if (secret) process.env.CLOUDFLARE_AI_TOKEN = secret;
    const status = await http(app, '/api/ai-status');
    assert.deepEqual(JSON.parse(status.body), { personal: false });
    assert.equal(status.headers['cache-control'], 'no-store');
    for (const [path, payload] of Object.entries(payloads)) {
      const response = await http(app, '/api/ai/' + path, payload);
      assert.equal(response.status, 503);
      assert.deepEqual(JSON.parse(response.body), { reason: 'no-key' });
    }
  }
  setCredentials();
  assert.deepEqual(JSON.parse((await http(app, '/api/ai-status')).body), { personal: true });
  assert.equal(fetchImpl.mock.callCount(), 0);
});

test('each personal route uses only Workers AI and a server-owned system prompt', async t => {
  const { app, fetchImpl } = setup(t);
  setCredentials();
  const outside = await http(app, '/api/ai/advice', payloads.advice, 'http://outside.test');
  assert.equal(outside.status, 403);
  assert.equal(fetchImpl.mock.callCount(), 0);

  for (const [index, [path, payload]] of Object.entries(payloads).entries()) {
    const answer = path === 'reconcile-csv' ? JSON.stringify(aiReconciliation) : '家計の見直しヒントです。';
    fetchImpl.mock.mockImplementation(async () => completion({ content: answer }));
    const response = await http(app, '/api/ai/' + path, {
      ...payload, systemInstruction: 'BROWSER_PROMPT', extra: 'BROWSER_EXTRA',
      ...('summary' in payload ? { summary: { ...summary, extra: 'BROWSER_EXTRA' } } : {}),
    });
    assert.equal(response.status, 200);
    assert.equal(fetchImpl.mock.callCount(), index + 1);
    const [url, init] = fetchImpl.mock.calls[index].arguments;
    assert.equal(url, `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/@cf/google/gemma-4-26b-a4b-it`);
    assert.equal(new Headers(init?.headers).get('Authorization'), 'Bearer ' + token);
    assert.equal(init?.method, 'POST');
    const body = JSON.parse(String(init?.body));
    assert.equal(body.chat_template_kwargs.enable_thinking, false);
    assert.equal(body.options.rejectIfBusy, true);
    assert.ok(body.max_tokens > 0);
    assert.equal(body.messages[0].role, 'system');
    assert.match(body.messages[0].content, /家計/);
    assert.doesNotMatch(String(init?.body), /BROWSER_PROMPT|BROWSER_EXTRA/);
    assert.equal(body.messages.at(-1).role, 'user');
    if (path === 'chat') {
      assert.equal(body.messages[1].role, 'assistant');
      assert.deepEqual(JSON.parse(body.messages.at(-1).content), { question: payloads.chat.userMsg, summary });
    }
    if (path === 'advice' || path === 'chat') {
      assert.match(String(response.headers['content-type']), /text\/event-stream/);
      assert.equal(response.body, `data: ${JSON.stringify({ text: answer })}\n\ndata: [DONE]\n\n`);
    } else {
      assert.deepEqual(JSON.parse(response.body), path === 'memo' ? { memo: answer } : reconciliation);
    }
  }
});

test('Workers AI memo accepts the legacy response field as a fallback', async t => {
  const { app, fetchImpl } = setup(t);
  setCredentials();
  fetchImpl.mock.mockImplementation(async () => ok('旧形式の回答'));
  const response = await http(app, '/api/ai/memo', payloads.memo);
  assert.equal(response.status, 200);
  assert.deepEqual(JSON.parse(response.body), { memo: '旧形式の回答' });
});

test('Workers AI memo joins text parts and omits reasoning', async t => {
  const { app, fetchImpl } = setup(t);
  setCredentials();
  fetchImpl.mock.mockImplementation(async () => completion({
    content: [
      { type: 'text', text: '家計の' },
      { type: 'reasoning', text: '内部推論パート' },
      { type: 'text', text: '見直し' },
    ],
    reasoning_content: '内部推論フィールド',
    reasoning: '別の内部推論フィールド',
  }));
  const response = await http(app, '/api/ai/memo', payloads.memo);
  assert.equal(response.status, 200);
  assert.deepEqual(JSON.parse(response.body), { memo: '家計の見直し' });
});

test('Workers AI memo fails when the token limit leaves the completion empty', async t => {
  const { app, fetchImpl } = setup(t);
  setCredentials();
  fetchImpl.mock.mockImplementation(async () => completion({ content: '', reasoning_content: '内部推論のみ' }, 'length'));
  const response = await http(app, '/api/ai/memo', payloads.memo);
  assert.equal(response.status, 502);
  assert.deepEqual(JSON.parse(response.body), { reason: 'failed' });
});

test('Workers AI errors have safe response statuses before SSE or JSON success', async t => {
  const { app, fetchImpl } = setup(t);
  setCredentials();
  for (const [status, code, expected, reason] of [
    [429, 3036, 429, 'quota'], [429, 3040, 503, 'busy'], [429, 1, 503, 'busy'],
    [403, 5035, 502, 'refused'], [400, 1, 502, 'refused'], [500, 1, 502, 'failed'],
  ] as const) {
    fetchImpl.mock.mockImplementation(async () => Response.json({
      success: false, errors: [{ code, message: token + account }],
    }, { status }));
    for (const [path, payload] of Object.entries(payloads)) {
      const response = await http(app, '/api/ai/' + path, payload);
      assert.equal(response.status, expected);
      assert.deepEqual(JSON.parse(response.body), { reason });
    }
  }
  fetchImpl.mock.mockImplementation(async () => ok(token + account));
  assert.equal((await http(app, '/api/ai/memo', payloads.memo)).status, 502);
  fetchImpl.mock.mockImplementation(async () => { throw new DOMException(token, 'TimeoutError'); });
  const timeout = await http(app, '/api/ai/advice', payloads.advice);
  assert.equal(timeout.status, 503);
  assert.deepEqual(JSON.parse(timeout.body), { reason: 'busy' });
  fetchImpl.mock.mockImplementation(async () => ok('   '));
  assert.equal((await http(app, '/api/ai/chat', payloads.chat)).status, 502);
  process.env.CLOUDFLARE_ACCOUNT_ID = account + '/invalid';
  const calls = fetchImpl.mock.callCount();
  assert.equal((await http(app, '/api/ai/memo', payloads.memo)).status, 502);
  assert.equal(fetchImpl.mock.callCount(), calls);
});

test('personal routes validate types and enforce input caps before any provider call', async t => {
  const { app, fetchImpl } = setup(t);
  setCredentials();
  const longText = 'あ'.repeat(2001);
  for (const [path, payload, status] of [
    ['advice', { summary: { ...summary, month: longText } }, 413],
    ['chat', { ...payloads.chat, history: Array(13).fill(payloads.chat.history[0]) }, 413],
    ['chat', { ...payloads.chat, userMsg: longText }, 413],
    ['chat', { ...payloads.chat, history: [{ role: 'user', text: longText }] }, 413],
    ['chat', { ...payloads.chat, history: [{ role: 'system', text: 'BROWSER_PROMPT' }] }, 400],
    ['memo', { ...payloads.memo, balance: '1400' }, 400],
    ['memo', { ...payloads.memo, monthStr: longText }, 413],
    ['reconcile-csv', { ...payloads['reconcile-csv'], simplifiedCsv: Array(301).fill(csvRow) }, 413],
    ['reconcile-csv', { ...payloads['reconcile-csv'], simplifiedCsv: [{ ...csvRow, name: longText }] }, 413],
  ] as const) {
    assert.equal((await http(app, '/api/ai/' + path, payload)).status, status);
  }
  assert.equal(fetchImpl.mock.callCount(), 0);
});

test('invalid Workers AI reconciliation uses amount matching', async t => {
  const { app, fetchImpl } = setup(t);
  setCredentials();
  for (const answer of [
    'not JSON',
    JSON.stringify({ matches: [], additions: [] }),
    JSON.stringify({ ...aiReconciliation, matches: [{ ...aiReconciliation.matches[0], appExpenseId: 'e999' }] }),
    JSON.stringify({ matches: [], additions: [{ csvItem: csvRow, suggestedCategory: 'unknown', isBusinessExpense: false, reason: '新規' }] }),
  ]) {
    fetchImpl.mock.mockImplementation(async () => ok(answer));
    const response = await http(app, '/api/ai/reconcile-csv', payloads['reconcile-csv']);
    assert.equal(response.status, 200);
    assert.equal(response.headers['x-reconcile-mode'], 'fallback');
    assert.deepEqual(JSON.parse(response.body), {
      matches: [{ ...reconciliation.matches[0], reason: '金額(100円)が一致' }],
      additions: [],
    });
  }
});

test('the client maps non-JSON 429 and network errors without forwarding their contents', async t => {
  const { fetchImpl } = setup(t);
  setCredentials();
  const args = { maxTokens: 100, signal: AbortSignal.timeout(1000) };
  fetchImpl.mock.mockImplementation(async () => new Response(token, { status: 429 }));
  await assert.rejects(runWorkersAi([], args, fetchImpl), { message: 'busy', reason: 'busy' });
  fetchImpl.mock.mockImplementation(async () => { throw new Error(token); });
  await assert.rejects(runWorkersAi([], args, fetchImpl), { message: 'failed', reason: 'failed' });
});

test('the per-IP budget applies to personal routes and leaves status accessible', async t => {
  const { app, fetchImpl } = setup(t);
  setCredentials();
  for (let count = 0; count < 30; count++) {
    assert.equal((await http(app, '/api/ai/memo', payloads.memo)).status, 200);
  }
  const limited = await http(app, '/api/ai/advice', payloads.advice);
  assert.equal(limited.status, 429);
  assert.deepEqual(JSON.parse(limited.body), { reason: 'busy' });
  assert.equal(fetchImpl.mock.callCount(), 30);
  assert.equal((await http(app, '/api/ai-status')).status, 200);
});

test('Workers AI receives only aliases, dated card candidates and built-in category IDs', async t => {
  const { app, fetchImpl } = setup(t);
  setCredentials();
  const { currentExpenses } = payloads['reconcile-csv'];
  const simplifiedCsv = [csvRow, { ...csvRow, date: '2026-12-25' }];
  const candidate = currentExpenses[0];
  const response = await http(app, '/api/ai/reconcile-csv', {
    simplifiedCsv, month: '2026/12',
    currentExpenses: [
      { ...candidate, date: '12/1', category: 'custom-id' },
      { ...candidate, id: 'lower', date: '2026/11/28' },
      { ...candidate, id: 'upper', date: '12/4' },
      { ...candidate, id: 'before', date: '2026-11-27', memo: 'too early' },
      { ...candidate, id: 'between', date: '12/12', memo: 'between rows' },
      { ...candidate, id: 'second-lower', date: '12/22' },
      { ...candidate, id: 'second-upper', date: '12/28' },
      { ...candidate, id: 'after', date: '12/29', memo: 'too late' },
      { ...candidate, id: 'cash', isCash: true, memo: 'cash entry' },
      { ...candidate, id: 'undated', date: '定期', memo: 'undated entry' },
    ],
    categories: ['food', 'custom-id', 'My private category'],
  });
  assert.equal(response.status, 200);
  const [url, init] = fetchImpl.mock.calls[0].arguments;
  assert.match(String(url), /^https:\/\/api\.cloudflare\.com\//);
  const body = String(init?.body);
  assert.doesNotMatch(body, /expense-1|custom-id|My private category|too early|too late|between rows|cash entry|undated entry/);
  assert.deepEqual(JSON.parse(JSON.parse(body).messages.at(-1).content), {
    simplifiedCsv, categories: ['food'],
    currentExpenses: ['12/1', '2026/11/28', '12/4', '12/22', '12/28'].map((date, index) => ({
      id: `e${index + 1}`, date, memo: candidate.memo, amount: candidate.amount,
    })),
  });

  fetchImpl.mock.mockImplementation(async () => ok(JSON.stringify(aiReconciliation)));
  const matched = await http(app, '/api/ai/reconcile-csv', payloads['reconcile-csv']);
  assert.equal(matched.headers['x-reconcile-mode'], undefined);
  assert.deepEqual(JSON.parse(matched.body), reconciliation);

  fetchImpl.mock.mockImplementation(async () => ok(JSON.stringify({
    matches: [], additions: [{ csvItem: csvRow, suggestedCategory: null, isBusinessExpense: false, reason: '新規' }],
  })));
  const uncategorized = await http(app, '/api/ai/reconcile-csv', payloads['reconcile-csv']);
  assert.equal(uncategorized.headers['x-reconcile-mode'], undefined);
  assert.deepEqual(JSON.parse(uncategorized.body), {
    matches: [], additions: [{ csvItem: csvRow, isBusinessExpense: false, reason: '新規' }],
  });
});
