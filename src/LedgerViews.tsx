import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import {
  BookOpen, Briefcase, Bus, ChevronLeft, ChevronRight, Circle, CircleHelp, Clapperboard,
  House, Landmark, Palette, ReceiptText, Scissors, ShoppingBasket, Smartphone,
  Stethoscope, TrendingUp, Users, Utensils, Wallet, X, type LucideIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import { CategoryOptions, type Categories } from './CategoryFields';
import { categoryName, clamp, expenseDate, fromISO, isoDate, isExpenseAmount, MAX_EXPENSE_AMOUNT, MAX_EXPENSE_MEMO, money } from './ledger-data';
import type { Debt, Expense } from './types/finance';
import { useBackClose } from './back-close';

/** A strip of `crests` equal sine-like crests across a 600x30 box, closed along the bottom. */
function wavePath(crests: number) {
  const w = 600 / crests;
  return `M0 15 ${Array.from({ length: crests }, (_, i) => {
    const x = i * w;
    return `C${(x + w / 6).toFixed(2)} 1 ${(x + w / 3).toFixed(2)} 1 ${(x + w / 2).toFixed(2)} 15 S${(x + w * 5 / 6).toFixed(2)} 29 ${(x + w).toFixed(2)} 15`;
  }).join(' ')} V30H0Z`;
}

export function Tank({ remaining, limit, spent, reduced, target }: {
  remaining: number; limit: number; spent: number; reduced: boolean; target: React.RefObject<HTMLElement>;
}) {
  const ratio = limit > 0 ? clamp(remaining / limit) : 0;
  const previousRatio = useRef(ratio);
  const liquid = useRef<HTMLDivElement>(null);
  const [display, setDisplay] = useState(remaining);
  const displayed = useRef(display);

  useLayoutEffect(() => {
    const from = previousRatio.current;
    previousRatio.current = ratio;
    if (reduced || from === ratio) return;
    const overshoot = clamp(ratio + (ratio - from) * 0.12);
    const animation = liquid.current?.animate([
      { transform: `scaleY(${from})`, easing: 'cubic-bezier(.2,.8,.2,1)' },
      { transform: `scaleY(${overshoot})`, offset: 0.72, easing: 'ease-out' },
      { transform: `scaleY(${ratio})` },
    ], 600);
    return () => animation?.cancel();
  }, [ratio, reduced]);

  useLayoutEffect(() => {
    const from = displayed.current;
    if (reduced || from === remaining) {
      displayed.current = remaining;
      setDisplay(remaining);
      return;
    }
    let frame: number;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = clamp((now - start) / 500);
      displayed.current = Math.round(from + (remaining - from) * progress);
      setDisplay(displayed.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [remaining, reduced]);

  useEffect(() => {
    const card = target.current;
    if (!card || reduced) return;
    const finePointer = matchMedia('(any-pointer: fine) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    let x = 0;
    let y = 0;
    let opacity = 0;
    let pointerX = 0;
    let pointerY = 0;
    let active = false;

    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      x = y = opacity = pointerX = pointerY = 0;
      active = false;
      card.removeAttribute('data-tilting');
      for (const property of ['--rotate-x', '--rotate-y', '--sheen-x', '--sheen-y', '--sheen-opacity', '--tilt']) {
        card.style.removeProperty(property);
      }
    };
    const animate = () => {
      const targetOpacity = active ? 1 : 0;
      x += (pointerX - x) * .16;
      y += (pointerY - y) * .16;
      opacity += (targetOpacity - opacity) * .16;
      const settled = Math.max(Math.abs(pointerX - x), Math.abs(pointerY - y), Math.abs(targetOpacity - opacity)) < .001;
      if (!active && settled) {
        reset();
        return;
      }
      card.style.setProperty('--rotate-x', `${-y * 6}deg`);
      card.style.setProperty('--rotate-y', `${x * 6}deg`);
      card.style.setProperty('--sheen-x', `${50 - x * 25}%`);
      card.style.setProperty('--sheen-y', `${50 - y * 25}%`);
      card.style.setProperty('--sheen-opacity', String(opacity));
      card.style.setProperty('--tilt', `${x * 3}deg`);
      card.setAttribute('data-tilting', '');
      frame = settled ? 0 : requestAnimationFrame(animate);
    };
    const move = (event: PointerEvent) => {
      if (!finePointer.matches || event.pointerType === 'touch') return;
      const bounds = card.getBoundingClientRect();
      pointerX = clamp((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      pointerY = clamp((event.clientY - bounds.top) / bounds.height) * 2 - 1;
      active = true;
      if (!frame) frame = requestAnimationFrame(animate);
    };
    const leave = () => {
      if (!active) return;
      active = false;
      pointerX = pointerY = 0;
      if (!frame) frame = requestAnimationFrame(animate);
    };

    card.addEventListener('pointermove', move);
    card.addEventListener('pointerleave', leave);
    card.addEventListener('pointercancel', leave);
    finePointer.addEventListener('change', reset);
    return () => {
      card.removeEventListener('pointermove', move);
      card.removeEventListener('pointerleave', leave);
      card.removeEventListener('pointercancel', leave);
      finePointer.removeEventListener('change', reset);
      reset();
    };
  }, [reduced, target]);

  return <section className={`tank card ${ratio < .2 ? 'tank-low' : ''}`} ref={target}>
    <div aria-hidden="true" className="liquid" ref={liquid} style={{ transform: `scaleY(${ratio})` }}>
      <div className="wave-tilt">
        {/* Two crests of different length drifting against each other read as water;
            each strip repeats exactly once per animation cycle. */}
        <svg className="wave wave-back" viewBox="0 0 600 30" preserveAspectRatio="none"><path d={wavePath(4)} /></svg>
        <svg className="wave wave-front" viewBox="0 0 600 30" preserveAspectRatio="none"><path d={wavePath(6)} /></svg>
      </div>
    </div>
    <div className="tank-text">
      <h1>使えるお金（予算残り）</h1>
      <output className="tank-amount num" aria-label={money(remaining)}>{money(display)}</output>
      <div>使ったお金（立替を除く） <span className="num">{money(spent)}</span></div>
      <div>上限 <span className="num">{money(limit)}</span></div>
    </div>
  </section>;
}

export function DebtPath({ debts }: { debts: Debt[] }) {
  const paths = debts.map(debt => ({
    label: debt.name, detail: debt.rate > 0 ? `${debt.type} ${debt.rate}%` : debt.type,
    remaining: debt.balance, total: debt.initialAmount ?? debt.balance,
  }));
  const total = paths.reduce((sum, debt) => ({
    label: '合計', detail: '', remaining: sum.remaining + debt.remaining, total: sum.total + debt.total,
  }), { label: '合計', detail: '', remaining: 0, total: 0 });

  return <section className="card debt-path">
    <h2>完済への道のり</h2>
    {!paths.length && <p className="quiet">借入はまだありません</p>}
    {(paths.length ? [...paths, total] : []).map((path, i) => {
      const paid = path.total ? clamp(1 - path.remaining / path.total) * 100 : 100;
      return <div className="debt-item" key={i}>
        <div className="debt-item-label">
          <strong>{path.label}</strong>
          {path.detail && <small>{path.detail}</small>}
        </div>
        <div className="path-layout">
          <div className="path-track" style={{ '--paid': `${paid}%`, '--delay': `${i * 120}ms` } as CSSProperties}>
            {[25, 50, 75].map(tick => <span key={tick} className="path-tick" style={{left: `${tick}%`}} />)}
            <span className="path-progress" />
            <span className="path-marker"><span className="num">{Math.round(paid)}%</span></span>
          </div>
          <small>完済</small>
        </div>
        <small>残り <span className="num">{money(path.remaining)}</span></small>
      </div>;
    })}
  </section>;
}

const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
const icons: Partial<Record<string, LucideIcon>> = {
  food: Utensils,
  daily: ShoppingBasket,
  stationery: BookOpen,
  transport: Bus,
  hobby: Clapperboard,
  beauty_clothing: Scissors,
  self_improvement: BookOpen,
  medical: Stethoscope,
  entertainment: Users,
  communication: Smartphone,
  housing: House,
  other: Circle,
  debt: ReceiptText,
  investment: TrendingUp,
  business: Briefcase,
  undecided: CircleHelp,
  income: Wallet,
};
export const totalOf = (entries: Expense[]) => entries.reduce((sum, item) => sum + item.amount, 0);
export const groupByDay = (expenses: Expense[], month: string) => {
  const groups = new Map<string, Expense[]>();
  for (const expense of expenses) {
    const key = isoDate(expenseDate(expense.date, month));
    groups.set(key, [...(groups.get(key) ?? []), expense]);
  }
  return groups;
};

export function Timeline({ groups, edit, reduced, newId, target, sort, setSort, selected, clearDate, categories, startEntry }: {
  groups: ReturnType<typeof groupByDay>; edit: (expense: Expense, origin: HTMLElement) => void;
  startEntry: () => void;
  sort: string; setSort: (sort: string) => void; selected: string; clearDate: () => void; categories: Categories;
  reduced: boolean; newId: string; target: React.RefObject<HTMLElement>;
}) {
  return <section className="card timeline" ref={target}>
    <header className="section-header"><h2>支出の記録</h2>
      <select aria-label="支出の並べ替え" value={sort} onChange={event => setSort(event.target.value)}>
        <option value="date-desc">日付の新しい順</option><option value="date-asc">日付の古い順</option>
        <option value="amount-desc">金額の大きい順</option><option value="amount-asc">金額の小さい順</option>
      </select>
    </header>
    {selected && <button className="pill" onClick={clearDate}>{selected} の絞り込みを解除</button>}
    {!groups.size && <div className="empty-entries"><p className="quiet">支出の記録はありません。</p>
      <button className="pill" onClick={startEntry}>{selected ? 'この日に記録する' : '最初の1件を入れる'}</button>
    </div>}
    {(sort.startsWith('amount')
      ? [...groups].flatMap(([date, entries]) => entries.map(entry => [date, [entry]] as const))
        .sort((a, b) => (b[1][0].amount - a[1][0].amount) * (sort.endsWith('asc') ? -1 : 1))
      : [...groups].sort(([a], [b]) => (sort.endsWith('asc') ? a.localeCompare(b) : b.localeCompare(a))))
      .map(([date, entries]) => {
      const day = fromISO(date);
      return <motion.div className="day-group" key={sort.startsWith('amount') ? entries[0].id : date} layout={reduced ? false : 'position'} transition={{duration: .24}}>
        <header className="day-header">
          <h3><time dateTime={date}><span className="num">{day.getMonth() + 1}</span>月<span className="num">{day.getDate()}</span>日（{weekdays[day.getDay()]}）</time></h3>
          <strong className="num">{money(totalOf(entries))}</strong>
        </header>
        {entries.map(expense => {
          const name = categories[expense.category]?.name ?? categoryName(expense.category);
          let Icon = icons[expense.category] ?? Circle;
          if (name === '趣味') Icon = Palette;
          if (expense.category === 'other' && expense.isCash) Icon = Landmark;
          return <motion.button className="expense-row" key={expense.id} type="button"
            layout={reduced ? false : 'position'}
            initial={!reduced && expense.id === newId ? { y: -8, opacity: 0 } : false}
            animate={{ y: 0, opacity: 1 }} transition={{ duration: reduced ? 0 : .24 }}
            onClick={event => edit(expense, event.currentTarget)}>
            <span className="category-icon" title={name}>{categories[expense.category]?.icon && !icons[expense.category]
              ? <span aria-hidden="true">{categories[expense.category].icon}</span> : <Icon size={16} aria-hidden="true" />}</span>
            <span className="memo">{expense.memo || name}<ExpenseBadges expense={expense} /></span>
            <strong className="num">{money(expense.amount)}</strong>
          </motion.button>;
        })}
      </motion.div>;
    })}
  </section>;
}

export function HeatCalendar({ month, changeMonth, groups, limit, pulse, selected, selectDate }: {
  month: string; changeMonth: (offset: number) => void; groups: ReturnType<typeof groupByDay>;
  selected: string; selectDate: (date: string) => void;
  limit: number; pulse: { date: string; id: string } | null;
}) {
  const [year, monthNumber] = month.split('/').map(Number);
  const start = new Date(year, monthNumber - 1, 1).getDay();
  const length = new Date(year, monthNumber, 0).getDate();
  const daily = limit / length;
  const thresholds = [daily / 2, daily, daily * 2, daily * 3];
  const ranges = thresholds.map(threshold => `${money(Math.round(threshold))}まで`);
  ranges.push(`${money(Math.round(thresholds[3]))}より多い`);
  const [opened, setOpened] = useState('');

  return <section className="card heat-calendar">
    <header className="section-header">
      <h2>支出カレンダー</h2>
      <div className="month-select">
        <button type="button" className="icon-button" aria-label="前の月" onClick={() => changeMonth(-1)}><ChevronLeft size={16} /></button>
        <span><span className="num">{year}</span>年<span className="num">{monthNumber}</span>月</span>
        <button type="button" className="icon-button" aria-label="次の月" onClick={() => changeMonth(1)}><ChevronRight size={16} /></button>
      </div>
    </header>
    <div className="calendar-grid">
      {weekdays.map(day => <span className="weekday" key={day}>{day}</span>)}
      {Array.from({ length: start }, (_, i) => <span key={`blank-${i}`} />)}
      {Array.from({ length }, (_, i) => {
        const date = isoDate(new Date(year, monthNumber - 1, i + 1));
        const entries = groups.get(date) ?? [];
        const amount = totalOf(entries);
        const thresholdIndex = thresholds.findIndex(threshold => amount <= threshold);
        const level = !amount ? 0 : thresholdIndex === -1 ? 5 : thresholdIndex + 1;
        return <div className="heat-day" key={date} data-column={(start + i) % 7} data-open={opened === date}>
          <button type="button" key={pulse?.date === date ? pulse.id : date}
            className={`heat-cell num ${pulse?.date === date ? 'pulse' : ''}`} data-level={level}
            aria-label={`${monthNumber}月${i + 1}日 ${money(amount)}`} aria-describedby={`details-${date}`}
            aria-pressed={selected === date} onClick={() => { selectDate(selected === date ? '' : date); setOpened(opened === date ? '' : date); }} onBlur={() => setOpened('')}
            onKeyDown={event => { if (event.key === 'Escape') { setOpened(''); event.currentTarget.blur(); } }}>
            <span>{i + 1}</span>{amount > 0 && <strong>{money(amount)}</strong>}
          </button>
          <div role="tooltip" id={`details-${date}`} className="day-tooltip">
            {entries.length ? entries.map(item => <div key={item.id}><span>{item.memo || categoryName(item.category)}<ExpenseBadges expense={item} /></span><strong className="num">{money(item.amount)}</strong></div>) : '支出の記録はありません。'}
          </div>
        </div>;
      })}
    </div>
    <div className="heat-legend">
      <div className="heat-legend-scale">
        <span>少ない</span>
        {ranges.map((range, index) => <span className="heat-swatch" key={index} data-level={index + 1}
          role="img" title={range} aria-label={range} />)}
        <span>多い</span>
      </div>
      <span className="heat-legend-budget">1日の目安 <span className="num">{money(Math.round(daily))}</span></span>
    </div>
  </section>;
}

export function ExpenseEditor({ expense, month, origin, close, save, remove, categories }: {
  categories: Categories; expense: Expense; month: string; origin: HTMLElement; close: () => void;
  save: (expense: Expense, date: string) => void; remove: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useBackClose(close);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    const place = () => {
      const rect = origin.getBoundingClientRect();
      element.style.setProperty('--editor-x', `${Math.max(12, Math.min(innerWidth - element.offsetWidth - 12, rect.right - element.offsetWidth))}px`);
      element.style.setProperty('--editor-y', `${Math.max(12, Math.min(innerHeight - element.offsetHeight - 12, rect.bottom + 8))}px`);
    };
    place();
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('resize', place);
      element.close();
    };
  }, [origin]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = Number(form.get('amount'));
    if (!isExpenseAmount(amount)) return;
    save({ ...expense, memo: String(form.get('memo')).trim().slice(0, MAX_EXPENSE_MEMO), amount, category: String(form.get('category')),
      isCash: form.get('payment') === 'cash', isBusinessExpense: form.has('business') }, String(form.get('date')));
  }

  return <dialog className="editor card" ref={dialog} aria-labelledby="editor-title"
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <form onSubmit={submit}>
      <header className="section-header"><h2 id="editor-title">支出を編集</h2>
        <button className="icon-button" type="button" onClick={close} aria-label="閉じる"><X size={20} /></button></header>
      <label>メモ<input name="memo" maxLength={MAX_EXPENSE_MEMO} defaultValue={expense.memo} /></label>
      <div className="editor-grid">
        <label>金額<input className="num" name="amount" type="number" step="1" min={1} max={MAX_EXPENSE_AMOUNT} required defaultValue={expense.amount} /></label>
        <label>カテゴリ<select name="category" defaultValue={expense.category || 'other'}>
          <CategoryOptions categories={categories} current={expense.category} />
        </select></label>
      </div>
      <label>日付<input className="num" name="date" type="date" required defaultValue={isoDate(expenseDate(expense.date, month))} /></label>
      <PaymentFields isCash={expense.isCash} isBusinessExpense={expense.isBusinessExpense} />
      <footer className="section-header"><button className="pill danger" type="button" onClick={remove}>削除</button><button className="pill primary">保存</button></footer>
    </form>
  </dialog>;
}

export function PaymentFields({ isCash = false, isBusinessExpense = false }: Pick<Expense, 'isCash' | 'isBusinessExpense'>) {
  const [cash, setCash] = useState(isCash);
  const [advance, setAdvance] = useState(isBusinessExpense);
  const payment = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const form = payment.current?.form;
    const reset = () => {
      setCash(isCash);
      setAdvance(isBusinessExpense);
    };
    form?.addEventListener('reset', reset);
    return () => form?.removeEventListener('reset', reset);
  }, [isCash, isBusinessExpense]);

  return <div className="payment-fields">
    <input ref={payment} type="hidden" name="payment" value={cash ? 'cash' : 'card'} />
    {advance && <input type="hidden" name="business" value="on" />}
    <button className="payment-switch" type="button" role="switch" aria-label="カード払い"
      aria-checked={!cash} onClick={() => setCash(previous => !previous)}>
      <span className="payment-switch-track" aria-hidden="true" />
      {cash ? '振込・現金（今月）' : 'カード（翌月に引き落とし）'}
    </button>
    <button className="payment-advance" type="button" aria-pressed={advance}
      onClick={() => setAdvance(previous => !previous)}>会社の経費の立替</button>
  </div>;
}

export function ExpenseBadges({ expense }: { expense: Pick<Expense, 'isCash' | 'isBusinessExpense'> }) {
  return <span className="expense-badges">
    <small>{expense.isCash ? '振込・現金' : 'カード'}</small>
    {expense.isBusinessExpense && <small className="advance-badge">立替</small>}
  </span>;
}
