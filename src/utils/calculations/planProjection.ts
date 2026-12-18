import type { IncomeItem, PlanData } from '../../types/finance.js';
import { getNextMonthStr, parseMonth } from '../dateUtils.js';
import type { ComputedPlanRow } from './monthlyCalculations.js';

export const remainingDebt = (row: ComputedPlanRow) => row.debtBreakdown.reduce((sum, debt) => sum + debt.balance, 0);
export function payoffMonth(rows: ComputedPlanRow[], current: string) {
  return rows.find(row => parseMonth(row.month) >= parseMonth(current) && row.debtBreakdown.every(debt => debt.balance === 0))?.month;
}

export function nextPlanRow(last: PlanData | undefined, current: string): PlanData {
  return {
    month: last ? getNextMonthStr(last.month) : current,
    status: 'pending',
    ccLimit: last?.ccLimit ?? 0,
    comment: '',
    income: 0,
    fixedTotal: 0,
    debtTotal: 0,
    prevCcTotal: 0,
    available: 0,
    prediction: 0,
    breakdowns: { income: [], fixed: [], debt: [], prevCc: [], total: [] },
  };
}

export function extendChartProjection(
  plan: PlanData[], baseline: ComputedPlanRow[], rows: ComputedPlanRow[], current: string,
  calculate: (plan: PlanData[], extra?: number) => ComputedPlanRow[], extra: number,
) {
  const cap = parseMonth(current) + 119;
  const getPayoff = (series: ComputedPlanRow[]) => parseMonth(payoffMonth(series, current) ?? '');
  const horizon = () => {
    const originalPayoff = getPayoff(baseline);
    const simulatedPayoff = getPayoff(rows);
    return originalPayoff && simulatedPayoff ? Math.min(cap, Math.max(originalPayoff, simulatedPayoff) + 6) : cap;
  };

  if (parseMonth(plan.at(-1)?.month ?? '') >= horizon()) return { baseline, rows };
  const extended = [...plan];
  while (parseMonth(extended.at(-1)?.month ?? '') < cap) {
    extended.push(nextPlanRow(extended.at(-1), current));
  }
  baseline = calculate(extended);
  rows = extra ? calculate(extended, extra) : baseline;
  const through = Math.max(parseMonth(plan.at(-1)?.month ?? ''), horizon());
  const keep = (row: ComputedPlanRow) => parseMonth(row.month) <= through;
  return { baseline: baseline.filter(keep), rows: rows.filter(keep) };
}

export function ordinaryCashFlowGain(rows: ComputedPlanRow[], payoffIndex: number, current: string) {
  if (payoffIndex < 0) return 0;
  const ordinary = (row: ComputedPlanRow) => parseMonth(row.month) >= parseMonth(current)
    && !(row.breakdowns.income as IncomeItem[]).some(income =>
      /賞与|ボーナス|bonus/i.test(income.name)
      || (income.months?.length && income.months.length < 12)
      || (income.startMonth && income.startMonth === income.endMonth));
  const before = rows.slice(0, payoffIndex).filter(ordinary).slice(-6);
  const after = rows.slice(payoffIndex + 1).filter(ordinary).slice(0, 6);
  if (!before.length || !after.length) return 0;

  const median = (period: ComputedPlanRow[]) => {
    const amounts = period.map(row => row.diff).sort((a, b) => a - b);
    return (amounts[Math.floor((amounts.length - 1) / 2)] + amounts[Math.floor(amounts.length / 2)]) / 2;
  };
  return Math.round(median(after) - median(before));
}
