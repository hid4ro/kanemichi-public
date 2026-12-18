import { useCloudAccount } from './DemoAuth';
import { exportBackup, parseBackup, type BackupData } from './backup-data';
import { aiErrorMessage, allowPersonalAi, consentClosing, consentIntro, consentItems, noAiReason, offlineMessage, aiNotConfigured, setAiConsent, storedAiConsent, usePersonalAi, workersNo, workersYes } from './ai-consent';
import { getAmountForMonth, isActiveInMonth } from './utils/financeUtils';
import { PlanBreakdown } from './PlanBreakdown';
import { getPrevMonthStr, parseMonth } from './utils/dateUtils';
import type { BreakdownItem, PlanData } from './types/finance';
import { CategoryOptions, CategorySettings } from './CategoryFields';
import { Orderable, reorder } from './order';
import { GettingStarted } from './GettingStarted';
import { installHelp, promptInstall } from './install';
import { DemoSheet } from './DemoSheet';
import { appUrl, isDemo, storagePrefix as prefix } from './app-mode';
import { resetDemoSeed } from './demo-seed';
import { createRoot } from 'react-dom/client';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useReducedMotion } from 'motion/react';
import { FileSpreadsheet, Sparkles } from 'lucide-react';
import { categoryName, demoDay, expenseDate, fromISO, guess, initialBook, initialMonth,
  isoDate, money, legacyLimit, monthOf, parseQuick, read, today, type CsvItem } from './ledger-data';
import { DebtPath, ExpenseEditor, groupByDay, HeatCalendar, Tank, Timeline, PaymentFields } from './LedgerViews';
import LedgerReconcile from './LedgerReconcile';
import type { Expense } from './types/finance';
import { useFinanceData } from './hooks/useFinanceData';
import { useFinanceSettingsActions } from './hooks/useFinanceActions';
import { useMonthlyPlanCalculation } from './hooks/useMonthlyPlanCalculation';
import { DemoNavigation, useDemoTab } from './DemoNavigation';
import { DemoPlan } from './DemoPlan';
import { requestMonthlyMemo } from './personal-ai-requests';
import { useMonthAdvice } from './hooks/useMonthAdvice';
import { calculateMonthlyPlan } from './utils/calculations/monthlyCalculations';
import { extendChartProjection, nextPlanRow, payoffMonth } from './utils/calculations/planProjection';
import { DemoAnalysis } from './DemoAnalysis';
import { DebtCelebration, DemoSettings } from './DemoSettings';
import { monthLabel } from './DemoSheet';
import { summarizeSpending } from './utils/calculations/monthlyCalculations';
import './pocket.css';

const currentMonth = monthOf(today);
function DemoAvailability() {
  return <p>デモ用アカウントで利用中です。<a href={appUrl()} target="_blank" rel="noopener">アプリを開く</a>と使えます。</p>;
}

const celebratedKey = 'celebrated-debts';

function Ledger() {
  const finance = useFinanceData(isDemo ? initialBook : undefined, prefix, isDemo);
  const { monthlyDashboardExpenses: book, setMonthlyDashboardExpenses: setBook, debts, planData, fixedCosts, incomes } = finance;
  const backup: BackupData = { planData, fixedCosts, debts, incomes, monthlyDashboardExpenses: book,
    categories: finance.categories, userName: finance.userName, aiMemory: finance.aiMemory };
  function restore(data: BackupData) {
    finance.setPlanData(data.planData.length ? data.planData : planData);
    finance.setFixedCosts(data.fixedCosts);
    finance.setDebts(data.debts);
    finance.setIncomes(data.incomes);
    finance.setCategories(data.categories);
    finance.setUserName(data.userName);
    finance.setAiMemory(data.aiMemory);
    setBook(data.monthlyDashboardExpenses);
    setReconcileVersion(value => value + 1);
  }
  const cloud = useCloudAccount(backup, restore);
  const personalAiEnabled = usePersonalAi();
  const showAi = isDemo || personalAiEnabled;
  const [dataPanel, setDataPanel] = useState(false);
  const [backupStatus, setBackupStatus] = useState('');
  const navigation = useDemoTab();
  const [arranging, setArranging] = useState(false);
  useEffect(() => {
    if (arranging) document.documentElement.dataset.arranging = 'true';
    else delete document.documentElement.dataset.arranging;
  }, [arranging]);
  const [tourOpen, setTourOpen] = useState(() => !isDemo && !read('tour-complete', false));
  const [menuMessage, setMenuMessage] = useState('');
  const [theme, setTheme] = useState(() => read('theme', isDemo ? 'light' : 'system'));
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(prefix + 'theme', JSON.stringify(theme));
  }, [theme]);
  const [extra, setExtra] = useState(0);
  const baseline = useMonthlyPlanCalculation(finance.planData, finance.fixedCosts, debts, finance.incomes, book, currentMonth);
  const simulated = useMonthlyPlanCalculation(finance.planData, finance.fixedCosts, debts, finance.incomes, book, currentMonth, extra);
  const rows = extra ? simulated : baseline;
  const chart = useMemo(() => extendChartProjection(planData, baseline, rows, currentMonth,
    (plan, extra) => calculateMonthlyPlan(plan, fixedCosts, debts, incomes, book, currentMonth, extra), extra),
    [planData, baseline, rows, fixedCosts, debts, incomes, book, extra]);
  const monthAdvice = useMonthAdvice(personalAiEnabled, cloud, key => {
    const row = baseline.find(entry => entry.month === key);
    return {
      amounts: { month: key, income: row?.actualIncome ?? null, payments: row?.totalPay ?? null, balance: row?.balance ?? null },
      expenses: book[key] ?? [],
    };
  });
  const payoff = payoffMonth(chart.baseline, currentMonth);
  const previousDebts = useRef(debts);
  const [celebrated] = useState(() => new Set(read<string[]>(celebratedKey, [], prefix)));
  const [celebrations, setCelebrations] = useState<string[]>([]);
  const [settingsChange, setSettingsChange] = useState<{ saved: boolean; previousPayoff?: string }>();
  const actions = useFinanceSettingsActions({
    ...finance, currentMonthStr: currentMonth,
  });
  useEffect(() => {
    const cleared = debts.filter(debt => debt.balance === 0 && !celebrated.has(debt.id)
      && previousDebts.current.some(previous => previous.id === debt.id && previous.balance > 0));
    previousDebts.current = debts;
    if (!cleared.length) return;
    cleared.forEach(debt => celebrated.add(debt.id));
    try { localStorage.setItem(prefix + celebratedKey, JSON.stringify([...celebrated])); } catch {}
    setCelebrations(queue => [...queue, ...cleared.map(debt => debt.name)]);
  }, [debts, celebrated, prefix]);
  useEffect(() => {
    if (!settingsChange) return;
    const timer = window.setTimeout(() => setSettingsChange(undefined), 5000);
    return () => clearTimeout(timer);
  }, [settingsChange]);
  const [month, setMonth] = useState(isDemo ? initialMonth : currentMonth);
  const [selectedDate, setSelectedDate] = useState('');
  const [sort, setSort] = useState('date-desc');
  const [category, setCategory] = useState('');
  const [aiSettings, setAiSettings] = useState(false);
  const [memoStatus, setMemoStatus] = useState('');
  const memoRef = useRef<HTMLTextAreaElement>(null);
  const [memoPending, setMemoPending] = useState(false);
  const [generatedMemo, setGeneratedMemo] = useState<{ month: string; text: string }>();
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [homeOrder, setHomeOrder] = useState(() => read('home-order', ['tank', 'advice', 'debt']));
  const [quick, setQuick] = useState('');
  const [pulse, setPulse] = useState<{ date: string; id: string } | null>(null);
  const [editing, setEditing] = useState<{ expense: Expense; origin: HTMLElement } | null>(null);
  const [undoDeletion, setUndoDeletion] = useState<(() => void) | null>(null);
  const [reconcileVersion, setReconcileVersion] = useState(0);
  const [csvMonth, setCsvMonth] = useState('');
  const [csvInitialPlan, setCsvInitialPlan] = useState('');
  const setReconciling = (open: boolean) => {
    setCsvInitialPlan('');
    setCsvMonth(open ? month : '');
  };
  const [monthSettings, setMonthSettings] = useState('');
  const changePlan = (key: string, update: Partial<PlanData>) =>
    finance.setPlanData(previous => previous.map(row => row.month === key ? { ...row, ...update } : row));
  const [flying, setFlying] = useState(false);
  const [status, setStatus] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const tank = useRef<HTMLElement>(null);
  const timeline = useRef<HTMLElement>(null);
  const undoTimer = useRef<number>(undefined);
  const flight = useRef<Animation>(null);
  const reduced = !!useReducedMotion();

  const entries = book[month] ?? [];
  const monthPlan = baseline.find(row => row.month === month);
  const limit = (isDemo ? legacyLimit(month) : undefined) ?? monthPlan?.ccLimit ?? 0;
  const { spent, remaining } = summarizeSpending(entries, limit);
  const groups = groupByDay(entries, month);
  const parsed = parseQuick(quick);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.isComposing
        || !matchMedia('(min-width: 1024px)').matches || document.querySelector('dialog[open]')
        || (event.target as HTMLElement)?.closest('input, textarea, select, [contenteditable]')) return;
      event.preventDefault();
      input.current?.focus();
    }
    document.addEventListener('keydown', shortcut);
    return () => {
      document.removeEventListener('keydown', shortcut);
      clearTimeout(undoTimer.current);
    };
  }, []);
  useEffect(() => { if (reduced) flight.current?.finish(); }, [reduced]);

  async function animateChip(amount: number, origin: DOMRect, target: HTMLElement) {
    if (reduced) return;
    const end = target.getBoundingClientRect();
    const x = origin.left + origin.width / 2;
    const y = origin.top + origin.height / 2;
    const dx = end.left + end.width / 2 - x;
    const destinationY = Math.max(48, Math.min(innerHeight - 48, end.top + Math.min(end.height / 2, 100)));
    const dy = destinationY - y;
    const chip = document.createElement('span');
    chip.className = 'flying-chip num';
    chip.textContent = money(amount);
    chip.style.left = `${x + scrollX}px`;
    chip.style.top = `${y + scrollY}px`;
    chip.setAttribute('aria-hidden', 'true');
    document.body.append(chip);
    const animation = chip.animate(Array.from({ length: 25 }, (_, i) => {
      const t = i / 24;
      const lift = 4 * t * (1 - t) * Math.min(114, 40 + Math.abs(dx) / 3);
      return { transform: `translate(-50%, -50%) translate(${dx * t}px, ${dy * t - lift}px) scale(${1 - .35 * t})`,
        opacity: t > .85 ? (1 - t) / .15 : 1 };
    }), { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
    flight.current = animation;
    try { await animation.finished; } finally { chip.remove(); flight.current = null; }
  }

  function record(expense: Omit<Expense, 'id' | 'date'>, date: Date, origin: DOMRect) {
    if (flying) return '';
    const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const targetMonth = monthOf(date);
    const item = { ...expense, id, date: `${date.getMonth() + 1}/${date.getDate()}` };
    setFlying(true);
    setReconcileVersion(value => value + 1);
    const finish = () => {
      setBook(previous => ({ ...previous, [targetMonth]: [item, ...(previous[targetMonth] ?? [])] }));
      setMonth(targetMonth);
      if (targetMonth !== month) setSelectedDate('');
      setPulse({ date: isoDate(date), id });
      setStatus(`${money(item.amount)}を記録しました。`);
      setFlying(false);
    };
    const target = tank.current;
    if (reduced || !target) finish();
    else {
      const bounds = target.getBoundingClientRect();
      if (bounds.top + Math.min(100, bounds.height / 2) < 48 || bounds.top + Math.min(100, bounds.height / 2) > innerHeight - 48) {
        target.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
      void animateChip(item.amount, origin, target).then(finish, finish);
    }
    return id;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!parsed || flying) return;
    const [year, monthNumber] = month.split('/').map(Number);
    const day = !isDemo && month === currentMonth ? today.getDate() : isDemo && month === initialMonth ? demoDay : 1;
    const button = event.currentTarget.querySelector('button[type="submit"]')!;
    const form = new FormData(event.currentTarget);
    record({ ...parsed, category: category || parsed.category, isCash: form.get('payment') === 'cash', isBusinessExpense: form.has('business') }, selectedDate ? fromISO(selectedDate) : new Date(year, monthNumber - 1, day), button.getBoundingClientRect());
    event.currentTarget.reset();
    setQuick('');
    setCategory('');
  }

  function saveEdit(expense: Expense, iso: string) {
    const date = fromISO(iso);
    const targetMonth = monthOf(date);
    const item = { ...expense, date: `${date.getMonth() + 1}/${date.getDate()}` };
    setBook(previous => {
      if (targetMonth === month) return { ...previous, [month]: previous[month].map(entry => entry.id === item.id ? item : entry) };
      return { ...previous, [month]: previous[month].filter(entry => entry.id !== item.id),
        [targetMonth]: [item, ...(previous[targetMonth] ?? [])] };
    });
    setEditing(null);
    setReconcileVersion(value => value + 1);
  }

  function remove(expense: Expense) {
    setBook(previous => ({ ...previous, [month]: previous[month].filter(item => item.id !== expense.id) }));
    setEditing(null);
    setReconcileVersion(value => value + 1);
    const index = entries.findIndex(item => item.id === expense.id);
    offerUndo(() => {
      setBook(previous => {
        const restored = [...(previous[month] ?? [])];
        restored.splice(index, 0, expense);
        return { ...previous, [month]: restored };
      });
      setReconcileVersion(value => value + 1);
    });
  }

  function offerUndo(restore: () => void) {
    clearTimeout(undoTimer.current);
    setUndoDeletion(() => restore);
    undoTimer.current = window.setTimeout(() => setUndoDeletion(null), 5000);
  }

  function addCSV(item: CsvItem) {
    const date = expenseDate(item.date, csvMonth);
    const destination = monthOf(date);
    const id = crypto.randomUUID();
    const expense = {
      id, date: `${date.getMonth() + 1}/${date.getDate()}`, memo: item.name, amount: item.amount,
      category: item.category && finance.categories[item.category] ? item.category : guess(item.name),
      isBusinessExpense: item.isBusinessExpense ?? false, isCash: false,
    };
    if (csvInitialPlan) {
      finance.setPlanData(previous => previous.map(row => row.month === csvInitialPlan ? {
        ...row, initialPrevCcItems: [...(row.initialPrevCcItems ?? []), { ...expense, name: item.name }],
      } : row));
    } else {
      setBook(previous => ({ ...previous, [destination]: [expense, ...(previous[destination] ?? [])] }));
    }
    setStatus(`${money(item.amount)}を記録しました。`);
    return id;
  }

  async function generateMemo(key: string) {
    const row = baseline.find(entry => entry.month === key);
    if (!row) return;
    const generation = cloud.getAiGeneration();
    const isCurrent = () => generation === cloud.getAiGeneration();
    const fallback = row.diff >= 0 ? '今月は黒字。来月の支払いも確認しましょう。' : '今月は赤字。固定費と日々の支出を見直しましょう。';
    if (isDemo && !navigator.onLine) { setMemoStatus(offlineMessage); return; }
    // Without AI, never overwrite what the user already wrote: say why, and only fill an empty memo.
    const fillWithoutAi = (reason: string) => {
      if (!isCurrent()) return;
      if (memoRef.current?.value.trim()) {
        setMemoStatus(reason + '今のメモはそのままです。');
        return;
      }
      setGeneratedMemo({ month: key, text: fallback });
      if (memoRef.current) memoRef.current.value = fallback;
      setMemoStatus(reason + '端末で下書きを入れました。');
    };
    if (!navigator.onLine) { fillWithoutAi(offlineMessage); return; }
    if (isDemo) { fillWithoutAi('デモではAIを使いません。'); return; }
    const account = cloud.getAiAccount();
    if (!allowPersonalAi(personalAiEnabled, account)) { fillWithoutAi(noAiReason(personalAiEnabled)); return; }
    setMemoPending(true);
    setMemoStatus('');
    try {
      const memo = await requestMonthlyMemo(key, row.actualIncome, row.totalPay, row.balance, isCurrent);
      if (memo === undefined || !isCurrent()) return;
      setGeneratedMemo({ month: key, text: memo });
      if (memoRef.current) memoRef.current.value = memo;
    } catch (error) {
      fillWithoutAi(aiErrorMessage(error));
    } finally {
      setMemoPending(false);
    }
  }

  function cardExpensesFor(key: string): Expense[] {
    return [
      ...(book[key] ?? []).filter(item => !item.isCash),
      ...fixedCosts.filter(item => item.isCreditCard && isActiveInMonth(item, key)).map(item => ({
        id: 'fc-' + item.id, sourceId: item.id, sourceType: 'fixedCost' as const, date: '定期',
        amount: getAmountForMonth(item, key), memo: item.name, category: item.category,
      })),
      ...debts.filter(item => item.isCreditCard && isActiveInMonth(item, key)).map(item => ({
        id: 'debt-' + item.id, sourceId: item.id, sourceType: 'debt' as const, date: '返済',
        amount: getAmountForMonth(item, key), memo: item.name, category: item.category,
      })),
    ];
  }

  const csvExpenses: Expense[] = csvInitialPlan
    ? (planData.find(row => row.month === csvInitialPlan)?.initialPrevCcItems ?? [])
      .map(item => ({ ...item, memo: item.memo ?? item.name ?? '', date: item.date ?? '' }))
    : csvMonth ? cardExpensesFor(csvMonth) : [];

  function applyCsv(updated: Expense[]) {
    if (csvInitialPlan) {
      changePlan(csvInitialPlan, { initialPrevCcItems: updated.map(item => ({ ...item, name: item.memo })) });
      return;
    }
    setBook(previous => ({ ...previous, [csvMonth]: [
      ...(previous[csvMonth] ?? []).filter(item => item.isCash),
      ...updated.filter(item => !item.sourceType),
    ] }));
    function applyPrice<T extends { id: string; priceChanges: { id: string; startMonth: string; amount: number }[] }>(items: T[], type: Expense['sourceType']) {
      return items.map(item => {
        const update = updated.find(entry => entry.sourceType === type && entry.sourceId === item.id);
        const original = csvExpenses.find(entry => entry.sourceType === type && entry.sourceId === item.id);
        if (!update || update.amount === original?.amount) return item;
        const change = item.priceChanges.find(entry => entry.startMonth === csvMonth);
        return { ...item, priceChanges: [...item.priceChanges.filter(entry => entry.startMonth !== csvMonth),
          { id: change?.id ?? crypto.randomUUID(), startMonth: csvMonth, amount: update.amount }] };
      });
    }
    finance.setFixedCosts(previous => applyPrice(previous, 'fixedCost'));
    finance.setDebts(previous => applyPrice(previous, 'debt'));
  }

  function renderBreakdown(key: string, field: 'income' | 'fixed' | 'debt' | 'prevCc' | 'cash' | 'total' | 'prediction', title: string, close: () => void) {
    const row = rows.find(entry => entry.month === key);
    if (!row) return null;
    const firstCard = field === 'prevCc' && planData[0]?.month === key;
    const target = field === 'prevCc' ? getPrevMonthStr(key) : key;
    const raw = (field === 'prediction' ? [] : row.breakdowns[field]) as (BreakdownItem & { isDashboard?: boolean })[];
    const recurring = (item: BreakdownItem) => item.isFixed ? 'fixedCost' : item.isDebt ? 'debt'
      : field === 'fixed' ? 'fixedCost' : field === 'debt' ? 'debt' : field === 'income' ? 'dashboard' : undefined;
    const items: Expense[] = field === 'prediction' ? cardExpensesFor(key).map(item => ({
      ...item, id: item.sourceId ?? item.id,
    })) : raw.map(item => ({
      ...item, amount: field === 'total' ? -item.amount : item.amount ?? 0, memo: item.memo ?? item.name ?? '', date: item.date ?? '',
      isCash: item.isCash ?? (item.isCreditCard === undefined ? field === 'cash' : !item.isCreditCard),
      sourceType: recurring(item),
    }));
    if (field === 'total') items.unshift({ id: 'total-income', memo: '収入', amount: row.actualIncome, date: '', sourceType: 'dashboard' });
    const recurringField = field === 'income' || field === 'fixed' || field === 'debt';
    function replaceMonth<T extends { id: string }>(list: T[], item: T) {
      return list.some(entry => entry.id === item.id) ? list.map(entry => entry.id === item.id ? item : entry) : [...list, item];
    }
    function save(item: Expense, destination: string) {
      const base = { id: item.id, name: item.memo, category: item.category, startMonth: target, endMonth: target, priceChanges: [] };
      const updateRecurring = <T extends { priceChanges: { id: string; startMonth: string; amount: number }[] }>(entry: T) => ({
        ...entry, name: item.memo, category: item.category,
        priceChanges: [...entry.priceChanges.filter(change => change.startMonth !== target),
          { id: crypto.randomUUID(), startMonth: target, amount: item.amount }],
      });
      if (item.sourceType === 'fixedCost') {
        const existing = fixedCosts.find(entry => entry.id === item.id);
        actions.handleSaveFixedCost(existing ? { ...updateRecurring(existing), isCreditCard: !item.isCash }
          : { ...base, baseAmount: item.amount, isCreditCard: !item.isCash, months: [] }, () => {});
      } else if (item.sourceType === 'debt') {
        const existing = debts.find(entry => entry.id === item.id);
        actions.handleSaveDebt(existing ? { ...updateRecurring(existing), isCreditCard: !item.isCash }
          : { ...base, baseMonthlyAmount: item.amount, balance: item.amount, isCreditCard: !item.isCash, months: [], rate: 0, type: '無利子' }, () => {});
      } else if (field === 'income') {
        const existing = incomes.find(entry => entry.id === item.id);
        actions.handleSaveIncome(existing ? updateRecurring(existing) : { ...base, baseAmount: item.amount });
      } else if (firstCard) {
        changePlan(key, { initialPrevCcItems: replaceMonth(planData[0].initialPrevCcItems ?? [], { ...item, name: item.memo }) });
      } else {
        setBook(previous => {
          const source = (previous[target] ?? []).filter(entry => entry.id !== item.id);
          return { ...previous, [target]: source, [destination]: replaceMonth(target === destination ? source : previous[destination] ?? [], item) };
        });
      }
    }
    function remove(id: string) {
      const item = items.find(entry => entry.id === id);
      if (item?.sourceType === 'fixedCost') finance.setFixedCosts(previous => previous.flatMap(entry => entry.id !== id ? [entry] :
        parseMonth(getPrevMonthStr(target)) < parseMonth(entry.startMonth) ? [] : [{ ...entry, endMonth: getPrevMonthStr(target) }]));
      else if (item?.sourceType === 'debt') {
        const index = debts.findIndex(entry => entry.id === id);
        const debt = debts[index];
        if (!debt) return;
        finance.setDebts(previous => previous.filter(entry => entry.id !== id));
        offerUndo(() => finance.setDebts(previous => {
          if (previous.some(entry => entry.id === id)) return previous;
          const restored = [...previous];
          restored.splice(index, 0, debt);
          return restored;
        }));
        close();
      }
      else if (field === 'income') finance.setIncomes(previous => previous.flatMap(entry => entry.id !== id ? [entry] :
        parseMonth(getPrevMonthStr(target)) < parseMonth(entry.startMonth) ? [] : [{ ...entry, endMonth: getPrevMonthStr(target) }]));
      else if (firstCard) changePlan(key, { initialPrevCcItems: planData[0].initialPrevCcItems?.filter(item => item.id !== id) });
      else setBook(previous => ({ ...previous, [target]: (previous[target] ?? []).filter(entry => entry.id !== id) }));
    }
    return <PlanBreakdown items={items} total={items.reduce((sum, item) => sum + item.amount, 0)} month={target} categories={finance.categories} title={title} close={close}
      save={save} remove={remove} confirmRemove={item => item.sourceType === 'debt' ? 'この借入を全部の月から消します。削除しますか？' : undefined} canEdit={item => field !== 'total' && !item.id.startsWith('pred-')}
      reconcile={field === 'prevCc' || field === 'prediction' ? () => {
        close();
        setCsvInitialPlan(firstCard ? key : '');
        setCsvMonth(target);
      } : undefined}
      add={field !== 'total' ? () => ({
        id: crypto.randomUUID(), memo: '', amount: 0, date: '1', category: 'other', isCash: field !== 'prevCc' && field !== 'prediction',
        sourceType: recurringField ? recurring({ id: '', amount: 0 }) : undefined,
      }) : undefined} />;
  }

  return <>
    {isDemo && <aside className="demo-strip" aria-label="デモの案内"><span>サンプルのデータで動くデモです</span><span className="demo-actions"><button id="demo-reset" onClick={() => { resetDemoSeed(); location.reload(); }}>最初の状態に戻す</button><a href={import.meta.env.VITE_PROJECT_URL || 'https://hiromu-works.vercel.app/P14.html'} target="_top">作品の説明へ</a></span></aside>}
    <DemoNavigation {...navigation} menu={<details id="app-menu">
      <summary className="pill" aria-label="メニュー">メニュー</summary>
      <div className="card app-menu-content">
        <strong>Kanemichi</strong>
        {isDemo && <p>デモ用アカウント</p>}
        {!isDemo && finance.userName && <strong>{finance.userName}</strong>}
        <button className="pill" onClick={event => {
          event.currentTarget.closest('details')?.removeAttribute('open');
          setTourOpen(true);
        }}>使い方</button>
        <button className="pill" onClick={event => { event.currentTarget.closest('details')?.removeAttribute('open'); setCategoryOpen(true); }}>ジャンル設定</button>
        <button className="pill" onClick={event => {
          event.currentTarget.closest('details')?.removeAttribute('open');
          setArranging(true);
        }}>カードを並べ替える</button>
        <button className="pill" onClick={event => { event.currentTarget.closest('details')?.removeAttribute('open'); setAiSettings(true); }}>AI設定</button>
        <button className="pill" onClick={event => { event.currentTarget.closest('details')?.removeAttribute('open'); cloud.open('login'); }}>{cloud.signedIn ? 'アカウント' : 'ログイン'}</button>
        <button className="pill" onClick={event => { event.currentTarget.closest('details')?.removeAttribute('open'); cloud.open('backup'); }}>クラウド同期</button>
        <button className="pill" onClick={event => { event.currentTarget.closest('details')?.removeAttribute('open'); setBackupStatus(''); setDataPanel(true); }}>データ管理</button>
        {!isDemo && <label>お名前<input value={finance.userName} maxLength={50} onChange={event => finance.setUserName(event.target.value)} /></label>}
        <label>表示<select value={theme} onChange={event => setTheme(event.target.value)}>
          <option value="light">ライト</option><option value="dark">ダーク</option><option value="system">端末に合わせる</option>
        </select></label>
        {!isDemo && <button className="pill" onClick={async () => {
          if (!await promptInstall()) setMenuMessage(installHelp(navigator.userAgent, navigator.platform, navigator.maxTouchPoints));
        }}>ホーム画面に追加</button>}
        <small className="quiet app-version">版 {__APP_COMMIT__}</small>
      </div>
    </details>} />
    {cloud.sheet}
    {dataPanel && <DemoSheet title="データ管理" close={() => setDataPanel(false)}>
      <div className="setting-form">
        <button className="pill" onClick={() => exportBackup(backup)}>JSONを書き出す</button>
        <label>JSONを読み込む<input type="file" accept=".json,application/json" onChange={async event => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          input.value = '';
          if (!file) return;
          try {
            const data = parseBackup(await file.text());
            if (window.confirm('読み込んだ家計データで端末の記録を置き換えますか？')) {
              restore(data);
              setBackupStatus('家計データを読み込みました。');
            }
          } catch {
            setBackupStatus('読み込めませんでした。家計データの形式を確認してください。');
          }
        }} /></label>
        {backupStatus && <p role="status">{backupStatus}</p>}
      </div>
    </DemoSheet>}
    {aiSettings && <DemoSheet title="AI設定" close={() => setAiSettings(false)}>
      {isDemo ? <DemoAvailability /> : !personalAiEnabled ? <p>{aiNotConfigured}</p> : <><div className="ai-consent"><p>{consentIntro}</p><dl>{consentItems.map(([name, sent]) =>
        <div key={name}><dt>{name}</dt><dd>{sent}</dd></div>)}</dl><p className="quiet">{consentClosing}</p></div><label className="ai-consent-choice">個人データの送信<select
        key={String(cloud.aiAccount)}
        disabled={cloud.aiAccount === undefined} defaultValue={storedAiConsent(cloud.aiAccount)}
        onChange={event => {
          const account = cloud.getAiAccount();
          if (account === cloud.aiAccount) setAiConsent(account, event.target.value);
        }}>
        <option value="">初回に確認する</option><option value={workersYes}>許可する</option><option value={workersNo}>許可しない</option>
      </select></label></>}
    </DemoSheet>}
    {categoryOpen && <CategorySettings categories={finance.categories} save={finance.setCategories} close={() => setCategoryOpen(false)} />}
    {tourOpen && <GettingStarted select={tab => navigation.select(tab, true)} name={finance.userName} saveName={finance.setUserName} close={() => {
      localStorage.setItem(prefix + 'tour-complete', 'true');
      setTourOpen(false);
    }} />}
    {arranging && <div className="arrange-bar" role="status">
      <span>ドラッグか矢印でカードを並べ替え</span>
      <button className="pill primary" onClick={() => setArranging(false)}>完了</button>
    </div>}
    {menuMessage && <DemoSheet title="ホーム画面に追加" close={() => setMenuMessage('')}><p>{menuMessage}</p></DemoSheet>}
    <div id="panel-now" role="tabpanel" aria-labelledby="tab-now" hidden={navigation.tab !== 'now'}>
    <main className="ledger">
      <div className="left-column">
        {homeOrder.map((id, index) => <Orderable key={id} id="home" mobileOrder={[1, 2, 5][index]} index={index} count={homeOrder.length} onMove={(from, to) => {
          const next = reorder(homeOrder, from, to);
          setHomeOrder(next);
          localStorage.setItem(prefix + 'home-order', JSON.stringify(next));
        }}>
        {id === 'tank' && <Tank remaining={remaining} limit={limit} spent={spent} reduced={reduced} target={tank} />}
        {id === 'advice' && <div className="ledger-comment">
          <p>カードは翌月、振込・現金は当月に口座へ反映します。立替は予算の残りを減らしません。</p>
          <button className="pill" type="button" disabled={monthAdvice.pending} onClick={() => void monthAdvice.ask(currentMonth)}>
            <Sparkles size={16} aria-hidden="true" />{monthAdvice.pending ? '相談中…' : showAi ? '今月のことをAIに相談' : '今月の見直しヒント'}
          </button>
        </div>}
        {id === 'debt' && <DebtPath debts={debts} />}
        </Orderable>)}
      </div>
      <div className="right-column">
        <div className="quick-bar">
          <form onSubmit={submit} className="quick-form">
            <div className="quick-field">
              <input ref={input} value={quick} onChange={event => setQuick(event.currentTarget.value)}
                placeholder="例：昼の定食 1280" aria-label="支出の内容と金額" />
              {parsed && <span className="quick-preview">{finance.categories[category || parsed.category]?.name ?? categoryName(category || parsed.category)}として <strong className="num">{money(parsed.amount)}</strong></span>}
            </div>
            <button type="submit" className="quick-submit primary" disabled={!parsed || flying}>記録</button>
            <button className="pill csv-open" type="button" disabled={flying} onClick={() => setReconciling(true)}>
              <FileSpreadsheet size={16} aria-hidden="true" />CSVで照合
            </button>
            <label className="quick-category">ジャンル<select value={category} onChange={event => setCategory(event.target.value)}>
              <option value="">自動{parsed ? '（' + categoryName(parsed.category) + '）' : ''}</option>
              <CategoryOptions categories={finance.categories} />
            </select></label>
            {selectedDate && <small className="num">{selectedDate} に記録</small>}
            <PaymentFields />
          </form>
        </div>
        <Timeline groups={selectedDate ? new Map([...groups].filter(([date]) => date === selectedDate)) : groups}
          startEntry={() => input.current?.focus()} selected={selectedDate} clearDate={() => setSelectedDate('')} sort={sort} setSort={setSort} categories={finance.categories} edit={(expense, origin) => setEditing({ expense, origin })} reduced={reduced}
          newId={pulse?.id} target={timeline} />
        <HeatCalendar selected={selectedDate} selectDate={setSelectedDate} month={month} groups={groups} limit={limit} pulse={pulse} changeMonth={offset => {
          const [year, monthNumber] = month.split('/').map(Number);
          setMonth(monthOf(new Date(year, monthNumber - 1 + offset, 1)));
          setPulse(null);
          setSelectedDate('');
        }} />
      </div>
    </main>
    <div className="sr-only" role="status">{status}</div>
    {editing && <ExpenseEditor categories={finance.categories} {...editing} month={month} close={() => setEditing(null)}
      save={saveEdit} remove={() => remove(editing.expense)} />}
    </div>
    {undoDeletion && <div className={`toast ${navigation.tab === 'now' ? 'over-quick' : ''}`}><span role="status">削除しました</span>
      <button className="pill" onClick={() => {
        clearTimeout(undoTimer.current);
        undoDeletion();
        setUndoDeletion(null);
      }}>元に戻す</button></div>}
    <LedgerReconcile key={`${csvMonth}-${reconcileVersion}`} open={!!csvMonth} close={() => setReconciling(false)} month={csvMonth || month}
      expenses={csvExpenses} getAiAccount={cloud.getAiAccount} getAiGeneration={cloud.getAiGeneration} personalAiEnabled={personalAiEnabled} categories={finance.categories} add={addCSV} apply={updated => {
        applyCsv(updated);
        setReconciling(false);
        setReconcileVersion(value => value + 1);
      }} />
    <section id="panel-plan" role="tabpanel" aria-labelledby="tab-plan" className="demo-panel" hidden={navigation.tab !== 'plan'}>
      {navigation.tab === 'plan' && <DemoPlan ask={monthAdvice.ask} showAi={showAi} editMonth={setMonthSettings}
        addMonth={() => finance.setPlanData(previous => [...previous, nextPlanRow(previous.at(-1), currentMonth)])}
        renderBreakdown={renderBreakdown} cardSpending={key => cardExpensesFor(key).reduce((total, item) => total + item.amount, 0)} rows={rows} chart={chart}
        current={currentMonth} remaining={debts.reduce((sum, debt) => sum + debt.balance, 0)} extra={extra} setExtra={setExtra} />}
    </section>
    <section id="panel-analysis" role="tabpanel" aria-labelledby="tab-analysis" className="demo-panel" hidden={navigation.tab !== 'analysis'}>
      {navigation.tab === 'analysis' && <DemoAnalysis book={book} rows={baseline} current={currentMonth} />}
    </section>
    <section id="panel-settings" role="tabpanel" aria-labelledby="tab-settings" className="demo-panel" hidden={navigation.tab !== 'settings'}>
      {navigation.tab === 'settings' && <DemoSettings {...finance} prefix={prefix} actions={actions} current={currentMonth}
        changed={saved => setSettingsChange({ saved, previousPayoff: payoff })} />}
    </section>
    {monthAdvice.sheet}
    {monthSettings && <DemoSheet title={monthLabel(monthSettings) + 'の設定'} close={() => { setMonthSettings(''); setMemoStatus(''); setGeneratedMemo(undefined); }}>
      <form className="setting-form month-settings-form" onSubmit={event => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        changePlan(monthSettings, { ccLimit: Number(form.get('limit')), comment: String(form.get('comment')) });
        setMonthSettings('');
        setGeneratedMemo(undefined);
        setMemoStatus('');
      }}>
        <label>カード上限<input name="limit" type="number" min="0" required defaultValue={planData.find(row => row.month === monthSettings)?.ccLimit ?? 0} /></label>
        <label className="month-memo">月のメモ<textarea ref={memoRef} rows={5} key={generatedMemo?.month === monthSettings ? generatedMemo.text : monthSettings} name="comment"
          defaultValue={generatedMemo?.month === monthSettings ? generatedMemo.text : planData.find(row => row.month === monthSettings)?.comment} /></label>
        <button type="button" className="pill" disabled={memoPending} onClick={() => void generateMemo(monthSettings)}>{showAi ? 'AIで月のメモを作る' : '月のメモの下書きを作る'}</button>
        {memoStatus && <p role="status">{memoStatus}</p>}
        <button className="pill primary">保存</button>
      </form>
    </DemoSheet>}
    {settingsChange && <div className={`toast settings-toast ${navigation.tab === 'now' ? 'over-quick' : ''}`} role="status">
      <span>{settingsChange.saved ? '保存しました' : '削除しました'}</span>
      {settingsChange.previousPayoff !== payoff && <span>{payoff
        ? `完済予定が${monthLabel(payoff)}になりました` : '計画の範囲では未完済'}</span>}
    </div>}
    {!!celebrations.length && <DebtCelebration key={celebrations[0]} name={celebrations[0]}
      close={() => setCelebrations(queue => queue.slice(1))} />}
  </>;
}

createRoot(document.getElementById('root')!).render(<Ledger />);
