import React from 'react';
import { CreditCard, ArrowUp, ArrowDown, Plus } from 'lucide-react';
import { FixedCost } from '../../../types/finance';
import { getAmountForMonth } from '../../../utils/financeUtils';

interface FixedCostsSettingsProps {
  isPlainMode: boolean;
  isDark: boolean;
  texts: any;
  fixedCostSortType: string;
  setFixedCostSortType: (type: any) => void;
  fixedCostSortDirection: string;
  setFixedCostSortDirection: (dir: any) => void;
  setEditingFixedCost: (cost: any) => void;
  fixedCosts: FixedCost[];
  setFixedCosts: (costs: FixedCost[]) => void;
  currentMonthStr: string;
}

export default function FixedCostsSettings({
  isPlainMode,
  isDark,
  texts,
  fixedCostSortType,
  setFixedCostSortType,
  fixedCostSortDirection,
  setFixedCostSortDirection,
  setEditingFixedCost,
  fixedCosts,
  setFixedCosts,
  currentMonthStr
}: FixedCostsSettingsProps) {
  return (
    <div className={`kane-card relative `}>
      <div className="flex flex-row justify-between items-center gap-2 mb-6">
        <h3 className="text-lg font-bold flex items-center gap-1.5 text-primary shrink-0">
          <CreditCard className="w-5 h-5 text-accent shrink-0" />
          <span className="truncate">{texts.fixedCost}</span>
        </h3>
        <div className="flex items-center gap-1.5 justify-end min-w-0">
          <select
            value={fixedCostSortType}
            onChange={(e) => setFixedCostSortType(e.target.value as any)}
            className={`text-[10px] p-1 rounded border outline-none bg-card text-primary border-border shrink-0`}
          >
            <option value="manual">手動</option>
            <option value="payment">金額順</option>
          </select>
          {fixedCostSortType !== 'manual' && (
            <button
              onClick={() => setFixedCostSortDirection(fixedCostSortDirection === 'asc' ? 'desc' : 'asc')}
              className={`p-1 rounded border transition-colors bg-card text-primary hover:bg-accent-secondary/20 border-border shrink-0`}
            >
              {fixedCostSortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
            </button>
          )}
          <button 
            onClick={() => setEditingFixedCost({ id: Date.now().toString(), name: '', category: 'other', isCreditCard: false, startMonth: '', endMonth: '', months: [], baseAmount: 0, priceChanges: [] })} 
            className={'bg-accent hover:bg-accent/80 text-white font-bold p-1.5 rounded-lg transition-all flex items-center justify-center shrink-0'}
            title={texts.addFixedCost}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="space-y-4">
        {[...fixedCosts]
          .sort((a, b) => {
            if (fixedCostSortType === 'payment') {
              const isASpecific = a.months && a.months.length > 0 && a.months.length < 12;
              const isBSpecific = b.months && b.months.length > 0 && b.months.length < 12;

              if (isASpecific && !isBSpecific) return 1;
              if (!isASpecific && isBSpecific) return -1;

              const diff = getAmountForMonth(a, currentMonthStr) - getAmountForMonth(b, currentMonthStr);
              return fixedCostSortDirection === 'asc' ? diff : -diff;
            }
            return 0;
          })
          .map((cost, index) => (
          <div key={cost.id} className={`p-4 border-2 rounded-2xl transition-all cursor-pointer group ${'border-border hover:border-accent/50 bg-card'}`} onClick={() => setEditingFixedCost({ ...cost, priceChanges: cost.priceChanges || [], months: cost.months || [] })}>
            <div className="flex justify-between items-start mb-2 gap-2">
              <div className="flex items-start gap-2 flex-1 min-w-0">
                {fixedCostSortType === 'manual' && (
                  <div className="flex flex-col gap-1 mr-2 shrink-0 mt-0.5" onClick={(e) => e.stopPropagation()}>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        if (index === 0) return;
                        const newCosts = [...fixedCosts];
                        [newCosts[index - 1], newCosts[index]] = [newCosts[index], newCosts[index - 1]];
                        setFixedCosts(newCosts);
                      }}
                      className={`p-0.5 rounded hover:bg-white/10 ${index === 0 ? 'opacity-20 cursor-not-allowed' : 'opacity-100'} ${'text-muted'}`}
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        if (index === fixedCosts.length - 1) return;
                        const newCosts = [...fixedCosts];
                        [newCosts[index + 1], newCosts[index]] = [newCosts[index], newCosts[index + 1]];
                        setFixedCosts(newCosts);
                      }}
                      className={`p-0.5 rounded hover:bg-white/10 ${index === fixedCosts.length - 1 ? 'opacity-20 cursor-not-allowed' : 'opacity-100'} ${'text-muted'}`}
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                )}
                <div className="flex flex-row items-center gap-2 flex-1 min-w-0">
                  <span className={`font-semibold transition-colors truncate min-w-0 ${'text-primary group-hover:text-accent'}`}>{cost.name}</span>
                  {cost.isCreditCard && <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-semibold whitespace-nowrap shrink-0 ${'bg-accent/20 text-accent'}`}>{texts.frontBorrow}</span>}
                </div>
              </div>
              <span className={`font-bold shrink-0 ${'text-accent'}`}>¥{getAmountForMonth(cost, currentMonthStr).toLocaleString()}</span>
            </div>
            <div className={`flex justify-between items-center text-[10px] font-semibold ${'text-muted'}`}>
              <span>{texts.startEnd(cost.startMonth, cost.endMonth)}</span>
              {cost.priceChanges.length > 0 && <span className={'text-accent'}>{texts.hasChanges}</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
