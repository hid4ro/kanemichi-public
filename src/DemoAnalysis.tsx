import { useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { monthLabel } from './DemoSheet';
import { categoryName, money } from './ledger-data';
import { ExpenseBadges, totalOf } from './LedgerViews';
import { getNextMonthStr, getPrevMonthStr, parseMonth } from './utils/dateUtils';
import type { Expense } from './types/finance';
import type { ComputedPlanRow } from './utils/calculations/monthlyCalculations';

const pieColors = Array.from({ length: 10 }, (_, index) => `var(--pie-${index + 1})`);
// Categories past the palette share one neutral color instead of repeating a hue.
const pieColor = (index: number) => pieColors[index] ?? 'var(--pie-rest)';
const sliceGap = 0.8;

export function DemoAnalysis({ book, rows, current }: {
  book: Record<string, Expense[]>; rows: ComputedPlanRow[]; current: string;
}) {
  const [month, setMonth] = useState(current);
  const [filter, setFilter] = useState<string>();
  const expenses = book[month] ?? [];
  const totals = new Map<string, number>();
  for (const expense of expenses) {
    const id = expense.category || 'other';
    totals.set(id, (totals.get(id) ?? 0) + expense.amount);
  }
  const categories = [...totals].sort((a, b) => b[1] - a[1]);
  const total = totalOf(expenses);
  let pieAngle = 0;
  const positiveTotal = categories.reduce((sum, [, amount]) => sum + Math.max(0, amount), 0);
  const slices = categories.filter(([, amount]) => amount > 0).length;
  const pie = categories.flatMap(([, amount], index) => {
    if (amount <= 0) return [];
    const start = pieAngle;
    pieAngle += 360 * amount / positiveTotal;
    const gap = slices > 1 && pieAngle - start > sliceGap * 2 ? sliceGap : 0;
    return [`${pieColor(index)} ${start}deg ${pieAngle - gap}deg`, ...(gap ? [`var(--surface) ${pieAngle - gap}deg ${pieAngle}deg`] : [])];
  });
  const chart = rows.flatMap(row => {
    const entries = book[row.month] ?? [];
    return [
      ...(entries.length ? [{ month: row.month, amount: totalOf(entries), predicted: false }] : []),
      ...(parseMonth(row.month) > parseMonth(current) ? [{ month: row.month, amount: row.ccLimit, predicted: true }] : []),
    ];
  });
  const chartMax = Math.max(1, ...chart.map(bar => bar.amount));
  function changeMonth(offset: number) {
    setMonth(offset < 0 ? getPrevMonthStr(month) : getNextMonthStr(month));
    setFilter(undefined);
  }

  return <>
    <header className="analysis-selector">
      <button className="icon-button" aria-label="前の月" onClick={() => changeMonth(-1)}><ChevronLeft size={20} /></button>
      <h1>{monthLabel(month)}</h1>
      <button className="icon-button" aria-label="次の月" onClick={() => changeMonth(1)}><ChevronRight size={20} /></button>
    </header>
    <section className="card demo-card">
      <h2>カテゴリ別</h2>
      {expenses.length ? <>
        <div className="category-summary">
        {!!pie.length && <div className="category-pie" role="img" aria-label={categories.map(([id, amount]) => categoryName(id) + ' ' + money(amount)).join('、')}
          style={{ background: `conic-gradient(${pie.join(',')})` }} />}
        <div className="category-bars" key={month}>{categories.map(([id, amount], index) => {
          const ratio = total > 0 ? amount / total : 0;
          return <button className="category-bar" key={id} aria-pressed={filter === id}
            onClick={() => setFilter(filter === id ? undefined : id)}>
            <span className="section-header"><span>{categoryName(id)}</span>
              <span className="num">{money(amount)} <small>{(ratio * 100).toFixed(1)}%</small></span></span>
            <span className="category-track"><span style={{
              width: `${Math.max(0, Math.min(100, ratio * 100))}%`, background: pieColor(index), '--bar-delay': `${index * 60}ms`,
            } as CSSProperties} /></span>
          </button>;
        })}</div>
        </div>
        <div className="demo-item-list">{expenses.filter(item => !filter || (item.category || 'other') === filter).map(item =>
          <div className="section-header" key={item.id}>
            <span>{item.memo || categoryName(item.category)}<ExpenseBadges expense={item} /></span><strong className="num">{money(item.amount)}</strong>
          </div>)}</div>
      </> : <p className="quiet">この月の記録はまだありません</p>}
    </section>
    <section className="card demo-card">
      <h2>月ごとの支出</h2>
      <div className="chart-legend spending-legend"><span>記録</span><span>予測</span></div>
      <div className="spending-chart">
        {chart.map((bar, index) => {
          const [year, number] = bar.month.split('/').map(Number);
          const previousYear = Number(chart[index - 1]?.month.split('/')[0]);
          const label = year === previousYear ? `${number}月` : monthLabel(bar.month);
          return <button key={`${bar.month}-${bar.predicted}`} className="spending-column"
            onClick={() => { setMonth(bar.month); setFilter(undefined); }}
            aria-label={`${monthLabel(bar.month)} ${bar.predicted ? '予測 ' : ''}${money(bar.amount)}`}>
            <span className="spending-track"><span className={bar.predicted ? 'predicted' : undefined}
              style={{ height: `${Math.max(0, bar.amount / chartMax) * 100}%` }} /></span>
            <small>{label}</small><span className="num">{money(bar.amount)}</span>
          </button>;
        })}
      </div>
    </section>
    <section className="card demo-card">
      <h2>支払い方法</h2>
      {expenses.length ? <dl className="payment-summary">
        <div><dt>振込・現金</dt><dd className="num">{money(totalOf(expenses.filter(item => item.isCash)))}</dd></div>
        <div><dt>カード</dt><dd className="num">{money(totalOf(expenses.filter(item => !item.isCash)))}</dd></div>
        <div><dt>会社の経費の立替</dt><dd className="num">{money(totalOf(expenses.filter(item => item.isBusinessExpense)))}</dd></div>
      </dl> : <p className="quiet">この月の記録はまだありません</p>}
    </section>
  </>;
}
