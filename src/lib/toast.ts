import { useSyncExternalStore } from 'react';

/**
 * 画面下に短く出すお知らせ（トースト）。表示は app/_layout.tsx の ToastHost が行う。
 */

export const TOAST_DURATION_MS = 2000;

type ToastState = { id: number; message: string } | null;

let current: ToastState = null;
let nextId = 1;
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function showToast(message: string) {
  current = { id: nextId++, message };
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    current = null;
    timer = null;
    emit();
  }, TOAST_DURATION_MS);
  emit();
}

export function useToast(): ToastState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => current,
  );
}
