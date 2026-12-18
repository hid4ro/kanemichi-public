import { useMemo } from 'react';
import { PlanData, FixedCost, Debt, IncomeItem, Expense } from '../types/finance';
import { calculateMonthlyPlan, ComputedPlanRow } from '../utils/calculations/monthlyCalculations';

export const useMonthlyPlanCalculation = (
  planData: PlanData[],
  fixedCosts: FixedCost[],
  debts: Debt[],
  incomes: IncomeItem[],
  monthlyDashboardExpenses: Record<string, Expense[]>,
  currentMonthStr: string,
  extraRepayment = 0
): ComputedPlanRow[] => {
  return useMemo(() => {
    return calculateMonthlyPlan(
      planData,
      fixedCosts,
      debts,
      incomes,
      monthlyDashboardExpenses,
      currentMonthStr,
      extraRepayment
    );
  }, [planData, fixedCosts, debts, incomes, monthlyDashboardExpenses, currentMonthStr, extraRepayment]);
};
