import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Reorder } from 'motion/react';
import RemainingLimitCard from './RemainingLimitCard';
import ExpenseInputForm from './ExpenseInputForm';
import ExpenseList from './ExpenseList';
import ExpenseCalendar from './ExpenseCalendar';
import AiAdviceStatusCard from './AiAdviceStatusCard';
import DebtProgress from '../../DebtProgress';
import DebtGraph from '../../DebtGraph';
import { SortableCard } from '../../ui/SortableCard';
import { Expense, Category, Debt, ComputedPlanData } from '../../../types/finance';

interface DashboardViewProps {
  isPlainMode: boolean;
  isDark: boolean;
  remainingLimit: number;
  currentMonthLimit: number;
  texts: any;
  categoryInput: string;
  setCategoryInput: (val: string) => void;
  categories: Record<string, { name: string, icon: string }>;
  amountInput: string;
  setAmountInput: (val: string) => void;
  isBusinessExpenseInput: boolean;
  setIsBusinessExpenseInput: (val: boolean) => void;
  isCashInput: boolean;
  setIsCashInput: (val: boolean) => void;
  memoInput: string;
  setMemoInput: (val: string) => void;
  handleAddExpense: (dateOverride?: string) => void;
  currentExpenses: Expense[];
  currentMonthStr: string;
  monthlyDashboardExpenses: Record<string, Expense[]>;
  setMonthlyDashboardExpenses: (val: Record<string, Expense[]> | ((prev: Record<string, Expense[]>) => Record<string, Expense[]>)) => void;
  toggleBusinessExpense: (month: string, id: string) => void;
  toggleCashExpense: (month: string, id: string) => void;
  handleAiAdvice: (month: string) => void;
  aiAdviceRef: React.RefObject<HTMLDivElement>;
  debts: Debt[];
  computedPlanData: ComputedPlanData[];
  dashboardOrder: string[];
  setDashboardOrder: (order: string[]) => void;
  onOpenCsvReconcile: () => void;
}

export default function DashboardView({
  isPlainMode,
  isDark,
  remainingLimit,
  currentMonthLimit,
  texts,
  categoryInput,
  setCategoryInput,
  categories,
  amountInput,
  setAmountInput,
  isBusinessExpenseInput,
  setIsBusinessExpenseInput,
  isCashInput,
  setIsCashInput,
  memoInput,
  setMemoInput,
  handleAddExpense,
  currentExpenses,
  currentMonthStr,
  monthlyDashboardExpenses,
  setMonthlyDashboardExpenses,
  toggleBusinessExpense,
  toggleCashExpense,
  handleAiAdvice,
  aiAdviceRef,
  debts,
  computedPlanData,
  dashboardOrder,
  setDashboardOrder,
  onOpenCsvReconcile
}: DashboardViewProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const filteredExpenses = selectedDate 
    ? currentExpenses.filter(exp => {
        if (!exp.date) return false;
        if (exp.date === selectedDate || exp.date === selectedDate.replace('/', '-')) return true;
        
        // If exp.date is YYYY/M/D, extract M/D to compare
        const parts = exp.date.split('/');
        if (parts.length === 3) {
          const md = `${parts[1]}/${parts[2]}`;
          if (md === selectedDate) return true;
        }
        return false;
      })
    : currentExpenses;

  const handleSelectDate = (dateStr: string | null) => {
    setSelectedDate(dateStr);
    if (dateStr) {
      setTimeout(() => {
        const el = document.getElementById('expense-list-container');
        if (el) {
          // Calculate offset to account for sticky headers if any, or just scroll to it
          const y = el.getBoundingClientRect().top + window.scrollY - 80; // 80px offset for padding/header
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
      }, 50);
    }
  };

  const handleAddExpenseForDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    const amountInputEl = document.querySelector('input[type="number"]') as HTMLInputElement;
    if (amountInputEl) {
      amountInputEl.focus();
    }
  };

  const handleAddExpenseSubmit = () => {
    if (selectedDate) {
      handleAddExpense(selectedDate);
    } else {
      handleAddExpense();
    }
  };

  const renderCard = (id: string) => {
    switch (id) {
      case 'aiAdvice':
        return (
          <SortableCard key={id} id={id} order={dashboardOrder} setOrder={setDashboardOrder} isPlainMode={isPlainMode} className="col-span-1 lg:col-span-2">
            <AiAdviceStatusCard 
              isPlainMode={isPlainMode}
              remainingLimit={remainingLimit}
              currentMonthStr={currentMonthStr}
              handleAiAdvice={handleAiAdvice}
              aiAdviceRef={aiAdviceRef}
            />
          </SortableCard>
        );
      case 'remaining':
        return (
          <SortableCard key={id} id={id} order={dashboardOrder} setOrder={setDashboardOrder} isPlainMode={isPlainMode}>
            <RemainingLimitCard 
              isPlainMode={isPlainMode}
              remainingLimit={remainingLimit}
              currentMonthLimit={currentMonthLimit}
              currentExpensesTotal={currentExpenses.filter(e => !e.isBusinessExpense).reduce((sum, e) => sum + e.amount, 0)}
              texts={texts}
            />
          </SortableCard>
        );
      case 'expenseCalendar':
        return (
          <SortableCard key={id} id={id} order={dashboardOrder} setOrder={setDashboardOrder} isPlainMode={isPlainMode}>
            <div className={`kane-card relative `}>
              <ExpenseCalendar
                isPlainMode={isPlainMode}
                currentMonthStr={currentMonthStr}
                currentExpenses={currentExpenses}
                selectedDate={selectedDate}
                onSelectDate={handleSelectDate}
                onAddExpenseForDate={handleAddExpenseForDate}
              />
            </div>
          </SortableCard>
        );
      case 'expenseInput':
        return (
          <SortableCard key={id} id={id} order={dashboardOrder} setOrder={setDashboardOrder} isPlainMode={isPlainMode}>
            <div className={`kane-card relative `}>
              {!isPlainMode && (
                <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                  <Plus className="w-32 h-32 text-accent rotate-12" />
                </div>
              )}
              
              <ExpenseInputForm 
                isPlainMode={isPlainMode}
                categoryInput={categoryInput}
                setCategoryInput={setCategoryInput}
                categories={categories}
                amountInput={amountInput}
                setAmountInput={setAmountInput}
                isBusinessExpenseInput={isBusinessExpenseInput}
                setIsBusinessExpenseInput={setIsBusinessExpenseInput}
                isCashInput={isCashInput}
                setIsCashInput={setIsCashInput}
                memoInput={memoInput}
                setMemoInput={setMemoInput}
                handleAddExpense={handleAddExpenseSubmit}
                texts={texts}
              />
            </div>
          </SortableCard>
        );
      case 'expenseList':
        return (
          <SortableCard key={id} id={id} order={dashboardOrder} setOrder={setDashboardOrder} isPlainMode={isPlainMode}>
            <div id="expense-list-container" className={`kane-card relative `}>
              <ExpenseList 
                isPlainMode={isPlainMode}
                currentExpenses={filteredExpenses}
                currentMonthStr={currentMonthStr}
                categories={categories}
                monthlyDashboardExpenses={monthlyDashboardExpenses}
                setMonthlyDashboardExpenses={setMonthlyDashboardExpenses}
                toggleBusinessExpense={toggleBusinessExpense}
                toggleCashExpense={toggleCashExpense}
                texts={texts}
                onOpenCsvReconcile={onOpenCsvReconcile}
              />
            </div>
          </SortableCard>
        );
      case 'debtProgress':
        return (
          <SortableCard key={id} id={id} order={dashboardOrder} setOrder={setDashboardOrder} isPlainMode={isPlainMode}>
            <DebtProgress debts={debts} isPlainMode={isPlainMode} isDark={isDark} />
          </SortableCard>
        );
      case 'debtGraph':
        const startingIndex = Math.max(0, computedPlanData.findIndex(d => d.month === currentMonthStr));
        const graphData = computedPlanData.slice(startingIndex);
        return (
          <SortableCard key={id} id={id} order={dashboardOrder} setOrder={setDashboardOrder} isPlainMode={isPlainMode}>
            <DebtGraph data={graphData} isPlainMode={isPlainMode} isDark={isDark} />
          </SortableCard>
        );
      default:
        return null;
    }
  };

  return (
    <div className="max-w-[4000px] mx-auto readable-text pb-32">
      <Reorder.Group as="div" axis="y" values={dashboardOrder} onReorder={setDashboardOrder} className="columns-1 md:columns-[420px] gap-4">
        {dashboardOrder.map(renderCard)}
      </Reorder.Group>
    </div>
  );
}
