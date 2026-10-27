import { createSignal, createMemo, For, Show } from "solid-js";
import { books } from "@/stores/books";
import { settings } from "@/stores/settings";
import { achievements, type Achievement } from "@/lib/achievements";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/basic";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/controls";
import { Lock } from "lucide-solid";
import { cn } from "@/lib/utils";

const CATEGORY_ORDER = [
  "Total Books",
  "Pages Read",
  "Genre Explorer",
  "Authors",
  "Reading Streaks & Habits",
  "Reviews",
  "Series Milestones",
  "Tracking",
];

export default function AchievementsPage() {
  const [filterMode, setFilterMode] = createSignal<"all" | "unlocked" | "locked">("all");

  const displayName = () =>
    settings.username && settings.username.trim() ? settings.username.trim() : "My";

  const unlockedAchievements = createMemo(() => {
    const list = books();
    if (list.length === 0) return [];
    return achievements.filter((a) => a.check(list));
  });

  const unlockedIds = createMemo(
    () => new Set(unlockedAchievements().map((a) => a.id))
  );

  const groupedAchievements = createMemo(() => {
    const groups: Record<string, Achievement[]> = {};
    const mode = filterMode();
    const ids = unlockedIds();

    achievements.forEach((a) => {
      const isUnlocked = ids.has(a.id);
      if (mode === "unlocked" && !isUnlocked) return;
      if (mode === "locked" && isUnlocked) return;

      const cat = a.category;
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(a);
    });

    return groups;
  });

  const sortedCategories = createMemo(() => {
    const names = Object.keys(groupedAchievements());
    return names.sort((a, b) => {
      const indexA = CATEGORY_ORDER.indexOf(a);
      const indexB = CATEGORY_ORDER.indexOf(b);
      if (indexA !== -1 && indexB !== -1) return indexA - indexB;
      if (indexA !== -1) return -1;
      if (indexB !== -1) return 1;
      return a.localeCompare(b);
    });
  });

  return (
    <div class="flex flex-col gap-6">
      <div>
        <h1 class="font-headline text-3xl font-bold tracking-tight">
          {displayName() === "My" ? "My Achievements" : `${displayName()}'s Achievements`}
        </h1>
        <p class="text-muted-foreground text-sm">
          Track your personal reading milestones and accomplishments.
        </p>
      </div>

      {/* Progress & Filter Header */}
      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3 rounded-lg border shadow-sm">
        <p class="text-sm font-semibold text-primary">
          Unlocked {unlockedAchievements().length} of {achievements.length} achievements
        </p>

        <div class="flex items-center gap-1 bg-muted p-1 rounded-md">
          <Button
            type="button"
            variant={filterMode() === "all" ? "default" : "ghost"}
            size="sm"
            onClick={() => setFilterMode("all")}
            class="text-xs h-7 px-3"
          >
            All ({achievements.length})
          </Button>
          <Button
            type="button"
            variant={filterMode() === "unlocked" ? "default" : "ghost"}
            size="sm"
            onClick={() => setFilterMode("unlocked")}
            class="text-xs h-7 px-3"
          >
            Unlocked ({unlockedAchievements().length})
          </Button>
          <Button
            type="button"
            variant={filterMode() === "locked" ? "default" : "ghost"}
            size="sm"
            onClick={() => setFilterMode("locked")}
            class="text-xs h-7 px-3"
          >
            Locked ({achievements.length - unlockedAchievements().length})
          </Button>
        </div>
      </div>

      {/* Categories Accordion */}
      <Show
        when={sortedCategories().length > 0}
        fallback={
          <Card>
            <CardContent class="pt-6">
              <p class="text-center text-muted-foreground">
                No achievements match your current filter.
              </p>
            </CardContent>
          </Card>
        }
      >
        <Accordion multiple defaultValue={CATEGORY_ORDER} class="w-full space-y-3">
          <For each={sortedCategories()}>
            {(category) => {
              const catAchievements = () => groupedAchievements()[category] || [];
              const catUnlocked = () =>
                catAchievements().filter((a) => unlockedIds().has(a.id)).length;

              return (
                <AccordionItem
                  value={category}
                  class="border rounded-lg bg-card/60 px-4 transition-colors"
                >
                  <AccordionTrigger class="hover:no-underline">
                    <div class="flex items-center gap-2">
                      <span class="font-headline font-semibold text-base">{category}</span>
                      <span class="text-xs text-muted-foreground font-mono">
                        ({catUnlocked()}/{catAchievements().length})
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent class="pt-2 pb-4">
                    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      <For each={catAchievements()}>
                        {(achievement) => {
                          const isUnlocked = () => unlockedIds().has(achievement.id);
                          const Icon = achievement.icon;
                          return (
                            <div
                              class={cn(
                                "flex flex-col p-3 rounded-lg border transition-all duration-200",
                                isUnlocked()
                                  ? "bg-primary/5 border-primary/30 shadow-sm"
                                  : "bg-muted/10 border-border/50 opacity-60 grayscale hover:opacity-80"
                              )}
                            >
                              <div class="flex items-start gap-3">
                                <div
                                  class={cn(
                                    "p-2 rounded-md shrink-0",
                                    isUnlocked()
                                      ? "bg-primary text-primary-foreground shadow-sm"
                                      : "bg-muted text-muted-foreground"
                                  )}
                                >
                                  <Show when={isUnlocked()} fallback={<Lock class="h-5 w-5" />}>
                                    <Icon class="h-5 w-5" />
                                  </Show>
                                </div>
                                <div class="flex flex-col">
                                  <span class="font-semibold text-sm leading-tight text-foreground">
                                    {achievement.name}
                                  </span>
                                  <p class="text-xs text-muted-foreground mt-1">
                                    {achievement.description}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        }}
                      </For>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            }}
          </For>
        </Accordion>
      </Show>
    </div>
  );
}
