import { createSignal, createEffect, createMemo, Show, For } from "solid-js";
import { createStore } from "solid-js/store";
import type { Book, BookStatus, BookFormat } from "@shared/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/overlays";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label, Badge } from "@/components/ui/basic";
import { Select, Checkbox } from "@/components/ui/controls";
import { Star, StarHalf, Edit, Trash2, Copy } from "lucide-solid";
import { toast } from "@/stores/toast";
import { fictionGenres, nonFictionGenres, romanceTropes, subGenreMapping } from "@/lib/data";
import { settings } from "@/stores/settings";
import { cn } from "@/lib/utils";
import { getStatusBadgeStyle, isValidHex } from "@/lib/color";

interface BookDetailModalProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  book: Book | null;
  onSave?: (book: Book) => void;
  onDelete?: (bookId: string) => void;
}

const getModalStatusStyle = (status: string) => {
  return getStatusBadgeStyle(status, {
    finished: settings.statusFinishedColor,
    reading: settings.statusReadingColor,
    tbr: settings.statusTbrColor,
    dnf: settings.statusDnfColor,
  });
};

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function getRatingColorStyle(rating: number, isFilled: boolean): { color: string; fill: string } {
  if (!isFilled) {
    return { color: "rgba(148, 163, 184, 0.3)", fill: "transparent" };
  }
  if (settings.starColor && isValidHex(settings.starColor)) {
    return { color: settings.starColor, fill: settings.starColor };
  }
  const defaultColor =
    rating >= 5 ? "#fef08a" : rating >= 4 ? "#fbbf24" : rating >= 3 ? "#f97316" : rating >= 2 ? "#ef4444" : "#b91c1c";
  return { color: defaultColor, fill: defaultColor };
}

function getSpiceColor(rating: number) {
  if (rating >= 5) return "text-red-600 fill-red-600";
  if (rating >= 4) return "text-orange-600 fill-orange-600";
  if (rating >= 3) return "text-amber-500 fill-amber-500";
  if (rating >= 2) return "text-yellow-500 fill-yellow-500";
  if (rating >= 1) return "text-yellow-300 fill-yellow-300";
  return "text-gray-600";
}

interface FormState {
  title: string;
  author: string;
  series: string;
  seriesOrder: number;
  category: "Fiction" | "Non-Fiction";
  genre: string[];
  subGenres: string[];
  tags: string;
  romanceTropes: string[];
  status: BookStatus;
  format: BookFormat | "";
  pages: number;
  finishYear: number;
  finishMonth: number;
  rating: number;
  spiceRating: number;
  review: string;
}

const defaultForm = (): FormState => ({
  title: "",
  author: "",
  series: "",
  seriesOrder: 0,
  category: "Fiction",
  genre: [],
  subGenres: [],
  tags: "",
  romanceTropes: [],
  status: "TBR",
  format: "",
  pages: 0,
  finishYear: new Date().getFullYear(),
  finishMonth: new Date().getMonth() + 1,
  rating: 0,
  spiceRating: 0,
  review: "",
});

export function BookDetailModal(props: BookDetailModalProps) {
  const [isEditMode, setIsEditMode] = createSignal(false);
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [form, setForm] = createStore<FormState>(defaultForm());

  createEffect(() => {
    if (props.isOpen) {
      setErrors({});
      if (props.book) {
        setForm({
          title: props.book.title?.trim() || "",
          author: props.book.author?.trim() || "",
          series: props.book.series?.trim() || "",
          seriesOrder: props.book.seriesOrder || 0,
          category: props.book.category || "Fiction",
          genre: [...(props.book.genre || [])],
          subGenres: [...(props.book.subGenres || [])],
          tags: props.book.tags?.join(", ") || "",
          romanceTropes: [...(props.book.romanceTropes || [])],
          status: (["TBR", "Reading", "Finished", "DNF"].includes(props.book.status as any)
            ? props.book.status
            : "TBR") as BookStatus,
          format: props.book.format || "",
          pages: props.book.pages || 0,
          finishYear: props.book.finishYear || new Date().getFullYear(),
          finishMonth: props.book.finishMonth || new Date().getMonth() + 1,
          rating: props.book.rating || 0,
          spiceRating: props.book.spiceRating || 0,
          review: props.book.review || "",
        });
        setIsEditMode(false);
      } else {
        setForm(defaultForm());
        setIsEditMode(true);
      }
    }
  });

  const availableSubGenres = createMemo(() => {
    return [...new Set(form.genre.flatMap((g) => subGenreMapping[g] || []))];
  });

  const availableGenres = createMemo(() => {
    return form.category === "Fiction" ? fictionGenres : nonFictionGenres;
  });

  const toggleGenre = (g: string) => {
    if (form.genre.includes(g)) {
      setForm("genre", (prev) => prev.filter((item) => item !== g));
    } else {
      setForm("genre", (prev) => [...prev, g]);
    }
  };

  const toggleSubGenre = (sg: string) => {
    if (form.subGenres.includes(sg)) {
      setForm("subGenres", (prev) => prev.filter((item) => item !== sg));
    } else {
      setForm("subGenres", (prev) => [...prev, sg]);
    }
  };

  const toggleTrope = (t: string) => {
    if (form.romanceTropes.includes(t)) {
      setForm("romanceTropes", (prev) => prev.filter((item) => item !== t));
    } else {
      setForm("romanceTropes", (prev) => [...prev, t]);
    }
  };

  const handleRatingClick = (starValue: number) => {
    const cur = form.rating;
    const allowHalf = settings.allowHalfStars;
    let next = starValue;
    if (allowHalf) {
      if (cur === starValue) next = starValue - 0.5;
      else if (cur === starValue - 0.5) next = starValue - 1;
    } else {
      if (cur === starValue) next = starValue - 1;
    }
    setForm("rating", Math.max(0, next));
  };

  const handleSpiceClick = (value: number) => {
    setForm("spiceRating", form.spiceRating === value ? value - 1 : value);
  };

  const handleCloneBook = () => {
    if (!props.book || !props.onSave) return;
    const cloned: Book = {
      ...props.book,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      title: `${props.book.title} (Copy)`,
      status: "TBR",
      finishYear: undefined,
      finishMonth: undefined,
      rating: 0,
      spiceRating: 0,
      review: "",
    };
    props.onSave(cloned);
    toast({
      title: "Book Cloned",
      description: `Created a copy of "${props.book.title}" in your TBR list.`,
    });
    props.setIsOpen(false);
  };

  const validate = (): boolean => {
    const newErr: Record<string, string> = {};
    if (!form.title.trim()) newErr.title = "Title is required";
    if (!form.author.trim()) newErr.author = "Author is required";
    if (form.genre.length === 0) newErr.genre = "At least one genre is required";
    if (form.status !== "TBR") {
      if (!form.pages || form.pages <= 0) newErr.pages = "Pages must be greater than 0";
      if (!form.format) newErr.format = "Format is required";
    }
    if (form.status === "Finished") {
      const curYear = new Date().getFullYear();
      if (!form.finishYear || form.finishYear < 1900 || form.finishYear > curYear) {
        newErr.finishYear = `Please enter a valid finish year (1900 - ${curYear})`;
      }
    }
    setErrors(newErr);
    return Object.keys(newErr).length === 0;
  };

  const handleSubmit = (e: Event) => {
    e.preventDefault();
    if (!validate() || !props.onSave) return;
    const tagsArray = form.tags
      ? form.tags
          .split(",")
          .map((t) => t.trim())
          .filter((t) => t)
      : [];

    const bookToSave: Book = {
      id: props.book?.id || `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      title: form.title.trim(),
      author: form.author.trim(),
      series: form.series.trim() || undefined,
      seriesOrder: form.series ? Number(form.seriesOrder) || undefined : undefined,
      category: form.category,
      genre: [...form.genre],
      subGenres: form.subGenres.length > 0 ? [...form.subGenres] : undefined,
      tags: tagsArray.length > 0 ? tagsArray : undefined,
      romanceTropes: form.romanceTropes.length > 0 ? [...form.romanceTropes] : undefined,
      status: form.status,
      format: (form.format as BookFormat) || undefined,
      pages: Number(form.pages) || undefined,
      finishYear: form.status === "Finished" ? Number(form.finishYear) || undefined : undefined,
      finishMonth:
        form.status === "Finished" && settings.trackFinishedMonth
          ? Number(form.finishMonth) || undefined
          : undefined,
      rating: Number(form.rating) || 0,
      spiceRating: Number(form.spiceRating) || 0,
      review: form.review.trim() || undefined,
    };

    props.onSave(bookToSave);
    props.setIsOpen(false);
  };

  const handleDelete = () => {
    if (props.book?.id && props.onDelete) {
      props.onDelete(props.book.id);
      props.setIsOpen(false);
    }
  };

  return (
    <Dialog open={props.isOpen} onOpenChange={props.setIsOpen}>
      <DialogContent class="max-w-2xl max-h-[90vh] overflow-y-auto">
        <Show
          when={isEditMode() || !props.book}
          fallback={
            // VIEW MODE
            <>
              <DialogHeader>
                <DialogTitle class="font-headline text-2xl">{props.book!.title}</DialogTitle>
                <Show when={props.book!.series}>
                  <DialogDescription>
                    {props.book!.series} #{props.book!.seriesOrder}
                  </DialogDescription>
                </Show>
                <DialogDescription>{props.book!.author}</DialogDescription>
                <div class="flex justify-center items-center flex-wrap gap-2 pt-2">
                  <Badge variant="outline" class="w-fit text-xs px-2.5 py-0.5 font-medium border transition-colors" style={getModalStatusStyle(props.book!.status)}>
                    {props.book!.status}
                  </Badge>
                  <For each={props.book!.genre}>
                    {(g) => <Badge variant="secondary">{g}</Badge>}
                  </For>
                  <For each={props.book!.subGenres || []}>
                    {(sg) => (
                      <Badge variant="outline" class="bg-primary/10 text-primary border-primary/20">
                        {sg}
                      </Badge>
                    )}
                  </For>
                  <For each={props.book!.tags || []}>
                    {(t) => <Badge variant="outline">{t}</Badge>}
                  </For>
                  <Show when={settings.showRomanceTropes}>
                    <For each={props.book!.romanceTropes || []}>
                      {(t) => (
                        <Badge variant="outline" class="bg-pink-500/20 text-pink-300 border-pink-500/30">
                          {t}
                        </Badge>
                      )}
                    </For>
                  </Show>
                </div>
              </DialogHeader>

              <div class="space-y-4 py-2">
                <div class="flex justify-around text-center py-2 border-y">
                  <Show when={(props.book!.status === "Finished" || props.book!.status === "DNF") && props.book!.rating}>
                    <div>
                      <div class="flex items-center justify-center">
                        <For each={[1, 2, 3, 4, 5]}>
                          {(i) => {
                            const r = props.book!.rating || 0;
                            const isHalf = settings.allowHalfStars && r === i - 0.5;
                            const isFull = r >= i;
                            return (
                              <Show when={isHalf} fallback={<Star class="w-5 h-5" style={getRatingColorStyle(r, isFull)} />}>
  <StarHalf class="w-5 h-5" style={getRatingColorStyle(r, true)} />
</Show>
                            );
                          }}
                        </For>
                      </div>
                      <p class="text-xs text-muted-foreground mt-1">Rating</p>
                    </div>
                  </Show>

                  <Show when={settings.showSpiceRating && props.book!.spiceRating && props.book!.spiceRating > 0}>
                    <div>
                      <div class="flex items-center justify-center">
                        <For each={[1, 2, 3, 4, 5]}>
                          {(i) => (
                            <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" class={cn("w-5 h-5", i <= (props.book!.spiceRating || 0) ? getSpiceColor(props.book!.spiceRating || 0) : "text-gray-600")}>
                              <path d="M15.362 5.214A8.252 8.252 0 0 1 12 21 8.25 8.25 0 0 1 6.038 7.047 8.287 8.287 0 0 0 9 9.601a8.983 8.983 0 0 1 3.361-6.867 8.21 8.21 0 0 0 3 2.48Z" />
                              <path d="M12 18a3.75 3.75 0 0 0 .495-7.468 5.99 5.99 0 0 0-1.925 3.547 5.975 5.975 0 0 1-2.133-1.001A3.75 3.75 0 0 0 12 18Z" />
                            </svg>
                          )}
                        </For>
                      </div>
                      <p class="text-xs text-muted-foreground mt-1">Spice</p>
                    </div>
                  </Show>

                  <Show when={props.book!.pages && props.book!.status !== "TBR"}>
                    <div>
                      <p class="font-bold">{props.book!.pages}</p>
                      <p class="text-xs text-muted-foreground">Pages</p>
                    </div>
                  </Show>

                  <Show when={props.book!.format && props.book!.status !== "TBR"}>
                    <div>
                      <p class="font-bold">{props.book!.format}</p>
                      <p class="text-xs text-muted-foreground">Format</p>
                    </div>
                  </Show>
                </div>

                <Show when={props.book!.review}>
                  <div>
                    <h4 class="font-semibold text-sm mb-1">Review</h4>
                    <p class="text-sm text-muted-foreground bg-secondary/50 p-3 rounded-md whitespace-pre-wrap">
                      {props.book!.review}
                    </p>
                  </div>
                </Show>

                <Show when={props.book!.finishYear && props.book!.status === "Finished"}>
                  <div class="text-xs text-muted-foreground">
                    <span class="font-semibold text-foreground">Finished: </span>
                    {props.book!.finishMonth && settings.trackFinishedMonth
                      ? `${months[props.book!.finishMonth - 1]} `
                      : ""}
                    {props.book!.finishYear}
                  </div>
                </Show>
              </div>

              <DialogFooter class="sm:justify-between flex-wrap gap-2 pt-2 border-t">
                <Button type="button" variant="outline" size="sm" onClick={handleCloneBook} class="gap-1.5 text-xs">
                  <Copy class="h-3.5 w-3.5 text-muted-foreground" /> Clone as New Entry
                </Button>
                <div class="flex gap-2">
                  <Button type="button" onClick={() => setIsEditMode(true)} class="gap-1.5">
                    <Edit class="h-4 w-4" /> Edit
                  </Button>
                </div>
              </DialogFooter>
            </>
          }
        >
          {/* EDIT/ADD MODE */}
          <form onSubmit={handleSubmit} class="space-y-4">
            <DialogHeader>
              <DialogTitle class="font-headline">
                {props.book ? "Edit Book" : "Add New Book"}
              </DialogTitle>
              <DialogDescription>
                {props.book ? "Update the details of your book." : "Add a new book to your library."}
              </DialogDescription>
            </DialogHeader>

            <div class="space-y-3 py-1">
              {/* Title & Author */}
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div class="space-y-1">
                  <Label>Title *</Label>
                  <Input
                    value={form.title}
                    onInput={(e) => setForm("title", e.currentTarget.value)}
                    placeholder="Book title"
                  />
                  <Show when={errors().title}>
                    <p class="text-xs text-destructive">{errors().title}</p>
                  </Show>
                </div>
                <div class="space-y-1">
                  <Label>Author *</Label>
                  <Input
                    value={form.author}
                    onInput={(e) => setForm("author", e.currentTarget.value)}
                    placeholder="Author name"
                  />
                  <Show when={errors().author}>
                    <p class="text-xs text-destructive">{errors().author}</p>
                  </Show>
                </div>
              </div>

              {/* Series & Series Order */}
              <div class="grid grid-cols-3 gap-3">
                <div class="col-span-2 space-y-1">
                  <Label>Series (Optional)</Label>
                  <Input
                    value={form.series}
                    onInput={(e) => setForm("series", e.currentTarget.value)}
                    placeholder="e.g. Dungeon Crawler Carl"
                  />
                </div>
                <div class="space-y-1">
                  <Label>Order #</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.5"
                    value={form.seriesOrder || ""}
                    onInput={(e) => setForm("seriesOrder", Number(e.currentTarget.value) || 0)}
                    placeholder="1"
                    disabled={!form.series.trim()}
                  />
                </div>
              </div>

              {/* Status & Category */}
              <div class="grid grid-cols-2 gap-3">
                <div class="space-y-1">
                  <Label>Status</Label>
                  <Select
                    options={["TBR", "Reading", "Finished", "DNF"]}
                    value={form.status}
                    onChange={(v) => setForm("status", v as BookStatus)}
                  />
                </div>
                <div class="space-y-1">
                  <Label>Category</Label>
                  <Select
                    options={["Fiction", "Non-Fiction"]}
                    value={form.category}
                    onChange={(v) => {
                      setForm("category", v as "Fiction" | "Non-Fiction");
                      setForm("genre", []);
                      setForm("subGenres", []);
                    }}
                  />
                </div>
              </div>

              {/* Format & Pages (if not TBR) */}
              <Show when={form.status !== "TBR"}>
                <div class="grid grid-cols-2 gap-3">
                  <div class="space-y-1">
                    <Label>Format *</Label>
                    <Select
                      options={["Physical", "E-book", "Audiobook"]}
                      value={form.format}
                      onChange={(v) => setForm("format", v as BookFormat)}
                      placeholder="Select format"
                    />
                    <Show when={errors().format}>
                      <p class="text-xs text-destructive">{errors().format}</p>
                    </Show>
                  </div>
                  <div class="space-y-1">
                    <Label>Pages *</Label>
                    <Input
                      type="number"
                      min="1"
                      value={form.pages || ""}
                      onInput={(e) => setForm("pages", Number(e.currentTarget.value) || 0)}
                      placeholder="350"
                    />
                    <Show when={errors().pages}>
                      <p class="text-xs text-destructive">{errors().pages}</p>
                    </Show>
                  </div>
                </div>
              </Show>

              {/* Finish Date (if Finished) */}
              <Show when={form.status === "Finished"}>
                <div class="grid grid-cols-2 gap-3">
                  <div class="space-y-1">
                    <Label>Finish Year *</Label>
                    <Input
                      type="number"
                      min="1900"
                      max={new Date().getFullYear()}
                      value={form.finishYear || ""}
                      onInput={(e) => setForm("finishYear", Number(e.currentTarget.value) || 0)}
                    />
                    <Show when={errors().finishYear}>
                      <p class="text-xs text-destructive">{errors().finishYear}</p>
                    </Show>
                  </div>
                  <Show when={settings.trackFinishedMonth}>
                    <div class="space-y-1">
                      <Label>Finish Month</Label>
                      <Select
                        options={months.map((m, idx) => ({ value: String(idx + 1), label: m }))}
                        value={String(form.finishMonth || 1)}
                        onChange={(v) => setForm("finishMonth", Number(v))}
                      />
                    </div>
                  </Show>
                </div>
              </Show>

              {/* Rating & Spice Rating (if Finished or DNF) */}
              <Show when={form.status === "Finished" || form.status === "DNF"}>
                <div class="grid grid-cols-2 gap-3 p-3 rounded-lg border bg-secondary/20">
                  <div class="space-y-1">
                    <Label class="text-xs">Rating ({form.rating} ★)</Label>
                    <div class="flex gap-1 pt-1">
                      <For each={[1, 2, 3, 4, 5]}>
                        {(star) => {
                          const isFull = () => form.rating >= star;
                          const isHalf = () => settings.allowHalfStars && form.rating === star - 0.5;
                          return (
                            <button
                              type="button"
                              onClick={() => handleRatingClick(star)}
                              class="p-1 hover:scale-110 transition-transform cursor-pointer"
                            >
                              <Show when={isHalf()} fallback={<Star class="h-5 w-5" style={getRatingColorStyle(form.rating, isFull())} />}>
  <StarHalf class="h-5 w-5" style={getRatingColorStyle(form.rating, true)} />
</Show>
                            </button>
                          );
                        }}
                      </For>
                    </div>
                  </div>

                  <Show when={settings.showSpiceRating}>
                    <div class="space-y-1">
                      <Label class="text-xs">Spice Rating ({form.spiceRating} 🌶)</Label>
                      <div class="flex gap-1 pt-1">
                        <For each={[1, 2, 3, 4, 5]}>
                          {(spice) => (
                            <button
                              type="button"
                              onClick={() => handleSpiceClick(spice)}
                              class="p-1 hover:scale-110 transition-transform cursor-pointer"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" class={cn("h-5 w-5", spice <= form.spiceRating ? getSpiceColor(form.spiceRating) : "text-muted-foreground")}>
                                <path d="M15.362 5.214A8.252 8.252 0 0 1 12 21 8.25 8.25 0 0 1 6.038 7.047 8.287 8.287 0 0 0 9 9.601a8.983 8.983 0 0 1 3.361-6.867 8.21 8.21 0 0 0 3 2.48Z" />
                                <path d="M12 18a3.75 3.75 0 0 0 .495-7.468 5.99 5.99 0 0 0-1.925 3.547 5.975 5.975 0 0 1-2.133-1.001A3.75 3.75 0 0 0 12 18Z" />
                              </svg>
                            </button>
                          )}
                        </For>
                      </div>
                    </div>
                  </Show>
                </div>
              </Show>

              {/* Genres Selection */}
              <div class="space-y-1.5">
                <Label>Genres *</Label>
                <div class="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 border rounded-md bg-background">
                  <For each={availableGenres()}>
                    {(g) => {
                      const isSel = () => form.genre.includes(g);
                      return (
                        <button
                          type="button"
                          onClick={() => toggleGenre(g)}
                          class={cn(
                            "px-2 py-0.5 rounded-full text-xs font-medium border transition-colors cursor-pointer",
                            isSel()
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-secondary/40 text-muted-foreground hover:bg-secondary border-transparent"
                          )}
                        >
                          {g}
                        </button>
                      );
                    }}
                  </For>
                </div>
                <Show when={errors().genre}>
                  <p class="text-xs text-destructive">{errors().genre}</p>
                </Show>
              </div>

              {/* Sub-genres (if available) */}
              <Show when={availableSubGenres().length > 0}>
                <div class="space-y-1.5">
                  <Label>Sub-genres (Optional)</Label>
                  <div class="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 border rounded-md bg-background">
                    <For each={availableSubGenres()}>
                      {(sg) => {
                        const isSel = () => form.subGenres.includes(sg);
                        return (
                          <button
                            type="button"
                            onClick={() => toggleSubGenre(sg)}
                            class={cn(
                              "px-2 py-0.5 rounded-full text-xs font-medium border transition-colors cursor-pointer",
                              isSel()
                                ? "bg-primary/20 text-primary border-primary/40"
                                : "bg-secondary/40 text-muted-foreground hover:bg-secondary border-transparent"
                            )}
                          >
                            {sg}
                          </button>
                        );
                      }}
                    </For>
                  </div>
                </div>
              </Show>

              {/* Romance Tropes (if enabled) */}
              <Show when={settings.showRomanceTropes}>
                <div class="space-y-1.5">
                  <Label>Romance Tropes (Optional)</Label>
                  <div class="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 border rounded-md bg-background">
                    <For each={romanceTropes}>
                      {(t) => {
                        const isSel = () => form.romanceTropes.includes(t);
                        return (
                          <button
                            type="button"
                            onClick={() => toggleTrope(t)}
                            class={cn(
                              "px-2 py-0.5 rounded-full text-xs font-medium border transition-colors cursor-pointer",
                              isSel()
                                ? "bg-pink-500/20 text-pink-300 border-pink-500/50"
                                : "bg-secondary/40 text-muted-foreground hover:bg-secondary border-transparent"
                            )}
                          >
                            {t}
                          </button>
                        );
                      }}
                    </For>
                  </div>
                </div>
              </Show>

              {/* Tags */}
              <div class="space-y-1">
                <Label>Tags (comma-separated)</Label>
                <Input
                  value={form.tags}
                  onInput={(e) => setForm("tags", e.currentTarget.value)}
                  placeholder="e.g. sci-fi, favorite, recommended"
                />
              </div>

              {/* Review */}
              <div class="space-y-1">
                <Label>Personal Review / Notes (Optional)</Label>
                <Textarea
                  value={form.review}
                  onInput={(e) => setForm("review", e.currentTarget.value)}
                  placeholder="Write your thoughts..."
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter class="sm:justify-between flex-wrap gap-2 pt-2 border-t">
              <Show when={props.book}>
                <AlertDialog>
                  <AlertDialogTrigger>
                    <Button type="button" variant="destructive" size="sm" class="gap-1.5">
                      <Trash2 class="h-4 w-4" /> Delete Book
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently remove "{props.book?.title}" from your library file.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDelete} destructive>
                        Delete Book
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </Show>

              <div class="flex gap-2 ml-auto">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (props.book) setIsEditMode(false);
                    else props.setIsOpen(false);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">Save Book</Button>
              </div>
            </DialogFooter>
          </form>
        </Show>
      </DialogContent>
    </Dialog>
  );
}
