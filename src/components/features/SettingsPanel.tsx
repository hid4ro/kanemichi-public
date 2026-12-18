// src/components/features/SettingsPanel.tsx
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, Reorder } from 'motion/react';
import FixedCostsSettings from './settings/FixedCostsSettings';
import DebtsSettings from './settings/DebtsSettings';
import CategoriesSettings from './settings/CategoriesSettings';
import ThemeSettings from './settings/ThemeSettings';
import { SortableCard } from '../ui/SortableCard';
import { PLAIN_TEXTS } from '../../constants';
import { FixedCost, Debt } from '../../types/finance';
interface SettingsPanelProps {
  isPlainMode: boolean;
  isDark: boolean;
  fixedCostSortType: string;
  setFixedCostSortType: (type: any) => void;
  fixedCostSortDirection: string;
  setFixedCostSortDirection: (dir: any) => void;
  setEditingFixedCost: (cost: any) => void;
  fixedCosts: FixedCost[];
  setFixedCosts: (costs: FixedCost[]) => void;
  debtSortType: string;
  setDebtSortType: (type: any) => void;
  debtSortDirection: string;
  setDebtSortDirection: (dir: any) => void;
  setEditingDebt: (debt: any) => void;
  debts: Debt[];
  setDebts: (debts: Debt[]) => void;
  handleMonthlyPayment: (id: string) => void;
  currentMonthStr: string;
  categories: any;
  setCategories: (cats: any) => void;
  settingsOrder: string[];
  setSettingsOrder: (order: string[]) => void;
  setCelebration: (val: any) => void;
}

export default function SettingsPanel({
  isPlainMode,
  isDark,
  fixedCostSortType,
  setFixedCostSortType,
  fixedCostSortDirection,
  setFixedCostSortDirection,
  setEditingFixedCost,
  fixedCosts,
  setFixedCosts,
  debtSortType,
  setDebtSortType,
  debtSortDirection,
  setDebtSortDirection,
  setEditingDebt,
  debts,
  setDebts,
  handleMonthlyPayment,
  currentMonthStr,
  categories,
  setCategories,
  settingsOrder,
  setSettingsOrder,
  setCelebration
}: SettingsPanelProps) {
  const texts = PLAIN_TEXTS;

  const renderCard = (id: string) => {
    switch (id) {
      case 'fixedCosts':
        return (
          <SortableCard key={id} id={id} order={settingsOrder} setOrder={setSettingsOrder} isPlainMode={isPlainMode}>
            <FixedCostsSettings
              isPlainMode={isPlainMode}
              isDark={isDark}
              texts={texts}
              fixedCostSortType={fixedCostSortType}
              setFixedCostSortType={setFixedCostSortType}
              fixedCostSortDirection={fixedCostSortDirection}
              setFixedCostSortDirection={setFixedCostSortDirection}
              setEditingFixedCost={setEditingFixedCost}
              fixedCosts={fixedCosts}
              setFixedCosts={setFixedCosts}
              currentMonthStr={currentMonthStr}
            />
          </SortableCard>
        );
      case 'debts':
        return (
          <SortableCard key={id} id={id} order={settingsOrder} setOrder={setSettingsOrder} isPlainMode={isPlainMode}>
            <DebtsSettings
              isPlainMode={isPlainMode}
              isDark={isDark}
              texts={texts}
              debtSortType={debtSortType}
              setDebtSortType={setDebtSortType}
              debtSortDirection={debtSortDirection}
              setDebtSortDirection={setDebtSortDirection}
              setEditingDebt={setEditingDebt}
              debts={debts}
              setDebts={setDebts}
              handleMonthlyPayment={handleMonthlyPayment}
              currentMonthStr={currentMonthStr}
              setCelebration={setCelebration}
            />
          </SortableCard>
        );
      case 'categories':
        return (
          <SortableCard key={id} id={id} order={settingsOrder} setOrder={setSettingsOrder} isPlainMode={isPlainMode}>
            <CategoriesSettings
              isPlainMode={isPlainMode}
              isDark={isDark}
              categories={categories}
              setCategories={setCategories}
            />
          </SortableCard>
        );
      case 'theme':
        return (
          <SortableCard key={id} id={id} order={settingsOrder} setOrder={setSettingsOrder} isPlainMode={isPlainMode}>
            <ThemeSettings
              isPlainMode={isPlainMode}
              isDark={isDark}
            />
          </SortableCard>
        );
      default:
        return null;
    }
  };

  return (
    <div className="max-w-[4000px] mx-auto space-y-8 readable-text pb-20">
      <Reorder.Group as="div" axis="y" values={settingsOrder} onReorder={setSettingsOrder} className="columns-1 md:columns-[420px] gap-4">
        {settingsOrder.map(renderCard)}
      </Reorder.Group>
      
    </div>
  );
}
