import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

const tabs = [
  ['now', '今月'], ['plan', '返済計画'], ['analysis', '分析'], ['settings', '固定費と借入'],
] as const;
export type Tab = typeof tabs[number][0];

export function useDemoTab() {
  const readTab = () => tabs.find(([id]) => location.hash === '#' + id)?.[0] ?? 'now';
  const [tab, setTab] = useState<Tab>(readTab);
  useEffect(() => {
    const sync = () => setTab(readTab());
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);
  function select(next: Tab, replace = false) {
    if (location.hash !== '#' + next) {
      if (replace) history.replaceState(history.state, '', '#' + next);
      else history.pushState(null, '', '#' + next);
    }
    setTab(next);
  }
  return { tab, select };
}

export function DemoNavigation({ tab, select, menu }: ReturnType<typeof useDemoTab> & { menu: ReactNode }) {
  const list = useRef<HTMLDivElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const group = list.current!;
    const pill = indicator.current!;
    const active = group.querySelector<HTMLButtonElement>('[aria-selected=true]')!;
    function position(animate: boolean) {
      const previous = pill.getBoundingClientRect();
      pill.getAnimations().forEach(animation => animation.cancel());
      pill.style.width = active.offsetWidth + 'px';
      pill.style.left = active.offsetLeft + 'px';
      const next = pill.getBoundingClientRect();
      if (animate && previous.width && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        pill.animate([
          { transform: `translateX(${previous.left - next.left}px) scaleX(${previous.width / next.width})` },
          { transform: 'none' },
        ], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
      const scroller = group.parentElement!;
      if (next.right > scroller.getBoundingClientRect().right || next.left < scroller.getBoundingClientRect().left) {
        scroller.scrollLeft = active.offsetLeft - (scroller.clientWidth - active.offsetWidth) / 2;
      }
    }
    position(true);
    const resize = new ResizeObserver(() => {
      if (pill.offsetWidth !== active.offsetWidth || pill.offsetLeft !== active.offsetLeft) position(false);
    });
    group.querySelectorAll('button').forEach(button => resize.observe(button));
    return () => resize.disconnect();
  }, [tab]);

  return <nav className="demo-nav" aria-label="Kanemichi">
    <div className="demo-nav-scroll">
      <div ref={list} className="demo-tabs" role="tablist" aria-label="Kanemichi">
        <span ref={indicator} className="tab-indicator" aria-hidden="true" />
        {tabs.map(([id, label], index) => <button key={id} id={`tab-${id}`} role="tab"
          aria-selected={id === tab} aria-controls={`panel-${id}`} tabIndex={id === tab ? 0 : -1}
          onClick={() => select(id)} onKeyDown={event => {
            const count = tabs.length;
            const next = { ArrowLeft: (index + count - 1) % count, ArrowRight: (index + 1) % count, Home: 0, End: count - 1 }[event.key];
            if (next === undefined) return;
            event.preventDefault();
            select(tabs[next][0]);
            list.current?.querySelectorAll('button')[next]?.focus({ preventScroll: true });
          }}>{label}</button>)}
      </div>
    </div>
    {menu}
  </nav>;
}
