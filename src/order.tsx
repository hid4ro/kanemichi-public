import { useState, type CSSProperties, type ReactNode } from 'react';

export function reorder<T>(items: readonly T[], from: number, to: number): T[] {
  if (from < 0 || to < 0 || from >= items.length || to >= items.length) return [...items];
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export function Orderable({ id, index, count, onMove, children, mobileOrder }: {
  id: string; mobileOrder?: number; index: number; count: number; onMove: (from: number, to: number) => void; children: ReactNode;
}) {
  const [dragging, setDragging] = useState(false);
  return <div className="orderable" style={mobileOrder === undefined ? undefined : { '--mobile-order': mobileOrder } as CSSProperties} data-dragging={dragging} onDragOver={event => {
    if (event.dataTransfer.types.includes('application/x-kanemichi-' + id)) event.preventDefault();
  }} onDrop={event => {
    const value = event.dataTransfer.getData('application/x-kanemichi-' + id);
    if (!value) return;
    event.preventDefault();
    onMove(Number(value), index);
  }}>
    {children}
    <div className="order-controls">
      <span draggable title="ドラッグで並べ替え" aria-hidden="true"
        onDragStart={event => {
          event.dataTransfer.setData('application/x-kanemichi-' + id, String(index));
          event.dataTransfer.effectAllowed = 'move';
          setDragging(true);
        }} onDragEnd={() => setDragging(false)}>⠿</span>
      <button className="icon-button" disabled={index === 0} aria-label="上へ移動" onClick={() => onMove(index, index - 1)}>↑</button>
      <button className="icon-button" disabled={index === count - 1} aria-label="下へ移動" onClick={() => onMove(index, index + 1)}>↓</button>
    </div>
  </div>;
}
