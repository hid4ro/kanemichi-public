import React, { useState, useMemo, useEffect } from 'react';
import { TrendingDown, X, MousePointerClick } from 'lucide-react';
import { ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, Cell, Legend, PieChart, Pie } from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import CustomLegend from './CustomLegend';

interface DebtGraphProps {
  data: any[];
  isPlainMode: boolean;
  isDark: boolean;
}

const CustomTooltip = ({ active, payload, label, onClick, isPlainMode, selectedMonth }: any) => {
  if (active && payload && payload.length && !selectedMonth) {
    const getLabel = (name: string) => {
      if (name === 'debtLoan') return '借金';
      if (name === 'debtInstallment') return '分割払い';
      if (name === 'debtNoInterest') return '無利子';
      if (name === 'balance') return '預金残高';
      return name;
    };

    return (
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="p-4 rounded-2xl border transition-colors tooltip-glass border-border text-primary"
        style={{ pointerEvents: 'none' }}
      >
        <p className="font-bold mb-3 text-lg border-b pb-2 border-border">{label}</p>
        <div className="space-y-2">
          {payload.filter((entry: any) => entry.value > 0).map((entry: any, index: number) => (
            <div key={index} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: entry.color }} />
                <span className="text-sm font-medium opacity-90">
                  {getLabel(entry.name)}
                </span>
              </div>
              <span className="font-mono font-bold text-base">¥{entry.value.toLocaleString()}</span>
            </div>
          ))}
        </div>
        <div 
          onClick={(e) => {
            e.stopPropagation();
            if (payload && payload.length > 0) {
              onClick(payload[0].payload);
            }
          }}
          className={`mt-3 text-xs text-center pt-2 font-bold flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-transform ${'text-accent-secondary'}`}
          style={{ pointerEvents: 'auto' }}
        >
          {isPlainMode ? (
            <>
              <MousePointerClick className="w-3 h-3" />
              <span>タップして詳細</span>
            </>
          ) : (
            <>
              <MousePointerClick className="w-3 h-3" />
              <span>タップして詳細を表示</span>
            </>
          )}
        </div>
      </motion.div>
    );
  }
  return null;
};

const DebtGraph: React.FC<DebtGraphProps> = ({ data, isPlainMode, isDark }) => {
  const [period, setPeriod] = useState<'3m' | '6m' | '1y' | 'all'>('6m');
  const [selectedMonth, setSelectedMonth] = useState<any>(null);
  const COLORS = ['var(--color-accent)', 'var(--color-ink)', 'var(--color-muted)', 'var(--color-rule)', 'var(--color-accent-deep)'];

  const filteredData = useMemo(() => {
    if (period === 'all') return data;
    const count = period === '3m' ? 3 : period === '6m' ? 6 : 12;
    return data.slice(0, count);
  }, [data, period]);

  const handleClick = (data: any) => {
    if (data) {
      setSelectedMonth(data);
    }
  };

  const sortedBreakdown = useMemo(() => {
    if (!selectedMonth || !selectedMonth.debtBreakdown) return [];
    return selectedMonth.debtBreakdown
      .filter((d: any) => d.balance > 0)
      .sort((a: any, b: any) => b.balance - a.balance);
  }, [selectedMonth]);

  return (
    <>
      <div 
        className={`kane-card relative transition-colors `}
      >
        <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
          <h3 className="text-lg font-bold flex items-center gap-2 text-primary">
            <TrendingDown className="w-5 h-5 text-accent" />
            {'債務残高と預金残高の推移'}
          </h3>
          <div className="flex gap-1">
            {(['3m', '6m', '1y', 'all'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`text-[10px] px-2 py-1 rounded-lg font-bold transition-colors ${
                  period === p
                    ? 'bg-accent text-white'
                    : 'bg-background text-muted hover:bg-accent/20 hover:text-accent'
                }`}
              >
                {p === '3m' ? '3ヶ月' : p === '6m' ? '6ヶ月' : p === '1y' ? '1年' : '全期間'}
              </button>
            ))}
          </div>
        </div>
        
        <div 
          className="h-[300px] w-full overflow-x-auto overflow-y-hidden" 
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ minWidth: filteredData.length > 8 ? `${filteredData.length * 44}px` : '100%', height: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={filteredData}
                margin={{ top: 10, right: 15, left: -15, bottom: 0 }}
                className="cursor-default"
              >
                <CartesianGrid strokeDasharray="3 3" stroke={'var(--border-default)'} vertical={false} />
                <XAxis dataKey="month" stroke={'var(--text-muted)'} fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke={'var(--text-muted)'} fontSize={10} tickLine={false} axisLine={false} tickFormatter={(value) => `¥${(value / 10000).toFixed(0)}k`} />
                <Tooltip 
                  isAnimationActive={false}
                  content={<CustomTooltip onClick={handleClick} isPlainMode={isPlainMode} selectedMonth={selectedMonth} />}
                  cursor={{ fill: 'var(--text-muted)', opacity: 0.1 }}
                  wrapperStyle={{ outline: 'none', pointerEvents: 'none', zIndex: 1000, transition: 'transform 0.2s ease-out' }}
                  contentStyle={{ backgroundColor: 'transparent', border: 'none' }}
                />
                <Legend content={<CustomLegend />} />
                <Bar
                  isAnimationActive={false}
                  dataKey="debtLoan" 
                  name={'借金'}
                  stackId="debt"
                  fill="var(--color-accent)"
                  radius={[0, 0, 0, 0]}
                  barSize={filteredData.length > 12 ? 14 : 20} 
                  cursor="pointer"
                />
                <Bar
                  isAnimationActive={false}
                  dataKey="debtInstallment" 
                  name={'分割払い'}
                  stackId="debt"
                  fill="var(--color-muted)"
                  radius={[0, 0, 0, 0]}
                  barSize={filteredData.length > 12 ? 14 : 20} 
                  cursor="pointer"
                />
                <Bar
                  isAnimationActive={false}
                  dataKey="debtNoInterest" 
                  name={'無利子'}
                  stackId="debt"
                  fill="var(--color-rule)"
                  radius={[0, 0, 0, 0]}
                  barSize={filteredData.length > 12 ? 14 : 20} 
                  cursor="pointer"
                />
                <Bar
                  isAnimationActive={false}
                  dataKey="balance" 
                  name={'預金残高'}
                  fill="var(--color-ink)"
                  radius={[0, 0, 0, 0]}
                  barSize={filteredData.length > 12 ? 14 : 20} 
                  cursor="pointer"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        {filteredData.length > 8 && (
          <p className="text-[10px] text-muted text-right mt-1">※ 横にスクロールして推移を確認できます</p>
        )}
      </div>

      <AnimatePresence>
        {selectedMonth && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[1050] flex items-center justify-center p-4 bg-background-glass backdrop-blur-md landscape:items-start" 
            onClick={() => setSelectedMonth(null)}
          >
            <div className={`w-full max-w-md p-6 rounded-3xl ${'bg-card'} border border-border  max-h-[85vh] flex flex-col landscape:max-w-3xl landscape:h-[85vh]`} onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-6 shrink-0">
                <h3 className={`text-lg font-bold ${'text-primary'}`}>
                  {selectedMonth.month} の債務内訳
                </h3>
                <button onClick={() => setSelectedMonth(null)} className={`p-2 rounded-full hover:bg-black/5 ${'text-muted'}`}>
                  <X className="w-5 h-5" />
                </button>
              </div>

              {sortedBreakdown.length > 0 ? (
                <div className="flex flex-col landscape:flex-row landscape:gap-8 overflow-hidden flex-1">
                  <div className="h-72 sm:h-80 landscape:h-full w-full mb-6 landscape:w-1/2 landscape:mb-0 shrink-0 touch-none min-h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie isAnimationActive={false}
                          data={sortedBreakdown}
                          cx="50%"
                          cy="50%"
                          innerRadius="45%"
                          outerRadius="85%"
                          paddingAngle={5}
                          dataKey="balance"
                          nameKey="name"
                        >
                            {sortedBreakdown.map((entry: any, index: number) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                            ))}
                          </Pie>
                          <Tooltip 
                            isAnimationActive={false}
                            formatter={(value: number) => `¥${value.toLocaleString()}`}
                            contentStyle={{ 
                              backgroundColor: 'var(--color-paper)',
                              borderColor: 'var(--border-default)', 
                              borderRadius: 'var(--radius-input)',
                              color: 'var(--color-ink)'
                            }}
                            itemStyle={{ color: 'var(--color-ink)', fontWeight: 'bold' }}
                            wrapperStyle={{ outline: 'none', pointerEvents: 'none', zIndex: 1000, transition: 'transform 0.2s ease-out' }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                  </div>

                  <div className="flex-1 flex flex-col overflow-hidden landscape:w-1/2">
                    <div className="space-y-3 overflow-y-auto flex-1 pr-2 custom-scrollbar">
                      {sortedBreakdown
                        .map((item: any, index: number) => (
                          <div key={item.id} className={`flex justify-between items-center p-3 rounded-xl border ${'bg-background border-border'}`}>
                            <div className="flex items-center gap-3">
                              <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                              <div className="flex flex-col">
                                <span className={`text-xs font-bold text-primary`}>{item.name}</span>
                                <span className={`text-[10px] text-muted`}>{item.type}</span>
                              </div>
                            </div>
                            <span className={`font-bold ${'text-primary'}`}>¥{item.balance.toLocaleString()}</span>
                          </div>
                        ))}
                    </div>
                    <div className={`mt-4 pt-4 border-t flex justify-between items-center border-border shrink-0`}>
                      <span className="font-bold text-sm text-primary">合計</span>
                      <span className={`font-bold text-lg ${'text-primary'}`}>
                        ¥{selectedMonth.totalDebt.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className={`font-bold text-muted`}>
                    {'債務はありません'}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default DebtGraph;
