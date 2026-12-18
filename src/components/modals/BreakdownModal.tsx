import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { ComputedPlanData, PlanData, Expense, FixedCost, Debt, Category } from '../../types/finance';
import { formatDateForInput, parseDateFromInput } from '../../utils/dateUtils';
import { getAmountForMonth } from '../../utils/financeUtils';

const AmountInput = ({ 
  initialAmount, 
  onAmountChange, 
  disabled, 
  isPlainMode 
}: { 
  initialAmount: number, 
  onAmountChange: (amount: number) => void, 
  disabled?: boolean,
  isPlainMode: boolean
}) => {
  const [localAmount, setLocalAmount] = useState(initialAmount === 0 ? '' : initialAmount.toString());

  useEffect(() => {
    setLocalAmount(initialAmount === 0 ? '' : initialAmount.toString());
  }, [initialAmount]);

  const handleBlur = () => {
    const numValue = Number(localAmount);
    if (!isNaN(numValue) && numValue !== initialAmount) {
      onAmountChange(numValue);
    }
  };

  return (
    <input 
      type="number" 
      value={localAmount} 
      onFocus={(e) => e.target.select()}
      onChange={(e) => setLocalAmount(e.target.value)}
      onBlur={handleBlur}
      disabled={disabled}
      className={`w-32 px-3 py-2 border rounded-xl font-bold text-right outline-none disabled:opacity-50 ${'bg-card border-border text-accent focus:border-accent'}`}
    />
  );
};

interface BreakdownModalProps {
  isPlainMode: boolean;
  breakdownModal: { type: 'fixed' | 'debt' | 'income' | 'prevCc' | 'prediction' | 'total' | 'cash', month: string };
  setBreakdownModal: (modal: { type: 'fixed' | 'debt' | 'income' | 'prevCc' | 'prediction' | 'total' | 'cash', month: string } | null) => void;
  computedPlanData: ComputedPlanData[];
  planData: PlanData[];
  monthlyDashboardExpenses: Record<string, Expense[]>;
  fixedCosts: FixedCost[];
  debts: Debt[];
  categories: Record<string, { name: string, icon: string }>;
  updateItemCategory: (type: string, id: string, month: string, category: Category) => void;
  updateItemDate: (id: string, date: string, month: string) => void;
  updateItemName: (type: string, id: string, name: string, month: string) => void;
  toggleItemCreditCard: (type: string, id: string) => void;
  toggleBusinessExpense: (month: string, id: string) => void;
  toggleCashExpense: (month: string, id: string) => void;
  updateItemAmount: (type: string, id: string, month: string, amount: number) => void;
  deleteItem: (type: string, id: string, month: string) => void;
  addItemToBreakdown: (type: string, month: string, isPlainMode: boolean) => void;
  texts: {
    frontBorrow: string;
  };
  onOpenCsvReconcile?: (month?: string) => void;
}

export default function BreakdownModal({
  isPlainMode,
  breakdownModal,
  setBreakdownModal,
  computedPlanData,
  planData,
  monthlyDashboardExpenses,
  fixedCosts,
  debts,
  categories,
  updateItemCategory,
  updateItemDate,
  updateItemName,
  toggleItemCreditCard,
  toggleBusinessExpense,
  toggleCashExpense,
  updateItemAmount,
  deleteItem,
  addItemToBreakdown,
  texts,
  onOpenCsvReconcile
}: BreakdownModalProps) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className={`fixed inset-0 backdrop-blur-md flex items-center justify-center z-50 p-4 bg-background-glass`}
    >
      <div className={`kane-card w-full max-w-lg max-h-[90vh] overscroll-behavior-none flex flex-col `}>
        <div className="overflow-y-auto p-1 custom-scrollbar">
          <div className="flex justify-between items-center mb-6">
          <div>
            <div className="flex items-center gap-3">
              <h3 className={`text-xl font-bold italic ${'text-primary'}`}>{breakdownModal.month} の内訳だよ</h3>
              {breakdownModal.type === 'prevCc' && onOpenCsvReconcile && (
                <button 
                  onClick={() => {
                    const idx = planData.findIndex(p => p.month === breakdownModal.month);
                    const targetMonth = idx > 0 ? planData[idx - 1].month : breakdownModal.month;
                    setBreakdownModal(null);
                    onOpenCsvReconcile(targetMonth);
                  }}
                  className={`text-xs px-2 py-1 rounded font-bold transition-colors ${'bg-accent/10 text-accent hover:bg-accent/20'}`}
                >
                  CSV照合
                </button>
              )}
            </div>
            <p className={`text-[10px] font-bold ${'text-muted'}`}>{'※しっかり管理しようね'}</p>
          </div>
          <button onClick={() => setBreakdownModal(null)} className={`transition-all hover:rotate-90 ${'text-muted hover:text-primary'}`}><X className="w-6 h-6" /></button>
        </div>
        <div className="space-y-4">
          {(() => {
            const row = computedPlanData.find(p => p.month === breakdownModal.month);
            if (!row) return null;
            
            let items: any[] = [];
            if (breakdownModal.type === 'prediction') {
              const dashboard = (monthlyDashboardExpenses[breakdownModal.month] || []).map(e => ({ ...e, name: e.memo, isDashboard: true }));
              const fixed = fixedCosts.filter(f => f.isCreditCard && getAmountForMonth(f, breakdownModal.month) > 0).map(f => ({ ...f, amount: getAmountForMonth(f, breakdownModal.month), isFixed: true }));
              const debt = debts.filter(d => d.isCreditCard && getAmountForMonth(d, breakdownModal.month) > 0).map(d => ({ ...d, amount: getAmountForMonth(d, breakdownModal.month), isDebt: true }));
              items = [...dashboard, ...fixed, ...debt];
            } else if (breakdownModal.type === 'cash') {
              items = (monthlyDashboardExpenses[breakdownModal.month] || []).filter(e => e.isCash).map(e => ({ ...e, name: e.memo, isDashboard: true }));
            } else {
              items = (row.breakdowns as any)[breakdownModal.type] || [];
            }

            if (!Array.isArray(items)) items = [];

            return (
              <>
                {items.map((item: any) => {
                  const amount = item.amount;
                  
                  if (item.isGroupedCc) {
                    return (
                      <div key={item.id} onClick={() => setBreakdownModal({ type: 'prevCc', month: breakdownModal.month })} className={`flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl border cursor-pointer transition-all ${'bg-card border-border hover:bg-card/80'}`}>
                        <div className="flex-1">
                          <div className={`font-bold text-primary`}>{item.name}</div>
                          <div className="flex items-center gap-2 mt-2">
                            <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${'bg-accent/20 text-accent'}`}>
                              {'詳細を見る'}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-bold ${'text-muted'}`}>¥</span>
                          <span className="w-32 px-3 py-2 font-bold text-right text-primary">{amount.toLocaleString()}</span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={item.id} className={`flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl border ${'bg-card/50 border-border'}`}>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <select 
                            value={item.category || (breakdownModal.type === 'income' ? 'income' : 'other')} 
                            onChange={(e) => updateItemCategory(breakdownModal.type, item.id, breakdownModal.month, e.target.value as Category)}
                            className={`text-sm bg-transparent border-none outline-none cursor-pointer hover:scale-105 transition-transform shrink-0 ${'text-accent'}`}
                          >
                            {Object.entries(categories)
                              .filter(([cat]) => breakdownModal.type === 'income' ? cat === 'income' : cat !== 'income')
                              .map(([cat, info]: [string, any]) => (
                              <option key={cat} value={cat} className="bg-card text-primary">{info.icon} {info.name}</option>
                            ))}
                          </select>
                          {item.isDashboard && (
                            <input 
                              type="date" 
                              value={formatDateForInput(item.date || '', breakdownModal.month)} 
                              onChange={(e) => {
                                const itemMonth = (breakdownModal.type === 'prevCc')
                                  ? (planData[planData.findIndex(p => p.month === breakdownModal.month) - 1]?.month || breakdownModal.month)
                                  : breakdownModal.month;
                                updateItemDate(item.id, parseDateFromInput(e.target.value), itemMonth);
                              }}
                              className={`w-24 text-[10px] font-bold shrink-0 bg-transparent border-none outline-none text-center ${'text-muted focus:text-accent'}`}
                            />
                          )}
                          <input 
                            type="text" 
                            value={item.name || item.memo} 
                            onChange={(e) => updateItemName(breakdownModal.type, item.id, e.target.value, breakdownModal.month)}
                            disabled={item.isPrediction || breakdownModal.type === 'total'}
                            className={`flex-1 min-w-0 bg-transparent font-bold text-primary border-none p-0 focus:ring-0 outline-none truncate ${item.isPrediction ? 'italic opacity-50' : ''}`}
                          />
                        </div>
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          {item.typeLabel && <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${'bg-card text-secondary'}`}>{item.typeLabel}</span>}
                          {(['fixed', 'debt'].includes(breakdownModal.type) || (breakdownModal.type === 'prediction' && (item.isFixed || item.isDebt))) && (
                            <button 
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                const type = item.isFixed ? 'fixed' : item.isDebt ? 'debt' : breakdownModal.type;
                                toggleItemCreditCard(type, item.id);
                              }}
                              className={`text-[9px] px-2 py-0.5 rounded-full font-bold transition-colors ${item.isCreditCard ? ('bg-accent/20 text-accent') : ('bg-card text-secondary hover:bg-card/80')}`}
                            >
                              {texts.frontBorrow}
                            </button>
                          )}
                          {breakdownModal.type === 'prediction' && item.isCreditCard && !item.isFixed && !item.isDebt && (
                            <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${'bg-accent/20 text-accent'}`}>{texts.frontBorrow}</span>
                          )}
                          {item.type && <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${'bg-card text-secondary'}`}>{item.type}</span>}
                          {item.isDashboard && (
                            <button 
                              onClick={() => {
                                const itemMonth = (breakdownModal.type === 'prevCc')
                                  ? (planData[planData.findIndex(p => p.month === breakdownModal.month) - 1]?.month || breakdownModal.month)
                                  : breakdownModal.month;
                                toggleBusinessExpense(itemMonth, item.id);
                              }}
                              className={`text-[9px] px-2 py-0.5 rounded-full font-bold transition-all border ${item.isBusinessExpense ? 'bg-success/20 text-success border-success/50 shadow-[0_0_8px_var(--success)]' : 'bg-card text-muted border-transparent hover:border-border'}`}
                            >
                              {item.isBusinessExpense ? ('経費計上中') : '経費にする？'}
                            </button>
                          )}
                          {item.isDashboard && (
                            <button 
                              onClick={() => {
                                const itemMonth = (breakdownModal.type === 'prevCc')
                                  ? (planData[planData.findIndex(p => p.month === breakdownModal.month) - 1]?.month || breakdownModal.month)
                                  : breakdownModal.month;
                                toggleCashExpense(itemMonth, item.id);
                              }}
                              className={`text-[9px] px-2 py-0.5 rounded-full font-bold transition-all border ${item.isCash ? 'bg-accent/20 text-accent border-accent shadow-[0_0_8px_var(--accent-primary)]' : 'bg-card text-muted border-transparent hover:border-border'}`}
                            >
                              {item.isCash ? '現金' : '現金？'}
                            </button>
                          )}
                          {item.isDashboard && <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${'bg-success/20 text-success'}`}>ダッシュボード</span>}
                          {item.isPrediction && <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${'bg-card text-muted'}`}>予測値</span>}
                          {item.interest !== undefined && item.interest > 0 && (
                            <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${'bg-destructive/20 text-destructive'}`}>
                              うち利息: ¥{item.interest.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 pt-3 sm:pt-0 border-t sm:border-none border-border/50 justify-between sm:justify-end">
                        <div className="flex items-center gap-1">
                          <span className={`text-xs font-bold ${'text-muted'}`}>¥</span>
                          {breakdownModal.type === 'total' ? (
                            <span className="w-32 px-3 py-2 font-bold text-right text-primary">{amount.toLocaleString()}</span>
                          ) : (
                            <AmountInput 
                              initialAmount={amount}
                              onAmountChange={(newAmount) => updateItemAmount(breakdownModal.type, item.id, breakdownModal.month, newAmount)}
                              disabled={item.isPrediction}
                              isPlainMode={isPlainMode}
                            />
                          )}
                        </div>
                        {!item.isPrediction && breakdownModal.type !== 'total' && (
                          <button 
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              deleteItem(breakdownModal.type, item.id, breakdownModal.month);
                            }} 
                            className={`p-2 transition-all hover:scale-125 rounded-full ${'text-muted hover:text-destructive hover:bg-destructive/10'}`}
                            title="削除"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {['income', 'fixed', 'debt', 'prevCc', 'prediction', 'cash'].includes(breakdownModal.type) && (
                  <button onClick={() => addItemToBreakdown(breakdownModal.type, breakdownModal.month, isPlainMode)} className={`w-full py-2.5 border border-dashed rounded-2xl transition-all flex items-center justify-center gap-2 text-xs font-bold ${'border-border text-muted hover:text-accent hover:border-accent'}`}>
                    <Plus className="w-4 h-4" /> {"項目を追加"}
                  </button>
                )}
              </>
            );
          })()}
          <div className={`pt-6 border-t flex justify-end ${'border-border'}`}>
            <button onClick={() => setBreakdownModal(null)} className={'bg-accent hover:bg-accent/80 text-white font-bold py-3 px-12 rounded-2xl transition-all'}>{'閉じるよ'}</button>
          </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
