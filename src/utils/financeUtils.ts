// src/utils/financeUtils.ts
import { FixedCost, Debt, IncomeItem } from '../types/finance.js';
import { parseMonth } from './dateUtils.js';

export const isActiveInMonth = (item: any, monthStr: string) => {
  const m = parseMonth(monthStr);
  const start = item.startMonth ? parseMonth(item.startMonth) : 0;
  const end = item.endMonth ? parseMonth(item.endMonth) : 999999;
  
  if (m < start || m > end) return false;
  
  if (item.months && item.months.length > 0) {
    const month = parseInt(monthStr.split('/')[1]);
    if (!item.months.includes(month)) return false;
  }
  
  return true;
};

export const getAmountForMonth = (item: FixedCost | Debt | IncomeItem, monthStr: string) => {
  const m = parseMonth(monthStr);
  const start = item.startMonth ? parseMonth(item.startMonth) : 0;
  const end = item.endMonth ? parseMonth(item.endMonth) : 999999;
  
  if (m < start || m > end) return 0;
  
  let currentAmount = 'baseAmount' in item ? item.baseAmount : ('baseMonthlyAmount' in item ? item.baseMonthlyAmount : 0);
  
  if (item.priceChanges && item.priceChanges.length > 0) {
    const sortedChanges = [...item.priceChanges].sort((a, b) => parseMonth(a.startMonth) - parseMonth(b.startMonth));
    for (const change of sortedChanges) {
      if (m >= parseMonth(change.startMonth)) {
        currentAmount = change.amount;
      }
    }
  }
  
  return currentAmount;
};
