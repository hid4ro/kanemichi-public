import { useState } from 'react';

export const useExpenseInput = () => {
  const [amountInput, setAmountInput] = useState('');
  const [memoInput, setMemoInput] = useState('');
  const [categoryInput, setCategoryInput] = useState<string>('other');
  const [isBusinessExpenseInput, setIsBusinessExpenseInput] = useState(false);
  const [isCashInput, setIsCashInput] = useState(false);

  const clearInput = () => {
    setAmountInput('');
    setMemoInput('');
    setCategoryInput('other');
    setIsBusinessExpenseInput(false);
    setIsCashInput(false);
  };

  return {
    amountInput,
    setAmountInput,
    memoInput,
    setMemoInput,
    categoryInput,
    setCategoryInput,
    isBusinessExpenseInput,
    setIsBusinessExpenseInput,
    isCashInput,
    setIsCashInput,
    clearInput
  };
};
