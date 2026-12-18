import { useCallback } from 'react';
import { Expense, PlanData, Category, Debt, FixedCost, IncomeItem } from '../types/finance';

interface UseFinanceActionsProps {
  amountInput: string;
  memoInput: string;
  categoryInput: string;
  isBusinessExpenseInput: boolean;
  isCashInput: boolean;
  currentMonthStr: string;
  currentMonthLimit: number;
  remainingLimit: number;
  setAmountInput: (val: string) => void;
  setMemoInput: (val: string) => void;
  setIsBusinessExpenseInput: (val: boolean) => void;
  setIsCashInput: (val: boolean) => void;
  setMonthlyDashboardExpenses: (val: any) => void;
  triggerExpenseEffect: (old: number, next: number, limit: number, amount: number, category: string, isBusiness: boolean) => void;
  setCelebration: (val: any) => void;
  planData: PlanData[];
  fixedCosts: FixedCost[];
  debts: Debt[];
  setPlanData: (val: PlanData[]) => void;
  setIncomes: (val: any) => void;
  setFixedCosts: (val: any) => void;
  setDebts: (val: any) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const useFinanceActions = ({
  amountInput,
  memoInput,
  categoryInput,
  isBusinessExpenseInput,
  isCashInput,
  currentMonthStr,
  currentMonthLimit,
  remainingLimit,
  setAmountInput,
  setMemoInput,
  setIsBusinessExpenseInput,
  setIsCashInput,
  setMonthlyDashboardExpenses,
  triggerExpenseEffect,
  setCelebration,
  planData,
  fixedCosts,
  debts,
  setPlanData,
  setIncomes,
  setFixedCosts,
  setDebts,
  showToast
}: UseFinanceActionsProps) => {

  const handleAddExpense = useCallback((dateOverride?: string) => {
    if (!amountInput || isNaN(Number(amountInput))) {
      showToast("金額を入力してください", 'error');
      return;
    }
    
    // Use dateOverride if provided and it's a string, otherwise use today's date
    const finalDate = typeof dateOverride === 'string' 
      ? dateOverride 
      : new Date().toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' });
      
    const newExpense: Expense = {
      id: Date.now().toString(),
      amount: Number(amountInput),
      memo: memoInput || '支出',
      category: categoryInput,
      isBusinessExpense: isBusinessExpenseInput,
      isCash: isCashInput,
      date: finalDate
    };
    
    setMonthlyDashboardExpenses((prev: any) => ({
      ...prev,
      [currentMonthStr]: [newExpense, ...(prev[currentMonthStr] || [])]
    }));
    
    setAmountInput('');
    setMemoInput('');
    setIsBusinessExpenseInput(false);
    setIsCashInput(false);

    const amount = Number(amountInput);
    const newRemainingLimit = remainingLimit - (isBusinessExpenseInput ? 0 : amount);

    triggerExpenseEffect(remainingLimit, newRemainingLimit, currentMonthLimit, amount, categoryInput, isBusinessExpenseInput);
  }, [amountInput, memoInput, categoryInput, isBusinessExpenseInput, isCashInput, currentMonthStr, currentMonthLimit, remainingLimit, setAmountInput, setMemoInput, setIsBusinessExpenseInput, setIsCashInput, setMonthlyDashboardExpenses, triggerExpenseEffect]);

  const handlePlanChange = useCallback((index: number, field: string, value: any) => {
    const newData = [...planData];
    if (field === 'comment') {
      newData[index] = { ...newData[index], [field]: value };
    } else {
      newData[index] = { ...newData[index], [field]: value === '' ? 0 : Number(value) };
    }
    setPlanData(newData);
  }, [planData, setPlanData]);

  const updateItemCategory = useCallback((type: string, itemId: string, month: string, category: Category) => {
    const isFixed = fixedCosts.some((f: any) => f.id === itemId);
    const isDebt = debts.some((d: any) => d.id === itemId);

    if (type === 'income') {
      setIncomes((prev: any) => prev.map((item: any) => item.id === itemId ? { ...item, category } : item));
    } else if (type === 'fixed' || ((type === 'prediction' || type === 'prevCc') && isFixed)) {
      setFixedCosts((prev: any) => prev.map((item: any) => item.id === itemId ? { ...item, category } : item));
    } else if (type === 'debt' || ((type === 'prediction' || type === 'prevCc') && isDebt)) {
      setDebts((prev: any) => prev.map((item: any) => item.id === itemId ? { ...item, category } : item));
    } else if (type === 'prevCc' || type === 'prediction' || type === 'cash') {
      const idx = planData.findIndex(p => p.month === month);
      
      if (type === 'prevCc' && idx === 0) {
        setPlanData(planData.map(p => p.month === month ? { 
          ...p, 
          initialPrevCcItems: (p.initialPrevCcItems || []).map(i => i.id === itemId ? { ...i, category } : i) 
        } : p));
        return;
      }

      let targetMonth = month;
      if (type === 'prevCc' && idx > 0) targetMonth = planData[idx - 1].month;

      setMonthlyDashboardExpenses((prev: any) => ({
        ...prev,
        [targetMonth]: (prev[targetMonth] || []).map((e: any) => e.id === itemId ? { ...e, category } : e)
      }));
    }
  }, [planData, fixedCosts, debts, setIncomes, setFixedCosts, setDebts, setPlanData, setMonthlyDashboardExpenses]);

  const updateItemAmount = useCallback((type: string, itemId: string, month: string, newAmount: number) => {
    const idx = planData.findIndex(p => p.month === month);
    const targetMonth = type === 'prevCc' ? (idx > 0 ? planData[idx - 1].month : null) : month;
    
    if (!targetMonth && !(type === 'prevCc' && idx === 0)) return;

    if (type === 'prevCc' && idx === 0) {
      setPlanData(planData.map((p, i) => i === 0 ? { 
        ...p, 
        initialPrevCcItems: (p.initialPrevCcItems || []).map(item => item.id === itemId ? { ...item, amount: newAmount } : item) 
      } : p));
      return;
    }

    const isFixed = fixedCosts.some((f: any) => f.id === itemId);
    const isDebt = debts.some((d: any) => d.id === itemId);

    if (type === 'fixed' || ((type === 'prediction' || type === 'prevCc') && isFixed)) {
      setFixedCosts((prev: any) => prev.map((item: any) => {
        if (item.id !== itemId) return item;
        const m = targetMonth!;
        if (item.priceChanges.length === 0 && item.startMonth === m) {
          return { ...item, baseAmount: newAmount };
        }
        const existingChangeIndex = item.priceChanges.findIndex((pc: any) => pc.startMonth === m);
        let newPriceChanges = [...item.priceChanges];
        if (existingChangeIndex >= 0) {
          newPriceChanges[existingChangeIndex] = { ...newPriceChanges[existingChangeIndex], amount: newAmount };
        } else {
          newPriceChanges.push({ id: Date.now().toString(), startMonth: m, amount: newAmount });
        }
        return { ...item, priceChanges: newPriceChanges };
      }));
    } else if (type === 'debt' || ((type === 'prediction' || type === 'prevCc') && isDebt)) {
      setDebts((prev: any) => prev.map((item: any) => {
        if (item.id !== itemId) return item;
        const m = targetMonth!;
        if (item.priceChanges.length === 0 && item.startMonth === m) {
          return { ...item, baseMonthlyAmount: newAmount };
        }
        const existingChangeIndex = item.priceChanges.findIndex((pc: any) => pc.startMonth === m);
        let newPriceChanges = [...item.priceChanges];
        if (existingChangeIndex >= 0) {
          newPriceChanges[existingChangeIndex] = { ...newPriceChanges[existingChangeIndex], amount: newAmount };
        } else {
          newPriceChanges.push({ id: Date.now().toString(), startMonth: m, amount: newAmount });
        }
        return { ...item, priceChanges: newPriceChanges };
      }));
    } else if (type === 'income') {
      setIncomes((prev: any) => prev.map((item: any) => {
        if (item.id !== itemId) return item;
        const m = targetMonth!;
        const existingChangeIndex = item.priceChanges.findIndex((pc: any) => pc.startMonth === m);
        let newPriceChanges = [...item.priceChanges];
        if (existingChangeIndex >= 0) {
          newPriceChanges[existingChangeIndex] = { ...newPriceChanges[existingChangeIndex], amount: newAmount };
        } else {
          newPriceChanges.push({ id: Date.now().toString(), startMonth: m, amount: newAmount });
        }
        return { ...item, priceChanges: newPriceChanges };
      }));
    } else if (type === 'prevCc' || type === 'prediction' || type === 'cash') {
      setMonthlyDashboardExpenses((prev: any) => ({
        ...prev,
        [targetMonth!]: (prev[targetMonth!] || []).map((e: any) => e.id === itemId ? { ...e, amount: newAmount } : e)
      }));
    }
  }, [planData, fixedCosts, debts, setFixedCosts, setDebts, setIncomes, setMonthlyDashboardExpenses]);

  const toggleBusinessExpense = useCallback((month: string, expenseId: string) => {
    setMonthlyDashboardExpenses((prev: any) => ({
      ...prev,
      [month]: (prev[month] || []).map((e: any) => e.id === expenseId ? { ...e, isBusinessExpense: !e.isBusinessExpense } : e)
    }));
  }, [setMonthlyDashboardExpenses]);

  const toggleCashExpense = useCallback((month: string, expenseId: string) => {
    setMonthlyDashboardExpenses((prev: any) => ({
      ...prev,
      [month]: (prev[month] || []).map((e: any) => e.id === expenseId ? { ...e, isCash: !e.isCash } : e)
    }));
  }, [setMonthlyDashboardExpenses]);

  const handleDeleteExpense = useCallback((month: string, expenseId: string) => {
    setMonthlyDashboardExpenses((prev: any) => ({
      ...prev,
      [month]: (prev[month] || []).map((e: any) => e.id === expenseId ? { ...e, isDeleted: true } : e)
    }));
  }, [setMonthlyDashboardExpenses]);

  const settings = useFinanceSettingsActions({
    fixedCosts, debts, setFixedCosts, setDebts, setIncomes, currentMonthStr, setCelebration,
  });

  const updateItemName = useCallback((type: string, itemId: string, newName: string, month?: string) => {
    const isFixed = fixedCosts.some((f: any) => f.id === itemId);
    const isDebt = debts.some((d: any) => d.id === itemId);

    if (type === 'fixed' || ((type === 'prediction' || type === 'prevCc') && isFixed)) {
      setFixedCosts((prev: any) => prev.map((item: any) => item.id === itemId ? { ...item, name: newName } : item));
    } else if (type === 'debt' || ((type === 'prediction' || type === 'prevCc') && isDebt)) {
      setDebts((prev: any) => prev.map((item: any) => item.id === itemId ? { ...item, name: newName } : item));
    } else if (type === 'income') {
      setIncomes((prev: any) => prev.map((item: any) => item.id === itemId ? { ...item, name: newName } : item));
    } else if ((type === 'prevCc' || type === 'prediction' || type === 'cash') && month) {
      const planIndex = planData.findIndex(p => p.month === month);
      if (type === 'prevCc' && planIndex === 0) {
        setPlanData(planData.map(p => p.month === month ? { 
          ...p, 
          initialPrevCcItems: (p.initialPrevCcItems || []).map(i => i.id === itemId ? { ...i, name: newName } : i) 
        } : p));
        return;
      }
      let targetMonth = month;
      if (type === 'prevCc' && planIndex > 0) targetMonth = planData[planIndex - 1].month;
      setMonthlyDashboardExpenses((prev: any) => ({
        ...prev,
        [targetMonth]: (prev[targetMonth] || []).map((e: any) => e.id === itemId ? { ...e, memo: newName } : e)
      }));
    }
  }, [planData, fixedCosts, debts, setFixedCosts, setDebts, setIncomes, setPlanData, setMonthlyDashboardExpenses]);

  const updateItemDate = useCallback((itemId: string, newDate: string, month: string) => {
    setMonthlyDashboardExpenses((prev: any) => {
      const monthExpenses = prev[month] || [];
      const targetExpense = monthExpenses.find((e: any) => e.id === itemId);
      if (!targetExpense) return prev;
      
      const updatedExpense = { ...targetExpense, date: newDate };
      
      // newDate is now "YYYY/M/D" or "M/D" or "追加"
      let newMonthStr = month;
      if (newDate && newDate !== '追加' && newDate.split('/').length === 3) {
        const [y, m, d] = newDate.split('/');
        newMonthStr = `${y}/${m}`;
      }

      if (newMonthStr !== month) {
        return {
          ...prev,
          [month]: monthExpenses.filter((e: any) => e.id !== itemId),
          [newMonthStr]: [...(prev[newMonthStr] || []), updatedExpense]
        };
      } else {
        return {
          ...prev,
          [month]: monthExpenses.map((e: any) => e.id === itemId ? updatedExpense : e)
        };
      }
    });
  }, [setMonthlyDashboardExpenses]);

  const deleteItem = useCallback((type: string, itemId: string, month?: string) => {
    const getPrevMonthStr = (m: string) => {
      const [y, mm] = m.split('/').map(Number);
      if (mm === 1) return `${y - 1}/12`;
      return `${y}/${mm - 1}`;
    };

    const isFixed = fixedCosts.some((f: any) => f.id === itemId);
    const isDebt = debts.some((d: any) => d.id === itemId);

    if (type === 'fixed' || ((type === 'prediction' || type === 'prevCc') && isFixed)) {
      setFixedCosts((prev: any) => prev.map((i: any) => {
        if (i.id !== itemId) return i;
        if (!month) return null;
        if (i.startMonth === month) return null;
        return { ...i, endMonth: getPrevMonthStr(month) || i.endMonth };
      }).filter(Boolean));
    } else if (type === 'debt' || ((type === 'prediction' || type === 'prevCc') && isDebt)) {
      setDebts((prev: any) => prev.map((i: any) => {
        if (i.id !== itemId) return i;
        if (!month) return null;
        if (i.startMonth === month) return null;
        return { ...i, endMonth: getPrevMonthStr(month) || i.endMonth };
      }).filter(Boolean));
    } else if (type === 'income') {
      setIncomes((prev: any) => prev.map((i: any) => {
        if (i.id !== itemId) return i;
        if (!month) return i;
        if (i.startMonth === month) return null;
        return { ...i, endMonth: getPrevMonthStr(month) || i.endMonth };
      }).filter(Boolean));
    } else if ((type === 'prevCc' || type === 'prediction' || type === 'cash') && month) {
      const planIndex = planData.findIndex(p => p.month === month);
      if (type === 'prevCc' && planIndex === 0) {
        setPlanData(planData.map(p => p.month === month ? { 
          ...p, 
          initialPrevCcItems: (p.initialPrevCcItems || []).filter(i => i.id !== itemId) 
        } : p));
        return;
      }
      let targetMonth = month;
      if (type === 'prevCc' && planIndex > 0) targetMonth = planData[planIndex - 1].month;
      setMonthlyDashboardExpenses((prev: any) => ({
        ...prev,
        [targetMonth]: (prev[targetMonth] || []).filter((e: any) => e.id !== itemId)
      }));
    }
  }, [planData, fixedCosts, debts, setFixedCosts, setDebts, setIncomes, setPlanData, setMonthlyDashboardExpenses]);

  const toggleItemCreditCard = useCallback((type: string, itemId: string) => {
    if (type === 'fixed') {
      setFixedCosts((prev: any) => prev.map((item: any) => item.id === itemId ? { ...item, isCreditCard: !item.isCreditCard } : item));
    } else if (type === 'debt') {
      setDebts((prev: any) => prev.map((item: any) => item.id === itemId ? { ...item, isCreditCard: !item.isCreditCard } : item));
    }
  }, [setFixedCosts, setDebts]);

  const addItemToBreakdown = useCallback((type: string, month: string, isPlainMode: boolean) => {
    const id = Date.now().toString();
    const parsedMonth = Number(month.split('/')[1]);
    if (type === 'income') {
      setIncomes((prev: any) => [...prev, { id, name: '臨時収入', category: 'income', startMonth: month, endMonth: month, baseAmount: 0, priceChanges: [] }]);
    } else if (type === 'fixed') {
      setFixedCosts((prev: any) => [...prev, { id, name: '臨時支出', category: 'other', startMonth: month, endMonth: month, months: [parsedMonth], baseAmount: 0, isCreditCard: false, priceChanges: [] }]);
    } else if (type === 'debt') {
      setDebts((prev: any) => [...prev, { id, name: '臨時返済', category: 'debt', startMonth: month, endMonth: month, months: [parsedMonth], baseMonthlyAmount: 0, balance: 0, type: '借金', rate: 0, isCreditCard: false, priceChanges: [] }]);
    } else if (type === 'prevCc' || type === 'prediction' || type === 'cash') {
      const planIndex = planData.findIndex(p => p.month === month);
      if (type === 'prevCc' && planIndex === 0) {
        setPlanData(planData.map(p => p.month === month ? { 
          ...p, 
          initialPrevCcItems: [...(p.initialPrevCcItems || []), { id, name: '初期クレカ残高', amount: 0, category: 'other' }] 
        } : p));
        return;
      }
      let targetMonth = month;
      if (type === 'prevCc' && planIndex > 0) targetMonth = planData[planIndex - 1].month;
      setMonthlyDashboardExpenses((prev: any) => ({
        ...prev,
        [targetMonth]: [...(prev[targetMonth] || []), { id, amount: 0, memo: isPlainMode ? (type === 'cash' ? '現金払い' : 'カード利用') : 'カード利用', date: '追加', category: 'other', isCash: type === 'cash' }]
      }));
    }
  }, [planData, setIncomes, setFixedCosts, setDebts, setPlanData, setMonthlyDashboardExpenses]);

  return {
    handleAddExpense,
    handlePlanChange,
    updateItemCategory,
    updateItemAmount,
    toggleBusinessExpense,
    toggleCashExpense,
    handleDeleteExpense,
    ...settings,
    updateItemName,
    updateItemDate,
    deleteItem,
    toggleItemCreditCard,
    addItemToBreakdown
  };
};

export function useFinanceSettingsActions({
  fixedCosts, debts, setFixedCosts, setDebts, setIncomes, currentMonthStr, setCelebration,
}: Pick<UseFinanceActionsProps, 'fixedCosts' | 'debts' | 'setFixedCosts' | 'setDebts' |
  'setIncomes' | 'currentMonthStr'> & Partial<Pick<UseFinanceActionsProps, 'setCelebration'>>) {
  const handleSaveFixedCost = useCallback((editingFixedCost: any, setEditingFixedCost: (val: any) => void) => {
    if (!editingFixedCost) return;
    if (fixedCosts.find((f: any) => f.id === editingFixedCost.id)) {
      setFixedCosts(fixedCosts.map((f: any) => f.id === editingFixedCost.id ? editingFixedCost : f));
    } else {
      setFixedCosts([...fixedCosts, editingFixedCost]);
    }
    setEditingFixedCost(null);
  }, [fixedCosts, setFixedCosts]);

  const handleSaveDebt = useCallback((editingDebt: any, setEditingDebt: (val: any) => void) => {
    if (!editingDebt) return;

    const originalDebt = debts.find((d: any) => d.id === editingDebt.id);
    let newInitialAmount = editingDebt.initialAmount ?? editingDebt.balance;

    if (originalDebt && originalDebt.balance !== editingDebt.balance) {
      const diff = editingDebt.balance - originalDebt.balance;
      newInitialAmount = editingDebt.balance === 0 ? (originalDebt.initialAmount ?? originalDebt.balance)
        : Math.max(editingDebt.balance, (originalDebt.initialAmount ?? originalDebt.balance) + diff);
    }

    const debtToSave = {
      ...editingDebt,
      isPaidOff: editingDebt.balance === 0,
      lastPaymentMonth: editingDebt.balance === 0 ? currentMonthStr : originalDebt?.isPaidOff ? undefined : editingDebt.lastPaymentMonth,
      initialAmount: newInitialAmount
    };
    if (originalDebt) {
      setDebts(debts.map((d: any) => d.id === editingDebt.id ? debtToSave : d));
    } else {
      setDebts([...debts, debtToSave]);
    }
    setEditingDebt(null);
  }, [debts, setDebts, currentMonthStr]);

  const handleDebtCompletion = useCallback((debtId: string) => {
    const targetDebt = debts.find((d: any) => d.id === debtId);
    if (!targetDebt) return;

    const newDebts = debts.map((d: any) =>
      d.id === debtId ? {
        ...d,
        initialAmount: d.initialAmount ?? d.balance,
        isPaidOff: true,
        balance: 0,
        endMonth: currentMonthStr,
        lastPaymentMonth: currentMonthStr
      } : d
    );
    setDebts(newDebts);

    const allDebtsCleared = newDebts.length > 0 && newDebts.every((d: any) => d.isPaidOff);
    const sameTypeDebts = newDebts.filter((x: any) => x.type === targetDebt.type);
    const otherUnpaid = sameTypeDebts.filter((x: any) => x.id !== targetDebt.id && !x.isPaidOff);

    if (allDebtsCleared) {
      setCelebration?.({ type: 'all-debts-cleared' });
    } else if (otherUnpaid.length === 0 && sameTypeDebts.length > 0) {
      setCelebration?.({ type: 'all-type-cleared', debtType: targetDebt.type });
    } else {
      setCelebration?.({ type: 'debt-paid', debt: targetDebt });
    }
  }, [debts, currentMonthStr, setDebts, setCelebration]);

  const handleMonthlyPayment = useCallback((debtId: string) => {
    let triggeredCelebration = false;

    const newDebts = debts.map(d => {
      if (d.id !== debtId) return d;
      if (d.lastPaymentMonth === currentMonthStr) {
        if (d.paymentUndo) return { ...d, ...d.paymentUndo, paymentUndo: undefined };
        let previousBalance = d.balance + d.baseMonthlyAmount;
        if (d.rate > 0) {
          const monthlyRate = (d.rate / 100) / 12;
          previousBalance = Math.round((d.balance + d.baseMonthlyAmount) / (1 + monthlyRate));
        }
        return {
          ...d,
          balance: previousBalance,
          lastPaymentMonth: undefined,
          isPaidOff: false
        };
      }
      let interest = 0;
      let principal = d.baseMonthlyAmount;
      if (d.rate > 0 && d.balance > 0) {
        interest = Math.floor(d.balance * (d.rate / 100) / 12);
        principal = Math.max(0, d.baseMonthlyAmount - interest);
      }
      const newBalance = Math.max(0, d.balance - principal);
      const isPaidOff = newBalance === 0;
      if (isPaidOff) {
        triggeredCelebration = true;
      }
      return {
        ...d,
        initialAmount: d.initialAmount ?? d.balance,
        balance: newBalance,
        lastPaymentMonth: currentMonthStr,
        paymentUndo: { balance: d.balance, endMonth: d.endMonth, isPaidOff: d.isPaidOff, lastPaymentMonth: d.lastPaymentMonth },
        isPaidOff: isPaidOff,
        endMonth: isPaidOff ? currentMonthStr : d.endMonth
      };
    });

    setDebts(newDebts);

    if (triggeredCelebration) {
      const targetDebt = newDebts.find((d: any) => d.id === debtId);
      if (targetDebt) {
        const allDebtsCleared = newDebts.length > 0 && newDebts.every((d: any) => d.isPaidOff);
        const sameTypeDebts = newDebts.filter((x: any) => x.type === targetDebt.type);
        const otherUnpaid = sameTypeDebts.filter((x: any) => x.id !== targetDebt.id && !x.isPaidOff);

        if (allDebtsCleared) {
          setCelebration?.({ type: 'all-debts-cleared' });
        } else if (otherUnpaid.length === 0 && sameTypeDebts.length > 0) {
          setCelebration?.({ type: 'all-type-cleared', debtType: targetDebt.type });
        } else {
          setCelebration?.({ type: 'debt-paid', debt: targetDebt });
        }
      }
    }
  }, [debts, currentMonthStr, setDebts, setCelebration]);

  function handleSaveIncome(item: IncomeItem) {
    setIncomes((previous: IncomeItem[]) => previous.some(entry => entry.id === item.id)
      ? previous.map(entry => entry.id === item.id ? item : entry)
      : [...previous, item]);
  }

  function handleDeleteSetting(type: 'income' | 'fixed' | 'debt', id: string) {
    if (type === 'income') setIncomes((items: IncomeItem[]) => items.filter(item => item.id !== id));
    if (type === 'fixed') setFixedCosts((items: FixedCost[]) => items.filter(item => item.id !== id));
    if (type === 'debt') setDebts((items: Debt[]) => items.filter(item => item.id !== id));
  }

  return { handleSaveFixedCost, handleSaveDebt, handleDebtCompletion, handleMonthlyPayment,
    handleSaveIncome, handleDeleteSetting };
}
