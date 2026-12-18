import React, { useState, useMemo } from 'react';
import { Trash2, Receipt, Search, ArrowUpDown } from 'lucide-react';
import { Expense, Category } from '../../../types/finance';
import { formatDateForInput, parseDateFromInput } from '../../../utils/dateUtils';

interface ExpenseListProps {
  isPlainMode: boolean;
  currentExpenses: Expense[];
  currentMonthStr: string;
  categories: Record<string, { name: string, icon: string }>;
  monthlyDashboardExpenses: Record<string, Expense[]>;
  setMonthlyDashboardExpenses: (val: Record<string, Expense[]> | ((prev: Record<string, Expense[]>) => Record<string, Expense[]>)) => void;
  toggleBusinessExpense: (month: string, id: string) => void;
  toggleCashExpense: (month: string, id: string) => void;
  texts: {
    expenseList: string;
    noExpense?: string;
  };
  onOpenCsvReconcile?: () => void;
}

export default function ExpenseList({
  isPlainMode,
  currentExpenses,
  currentMonthStr,
  categories,
  monthlyDashboardExpenses,
  setMonthlyDashboardExpenses,
  toggleBusinessExpense,
  toggleCashExpense,
  texts,
  onOpenCsvReconcile
}: ExpenseListProps) {
  const [sortConfig, setSortConfig] = useState<{ key: 'date' | 'amount', direction: 'asc' | 'desc' }>({ key: 'date', direction: 'desc' });

  const sortedExpenses = useMemo(() => {
    return [...currentExpenses].sort((a, b) => {
      if (sortConfig.key === 'date') {
        const dStrA = formatDateForInput(a.date || '', currentMonthStr) || '';
        const dStrB = formatDateForInput(b.date || '', currentMonthStr) || '';
        if (dStrA !== dStrB) {
          return sortConfig.direction === 'asc' ? dStrA.localeCompare(dStrB) : dStrB.localeCompare(dStrA);
        }
        // fallback to negative timestamp or id to preserve order when dates are the same
        return sortConfig.direction === 'asc' ? (a.id > b.id ? 1 : -1) : (a.id < b.id ? 1 : -1);
      } else {
        if (a.amount !== b.amount) return sortConfig.direction === 'asc' ? a.amount - b.amount : b.amount - a.amount;
        return 0;
      }
    });
  }, [currentExpenses, sortConfig, currentMonthStr]);

  const toggleSort = (key: 'date' | 'amount') => {
    if (sortConfig.key === key) {
      setSortConfig({ key, direction: sortConfig.direction === 'asc' ? 'desc' : 'asc' });
    } else {
      setSortConfig({ key, direction: 'desc' });
    }
  };

  if (currentExpenses.length === 0) {
    return (
      <div className="">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold flex items-center gap-2 text-primary">
            <Receipt className="w-5 h-5 text-accent" />
            {texts.expenseList}
          </h3>
          {onOpenCsvReconcile && (
            <button 
              onClick={onOpenCsvReconcile}
              className={`text-xs px-2 py-1 rounded font-bold transition-colors ${'bg-accent/10 text-accent hover:bg-accent/20'}`}
            >
              CSV照合
            </button>
          )}
        </div>
        <div className="text-center py-8">
          <p className={`font-bold ${'text-muted'}`}>
            {texts.noExpense || ('支出履歴はありません')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
        <h3 className="text-lg font-bold flex items-center gap-2 text-primary">
          <Receipt className="w-5 h-5 text-accent" />
          {texts.expenseList}
        </h3>
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={() => toggleSort('date')}
            className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded border transition-colors ${sortConfig.key === 'date' ? ('bg-accent/10 border-accent/30 text-accent') : 'bg-card text-muted border-border hover:border-accent/50'}`}
          >
            日付 <ArrowUpDown className="w-3 h-3" />
            {sortConfig.key === 'date' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
          </button>
          <button
            onClick={() => toggleSort('amount')}
            className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded border transition-colors ${sortConfig.key === 'amount' ? ('bg-accent/10 border-accent/30 text-accent') : 'bg-card text-muted border-border hover:border-accent/50'}`}
          >
            金額 <ArrowUpDown className="w-3 h-3" />
            {sortConfig.key === 'amount' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
          </button>
          {onOpenCsvReconcile && (
            <button 
              onClick={onOpenCsvReconcile}
              className={`text-xs ml-1 px-2 py-1 rounded font-bold transition-colors ${'bg-accent/10 text-accent hover:bg-accent/20'}`}
            >
              CSV照合
            </button>
          )}
        </div>
      </div>
      <div className="space-y-3">
        {sortedExpenses.map((exp, index) => (
          <div key={exp.id} className={`flex flex-col gap-2 p-3 rounded-xl border transition-all group bg-card ${'border-border hover:border-accent'}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 flex flex-col gap-1">
                <input 
                  type="text" 
                  value={exp.memo || ''} 
                  onChange={(e) => {
                    setMonthlyDashboardExpenses(prev => {
                      const monthExpenses = prev[currentMonthStr] || [];
                      return {
                        ...prev,
                        [currentMonthStr]: monthExpenses.map(eItem => eItem.id === exp.id ? { ...eItem, memo: e.target.value } : eItem)
                      };
                    });
                  }}
                  className={`w-full bg-transparent border-b border-border/50 pb-0.5 outline-none font-bold transition-colors text-sm ${'text-primary'}`}
                  placeholder={'内容を入力'}
                />
              </div>
              <div className="flex items-center gap-1 border-b border-border/50 pb-0.5">
                <span className={`text-xs font-bold ${'text-muted'}`}>¥</span>
                <input 
                  type="number" 
                  value={exp.amount === 0 ? '' : exp.amount} 
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => {
                    setMonthlyDashboardExpenses(prev => {
                      const monthExpenses = prev[currentMonthStr] || [];
                      return {
                        ...prev,
                        [currentMonthStr]: monthExpenses.map(eItem => eItem.id === exp.id ? { ...eItem, amount: Number(e.target.value) } : eItem)
                      };
                    });
                  }}
                  className={`w-20 text-right bg-transparent border-none outline-none font-black text-base ${'text-accent'}`}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 mt-1">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <select 
                  value={exp.category || 'other'} 
                  onChange={(e) => {
                    setMonthlyDashboardExpenses(prev => {
                      const monthExpenses = prev[currentMonthStr] || [];
                      return {
                        ...prev,
                        [currentMonthStr]: monthExpenses.map(eItem => eItem.id === exp.id ? { ...eItem, category: e.target.value as Category } : eItem)
                      };
                    });
                  }}
                  className={`bg-transparent border-none outline-none text-xs font-bold cursor-pointer w-20 shrink-0 ${'text-primary'}`}
                >
                  {Object.entries(categories).map(([cat, info]: [string, any]) => (
                    <option key={cat} value={cat} className="bg-card text-primary">{info.icon} {info.name}</option>
                  ))}
                </select>
                <input 
                  type="date" 
                  value={formatDateForInput(exp.date, currentMonthStr)} 
                  onChange={(e) => {
                    const newDateInput = e.target.value;
                    if (!newDateInput) return;
                    
                    const parsedDate = parseDateFromInput(newDateInput);
                    const [y, m] = newDateInput.split('-');
                    const newMonthStr = `${y}/${parseInt(m)}`;
                    
                    setMonthlyDashboardExpenses(prev => {
                      const monthExpenses = prev[currentMonthStr] || [];
                      const targetExpense = monthExpenses.find(eItem => eItem.id === exp.id);
                      if (!targetExpense) return prev;
                      
                      const updatedExpense = { ...targetExpense, date: parsedDate };

                      if (newMonthStr !== currentMonthStr) {
                        return {
                          ...prev,
                          [currentMonthStr]: monthExpenses.filter(eItem => eItem.id !== exp.id),
                          [newMonthStr]: [...(prev[newMonthStr] || []), updatedExpense]
                        };
                      } else {
                        return {
                          ...prev,
                          [currentMonthStr]: monthExpenses.map(eItem => eItem.id === exp.id ? updatedExpense : eItem)
                        };
                      }
                    });
                  }}
                  className={`text-[10px] font-bold bg-transparent border-none outline-none shrink-0 ${'text-muted'}`}
                />
              </div>
              
              <div className="flex items-center gap-1 shrink-0">
                <button 
                  onClick={() => toggleCashExpense(currentMonthStr, exp.id)}
                  className={`text-[9px] px-1.5 py-0.5 rounded font-bold transition-all border ${exp.isCash ? 'bg-accent/20 text-accent border-accent shadow-[0_0_8px_var(--accent-primary)]' : 'bg-card text-muted border-border hover:border-accent'}`}
                >
                  {exp.isCash ? '現金' : '現金？'}
                </button>
                <button 
                  onClick={() => toggleBusinessExpense(currentMonthStr, exp.id)}
                  className={`text-[9px] px-1.5 py-0.5 rounded font-bold transition-all border ${exp.isBusinessExpense ? 'bg-success/20 text-success border-success shadow-[0_0_8px_var(--success)]' : 'bg-card text-muted border-border hover:border-accent'}`}
                >
                  {exp.isBusinessExpense ? '経費' : '経費？'}
                </button>
                <button 
                  onClick={() => setMonthlyDashboardExpenses(prev => ({ ...prev, [currentMonthStr]: prev[currentMonthStr].filter(e => e.id !== exp.id) }))} 
                  className={`p-1 rounded transition-all border ${'bg-destructive/10 border-destructive/30 text-destructive hover:bg-destructive/20'}`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
