import { initialCategories } from './constants/index.js';
import type { Expense } from './types/finance.js';

// Stationery also appears in records imported from the previous ledger.
const builtInNames = new Map(Object.entries(initialCategories).map(([id, { name }]) => [id, name]));
builtInNames.set('stationery', '文具');

export const isBuiltInCategory = (id: string) => builtInNames.has(id);

export function aiCategoryTotals(expenses: Pick<Expense, 'category' | 'amount'>[]): [string, number][] {
  const totals = new Map<string, number>();
  for (const { category, amount } of expenses) {
    totals.set(category, (totals.get(category) ?? 0) + amount);
  }
  let custom = 0;
  return Array.from(totals, ([id, amount]) => [builtInNames.get(id) ?? `独自カテゴリ${++custom}`, amount]);
}
