import { PlanData, FixedCost, Debt, IncomeItem, Expense } from '../../types/finance.js';
import { isActiveInMonth, getAmountForMonth } from '../financeUtils.js';
import { parseMonth } from '../dateUtils.js';

export interface ComputedPlanRow extends PlanData {
  actualIncome: number;
  incomeBreakdown: string;
  actualFixed: number;
  actualFixedTotal: number;
  actualDebt: number;
  actualDebtTotal: number;
  actualPrevCc: number;
  actualPrevCcDashboard: number;
  actualCashDashboard: number;
  totalPay: number;
  diff: number;
  balance: number;
  totalDebt: number;
  ccLimit: number;
  debtBreakdown: {
    id: string;
    name: string;
    balance: number;
    category: string;
    type: string;
  }[];
  debtLoan: number;
  debtNoInterest: number;
  debtInstallment: number;
  breakdowns: {
    income: any[];
    fixed: any[];
    debt: any[];
    prevCc: any[];
    cash: any[];
    total: any[];
  };
}

export const calculateMonthlyPlan = (
  planData: PlanData[],
  fixedCosts: FixedCost[],
  debts: Debt[],
  incomes: IncomeItem[],
  monthlyDashboardExpenses: Record<string, Expense[]>,
  currentMonthStr: string,
  extraRepayment = 0
): ComputedPlanRow[] => {
  let currentBalance = 0;
  let debtBalances = debts.map(d => ({ id: d.id, balance: d.initialAmount ?? d.balance }));
  const projectionStart = parseMonth(currentMonthStr);
  if (extraRepayment > 0) {
    const rates = new Map(debts.map(debt => [debt.id, debt.rate]));
    debtBalances.sort((a, b) => (rates.get(b.id) ?? 0) - (rates.get(a.id) ?? 0));
  }
  const ccGeneratedByMonth: Record<string, any[]> = {};

  return planData.map((row, index) => {
    const currentDebtTotal = debtBalances.reduce((sum, db) => sum + db.balance, 0);
    
    // Add any new debts to debtBalances that aren't there yet
    debts.forEach(d => {
      if (!debtBalances.some(db => db.id === d.id)) {
        debtBalances.push({ id: d.id, balance: d.balance });
      }
    });

    const incomeItemsForMonth = incomes.filter(item => isActiveInMonth(item, row.month)).map(item => ({ ...item, amount: getAmountForMonth(item, row.month) }));
    const incomeBreakdown = incomeItemsForMonth.map(item => `- ${item.name}: ${item.amount}円`).join('\n') || 'なし';
    const actualIncome = incomeItemsForMonth.reduce((sum, item) => sum + item.amount, 0);

    const fixedItemsForMonth = fixedCosts.filter(item => isActiveInMonth(item, row.month)).map(item => ({ ...item, amount: getAmountForMonth(item, row.month) }));
    const fixedCash = fixedItemsForMonth.filter(i => !i.isCreditCard);
    const fixedCc = fixedItemsForMonth.filter(i => i.isCreditCard);
    const actualFixedCash = fixedCash.reduce((sum, item) => sum + item.amount, 0);
    const actualFixedTotal = fixedItemsForMonth.reduce((sum, item) => sum + item.amount, 0);

    const debtItemsForMonth: any[] = [];
    let totalDebtPayment = 0;
    let actualDebtCash = 0;
    let actualDebtCc = 0;
    const debtCcItems: any[] = [];

    let extraAvailable = extraRepayment;
    debtBalances = debtBalances.map(db => {
      const item = debts.find(d => d.id === db.id);
      if (!item) return db;
      
      const m = parseMonth(row.month);
      const lastPaidM = item.lastPaymentMonth ? parseMonth(item.lastPaymentMonth) : projectionStart - 1;
      // A plan can start after the most recent recorded payment.
      if (m > lastPaidM && (index === 0 || parseMonth(planData[index - 1].month) <= lastPaidM)) {
        db = { ...db, balance: item.balance };
      }
      const start = item.startMonth ? parseMonth(item.startMonth) : 0;
      if (m < start) return db;
      
      const payoffCutoff = item.lastPaymentMonth || item.endMonth;
      const paidOffAt = payoffCutoff ? parseMonth(payoffCutoff) : 0;
      if (item.isPaidOff && paidOffAt && m > paidOffAt) return { ...db, balance: 0 };

      if (item.months?.length && !item.months.includes(Number(row.month.split('/')[1]))) {
        return item.isPaidOff && m === paidOffAt ? { ...db, balance: 0 } : db;
      }

      if (db.balance <= 0) return db;

      let amount = getAmountForMonth(item, row.month);
      
      const end = item.endMonth ? parseMonth(item.endMonth) : 999999;
      if (m > end && db.balance > 0) {
        amount = getAmountForMonth(item, item.endMonth!);
      }
      
      if (amount >= 0) {
        let isAlreadyPaid = false;
        if (item.lastPaymentMonth) {
          isAlreadyPaid = m <= parseMonth(item.lastPaymentMonth);
        } else {
          isAlreadyPaid = m < parseMonth(currentMonthStr);
        }

        let interest = 0;
        let principal = amount;

        if (item.rate > 0 && db.balance > 0) {
          interest = Math.floor(db.balance * (item.rate / 100) / 12);
          principal = amount - interest;
        }

        if (!isAlreadyPaid) {
          if (m >= projectionStart && extraAvailable > 0) {
            const extra = Math.min(extraAvailable, Math.max(0, db.balance - principal));
            amount += extra;
            principal += extra;
            extraAvailable -= extra;
          }
          if (principal > 0 && db.balance < principal) {
            principal = db.balance;
            amount = principal + interest;
          }
        }

        debtItemsForMonth.push({ ...item, amount, currentBalance: db.balance, interest, principal });
        totalDebtPayment += amount;
        if (item.isCreditCard) {
          actualDebtCc += amount;
          debtCcItems.push({ ...item, amount, currentBalance: db.balance, interest, principal });
        } else {
          actualDebtCash += amount;
        }
        
        let newBalance = Math.max(0, db.balance - principal);
        
        // If initialAmount is not set or equals current balance, and it's a past month, don't reduce to avoid unnatural drops and jumps
        if (isAlreadyPaid && (!item.initialAmount || item.initialAmount === item.balance) && m !== lastPaidM) {
          newBalance = db.balance;
        }
        
        if (m === lastPaidM) {
          newBalance = item.balance;
        }

        return { ...db, balance: newBalance };
      }
      return db;
    });

    const dashboardExpenses = monthlyDashboardExpenses[row.month] || [];
    const ccDashboardExpenses = dashboardExpenses.filter(e => !e.isCash);
    const cashDashboardExpenses = dashboardExpenses.filter(e => e.isCash);
    
    const actualCashDashboard = cashDashboardExpenses.reduce((sum, e) => sum + e.amount, 0);

    ccGeneratedByMonth[row.month] = [
      ...fixedCc.map(f => ({ ...f, isFixed: true })),
      ...debtCcItems.map(d => ({ ...d, isDebt: true })),
      ...ccDashboardExpenses.map(e => ({ ...e, name: e.memo, isDashboard: true }))
    ];

    let actualPrevCc = 0;
    let actualPrevCcDashboard = 0;
    const prevCcItems: any[] = [];

    if (index === 0) {
      const initialPrevCcItems = row.initialPrevCcItems || [];
      actualPrevCc = initialPrevCcItems.reduce((sum, i) => sum + i.amount, 0);
      actualPrevCcDashboard = actualPrevCc;
      prevCcItems.push(...initialPrevCcItems);
    } else {
      const prevMonthRow = planData[index - 1];
      const prevMonthStr = prevMonthRow.month;
      const isPastOrCurrent = parseMonth(prevMonthStr) <= parseMonth(currentMonthStr);

      if (isPastOrCurrent) {
        const prevCcGenerated = ccGeneratedByMonth[prevMonthStr] || [];
        actualPrevCc = prevCcGenerated.reduce((sum, e) => sum + e.amount, 0);
        actualPrevCcDashboard = prevCcGenerated.filter(e => e.isDashboard && !e.isBusinessExpense).reduce((sum, e) => sum + e.amount, 0);
        prevCcItems.push(...prevCcGenerated);
      } else {
        actualPrevCc = prevMonthRow.ccLimit;
        actualPrevCcDashboard = prevMonthRow.ccLimit;
        prevCcItems.push({ id: `pred-${prevMonthStr}`, name: '前月の利用予測', amount: prevMonthRow.ccLimit, isPrediction: true });
      }
    }

    const totalPay = actualFixedCash + actualDebtCash + actualPrevCc + actualCashDashboard;
    const diff = actualIncome - totalPay;
    currentBalance += diff;

    return {
      ...row,
      actualIncome,
      incomeBreakdown,
      actualFixed: actualFixedCash,
      actualFixedTotal,
      actualDebt: actualDebtCash,
      actualDebtTotal: totalDebtPayment,
      actualPrevCc,
      actualPrevCcDashboard,
      actualCashDashboard,
      totalPay,
      diff,
      balance: currentBalance,
      totalDebt: currentDebtTotal,
      ccLimit: row.ccLimit || 0,
      debtBreakdown: debtBalances.map(db => {
        const original = debts.find(d => d.id === db.id);
        return {
          id: db.id,
          name: original?.name || '不明な借金',
          balance: db.balance,
          category: original?.category || 'debt',
          type: original?.type || '借金'
        };
      }),
      debtLoan: debtBalances.reduce((sum, db) => {
        const original = debts.find(d => d.id === db.id);
        return original?.type === '借金' ? sum + db.balance : sum;
      }, 0),
      debtNoInterest: debtBalances.reduce((sum, db) => {
        const original = debts.find(d => d.id === db.id);
        return original?.type === '無利子' ? sum + db.balance : sum;
      }, 0),
      debtInstallment: debtBalances.reduce((sum, db) => {
        const original = debts.find(d => d.id === db.id);
        return original?.type === '分割払い' ? sum + db.balance : sum;
      }, 0),
      breakdowns: {
        income: incomeItemsForMonth,
        fixed: fixedItemsForMonth,
        debt: debtItemsForMonth,
        prevCc: prevCcItems,
        cash: cashDashboardExpenses.map(e => ({ ...e, name: e.memo, isDashboard: true, typeLabel: '現金払い' })),
        total: [
          ...fixedCash.map(f => ({ ...f, isFixed: true, typeLabel: '固定費' })),
          ...debtItemsForMonth.filter(d => !d.isCreditCard).map(d => ({ ...d, isDebt: true, typeLabel: '借入返済' })),
          ...cashDashboardExpenses.map(e => ({ ...e, name: e.memo, isDashboard: true, typeLabel: '現金払い' })),
          ...(actualPrevCc === 0 ? [] : [{ id: 'grouped-cc', name: 'クレジットカード引落', amount: actualPrevCc, isGroupedCc: true, items: prevCcItems }])
        ]
      }
    };
  });
};

export function summarizeSpending(expenses: Expense[], limit: number) {
  const spent = expenses.reduce((sum, expense) => sum + (expense.isBusinessExpense ? 0 : expense.amount), 0);
  return { spent, remaining: limit - spent };
}
