import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, X, MessageCircle, Edit2, MousePointerClick, Sparkles } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { parseMonth } from '../utils/dateUtils';

interface MobileRoadmapProps {
  data: any[];
  isPlainMode: boolean;
  isDark: boolean;
  onEdit: (type: string, month: string) => void;
  currentMonth: string;
  planData: any[];
  categories: Record<string, { name: string, icon: string }>;
  onPlanChange: (index: number, field: string, value: any) => void;
  handleAiAdvice: (monthStr: string) => void;
  handleGenerateRecap: (mode: 'plain' | 'alt', targetMonth?: string) => void;
  handleGenerateMemo: (monthStr: string, row: any, onComplete: (memo: string) => void) => void;
  currentMonthStr: string;
}

const COLORS = ['#8b5cf6', '#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#6366f1', '#14b8a6', '#f43f5e', '#84cc16', '#06b6d4'];

const CustomPieTooltip = ({ active, payload, onClick, isPlainMode, selectedCategory }: any) => {
  if (active && payload && payload.length && !selectedCategory) {
    const data = payload[0].payload;
    return (
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="p-4 rounded-2xl border shadow-2xl transition-all tooltip-glass border-border text-primary"
        style={{ pointerEvents: 'none' }}
      >
        <div className="flex items-center gap-2 mb-3 border-b pb-2 border-border">
          <span className="text-xl">{data.icon}</span>
          <p className="font-bold text-lg">{data.name}</p>
        </div>
        <p className="font-mono font-bold text-xl mb-3">¥{data.value.toLocaleString()}</p>
        <div 
          className={`text-[10px] text-center pt-2 border-t border-border font-bold flex items-center justify-center gap-1 transition-transform ${'text-accent-secondary'}`}
        >
          <MousePointerClick className="w-3 h-3" />
          <span>{'タップして詳細を表示'}</span>
        </div>
      </motion.div>
    );
  }
  return null;
};

const MobileRoadmap: React.FC<MobileRoadmapProps> = ({ data, isPlainMode, isDark, onEdit, currentMonth, planData, categories, onPlanChange, handleAiAdvice, handleGenerateRecap, handleGenerateMemo, currentMonthStr }) => {
  const [currentIndex, setCurrentIndex] = useState(() => {
    const idx = data.findIndex(d => d.month === currentMonth);
    return idx >= 0 ? idx : 0;
  });

  const [isGeneratingMemo, setIsGeneratingMemo] = useState(false);

  React.useEffect(() => {
    const idx = data.findIndex(d => d.month === currentMonth);
    if (idx >= 0) {
      setCurrentIndex(idx);
    }
  }, [currentMonth]);

  const next = () => setCurrentIndex(prev => Math.min(data.length - 1, prev + 1));
  const prev = () => setCurrentIndex(prev => Math.max(0, prev - 1));

  const row = data[currentIndex];
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showMonthPicker, setShowMonthPicker] = useState(false);

  if (!row) return null;

  const categoryTotals = row.breakdowns.total.reduce((acc: Record<string, number>, item: any) => {
    if (item.isGroupedCc && item.items) {
      item.items.forEach((ccItem: any) => {
        const cat = ccItem.category || 'other';
        acc[cat] = (acc[cat] || 0) + ccItem.amount;
      });
    } else {
      const cat = item.category || 'other';
      acc[cat] = (acc[cat] || 0) + item.amount;
    }
    return acc;
  }, {} as Record<string, number>);

  const pieData = Object.entries(categoryTotals)
    .filter(([_, amount]) => (amount as number) > 0)
    .map(([cat, amount]) => ({
      name: categories[cat]?.name || cat,
      value: amount as number,
      icon: categories[cat]?.icon || '📦',
      key: cat
    }))
    .sort((a, b) => b.value - a.value);

  const getItemsForCategory = (catKey: string) => {
    const items: any[] = [];
    row.breakdowns.total.forEach((item: any) => {
      if (item.isGroupedCc && item.items) {
        item.items.forEach((ccItem: any) => {
          if ((ccItem.category || 'other') === catKey) {
            items.push(ccItem);
          }
        });
      } else {
        if ((item.category || 'other') === catKey) {
          items.push(item);
        }
      }
    });
    return items.sort((a, b) => b.amount - a.amount);
  };

  return (
    <div className="space-y-4">
      <AnimatePresence>
        {selectedCategory && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`fixed inset-0 z-[1050] flex items-center justify-center p-4 backdrop-blur-md bg-background-glass`} 
            onClick={() => setSelectedCategory(null)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-md p-6 rounded-3xl shadow-2xl max-h-[90vh] flex flex-col bg-card border border-border `} 
              onClick={e => e.stopPropagation()}
            >
            <div className="flex justify-between items-center mb-4 shrink-0">
              <h3 className={`text-lg font-bold flex items-center gap-2 ${'text-primary'}`}>
                <span>{categories[selectedCategory]?.icon}</span>
                <span>{categories[selectedCategory]?.name || selectedCategory}</span>
              </h3>
              <button onClick={() => setSelectedCategory(null)} className={`p-2 rounded-full hover:bg-black/5 ${'text-muted'}`}>
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="overflow-y-auto custom-scrollbar pr-2 space-y-2 flex-1">
              {getItemsForCategory(selectedCategory).map((item: any, idx: number) => (
                <div key={idx} className={`flex justify-between items-center p-3 rounded-xl border border-border ${'bg-background'}`}>
                  <div className="flex flex-col min-w-0 flex-1 mr-4">
                    <span className={`text-sm font-bold truncate text-primary`}>{item.name || item.memo || '名称未設定'}</span>
                    <span className={`text-[10px] ${'text-secondary'}`}>
                      {item.isFixed ? '固定費' : item.isDebt ? '借金返済' : item.isPrediction ? '予測' : item.isDashboard ? '変動費' : 'その他'}
                    </span>
                  </div>
                  <span className={`font-bold whitespace-nowrap ${'text-primary'}`}>¥{item.amount.toLocaleString()}</span>
                </div>
              ))}
            </div>
            
            <div className={`mt-4 pt-4 border-t shrink-0 flex justify-between items-center border-border`}>
              <span className="font-bold text-sm text-primary">合計</span>
              <span className={`font-bold text-lg ${'text-primary'}`}>
                ¥{pieData.find(p => p.key === selectedCategory)?.value.toLocaleString()}
              </span>
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showMonthPicker && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1050] flex items-center justify-center p-4 bg-background-glass backdrop-blur-md" 
            onClick={() => setShowMonthPicker(false)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-sm p-6 rounded-3xl shadow-2xl bg-card border border-border flex flex-col max-h-[80vh]`} 
              onClick={e => e.stopPropagation()}
            >
            <div className="flex justify-between items-center mb-4 shrink-0">
              <h3 className={`text-lg font-bold ${'text-primary'}`}>
                {'月を選択'}
              </h3>
              <button onClick={() => setShowMonthPicker(false)} className={`p-2 rounded-full hover:bg-black/5 ${'text-muted'}`}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto custom-scrollbar pr-2 space-y-2 flex-1">
              {data.map((d, idx) => (
                <button
                  key={d.month}
                  onClick={() => {
                    setCurrentIndex(idx);
                    setShowMonthPicker(false);
                  }}
                  className={`w-full text-left p-4 rounded-xl font-bold transition-all border ${
                    currentIndex === idx
                      ? 'bg-accent text-white border-accent'
                      : 'bg-background text-primary border-border hover:bg-muted/20'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span>{d.month}</span>
                    <span className="text-sm opacity-80">
                      {d.balance >= 0 ? `+¥${d.balance.toLocaleString()}` : `-¥${Math.abs(d.balance).toLocaleString()}`}
                    </span>
                  </div>
                </button>
              ))}
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={`kane-card p-4 space-y-3 `}>
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
          <button onClick={prev} disabled={currentIndex === 0} className={`p-2 rounded-full hover:bg-black/5 disabled:opacity-30 ${'text-primary'}`}>
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setShowMonthPicker(true)}
            className="text-xl font-bold px-4 py-1 transition-all flex items-center gap-2 hover:opacity-80 text-accent"
          >
            <span>{row.month}</span>
            <ChevronRight className="w-4 h-4 rotate-90 opacity-50" />
          </button>
          <button onClick={next} disabled={currentIndex === data.length - 1} className={`p-2 rounded-full hover:bg-black/5 disabled:opacity-30 ${'text-primary'}`}>
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-8">
          <div className="flex-1 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1 cursor-pointer" onClick={() => onEdit('income', row.month)}>
                <p className="text-[10px] font-bold text-muted">{'収入'}</p>
                <p className="text-lg font-bold text-success">¥{(row.actualIncome || 0).toLocaleString()}</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-muted">{'残高'}</p>
                <p className={`text-lg font-bold ${'text-accent'}`}>¥{(row.balance || 0).toLocaleString()}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 rounded-xl bg-card/50 border border-border cursor-pointer hover:bg-card/80 transition-colors" onClick={() => onEdit('fixed', row.month)}>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-primary">{'固定費'}</span>
                  {row.actualFixed !== row.actualFixedTotal && (
                    <span className={`text-[9px] font-bold ${'text-muted'}`}>
                      (発生: ¥{(row.actualFixedTotal || 0).toLocaleString()})
                    </span>
                  )}
                </div>
                <span className="font-bold text-primary">¥{(row.actualFixed || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-xl bg-card/50 border border-border cursor-pointer hover:bg-card/80 transition-colors" onClick={() => onEdit('debt', row.month)}>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-primary">{'借入返済'}</span>
                  {row.actualDebt !== row.actualDebtTotal && (
                    <span className={`text-[9px] font-bold ${'text-muted'}`}>
                      (発生: ¥{(row.actualDebtTotal || 0).toLocaleString()})
                    </span>
                  )}
                </div>
                <span className="font-bold text-primary">¥{(row.actualDebt || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-xl bg-card/50 border border-border cursor-pointer hover:bg-card/80 transition-colors" onClick={() => onEdit('prevCc', row.month)}>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-primary">{'前月クレカ'}</span>
                  {row.actualPrevCc !== row.actualPrevCcDashboard && !(row.breakdowns as any).prevCc.some((item: any) => item.isPrediction) && (
                    <span className={`text-[9px] font-bold ${'text-muted'}`}>
                      (変動: ¥{(row.actualPrevCcDashboard || 0).toLocaleString()})
                    </span>
                  )}
                  {(row.breakdowns as any).prevCc.some((item: any) => item.isPrediction) ? (
                    <span className={`text-[9px] font-bold ${'text-muted'}`}>
                      {'予測値'}
                    </span>
                  ) : (
                    (() => {
                      const prevMonthIdx = planData.findIndex(p => p.month === row.month) - 1;
                      if (prevMonthIdx >= 0) {
                        const prevMonthRow = planData[prevMonthIdx];
                        const limit = prevMonthRow.ccLimit || 1;
                        const usagePercent = (row.actualPrevCcDashboard / limit) * 100;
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
                <span className={`font-bold ${
                  (row.breakdowns as any).prevCc.some((item: any) => item.isPrediction) 
                    ? ('text-muted italic') 
                    : 'text-primary'
                }`}>
                  ¥{row.actualPrevCc.toLocaleString()}
                </span>
              </div>
              
              {((row as any).actualCashDashboard || 0) > 0 && (
                <div className="flex justify-between items-center p-3 rounded-xl bg-card/50 border border-border cursor-pointer hover:bg-card/80 transition-colors" onClick={() => onEdit('cash', row.month)}>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-primary">{'現金払い'}</span>
                  </div>
                  <span className="font-bold text-primary">¥{((row as any).actualCashDashboard || 0).toLocaleString()}</span>
                </div>
              )}
              
              <div className="flex justify-between items-center p-3 rounded-xl bg-card border border-border cursor-pointer hover:bg-card/80 transition-colors" onClick={() => onEdit('total', row.month)}>
                <span className="text-sm font-bold text-primary">合計支払</span>
                <span className={`text-lg font-bold text-primary`}>¥{(row.totalPay || 0).toLocaleString()}</span>
              </div>
              
              <div className="flex justify-between items-center p-3 rounded-xl bg-card border border-border">
                <span className="text-xs font-bold text-primary">クレカ枠</span>
                <div className="flex items-center gap-1">
                  <span className="text-xs font-bold text-muted">¥</span>
                  <input 
                    type="text" 
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={row.ccLimit ?? ''} 
                    onChange={(e) => {
                      const val = e.target.value === '' ? 0 : Number(e.target.value.replace(/[^0-9]/g, ''));
                      onPlanChange(currentIndex, 'ccLimit', val);
                    }}
                    className={`w-24 text-right font-bold bg-transparent border-none outline-none ${'text-primary'}`}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-4">
            {pieData.length > 0 && (
              <div className={`p-4 rounded-2xl h-full flex flex-col ${'bg-card/50'}`}>
                <p className="text-[10px] font-bold text-muted mb-4 text-center">カテゴリ別支払内訳</p>
                <div 
                  className="h-96 sm:h-96 landscape:h-80 w-full touch-none" 
                  onClick={(e) => e.stopPropagation()}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                         data={pieData}
                         cx="50%"
                         cy="50%"
                         innerRadius="45%"
                         outerRadius="92%"
                         paddingAngle={2}
                         dataKey="value"
                         stroke="none"
                         onClick={(entry: any) => {
                           const key = entry?.key || entry?.payload?.key;
                           if (key) setSelectedCategory(key);
                         }}
                      >
                        {pieData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={COLORS[index % COLORS.length]} 
                            className="cursor-pointer hover:opacity-80 transition-opacity"
                          />
                        ))}
                      </Pie>
                      <Tooltip 
                        isAnimationActive={true}
                        content={<CustomPieTooltip onClick={setSelectedCategory} isPlainMode={isPlainMode} selectedCategory={selectedCategory} />}
                        wrapperStyle={{ outline: 'none', pointerEvents: 'none', zIndex: 1000, transition: 'transform 0.2s ease-out' }}
                        contentStyle={{ backgroundColor: 'transparent', border: 'none' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap gap-2 justify-center mt-4">
                  {pieData.map((entry, index) => (
                    <div 
                      key={index} 
                      className="flex items-center gap-1 text-[10px] font-bold cursor-pointer hover:opacity-80"
                      onClick={() => setSelectedCategory(entry.key)}
                    >
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                      <span className="text-secondary">{entry.icon} {entry.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className={`p-4 rounded-2xl transition-colors ${'bg-card/50'}`}>
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-bold text-muted flex items-center gap-1">
              <MessageCircle className="w-3 h-3" /> メモ
            </p>
            <button
              onClick={async () => {
                setIsGeneratingMemo(true);
                await handleGenerateMemo(row.month, row, (memo) => {
                  onPlanChange(currentIndex, 'comment', memo);
                });
                setIsGeneratingMemo(false);
              }}
              disabled={isGeneratingMemo}
              className={`text-[10px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 transition-all ${
                'bg-primary/10 text-primary hover:bg-primary/20'
              } disabled:opacity-50`}
            >
              {isGeneratingMemo ? (
                <div className="w-2 h-2 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <Sparkles className="w-2 h-2" />
              )}
              {'AI生成'}
            </button>
          </div>
          <textarea
            value={row.comment || ''}
            onChange={(e) => onPlanChange(currentIndex, 'comment', e.target.value)}
            placeholder="メモを入力..."
            className={`w-full bg-transparent outline-none resize-none text-sm font-bold p-2 ${'text-primary placeholder-muted border border-border rounded-xl'}`}
            rows={3}
          />
        </div>

        <div className="pt-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleAiAdvice(row.month)}
            className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
              'bg-accent text-white shadow-md'
            }`}
          >
            <Sparkles className="w-5 h-5" />
            {`${row.month}のアドバイスを聞く`}
          </motion.button>
        </div>
      </div>
    </div>
  );
};

export default MobileRoadmap;
