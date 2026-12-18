// Run with: node --import tsx scripts/check-reconcile.mjs
import assert from 'node:assert/strict';
import Papa from 'papaparse';
import { initialMonthlyDashboardExpenses } from '../src/constants/index.ts';
import { aiMonth } from '../src/demo-questions.ts';
import { initial } from '../src/pocket-state.ts';
import { sampleStatementCsv, statementCsvItems, statementCsvOptions } from '../src/statement-csv.ts';

const legacy = initial();
legacy.entries[0].name = '保存済みの編集';
globalThis.location = new URL('http://localhost/?mode=demo');
globalThis.localStorage = {
  getItem: key => key === 'demo:kanemichi:jar-v1' ? JSON.stringify(legacy) : null,
};

const { initialBook, legacyMonth, reconcile, sampleFor } = await import('../src/ledger-data.ts');
const [month] = Object.keys(initialMonthlyDashboardExpenses);
const [seed, editedSeed] = initialMonthlyDashboardExpenses[month];
const rows = sampleFor(month);
const added = { ...seed, id: 'user-added', memo: '個人の記録', amount: rows[1].amount };
const expenses = [seed, { ...editedSeed, memo: '編集した記録', amount: 1 }, added];

const requests = [];
let response;
globalThis.fetch = async (url, options) => {
  assert.equal(url, '/api/ai');
  requests.push(JSON.parse(options.body));
  return response();
};

const file = await reconcile(rows, expenses, { source: 'file' });
assert.equal(requests.length, 0);
assert.equal(file.engine, '金額一致の簡易照合');
assert.deepEqual(file.matches.map(match => match.appExpenseId), [seed.id, added.id]);

const csv = sampleStatementCsv(rows);
assert.equal(csv.charCodeAt(0), 0xfeff);
const parsed = Papa.parse(csv, statementCsvOptions);
assert.deepEqual(parsed.errors, []);
assert.deepEqual(parsed.meta.fields, ['日付', '項目', '金額']);
const downloadedRows = statementCsvItems(parsed.data);
assert.deepEqual(downloadedRows, rows);
const downloaded = await reconcile(downloadedRows, initialMonthlyDashboardExpenses[month].filter(item => !item.isCash), { source: 'file' });
assert.equal(requests.length, 0);
assert.equal(downloaded.matches.length, rows.length);
assert.deepEqual(downloaded.additions, []);

const aiMatch = { csvItem: rows[0], appExpenseId: seed.id, confidence: 'high', proposedAction: 'none', reason: 'AI' };
response = () => Response.json({ matches: [aiMatch], additions: rows.slice(1).map(csvItem => ({ csvItem, reason: '未一致' })) });
const sample = await reconcile(rows, expenses, { source: 'sample', month });
assert.equal(requests.length, 1);
assert.deepEqual(requests[0], { task: 'p14-reconcile', input: { month: aiMonth(month) } });
assert.ok(!JSON.stringify(requests[0]).includes(added.id));
assert.equal(sample.engine, 'Gemini');
assert.deepEqual(sample.matches.map(match => match.appExpenseId), [seed.id, added.id]);
assert.deepEqual(sample.additions.map(addition => addition.csvItem), rows.slice(2));

response = () => Response.json({ matches: [{ ...aiMatch, appExpenseId: added.id }], additions: [] });
assert.deepEqual(await reconcile(rows, expenses, { source: 'sample', month }), file);

response = () => { throw new DOMException('Timed out', 'TimeoutError'); };
assert.deepEqual(await reconcile(rows, expenses, { source: 'sample', month }), file);

await reconcile(sampleFor(legacyMonth), initialBook()[legacyMonth], { source: 'sample', month: legacyMonth });
assert.deepEqual(requests.at(-1), { task: 'p14-reconcile', input: { month: aiMonth(legacyMonth) } });

console.log('Reconcile privacy and sample CSV checks passed');
