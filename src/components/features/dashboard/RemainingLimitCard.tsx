import React from 'react';
import { CreditCard } from 'lucide-react';
import DashboardCommentary from '../../DashboardCommentary';

interface RemainingLimitCardProps {
  isPlainMode: boolean;
  remainingLimit: number;
  currentMonthLimit: number;
  currentExpensesTotal: number;
  texts: {
    ccRemaining: string;
    ccOverLimit: string;
    ccWarning: string;
  };
}

export default function RemainingLimitCard({
  isPlainMode,
  remainingLimit,
  currentMonthLimit,
  currentExpensesTotal,
  texts
}: RemainingLimitCardProps) {
  return (
    <div className="kane-card budget-book">
      <div className="budget-band">
        <h3><CreditCard size={20} />{texts.ccRemaining}</h3>
        <strong className="budget-figure">¥{remainingLimit.toLocaleString()}</strong>
        {remainingLimit < 5000 && <span className="budget-warning">{remainingLimit < 0 ? texts.ccOverLimit : texts.ccWarning}</span>}
      </div>
      <div className="budget-totals">
        <div>今月の支出: ¥{currentExpensesTotal.toLocaleString()}</div>
        <div>限界: ¥{currentMonthLimit.toLocaleString()}</div>
      </div>
      <div className="mt-2">
        <div className="w-full h-3 rounded-full overflow-hidden border relative bg-background border-border">
          <div 
            className="absolute top-0 left-0 h-full bg-accent"
            style={{ width: currentMonthLimit <= 0 ? (remainingLimit < 0 ? '100%' : '0%') : (remainingLimit < 0 ? '100%' : `${Math.max(0, Math.min(100, (remainingLimit / currentMonthLimit) * 100))}%`) }}
          />
        </div>
      </div>
      <div className={`mt-5 pt-4 border-t ${'border-border'}`}>
        <DashboardCommentary ratio={currentMonthLimit > 0 ? (currentMonthLimit - remainingLimit) / currentMonthLimit : 0} isPlainMode={isPlainMode} />
      </div>
    </div>
  );
}
