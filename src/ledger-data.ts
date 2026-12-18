import { isBuiltInCategory } from './ai-categories';
import { aiErrorMessage, requestAi } from './ai-consent';
import { initialCategories, initialMonthlyDashboardExpenses } from './constants';
import { budget as legacyBudget, type Book } from './pocket-state';
import type { Expense } from './types/finance';

import { isDemo, storagePrefix as prefix } from './app-mode';
import { demoRecordsFor, legacyExpenses, legacyMonth } from './demo-data';
import { demoToday } from './constants/demoDate';
import { aiMonth } from './demo-questions';
import { guess, type CsvItem, matchByAmount, reconciliationCandidates, type Result } from './ledger-shared';
import { monthOf } from './utils/ledgerDates';

export { expenseDate, isoDate, monthOf } from './utils/ledgerDates';
export { guess, type CsvItem } from './ledger-shared';
export { legacyMonth, sampleFor } from './demo-data';
export const today = isDemo ? demoToday : new Date();
export const fromISO = (date: string) => new Date(date + 'T00:00:00');
export { yen as money } from './pocket-state';
export const MAX_EXPENSE_AMOUNT = 9_999_999;
export const MAX_EXPENSE_MEMO = 100;
export const isExpenseAmount = (amount: number) =>
  Number.isSafeInteger(amount) && amount >= 1 && amount <= MAX_EXPENSE_AMOUNT;
export const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function read<T>(key: string, fallback: T, storagePrefix = prefix): T {
  try {
    return JSON.parse(localStorage.getItem(storagePrefix + key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
}

export const categoryNames = {
  food: '食費', daily: '日用品', stationery: '文具', transport: '交通', other: 'その他',
};
export const categories = Object.fromEntries(Object.entries(categoryNames).map(([id, name]) => [id, { name }]));
export const categoryName = (id: string) => read<Record<string, { name: string }>>('categories', {})[id]?.name || categoryNames[id] || initialCategories[id]?.name || categoryNames.other;
export function parseQuick(value: string) {
  const normalized = value.replace(/[０-９，．－]/g, char => String.fromCharCode(char.charCodeAt(0) - 0xfee0));
  const match = [...normalized.matchAll(/-?\d+(?:[,.]\d+)*/g)].at(-1);
  if (!match || !/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(match[0])) return null;
  const amount = Number(match[0].replaceAll(',', ''));
  if (!isExpenseAmount(amount)) return null;
  const memo = (value.slice(0, match.index) + value.slice(match.index + match[0].length)).trim().slice(0, MAX_EXPENSE_MEMO);
  return { memo, amount, category: guess(memo) };
}

const legacy = read<Book | null>('jar-v1', null);
export const initialMonth = Array.isArray(legacy?.entries) ? legacyMonth : monthOf(today);
export const demoDay = initialMonth === legacyMonth && Array.isArray(legacy?.entries) ? 12 : today.getDate();
export const initialBook = (): Record<string, Expense[]> => read('monthlyDashboardExpenses', Array.isArray(legacy?.entries)
  ? { ...initialMonthlyDashboardExpenses, [legacyMonth]: legacyExpenses(legacy.entries) }
  : initialMonthlyDashboardExpenses);

export const legacyLimit = (month: string) => month === legacyMonth && Array.isArray(legacy?.entries)
  ? legacyBudget : undefined;

function takeCsvRow(remaining: CsvItem[], item: CsvItem) {
  const index = remaining.findIndex(row => row.date === item?.date && row.name === item.name && row.amount === item.amount);
  return index === -1 ? undefined : remaining.splice(index, 1)[0];
}

type ReconcileOptions = { source: 'sample'; month: string }
  | { source: 'file'; useAi?: boolean; month?: string; categories?: typeof categories };

export async function reconcile(
  rows: CsvItem[], currentExpenses: Expense[], options: ReconcileOptions, isCurrent: () => boolean,
): Promise<(Result & { engine: string }) | undefined> {
  if (options.source === 'file' && options.useAi) {
    const month = options.month ?? '';
    const candidates = reconciliationCandidates(rows, currentExpenses, month);
    try {
      const response = await requestAi('/reconcile-csv', {
        simplifiedCsv: rows.map(({ date, name, amount }) => ({ date, name, amount })),
        currentExpenses: candidates.map(({ id, date, memo, amount, isCash }) => ({ id, date, memo, amount, isCash })),
        categories: Object.keys(options.categories ?? categories).filter(isBuiltInCategory),
        month,
      });
      const result: Result = await response.json();
      if (!isCurrent()) return;
      const ids = new Set(candidates.map(item => item.id));
      const remaining = [...rows];
      if (!Array.isArray(result.matches) || !Array.isArray(result.additions)) throw new Error('Invalid result');
      const matches = result.matches.map(match => {
        const csvItem = takeCsvRow(remaining, match.csvItem);
        if (!csvItem || !ids.delete(match.appExpenseId)
            || !['none', 'update_amount', 'update_name', 'update_both'].includes(match.proposedAction)) throw new Error('Invalid match');
        return { ...match, csvItem };
      });
      const additions = result.additions.map(addition => {
        const csvItem = takeCsvRow(remaining, addition.csvItem);
        if (!csvItem) throw new Error('Invalid addition');
        return { ...addition, csvItem };
      });
      additions.push(...remaining.map(csvItem => ({ csvItem, reason: '未一致' })));
      return { matches, additions, engine: 'Cloudflare Workers AI' };
    } catch (error) {
      if (!isCurrent()) return;
      return { ...matchByAmount(rows, candidates), engine: aiErrorMessage(error, '金額一致の簡易照合を表示しています。') };
    }
  }
  if (options.source === 'sample') {
    const { month } = options;
    const seedExpenses = demoRecordsFor(month).filter(item => !item.isCash);
    const unchangedIds = new Set(seedExpenses.filter(seed => currentExpenses.some(expense =>
      expense.id === seed.id && expense.memo === seed.memo && expense.amount === seed.amount
      && expense.date === seed.date && expense.category === seed.category && !expense.isCash
    )).map(expense => expense.id));

    try {
      const response = await requestAi('', { task: 'p14-reconcile', input: { month: aiMonth(month) } });
      const result: Result = await response.json();
      if (!isCurrent()) return;
      const remaining = [...rows];
      if (!Array.isArray(result?.matches) || !Array.isArray(result.additions)) throw new Error('照合結果を読み取れませんでした');
      const usedIds = new Set<string>();
      const matches = result.matches.map(match => {
        const csvItem = takeCsvRow(remaining, match.csvItem);
        if (!csvItem || !unchangedIds.has(match.appExpenseId) || usedIds.has(match.appExpenseId)) {
          throw new Error('照合結果と記録が一致しません');
        }
        usedIds.add(match.appExpenseId);
        return { ...match, csvItem };
      });
      const additions = result.additions.map(addition => {
        const csvItem = takeCsvRow(remaining, addition.csvItem);
        if (!csvItem) throw new Error('照合結果と明細が一致しません');
        return { ...addition, csvItem };
      });
      if (remaining.length) throw new Error('照合結果に不足があります');
      const local = matchByAmount(additions.map(addition => addition.csvItem),
        currentExpenses.filter(expense => !usedIds.has(expense.id)));
      const matchedRows = new Set(local.matches.map(match => match.csvItem));
      return {
        matches: [...matches, ...local.matches],
        additions: additions.filter(addition => !matchedRows.has(addition.csvItem)),
        engine: 'Gemini',
      };
    } catch {
      // Continue with browser-side matching.
    }
  }

  if (!isCurrent()) return;
  return { ...matchByAmount(rows, currentExpenses), engine: '金額一致の簡易照合' };
}
