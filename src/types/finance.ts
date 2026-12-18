// src/types/finance.ts
export type Category = string;

export interface Expense {
  id: string;
  amount: number;
  memo: string;
  date: string;
  category?: string;
  isBusinessExpense?: boolean;
  isCash?: boolean;
  sourceType?: 'dashboard' | 'fixedCost' | 'debt';
  sourceId?: string;
}

export interface PriceChange {
  id: string;
  startMonth: string;
  amount: number;
}

export interface FixedCost {
  id: string;
  name: string;
  category: string;
  startMonth: string;
  endMonth: string;
  months: number[];
  baseAmount: number;
  isCreditCard: boolean;
  priceChanges: PriceChange[];
}

export interface Debt {
  id: string;
  name: string;
  category: string;
  startMonth: string;
  endMonth: string;
  months: number[];
  baseMonthlyAmount: number;
  balance: number;
  type: '借金' | '分割払い' | '無利子';
  rate: number;
  isCreditCard: boolean;
  priceChanges: PriceChange[];
  initialAmount?: number;
  isPaidOff?: boolean;
  lastPaymentMonth?: string;
  paymentUndo?: { balance: number; endMonth: string; isPaidOff?: boolean; lastPaymentMonth?: string };
}

export interface IncomeItem {
  id: string;
  name: string;
  category: string;
  startMonth: string;
  endMonth: string;
  baseAmount: number;
  months?: number[];
  priceChanges: PriceChange[];
}

export interface BreakdownItem {
  id: string;
  name?: string;
  memo?: string;
  amount: number;
  isPrediction?: boolean;
  isFixed?: boolean;
  isDebt?: boolean;
  isCreditCard?: boolean;
  date?: string;
  isBusinessExpense?: boolean;
  isCash?: boolean;
  typeLabel?: string;
  isGroupedCc?: boolean;
  items?: BreakdownItem[];
  category?: string;
  type?: string;
  interest?: number;
  principal?: number;
}

export interface BreakdownData {
  income: BreakdownItem[];
  fixed: BreakdownItem[];
  debt: BreakdownItem[];
  prevCc: BreakdownItem[];
  total: BreakdownItem[];
}

export interface PlanData {
  month: string;
  income: number;
  fixedTotal: number;
  debtTotal: number;
  prevCcTotal: number;
  available: number;
  prediction: number;
  breakdowns: BreakdownData;
  initialPrevCcItems?: BreakdownItem[];
  ccLimit?: number;
  balance?: number;
  actualDebt?: number;
  totalPay?: number;
  status?: string;
  comment?: string;
}

export interface ComputedPlanData extends PlanData {
  balance: number;
  actualDebt: number;
  totalPay: number;
  ccLimit: number;
  debtLoan: number;
  debtNoInterest: number;
  debtInstallment: number;
  actualIncome?: number;
  actualFixed?: number;
  actualFixedTotal?: number;
  actualDebtTotal?: number;
  actualPrevCc?: number;
  actualPrevCcDashboard?: number;
  actualCashDashboard?: number;
  diff?: number;
}

export type CelebrationType = 'complete' | 'milestone' | 'monthly';

export interface CelebrationData {
  type: CelebrationType;
  debt?: Debt;
}

export interface EffectData {
  id: number;
  x: number;
  y: number;
  color: string;
}

export interface AiModalData {
  isOpen: boolean;
  isLoading: boolean;
  isError: boolean;
  imageError: boolean;
  month: string;
  messages: any[];
  imageUrl: string;
  initialPrompt?: string;
}

export interface RecapData {
  mode?: 'plain' | 'alt';
  text?: string;
  imageUrl?: string;
  imageError?: boolean;
  messages?: any[];
  isError?: boolean;
  isReplyLoading?: boolean;
}

export interface ImageHistoryItem {
  url: string;
  link: string;
  date: string;
  prompt: string;
  isBlocked: boolean;
  isLiked: boolean;
}
