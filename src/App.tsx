import React, { useState, useMemo, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import AiModal from './components/AiModal';
import BreakdownModal from './components/modals/BreakdownModal';
import FixedCostModal from './components/modals/FixedCostModal';
import DebtModal from './components/modals/DebtModal';
import Sidebar from './components/features/Sidebar';
import SettingsPanel from './components/features/SettingsPanel';
import PlanView from './components/features/PlanView';
import DashboardView from './components/features/dashboard/DashboardView';
import CsvReconcileModal from './components/modals/CsvReconcileModal';
import { LayoutDashboard, TableProperties, Settings, X, Trophy, AlertTriangle, Bot, Sparkles, PartyPopper, RefreshCw, Heart, Clock, ToggleLeft, ToggleRight, ThumbsDown, Smartphone, Monitor } from 'lucide-react';
import { useFinanceData } from './hooks/useFinanceData';
import { useTabState } from './hooks/useTabState';
import { useExpenseInput } from './hooks/useExpenseInput';
import { useModalStates } from './hooks/useModalStates';
import { useMonthlyPlanCalculation } from './hooks/useMonthlyPlanCalculation';
import { useFinanceActions } from './hooks/useFinanceActions';
import { Category, Expense, FixedCost, Debt, IncomeItem } from './types/finance';
import { PLAIN_TEXTS } from './constants';
import { parseMonth, getPrevMonthStr, getNextMonthStr } from './utils/dateUtils';
import { nextPlanRow } from './utils/calculations/planProjection';
import { isActiveInMonth, getAmountForMonth } from './utils/financeUtils';
import { useTheme } from './theme/useTheme';
import { useNotification } from './hooks/useNotification';
import { NotificationOverlay } from './components/ui/NotificationOverlay';

import { useOrientation } from './hooks/useOrientation';
export default function App() {
  const { isLandscape } = useOrientation();
  const currentMonthStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}/${now.getMonth() + 1}`;
  }, []);

  const { isDark } = useTheme();

  const {
    activeTab, setActiveTab,
    planViewMode, setPlanViewMode
  } = useTabState();

  const {
    amountInput, setAmountInput,
    memoInput, setMemoInput,
    categoryInput, setCategoryInput,
    isBusinessExpenseInput, setIsBusinessExpenseInput,
    isCashInput, setIsCashInput,
    clearInput
  } = useExpenseInput();

  const {
    editingFixedCost, setEditingFixedCost,
    editingDebt, setEditingDebt,
    breakdownModal, setBreakdownModal,
    csvModalMonth, setCsvModalMonth
  } = useModalStates();
  const {
    planData, setPlanData,
    fixedCosts, setFixedCosts,
    debts, setDebts,
    incomes, setIncomes,
    categories, setCategories,
    monthlyDashboardExpenses, setMonthlyDashboardExpenses,
  } = useFinanceData();
  const isPlainMode = true;
  const [fixedCostSortType, setFixedCostSortType] = useState<'name' | 'amount' | 'date'>('date');
  const [fixedCostSortDirection, setFixedCostSortDirection] = useState<'asc' | 'desc'>('asc');
  const [debtSortType, setDebtSortType] = useState<'name' | 'amount' | 'date'>('date');
  const [debtSortDirection, setDebtSortDirection] = useState<'asc' | 'desc'>('asc');

  const [dashboardOrder, setDashboardOrder] = useState<string[]>(() => {
    const defaultKeys = ['aiAdvice', 'remaining', 'expenseCalendar', 'expenseInput', 'expenseList', 'debtProgress', 'debtGraph'];
    try {
      const saved = localStorage.getItem('debt-demo:dashboardOrder');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Migration: replace 'expense' with 'expenseInput', 'expenseList'
        if (parsed.includes('expense')) {
          const idx = parsed.indexOf('expense');
          parsed.splice(idx, 1, 'expenseInput', 'expenseList');
        }
        const missingKeys = defaultKeys.filter(k => !parsed.includes(k));
        return [...parsed, ...missingKeys];
      }
      return defaultKeys;
    } catch (e) {
      return defaultKeys;
    }
  });

  const [settingsOrder, setSettingsOrder] = useState<string[]>(() => {
    const defaultKeys = ['fixedCosts', 'debts', 'categories', 'theme'];
    try {
      const saved = localStorage.getItem('debt-demo:settingsOrder');
      if (saved) {
        const parsed = JSON.parse(saved);
        const missingKeys = defaultKeys.filter(k => !parsed.includes(k));
        return [...parsed, ...missingKeys];
      }
      return defaultKeys;
    } catch (e) {
      return defaultKeys;
    }
  });

  useEffect(() => {
    localStorage.setItem('debt-demo:dashboardOrder', JSON.stringify(dashboardOrder));
  }, [dashboardOrder]);

  useEffect(() => {
    localStorage.setItem('debt-demo:settingsOrder', JSON.stringify(settingsOrder));
  }, [settingsOrder]);

  const computedPlanData = useMonthlyPlanCalculation(planData, fixedCosts, debts, incomes, monthlyDashboardExpenses, currentMonthStr);

  const currentMonthData = useMemo(() => computedPlanData.find(p => p.month === currentMonthStr), [computedPlanData, currentMonthStr]);
  const currentMonthLimit = currentMonthData?.ccLimit || 0;
  
  const currentExpenses = useMemo(() => monthlyDashboardExpenses[currentMonthStr] || [], [monthlyDashboardExpenses, currentMonthStr]);
  
  const totalExpensesForLimit = useMemo(() => currentExpenses
    .filter(exp => !exp.isBusinessExpense)
    .reduce((sum, exp) => sum + exp.amount, 0), [currentExpenses]);
    
  const remainingLimit = currentMonthLimit - totalExpensesForLimit;
  const extendPlan = () => setPlanData(previous => [...previous, nextPlanRow(previous.at(-1), currentMonthStr)]);

  const {toast, confirm, closeConfirm, showToast} = useNotification();
  const triggerExpenseEffect = () => showToast('支出を記録しました');
  const setCelebration = () => showToast('返済状況を更新しました');
  const [adviceMonth, setAdviceMonth] = useState('');
  const [messages, setMessages] = useState<{role:'model'|'user';text:string}[]>([]);
  const [reply, setReply] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const handleAiAdvice = (month: string) => {
    setAdviceMonth(month);
    setReply('');
    setMessages([{role:'model', text:'サンプルの助言です。今月の支出履歴を開いて、固定費と日々の買い物を見比べてみましょう。'}]);
  };
  const submitReply = () => {
    if (!reply.trim()) return;
    setMessages(previous => [...previous, {role:'user',text:reply.trim()}, {role:'model',text:'サンプルの返信です。返済計画で翌月の返済額と収入を一緒に確認できます。'}]);
    setReply('');
  };
  useEffect(() => messagesEndRef.current?.scrollIntoView({block:'nearest'}), [messages]);
  const handleGenerateRecap = () => handleAiAdvice(currentMonthStr);
  const handleGenerateMemo = (_month:string, _row:unknown, done:(text:string)=>void) => done('今月の固定費と返済予定を確認しました。');
  const {
    handleAddExpense,
    handlePlanChange,
    updateItemCategory,
    updateItemAmount,
    toggleBusinessExpense,
    toggleCashExpense,
    handleDeleteExpense,
    handleSaveFixedCost,
    handleSaveDebt,
    handleDebtCompletion,
    handleMonthlyPayment,
    updateItemName,
    updateItemDate,
    deleteItem,
    toggleItemCreditCard,
    addItemToBreakdown
  } = useFinanceActions({
    amountInput, memoInput, categoryInput, isBusinessExpenseInput, isCashInput,
    currentMonthStr, currentMonthLimit, remainingLimit,
    setAmountInput, setMemoInput, setIsBusinessExpenseInput, setIsCashInput,
    setMonthlyDashboardExpenses, triggerExpenseEffect, setCelebration,
    planData, fixedCosts, debts, setPlanData, setIncomes, setFixedCosts, setDebts,
    showToast
  });
  const texts = PLAIN_TEXTS;

  const usageRatio = currentMonthLimit > 0 ? (currentMonthLimit - remainingLimit) / currentMonthLimit : 0;
  let moodLevel = 'normal';
  if (usageRatio < 0.2) moodLevel = 'safe';
  else if (usageRatio < 0.5) moodLevel = 'normal';
  else if (usageRatio < 0.8) moodLevel = 'warning';
  else moodLevel = 'danger';

  const aiAdviceRef = useRef<HTMLDivElement>(null);

  const moodBgClass = moodLevel === 'danger' ? (isDark ? 'bg-red-950/10' : 'bg-red-50') : 
       moodLevel === 'warning' ? (isDark ? 'bg-orange-950/10' : 'bg-orange-50') : 
       (isDark ? 'bg-black/0' : 'bg-white/0');

  return (
    <div 
      className={`h-full w-full flex flex-col md:flex-row font-sans overflow-hidden relative transition-colors duration-1000 text-primary`}
    >
      {/* Mood Background for PLAIN Mode */}
      <div 
        className={`fixed top-0 left-0 w-full h-[100vh] z-[-15] pointer-events-none transition-opacity duration-1000 ${moodBgClass} ${isPlainMode && moodLevel !== 'safe' ? 'opacity-100' : 'opacity-0'}`} 
        style={{ height: '100vh' }}
      />
      {/* Custom Notifications Overlay */}
      <NotificationOverlay 
        toast={toast} 
        confirm={confirm} 
        onCloseConfirm={closeConfirm} 
        isPlainMode={isPlainMode} 
      />

      {/* Sidebar */}
      <Sidebar 
        isPlainMode={isPlainMode}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        planViewMode={planViewMode}
        setPlanViewMode={setPlanViewMode}
        isLandscape={isLandscape}
      />
      <main className={`flex-1 relative overflow-hidden w-full min-w-0 overscroll-behavior-none z-10 bg-transparent`}>
        <AnimatePresence mode="sync">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
            className={`w-full h-full overflow-y-auto p-4 pt-4 pb-32 md:p-8 ${isLandscape ? 'pb-4' : 'pb-32'}`}
          >
            {activeTab === 'dashboard' && (
              <DashboardView
                isPlainMode={isPlainMode}
                isDark={isDark}
                remainingLimit={remainingLimit}
                currentMonthLimit={currentMonthLimit}
                texts={texts}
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
                handleAddExpense={handleAddExpense}
                currentExpenses={currentExpenses}
                currentMonthStr={currentMonthStr}
                monthlyDashboardExpenses={monthlyDashboardExpenses}
                setMonthlyDashboardExpenses={setMonthlyDashboardExpenses}
                toggleBusinessExpense={toggleBusinessExpense}
                toggleCashExpense={toggleCashExpense}
                handleAiAdvice={handleAiAdvice}
                aiAdviceRef={aiAdviceRef}
                debts={debts}
                computedPlanData={computedPlanData}
                dashboardOrder={dashboardOrder}
                setDashboardOrder={setDashboardOrder}
                onOpenCsvReconcile={() => setCsvModalMonth(currentMonthStr)}
              />
            )}

            {activeTab === 'plan' && (
              <PlanView
                planViewMode={planViewMode}
                computedPlanData={computedPlanData}
                isPlainMode={isPlainMode}
                isDark={isDark}
                setBreakdownModal={setBreakdownModal}
                currentMonthStr={currentMonthStr}
                planData={planData}
                categories={categories}
                handlePlanChange={handlePlanChange}
                extendPlan={extendPlan}
                handleAiAdvice={handleAiAdvice}
                handleGenerateRecap={handleGenerateRecap}
                handleGenerateMemo={handleGenerateMemo}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsPanel
                isPlainMode={isPlainMode}
                isDark={isDark}
                fixedCostSortType={fixedCostSortType}
                setFixedCostSortType={setFixedCostSortType}
                fixedCostSortDirection={fixedCostSortDirection}
                setFixedCostSortDirection={setFixedCostSortDirection}
                setEditingFixedCost={setEditingFixedCost}
                fixedCosts={fixedCosts}
                setFixedCosts={setFixedCosts}
                debtSortType={debtSortType}
                setDebtSortType={setDebtSortType}
                debtSortDirection={debtSortDirection}
                setDebtSortDirection={setDebtSortDirection}
                setEditingDebt={setEditingDebt}
                debts={debts}
                setDebts={setDebts}
                handleMonthlyPayment={handleMonthlyPayment}
                currentMonthStr={currentMonthStr}
                categories={categories}
                setCategories={setCategories}
                settingsOrder={settingsOrder}
                setSettingsOrder={setSettingsOrder}
                setCelebration={setCelebration}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
      {/* Bottom Navigation - Universal - Hidden on PC */}
      <div className={`md:hidden ${isLandscape ? 'hidden' : ''} fixed bottom-0 left-0 right-0 z-50 px-4 py-3 pb-4 flex justify-between items-center backdrop-blur-md border-t transition-all duration-300 bg-nav border-nav-border text-primary shadow-default`}>
        <div className="max-w-2xl mx-auto w-full flex justify-between items-center">
          <div className="flex items-center gap-1">
             {/* Tab Navigation Icons */}
             <button 
               onClick={() => setActiveTab('dashboard')} 
               className={`p-2 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-accent text-white shadow-[0_0_10px_var(--accent-primary)]' : 'text-secondary hover:text-primary'}`}
             >
               <LayoutDashboard className="w-6 h-6" />
             </button>
             <button 
               onClick={() => setActiveTab('plan')} 
               className={`p-2 rounded-xl transition-all ${activeTab === 'plan' ? 'bg-accent text-white shadow-[0_0_10px_var(--accent-primary)]' : 'text-secondary hover:text-primary'}`}
             >
               <TableProperties className="w-6 h-6" />
             </button>
             <button 
               onClick={() => setActiveTab('settings')} 
               className={`p-2 rounded-xl transition-all ${activeTab === 'settings' ? 'bg-accent text-white shadow-[0_0_10px_var(--accent-primary)]' : 'text-secondary hover:text-primary'}`}
             >
               <Settings className="w-6 h-6" />
             </button>

             {activeTab === 'plan' && (
               <button 
                 onClick={() => setPlanViewMode(planViewMode === 'card' ? 'table' : 'card')}
                 className="p-2 rounded-xl transition-all bg-accent-secondary/20 text-accent hover:bg-accent-secondary/30 ml-1"
               >
                 {planViewMode === 'card' ? <Monitor className="w-6 h-6" /> : <Smartphone className="w-6 h-6" />}
               </button>
             )}
          </div>
          <div className="flex items-center gap-2">
            {/* Removed PLAIN toggle and related buttons */}
          </div>
        </div>
      </div>

      {/* Breakdown Modal */}
      <Suspense fallback={null}>
        <AnimatePresence>
          {breakdownModal && (
            <BreakdownModal
              isPlainMode={isPlainMode}
              breakdownModal={breakdownModal}
              setBreakdownModal={setBreakdownModal}
              computedPlanData={computedPlanData}
              planData={planData}
              monthlyDashboardExpenses={monthlyDashboardExpenses}
              fixedCosts={fixedCosts}
              debts={debts}
              categories={categories}
              updateItemCategory={updateItemCategory}
              updateItemDate={updateItemDate}
              updateItemName={updateItemName}
              toggleItemCreditCard={toggleItemCreditCard}
              toggleBusinessExpense={toggleBusinessExpense}
              toggleCashExpense={toggleCashExpense}
              updateItemAmount={updateItemAmount}
              deleteItem={deleteItem}
              addItemToBreakdown={addItemToBreakdown}
              texts={texts}
              onOpenCsvReconcile={(month?: string) => setCsvModalMonth(month || breakdownModal.month)}
            />
          )}
        </AnimatePresence>
      </Suspense>

      {/* Settings Modals (Fixed Cost) */}
      <Suspense fallback={null}>
        <AnimatePresence>
          {editingFixedCost && (
            <FixedCostModal
              isPlainMode={isPlainMode}
              isDark={isDark}
              editingFixedCost={editingFixedCost}
              setEditingFixedCost={setEditingFixedCost}
              categories={categories}
              fixedCosts={fixedCosts}
              setFixedCosts={setFixedCosts}
              saveFixedCost={() => handleSaveFixedCost(editingFixedCost, setEditingFixedCost)}
            />
          )}
        </AnimatePresence>
      </Suspense>

      {/* Settings Modals (Debt) */}
      <Suspense fallback={null}>
        <AnimatePresence>
          {editingDebt && (
            <DebtModal
              isPlainMode={isPlainMode}
              isDark={isDark}
              editingDebt={editingDebt}
              setEditingDebt={setEditingDebt}
              categories={categories}
              debts={debts}
              setDebts={setDebts}
              saveDebt={() => handleSaveDebt(editingDebt, setEditingDebt)}
            />
          )}
        </AnimatePresence>
      </Suspense>

      {adviceMonth && <AiModal isOpen isLoading={false} month={adviceMonth} messages={messages}
        aiName="家計アドバイザー（サンプル）" onClose={() => setAdviceMonth('')}
        aiReplyInput={reply} setAiReplyInput={setReply} onSubmitReply={submitReply}
        isPlainMode messagesEndRef={messagesEndRef} messagesContainerRef={messagesContainerRef} />}
      <CsvReconcileModal key={csvModalMonth ?? "closed"}
        isOpen={csvModalMonth !== null}
        onClose={() => setCsvModalMonth(null)}
        currentExpenses={(() => {
          if (!csvModalMonth) return [];
          const dashboardExpenses = (monthlyDashboardExpenses[csvModalMonth] || [])
            .filter(e => !e.isCash)
            .map(e => ({ ...e, sourceType: 'dashboard' as const, sourceId: e.id }));
          
          const activeFixedCosts = fixedCosts.filter(fc => 
            fc.isCreditCard && isActiveInMonth(fc, csvModalMonth)
          ).map(fc => {
            const amount = getAmountForMonth(fc, csvModalMonth);
            return {
              id: `fc-${fc.id}`,
              amount,
              memo: fc.name,
              date: '定期',
              category: fc.category,
              isCash: false,
              sourceType: 'fixedCost' as const,
              sourceId: fc.id
            };
          });

          const activeDebts = debts.filter(d => 
            d.isCreditCard && isActiveInMonth(d, csvModalMonth)
          ).map(d => {
            const amount = getAmountForMonth(d, csvModalMonth);
            return {
              id: `debt-${d.id}`,
              amount,
              memo: d.name,
              date: '借金',
              category: d.category,
              isCash: false,
              sourceType: 'debt' as const,
              sourceId: d.id
            };
          });

          return [...dashboardExpenses, ...activeFixedCosts, ...activeDebts];
        })()}
        currentMonthStr={csvModalMonth || currentMonthStr}
        isPlainMode={isPlainMode}
        isDark={isDark}
        categories={categories}
        onApplyChanges={(newExpenses) => {
          if (!csvModalMonth) return;

          const updatedDashboardExpenses = newExpenses.filter(e => e.sourceType === 'dashboard' || !e.sourceType);
          
          setMonthlyDashboardExpenses(prev => {
            const existingCashExpenses = (prev[csvModalMonth] || []).filter(e => e.isCash);
            return {
              ...prev,
              [csvModalMonth]: [
                ...existingCashExpenses,
                ...updatedDashboardExpenses.map(e => {
                  const { sourceType, sourceId, ...rest } = e;
                  return rest;
                })
              ]
            };
          });

          // Update fixed costs
          const updatedFixedCosts = newExpenses.filter(e => e.sourceType === 'fixedCost');
          if (updatedFixedCosts.length > 0) {
            setFixedCosts(prev => prev.map(fc => {
              const update = updatedFixedCosts.find(e => e.sourceId === fc.id);
              if (update) {
                // Add or update price change for this month
                const existingChangeIndex = fc.priceChanges.findIndex(pc => pc.startMonth === csvModalMonth);
                const newPriceChanges = [...fc.priceChanges];
                if (existingChangeIndex >= 0) {
                  newPriceChanges[existingChangeIndex] = { ...newPriceChanges[existingChangeIndex], amount: update.amount };
                } else {
                  newPriceChanges.push({ id: crypto.randomUUID(), startMonth: csvModalMonth, amount: update.amount });
                }
                return { ...fc, priceChanges: newPriceChanges };
              }
              return fc;
            }));
          }

          // Update debts
          const updatedDebts = newExpenses.filter(e => e.sourceType === 'debt');
          if (updatedDebts.length > 0) {
            setDebts(prev => prev.map(d => {
              const update = updatedDebts.find(e => e.sourceId === d.id);
              if (update) {
                // Add or update price change for this month
                const existingChangeIndex = d.priceChanges.findIndex(pc => pc.startMonth === csvModalMonth);
                const newPriceChanges = [...d.priceChanges];
                if (existingChangeIndex >= 0) {
                  newPriceChanges[existingChangeIndex] = { ...newPriceChanges[existingChangeIndex], amount: update.amount };
                } else {
                  newPriceChanges.push({ id: crypto.randomUUID(), startMonth: csvModalMonth, amount: update.amount });
                }
                return { ...d, priceChanges: newPriceChanges };
              }
              return d;
            }));
          }
        }}
      />
    </div>
  );
}
