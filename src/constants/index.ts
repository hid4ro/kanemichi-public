import { demoToday } from './demoDate.js';
// src/constants/index.ts
import type { FixedCost, Debt, IncomeItem, PlanData } from '../types/finance.js';
import { calculateMonthlyPlan } from '../utils/calculations/monthlyCalculations.js';
import { initialMonthlyDashboardExpenses } from './demoExpenses.js';

export { initialMonthlyDashboardExpenses } from './demoExpenses.js';

export const PLAIN_TEXTS = {
  title: "管理",
  dashboard: "ダッシュボード",
  plan: "返済計画",
  settings: "設定",
  ccRemaining: "クレカ残枠",
  totalAsset: "総資産額",
  nextPrediction: "来月の支払予測",
  addExpense: "支出の記録",
  amountPlaceholder: "金額を入力してね",
  memoPlaceholder: "何に使ったの？",
  addButton: "記録",
  sidebarFooter: "ご利用は計画的にね",
  monthSubtitle: "今月の状況だよ",
  assetSubtitle: "現在の総資産額だよ",
  predictionSubtitle: "来月の予想引き落とし額だよ",
  expenseList: "支出履歴",
  noExpense: "支出はないよ",
  planTitle: "返済ロードマップ",
  planSubtitle: "今後の支払い予定だよ",
  settingsTitle: "設定",
  settingsSubtitle: "固定費や借入の設定だよ",
  ccOverLimit: "限度額オーバー",
  ccWarning: "限度額に注意してね",
  ccNormal: "利用可能だよ",
  ccOverLimitQuote: "限度額を超えちゃってるよ！",
  ccWarningQuote: "限度額が近づいてるよ、気をつけてね",
  ccNormalQuote: "支出を記録したよ",
  fixedCost: "固定費",
  addFixedCost: "固定費を追加",
  debt: "借入・ローン",
  addDebt: "借入を追加",
  frontBorrow: "前借り",
  hasChanges: "変動あり",
  startEnd: (s: string, e: string) => `${s || '開始'} 〜 ${e || '終了'}`,
  monthlyAmount: (a: number, s: string, e: string) => `月 ¥${(a || 0).toLocaleString()} (${s || '開始'}〜${e || '終了'})`,
  subtitle: "あなたの資産管理をサポートします",
  remaining: "今月の残り利用可能額",
  limit: "今月の目標限度額",
  expenseMemo: "メモ (例: スーパー)",
  expenseAmount: "金額",
  category: "カテゴリ",
  save: "保存",
  history: "支出履歴",
  noHistory: "まだ支出記録がありません",
  monthlyPlan: "月間計画",
  fixedCosts: "固定費",
  debts: "借入・分割払い",
  totalPayment: "合計支払予定",
  businessExpense: "経費",
  aiAdvice: "AIアドバイス",
  recap: "先月の振り返り",
  reset: "データリセット",
  import: "データインポート",
  export: "データエクスポート",
  prediction: "来月の予測",
  planView: "返済計画",
  income: "収入",
  addIncome: "収入を追加",
  prevCc: "前月クレカ",
  balance: "残高",
  actualDebt: "実質借金",
  totalPay: "合計支払",
  diff: "収支",
};


export const initialCategories: Record<string, { name: string, icon: string }> = {
  'food': { name: '食費', icon: '🍽️' },
  'entertainment': { name: '交際費', icon: '🥂' },
  'daily': { name: '日用品', icon: '🧻' },
  'hobby': { name: '娯楽', icon: '🎮' },
  'beauty_clothing': { name: '美容/服', icon: '💄' },
  'transport': { name: '交通費', icon: '🚃' },
  'self_improvement': { name: '自己研鑽', icon: '📚' },
  'medical': { name: '医療費', icon: '🏥' },
  'communication': { name: '通信費', icon: '📱' },
  'housing': { name: '家賃', icon: '🏠' },
  'debt': { name: '返済', icon: '💸' },
  'investment': { name: '投資', icon: '💹' },
  'business': { name: '経費', icon: '💼' },
  'undecided': { name: '未確定', icon: '❓' },
  'other': { name: 'その他', icon: '📦' },
  'income': { name: '収入', icon: '💰' }
};


const today = demoToday;
const startMonth = monthAt(0);
const historyStart = monthAt(-2);
function monthAt(offset: number) {
  const date = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  return date.getFullYear() + '/' + (date.getMonth() + 1);
}

const monthly = {
  startMonth: historyStart,
  endMonth: '',
  months: Array.from({ length: 12 }, (_, i) => i + 1),
  priceChanges: [],
  isCreditCard: false,
};

export const initialFixedCosts: FixedCost[] = [
  { ...monthly, id: 'fc-rent', name: '住居費', category: 'housing', baseAmount: 62000 },
  { ...monthly, id: 'fc-line', name: '通信プラン', category: 'communication', baseAmount: 3600 },
  { ...monthly, id: 'fc-utilities', name: '電気・ガス', category: 'housing', baseAmount: 8400, isCreditCard: true },
  { ...monthly, id: 'fc-video', name: '動画配信', category: 'hobby', baseAmount: 990, isCreditCard: true },
  { ...monthly, id: 'fc-insurance', name: '保険', category: 'other', baseAmount: 4200 },
  { ...monthly, id: 'fc-learning', name: '新聞・学習アプリ', category: 'self_improvement', baseAmount: 1480, isCreditCard: true },
  { ...monthly, id: 'fc-car-tax', name: '自動車税', category: 'transport', baseAmount: 30500, months: [5] },
];

export const initialIncomes: (IncomeItem & { months: number[] })[] = [
  { ...monthly, id: 'salary', name: 'サンプル給与', category: 'income', baseAmount: 224000 },
  { ...monthly, id: 'writing', name: '副業の原稿料', category: 'income', startMonth, baseAmount: 18000,
    priceChanges: [{ id: 'writing-raise', startMonth: monthAt(3), amount: 25000 }] },
  { ...monthly, id: 'bonus', name: '賞与', category: 'income', baseAmount: 120000, months: [6, 12] },
];

export const initialDebts: Debt[] = [
  { ...monthly, id: 'move', name: '引越しローン', category: 'debt', type: '借金', rate: 0,
    balance: 96000, initialAmount: 120000, baseMonthlyAmount: 8000, endMonth: monthAt(11) },
  { ...monthly, id: 'desk', name: '家具の分割払い', category: 'debt', type: '分割払い', rate: 0,
    balance: 24000, initialAmount: 36000, baseMonthlyAmount: 4000, endMonth: monthAt(5) },
  { ...monthly, id: 'scholarship', name: '奨学金', category: 'debt', type: '無利子', rate: 0,
    balance: 288000, initialAmount: 312000, baseMonthlyAmount: 12000, endMonth: monthAt(23) },
  { ...monthly, id: 'revolving', name: 'カードのリボ', category: 'debt', type: '借金', rate: 15,
    balance: 54000, initialAmount: 64455, baseMonthlyAmount: 6000, endMonth: monthAt(9) },
];

const cardLimit = 50000;
const plan: PlanData[] = Array.from({ length: 27 }, (_, index) => ({
  month: monthAt(index - 2),
  income: 0, fixedTotal: 0, debtTotal: 0, prevCcTotal: 0, available: 0,
  prediction: cardLimit, ccLimit: cardLimit,
  breakdowns: { income: [], fixed: [], debt: [], prevCc: [], total: [] },
  ...(index === 0 && {
    initialPrevCcItems: [
      { id: 'opening-card-fixed', name: 'カード払いの固定費', amount: 10870 },
      { id: 'opening-card-spending', name: '前月のカード利用', amount: 37120 },
    ],
  }),
}));

export const initialPlanData: PlanData[] = [...plan];
const history = calculateMonthlyPlan(
  plan.slice(0, 2), initialFixedCosts, initialDebts, initialIncomes, initialMonthlyDashboardExpenses, startMonth,
);
history.forEach((row, index) => {
  initialPlanData[index] = {
    ...plan[index],
    income: row.actualIncome,
    fixedTotal: row.actualFixedTotal,
    debtTotal: row.actualDebtTotal,
    prevCcTotal: row.actualPrevCc,
    available: row.diff,
    balance: row.balance,
    actualDebt: row.actualDebt,
    totalPay: row.totalPay,
    breakdowns: row.breakdowns,
  };
});
