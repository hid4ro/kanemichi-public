import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { monthLabel } from './DemoSheet';
import { PlanTrendChart } from './PlanTrendChart';
import { money } from './ledger-data';
import { payoffMonth } from './utils/calculations/planProjection';
import { parseMonth } from './utils/dateUtils';
import type { ComputedPlanRow } from './utils/calculations/monthlyCalculations';

const columns = [
  ['income', '収入', 'actualIncome'], ['fixed', '固定費', 'actualFixedTotal'],
  ['debt', '返済', 'actualDebtTotal'], ['prevCc', '前月のカード', 'actualPrevCc'], ['cash', '当月の振込・現金', 'actualCashDashboard'],
  ['prediction', '当月のカード', 'prediction'], ['total', '口座の収支', 'diff'],
] as const;

type Breakdown = { row: ComputedPlanRow; column: typeof columns[number] };
export function DemoPlan({ rows, current, remaining, extra, setExtra, chart, ask, showAi, editMonth, addMonth, renderBreakdown, cardSpending }: {
  rows: ComputedPlanRow[]; current: string; remaining: number;
  chart: { baseline: ComputedPlanRow[]; rows: ComputedPlanRow[] };
  ask: (month: string) => void;
  showAi: boolean;
  editMonth: (month: string) => void;
  addMonth: () => void;
  cardSpending: (month: string) => number;
  renderBreakdown: (month: string, field: typeof columns[number][0], title: string, close: () => void) => React.ReactNode;
  extra: number; setExtra: (value: number) => void;
}) {
  const reduced = useReducedMotion();
  const [table, setTable] = useState(false);
  const [breakdown, setBreakdown] = useState<Breakdown>();
  const payoff = payoffMonth(chart.rows, current);
  const originalPayoff = payoffMonth(chart.baseline, current);
  const savedMonths = payoff && originalPayoff ? parseMonth(originalPayoff) - parseMonth(payoff) : 0;
  const roadmap = rows.filter(row => parseMonth(row.month) >= parseMonth(current));

  function rowButton(row: ComputedPlanRow, column: typeof columns[number], showLabel: boolean) {
    const [id, label, field] = column;
    const value = id === 'prediction' ? (parseMonth(row.month) > parseMonth(current) ? row.ccLimit : cardSpending(row.month)) : row[field];
    return <button key={id} className="plan-row" onClick={() => setBreakdown({ row, column })}>
      {showLabel && <span>{label}</span>}
      <span className={`num ${id === 'total' ? 'available-amount' : ''} ${id === 'total' && value < 0 ? 'negative-amount' : ''}`}>{money(value)}</span>
    </button>;
  }

  return <>
    <section className="card payoff-hero">
      <p>完済予定</p>
      <div className="payoff-roll" aria-live="polite">
        <AnimatePresence initial={false}>
          <motion.h1 key={payoff ?? 'pending'} className={payoff ? 'num payoff-date' : 'payoff-date payoff-pending'}
            initial={reduced ? false : { y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { y: '-100%', opacity: 0 }} transition={{ duration: reduced ? 0 : .22 }}>
            {payoff ? monthLabel(payoff) : '計画の範囲では未完済'}
          </motion.h1>
        </AnimatePresence>
      </div>
      <div className="payoff-meta">
        {payoff && <span>あと<span className="num">{parseMonth(payoff) - parseMonth(current)}</span>か月</span>}
        <span>残り <strong className="num">{money(remaining)}</strong></span>
      </div>
      <div className="repayment-slider">
        <label className="section-header" htmlFor="extra-repayment">毎月の追加返済 <output className="num" htmlFor="extra-repayment">{money(extra)}</output></label>
        <input id="extra-repayment" type="range" min="0" max="30000" step="1000" value={extra}
          aria-valuetext={money(extra)} onChange={event => setExtra(Number(event.target.value))} />
        <p aria-live="polite">{savedMonths > 0 ? `追加返済なしより ${savedMonths}か月早い` : null}</p>
      </div>
    </section>
    <PlanTrendChart {...chart} payoff={payoff} current={current} />
    <section className="card demo-card plan-roadmap">
      <header className="section-header">
        <h2>月ごとの返済計画</h2>
        <div className="roadmap-toggle" aria-label="表示形式" role="group">
          <button className={`pill ${table ? '' : 'primary'}`} aria-pressed={!table} onClick={() => setTable(false)}>カード</button>
          <button className={`pill ${table ? 'primary' : ''}`} aria-pressed={table} onClick={() => setTable(true)}>表</button>
        </div>
      </header>
      <div className="roadmap-layout">
        <AnimatePresence initial={false}>
          {table ? <motion.div key="table" className="plan-table-scroll"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : .2 }}>
            <table><thead><tr><th scope="col">月</th>{columns.map(([id, label]) => <th key={id} scope="col">{label}</th>)}<th scope="col">月の設定</th></tr></thead>
              <tbody>{rows.map(row => <tr key={row.month}>
                <th scope="row">{monthLabel(row.month)} {row.month === current && <small className="current-label">今月</small>}</th>
                {columns.map(column => <td key={column[0]}>{rowButton(row, column, false)}</td>)}
                <td><button className="pill" onClick={() => editMonth(row.month)}>上限・メモ</button></td>
              </tr>)}</tbody>
            </table>
          </motion.div> : <motion.div key="cards" className="roadmap-strip"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : .2 }}>
            {roadmap.map(row => <article key={row.month} className={`month-card ${row.month === current ? 'current-month' : ''}`}>
              <h3 className="section-header">{monthLabel(row.month)} {row.month === current && <small className="current-label">今月</small>}</h3>
              {columns.map(column => rowButton(row, column, true))}
              {row.comment && <p>{row.comment}</p>}
              <button className="pill" onClick={() => editMonth(row.month)}>上限・メモ</button>
              <button className="pill" onClick={() => void ask(row.month)}>{showAi ? 'AIに相談' : '見直しヒント'}</button>
            </article>)}
          </motion.div>}
        </AnimatePresence>
      </div>
    </section>
    <button className="pill" onClick={addMonth}>翌月を追加</button>
    {breakdown && renderBreakdown(breakdown.row.month, breakdown.column[0],
      `${monthLabel(breakdown.row.month)} ${breakdown.column[1]}`, () => setBreakdown(undefined))}
  </>;
}
