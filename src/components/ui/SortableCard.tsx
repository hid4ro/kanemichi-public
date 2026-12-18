import React from 'react';
import { Reorder, useDragControls } from 'motion/react';

interface SortableCardProps {
  id: string;
  order: string[];
  setOrder: (order: string[]) => void;
  isPlainMode: boolean;
  children: React.ReactNode;
  className?: string;
}

export function SortableCard({ id, order, setOrder, isPlainMode, children, className = '' }: SortableCardProps) {
  const index = order.indexOf(id);
  const dragControls = useDragControls();

  if (index === -1) return <>{children}</>;

  return (
    <Reorder.Item 
      value={id}
      id={id}
      dragListener={false}
      dragControls={dragControls}
      className={`relative group list-none sortable-item break-inside-avoid mb-2 sm:mb-3 ${className}`}
      whileDrag={{ scale: 1.02, zIndex: 999 }}
    >
      <div 
        className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center justify-center w-16 h-4 cursor-grab active:cursor-grabbing opacity-30 hover:opacity-100 transition-opacity sm:hidden"
        onPointerDown={(e) => dragControls.start(e)}
        style={{ touchAction: "none" }}
        title="ドラッグして移動"
      >
        <div className={`w-10 h-1.5 rounded-full ${'bg-gray-400'}`} />
      </div>
      {children}
    </Reorder.Item>
  );
}
