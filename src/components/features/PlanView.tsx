import React from 'react';
import { Edit2, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import MobileRoadmap from '../MobileRoadmap';
import { ComputedPlanData, PlanData } from '../../types/finance';

interface PlanViewProps {
  planViewMode: 'card' | 'table';
  computedPlanData: ComputedPlanData[];
  isPlainMode: boolean;
  isDark: boolean;
  setBreakdownModal: (modal: { type: 'fixed' | 'debt' | 'income' | 'prevCc' | 'prediction' | 'total' | 'cash', month: string } | null) => void;
  currentMonthStr: string;
  planData: PlanData[];
  categories: Record<string, { name: string, icon: string }>;
  handlePlanChange: (index: number, field: string, value: string) => void;
  extendPlan: () => void;
  handleAiAdvice: (monthStr: string) => void;
  handleGenerateRecap: (mode: 'plain' | 'alt', targetMonth?: string) => void;
  handleGenerateMemo: (monthStr: string, row: any, onComplete: (memo: string) => void) => void;
}

export default function PlanView({
  planViewMode,
  computedPlanData,
  isPlainMode,
  isDark,
  setBreakdownModal,
  currentMonthStr,
  planData,
  categories,
  handlePlanChange,
  extendPlan,
  handleAiAdvice,
  handleGenerateRecap,
  handleGenerateMemo
}: PlanViewProps) {
  return (
    <div className="mx-auto readable-text pb-20">
      <AnimatePresence mode="wait">
        {planViewMode === 'card' ? (
          <motion.div
            key="card"
            initial={{ rotateY: -90, opacity: 0 }}
            animate={{ rotateY: 0, opacity: 1 }}
            exit={{ rotateY: 90, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="max-w-2xl mx-auto"
          >
            <MobileRoadmap 
              data={computedPlanData} 
              isPlainMode={isPlainMode} 
              isDark={isDark}
              onEdit={(type, month) => setBreakdownModal({ type: type as 'fixed' | 'debt' | 'income' | 'prevCc' | 'prediction' | 'total' | 'cash', month })} 
              currentMonth={currentMonthStr}
              planData={planData}
              categories={categories}
              onPlanChange={handlePlanChange}
              handleAiAdvice={handleAiAdvice}
              handleGenerateRecap={handleGenerateRecap}
              handleGenerateMemo={handleGenerateMemo}
              currentMonthStr={currentMonthStr}
            />
          </motion.div>
        ) : (
          <motion.div
            key="table"
            initial={{ rotateY: -90, opacity: 0 }}
            animate={{ rotateY: 0, opacity: 1 }}
            exit={{ rotateY: 90, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="max-w-[4000px] mx-auto"
          >
            <div className={`kane-card w-full p-0 mb-8 `}>
          <div className="overflow-x-auto w-full">
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead className={`font-bold border-b ${'bg-background text-secondary border-border'}`}>
                <tr>
                  <th className="px-8 py-5">月</th>
                  <th className="px-8 py-5">{'収入'}</th>
                  <th className="px-8 py-5">{'固定費'}</th>
                  <th className="px-8 py-5">{'借入返済'}</th>
                  <th className="px-8 py-5">{'前月クレカ'}</th>
                  <th className="px-8 py-5">{'現金払い'}</th>
                  <th className={`px-8 py-5 font-bold ${'text-primary'}`}>{'合計支払'}</th>
                  <th className="px-8 py-5">{'収支'}</th>
                  <th className={`px-8 py-5 font-bold ${'text-accent'}`}>{'残高'}</th>
                  <th className="px-8 py-5">{'クレカ枠'}</th>
                  <th className="px-8 py-5">メモ</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${'divide-border/50'}`}>
                {computedPlanData.map((row, i) => (
                  <tr key={i} className={`transition-colors ${'hover:bg-card/30'} ${row.status === 'completed' ? 'opacity-30 grayscale' : ''} ${row.balance < 100000 ? ('bg-destructive/10') : ''}`}>
                    <td className={`px-8 py-5 font-bold ${'text-secondary'}`}>{row.month}</td>
                    <td className={`px-8 py-5 cursor-pointer transition-all ${'hover:bg-card/50'}`} onClick={() => setBreakdownModal({ type: 'income', month: row.month })}>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-success">¥{(row.actualIncome || 0).toLocaleString()}</span>
                        <Edit2 className={`w-3 h-3 ${'text-muted'}`} />
                      </div>
                    </td>
                    <td className={`px-8 py-5 cursor-pointer transition-all ${'hover:bg-card/50'}`} onClick={() => setBreakdownModal({ type: 'fixed', month: row.month })}>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-primary">¥{(row.actualFixed || 0).toLocaleString()}</span>
                          <Edit2 className={`w-3 h-3 ${'text-muted'}`} />
                        </div>
                        {row.actualFixed !== row.actualFixedTotal && (
                          <span className={`text-[9px] font-bold ${'text-muted'}`}>
                            (発生: ¥{(row.actualFixedTotal || 0).toLocaleString()})
                          </span>
                        )}
                      </div>
                    </td>
                    <td className={`px-8 py-5 cursor-pointer transition-all ${'hover:bg-card/50'}`} onClick={() => setBreakdownModal({ type: 'debt', month: row.month })}>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-primary">¥{(row.actualDebt || 0).toLocaleString()}</span>
                          <Edit2 className={`w-3 h-3 ${'text-muted'}`} />
                        </div>
                        {row.actualDebt !== row.actualDebtTotal && (
                          <span className={`text-[9px] font-bold ${'text-muted'}`}>
                            (発生: ¥{(row.actualDebtTotal || 0).toLocaleString()})
                          </span>
                        )}
                      </div>
                    </td>
                    <td className={`px-8 py-5 cursor-pointer transition-all ${'hover:bg-card/50'}`} onClick={() => setBreakdownModal({ type: 'prevCc', month: row.month })}>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className={`font-bold ${
                            row.breakdowns.prevCc.some(item => item.isPrediction) 
                              ? ('text-muted italic') 
                              : 'text-primary'
                          }`}>
                            ¥{(row.actualPrevCc || 0).toLocaleString()}
                          </span>
                          <Edit2 className={`w-3 h-3 ${'text-muted'}`} />
                        </div>
                        {row.actualPrevCc !== row.actualPrevCcDashboard && !row.breakdowns.prevCc.some(item => item.isPrediction) && (
                          <span className={`text-[9px] font-bold ${'text-muted'}`}>
                            (変動: ¥{(row.actualPrevCcDashboard || 0).toLocaleString()})
                          </span>
                        )}
                        {row.breakdowns.prevCc.some(item => item.isPrediction) ? (
                          <span className={`text-[9px] font-bold ${'text-muted'}`}>
                            {'予測値'}
                          </span>
                        ) : (
                          (() => {
                            const prevMonthIdx = planData.findIndex(p => p.month === row.month) - 1;
                            if (prevMonthIdx >= 0) {
                              const prevMonthRow = planData[prevMonthIdx];
                              const limit = prevMonthRow.ccLimit || 1;
                              const usagePercent = ((row.actualPrevCcDashboard || 0) / limit) * 100;
                              if (usagePercent > 80) {
                                return <span className={`text-[9px] font-bold ${'text-warning'}`}>
                                  {`使いすぎ注意(${Math.round(usagePercent)}%)`}
                                </span>;
                              }
                            }
                            return <span className={`text-[9px] font-bold ${'text-muted'}`}>
                              {'確定済'}
                            </span>;
                          })()
                        )}
                      </div>
                    </td>
                    <td className={`px-8 py-5 cursor-pointer transition-all ${'hover:bg-card/50'}`} onClick={() => setBreakdownModal({ type: 'cash', month: row.month })}>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-primary">¥{(row.actualCashDashboard || 0).toLocaleString()}</span>
                        <Edit2 className={`w-3 h-3 ${'text-muted'}`} />
                      </div>
                    </td>
                    <td className={`px-8 py-5 cursor-pointer transition-all ${'hover:bg-card/50'}`} onClick={() => setBreakdownModal({ type: 'total', month: row.month })}>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-primary">¥{(row.totalPay || 0).toLocaleString()}</span>
                        <Edit2 className={`w-3 h-3 ${'text-muted'}`} />
                      </div>
                    </td>
                    <td className={`px-8 py-5 font-bold ${(row.diff || 0) < 0 ? ('text-destructive') : 'text-success'}`}>
                      {(row.diff || 0) > 0 ? '+' : ''}¥{(row.diff || 0).toLocaleString()}
                    </td>
                    <td className={`px-8 py-5 font-bold ${'text-accent'}`}>¥{(row.balance || 0).toLocaleString()}</td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col">
                        <input 
                          type="number" 
                          value={row.ccLimit === 0 ? '' : row.ccLimit} 
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => handlePlanChange(i, 'ccLimit', e.target.value)} 
                          className={`w-32 px-3 py-2 border rounded transition-all outline-none font-bold text-right ${'bg-card border-border text-accent focus:border-accent'}`} 
                        />
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <input type="text" value={row.comment || ''} onChange={(e) => handlePlanChange(i, 'comment', e.target.value)} placeholder={'メモ'} className={`w-64 px-3 py-2 rounded transition-all outline-none text-xs font-bold ${'bg-transparent border border-border focus:border-accent text-secondary'}`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-8 flex justify-center">
          <button 
            onClick={extendPlan}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${'bg-card hover:bg-card/80 text-primary border border-border'}`}
          >
            <Plus className="w-5 h-5" />
            {'翌月を追加'}
          </button>
        </div>
      </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
