import React from 'react';
import { Wallet, ArrowUp, ArrowDown, Plus, Check, Trophy, PartyPopper } from 'lucide-react';
import { Debt } from '../../../types/finance';
import { parseMonth } from '../../../utils/dateUtils';
import { getAmountForMonth } from '../../../utils/financeUtils';

interface DebtsSettingsProps {
  isPlainMode: boolean;
  isDark: boolean;
  texts: any;
  debtSortType: string;
  setDebtSortType: (type: any) => void;
  debtSortDirection: string;
  setDebtSortDirection: (dir: any) => void;
  setEditingDebt: (debt: any) => void;
  debts: Debt[];
  setDebts: (debts: Debt[]) => void;
  handleMonthlyPayment: (id: string) => void;
  currentMonthStr: string;
  setCelebration: (val: any) => void;
}

export default function DebtsSettings({
  isPlainMode,
  isDark,
  texts,
  debtSortType,
  setDebtSortType,
  debtSortDirection,
  setDebtSortDirection,
  setEditingDebt,
  debts,
  setDebts,
  handleMonthlyPayment,
  currentMonthStr,
  setCelebration
}: DebtsSettingsProps) {
  // Calculate cleared types for trophies
  const debtTypes = ['借金', '分割払い', '無利子'];
  const clearedTypes = debtTypes.filter(type => {
    const typeDebts = debts.filter(d => d.type === type);
    return typeDebts.length > 0 && typeDebts.every(d => d.isPaidOff);
  });
  const allDebtsCleared = debts.length > 0 && debts.every(d => d.isPaidOff);

  return (
    <div className={`kane-card relative `}>
      <div className="flex flex-row justify-between items-center gap-2 mb-6">
        <h3 className="text-lg font-bold flex items-center gap-1.5 text-primary shrink-0">
          <Wallet className="w-5 h-5 text-accent shrink-0" />
          <span className="truncate">{texts.debt}</span>
        </h3>
        <div className="flex items-center gap-1.5 justify-end min-w-0">
          <select
            value={debtSortType}
            onChange={(e) => setDebtSortType(e.target.value as any)}
            className={`text-[10px] p-1 rounded border outline-none bg-card text-primary border-border shrink-0`}
          >
            <option value="manual">手動</option>
            <option value="balance">残額順</option>
            <option value="payment">支払額順</option>
            <option value="endDate">終了日順</option>
          </select>
          {debtSortType !== 'manual' && (
            <button
              onClick={() => setDebtSortDirection(debtSortDirection === 'asc' ? 'desc' : 'asc')}
              className={`p-1 rounded border transition-colors bg-card text-primary hover:bg-accent-secondary/20 border-border shrink-0`}
            >
              {debtSortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
            </button>
          )}
          <button 
            onClick={() => setEditingDebt({ id: Date.now().toString(), name: '', category: 'debt', type: '借金', isCreditCard: false, rate: 0, balance: 0, startMonth: '', endMonth: '', months: [], baseMonthlyAmount: 0, priceChanges: [] })} 
            className={'bg-accent hover:bg-accent/80 text-white font-bold p-1.5 rounded-lg transition-all flex items-center justify-center shrink-0'}
            title={texts.addDebt}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {(clearedTypes.length > 0 || allDebtsCleared) && (
        <div className={`mb-6 p-4 rounded-2xl border ${'bg-warning/10 border-warning/20'}`}>
          <h4 className={`text-sm font-bold mb-3 flex items-center gap-2 ${'text-warning'}`}>
            <Trophy className="w-4 h-4" />
            {'完済実績'}
          </h4>
          <div className="flex flex-wrap gap-2">
            {allDebtsCleared && (
              <button
                onClick={() => setCelebration({ type: 'all-debts-cleared' })}
                className={`text-xs px-4 py-2 rounded-full font-bold flex items-center gap-1.5 transition-all hover:scale-105 ${'bg-gradient-to-r from-warning to-accent text-white shadow-md'}`}
              >
                <Trophy className="w-4 h-4" />
                完全完済達成！
              </button>
            )}
            {clearedTypes.map(type => (
              <button
                key={type}
                onClick={() => setCelebration({ type: 'all-type-cleared', debtType: type })}
                className={`text-xs px-3 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-all hover:scale-105 ${'bg-warning text-white shadow-md'}`}
              >
                <PartyPopper className="w-3 h-3" />
                {type}完済！
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-4">
        {[...debts]
          .sort((a, b) => {
            const aPaid = !!a.isPaidOff;
            const bPaid = !!b.isPaidOff;
            if (aPaid !== bPaid) return aPaid ? 1 : -1;

            if (debtSortType === 'balance') {
              const diff = a.balance - b.balance;
              return debtSortDirection === 'asc' ? diff : -diff;
            }
            if (debtSortType === 'payment') {
              const diff = getAmountForMonth(a, currentMonthStr) - getAmountForMonth(b, currentMonthStr);
              return debtSortDirection === 'asc' ? diff : -diff;
            }
            if (debtSortType === 'endDate') {
              if (!a.endMonth) return 1;
              if (!b.endMonth) return -1;
              const aVal = parseMonth(a.endMonth);
              const bVal = parseMonth(b.endMonth);
              const diff = aVal - bVal;
              return debtSortDirection === 'asc' ? diff : -diff;
            }
            return 0;
          })
          .map((debt, index) => (
          <div key={debt.id} className={`p-5 border rounded-2xl transition-all cursor-pointer group relative overflow-hidden ${debt.isPaidOff ? 'opacity-60 grayscale' : ''} ${'border-border hover:border-accent/50 bg-card'}`} onClick={() => setEditingDebt({ ...debt, priceChanges: debt.priceChanges || [], months: debt.months || [] })}>
            <div className="flex justify-between items-start mb-4">
              <div className="flex gap-3 items-start">
                {debtSortType === 'manual' && !debt.isPaidOff && (
                  <div className="flex flex-col gap-0.5 mt-1" onClick={(e) => e.stopPropagation()}>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        if (index === 0) return;
                        const realIndex = debts.findIndex(d => d.id === debt.id);
                        if (realIndex <= 0 || debts[realIndex - 1].isPaidOff) return;
                        const newDebts = [...debts];
                        [newDebts[realIndex - 1], newDebts[realIndex]] = [newDebts[realIndex], newDebts[realIndex - 1]];
                        setDebts(newDebts);
                      }}
                      className={`p-1 rounded hover:bg-white/10 ${index === 0 ? 'opacity-20 cursor-not-allowed' : 'opacity-100'} ${'text-muted'}`}
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        const realIndex = debts.findIndex(d => d.id === debt.id);
                        if (realIndex === debts.length - 1 || debts[realIndex + 1]?.isPaidOff) return;
                        const newDebts = [...debts];
                        [newDebts[realIndex + 1], newDebts[realIndex]] = [newDebts[realIndex], newDebts[realIndex + 1]];
                        setDebts(newDebts);
                      }}
                      className={`p-1 rounded hover:bg-white/10 ${(() => {
                        const realIndex = debts.findIndex(d => d.id === debt.id);
                        return realIndex === debts.length - 1 || debts[realIndex + 1]?.isPaidOff;
                      })() ? 'opacity-20 cursor-not-allowed' : 'opacity-100'} ${'text-muted'}`}
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                )}
                <div className="flex flex-row flex-wrap items-center gap-2 min-w-0">
                  <span className={`text-sm font-bold leading-tight transition-colors truncate ${'text-primary group-hover:text-accent'}`}>
                    {debt.name}
                  </span>
                  <div className="flex flex-wrap gap-1 shrink-0">
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold border ${debt.type === '借金' ? ('bg-accent/10 text-accent border-accent/20') : ('bg-card/50 text-muted border-border')}`}>
                      {debt.type}
                    </span>
                    {debt.isCreditCard && (
                      <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold border ${'bg-warning/10 text-warning border-warning/20'}`}>
                        {texts.frontBorrow}
                      </span>
                    )}
                    {debt.isPaidOff && (
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setCelebration({ type: 'debt-paid', debt });
                        }}
                        className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold flex items-center gap-1 transition-colors ${'bg-success/10 text-success border border-success/20 hover:bg-success/20'}`}
                        title="演出をもう一度見る"
                      >
                        <PartyPopper className="w-2.5 h-2.5" />
                        済
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0 ml-4">
                <div className={`text-[10px] font-semibold mb-0.5 ${'text-muted'}`}>残高</div>
                <div className={`text-xl font-bold tracking-tight ${'text-accent'}`}>
                  ¥{debt.balance.toLocaleString()}
                </div>
              </div>
            </div>
            <div className={`pt-3 mt-1 flex flex-wrap items-center justify-between gap-3 border-t ${'border-border'}`}>
              <div className={`flex flex-col ${'text-muted'}`}>
                <span className="text-[10px] font-semibold flex items-center gap-1">
                  {texts.monthlyAmount(getAmountForMonth(debt, currentMonthStr), debt.startMonth, debt.endMonth)}
                  {debt.priceChanges.length > 0 && (
                    <span className={`ml-1 px-1.5 py-0.5 rounded text-[9px] ${'bg-accent/10 text-accent'}`}>
                      {texts.hasChanges}
                    </span>
                  )}
                </span>
              </div>
              {!debt.isPaidOff && (
                <div className="flex items-center gap-2 ml-auto">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      if (debt.months && debt.months.length > 0 && !debt.months.includes(parseInt(currentMonthStr.split('/')[1]))) return;
                      handleMonthlyPayment(debt.id);
                    }}
                    className={`text-xs px-3 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                      (debt.lastPaymentMonth === currentMonthStr || (debt.months && debt.months.length > 0 && !debt.months.includes(parseInt(currentMonthStr.split('/')[1]))))
                        ? 'bg-card text-muted hover:bg-card/80 border border-border'
                        : 'bg-accent text-white hover:bg-accent/80 shadow-sm hover:shadow'
                    }`}
                    disabled={debt.months && debt.months.length > 0 && !debt.months.includes(parseInt(currentMonthStr.split('/')[1]))}
                  >
                    {(debt.lastPaymentMonth === currentMonthStr || (debt.months && debt.months.length > 0 && !debt.months.includes(parseInt(currentMonthStr.split('/')[1])))) && <Check className="w-3 h-3" />}
                    {(debt.lastPaymentMonth === currentMonthStr || (debt.months && debt.months.length > 0 && !debt.months.includes(parseInt(currentMonthStr.split('/')[1])))) ? '支払済' : '今月分払う'}
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
