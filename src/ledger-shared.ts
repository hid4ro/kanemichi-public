import type { Expense } from './types/finance.js';

const keywords = [
  ['food', /食|定食|ランチ|カフェ|スーパー|コンビニ/],
  ['daily', /台所|洗剤|日用/],
  ['stationery', /本|文具|ノート/],
  ['transport', /電車|バス|交通/],
] as const;

export const guess = (memo: string) => keywords.find(([, pattern]) => pattern.test(memo))?.[0] ?? 'other';
export type CsvItem = { date: string; name: string; amount: number; category?: string; isBusinessExpense?: boolean };
type Match = {
  csvItem: CsvItem; appExpenseId: string; confidence: string; reason: string;
  proposedAction: 'none' | 'update_amount' | 'update_name' | 'update_both';
};
type Addition = { csvItem: CsvItem; suggestedCategory?: string; isBusinessExpense?: boolean; reason: string };
export type Result = { matches: Match[]; additions: Addition[] };

export function matchByAmount(rows: CsvItem[], currentExpenses: Pick<Expense, 'id' | 'amount'>[]): Result {
  const matches: Match[] = [];
  const additions: Addition[] = [];
  const used = new Set<string>();
  for (const csvItem of rows) {
    const expense = currentExpenses.find(item => !used.has(item.id) && item.amount === csvItem.amount);
    if (expense) {
      used.add(expense.id);
      matches.push({ csvItem, appExpenseId: expense.id, proposedAction: 'none', confidence: 'high',
        reason: `金額(${csvItem.amount.toLocaleString()}円)が一致` });
    } else {
      additions.push({ csvItem, reason: `CSV新規項目 (${csvItem.name})` });
    }
  }
  return { matches, additions };
}


// Use UTC calendar days so the three-day window is independent of time zone and DST.
function statementDay(value: string, month: string) {
  const fullDate = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(value.trim());
  const context = /^(\d{4})[/-](\d{1,2})$/.exec(month);
  const monthDay = /^(\d{1,2})[/-](\d{1,2})$/.exec(value.trim());
  const dayOnly = /^(\d{1,2})$/.exec(value.trim());
  const parts = fullDate?.slice(1) ?? (context && (monthDay
    ? [context[1], monthDay[1], monthDay[2]]
    : dayOnly && [context[1], context[2], dayOnly[1]]));
  if (!parts) return NaN;
  const [year, monthNumber, day] = parts.map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === monthNumber - 1 && date.getUTCDate() === day
    ? date.getTime() / 86400000 : NaN;
}

export function reconciliationCandidates<T extends Pick<Expense, 'date' | 'isCash'>>(rows: CsvItem[], expenses: T[], month: string) {
  const days = new Set<number>();
  for (const row of rows) {
    const day = statementDay(row.date, month);
    if (!Number.isFinite(day)) continue;
    for (let offset = -3; offset <= 3; offset++) days.add(day + offset);
  }
  return expenses.filter(expense => !expense.isCash && days.has(statementDay(expense.date, month)));
}
