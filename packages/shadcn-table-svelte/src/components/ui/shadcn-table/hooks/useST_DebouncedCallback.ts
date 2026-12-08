import { onDestroy } from 'svelte';

/** What `useST_DebouncedCallback` returns. */
export interface ST_DebouncedCallback<Args extends unknown[]> {
  cancel: () => void;
  flush: () => void;
  isPending: () => boolean;
  run: (...args: Args) => void;
}

/**
 * Debounces `fn` by `wait()` milliseconds. `run` restarts the wait with new
 * arguments; when it ends `fn` is called with the last arguments. `flush`
 * calls a pending call now, `cancel` drops it, `isPending` reports one.
 * `wait` is read on each `run`; a wait of 0 or less calls `fn` at once. A
 * call still pending when the component is destroyed is flushed. Call it
 * during component init.
 */
export const useST_DebouncedCallback = <Args extends unknown[]>(
  fn: (...args: Args) => void,
  wait: () => number,
): ST_DebouncedCallback<Args> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pendingArgs: Args | undefined;
  const cancel = () => {
    clearTimeout(timer);
    timer = undefined;
    pendingArgs = undefined;
  };
  const flush = () => {
    if (pendingArgs === undefined) return;
    const args = pendingArgs;
    cancel();
    fn(...args);
  };
  const run = (...args: Args) => {
    clearTimeout(timer);
    pendingArgs = args;
    const ms = wait();
    if (ms <= 0) {
      flush();
      return;
    }
    timer = setTimeout(flush, ms);
  };

  onDestroy(flush);

  return { cancel, flush, isPending: () => pendingArgs !== undefined, run };
};
