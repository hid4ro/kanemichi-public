import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useBackClose } from './back-close';

export const monthLabel = (month: string) => {
  const [year, number] = month.split('/').map(Number);
  return `${year}年${number}月`;
};

export function DemoSheet({ title, engine, close, children, celebration = false, hideClose = false }: {
  title: string; engine?: string; close: () => void; children: ReactNode; celebration?: boolean; hideClose?: boolean;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useBackClose(close);
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={dialog} className={celebration ? 'demo-celebration card' : 'demo-sheet card'}
    aria-labelledby={id} onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="demo-sheet-content">
      <header className="section-header">
        <div><h2 id={id}>{title}</h2>{engine && <small className="quiet">{engine}</small>}</div>
        {!celebration && !hideClose && <button className="icon-button" aria-label="閉じる" onClick={close}><X size={20} /></button>}
      </header>
      {children}
    </div>
  </dialog>;
}
