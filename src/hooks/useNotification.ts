import { useState, useCallback } from 'react';

interface ToastConfig {
  message: string;
  type: 'success' | 'error' | 'info';
}

interface ConfirmConfig {
  title: string;
  message: string;
  onConfirm: () => void;
  isDanger?: boolean;
}

export const useNotification = () => {
  const [toast, setToast] = useState<ToastConfig | null>(null);
  const [confirm, setConfirm] = useState<ConfirmConfig | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const showConfirm = useCallback((config: ConfirmConfig) => {
    setConfirm(config);
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirm(null);
  }, []);

  return {
    toast,
    showToast,
    confirm,
    showConfirm,
    closeConfirm
  };
};
