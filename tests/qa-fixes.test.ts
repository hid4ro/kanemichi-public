import assert from 'node:assert/strict';
import { test } from 'node:test';
import { needsBackupConsent } from '../src/backup-account';
import { money, parseQuick } from '../src/ledger-data';
import type { Debt, IncomeItem, PlanData } from '../src/types/finance';
import { calculateMonthlyPlan } from '../src/utils/calculations/monthlyCalculations';
import { extendChartProjection, nextPlanRow, ordinaryCashFlowGain, payoffMonth } from '../src/utils/calculations/planProjection';

const current = '2026/12';
const plan = [{ ...nextPlanRow(undefined, current), ccLimit: 8000 }];
const loan: Debt = {
  id: 'loan', name: '借入', category: 'debt', startMonth: current, endMonth: '',
  months: [], baseMonthlyAmount: 10000, balance: 50000, type: '無利子',
  rate: 0, isCreditCard: false, priceChanges: [],
};
const salary: IncomeItem = {
  id: 'salary', name: '給与', category: 'income', startMonth: current, endMonth: '',
  baseAmount: 100000, priceChanges: [],
};

test('自動予測と手動追加が同じ月設定を使い、追加返済を内訳にも反映する', () => {
  const calculate = (months: PlanData[], extra?: number) => calculateMonthlyPlan(months, [], [loan], [salary], {}, current, extra);
  const chart = extendChartProjection(plan, calculate(plan), calculate(plan, 5000), current, calculate, 5000);
  assert.equal(payoffMonth(chart.baseline, current), '2027/4');
  assert.equal(payoffMonth(chart.rows, current), '2027/3');
  const manuallyAdded = [...plan, nextPlanRow(plan[0], current)];
  assert.deepEqual(chart.rows.slice(0, 2), calculate(manuallyAdded, 5000));
  assert.equal(chart.rows[0].actualDebtTotal, 15000);
  assert.equal(chart.rows[0].breakdowns.debt[0].amount, 15000);
  assert.equal(chart.rows[0].diff, 85000);
  assert.equal(chart.rows[0].breakdowns.total[0].amount, 15000);
  assert.equal(plan.length, 1);
});

test('返済できない借入の自動予測は120か月で止まる', () => {
  const calculate = (months: PlanData[]) =>
    calculateMonthlyPlan(months, [], [{ ...loan, baseMonthlyAmount: 0 }], [], {}, current);
  const initial = calculate(plan);
  const chart = extendChartProjection(plan, initial, initial, current, calculate, 0);
  assert.equal(chart.rows.length, 120);
  assert.equal(payoffMonth(chart.rows, current), undefined);
});

test('完済後の収支改善は完済月と前後の賞与月を除いた通常月で比べる', () => {
  const months = Array.from({ length: 9 }).reduce<PlanData[]>((result) =>
    [...result, nextPlanRow(result.at(-1), current)], []);
  const incomes = [salary, { ...salary, id: 'bonus', name: '賞与', months: [3, 4, 5], baseAmount: 200000 }];
  const rows = calculateMonthlyPlan(months, [], [loan], incomes, {}, current);
  assert.equal(payoffMonth(rows, current), '2027/4');
  assert.equal(ordinaryCashFlowGain(rows, 4, current), 10000);
  assert.equal(ordinaryCashFlowGain(rows.slice(0, 6), 4, current), 0);
});

test('支出の上限と自動ジャンル、負の円表記', () => {
  for (const value of ['昼食 0', '昼食 -1', '昼食 10,000,000', '昼食 100.5', '昼食 1,00']) assert.equal(parseQuick(value), null);
  assert.equal(parseQuick('スーパー 9,999,999')?.amount, 9999999);
  assert.equal(parseQuick('コンビニ 250')?.category, 'food');
  assert.equal(parseQuick('スーパー 250')?.category, 'food');
  assert.equal(parseQuick(`${'あ'.repeat(150)} 100`)?.memo.length, 100);
  assert.equal(money(-62000), '-¥62,000');
  assert.equal(money(-0), '¥0');
});

test('端末のバックアップを別アカウントへ保存するにはアカウントの組ごとの同意が必要', () => {
  assert.equal(needsBackupConsent(null, 'a'), false);
  assert.equal(needsBackupConsent('a', 'a'), false);
  assert.equal(needsBackupConsent('a', 'b'), true);
  assert.equal(needsBackupConsent('a', 'b', { from: 'a', to: 'b' }), false);
  assert.equal(needsBackupConsent('c', 'b', { from: 'a', to: 'b' }), true);
  assert.equal(needsBackupConsent('a', 'c', { from: 'a', to: 'b' }), true);
});
