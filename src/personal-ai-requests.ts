import { aiCategoryTotals } from './ai-categories';
import { requestAi, unavailableMessage } from './ai-consent';
import type { Expense } from './types/finance';

export type AiTurn = { role: 'user' | 'model'; text: string };
export type MonthlyAmounts = { month: string; income: number | null; payments: number | null; balance: number | null };

export function requestMonthAdvice(
  { month, income, payments, balance }: MonthlyAmounts,
  expenses: Pick<Expense, 'category' | 'amount'>[],
  message: string,
  previous: AiTurn[],
  signal?: AbortSignal,
) {
  const summary = { month, income, payments, balance, categories: aiCategoryTotals(expenses) };
  return previous.length ? requestAi('/chat', {
    userMsg: message.slice(0, 2000),
    history: previous.slice(-12).map(({ role, text }) => ({ role, text: text.slice(0, 2000) })),
    summary,
  }, signal) : requestAi('/advice', { summary }, signal);
}

export async function requestMonthlyMemo(
  monthStr: string, actualIncome: number, totalPay: number, balance: number, isCurrent: () => boolean,
) {
  try {
    const response = await requestAi('/memo', { monthStr, actualIncome, totalPay, balance });
    const { memo } = await response.json();
    if (typeof memo !== 'string' || !memo.trim()) throw new Error(unavailableMessage);
    if (isCurrent()) return memo;
  } catch (error) {
    if (isCurrent()) throw error;
  }
}
