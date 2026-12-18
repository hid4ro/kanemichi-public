import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy } from 'lucide-react';
import { Debt } from '../data';

interface DebtProgressProps {
  debts: Debt[];
  isPlainMode: boolean;
  isDark: boolean;
}

const parseMonth = (m: string) => {
  const [y, mm] = m.split('/').map(Number);
  return y * 12 + (mm - 1);
};

const DebtProgress: React.FC<DebtProgressProps> = ({ debts, isPlainMode, isDark }) => {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const calculateProgress = (filterFn: (d: Debt) => boolean) => {
    const filtered = debts.filter(filterFn);
    const totalInitial = filtered.reduce((sum, d) => {
      let initial = d.initialAmount;
      if ((initial === undefined || initial === 0) && d.isPaidOff) {
        if (d.startMonth && d.endMonth && d.baseMonthlyAmount) {
          const start = parseMonth(d.startMonth);
          const end = parseMonth(d.endMonth);
          const months = Math.max(1, end - start + 1);
          initial = months * d.baseMonthlyAmount;
        }
      }
      return sum + (initial || d.balance);
    }, 0);
    const currentBalance = filtered.reduce((sum, d) => sum + (d.isPaidOff ? 0 : d.balance), 0);
    const paidAmount = totalInitial - currentBalance;
    const progress = totalInitial > 0 ? (paidAmount / totalInitial) * 100 : 0;
    const remainingProgress = totalInitial > 0 ? (currentBalance / totalInitial) * 100 : 0;
    return { totalInitial, currentBalance, progress, remainingProgress, isComplete: totalInitial > 0 && currentBalance === 0, filteredDebts: filtered };
  };

  const categories = [
    { 
      label: '借金完済', 
      filter: (d: Debt) => d.type === '借金',
      color: 'bg-destructive',
      pieColor: 'var(--destructive)'
    },
    { 
      label: '分割払い完済', 
      filter: (d: Debt) => d.type === '分割払い',
      color: 'bg-warning',
      pieColor: 'var(--warning)'
    },
    { 
      label: '無利子完済', 
      filter: (d: Debt) => d.type === '無利子',
      color: 'bg-success',
      pieColor: 'var(--success)'
    },
    { 
      label: '合計', 
      filter: () => true,
      color: 'bg-accent',
      pieColor: 'var(--accent)'
    }
  ];

  const COLORS = ['var(--color-accent)', 'var(--color-ink)', 'var(--color-muted)', 'var(--color-rule)', 'var(--color-accent-deep)'];

  return (
    <div className={`kane-card space-y-4 `}>
      <h3 className="text-lg font-bold flex items-center gap-2 text-primary">
        <Trophy className="w-5 h-5 text-accent" />
        {'完済への道のり'}
      </h3>
      <div className="space-y-6">
        {categories.map((cat, i) => {
          const { totalInitial, currentBalance, progress, remainingProgress, isComplete, filteredDebts } = calculateProgress(cat.filter);
          if (totalInitial === 0) return null;

          const isExpanded = expandedIndex === i;

          const breakdownData = i === 3 
            ? categories.slice(0, 3).map(c => ({ 
                id: c.label, 
                name: c.label, 
                value: calculateProgress(c.filter).currentBalance, 
                color: c.pieColor 
              })).filter(d => d.value > 0)
            : filteredDebts.filter(d => d.balance > 0).map((d, idx) => ({ 
                id: d.id, 
                name: d.name, 
                value: d.balance, 
                color: COLORS[idx % COLORS.length] 
              }));

          return (
            <div 
              key={i} 
              className="space-y-2 cursor-pointer transition-colors hover:opacity-90"
              onClick={() => setExpandedIndex(isExpanded ? null : i)}
            >
              <div className="flex justify-between text-xs font-bold items-end gap-2">
                <span className={`truncate min-w-0 ${'text-secondary'}`}>{cat.label}</span>
                <div className="text-right shrink-0">
                  <span className={`block ${'text-primary'}`}>
                    {isComplete ? 'COMPLETED! (100%)' : `残り ¥${currentBalance.toLocaleString()} (${Math.round(progress)}%)`}
                  </span>
                  <span className="text-[10px] text-muted block">
                    (元金: ¥{totalInitial.toLocaleString()})
                  </span>
                </div>
              </div>
              
              <div className={`h-4 rounded-full overflow-hidden relative flex ${isPlainMode ? (isDark ? 'bg-border' : 'bg-zinc-100') : 'bg-border'}`}>
                {isExpanded && currentBalance > 0 ? (
                  breakdownData.map((item) => (
                    <div
                      key={item.id}
                      className="h-full transition-colors duration-500 hover:brightness-110"
                      style={{ 
                        width: `${(item.value / totalInitial) * 100}%`, 
                        backgroundColor: item.color
                      }}
                    />
                  ))
                ) : (
                  <div 
                    className={`h-full transition-colors duration-1000 ${cat.color} ${isComplete ? 'animate-pulse' : ''}`}
                    style={{ width: `${remainingProgress}%` }}
                  />
                )}
                
                {!isExpanded && (
                  <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white drop-shadow-md">
                    {isComplete ? '0%' : `${Math.round(remainingProgress)}%`}
                  </div>
                )}
              </div>

              {isComplete && (
                <div className={`text-center text-xs font-bold  ${'text-success'}`}>
                  {'おめでとうございます！完済です！'}
                </div>
              )}
              
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ opacity: 0, scaleY: 0 }}
                    animate={{ opacity: 1, scaleY: 1 }}
                    exit={{ opacity: 0, scaleY: 0 }}
                    transition={{ duration: 0.25, ease: "easeInOut" }}
                    style={{ overflow: "hidden", transformOrigin: "top" }}
                  >
                    <div className={`mt-3 p-3 rounded-xl text-xs space-y-2 ${'bg-background border border-border shadow-sm'}`}>
                      <p className="font-bold mb-2 border-b border-border pb-1 text-primary">内訳</p>
                      
                      {breakdownData.length === 0 && currentBalance === 0 ? (
                        <p className="opacity-50 text-secondary">完済済み</p>
                      ) : (
                        i === 3 ? (
                          breakdownData.map((item) => (
                            <div key={item.id} className="flex justify-between items-center text-primary">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                                <span>{item.name}</span>
                              </div>
                              <span className="font-mono">¥{item.value.toLocaleString()}</span>
                            </div>
                          ))
                        ) : (
                          filteredDebts.map((d) => (
                            <div key={d.id} className="flex justify-between items-center text-primary">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[filteredDebts.indexOf(d) % COLORS.length] }} />
                                <span>{d.name}</span>
                              </div>
                              <span className="font-mono">¥{d.balance.toLocaleString()}</span>
                            </div>
                          ))
                        )
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DebtProgress;
