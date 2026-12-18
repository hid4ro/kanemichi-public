import React from 'react';
import { Calendar } from 'lucide-react';

interface RecapButtonProps {
  isPlainMode: boolean;
  handleGenerateRecap: (mode: 'plain' | 'alt') => void;
}

export default function RecapButton({
  isPlainMode,
  handleGenerateRecap
}: RecapButtonProps) {
  return (
    <button
      onClick={() => {
        handleGenerateRecap('plain');
      }}
      className={`w-full p-4 rounded-xl font-bold text-base flex items-center justify-center gap-2 transition-all ${
        'bg-accent text-white hover:bg-accent/90 shadow-md'
      }`}
    >
      <Calendar className="w-4 h-4" />
      {'先月の振り返りを見る'}
    </button>
  );
}
