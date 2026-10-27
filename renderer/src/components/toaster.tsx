import { For, Show } from "solid-js";
import { Dynamic } from "solid-js/web";
import { toasts, dismissToast } from "@/stores/toast";
import { X } from "lucide-solid";
import { cn } from "@/lib/utils";

export function Toaster() {
  return (
    <div class="fixed bottom-0 right-0 z-[100] flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px] pointer-events-none gap-2">
      <For each={toasts()}>
        {(t) => {
          return (
            <div
              class={cn(
                "pointer-events-auto relative flex w-full items-center justify-between space-x-4 overflow-hidden rounded-md border p-4 pr-8 shadow-lg transition-all animate-in slide-in-from-bottom-5",
                t.variant === "destructive"
                  ? "destructive group border-destructive bg-destructive text-destructive-foreground"
                  : "border bg-card text-card-foreground"
              )}
            >
              <div class="flex items-start gap-3">
                <Show when={t.icon}>
                  <div class="mt-0.5 text-primary">
                    <Dynamic component={t.icon} class="h-5 w-5" />
                  </div>
                </Show>
                <div class="grid gap-1">
                  <div class="text-sm font-semibold">{t.title}</div>
                  <Show when={t.description || t.emphasis}>
                    <div class="text-xs opacity-90">
                      {t.description}{" "}
                      <Show when={t.emphasis}>
                        <strong class="font-bold underline">{t.emphasis}</strong>
                      </Show>
                    </div>
                  </Show>
                </div>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                class="absolute right-2 top-2 rounded-md p-1 text-foreground/50 opacity-70 transition-opacity hover:opacity-100 focus:opacity-100 focus:outline-none focus:ring-2 cursor-pointer"
              >
                <X class="h-4 w-4" />
              </button>
            </div>
          );
        }}
      </For>
    </div>
  );
}
