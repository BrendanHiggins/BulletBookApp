import { createSignal, createMemo, onMount, onCleanup, For, Show } from "solid-js";
import { useLocation } from "@solidjs/router";
import { books, saveBook, deleteBook } from "@/stores/books";
import { settings } from "@/stores/settings";
import { BookDetailModal } from "@/components/book-detail-modal";
import { Button } from "@/components/ui/button";
import { Input, Badge } from "@/components/ui/basic";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/overlays";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/basic";
import type { Book } from "@shared/types";
import {
  PlusCircle,
  Search,
  Star,
  StarHalf,
  ChevronDown,
  ChevronsUpDown,
  ChevronsDownUp,
  X,
  CheckCircle2,
  XCircle,
  ArrowUp,
  ArrowDown,
} from "lucide-solid";
import { cn } from "@/lib/utils";

const statusColors: Record<string, string> = {
  Finished: "bg-green-500/20 text-green-400 border-green-500/30",
  Reading: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  TBR: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  DNF: "bg-red-500/20 text-red-400 border-red-500/30",
};

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function getRatingColor(rating: number) {
  if (rating >= 5) return "text-yellow-200 fill-yellow-200";
  if (rating >= 4) return "text-amber-400 fill-amber-400";
  if (rating >= 3) return "text-orange-500 fill-orange-500";
  if (rating >= 2) return "text-red-500 fill-red-500";
  if (rating >= 1) return "text-red-700 fill-red-700";
  return "text-gray-600";
}

function getSpiceColor(rating: number) {
  if (rating >= 5) return "text-red-600 fill-red-600";
  if (rating >= 4) return "text-orange-600 fill-orange-600";
  if (rating >= 3) return "text-amber-500 fill-amber-500";
  if (rating >= 2) return "text-yellow-500 fill-yellow-500";
  if (rating >= 1) return "text-yellow-300 fill-yellow-300";
  return "text-gray-600";
}

function isEntryComplete(book: Book): boolean {
  if (book.status !== "Finished") return false;
  return (
    !!book.pages &&
    book.pages > 0 &&
    !!book.finishYear &&
    book.finishYear > 0 &&
    !!book.rating &&
    book.rating > 0 &&
    !!book.review &&
    book.review.trim() !== "" &&
    !!book.format
  );
}

type SortColumn = "title" | "author" | "rating" | "spiceRating" | "status" | "finishYear" | "pages";
type SortDirection = "asc" | "desc";

export default function LibraryPage() {
  const location = useLocation();

  let searchInputRef: HTMLInputElement | undefined;

  const [searchTerm, setSearchTerm] = createSignal("");
  const [selectedBook, setSelectedBook] = createSignal<Book | null>(null);
  const [isModalOpen, setIsModalOpen] = createSignal(false);
  const [sortCol, setSortCol] = createSignal<SortColumn>("finishYear");
  const [sortDir, setSortDir] = createSignal<SortDirection>("desc");
  const [expandedSeries, setExpandedSeries] = createSignal<string[]>([]);

  // Filters
  const [statusFilters, setStatusFilters] = createSignal<string[]>([]);
  const [genreFilters, setGenreFilters] = createSignal<string[]>([]);
  const [tagFilters, setTagFilters] = createSignal<string[]>([]);
  const [formatFilters, setFormatFilters] = createSignal<string[]>([]);
  const [yearFilters, setYearFilters] = createSignal<string[]>([]);
  const [ratingFilters, setRatingFilters] = createSignal<number[]>([]);
  const [spiceRatingFilters, setSpiceRatingFilters] = createSignal<number[]>([]);
  const [completenessFilter, setCompletenessFilter] = createSignal<string | null>(null);

  // Keyboard shortcut listener for focusing search or opening add
  onMount(() => {
    const handleFocusSearch = () => {
      searchInputRef?.focus();
    };
    const handleAddBook = () => {
      setSelectedBook(null);
      setIsModalOpen(true);
    };

    window.addEventListener("bulletbook:focus-search", handleFocusSearch);
    window.addEventListener("bulletbook:add-book", handleAddBook);

    if (location.search.includes("add=true")) {
      setSelectedBook(null);
      setIsModalOpen(true);
    }
    if (location.search.includes("search=true")) {
      setTimeout(() => searchInputRef?.focus(), 100);
    }

    onCleanup(() => {
      window.removeEventListener("bulletbook:focus-search", handleFocusSearch);
      window.removeEventListener("bulletbook:add-book", handleAddBook);
    });
  });

  // Extract all distinct series names
  const allSeriesTitles = createMemo(() => {
    const set = new Set<string>();
    for (const b of books()) {
      if (b.series) set.add(b.series);
    }
    return Array.from(set);
  });

  // Automatically expand newly discovered series
  let seenSeries = new Set<string>();
  createMemo(() => {
    const all = allSeriesTitles();
    const newItems = all.filter((s) => !seenSeries.has(s));
    if (newItems.length > 0) {
      newItems.forEach((s) => seenSeries.add(s));
      setExpandedSeries((prev) => Array.from(new Set([...prev, ...newItems])));
    }
  });

  const toggleAllSeries = () => {
    if (expandedSeries().length === allSeriesTitles().length) {
      setExpandedSeries([]);
    } else {
      setExpandedSeries(allSeriesTitles());
    }
  };

  const toggleSeries = (title: string) => {
    setExpandedSeries((prev) =>
      prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]
    );
  };

  // Distinct filter values
  const filterOptions = createMemo(() => {
    const genres = new Set<string>();
    const tags = new Set<string>();
    const formats = new Set<string>();
    const years = new Set<string>();

    for (const b of books()) {
      b.genre?.forEach((g) => genres.add(g));
      b.tags?.forEach((t) => tags.add(t));
      if (b.format) formats.add(b.format);
      if (b.finishYear && b.status === "Finished") years.add(String(b.finishYear));
    }

    const sortedYears = Array.from(years).sort((a, b) => Number(b) - Number(a));

    return {
      statuses: ["TBR", "Reading", "Finished", "DNF"],
      genres: Array.from(genres).sort(),
      tags: Array.from(tags).sort(),
      formats: Array.from(formats).sort(),
      years: [...sortedYears, "N/A"],
      ratings: [1, 2, 3, 4, 5],
      spiceRatings: [1, 2, 3, 4, 5],
      completeness: ["Complete", "Incomplete"],
    };
  });

  const toggleFilter = <T,>(setter: (fn: (prev: T[]) => T[]) => void, item: T) => {
    setter((prev) => (prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]));
  };

  const clearFilters = () => {
    setStatusFilters([]);
    setGenreFilters([]);
    setTagFilters([]);
    setFormatFilters([]);
    setYearFilters([]);
    setRatingFilters([]);
    setSpiceRatingFilters([]);
    setCompletenessFilter(null);
    setSearchTerm("");
  };

  const hasActiveFilters = createMemo(
    () =>
      statusFilters().length > 0 ||
      genreFilters().length > 0 ||
      tagFilters().length > 0 ||
      formatFilters().length > 0 ||
      yearFilters().length > 0 ||
      ratingFilters().length > 0 ||
      spiceRatingFilters().length > 0 ||
      completenessFilter() !== null ||
      searchTerm().trim().length > 0
  );

  const handleSort = (col: SortColumn) => {
    if (sortCol() === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir("desc");
    }
  };

  function sortRows(list: Book[]): Book[] {
    const col = sortCol();
    const dir = sortDir() === "asc" ? 1 : -1;

    return [...list].sort((a, b) => {
      let valA: any = a[col];
      let valB: any = b[col];

      if (col === "finishYear") {
        valA = a.finishYear ? a.finishYear * 100 + (a.finishMonth || 0) : -1;
        valB = b.finishYear ? b.finishYear * 100 + (b.finishMonth || 0) : -1;
      } else if (typeof valA === "string") {
        return valA.localeCompare(valB || "") * dir;
      }
      return ((valA ?? 0) - (valB ?? 0)) * dir;
    });
  }

  // Filter and process rows
  const processedRows = createMemo(() => {
    const term = searchTerm().toLowerCase().trim();
    const sf = statusFilters();
    const gf = genreFilters();
    const tf = tagFilters();
    const ff = formatFilters();
    const yf = yearFilters();
    const rf = ratingFilters();
    const spf = spiceRatingFilters();
    const cf = completenessFilter();

    const filtered = books().filter((b) => {
      if (term) {
        const match =
          b.title.toLowerCase().includes(term) ||
          b.author.toLowerCase().includes(term) ||
          b.series?.toLowerCase().includes(term) ||
          b.tags?.some((t) => t.toLowerCase().includes(term)) ||
          b.subGenres?.some((sg) => sg.toLowerCase().includes(term));
        if (!match) return false;
      }
      if (sf.length > 0 && !sf.includes(b.status)) return false;
      if (gf.length > 0 && !b.genre?.some((g) => gf.includes(g))) return false;
      if (tf.length > 0 && !b.tags?.some((t) => tf.includes(t))) return false;
      if (ff.length > 0 && (!b.format || !ff.includes(b.format))) return false;
      if (yf.length > 0) {
        const matchesYear = yf.some((y) => {
          if (y === "N/A") return b.status !== "Finished" || !b.finishYear;
          return b.status === "Finished" && String(b.finishYear) === y;
        });
        if (!matchesYear) return false;
      }
      if (rf.length > 0 && !rf.includes(Math.ceil(b.rating || 0))) return false;
      if (spf.length > 0 && !spf.includes(b.spiceRating || 0)) return false;
      if (cf) {
        if (b.status !== "Finished") return false;
        const comp = isEntryComplete(b);
        if (cf === "Complete" && !comp) return false;
        if (cf === "Incomplete" && comp) return false;
      }
      return true;
    });

    if (!settings.useSeriesHeaders) {
      return sortRows(filtered);
    }

    // Group by series
    const seriesMap: Record<string, Book[]> = {};
    const standalones: Book[] = [];

    for (const b of filtered) {
      if (b.series) {
        if (!seriesMap[b.series]) seriesMap[b.series] = [];
        seriesMap[b.series].push(b);
      } else {
        standalones.push(b);
      }
    }

    const seriesHeaders: Book[] = Object.values(seriesMap).map((series) => {
      series.sort((a, b) => (a.seriesOrder || 0) - (b.seriesOrder || 0));
      const finished = series.filter((b) => b.status === "Finished").length;
      const total = series.length;
      const rated = series.filter((b) => b.rating);
      const spiceRated = series.filter((b) => b.spiceRating);
      const pages = series.reduce((sum, b) => (b.status !== "TBR" ? sum + (b.pages || 0) : sum), 0);
      const avgRating =
        rated.length > 0 ? rated.reduce((sum, b) => sum + (b.rating || 0), 0) / rated.length : 0;
      const avgSpice =
        spiceRated.length > 0
          ? spiceRated.reduce((sum, b) => sum + (b.spiceRating || 0), 0) / spiceRated.length
          : 0;

      const latest = series
        .filter((b) => b.status === "Finished" && b.finishYear)
        .sort((a, b) => (b.finishYear! * 100 + (b.finishMonth || 0)) - (a.finishYear! * 100 + (a.finishMonth || 0)))[0];

      return {
        id: `series-${series[0].series}`,
        title: series[0].series!,
        author: series[0].author,
        isSeries: true,
        subRows: series,
        rating: avgRating,
        spiceRating: Math.ceil(avgSpice),
        status: `${finished}/${total} Finished`,
        genre: [],
        category: series[0].category,
        pages,
        finishYear: latest?.finishYear,
        finishMonth: latest?.finishMonth,
      };
    });

    return sortRows([...seriesHeaders, ...standalones]);
  });

  const getRowBorder = (item: Book) => {
    if (item.category === "Fiction") return "border-l-4 border-l-primary";
    if (item.category === "Non-Fiction") return "border-l-4 border-l-nonfiction";
    return "border-l-4 border-l-muted";
  };

  const getSubRowBorder = (subBook: Book) => {
    if (subBook.category === "Non-Fiction") return "border-l-4 border-l-nonfiction/60";
    return "border-l-4 border-l-primary/60";
  };

  const handleRowClick = (book: Book) => {
    if (book.isSeries) {
      toggleSeries(book.title);
    } else {
      setSelectedBook(book);
      setIsModalOpen(true);
    }
  };

  return (
    <div class="space-y-4">
      {/* Top Controls Toolbar */}
      <div class="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div class="flex-1 flex items-center gap-2 max-w-2xl lg:max-w-3xl">
          <div class="relative w-full">
            <Search class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              ref={searchInputRef}
              placeholder="Search..."
              value={searchTerm()}
              onInput={(e) => setSearchTerm(e.currentTarget.value)}
              class="pl-9 h-9 text-xs"
            />
          </div>
          <Show when={settings.useSeriesHeaders && allSeriesTitles().length > 0}>
            <Button
              variant="outline"
              size="sm"
              onClick={toggleAllSeries}
              class="shrink-0 h-9 text-xs gap-1"
              title="Expand or collapse all series"
            >
              <Show
                when={expandedSeries().length === allSeriesTitles().length}
                fallback={<><ChevronsUpDown class="h-3.5 w-3.5" /> Expand All</>}
              >
                <ChevronsDownUp class="h-3.5 w-3.5" /> Collapse All
              </Show>
            </Button>
          </Show>
        </div>

        <div class="flex items-center gap-2 flex-wrap">
          <Show when={hasActiveFilters()}>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              class="h-9 text-xs text-muted-foreground hover:text-foreground gap-1"
            >
              <X class="h-3.5 w-3.5" /> Clear Filters
            </Button>
          </Show>
          <Button
            size="sm"
            onClick={() => {
              setSelectedBook(null);
              setIsModalOpen(true);
            }}
            class="h-9 gap-1.5 text-xs font-semibold"
          >
            <PlusCircle class="h-4 w-4" /> Add Book
          </Button>
        </div>
      </div>

      {/* Filter Chips Bar */}
      <div class="flex flex-wrap gap-2 text-xs">
        {/* Status Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button variant="outline" size="sm" class="h-8 text-xs gap-1">
              Status <ChevronDown class="h-3 w-3 opacity-60" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent class="w-40">
            <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <For each={filterOptions().statuses}>
              {(st) => (
                <DropdownMenuCheckboxItem
                  checked={statusFilters().includes(st)}
                  onChange={() => toggleFilter(setStatusFilters, st)}
                >
                  {st}
                </DropdownMenuCheckboxItem>
              )}
            </For>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Rating Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button variant="outline" size="sm" class="h-8 text-xs gap-1">
              Rating <ChevronDown class="h-3 w-3 opacity-60" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent class="w-40">
            <DropdownMenuLabel>Filter by Rating</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <For each={filterOptions().ratings}>
              {(r) => (
                <DropdownMenuCheckboxItem
                  checked={ratingFilters().includes(r)}
                  onChange={() => toggleFilter(setRatingFilters, r)}
                >
                  {r} Star{r > 1 ? "s" : ""}
                </DropdownMenuCheckboxItem>
              )}
            </For>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Spice Filter (if enabled) */}
        <Show when={settings.showSpiceRating}>
          <DropdownMenu>
            <DropdownMenuTrigger>
              <Button variant="outline" size="sm" class="h-8 text-xs gap-1">
                Spice <ChevronDown class="h-3 w-3 opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent class="w-40">
              <DropdownMenuLabel>Filter by Spice</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <For each={filterOptions().spiceRatings}>
                {(sp) => (
                  <DropdownMenuCheckboxItem
                    checked={spiceRatingFilters().includes(sp)}
                    onChange={() => toggleFilter(setSpiceRatingFilters, sp)}
                  >
                    Level {sp}
                  </DropdownMenuCheckboxItem>
                )}
              </For>
            </DropdownMenuContent>
          </DropdownMenu>
        </Show>

        {/* Genre Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button variant="outline" size="sm" class="h-8 text-xs gap-1">
              Genre <ChevronDown class="h-3 w-3 opacity-60" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent class="w-48 max-h-64 overflow-y-auto">
            <DropdownMenuLabel>Filter by Genre</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <For each={filterOptions().genres}>
              {(g) => (
                <DropdownMenuCheckboxItem
                  checked={genreFilters().includes(g)}
                  onChange={() => toggleFilter(setGenreFilters, g)}
                >
                  {g}
                </DropdownMenuCheckboxItem>
              )}
            </For>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Tag Filter */}
        <Show when={filterOptions().tags.length > 0}>
          <DropdownMenu>
            <DropdownMenuTrigger>
              <Button variant="outline" size="sm" class="h-8 text-xs gap-1">
                Tags <ChevronDown class="h-3 w-3 opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent class="w-48 max-h-64 overflow-y-auto">
              <DropdownMenuLabel>Filter by Tag</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <For each={filterOptions().tags}>
                {(t) => (
                  <DropdownMenuCheckboxItem
                    checked={tagFilters().includes(t)}
                    onChange={() => toggleFilter(setTagFilters, t)}
                  >
                    {t}
                  </DropdownMenuCheckboxItem>
                )}
              </For>
            </DropdownMenuContent>
          </DropdownMenu>
        </Show>

        {/* Format Filter */}
        <Show when={settings.displayFormat}>
          <DropdownMenu>
            <DropdownMenuTrigger>
              <Button variant="outline" size="sm" class="h-8 text-xs gap-1">
                Format <ChevronDown class="h-3 w-3 opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent class="w-40">
              <DropdownMenuLabel>Filter by Format</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <For each={filterOptions().formats}>
                {(f) => (
                  <DropdownMenuCheckboxItem
                    checked={formatFilters().includes(f)}
                    onChange={() => toggleFilter(setFormatFilters, f)}
                  >
                    {f}
                  </DropdownMenuCheckboxItem>
                )}
              </For>
            </DropdownMenuContent>
          </DropdownMenu>
        </Show>

        {/* Year Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button variant="outline" size="sm" class="h-8 text-xs gap-1">
              Year <ChevronDown class="h-3 w-3 opacity-60" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent class="w-40 max-h-64 overflow-y-auto">
            <DropdownMenuLabel>Filter by Year Finished</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <For each={filterOptions().years}>
              {(y) => (
                <DropdownMenuCheckboxItem
                  checked={yearFilters().includes(y)}
                  onChange={() => toggleFilter(setYearFilters, y)}
                >
                  {y}
                </DropdownMenuCheckboxItem>
              )}
            </For>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Completeness Filter */}
        <Show when={settings.displayEntryCompleteness}>
          <DropdownMenu>
            <DropdownMenuTrigger>
              <Button variant="outline" size="sm" class="h-8 text-xs gap-1">
                Completeness <ChevronDown class="h-3 w-3 opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent class="w-40">
              <DropdownMenuLabel>Entry Completeness</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <For each={filterOptions().completeness}>
                {(c) => (
                  <DropdownMenuCheckboxItem
                    checked={completenessFilter() === c}
                    onChange={() => setCompletenessFilter((cur) => (cur === c ? null : c))}
                  >
                    {c}
                  </DropdownMenuCheckboxItem>
                )}
              </For>
            </DropdownMenuContent>
          </DropdownMenu>
        </Show>
      </div>

      {/* Main Table */}
      <div class="rounded-md border bg-card/60 backdrop-blur-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              {/* Title */}
              <TableHead
                onClick={() => handleSort("title")}
                class="cursor-pointer select-none font-semibold text-foreground"
              >
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5">
                    Title
                    <Show when={sortCol() === "title"}>
                      <Show when={sortDir() === "asc"} fallback={<ArrowDown class="h-3.5 w-3.5" />}>
                        <ArrowUp class="h-3.5 w-3.5" />
                      </Show>
                    </Show>
                  </div>
                  <div class="hidden sm:flex items-center gap-2 text-xs font-normal text-muted-foreground mr-1" title="Edge highlight indicates book category">
                    <span class="inline-flex items-center gap-1">
                      <span class="h-2 w-2 rounded-full bg-primary inline-block" />
                      <span class="text-[11px]">Fiction</span>
                    </span>
                    <span class="inline-flex items-center gap-1">
                      <span class="h-2 w-2 rounded-full bg-nonfiction inline-block" />
                      <span class="text-[11px]">Non-Fiction</span>
                    </span>
                  </div>
                </div>
              </TableHead>

              {/* Author */}
              <TableHead
                onClick={() => handleSort("author")}
                class="cursor-pointer select-none font-semibold text-foreground"
              >
                <div class="flex items-center gap-1.5">
                  Author
                  <Show when={sortCol() === "author"}>
                    <Show when={sortDir() === "asc"} fallback={<ArrowDown class="h-3.5 w-3.5" />}>
                      <ArrowUp class="h-3.5 w-3.5" />
                    </Show>
                  </Show>
                </div>
              </TableHead>

              {/* Rating */}
              <TableHead
                onClick={() => handleSort("rating")}
                class="cursor-pointer select-none font-semibold text-foreground"
              >
                <div class="flex items-center gap-1.5">
                  Rating
                  <Show when={sortCol() === "rating"}>
                    <Show when={sortDir() === "asc"} fallback={<ArrowDown class="h-3.5 w-3.5" />}>
                      <ArrowUp class="h-3.5 w-3.5" />
                    </Show>
                  </Show>
                </div>
              </TableHead>

              {/* Spice */}
              <Show when={settings.showSpiceRating}>
                <TableHead
                  onClick={() => handleSort("spiceRating")}
                  class="cursor-pointer select-none font-semibold text-foreground"
                >
                  <div class="flex items-center gap-1.5">
                    Spice
                    <Show when={sortCol() === "spiceRating"}>
                      <Show when={sortDir() === "asc"} fallback={<ArrowDown class="h-3.5 w-3.5" />}>
                        <ArrowUp class="h-3.5 w-3.5" />
                      </Show>
                    </Show>
                  </div>
                </TableHead>
              </Show>

              {/* Status */}
              <TableHead
                onClick={() => handleSort("status")}
                class="cursor-pointer select-none font-semibold text-foreground"
              >
                <div class="flex items-center gap-1.5">
                  Status
                  <Show when={sortCol() === "status"}>
                    <Show when={sortDir() === "asc"} fallback={<ArrowDown class="h-3.5 w-3.5" />}>
                      <ArrowUp class="h-3.5 w-3.5" />
                    </Show>
                  </Show>
                </div>
              </TableHead>

              {/* Genres */}
              <TableHead class="font-semibold text-foreground">Genres</TableHead>

              {/* Tags */}
              <TableHead class="font-semibold text-foreground">Tags</TableHead>

              {/* Romance Tropes */}
              <Show when={settings.showRomanceTropes}>
                <TableHead class="font-semibold text-foreground">Tropes</TableHead>
              </Show>

              {/* Pages */}
              <Show when={settings.displayPages}>
                <TableHead
                  onClick={() => handleSort("pages")}
                  class="cursor-pointer select-none font-semibold text-foreground text-right"
                >
                  <div class="flex items-center justify-end gap-1.5">
                    Pages
                    <Show when={sortCol() === "pages"}>
                      <Show when={sortDir() === "asc"} fallback={<ArrowDown class="h-3.5 w-3.5" />}>
                        <ArrowUp class="h-3.5 w-3.5" />
                      </Show>
                    </Show>
                  </div>
                </TableHead>
              </Show>

              {/* Format */}
              <Show when={settings.displayFormat}>
                <TableHead class="font-semibold text-foreground">Format</TableHead>
              </Show>

              {/* Finished */}
              <TableHead
                onClick={() => handleSort("finishYear")}
                class="cursor-pointer select-none font-semibold text-foreground"
              >
                <div class="flex items-center gap-1.5">
                  Finished
                  <Show when={sortCol() === "finishYear"}>
                    <Show when={sortDir() === "asc"} fallback={<ArrowDown class="h-3.5 w-3.5" />}>
                      <ArrowUp class="h-3.5 w-3.5" />
                    </Show>
                  </Show>
                </div>
              </TableHead>

              {/* Completeness */}
              <Show when={settings.displayEntryCompleteness}>
                <TableHead class="w-10 text-center" title="Entry Completeness">
                  ★
                </TableHead>
              </Show>
            </TableRow>
          </TableHeader>

          <TableBody>
            <Show
              when={processedRows().length > 0}
              fallback={
                <TableRow>
                  <TableCell colSpan={12} class="h-32 text-center text-muted-foreground">
                    No books match your current filters or search query.
                  </TableCell>
                </TableRow>
              }
            >
              <For each={processedRows()}>
                {(row) => {
                  const isExpanded = () =>
                    row.isSeries ? expandedSeries().includes(row.title) : false;
                  return (
                    <>
                      {/* Main / Series Row */}
                      <TableRow
                        onClick={() => handleRowClick(row)}
                        class={cn(
                          "cursor-pointer hover:bg-muted/60 transition-colors",
                          getRowBorder(row),
                          row.isSeries && "bg-muted/40 font-semibold"
                        )}
                      >
                        {/* Title Cell */}
                        <TableCell class="font-medium">
                          <Show
                            when={row.isSeries}
                            fallback={
                              <span>
                                {row.series && settings.useSeriesHeaders
                                  ? `#${row.seriesOrder}: ${row.title}`
                                  : row.title}
                              </span>
                            }
                          >
                            <div class="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleSeries(row.title);
                                }}
                                class="p-1 hover:bg-accent rounded transition-colors"
                              >
                                <ChevronDown
                                  class={cn(
                                    "w-4 h-4 transition-transform duration-200",
                                    isExpanded() && "rotate-180"
                                  )}
                                />
                              </button>
                              <span class="font-bold text-accent">{row.title}</span>
                              <Show when={(row.subRows?.length || 0) > 1}>
                                <span class="text-xs font-normal text-muted-foreground">
                                  ({row.subRows?.length})
                                </span>
                              </Show>
                            </div>
                          </Show>
                        </TableCell>

                        {/* Author */}
                        <TableCell class="text-muted-foreground">{row.author}</TableCell>

                        {/* Rating */}
                        <TableCell>
                          <Show when={row.rating && row.rating > 0} fallback={<span class="text-xs text-muted-foreground">Unrated</span>}>
                            <div class="flex items-center">
                              <For each={[1, 2, 3, 4, 5]}>
                                {(star) => {
                                  const isFull = (row.rating || 0) >= star;
                                  const isHalf =
                                    settings.allowHalfStars &&
                                    (row.rating || 0) >= star - 0.5 &&
                                    (row.rating || 0) < star;
                                  return (
                                    <Show
                                      when={isHalf}
                                      fallback={
                                        <Star
                                          class={cn(
                                            "w-3.5 h-3.5",
                                            isFull ? getRatingColor(row.rating || 0) : "text-gray-600"
                                          )}
                                        />
                                      }
                                    >
                                      <StarHalf
                                        class={cn("w-3.5 h-3.5", getRatingColor(row.rating || 0))}
                                      />
                                    </Show>
                                  );
                                }}
                              </For>
                            </div>
                          </Show>
                        </TableCell>

                        {/* Spice */}
                        <Show when={settings.showSpiceRating}>
                          <TableCell>
                            <Show when={row.spiceRating && row.spiceRating > 0} fallback={<span class="text-xs text-muted-foreground">None</span>}>
                              <div class="flex items-center">
                                <For each={[1, 2, 3, 4, 5]}>
                                  {(sp) => (
                                    <svg
                                      xmlns="http://www.w3.org/2000/svg"
                                      fill="currentColor"
                                      viewBox="0 0 24 24"
                                      class={cn(
                                        "w-3.5 h-3.5",
                                        sp <= (row.spiceRating || 0)
                                          ? getSpiceColor(row.spiceRating || 0)
                                          : "text-gray-600"
                                      )}
                                    >
                                      <path d="M15.362 5.214A8.252 8.252 0 0 1 12 21 8.25 8.25 0 0 1 6.038 7.047 8.287 8.287 0 0 0 9 9.601a8.983 8.983 0 0 1 3.361-6.867 8.21 8.21 0 0 0 3 2.48Z" />
                                      <path d="M12 18a3.75 3.75 0 0 0 .495-7.468 5.99 5.99 0 0 0-1.925 3.547 5.975 5.975 0 0 1-2.133-1.001A3.75 3.75 0 0 0 12 18Z" />
                                    </svg>
                                  )}
                                </For>
                              </div>
                            </Show>
                          </TableCell>
                        </Show>

                        {/* Status */}
                        <TableCell>
                          <Badge
                            variant="outline"
                            class={cn(
                              statusColors[row.status] || "bg-secondary text-secondary-foreground",
                              "text-xs"
                            )}
                          >
                            {row.status}
                          </Badge>
                        </TableCell>

                        {/* Genres */}
                        <TableCell>
                          <div class="flex flex-wrap gap-1 max-w-[200px]">
                            <For each={row.genre || []}>
                              {(g) => (
                                <Badge variant="secondary" class="text-xs px-1.5 py-0">
                                  {g}
                                </Badge>
                              )}
                            </For>
                          </div>
                        </TableCell>

                        {/* Tags */}
                        <TableCell>
                          <div class="flex flex-wrap gap-1 max-w-[150px]">
                            <For each={row.tags || []}>
                              {(t) => (
                                <Badge variant="outline" class="text-xs px-1.5 py-0">
                                  {t}
                                </Badge>
                              )}
                            </For>
                          </div>
                        </TableCell>

                        {/* Romance Tropes */}
                        <Show when={settings.showRomanceTropes}>
                          <TableCell>
                            <div class="flex flex-wrap gap-1 max-w-[150px]">
                              <For each={row.romanceTropes || []}>
                                {(rt) => (
                                  <Badge
                                    variant="outline"
                                    class="text-xs px-1.5 py-0 bg-pink-500/10 text-pink-300 border-pink-500/30"
                                  >
                                    {rt}
                                  </Badge>
                                )}
                              </For>
                            </div>
                          </TableCell>
                        </Show>

                        {/* Pages */}
                        <Show when={settings.displayPages}>
                          <TableCell class="text-right font-mono text-xs">
                            {row.pages ? row.pages.toLocaleString() : "—"}
                          </TableCell>
                        </Show>

                        {/* Format */}
                        <Show when={settings.displayFormat}>
                          <TableCell class="text-xs text-muted-foreground">
                            {row.format || "—"}
                          </TableCell>
                        </Show>

                        {/* Finished Year */}
                        <TableCell class="text-xs font-mono">
                          <Show
                            when={row.finishYear}
                            fallback={<span class="text-muted-foreground">—</span>}
                          >
                            {row.finishMonth && settings.trackFinishedMonth
                              ? `${months[row.finishMonth - 1]} `
                              : ""}
                            {row.finishYear}
                          </Show>
                        </TableCell>

                        {/* Completeness */}
                        <Show when={settings.displayEntryCompleteness}>
                          <TableCell class="text-center">
                            <Show when={row.status === "Finished"}>
                              <Show
                                when={isEntryComplete(row)}
                                fallback={<XCircle class="h-4 w-4 text-amber-500/80 mx-auto" />}
                              >
                                <CheckCircle2 class="h-4 w-4 text-emerald-500 mx-auto" />
                              </Show>
                            </Show>
                          </TableCell>
                        </Show>
                      </TableRow>

                      {/* Sub-Rows (for expanded series) */}
                      <Show when={row.isSeries && isExpanded()}>
                        <For each={row.subRows || []}>
                          {(subBook) => (
                            <TableRow
                              onClick={() => handleRowClick(subBook)}
                              class={cn(
                                "cursor-pointer bg-card/30 hover:bg-muted/40 transition-colors pl-6 text-xs",
                                getSubRowBorder(subBook)
                              )}
                            >
                              {/* Sub Title */}
                              <TableCell class="pl-8">
                                <span class="text-muted-foreground font-mono mr-1">
                                  #{subBook.seriesOrder}:
                                </span>{" "}
                                {subBook.title}
                              </TableCell>

                              {/* Author */}
                              <TableCell class="text-muted-foreground">{subBook.author}</TableCell>

                              {/* Rating */}
                              <TableCell>
                                <Show when={subBook.rating && subBook.rating > 0} fallback={<span class="text-muted-foreground">Unrated</span>}>
                                  <div class="flex items-center">
                                    <For each={[1, 2, 3, 4, 5]}>
                                      {(star) => {
                                        const isFull = (subBook.rating || 0) >= star;
                                        return (
                                          <Star
                                            class={cn(
                                              "w-3 h-3",
                                              isFull ? getRatingColor(subBook.rating || 0) : "text-gray-600"
                                            )}
                                          />
                                        );
                                      }}
                                    </For>
                                  </div>
                                </Show>
                              </TableCell>

                              {/* Spice */}
                              <Show when={settings.showSpiceRating}>
                                <TableCell>
                                  <Show when={subBook.spiceRating && subBook.spiceRating > 0} fallback={<span class="text-muted-foreground">None</span>}>
                                    <div class="flex items-center">
                                      <For each={[1, 2, 3, 4, 5]}>
                                        {(sp) => (
                                          <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            fill="currentColor"
                                            viewBox="0 0 24 24"
                                            class={cn(
                                              "w-3 h-3",
                                              sp <= (subBook.spiceRating || 0)
                                                ? getSpiceColor(subBook.spiceRating || 0)
                                                : "text-gray-600"
                                            )}
                                          >
                                            <path d="M15.362 5.214A8.252 8.252 0 0 1 12 21 8.25 8.25 0 0 1 6.038 7.047 8.287 8.287 0 0 0 9 9.601a8.983 8.983 0 0 1 3.361-6.867 8.21 8.21 0 0 0 3 2.48Z" />
                                            <path d="M12 18a3.75 3.75 0 0 0 .495-7.468 5.99 5.99 0 0 0-1.925 3.547 5.975 5.975 0 0 1-2.133-1.001A3.75 3.75 0 0 0 12 18Z" />
                                          </svg>
                                        )}
                                      </For>
                                    </div>
                                  </Show>
                                </TableCell>
                              </Show>

                              {/* Status */}
                              <TableCell>
                                <Badge
                                  variant="outline"
                                  class={cn(
                                    statusColors[subBook.status] || "bg-secondary",
                                    "text-xs px-1.5 py-0"
                                  )}
                                >
                                  {subBook.status}
                                </Badge>
                              </TableCell>

                              {/* Genres */}
                              <TableCell>
                                <div class="flex flex-wrap gap-1 max-w-[180px]">
                                  <For each={subBook.genre || []}>
                                    {(g) => (
                                      <Badge variant="secondary" class="text-xs px-1 py-0">
                                        {g}
                                      </Badge>
                                    )}
                                  </For>
                                </div>
                              </TableCell>

                              {/* Tags */}
                              <TableCell>
                                <div class="flex flex-wrap gap-1 max-w-[140px]">
                                  <For each={subBook.tags || []}>
                                    {(t) => (
                                      <Badge variant="outline" class="text-xs px-1 py-0">
                                        {t}
                                      </Badge>
                                    )}
                                  </For>
                                </div>
                              </TableCell>

                              {/* Tropes */}
                              <Show when={settings.showRomanceTropes}>
                                <TableCell>
                                  <div class="flex flex-wrap gap-1 max-w-[140px]">
                                    <For each={subBook.romanceTropes || []}>
                                      {(rt) => (
                                        <Badge
                                          variant="outline"
                                          class="text-xs px-1 py-0 bg-pink-500/10 text-pink-300 border-pink-500/30"
                                        >
                                          {rt}
                                        </Badge>
                                      )}
                                    </For>
                                  </div>
                                </TableCell>
                              </Show>

                              {/* Pages */}
                              <Show when={settings.displayPages}>
                                <TableCell class="text-right font-mono text-xs">
                                  {subBook.pages ? subBook.pages.toLocaleString() : "—"}
                                </TableCell>
                              </Show>

                              {/* Format */}
                              <Show when={settings.displayFormat}>
                                <TableCell class="text-xs text-muted-foreground">
                                  {subBook.format || "—"}
                                </TableCell>
                              </Show>

                              {/* Finished Year */}
                              <TableCell class="text-xs font-mono">
                                <Show
                                  when={subBook.finishYear}
                                  fallback={<span class="text-muted-foreground">—</span>}
                                >
                                  {subBook.finishMonth && settings.trackFinishedMonth
                                    ? `${months[subBook.finishMonth - 1]} `
                                    : ""}
                                  {subBook.finishYear}
                                </Show>
                              </TableCell>

                              {/* Completeness */}
                              <Show when={settings.displayEntryCompleteness}>
                                <TableCell class="text-center">
                                  <Show when={subBook.status === "Finished"}>
                                    <Show
                                      when={isEntryComplete(subBook)}
                                      fallback={<XCircle class="h-3.5 w-3.5 text-amber-500/80 mx-auto" />}
                                    >
                                      <CheckCircle2 class="h-3.5 w-3.5 text-emerald-500 mx-auto" />
                                    </Show>
                                  </Show>
                                </TableCell>
                              </Show>
                            </TableRow>
                          )}
                        </For>
                      </Show>
                    </>
                  );
                }}
              </For>
            </Show>
          </TableBody>
        </Table>
      </div>

      {/* Book Detail Modal */}
      <BookDetailModal
        isOpen={isModalOpen()}
        setIsOpen={setIsModalOpen}
        book={selectedBook()}
        onSave={(b) => {
          saveBook(b);
          setSelectedBook(null);
        }}
        onDelete={(id) => {
          deleteBook(id);
          setSelectedBook(null);
        }}
      />
    </div>
  );
}
