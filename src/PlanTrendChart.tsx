import { useId, useState } from 'react';
import { monthLabel } from './DemoSheet';
import { money } from './ledger-data';
import type { ComputedPlanRow } from './utils/calculations/monthlyCalculations';
import { ordinaryCashFlowGain, remainingDebt } from './utils/calculations/planProjection';

export function PlanTrendChart({ baseline, rows, payoff, current }: {
  baseline: ComputedPlanRow[]; rows: ComputedPlanRow[]; payoff?: string; current: string;
}) {
  const gradient = useId();
  const [hovered, setHovered] = useState<number>();
  const [focused, setFocused] = useState<number>();
  if (!rows.length) return null;

  const active = hovered ?? focused;
  const values = rows.map(remainingDebt);
  const original = baseline.map(remainingDebt);
  const debtMax = Math.max(1, ...values, ...original);
  const x = (index: number) => (index + .5) * 100 / rows.length;
  const points = (data: number[]) => data.map((value, i) => `${x(i)},${92 - value * 78 / debtMax}`).join(' ');
  const end = rows.findIndex(row => row.month === payoff);
  const gain = ordinaryCashFlowGain(rows, end, current);

  const amounts = [...rows, ...baseline].map(row => row.diff);
  const top = Math.max(0, ...amounts);
  const bottom = Math.min(0, ...amounts);
  const range = top - bottom || 1;
  const amountY = (amount: number) => 100 * (top - amount) / range;
  const zero = amountY(0);

  function columnLabel(index: number) {
    return [
      monthLabel(rows[index].month),
      `返済残高 ${money(values[index])}`,
      `口座の収支 ${money(rows[index].diff)}`,
    ];
  }

  return <section className="card demo-card">
    <h2>返済と口座の収支の推移</h2>
    <div className="chart-legend"><span>返済残高（追加返済あり）</span><span>追加返済なし</span><span>口座の収支</span></div>
    <div className="trend-interaction">
      <div className="trend-scroll">
        <div className="trend-axis" style={{ minWidth: rows.length * 14 }}>
          <div className="repayment-chart">
            <div className="trend-panels">
              <div className="trend-panel">
                <h3>返済残高</h3>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  <defs><linearGradient id={gradient} x2="0" y2="1">
                    <stop stopColor="var(--cobalt)" stopOpacity=".6" /><stop offset="1" stopColor="var(--cobalt)" stopOpacity=".08" />
                  </linearGradient></defs>
                  <g className="chart-reveal">
                    <polygon points={`${x(0)},92 ${points(values)} ${x(values.length - 1)},92`} fill={`url(#${gradient})`} />
                    <polyline points={points(values)} fill="none" stroke="var(--cobalt)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
                  </g>
                  <polyline points={points(original)} fill="none" stroke="var(--ink)" strokeWidth="1.5"
                    strokeDasharray="5 5" vectorEffect="non-scaling-stroke" opacity=".65" />
                </svg>
              </div>
              <div className="trend-panel">
                <h3>口座の収支</h3>
                <div className="trend-bars" aria-hidden="true">
                  <div className="trend-zero" style={{ top: `${zero}%` }} />
                  {rows.map((row, i) => <div className="trend-bar-column" key={row.month}
                    style={{ left: `${x(i)}%`, width: `${100 / rows.length}%` }}>
                    <div className="trend-bar-enter" style={{ bottom: `${100 - zero}%`, animationDelay: `${i * 30}ms` }}>
                      <div className={`trend-bar ${row.diff < 0 ? 'negative' : end >= 0 && i >= end ? 'paid' : ''}`}
                        style={{ transform: `scaleY(${row.diff / range})` }} />
                    </div>
                    <span className="trend-baseline-tick" style={{ top: `${amountY(baseline[i].diff)}%` }} />
                  </div>)}
                </div>
              </div>
            </div>
            {end >= 0 && <div className="chart-payoff" style={{ transform: `translateX(${x(end)}%)` }}>
              <span>完済</span>
              {gain > 0 && <small style={{ maxWidth: `calc(${100 - x(end)}% - 8px)` }}>完済後 +{money(gain)}/月</small>}
            </div>}
            <div className="trend-targets" onPointerLeave={() => setHovered(undefined)}>
              {rows.map((row, i) => <button key={row.month} type="button" className="chart-target"
                data-active={active === i} aria-label={columnLabel(i).join('、')}
                onFocus={() => { setHovered(undefined); setFocused(i); }} onBlur={() => setFocused(undefined)}
                onPointerEnter={() => setHovered(i)} />)}
            </div>
          </div>
          <div className="section-header quiet"><small>{monthLabel(rows[0].month)}</small><small>{monthLabel(rows.at(-1)!.month)}</small></div>
        </div>
      </div>
      {active !== undefined && rows[active] && <div className="chart-tooltip" role="tooltip">
        {columnLabel(active).map(label => <div key={label}>{label}</div>)}
      </div>}
    </div>
  </section>;
}
