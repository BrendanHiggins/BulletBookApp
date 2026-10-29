import { createMemo, Show } from "solid-js";
import { books } from "@/stores/books";
import { settings } from "@/stores/settings";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/basic";
import { Charts, type ChartData } from "@/components/charts";
import type { Book } from "@shared/types";
import { Book as BookIcon, BookCopy, BookUp, FileText } from "lucide-solid";

function processChartData(
  list: Book[],
  key: keyof Book,
  filterFn: (b: Book) => boolean
): ChartData[] {
  const counts: Record<string, number> = {};

  list.filter(filterFn).forEach((b) => {
    const val = b[key];
    if (Array.isArray(val)) {
      val.forEach((item) => {
        if (typeof item === "string") {
          counts[item] = (counts[item] || 0) + 1;
        }
      });
    } else if (typeof val === "string") {
      counts[val] = (counts[val] || 0) + 1;
    }
  });

  return Object.entries(counts)
    .sort(([, a], [, b]) => b - a)
    .map(([name, count]) => ({ name, count }));
}

function processCombinedYearlyData(list: Book[]): ChartData[] {
  const yearlyData: Record<string, { pages: number; count: number }> = {};
  list
    .filter((b) => b.status === "Finished" && b.finishYear)
    .forEach((b) => {
      const year = String(b.finishYear);
      if (!yearlyData[year]) yearlyData[year] = { pages: 0, count: 0 };
      yearlyData[year].pages += b.pages || 0;
      yearlyData[year].count += 1;
    });

  return Object.entries(yearlyData)
    .map(([year, d]) => ({ name: year, pages: d.pages, count: d.count }))
    .sort((a, b) => Number(a.name) - Number(b.name));
}

function processAvgRatingByGenre(list: Book[]): ChartData[] {
  const finished = list.filter((b) => b.status === "Finished");
  const genreCounts: Record<string, number> = {};
  finished.forEach((b) => {
    b.genre?.forEach((g) => {
      genreCounts[g] = (genreCounts[g] || 0) + 1;
    });
  });

  const top5Genres = Object.entries(genreCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([name]) => name);

  const genreRatings: Record<string, { totalRating: number; count: number }> = {};
  finished.forEach((b) => {
    if (b.rating && b.rating > 0) {
      b.genre?.forEach((g) => {
        if (top5Genres.includes(g)) {
          if (!genreRatings[g]) genreRatings[g] = { totalRating: 0, count: 0 };
          genreRatings[g].totalRating += b.rating!;
          genreRatings[g].count += 1;
        }
      });
    }
  });

  return Object.entries(genreRatings)
    .map(([name, { totalRating, count }]) => ({
      name,
      avgRating: parseFloat((totalRating / count).toFixed(2)),
    }))
    .sort((a, b) => (b.avgRating || 0) - (a.avgRating || 0));
}

function processBooksByAuthor(list: Book[]): ChartData[] {
  const authorCounts: Record<string, number> = {};
  list
    .filter((b) => b.status === "Finished")
    .forEach((b) => {
      if (b.author) authorCounts[b.author] = (authorCounts[b.author] || 0) + 1;
    });

  return Object.entries(authorCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([name, count]) => ({ name, count }));
}

export default function DashboardPage() {
  const displayName = () =>
    settings.username && settings.username.trim() ? settings.username.trim() : "My";

  const stats = createMemo(() => {
    const list = books();
    const finished = list.filter((b) => b.status === "Finished");
    const totalFinished = finished.length;
    const totalFiction = finished.filter((b) => b.category === "Fiction").length;
    const totalNonFiction = finished.filter((b) => b.category === "Non-Fiction").length;
    const totalPages = finished.reduce((sum, b) => sum + (b.pages || 0), 0);

    const genreData = processChartData(list, "genre", (b) => b.status === "Finished").slice(0, 5);
    const formatData = processChartData(list, "format", (b) => b.status === "Finished");
    const statusData = processChartData(list, "status", () => true);
    const combinedYearlyData = processCombinedYearlyData(list);
    const avgRatingByGenreData = processAvgRatingByGenre(list);
    const booksByAuthorData = processBooksByAuthor(list);

    return {
      metrics: { totalFinished, totalFiction, totalNonFiction, totalPages },
      genreData,
      formatData,
      statusData,
      combinedYearlyData,
      avgRatingByGenreData,
      booksByAuthorData,
    };
  });

  return (
    <div class="flex flex-col gap-6">
      <div>
        <h1 class="font-headline text-3xl font-bold tracking-tight">
          {displayName() === "My" ? "My Reading Dashboard" : `${displayName()}'s Reading Dashboard`}
        </h1>
        <p class="text-muted-foreground text-sm">
          Visualize your reading habits and library statistics.
        </p>
      </div>

      <Show
        when={books().length > 0}
        fallback={
          <Card>
            <CardContent class="pt-6">
              <p class="text-center text-muted-foreground">
                No book data available. Add books to your library to see your metrics.
              </p>
            </CardContent>
          </Card>
        }
      >
        {/* Metric Cards Row */}
        <Card>
          <CardHeader>
            <CardTitle class="font-headline text-accent text-lg">Overall Finished Metrics</CardTitle>
          </CardHeader>
          <CardContent class="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <div class="flex flex-col items-center justify-center p-4 text-center rounded-lg border bg-card/40">
              <BookIcon class="h-6 w-6 text-muted-foreground mb-1" />
              <span class="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Finished Books
              </span>
              <div class="text-3xl font-bold text-primary mt-1">
                {stats().metrics.totalFinished}
              </div>
            </div>

            <div class="flex flex-col items-center justify-center p-4 text-center rounded-lg border bg-card/40">
              <BookCopy class="h-6 w-6 text-muted-foreground mb-1" />
              <span class="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Fiction Read
              </span>
              <div class="text-3xl font-bold text-primary mt-1">
                {stats().metrics.totalFiction}
              </div>
            </div>

            <div class="flex flex-col items-center justify-center p-4 text-center rounded-lg border bg-card/40">
              <BookUp class="h-6 w-6 text-muted-foreground mb-1" />
              <span class="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Non-Fiction Read
              </span>
              <div class="text-3xl font-bold text-nonfiction mt-1">
                {stats().metrics.totalNonFiction}
              </div>
            </div>

            <div class="flex flex-col items-center justify-center p-4 text-center rounded-lg border bg-card/40">
              <FileText class="h-6 w-6 text-muted-foreground mb-1" />
              <span class="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Pages Read
              </span>
              <div class="text-3xl font-bold text-primary mt-1">
                {stats().metrics.totalPages.toLocaleString()}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Charts Grid */}
        <div class="grid gap-6 md:grid-cols-2">
          {/* Top Genres */}
          <Card class="flex flex-col">
            <CardHeader>
              <CardTitle class="font-headline text-base">Top 5 Genres (Finished)</CardTitle>
              <CardDescription class="text-xs">Most read genres in your finished list</CardDescription>
            </CardHeader>
            <CardContent class="h-80">
              <Show
                when={stats().genreData.length > 0}
                fallback={<div class="flex h-full items-center justify-center text-xs text-muted-foreground">No genre data</div>}
              >
                <Charts chartType="genres" data={stats().genreData} />
              </Show>
            </CardContent>
          </Card>

          {/* Format Breakdown */}
          <Card class="flex flex-col">
            <CardHeader>
              <CardTitle class="font-headline text-base">Format Breakdown (Finished)</CardTitle>
              <CardDescription class="text-xs">Physical, E-book, or Audiobook distribution</CardDescription>
            </CardHeader>
            <CardContent class="h-80">
              <Show
                when={stats().formatData.length > 0}
                fallback={<div class="flex h-full items-center justify-center text-xs text-muted-foreground">No format data</div>}
              >
                <Charts chartType="formats" data={stats().formatData} />
              </Show>
            </CardContent>
          </Card>

          {/* Library Status Breakdown */}
          <Card class="flex flex-col">
            <CardHeader>
              <CardTitle class="font-headline text-base">Status Breakdown (All Books)</CardTitle>
              <CardDescription class="text-xs">Finished, Reading, TBR, and DNF counts</CardDescription>
            </CardHeader>
            <CardContent class="h-80">
              <Show
                when={stats().statusData.length > 0}
                fallback={<div class="flex h-full items-center justify-center text-xs text-muted-foreground">No status data</div>}
              >
                <Charts chartType="statuses" data={stats().statusData} />
              </Show>
            </CardContent>
          </Card>

          {/* Yearly Reading History */}
          <Card class="flex flex-col">
            <CardHeader>
              <CardTitle class="font-headline text-base">Pages &amp; Books Read Per Year</CardTitle>
              <CardDescription class="text-xs">Track volume over calendar years</CardDescription>
            </CardHeader>
            <CardContent class="h-80">
              <Show
                when={stats().combinedYearlyData.length > 0}
                fallback={<div class="flex h-full items-center justify-center text-xs text-muted-foreground">No finished books with finish year</div>}
              >
                <Charts chartType="pagesAndBooksPerYear" data={stats().combinedYearlyData} />
              </Show>
            </CardContent>
          </Card>

          {/* Average Rating by Genre */}
          <Card class="flex flex-col">
            <CardHeader>
              <CardTitle class="font-headline text-base">Average Rating by Top Genres</CardTitle>
              <CardDescription class="text-xs">How you rate your most-read genres</CardDescription>
            </CardHeader>
            <CardContent class="h-80">
              <Show
                when={stats().avgRatingByGenreData.length > 0}
                fallback={<div class="flex h-full items-center justify-center text-xs text-muted-foreground">No rated books in top genres</div>}
              >
                <Charts chartType="avgRatingByGenre" data={stats().avgRatingByGenreData} />
              </Show>
            </CardContent>
          </Card>

          {/* Top Authors */}
          <Card class="flex flex-col">
            <CardHeader>
              <CardTitle class="font-headline text-base">Top Authors (Finished)</CardTitle>
              <CardDescription class="text-xs">Authors with the most finished books</CardDescription>
            </CardHeader>
            <CardContent class="h-80">
              <Show
                when={stats().booksByAuthorData.length > 0}
                fallback={<div class="flex h-full items-center justify-center text-xs text-muted-foreground">No author data</div>}
              >
                <Charts chartType="booksByAuthor" data={stats().booksByAuthorData} />
              </Show>
            </CardContent>
          </Card>
        </div>
      </Show>
    </div>
  );
}
