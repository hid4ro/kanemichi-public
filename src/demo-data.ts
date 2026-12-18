import { initialMonthlyDashboardExpenses } from './constants/demoExpenses.js';
import { expenseDate, isoDate } from './utils/ledgerDates.js';
import { initial, type Book } from './pocket-state.js';
import { guess, type CsvItem } from './ledger-shared.js';
import type { Expense } from './types/finance.js';

export const legacyMonth = '2026/6';
export const legacyExpenses = (entries: Book['entries']): Expense[] => entries.map((entry, index) => ({
  id: `jar-${index}`, memo: entry.name, amount: entry.amount, date: `6/${entry.day}`, category: guess(entry.name),
}));

export function demoRecordsFor(month: string): Expense[] {
  return initialMonthlyDashboardExpenses[month] ?? (month === legacyMonth ? legacyExpenses(initial().entries) : []);
}

export function sampleFor(month: string): CsvItem[] {
  return demoRecordsFor(month).filter(item => !item.isCash).map(item => ({
    date: isoDate(expenseDate(item.date, month)), name: item.memo, amount: item.amount,
  }));
}
