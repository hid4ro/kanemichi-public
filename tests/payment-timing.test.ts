import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateMonthlyPlan, summarizeSpending } from '../src/utils/calculations/monthlyCalculations';
import type { Expense, IncomeItem, PlanData } from '../src/types/finance';

const current = '2026/12';
const next = '2027/1';
const limit = 10000;
const plan: PlanData[] = [current, next].map(month => ({
  month, ccLimit: limit, income: 0, fixedTotal: 0, debtTotal: 0, prevCcTotal: 0,
  available: 0, prediction: limit, breakdowns: { income: [], fixed: [], debt: [], prevCc: [], total: [] },
}));
const incomes: IncomeItem[] = [{
  id: 'income', name: 'サンプル収入', baseAmount: 30000, startMonth: current,
  endMonth: '', category: 'income', priceChanges: [],
}];
const expense = { category: 'other', date: '12/1' };
const book: Record<string, Expense[]> = {
  [current]: [
    { ...expense, id: 'card', memo: 'カード', amount: 1000 },
    { ...expense, id: 'transfer', memo: '振込', amount: 500, isCash: true },
    { ...expense, id: 'advance', memo: '立替', amount: 300, isBusinessExpense: true },
  ],
};

const expected = [
  { spent: 1500, remaining: 8500, prevCard: 0, bank: 29500 },
  { spent: 0, remaining: 10000, prevCard: 1300, bank: 28700 },
];

test('予算残りと口座収支に支払い方法と立替を反映する', async () => {
  const rows = calculateMonthlyPlan(plan, [], [], incomes, book, current);
  const results = rows.map(row => ({
    ...summarizeSpending(book[row.month] ?? [], row.ccLimit),
    prevCard: row.actualPrevCc,
    bank: row.diff,
  }));
  assert.deepEqual(results, expected);
  assert.deepEqual(rows[0].breakdowns.cash.map(item => item.id), ['transfer']);
  assert.ok(!rows[0].breakdowns.total.some(item => item.id === 'grouped-cc'));
  assert.equal(rows[1].breakdowns.total.find(item => item.id === 'grouped-cc')?.amount, 1300);
  assert.deepEqual(rows[1].breakdowns.prevCc.map(item => item.id), ['card', 'advance']);

  // The original checkout is optional when the demo is used by itself.
  if (process.env.P14_ORIGINAL_CALCULATIONS) {
    const original = await import(process.env.P14_ORIGINAL_CALCULATIONS);
    const originalRows = original.calculateMonthlyPlan(plan, [], [], incomes, book, current) as typeof rows;
    assert.deepEqual(originalRows.map(row => {
      const entries = book[row.month] ?? [];
      return {
        spent: entries.filter(item => !item.isBusinessExpense).reduce((sum, item) => sum + item.amount, 0),
        remaining: row.ccLimit - entries.filter(item => !item.isBusinessExpense).reduce((sum, item) => sum + item.amount, 0),
        prevCard: row.actualPrevCc,
        bank: row.diff,
      };
    }), results);
  }
});
