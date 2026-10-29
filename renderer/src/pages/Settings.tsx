import { createSignal, createMemo, For, Show } from "solid-js";
import { A } from "@solidjs/router";
import {
  settings,
  updateSetting,
  ALL_THEMES,
  openDatabaseFolder,
  switchDatabaseFile,
  appDatabasePath,
} from "@/stores/settings";
import {
  books,
  saveBooksBatch,
  deleteBooksBatch,
  dataPath,
  openDataFolder,
  switchLibraryFile,
  fileName,
} from "@/stores/books";
import { activeProfile } from "@/stores/profiles";
import { toast } from "@/stores/toast";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/basic";
import { Input, Label, Badge } from "@/components/ui/basic";
import { Switch, Slider, Select, Avatar } from "@/components/ui/controls";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/overlays";
import { HERO_PATTERNS } from "@/lib/hero-patterns";
import { isValidHex, DEFAULT_STATUS_COLORS, DEFAULT_STAR_COLOR, DEFAULT_NONFICTION_COLOR, getStatusBadgeStyle } from "@/lib/color";
import { fictionGenres, nonFictionGenres, romanceTropes, subGenreMapping } from "@/lib/data";
import type { Book, BookStatus, BookFormat } from "@shared/types";
import {
  Check,
  Download,
  Upload,
  FolderOpen,
  FolderSync,
  Camera,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Database,
  Users,
  Keyboard,
  Loader2,
  Star,
} from "lucide-solid";
import { cn } from "@/lib/utils";

const BASE_THEMES_LIST = [
  { id: "navy", name: "Midnight Navy (Default)", color: "#070a13", dotBorder: "#3b82f6" },
  { id: "obsidian", name: "Obsidian (True Black)", color: "#000000", dotBorder: "#71717a" },
  { id: "slate", name: "Slate Charcoal", color: "#0f172a", dotBorder: "#64748b" },
  { id: "zinc", name: "Carbon Zinc", color: "#09090b", dotBorder: "#52525b" },
  { id: "espresso", name: "Warm Espresso", color: "#140e0c", dotBorder: "#a8715a" },
  { id: "forest", name: "Forest Night", color: "#07110c", dotBorder: "#22c55e" },
  { id: "plum", name: "Royal Plum", color: "#0f0a17", dotBorder: "#a855f7" },
  { id: "sepia", name: "Sepia Book (Reader)", color: "#f7f2e7", dotBorder: "#b45309" },
  { id: "light", name: "Clean Light", color: "#f8fafc", dotBorder: "#94a3b8" },
] as const;

const THEMES_LIST = [
  { id: "red", name: "Red", color: "hsl(355, 85%, 55%)" },
  { id: "pink", name: "Pink", color: "hsl(330, 80%, 60%)" },
  { id: "fuchsia", name: "Fuchsia", color: "hsl(290, 75%, 55%)" },
  { id: "purple", name: "Purple", color: "hsl(270, 70%, 60%)" },
  { id: "violet", name: "Violet", color: "hsl(255, 65%, 62%)" },
  { id: "indigo", name: "Indigo (Default)", color: "hsl(235, 70%, 60%)" },
  { id: "blue", name: "Blue", color: "hsl(210, 80%, 55%)" },
  { id: "azure", name: "Azure", color: "hsl(195, 85%, 50%)" },
  { id: "cyan", name: "Cyan", color: "hsl(185, 85%, 45%)" },
  { id: "jade", name: "Jade", color: "hsl(165, 75%, 40%)" },
  { id: "green", name: "Green", color: "hsl(140, 65%, 45%)" },
  { id: "lime", name: "Lime", color: "hsl(90, 75%, 45%)" },
  { id: "yellow", name: "Yellow", color: "hsl(45, 90%, 50%)" },
  { id: "amber", name: "Amber", color: "hsl(35, 90%, 50%)" },
  { id: "pumpkin", name: "Pumpkin", color: "hsl(25, 90%, 50%)" },
  { id: "orange", name: "Orange", color: "hsl(15, 90%, 55%)" },
  { id: "sand", name: "Sand", color: "hsl(35, 25%, 55%)" },
  { id: "grey", name: "Grey", color: "hsl(210, 10%, 55%)" },
  { id: "zinc", name: "Zinc", color: "hsl(240, 5%, 55%)" },
  { id: "slate", name: "Slate", color: "hsl(215, 20%, 55%)" },
];

const TEXT_SIZES = [
  { id: "small", label: "Small", description: "Compact (previous scale)" },
  { id: "default", label: "Default", description: "Comfortable (larger scale)" },
  { id: "large", label: "Large", description: "Spacious & high legibility" },
  { id: "xl", label: "Extra Large", description: "Maximum accessibility" },
] as const;

export default function SettingsPage() {
  let photoInputRef: HTMLInputElement | undefined;
  let fileInputRef: HTMLInputElement | undefined;

  const [duplicatesToDelete, setDuplicatesToDelete] = createSignal<Book[]>([]);
  const [duplicateDialogOpen, setDuplicateDialogOpen] = createSignal(false);
  const [isSwitchingDb, setIsSwitchingDb] = createSignal(false);

  // Photo upload and canvas resize
  const handlePhotoUpload = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid File",
        description: "Please select an image file (.png, .jpg, .webp).",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (!result) return;

      const img = new Image();
      img.onload = () => {
        const maxDim = 512;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL("image/jpeg", 0.9);
            updateSetting("profilePhoto", compressed);
            toast({
              title: "Profile Photo Saved",
              description: "Photo encoded and saved to your application database.",
            });
            return;
          }
        }
        updateSetting("profilePhoto", result);
        toast({
          title: "Profile Photo Saved",
          description: "Photo encoded and saved to your application database.",
        });
      };
      img.onerror = () => {
        updateSetting("profilePhoto", result);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    input.value = "";
  };

  const handleRemovePhoto = () => {
    updateSetting("profilePhoto", null);
    toast({
      title: "Profile Photo Removed",
      description: "Reverted to the default icon in your application database.",
    });
  };

  // Pattern navigation
  const handlePrevPattern = () => {
    const cur = settings.pattern;
    const idx = HERO_PATTERNS.findIndex((p) => p.id === cur);
    const prev = (idx - 1 + HERO_PATTERNS.length) % HERO_PATTERNS.length;
    updateSetting("pattern", HERO_PATTERNS[prev].id);
  };

  const handleNextPattern = () => {
    const cur = settings.pattern;
    const idx = HERO_PATTERNS.findIndex((p) => p.id === cur);
    const next = (idx + 1) % HERO_PATTERNS.length;
    updateSetting("pattern", HERO_PATTERNS[next].id);
  };

  // Half-star toggle: auto-round down if turning off
  const handleHalfStarToggle = async (allow: boolean) => {
    updateSetting("allowHalfStars", allow);
    if (!allow) {
      const list = books();
      const needsUpdate = list.filter((b) => b.rating && b.rating % 1 !== 0);
      if (needsUpdate.length > 0) {
        toast({
          title: "Updating ratings...",
          description: `Converting ratings for ${needsUpdate.length} books to whole numbers.`,
        });
        const updated = needsUpdate.map((b) => {
          let r = Math.floor(b.rating || 0);
          if (b.rating === 0.5) r = 1;
          return { ...b, rating: r };
        });
        await saveBooksBatch(updated);
        toast({
          title: "Ratings Updated",
          description: "All half-star ratings have been rounded down.",
        });
      }
    }
  };

  // Export
  const handleSwitchDatabase = async () => {
    setIsSwitchingDb(true);
    try {
      await switchDatabaseFile();
    } finally {
      setIsSwitchingDb(false);
    }
  };

  const handleExport = async () => {
    const list = books();
    if (list.length === 0) {
      toast({
        title: "No Data",
        description: "There are no books in your library to export.",
        variant: "destructive",
      });
      return;
    }
    const res = await window.electronAPI.exportBooks(list);
    if (res.success && res.filePath) {
      toast({
        title: "Export Successful",
        description: `Saved to ${res.filePath}`,
      });
    }
  };

  // Import
  const normalizeStatus = (status: any): BookStatus => {
    const s = String(status).toLowerCase();
    if (s === "read") return "Finished";
    if (s === "reading") return "Reading";
    if (s === "tbr" || s === "to-read") return "TBR";
    if (s === "dnf" || s === "did not finish") return "DNF";
    const valid: BookStatus[] = ["TBR", "Reading", "Finished", "DNF"];
    return valid.includes(status) ? status : "TBR";
  };

  const normalizeFormat = (format: any): BookFormat | undefined => {
    const valid: BookFormat[] = ["Physical", "E-book", "Audiobook"];
    return valid.includes(format) ? format : undefined;
  };

  const processImportData = async (raw: any) => {
    const items: any[] = Array.isArray(raw) ? raw : [raw];
    if (items.length === 0) throw new Error("No valid books found.");

    let importedCount = 0;
    let skippedCount = 0;
    const toSave: Book[] = [];

    for (const item of items) {
      if (!item.title || !item.author) {
        skippedCount++;
        continue;
      }
      try {
        const category: "Fiction" | "Non-Fiction" =
          item.category === "Non-Fiction" ? "Non-Fiction" : "Fiction";
        const validGenres = category === "Fiction" ? fictionGenres : nonFictionGenres;
        const importedGenres = Array.isArray(item.genre)
          ? item.genre.filter((g: any) => validGenres.includes(g))
          : [];
        const validSubGenres = importedGenres.flatMap((g: string) => subGenreMapping[g] || []);
        const importedSubGenres = Array.isArray(item.subGenres)
          ? item.subGenres.filter((sg: any) => validSubGenres.includes(sg))
          : [];
        const importedTropes = Array.isArray(item.romanceTropes)
          ? item.romanceTropes.filter((t: any) => romanceTropes.includes(t))
          : [];

        const newBook: Book = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
          title: String(item.title).replace(/[<>]/g, "").trim(),
          author: String(item.author).replace(/[<>]/g, "").trim(),
          status: normalizeStatus(item.status),
          category,
          series: item.series ? String(item.series).replace(/[<>]/g, "").trim() : undefined,
          seriesOrder: typeof item.seriesOrder === "number" ? item.seriesOrder : 0,
          genre: importedGenres,
          subGenres: importedSubGenres,
          romanceTropes: importedTropes,
          tags: Array.isArray(item.tags)
            ? item.tags.map((t: any) => String(t).replace(/[<>]/g, "").trim()).filter(Boolean)
            : [],
          format: normalizeFormat(item.format),
          pages: typeof item.pages === "number" ? item.pages : 0,
          finishYear: typeof item.finishYear === "number" ? item.finishYear : undefined,
          finishMonth:
            typeof item.finishMonth === "number" && item.finishMonth >= 1 && item.finishMonth <= 12
              ? item.finishMonth
              : undefined,
          rating: typeof item.rating === "number" ? item.rating : 0,
          spiceRating: typeof item.spiceRating === "number" ? item.spiceRating : 0,
          review: item.review ? String(item.review).replace(/[<>]/g, "") : undefined,
        };

        toSave.push(newBook);
        importedCount++;
      } catch {
        skippedCount++;
      }
    }

    if (toSave.length > 0) {
      await saveBooksBatch(toSave);
    }
    toast({
      title: "Import Complete",
      description: `Successfully imported ${importedCount} books. Skipped ${skippedCount} entries.`,
    });
  };

  const handleImportClick = async () => {
    try {
      const data = await window.electronAPI.importBooks();
      if (data) await processImportData(data);
    } catch (err: any) {
      toast({
        title: "Import Error",
        description: err instanceof Error ? err.message : "Failed to import books.",
        variant: "destructive",
      });
    }
  };

  // Find duplicates
  const getBookScore = (b: Book): number => {
    let score = 0;
    if (b.status && b.status !== "TBR") score += 10;
    if (b.rating && b.rating > 0) score += 5;
    if (b.spiceRating && b.spiceRating > 0) score += 2;
    if (b.review && b.review.length > 0) score += b.review.length / 50;
    if (b.pages && b.pages > 0) score += 1;
    if (b.format) score += 1;
    if (b.series) score += 1;
    if (b.genre && b.genre.length > 0) score += 1;
    if (b.tags && b.tags.length > 0) score += 1;
    return score;
  };

  const findDuplicates = () => {
    const list = books();
    const map = new Map<string, Book[]>();

    for (const b of list) {
      const key = `${b.title.toLowerCase().trim()}|${b.author.toLowerCase().trim()}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(b);
    }

    const toDelete: Book[] = [];
    map.forEach((group) => {
      if (group.length > 1) {
        group.sort((a, b) => getBookScore(b) - getBookScore(a));
        toDelete.push(...group.slice(1));
      }
    });

    if (toDelete.length === 0) {
      toast({ title: "No Duplicates Found", description: "Your library is clean!" });
    } else {
      setDuplicatesToDelete(toDelete);
      setDuplicateDialogOpen(true);
    }
  };

  const handleConfirmDeleteDuplicates = async () => {
    const ids = duplicatesToDelete().map((b) => b.id);
    await deleteBooksBatch(ids);
    toast({
      title: "Duplicates Removed",
      description: `Successfully removed ${ids.length} duplicate book entries.`,
    });
    setDuplicateDialogOpen(false);
    setDuplicatesToDelete([]);
  };

  return (
    <div class="flex flex-col gap-6">
      <div>
        <h1 class="font-headline text-3xl font-bold tracking-tight">User Preferences</h1>
        <p class="text-muted-foreground text-sm">
          Customize your BulletBook desktop reading experience.
        </p>
      </div>

      <div class="grid gap-6 md:grid-cols-2">
        {/* Appearance Card */}
        <Card>
          <CardHeader>
            <CardTitle class="font-headline text-lg">Appearance</CardTitle>
            <CardDescription class="text-xs">
              Surface atmosphere, accent colors, patterns, and text size.
            </CardDescription>
          </CardHeader>
          <CardContent class="space-y-5">
            {/* Base Surface Theme */}
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <Label class="text-xs font-semibold">Base Atmosphere &amp; Surface</Label>
                <span class="text-xs text-muted-foreground">
                  {BASE_THEMES_LIST.find((b) => b.id === (settings.baseTheme || "navy"))?.name.split(" ")[0]}
                </span>
              </div>
              <Select
                options={BASE_THEMES_LIST.map((b) => ({ value: b.id, label: b.name }))}
                value={settings.baseTheme || "navy"}
                onChange={(val) => updateSetting("baseTheme", val as any)}
                renderOption={(opt) => {
                  const item = BASE_THEMES_LIST.find((b) => b.id === opt.value);
                  return (
                    <div class="flex items-center gap-2.5">
                      <span
                        class="h-3.5 w-3.5 rounded-full inline-block shadow-sm shrink-0"
                        style={{
                          "background-color": item?.color || "#070a13",
                          border: `2px solid ${item?.dotBorder || "#3b82f6"}`,
                        }}
                      />
                      <span>{opt.label}</span>
                    </div>
                  );
                }}
              />
            </div>

            {/* App Color Scheme (Accent) */}
            <div class="space-y-2 pt-2 border-t">
              <div class="flex items-center justify-between">
                <div>
                <Label class="text-xs font-semibold">Accent Color Scheme</Label>
                <p class="text-[11px] text-muted-foreground">Controls buttons, active tabs, series titles, and highlights</p>
              </div>
                <Show when={settings.theme === "custom" || isValidHex(settings.theme)}>
                  <span class="text-xs font-mono text-primary font-medium">
                    {settings.customThemeColor || settings.theme}
                  </span>
                </Show>
              </div>
              <Select
                options={[
                  ...THEMES_LIST.map((t) => ({ value: t.id, label: t.name })),
                  { value: "custom", label: "Custom Accent Color..." },
                ]}
                value={settings.theme === "custom" || isValidHex(settings.theme) ? "custom" : settings.theme}
                onChange={(val) => {
                  if (val === "custom") {
                    updateSetting("theme", "custom");
                    if (!settings.customThemeColor) {
                      updateSetting("customThemeColor", "#6366f1");
                    }
                  } else {
                    updateSetting("theme", val);
                  }
                }}
                renderOption={(opt) => {
                  if (opt.value === "custom") {
                    return (
                      <div class="flex items-center gap-2">
                        <span
                          class="h-3.5 w-3.5 rounded-full inline-block border shadow-sm shrink-0"
                          style={{ "background-color": settings.customThemeColor || "#6366f1" }}
                        />
                        <span class="font-medium text-primary">Custom Accent Color...</span>
                      </div>
                    );
                  }
                  const themeItem = THEMES_LIST.find((t) => t.id === opt.value);
                  return (
                    <div class="flex items-center gap-2">
                      <span
                        class="h-3.5 w-3.5 rounded-full inline-block border shrink-0"
                        style={{ "background-color": themeItem?.color || "#fff" }}
                      />
                      <span>{opt.label}</span>
                    </div>
                  );
                }}
              />

              {/* Custom Accent Color Picker Row */}
              <Show when={settings.theme === "custom" || isValidHex(settings.theme)}>
                <div class="flex items-center gap-2.5 pt-1.5 p-2 rounded-md border bg-muted/20">
                  <input
                    type="color"
                    value={settings.customThemeColor || "#6366f1"}
                    onInput={(e) => {
                      const hex = e.currentTarget.value;
                      updateSetting("customThemeColor", hex);
                      updateSetting("theme", "custom");
                    }}
                    class="h-8 w-10 p-0 rounded border border-border cursor-pointer bg-transparent shrink-0"
                    title="Click to open color picker"
                  />
                  <Input
                    value={settings.customThemeColor || "#6366f1"}
                    onInput={(e) => {
                      const val = e.currentTarget.value.trim();
                      updateSetting("customThemeColor", val);
                      if (isValidHex(val)) {
                        updateSetting("theme", "custom");
                      }
                    }}
                    placeholder="#6366F1"
                    class="h-8 text-xs font-mono max-w-[120px]"
                  />
                  <span class="text-xs text-muted-foreground">Pick any accent color</span>
                </div>
              </Show>
            </div>

                        {/* Category Colors (Fiction & Non-Fiction) */}
            <div class="space-y-3 pt-3 border-t">
              <div class="flex items-center justify-between">
                <div>
                  <Label class="text-xs font-semibold">Category Highlights (Fiction &amp; Non-Fiction)</Label>
                  <p class="text-[11px] text-muted-foreground">Row edge highlights and category indicator dots</p>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Fiction */}
                <div class="p-3 rounded-lg border bg-card/60 space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-medium">Fiction Category</span>
                    <Badge variant="outline" class="text-xs px-2 py-0.5 border-l-4 border-l-primary font-medium">
                      Fiction
                    </Badge>
                  </div>
                  <p class="text-[11px] text-muted-foreground">Driven by your Accent Color Scheme</p>
                </div>

                {/* Non-Fiction */}
                <div class="p-3 rounded-lg border bg-card/60 space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-medium">Non-Fiction Category</span>
                    <Badge
                      variant="outline"
                      class="text-xs px-2 py-0.5 border-l-4 font-medium"
                      style={{
                        "border-left-color": settings.nonFictionColor && isValidHex(settings.nonFictionColor) ? settings.nonFictionColor : undefined
                      }}
                    >
                      Non-Fiction
                    </Badge>
                  </div>
                  <div class="flex items-center gap-2">
                    <input
                      type="color"
                      value={settings.nonFictionColor && isValidHex(settings.nonFictionColor) ? settings.nonFictionColor : "#f97316"}
                      onInput={(e) => updateSetting("nonFictionColor", e.currentTarget.value)}
                      class="h-7 w-9 p-0 rounded border border-border cursor-pointer bg-transparent shrink-0"
                      title="Pick custom Non-Fiction color"
                    />
                    <Input
                      value={settings.nonFictionColor || ""}
                      placeholder="#F97316 (Auto)"
                      onInput={(e) => {
                        const val = e.currentTarget.value.trim();
                        updateSetting("nonFictionColor", val ? val : null);
                      }}
                      class="h-7 text-xs font-mono max-w-[120px]"
                    />
                    <Show when={settings.nonFictionColor}>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => updateSetting("nonFictionColor", null)}
                        class="h-7 text-xs px-2 text-muted-foreground hover:text-foreground"
                      >
                        Reset
                      </Button>
                    </Show>
                  </div>
                </div>
              </div>
            </div>

            {/* Star Rating Color */}
            <div class="space-y-3 pt-3 border-t">
              <div class="flex items-center justify-between">
                <div>
                  <Label class="text-xs font-semibold">Star Rating Color</Label>
                  <p class="text-[11px] text-muted-foreground">Color of filled rating stars across library and book details</p>
                </div>
                {/* Live 5-star preview */}
                <div class="flex items-center gap-0.5">
                  <For each={[1, 2, 3, 4, 5]}>
                    {(s) => (
                      <Star
                        class="w-4 h-4"
                        style={{
                          color: s <= 4 ? (settings.starColor && isValidHex(settings.starColor) ? settings.starColor : "#f59e0b") : "rgba(148, 163, 184, 0.3)",
                          fill: s <= 4 ? (settings.starColor && isValidHex(settings.starColor) ? settings.starColor : "#f59e0b") : "transparent",
                        }}
                      />
                    )}
                  </For>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <input
                  type="color"
                  value={settings.starColor && isValidHex(settings.starColor) ? settings.starColor : "#f59e0b"}
                  onInput={(e) => updateSetting("starColor", e.currentTarget.value)}
                  class="h-7 w-9 p-0 rounded border border-border cursor-pointer bg-transparent shrink-0"
                  title="Pick custom star color"
                />
                <Input
                  value={settings.starColor || ""}
                  placeholder="#F59E0B (Default)"
                  onInput={(e) => {
                    const val = e.currentTarget.value.trim();
                    updateSetting("starColor", val ? val : null);
                  }}
                  class="h-7 text-xs font-mono max-w-[120px]"
                />
                <Button
                  variant="outline"
                  size="sm"
                  class="h-7 text-xs px-2.5"
                  onClick={() => updateSetting("starColor", null)}
                >
                  Gold (Default)
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  class="h-7 text-xs px-2.5"
                  onClick={() => updateSetting("starColor", "#eab308")}
                >
                  Bright Yellow
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  class="h-7 text-xs px-2.5"
                  onClick={() => updateSetting("starColor", "#f97316")}
                >
                  Warm Orange
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  class="h-7 text-xs px-2.5"
                  onClick={() => updateSetting("starColor", "#f43f5e")}
                >
                  Rose
                </Button>
              </div>
            </div>

            {/* Reading Status Tag Colors */}
            <div class="space-y-3 pt-3 border-t">
              <div class="flex items-center justify-between">
                <div>
                  <Label class="text-xs font-semibold">Reading Status Tag Colors</Label>
                  <p class="text-[11px] text-muted-foreground">Custom badge colors for Finished, Reading, TBR, and DNF</p>
                </div>
                <Show when={settings.statusFinishedColor || settings.statusReadingColor || settings.statusTbrColor || settings.statusDnfColor}>
                  <Button
                    variant="ghost"
                    size="sm"
                    class="h-7 text-xs px-2 text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      updateSetting("statusFinishedColor", null);
                      updateSetting("statusReadingColor", null);
                      updateSetting("statusTbrColor", null);
                      updateSetting("statusDnfColor", null);
                    }}
                  >
                    Reset Statuses
                  </Button>
                </Show>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Finished */}
                <div class="p-2.5 rounded-lg border bg-card/60 flex items-center justify-between gap-2">
                  <Badge
                    variant="outline"
                    class="text-xs px-2 py-0.5 font-medium border"
                    style={getStatusBadgeStyle("Finished", { finished: settings.statusFinishedColor })}
                  >
                    Finished
                  </Badge>
                  <div class="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={settings.statusFinishedColor || DEFAULT_STATUS_COLORS.Finished}
                      onInput={(e) => updateSetting("statusFinishedColor", e.currentTarget.value)}
                      class="h-7 w-8 p-0 rounded border border-border cursor-pointer bg-transparent shrink-0"
                    />
                    <Input
                      value={settings.statusFinishedColor || ""}
                      placeholder={DEFAULT_STATUS_COLORS.Finished}
                      onInput={(e) => updateSetting("statusFinishedColor", e.currentTarget.value.trim() || null)}
                      class="h-7 text-xs font-mono max-w-[95px]"
                    />
                  </div>
                </div>

                {/* Reading */}
                <div class="p-2.5 rounded-lg border bg-card/60 flex items-center justify-between gap-2">
                  <Badge
                    variant="outline"
                    class="text-xs px-2 py-0.5 font-medium border"
                    style={getStatusBadgeStyle("Reading", { reading: settings.statusReadingColor })}
                  >
                    Reading
                  </Badge>
                  <div class="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={settings.statusReadingColor || DEFAULT_STATUS_COLORS.Reading}
                      onInput={(e) => updateSetting("statusReadingColor", e.currentTarget.value)}
                      class="h-7 w-8 p-0 rounded border border-border cursor-pointer bg-transparent shrink-0"
                    />
                    <Input
                      value={settings.statusReadingColor || ""}
                      placeholder={DEFAULT_STATUS_COLORS.Reading}
                      onInput={(e) => updateSetting("statusReadingColor", e.currentTarget.value.trim() || null)}
                      class="h-7 text-xs font-mono max-w-[95px]"
                    />
                  </div>
                </div>

                {/* TBR */}
                <div class="p-2.5 rounded-lg border bg-card/60 flex items-center justify-between gap-2">
                  <Badge
                    variant="outline"
                    class="text-xs px-2 py-0.5 font-medium border"
                    style={getStatusBadgeStyle("TBR", { tbr: settings.statusTbrColor })}
                  >
                    TBR
                  </Badge>
                  <div class="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={settings.statusTbrColor || DEFAULT_STATUS_COLORS.TBR}
                      onInput={(e) => updateSetting("statusTbrColor", e.currentTarget.value)}
                      class="h-7 w-8 p-0 rounded border border-border cursor-pointer bg-transparent shrink-0"
                    />
                    <Input
                      value={settings.statusTbrColor || ""}
                      placeholder={DEFAULT_STATUS_COLORS.TBR}
                      onInput={(e) => updateSetting("statusTbrColor", e.currentTarget.value.trim() || null)}
                      class="h-7 text-xs font-mono max-w-[95px]"
                    />
                  </div>
                </div>

                {/* DNF */}
                <div class="p-2.5 rounded-lg border bg-card/60 flex items-center justify-between gap-2">
                  <Badge
                    variant="outline"
                    class="text-xs px-2 py-0.5 font-medium border"
                    style={getStatusBadgeStyle("DNF", { dnf: settings.statusDnfColor })}
                  >
                    DNF
                  </Badge>
                  <div class="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={settings.statusDnfColor || DEFAULT_STATUS_COLORS.DNF}
                      onInput={(e) => updateSetting("statusDnfColor", e.currentTarget.value)}
                      class="h-7 w-8 p-0 rounded border border-border cursor-pointer bg-transparent shrink-0"
                    />
                    <Input
                      value={settings.statusDnfColor || ""}
                      placeholder={DEFAULT_STATUS_COLORS.DNF}
                      onInput={(e) => updateSetting("statusDnfColor", e.currentTarget.value.trim() || null)}
                      class="h-7 text-xs font-mono max-w-[95px]"
                    />
                  </div>
                </div>
              </div>
            </div>

{/* Background Texture Pattern */}
            <div class="space-y-2 pt-2 border-t">
              <div class="flex items-center justify-between">
                <Label class="text-xs font-semibold">Background Texture Pattern</Label>
                <div class="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    class="h-7 w-7"
                    onClick={handlePrevPattern}
                    title="Previous Pattern"
                  >
                    <ChevronLeft class="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    class="h-7 w-7"
                    onClick={handleNextPattern}
                    title="Next Pattern"
                  >
                    <ChevronRight class="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <Select
                options={HERO_PATTERNS.map((p) => ({ value: p.id, label: p.name }))}
                value={settings.pattern}
                onChange={(val) => updateSetting("pattern", val)}
              />
            </div>

            {/* Background Color Theme */}
            <div class="space-y-2 pt-2 border-t">
              <div class="flex items-center justify-between">
                <Label class="text-xs font-semibold">Background Texture Color</Label>
                <Show when={settings.backgroundTheme === "custom" || isValidHex(settings.backgroundTheme)}>
                  <span class="text-xs font-mono text-muted-foreground font-medium">
                    {settings.customBgColor || settings.backgroundTheme}
                  </span>
                </Show>
              </div>
              <Select
                options={[
                  ...THEMES_LIST.map((t) => ({ value: t.id, label: t.name })),
                  { value: "custom", label: "Custom Background Color..." },
                ]}
                value={settings.backgroundTheme === "custom" || isValidHex(settings.backgroundTheme) ? "custom" : settings.backgroundTheme}
                onChange={(val) => {
                  if (val === "custom") {
                    updateSetting("backgroundTheme", "custom");
                    if (!settings.customBgColor) {
                      updateSetting("customBgColor", "#00acc1");
                    }
                  } else {
                    updateSetting("backgroundTheme", val);
                  }
                }}
                renderOption={(opt) => {
                  if (opt.value === "custom") {
                    return (
                      <div class="flex items-center gap-2">
                        <span
                          class="h-3.5 w-3.5 rounded-full inline-block border shadow-sm shrink-0"
                          style={{ "background-color": settings.customBgColor || "#00acc1" }}
                        />
                        <span class="font-medium text-primary">Custom Background Color...</span>
                      </div>
                    );
                  }
                  const themeItem = THEMES_LIST.find((t) => t.id === opt.value);
                  return (
                    <div class="flex items-center gap-2">
                      <span
                        class="h-3.5 w-3.5 rounded-full inline-block border shrink-0"
                        style={{ "background-color": themeItem?.color || "#fff" }}
                      />
                      <span>{opt.label}</span>
                    </div>
                  );
                }}
              />

              {/* Custom Background Color Picker Row */}
              <Show when={settings.backgroundTheme === "custom" || isValidHex(settings.backgroundTheme)}>
                <div class="flex items-center gap-2.5 pt-1.5 p-2 rounded-md border bg-muted/20">
                  <input
                    type="color"
                    value={settings.customBgColor || "#00acc1"}
                    onInput={(e) => {
                      const hex = e.currentTarget.value;
                      updateSetting("customBgColor", hex);
                      updateSetting("backgroundTheme", "custom");
                    }}
                    class="h-8 w-10 p-0 rounded border border-border cursor-pointer bg-transparent shrink-0"
                    title="Click to open color picker"
                  />
                  <Input
                    value={settings.customBgColor || "#00acc1"}
                    onInput={(e) => {
                      const val = e.currentTarget.value.trim();
                      updateSetting("customBgColor", val);
                      if (isValidHex(val)) {
                        updateSetting("backgroundTheme", "custom");
                      }
                    }}
                    placeholder="#00ACC1"
                    class="h-8 text-xs font-mono max-w-[120px]"
                  />
                  <span class="text-xs text-muted-foreground">Pick any texture color</span>
                </div>
              </Show>
            </div>

            {/* Background Opacity */}
            <div class="space-y-2 pt-2 border-t">
              <div class="flex items-center justify-between text-xs">
                <Label class="font-semibold">Background Opacity</Label>
                <span class="font-mono text-muted-foreground">{settings.bgOpacity ?? 15}%</span>
              </div>
              <Slider
                value={settings.bgOpacity ?? 15}
                min={5}
                max={25}
                step={1}
                onChange={(val) => updateSetting("bgOpacity", val, true)}
              />
            </div>

            {/* Show Background Toggle */}
            <div class="flex items-center justify-between pt-2 border-t">
              <Label class="text-xs font-semibold">Show Dynamic Background</Label>
              <Switch
                checked={settings.showBackground}
                onChange={(val) => updateSetting("showBackground", val)}
              />
            </div>

            {/* Display Text Size */}
            <div class="space-y-2.5 pt-2 border-t">
              <div class="flex items-center justify-between">
                <div>
                  <Label class="text-xs font-semibold">Display Text Size</Label>
                  <p class="text-xs text-muted-foreground">Adjust text scale for comfortable reading.</p>
                </div>
                <span class="text-xs font-mono font-medium px-2 py-0.5 rounded bg-muted/60 text-muted-foreground uppercase">
                  {settings.textSize || "default"}
                </span>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <For each={TEXT_SIZES}>
                  {(item) => {
                    const isSelected = () => (settings.textSize || "default") === item.id;
                    return (
                      <button
                        type="button"
                        onClick={() => updateSetting("textSize", item.id)}
                        class={cn(
                          "flex flex-col items-start p-2.5 rounded-lg border text-left transition-all cursor-pointer relative",
                          isSelected()
                            ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary"
                            : "border-border bg-card/60 hover:bg-muted/40 text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <div class="flex items-center justify-between w-full">
                          <span class="text-sm font-semibold">{item.label}</span>
                          <Show when={isSelected()}>
                            <Check class="h-3.5 w-3.5 text-primary stroke-[2.5]" />
                          </Show>
                        </div>
                        <span class="text-xs text-muted-foreground mt-0.5 leading-tight">{item.description}</span>
                      </button>
                    );
                  }}
                </For>
              </div>
              <div class="rounded-md border bg-muted/20 px-3 py-2 flex items-center justify-between text-xs">
                <span class="truncate italic">Preview: "A reader lives a thousand lives before he dies."</span>
                <span class="text-muted-foreground shrink-0 ml-2">Scales app & tables</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table Display Settings Card */}
        <Card>
          <CardHeader>
            <CardTitle class="font-headline text-lg">Table Display Settings</CardTitle>
            <CardDescription class="text-xs">
              Configure optional columns and behaviors in your library table.
            </CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            <div class="flex items-center justify-between">
              <div>
                <Label class="text-xs font-semibold">Display Pages Column</Label>
                <p class="text-xs text-muted-foreground">Show book page count in table</p>
              </div>
              <Switch
                checked={settings.displayPages}
                onChange={(val) => updateSetting("displayPages", val)}
              />
            </div>

            <div class="flex items-center justify-between border-t pt-3">
              <div>
                <Label class="text-xs font-semibold">Display Format Column</Label>
                <p class="text-xs text-muted-foreground">Show Physical / E-book / Audiobook</p>
              </div>
              <Switch
                checked={settings.displayFormat}
                onChange={(val) => updateSetting("displayFormat", val)}
              />
            </div>

            <div class="flex items-center justify-between border-t pt-3">
              <div>
                <Label class="text-xs font-semibold">Use Series Headers</Label>
                <p class="text-xs text-muted-foreground">Group books by series in expandable rows</p>
              </div>
              <Switch
                checked={settings.useSeriesHeaders}
                onChange={(val) => updateSetting("useSeriesHeaders", val)}
              />
            </div>

            <div class="flex items-center justify-between border-t pt-3">
              <div>
                <Label class="text-xs font-semibold">Display Entry Completeness</Label>
                <p class="text-xs text-muted-foreground">Show green/yellow completeness checkmarks</p>
              </div>
              <Switch
                checked={settings.displayEntryCompleteness}
                onChange={(val) => updateSetting("displayEntryCompleteness", val)}
              />
            </div>

            <div class="flex items-center justify-between border-t pt-3">
              <div>
                <Label class="text-xs font-semibold">Track Finished Month</Label>
                <p class="text-xs text-muted-foreground">Include month along with year finished</p>
              </div>
              <Switch
                checked={settings.trackFinishedMonth}
                onChange={(val) => updateSetting("trackFinishedMonth", val)}
              />
            </div>

            <div class="flex items-center justify-between border-t pt-3">
              <div>
                <Label class="text-xs font-semibold">Show Spice Rating</Label>
                <p class="text-xs text-muted-foreground">Enable 🌶 ratings in modal and table</p>
              </div>
              <Switch
                checked={settings.showSpiceRating}
                onChange={(val) => updateSetting("showSpiceRating", val)}
              />
            </div>

            <div class="flex items-center justify-between border-t pt-3">
              <div>
                <Label class="text-xs font-semibold">Show Romance Tropes</Label>
                <p class="text-xs text-muted-foreground">Enable romance trope tagging</p>
              </div>
              <Switch
                checked={settings.showRomanceTropes}
                onChange={(val) => updateSetting("showRomanceTropes", val)}
              />
            </div>

            <div class="flex items-center justify-between border-t pt-3">
              <div>
                <Label class="text-xs font-semibold">Allow Half Stars</Label>
                <p class="text-xs text-muted-foreground">Allow .5 rating increments (rounds down when disabled)</p>
              </div>
              <Switch
                checked={settings.allowHalfStars}
                onChange={handleHalfStarToggle}
              />
            </div>
          </CardContent>
        </Card>

        {/* User Profile & Startup Card */}
        <Card>
          <CardHeader>
            <CardTitle class="font-headline text-lg">User Profile &amp; Startup</CardTitle>
            <CardDescription class="text-xs">
              Active profile details and startup preferences.
            </CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            {/* Photo & Display Name */}
            <div class="flex items-center gap-4">
              <div class="relative group">
                <Avatar
                  src={settings.profilePhoto}
                  alt={settings.username}
                  fallback={settings.username?.charAt(0).toUpperCase() || "U"}
                  class="h-16 w-16 border-2 border-border shadow-sm"
                  fallbackClass="bg-primary/20 text-primary text-xl font-bold font-headline"
                />
                <button
                  type="button"
                  onClick={() => photoInputRef?.click()}
                  class="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-white"
                  title="Upload Photo"
                >
                  <Camera class="h-5 w-5" />
                </button>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  class="hidden"
                  onChange={handlePhotoUpload}
                />
              </div>

              <div class="flex-1 space-y-1">
                <Label class="text-xs">Display Name</Label>
                <Input
                  value={settings.username}
                  onInput={(e) => updateSetting("username", e.currentTarget.value)}
                  placeholder="Reader"
                  class="h-8 text-xs"
                />
                <Show when={settings.profilePhoto}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRemovePhoto}
                    class="h-6 text-[11px] text-destructive hover:text-destructive px-1"
                  >
                    Remove Photo
                  </Button>
                </Show>
              </div>
            </div>

            {/* Skip Splash Screen */}
            <div class="flex items-center justify-between border-t pt-3">
              <div>
                <Label class="text-xs font-semibold">Skip Splash Screen</Label>
                <p class="text-xs text-muted-foreground">
                  Load last active profile directly into Library on launch
                </p>
              </div>
              <Switch
                checked={settings.skipSplashScreen}
                onChange={(val) => updateSetting("skipSplashScreen", val)}
              />
            </div>

            {/* Profile Management Link */}
            <div class="border-t pt-3 flex items-center justify-between">
              <div>
                <Label class="text-xs font-semibold">Switch or Add Profiles</Label>
                <p class="text-xs text-muted-foreground">
                  Active profile: <span class="font-mono text-foreground font-semibold">{activeProfile()?.username}</span>
                </p>
              </div>
              <A href="/?force=true">
                <Button variant="outline" size="sm" class="h-8 text-xs gap-1.5">
                  <Users class="h-3.5 w-3.5" /> Profiles
                </Button>
              </A>
            </div>
          </CardContent>
        </Card>

        {/* Data & Storage Management Card */}
        <Card>
          <CardHeader>
            <CardTitle class="font-headline text-lg">Data &amp; Storage</CardTitle>
            <CardDescription class="text-xs">
              Local JSON storage, file switching, and backups.
            </CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            {/* Active Book File */}
            <div class="space-y-1.5">
              <Label class="text-xs font-semibold">Active Book Data File</Label>
              <div class="flex items-center gap-2">
                <Input
                  value={dataPath()}
                  readOnly
                  class="h-8 text-xs font-mono text-muted-foreground bg-muted/30"
                  title={dataPath()}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={openDataFolder}
                  class="h-8 text-xs shrink-0 gap-1"
                  title="Show file in folder"
                >
                  <FolderOpen class="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={switchLibraryFile}
                  class="h-8 text-xs shrink-0 gap-1"
                  title="Switch or open another JSON file"
                >
                  <FolderSync class="h-3.5 w-3.5 text-primary" /> Switch
                </Button>
              </div>
            </div>

            {/* Application Database File */}
            <div class="space-y-1.5 border-t pt-3">
              <Label class="text-xs font-semibold">Application Database</Label>
              <div class="flex items-center gap-2">
                <Input
                  value={appDatabasePath() || activeProfile()?.appDatabasePath || "Local JSON Database"}
                  readOnly
                  class="h-8 text-xs font-mono text-muted-foreground bg-muted/30"
                  title={appDatabasePath() || activeProfile()?.appDatabasePath}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={openDatabaseFolder}
                  class="h-8 text-xs shrink-0 gap-1"
                  title="Open folder"
                >
                  <FolderOpen class="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSwitchDatabase}
                  disabled={isSwitchingDb()}
                  class="h-8 text-xs shrink-0 gap-1"
                  title="Switch or open another database JSON file"
                >
                  <Show when={isSwitchingDb()} fallback={<FolderSync class="h-3.5 w-3.5 text-primary" />}>
                    <Loader2 class="h-3.5 w-3.5 animate-spin" />
                  </Show>
                  <span>Switch</span>
                </Button>
              </div>
            </div>

            {/* Export & Import */}
            <div class="border-t pt-3 flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExport}
                class="flex-1 h-8 text-xs gap-1.5"
              >
                <Download class="h-3.5 w-3.5" /> Export JSON
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleImportClick}
                class="flex-1 h-8 text-xs gap-1.5"
              >
                <Upload class="h-3.5 w-3.5" /> Import JSON
              </Button>
            </div>

            {/* Duplicate Cleaner */}
            <div class="border-t pt-3 flex items-center justify-between">
              <div>
                <Label class="text-xs font-semibold">Deduplicate Library</Label>
                <p class="text-xs text-muted-foreground">Find and remove duplicate title/author pairs</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={findDuplicates}
                class="h-8 text-xs gap-1 text-destructive hover:text-destructive"
              >
                <Trash2 class="h-3.5 w-3.5" /> Clean Duplicates
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Keyboard Shortcuts & Help Card */}
        <Card>
          <CardHeader>
            <CardTitle class="font-headline text-lg flex items-center gap-2">
              <Keyboard class="h-4 w-4 text-primary" />
              Keyboard Shortcuts &amp; Navigation
            </CardTitle>
            <CardDescription class="text-xs">
              Quick keyboard navigation shortcuts available throughout the application.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 font-mono text-xs">
              <div class="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20">
                <span class="text-muted-foreground font-sans text-xs">Add Book</span>
                <kbd class="px-2 py-0.5 rounded bg-muted border font-semibold text-xs shadow-sm">Ctrl+N</kbd>
              </div>
              <div class="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20">
                <span class="text-muted-foreground font-sans text-xs">Search</span>
                <div class="flex items-center gap-1 shrink-0 whitespace-nowrap">
                  <kbd class="px-1.5 py-0.5 rounded bg-muted border font-semibold text-xs shadow-sm">Ctrl+F</kbd>
                  <span class="text-[10px] text-muted-foreground font-sans">or</span>
                  <kbd class="px-1.5 py-0.5 rounded bg-muted border font-semibold text-xs shadow-sm">/</kbd>
                </div>
              </div>
              <div class="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20">
                <span class="text-muted-foreground font-sans text-xs">Switch File</span>
                <kbd class="px-2 py-0.5 rounded bg-muted border font-semibold text-xs shadow-sm">Ctrl+O</kbd>
              </div>
              <div class="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20">
                <span class="text-muted-foreground font-sans text-xs">Settings</span>
                <kbd class="px-2 py-0.5 rounded bg-muted border font-semibold text-xs shadow-sm">Ctrl+,</kbd>
              </div>
              <div class="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20">
                <span class="text-muted-foreground font-sans text-xs">Library View</span>
                <kbd class="px-2 py-0.5 rounded bg-muted border font-semibold text-xs shadow-sm">Ctrl+1</kbd>
              </div>
              <div class="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20">
                <span class="text-muted-foreground font-sans text-xs">Dashboard</span>
                <kbd class="px-2 py-0.5 rounded bg-muted border font-semibold text-xs shadow-sm">Ctrl+2</kbd>
              </div>
              <div class="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20">
                <span class="text-muted-foreground font-sans text-xs">Badges</span>
                <kbd class="px-2 py-0.5 rounded bg-muted border font-semibold text-xs shadow-sm">Ctrl+3</kbd>
              </div>
              <div class="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20">
                <span class="text-muted-foreground font-sans text-xs">Close Modal</span>
                <kbd class="px-2 py-0.5 rounded bg-muted border font-semibold text-xs shadow-sm">Esc</kbd>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Duplicate Removal Confirmation Dialog */}
      <AlertDialog open={duplicateDialogOpen()} onOpenChange={setDuplicateDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Duplicate Books?</AlertDialogTitle>
            <AlertDialogDescription>
              Found {duplicatesToDelete().length} lower-scored duplicate entries. The copy with the most details (rating, review, pages) will be kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDeleteDuplicates} destructive>
              Remove {duplicatesToDelete().length} Duplicates
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
