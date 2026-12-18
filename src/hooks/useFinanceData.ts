import { getNextMonthStr, parseMonth } from '../utils/dateUtils';
import { useState, useEffect } from 'react';
import { Debt, FixedCost, IncomeItem, PlanData, Expense } from '../types/finance';
import { initialPlanData, initialFixedCosts, initialDebts, initialIncomes, initialCategories, initialMonthlyDashboardExpenses } from '../constants';

export const useFinanceData = (loadExpenses?: () => Record<string, Expense[]>, prefix = 'debt-demo:', seed = true) => {
  const date = new Date();
  const planDefaults = seed ? initialPlanData : [{
    month: `${date.getFullYear()}/${date.getMonth() + 1}`,
    ccLimit: 0, income: 0, fixedTotal: 0, debtTotal: 0, prevCcTotal: 0, available: 0, prediction: 0,
    breakdowns: { income: [], fixed: [], debt: [], prevCc: [], total: [] },
  }];
  const [planData, setPlanData] = useState<PlanData[]>(() => {
    try {
      const saved = localStorage.getItem(prefix + 'planData');
      if (saved === '[]') return planDefaults;
      if (!saved) return planDefaults;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return planDefaults;
      
      const mapped = parsed.map((p: any) => {
        if (p.initialPrevCc !== undefined && !p.initialPrevCcItems) {
          const { initialPrevCc, ...rest } = p;
          return {
            ...rest,
            initialPrevCcItems: [{ id: 'init-cc', name: '初期クレカ残高', amount: initialPrevCc, category: 'other' }]
          };
        }
        return p;
      });

      const existing = new Map<string, PlanData>(mapped.map((row: PlanData) => [row.month, row]));
      if (seed) {
        for (const original of initialPlanData) if (!existing.has(original.month)) existing.set(original.month, original);
      } else {
        const current = planDefaults[0].month;
        const latest = [...existing.keys()].filter(key => parseMonth(key) <= parseMonth(current))
          .sort((a, b) => parseMonth(a) - parseMonth(b)).at(-1);
        for (let key = latest ? getNextMonthStr(latest) : current; parseMonth(key) <= parseMonth(current); key = getNextMonthStr(key)) {
          existing.set(key, { ...planDefaults[0], month: key, ccLimit: existing.get(latest)?.ccLimit ?? 0 });
        }
      }
      return [...existing.values()].sort((a, b) => parseMonth(a.month) - parseMonth(b.month));
    } catch (e) {
      console.error('Failed to load planData', e);
      return planDefaults;
    }
  });

  const [fixedCosts, setFixedCosts] = useState<FixedCost[]>(() => {
    try {
      const saved = localStorage.getItem(prefix + 'fixedCosts');
      return saved ? JSON.parse(saved) : seed ? initialFixedCosts : [];
    } catch (e) {
      console.error('Failed to load fixedCosts', e);
      return seed ? initialFixedCosts : [];
    }
  });

  const [debts, setDebts] = useState<Debt[]>(() => {
    try {
      const saved = localStorage.getItem(prefix + 'debts');
      if (!saved) return seed ? initialDebts : [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return seed ? initialDebts : [];

      return parsed.map((d: Debt) => ({
        ...d,
        initialAmount: d.initialAmount ?? d.balance
      }));
    } catch (e) {
      console.error('Failed to load debts', e);
      return seed ? initialDebts : [];
    }
  });

  const [incomes, setIncomes] = useState<IncomeItem[]>(() => {
    try {
      const saved = localStorage.getItem(prefix + 'incomes');
      return saved ? JSON.parse(saved) : seed ? initialIncomes : [];
    } catch (e) {
      console.error('Failed to load incomes', e);
      return seed ? initialIncomes : [];
    }
  });

  const [categories, setCategories] = useState<Record<string, { name: string, icon: string }>>(() => {
    try {
      const saved = localStorage.getItem(prefix + 'categories');
      return saved ? JSON.parse(saved) : initialCategories;
    } catch (e) {
      console.error('Failed to load categories', e);
      return initialCategories;
    }
  });

  const [aiMemory, setAiMemory] = useState(() => {
    return localStorage.getItem(prefix + 'aiMemory') || '';
  });

  const [userName, setUserName] = useState(() => {
    return localStorage.getItem(prefix + 'userName') || '';
  });

  const [aiName, setAiName] = useState(() => {
    return localStorage.getItem(prefix + 'aiName') || 'アドバイザー';
  });

  const [monthlyDashboardExpenses, setMonthlyDashboardExpenses] = useState<Record<string, Expense[]>>(() => {
    if (loadExpenses) return loadExpenses();
    try {
      const saved = localStorage.getItem(prefix + 'monthlyDashboardExpenses');
      return saved && saved !== '{}' ? JSON.parse(saved) : seed ? initialMonthlyDashboardExpenses : {};
    } catch (e) {
      console.error('Failed to load monthlyDashboardExpenses', e);
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem(prefix + 'planData', JSON.stringify(planData));
  }, [planData]);

  useEffect(() => {
    localStorage.setItem(prefix + 'fixedCosts', JSON.stringify(fixedCosts));
  }, [fixedCosts]);

  useEffect(() => {
    localStorage.setItem(prefix + 'debts', JSON.stringify(debts));
  }, [debts]);

  useEffect(() => {
    localStorage.setItem(prefix + 'incomes', JSON.stringify(incomes));
  }, [incomes]);

  useEffect(() => {
    localStorage.setItem(prefix + 'categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem(prefix + 'aiMemory', aiMemory);
  }, [aiMemory]);

  useEffect(() => {
    localStorage.setItem(prefix + 'userName', userName);
  }, [userName]);

  useEffect(() => {
    localStorage.setItem(prefix + 'aiName', aiName);
  }, [aiName]);

  useEffect(() => {
    localStorage.setItem(prefix + 'monthlyDashboardExpenses', JSON.stringify(monthlyDashboardExpenses));
  }, [monthlyDashboardExpenses]);

  const updateMemory = (fullResponse: string) => {
    const memoryTagStart = fullResponse.lastIndexOf('[[');
    if (memoryTagStart !== -1) {
      const memoryPart = fullResponse.substring(memoryTagStart);
      if (memoryPart.includes('[[MEMORY:')) {
        const newMemory = memoryPart.split('[[MEMORY:')[1].split(']]')[0].trim();
        if (newMemory !== 'KEEP') {
          setAiMemory(newMemory);
        }
      }
      return fullResponse.substring(0, memoryTagStart).trim();
    }
    return fullResponse;
  };

  return {
    planData,
    setPlanData,
    fixedCosts,
    setFixedCosts,
    debts,
    setDebts,
    incomes,
    setIncomes,
    categories,
    setCategories,
    aiMemory,
    setAiMemory,
    userName,
    setUserName,
    aiName,
    setAiName,
    monthlyDashboardExpenses,
    setMonthlyDashboardExpenses,
    updateMemory
  };
};
