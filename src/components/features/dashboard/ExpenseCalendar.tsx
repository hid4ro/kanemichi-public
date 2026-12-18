import React, { useMemo } from 'react';
import { Expense } from '../../../types/finance';
import { Crown } from 'lucide-react';

interface ExpenseCalendarProps {
  isPlainMode: boolean;
  currentMonthStr: string;
  currentExpenses: Expense[];
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
  onAddExpenseForDate: (date: string) => void;
}

const calendarHeading = '📅 支出カレンダー';

export default function ExpenseCalendar({
  currentMonthStr,
  currentExpenses,
  selectedDate,
  onSelectDate,
  onAddExpenseForDate
}: ExpenseCalendarProps) {
  // Parse current month
  const [yearStr, monthStr] = currentMonthStr.split('/');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);

  // Generate calendar days
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay(); // 0 = Sunday, 1 = Monday, ...

  // Filter out business expenses
  const displayExpenses = useMemo(() => {
    return currentExpenses.filter(exp => !exp.isBusinessExpense);
  }, [currentExpenses]);

  // Calculate daily totals
  const dailyTotals = useMemo(() => {
    const totals: Record<number, number> = {};
    displayExpenses.forEach(exp => {
      if (!exp.date) return;
      const parts = exp.date.split('/');
      if (parts.length >= 2) {
        const day = parts.length === 3 ? parseInt(parts[2], 10) : parseInt(parts[1], 10);
        totals[day] = (totals[day] || 0) + exp.amount;
      } else if (exp.date.includes('-')) {
        const parts = exp.date.split('-');
        if (parts.length >= 3) {
          const day = parseInt(parts[2], 10);
          totals[day] = (totals[day] || 0) + exp.amount;
        }
      }
    });
    return totals;
  }, [displayExpenses]);

  const screenClass = (amount: number) => {
    if (!amount) return '';
    if (amount < 2000) return 'screen-low';
    if (amount < 5000) return 'screen-mid';
    if (amount < 8000) return 'screen-high';
    return 'screen-full';
  };

  const renderDays = () => {
    const days = [];
    const weekDays = ['日', '月', '火', '水', '木', '金', '土'];
    
    // Header
    weekDays.forEach(day => {
      days.push(
        <div key={`header-${day}`} className={`text-center text-[10px] font-bold py-1 ${'text-muted-foreground'}`}>
          {day}
        </div>
      );
    });

    // Empty slots before 1st day
    for (let i = 0; i < firstDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="p-1"></div>);
    }

    // Days
    for (let i = 1; i <= daysInMonth; i++) {
      const amount = dailyTotals[i] || 0;
      const dateStr = `${month}/${i}`;
      const isSelected = selectedDate === dateStr;

      const isNMD = amount === 0 && new Date(year, month - 1, i) <= new Date(); // Only count past/today as NMD

      const dayExpenses = displayExpenses.filter(exp => {
        if (!exp.date) return false;
        const parts = exp.date.split('/');
        if (parts.length >= 2) {
          const day = parts.length === 3 ? parseInt(parts[2], 10) : parseInt(parts[1], 10);
          if (day === i) return true;
        }
        if (exp.date.includes('-')) {
          const parts = exp.date.split('-');
          if (parts.length >= 3 && parseInt(parts[2], 10) === i) return true;
        }
        return false;
      });

      days.push(
        <div 
          key={`day-${i}`} 
          className={`ledger-day ${isSelected ? 'day-selected' : ''}`}
        >
          <button type="button" className={`day-select ${screenClass(amount)}`}
            aria-pressed={isSelected} onClick={() => onSelectDate(isSelected ? null : dateStr)}>
            <span>{i}</span>
            {amount > 0 ? <small>{amount >= 10000 ? `${Math.floor(amount/1000)}k` : amount}</small>
              : isNMD && <Crown size={13} />}
          </button>

          {/* Quick Add Button */}
          {isSelected && (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onAddExpenseForDate(dateStr);
              }}
              className="day-add"
            >
              +
            </button>
          )}

          {/* Tooltip */}
          {isSelected && dayExpenses.length > 0 && (
            <div 
              className={`bring-to-front absolute bottom-full mb-2 w-max max-w-[200px] p-2 rounded-lg shadow-xl z-[100] text-left
                ${'bg-paper border border-ink text-ink'}
                ${(i + firstDayOfWeek - 1) % 7 === 0 ? 'left-0' : (i + firstDayOfWeek - 1) % 7 === 6 ? 'right-0' : 'left-1/2 -translate-x-1/2'}
              `}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => { e.stopPropagation(); }}
            >
              <div className="font-bold border-b border-gray-500/30 pb-1 mb-1 text-[10px]">{month}/{i}の支出</div>
              <div className="max-h-32 overflow-y-auto custom-scrollbar flex flex-col gap-1 pr-3 overscroll-contain">
                {dayExpenses.map(exp => (
                  <div key={exp.id} className="flex justify-between gap-3 text-[10px]">
                    <span className="truncate flex-1">{exp.memo || exp.category}</span>
                    <span className="font-mono whitespace-nowrap">¥{exp.amount.toLocaleString()}</span>
                  </div>
                ))}
              </div>
              {/* Triangle pointer */}
              <div className={`absolute top-full border-4 border-transparent ${'border-t-ink'} ${(i + firstDayOfWeek - 1) % 7 === 0 ? 'left-4' : (i + firstDayOfWeek - 1) % 7 === 6 ? 'right-4' : 'left-1/2 -translate-x-1/2'}`}></div>
            </div>
          )}
        </div>
      );
    }

    return days;
  };

  const days = renderDays();

  return (
    <div className="w-full mb-2">
      <div className="flex items-center justify-between mb-3">
        <h3 className={`text-sm font-bold flex items-center gap-2 ${'text-primary'}`}>
          {calendarHeading}
        </h3>
      </div>
      
      <div className="ledger-grid">
        {days}
      </div>
      
      <div className="mt-3 flex items-center justify-between text-[10px]">
        <div className="flex items-center gap-2">
          <span className={'text-muted-foreground'}>支出なしの日</span>
          <Crown className={`w-3 h-3 ${'text-muted'}`} />
        </div>
        <div className="flex items-center gap-1">
          <span className={'text-muted-foreground'}>0</span>
          <div className={`w-3 h-3 rounded-sm bg-transparent border ${'border-border/50'}`}></div>
          <div className={`w-3 h-3 rounded-sm ${'screen-mid'}`}></div>
          <div className={`w-3 h-3 rounded-sm ${'screen-full'}`}></div>
          <span className={'text-muted-foreground'}>1万~</span>
        </div>
      </div>
    </div>
  );
}
