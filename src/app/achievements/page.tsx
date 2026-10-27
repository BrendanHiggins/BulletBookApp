"use client";

import { useMemo, useState } from "react";
import type { Book } from "@/types";
import { achievements } from "@/lib/achievements";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Lock, Library, LayoutDashboard, Trophy } from "lucide-react";
import { AuthenticatedLayout } from "@/components/layout/authenticated-layout";
import { useBooks } from "@/hooks/use-books";
import { useSettings } from "@/context/settings-provider";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

interface AchievementsDisplayProps {
  books: Book[];
  loading: boolean;
}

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

function AchievementsDisplay({ books = [], loading }: AchievementsDisplayProps) {
  const { username } = useSettings();
  const displayName = username && username.trim() ? username.trim() : "My";
  const [filterMode, setFilterMode] = useState<"all" | "unlocked" | "locked">("all");

  const unlockedAchievements = useMemo(() => {
    if (loading || !books || books.length === 0) return [];
    return achievements.filter(achievement => achievement.check(books));
  }, [books, loading]);

  const unlockedIds = useMemo(() => new Set(unlockedAchievements.map(a => a.id)), [unlockedAchievements]);

  const groupedAchievements = useMemo(() => {
    const groups: { [key: string]: typeof achievements } = {};
    achievements.forEach(achievement => {
      const isUnlocked = unlockedIds.has(achievement.id);
      if (filterMode === "unlocked" && !isUnlocked) return;
      if (filterMode === "locked" && isUnlocked) return;

      const category = achievement.category;
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(achievement);
    });
    return groups;
  }, [filterMode, unlockedIds]);

  const sortedCategories = useMemo(() => {
    const categoryNames = Object.keys(groupedAchievements);
    return categoryNames.sort((a, b) => {
      const indexA = CATEGORY_ORDER.indexOf(a);
      const indexB = CATEGORY_ORDER.indexOf(b);
      if (indexA !== -1 && indexB !== -1) return indexA - indexB;
      if (indexA !== -1) return -1;
      if (indexB !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [groupedAchievements]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-primary"></div>
      </div>
    );
  }

  const lockedCount = achievements.length - unlockedAchievements.length;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          {displayName === "My" ? "My Achievements" : `${displayName}'s Achievements`}
        </h1>
        <p className="text-muted-foreground">
          Track your personal reading milestones and accomplishments.
        </p>
      </div>
      
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3 rounded-lg border shadow-sm">
        <p className="text-sm font-semibold text-primary">
          Unlocked {unlockedAchievements.length} of {achievements.length} achievements
        </p>

        <div className="flex items-center gap-1 bg-muted p-1 rounded-md">
          <Button
            type="button"
            variant={filterMode === "all" ? "default" : "ghost"}
            size="sm"
            onClick={() => setFilterMode("all")}
            className="text-xs h-7 px-3 cursor-pointer"
          >
            Show All
          </Button>
          <Button
            type="button"
            variant={filterMode === "unlocked" ? "default" : "ghost"}
            size="sm"
            onClick={() => setFilterMode("unlocked")}
            className="text-xs h-7 px-3 cursor-pointer"
          >
            Show Unlocked ({unlockedAchievements.length})
          </Button>
          <Button
            type="button"
            variant={filterMode === "locked" ? "default" : "ghost"}
            size="sm"
            onClick={() => setFilterMode("locked")}
            className="text-xs h-7 px-3 cursor-pointer"
          >
            Show Locked ({lockedCount})
          </Button>
        </div>
      </div>

      {sortedCategories.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">
          {filterMode === "unlocked" ? "No unlocked achievements yet. Keep reading!" : "No locked achievements remaining! You've unlocked everything!"}
        </Card>
      ) : (
        <Accordion type="multiple" defaultValue={sortedCategories} className="w-full space-y-4">
          {sortedCategories.map((category) => {
            const categoryItems = groupedAchievements[category];
            // Total in original category for numerator/denominator
            const allCatItems = achievements.filter(a => a.category === category);
            const catUnlockedCount = allCatItems.filter(a => unlockedIds.has(a.id)).length;

            return (
              <AccordionItem 
                key={category} 
                value={category}
                className="border rounded-lg bg-card px-4 overflow-hidden"
              >
                <AccordionTrigger className="py-4 hover:no-underline font-semibold text-base">
                  <div className="flex items-center gap-2">
                    <span>{category}</span>
                    <span className="text-sm font-normal text-muted-foreground">
                      ({catUnlockedCount}/{allCatItems.length})
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pt-2 pb-4">
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {categoryItems.map((achievement) => {
                      const isUnlocked = unlockedIds.has(achievement.id);
                      const Icon = achievement.icon;

                      return (
                        <Card 
                          key={achievement.id}
                          className={cn(
                            "flex flex-col items-center justify-start text-center p-4 transition-all duration-300 h-full",
                            isUnlocked ? "bg-card border-accent shadow-accent/20 shadow-lg" : "bg-muted/50 border-dashed"
                          )}
                        >
                          <div className={cn(
                              "flex items-center justify-center w-16 h-16 rounded-full mb-3 shrink-0",
                              isUnlocked ? "bg-accent/20 text-accent" : "bg-muted text-muted-foreground"
                          )}>
                            {isUnlocked ? <Icon className="w-8 h-8" /> : <Lock className="w-8 h-8" />}
                          </div>
                          <p className={cn(
                              "font-semibold text-sm",
                              isUnlocked ? "text-foreground" : "text-muted-foreground"
                          )}>
                            {achievement.name}
                          </p>
                          <p className={cn(
                              "text-xs mt-1",
                              isUnlocked ? "text-muted-foreground" : "text-muted-foreground/70"
                          )}>
                            {achievement.description}
                          </p>
                        </Card>
                      );
                    })}
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      )}
    </div>
  );
}


export default function AchievementsPage() {
    const { books, loading } = useBooks();

    return (
        <AuthenticatedLayout>
            <AchievementsDisplay books={books} loading={loading} />
        </AuthenticatedLayout>
    );
}
