import { createSignal, type Component } from "solid-js";

export type ToastVariant = "default" | "destructive";

export interface Toast {
  id: number;
  title: string;
  description?: string;
  /** Bold suffix rendered after the description (e.g. an achievement name). */
  emphasis?: string;
  icon?: Component<{ class?: string }>;
  variant: ToastVariant;
}

const TOAST_LIMIT = 3;
const TOAST_DURATION_MS = 5000;

const [toasts, setToasts] = createSignal<Toast[]>([]);
let nextId = 1;

export { toasts };

export function dismissToast(id: number) {
  setToasts((list) => list.filter((t) => t.id !== id));
}

export function toast(options: Omit<Toast, "id" | "variant"> & { variant?: ToastVariant }) {
  const id = nextId++;
  setToasts((list) => [{ variant: "default" as const, ...options, id }, ...list].slice(0, TOAST_LIMIT));
  setTimeout(() => dismissToast(id), TOAST_DURATION_MS);
  return id;
}
