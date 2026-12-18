import { useLayoutEffect, useRef } from 'react';
import { isDemo } from './app-mode';

// The phone's back button closes the open dialog instead of leaving the app.
// One history entry (same URL, marked in history.state) stands for "a dialog is open":
// back pops it and the top dialog closes; closing a dialog with its own button pops it too.
const marker = 'kanemichiDialog';

type Browser = {
  history: Pick<History, 'state' | 'pushState' | 'replaceState' | 'back'>;
  url: () => string;
  onPop: (handler: () => void) => void;
  defer: (task: () => void) => void;
};

export function createBackStack({ history, url, onPop, defer }: Browser) {
  const dialogs: (() => void)[] = [];
  let leaving: string | undefined; // set while our own history.back() is on its way
  let queued = false;
  const marked = () => history.state?.[marker] === true;

  // Runs after the dialogs settle, so closing one and opening another at once leaves history alone.
  function sync() {
    queued = false;
    if (leaving !== undefined) return;
    if (dialogs.length && !marked()) history.pushState({ [marker]: true }, '');
    else if (!dialogs.length && marked()) {
      leaving = url();
      history.back();
    }
  }
  function schedule() {
    if (queued) return;
    queued = true;
    defer(sync);
  }

  onPop(() => {
    if (leaving !== undefined) {
      // Our own back(): keep the address the dialog entry had (the guide switches tabs while open).
      if (url() !== leaving) history.replaceState(history.state, '', leaving);
      leaving = undefined;
    } else if (dialogs.length && !marked()) dialogs.at(-1)!();
    schedule();
  });
  schedule();

  return function open(close: () => void) {
    dialogs.push(close);
    schedule();
    return () => {
      const index = dialogs.lastIndexOf(close);
      if (index >= 0) dialogs.splice(index, 1);
      schedule();
    };
  };
}

// Not in the demo: it runs in an iframe, where new entries would take over the parent page's back button.
const open = isDemo || typeof history === 'undefined' ? undefined : createBackStack({
  history,
  url: () => location.href,
  onPop: handler => window.addEventListener('popstate', handler, true),
  defer: task => window.setTimeout(task),
});

export function useBackClose(close: () => void, isOpen = true) {
  const latest = useRef(close);
  latest.current = close;
  useLayoutEffect(() => isOpen ? open?.(() => latest.current()) : undefined, [isOpen]);
}
