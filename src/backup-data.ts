import type { Categories } from './CategoryFields';
import type { Debt, Expense, FixedCost, IncomeItem, PlanData } from './types/finance';

export interface BackupData {
  planData: PlanData[];
  fixedCosts: FixedCost[];
  debts: Debt[];
  incomes: IncomeItem[];
  monthlyDashboardExpenses: Record<string, Expense[]>;
  categories: Categories;
  aiMemory: string;
  userName: string;
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const string = (value: unknown): value is string => typeof value === 'string';
const amount = (value: unknown) => typeof value === 'number' && Number.isFinite(value);
const month = (value: unknown) => string(value) && /^\d{4}\/(?:[1-9]|1[0-2])$/.test(value);
const list = (value: unknown, validate: (item: unknown) => boolean) => Array.isArray(value) && value.every(validate);
const expense = (item: unknown) => object(item) && string(item.id) && string(item.memo) && string(item.date) && amount(item.amount)
  && (item.category === undefined || string(item.category));
const recurring = (item: unknown): item is Record<string, unknown> => object(item)
  && string(item.id) && string(item.name) && string(item.category)
  && (item.startMonth === '' || month(item.startMonth)) && (item.endMonth === '' || month(item.endMonth))
  && list(item.priceChanges, change => object(change) && string(change.id) && month(change.startMonth) && amount(change.amount));
const periods = (item: Record<string, unknown>) => list(item.months, value => typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 12)
  && typeof item.isCreditCard === 'boolean';

export function parseBackup(text: string): BackupData {
  const source: unknown = JSON.parse(text);
  const value = object(source) && 'data' in source ? source.data : source;
  if (!object(value)
    || !list(value.planData, row => object(row) && month(row.month) && object(row.breakdowns)
      && ['income', 'fixed', 'debt', 'prevCc', 'total'].every(key => Array.isArray((row.breakdowns as Record<string, unknown>)[key]))
      && (row.ccLimit === undefined || amount(row.ccLimit))
      && (row.comment === undefined || string(row.comment))
      && (row.initialPrevCcItems === undefined || list(row.initialPrevCcItems, item => object(item) && string(item.id) && amount(item.amount))))
    || !list(value.fixedCosts, item => recurring(item) && periods(item) && amount(item.baseAmount))
    || !list(value.debts, item => recurring(item) && periods(item) && amount(item.baseMonthlyAmount)
      && amount(item.balance) && amount(item.rate)
      && ['借金', '分割払い', '無利子'].includes(String(item.type)))
    || !list(value.incomes, item => recurring(item) && amount(item.baseAmount))
    || !object(value.monthlyDashboardExpenses)
    || !Object.entries(value.monthlyDashboardExpenses).every(([key, items]) => month(key) && list(items, expense))
    || !object(value.categories)
    || !Object.values(value.categories).every(item => object(item) && string(item.name) && string(item.icon))) {
    throw new Error('家計データの形式を確認してください。');
  }
  const { planData, fixedCosts, debts, incomes, monthlyDashboardExpenses, categories, userName, aiMemory } = value;
  return { planData, fixedCosts, debts, incomes, monthlyDashboardExpenses, categories,
    userName: string(userName) ? userName : '', aiMemory: string(aiMemory) ? aiMemory : '' } as BackupData;
}

export function exportBackup(data: BackupData) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, data }, null, 2)], { type: 'application/json' }));
  link.href = url;
  link.download = 'kanemichi-' + new Date().toISOString().slice(0, 10) + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
