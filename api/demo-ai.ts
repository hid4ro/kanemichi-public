import { Type } from '@google/genai';
import {
  initialCategories, initialDebts, initialFixedCosts, initialIncomes,
  initialMonthlyDashboardExpenses, initialPlanData,
} from '../src/constants/index.js';
import { demoToday } from '../src/constants/demoDate.js';
import { demoRecordsFor, sampleFor } from '../src/demo-data.js';
import { demoQuestions, type DemoQuestion } from '../src/demo-questions.js';
import type { CsvItem, Result } from '../src/ledger-shared.js';
import { monthOf } from '../src/utils/ledgerDates.js';
import { getNextMonthStr, parseMonth } from '../src/utils/dateUtils.js';
import { calculateMonthlyPlan, summarizeSpending } from '../src/utils/calculations/monthlyCalculations.js';
import { nextPlanRow } from '../src/utils/calculations/planProjection.js';
import { getAmountForMonth, isActiveInMonth } from '../src/utils/financeUtils.js';

const guidance: Record<DemoQuestion, string> = {
  where: '金額が大きい支出ジャンルと、現金・カードの内訳を教えてください。',
  card: '対象月と翌月のカード引き落とし額を比べ、負担が大きい月を教えてください。',
  prepay: '残高、金利、完済予定を見て、追加返済の効果と優先順位を説明してください。追加額が未指定なので、変更後の完済月や節約額は断定しないでください。',
  next: '翌月のカード引き落としと今月の支出を見て、先に見直す項目を提案してください。',
};

export function demoTask(body: unknown) {
  if (!isObject(body) || !isObject(body.input)) return;
  // Only the task, a month and a preset question id may come from the browser.
  // A request carrying anything else (CSV rows, prompts, household data) is refused.
  const allowedInput = body.task === 'p14-ask' ? ['month', 'question'] : ['month'];
  if (!onlyKeys(body, ['task', 'input']) || !onlyKeys(body.input, allowedInput)) return;
  const { task } = body;
  const { month, question } = body.input;
  if (typeof month !== 'string' || month.length !== 7 || !/^\d{4}\/(0[1-9]|1[0-2])$/.test(month)) return;
  const key = month.replace('/0', '/');
  if (task === 'p14-advice' || task === 'p14-reconcile') return { task, month: key } as const;
  if (task === 'p14-ask' && typeof question === 'string' && Object.hasOwn(demoQuestions, question)) {
    return { task, month: key, question: question as DemoQuestion } as const;
  }
}

function onlyKeys(value: Record<string, unknown>, allowed: string[]) {
  return Object.keys(value).every(key => allowed.includes(key));
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function demoSummary(month: string) {
  const expenses = demoRecordsFor(month);
  const current = monthOf(demoToday);
  const plan = [...initialPlanData, nextPlanRow(initialPlanData.at(-1), current)];
  const rows = calculateMonthlyPlan(plan, initialFixedCosts, initialDebts, initialIncomes,
    { ...initialMonthlyDashboardExpenses, [month]: expenses }, current);
  const row = rows.find(item => item.month === month);
  const nextMonth = getNextMonthStr(month);
  const next = rows.find(item => item.month === nextMonth);
  const personalExpenses = expenses.filter(expense => !expense.isBusinessExpense);
  const totals = new Map<string, number>();
  for (const expense of personalExpenses) {
    const name = initialCategories[expense.category]?.name ?? 'その他';
    totals.set(name, (totals.get(name) ?? 0) + expense.amount);
  }

  const recurring = (items: typeof initialIncomes | typeof initialFixedCosts) => items
    .filter(item => isActiveInMonth(item, month))
    .map(item => ({ name: item.name, amount: getAmountForMonth(item, month) }));
  const fixedCosts = recurring(initialFixedCosts);
  return {
    month,
    futureMonth: parseMonth(month) > parseMonth(current),
    income: row?.actualIncome ?? recurring(initialIncomes).reduce((sum, item) => sum + item.amount, 0),
    totalSpent: summarizeSpending(expenses, 0).spent,
    topCategories: [...totals].sort(([, a], [, b]) => b - a).slice(0, 5)
      .map(([name, amount]) => ({ name, amount })),
    cardSpending: personalExpenses.filter(item => !item.isCash).reduce((sum, item) => sum + item.amount, 0),
    cashSpending: personalExpenses.filter(item => item.isCash).reduce((sum, item) => sum + item.amount, 0),
    fixedCosts,
    fixedCostsTotal: fixedCosts.reduce((sum, item) => sum + item.amount, 0),
    debts: initialDebts.map(debt => ({
      name: debt.name,
      annualRatePercent: debt.rate,
      remainingBalance: row?.breakdowns.debt.find(item => item.id === debt.id)?.currentBalance
        ?? row?.debtBreakdown.find(item => item.id === debt.id)?.balance ?? null,
      payoffMonth: rows.find(item => item.breakdowns.debt.some(payment =>
        payment.id === debt.id && payment.principal >= payment.currentBalance))?.month ?? null,
    })),
    cardPayment: row?.actualPrevCc ?? null,
    nextMonth,
    nextCardPayment: row ? next?.actualPrevCc ?? null : null,
  };
}

export function advicePrompt(month: string, question?: DemoQuestion) {
  const instruction = question ? `${demoQuestions[question]} ${guidance[question]}`
    : '対象月の収支を見て、見直しのヒントを教えてください。';
  return `あなたは親しみやすい家計アドバイザーです。「〜だよ」「〜だね」のやさしい日本語で3文以内で答えてください。
以下は架空の家計データです。金額は円です。示された数値だけを根拠にして、金額や日付を作らないでください。
支出の集計は経費を除いた記録で、固定費と返済は別に扱います。将来の数字は見込みとして話してください。nullは不明を表します。
${instruction}
${JSON.stringify(demoSummary(month))}`;
}

export function reconciliationSample(month: string) {
  return {
    simplifiedCsv: sampleFor(month),
    currentExpenses: demoRecordsFor(month).filter(item => !item.isCash),
  };
}

type Sample = ReturnType<typeof reconciliationSample>;

export function reconciliationPrompt(sample: Sample) {
  return `架空のカードCSV明細と、架空の家計簿に登録された支出を照合してください。
CSVの全行を一度ずつ、matches または additions に入れ、csvItem は元の行をそのまま使ってください。
appExpenseId は登録された支出IDを一度だけ使ってください。
proposedAction は none、update_amount、update_name、update_both のいずれか、confidence は high または low を選んでください。
追加の suggestedCategory は ${Object.keys(initialCategories).join(', ')} から選んでください。理由は短い日本語で書いてください。
${JSON.stringify(sample)}`;
}

export function validReconciliationResult(result: unknown, sample: Sample): result is Result {
  if (!isObject(result) || !Array.isArray(result.matches) || !Array.isArray(result.additions)) return false;
  const ids = new Set(sample.currentExpenses.map(expense => expense.id));
  const remaining = [...sample.simplifiedCsv];
  const takeRow = (item: CsvItem) => {
    if (typeof item?.date !== 'string' || typeof item.name !== 'string' || !Number.isFinite(item.amount)) return false;
    const index = remaining.findIndex(row => row.date === item.date && row.name === item.name && row.amount === item.amount);
    if (index === -1) return false;
    remaining.splice(index, 1);
    return true;
  };
  return result.matches.every(match =>
    ids.delete(match?.appExpenseId) && takeRow(match.csvItem)
    && ['none', 'update_amount', 'update_name', 'update_both'].includes(match.proposedAction)
    && ['high', 'low'].includes(match.confidence) && typeof match.reason === 'string')
    && result.additions.every(addition => takeRow(addition?.csvItem)
      && typeof addition.suggestedCategory === 'string' && Object.hasOwn(initialCategories, addition.suggestedCategory)
      && typeof addition.isBusinessExpense === 'boolean' && typeof addition.reason === 'string')
    && remaining.length === 0;
}

const csvItemSchema = {
  type: Type.OBJECT,
  properties: { date: { type: Type.STRING }, name: { type: Type.STRING }, amount: { type: Type.NUMBER } },
  required: ['date', 'name', 'amount'],
};
const reason = { type: Type.STRING };
export const reconciliationSchema = {
  type: Type.OBJECT,
  properties: {
    matches: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          csvItem: csvItemSchema, reason, appExpenseId: { type: Type.STRING },
          proposedAction: { type: Type.STRING, enum: ['none', 'update_amount', 'update_name', 'update_both'] },
          confidence: { type: Type.STRING, enum: ['high', 'low'] },
        },
        required: ['csvItem', 'reason', 'appExpenseId', 'proposedAction', 'confidence'],
      },
    },
    additions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          csvItem: csvItemSchema, reason, suggestedCategory: { type: Type.STRING },
          isBusinessExpense: { type: Type.BOOLEAN },
        },
        required: ['csvItem', 'reason', 'suggestedCategory', 'isBusinessExpense'],
      },
    },
  },
  required: ['matches', 'additions'],
};
