
"use client";

import * as React from "react";
import { AuthenticatedLayout } from "@/components/layout/authenticated-layout";
import { useSettings } from "@/context/settings-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Download, Upload, Trash2, Loader2, Check, ChevronLeft, ChevronRight, FolderOpen, FolderSync, ExternalLink, Camera, Database, BookOpen, Users } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { HERO_PATTERNS } from "@/lib/hero-patterns";
import { Slider } from "@/components/ui/slider";
import { useBooks } from "@/hooks/use-books";
import { useToast } from "@/hooks/use-toast";
import type { Book, BookStatus, BookFormat } from "@/types";
import { fictionGenres, nonFictionGenres, romanceTropes, subGenreMapping } from "@/lib/data";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const themes = [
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

export default function SettingsPage() {
  const { 
      theme, setTheme,
      backgroundTheme, setBackgroundTheme,
      pattern, setPattern,
      bgOpacity, setBgOpacity,
      showBackground, setShowBackground,
      showSpiceRating, setShowSpiceRating,
      showRomanceTropes, setShowRomanceTropes,
      displayPages, setDisplayPages,
      displayFormat, setDisplayFormat,
      useSeriesHeaders, setUseSeriesHeaders,
      displayEntryCompleteness, setDisplayEntryCompleteness,
      trackFinishedMonth, setTrackFinishedMonth,
      allowHalfStars, setAllowHalfStars,
      username, setUsername,
      profilePhoto, setProfilePhoto,
      appDatabasePath, openDatabaseFolder,
      skipSplashScreen, setSkipSplashScreen,
  } = useSettings();
  const { books, saveBook, saveBooksBatch, deleteBook, deleteBooksBatch, dataPath, openDataFolder, switchLibraryFile, reloadBooks } = useBooks();
  const { toast } = useToast();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const photoInputRef = React.useRef<HTMLInputElement>(null);
  const [isProcessingDuplicates, setIsProcessingDuplicates] = React.useState(false);
  const [duplicatesToDelete, setDuplicatesToDelete] = React.useState<Book[]>([]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid File",
        description: "Please select an image file (.png, .jpg, .webp, .gif).",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        // Resize via canvas to a maximum of 512x512 so it stays lightweight in the database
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
              const compressedBase64 = canvas.toDataURL("image/jpeg", 0.9);
              setProfilePhoto(compressedBase64);
              toast({
                title: "Profile Photo Saved",
                description: "Photo encoded to base64 and saved to your application database.",
              });
              return;
            }
          }
          setProfilePhoto(result);
          toast({
            title: "Profile Photo Saved",
            description: "Photo encoded to base64 and saved to your application database.",
          });
        };
        img.onerror = () => {
          setProfilePhoto(result);
          toast({
            title: "Profile Photo Saved",
            description: "Photo encoded to base64 and saved to your application database.",
          });
        };
        img.src = result;
      }
    };
    reader.readAsDataURL(file);
    if (photoInputRef.current) photoInputRef.current.value = "";
  };

  const handleRemovePhoto = () => {
    setProfilePhoto(null);
    toast({
      title: "Profile Photo Removed",
      description: "Reverted to the default icon in your application database.",
    });
  };

  const handlePrevPattern = () => {
    const currentIndex = HERO_PATTERNS.findIndex((p) => p.id === pattern);
    const prevIndex = (currentIndex - 1 + HERO_PATTERNS.length) % HERO_PATTERNS.length;
    setPattern(HERO_PATTERNS[prevIndex].id);
  };

  const handleNextPattern = () => {
    const currentIndex = HERO_PATTERNS.findIndex((p) => p.id === pattern);
    const nextIndex = (currentIndex + 1) % HERO_PATTERNS.length;
    setPattern(HERO_PATTERNS[nextIndex].id);
  };

  const handleExport = async () => {
    if (books.length === 0) {
      toast({
        title: "No Data",
        description: "There are no books in your library to export.",
        variant: "destructive",
      });
      return;
    }

    if (typeof window !== "undefined" && window.electronAPI) {
      const result = await window.electronAPI.exportBooks(books);
      if (result.success) {
        toast({
          title: "Export Successful",
          description: `Saved to ${result.filePath}`,
        });
        return;
      }
      if (result.canceled) return;
    }

    const dataStr = JSON.stringify(books, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "books.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast({
      title: "Export Successful",
      description: "Your book library has been downloaded.",
    });
  };
  
  const normalizeStatus = (status: any): BookStatus => {
      const s = String(status).toLowerCase();
      if (s === "read") return "Finished";
      if (s === "reading") return "Reading";
      if (s === "tbr" || s === "to-read") return "TBR";
      if (s === "dnf" || s === "did not finish") return "DNF";

      const validStatuses: BookStatus[] = ["TBR", "Reading", "Finished", "DNF"];
      if(validStatuses.includes(status as BookStatus)) return status as BookStatus;
      
      return "TBR"; // Default status
  };

  const normalizeFormat = (format: any): BookFormat | undefined => {
    const validFormats: BookFormat[] = ["Physical", "E-book", "Audiobook"];
    if (validFormats.includes(format as BookFormat)) return format as BookFormat;
    return undefined;
  };

  const sanitizeInput = (input: string | undefined): string | undefined => {
    return input ? input.replace(/[<>]/g, '') : input;
  }

  const processImportData = async (data: any) => {
    if (!saveBook) {
        toast({ title: "Error", description: "Save function not available.", variant: "destructive" });
        return;
    }

    const booksToImport: any[] = Array.isArray(data) ? data : [data];

    if (booksToImport.length === 0) {
       throw new Error("No valid books found in the provided data.");
    }

    let importedCount = 0;
    let skippedCount = 0;
    const validBooksToSave: Book[] = [];

    for (const item of booksToImport) {
      if (!item.title || !item.author) {
        skippedCount++;
        continue;
      }
      
      try {
        const category: "Fiction" | "Non-Fiction" = item.category === "Non-Fiction" ? "Non-Fiction" : "Fiction";
        const validGenres = category === "Fiction" ? fictionGenres : nonFictionGenres;
        const importedGenres = Array.isArray(item.genre) ? item.genre.filter((g: any) => validGenres.includes(g as any)) : [];
        const validSubGenres = importedGenres.flatMap((g: string) => subGenreMapping[g] || []);
        const importedSubGenres = Array.isArray(item.subGenres) ? item.subGenres.filter((sg: any) => validSubGenres.includes(sg)) : [];
        const importedTropes = Array.isArray(item.romanceTropes) ? item.romanceTropes.filter((t: any) => romanceTropes.includes(t)) : [];

        const newBook: Book = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`, // Unique ID
          title: sanitizeInput(item.title)!,
          author: sanitizeInput(item.author)!,
          status: normalizeStatus(item.status),
          category: category,
          series: sanitizeInput(item.series || ""),
          seriesOrder: typeof item.seriesOrder === 'number' ? item.seriesOrder : 0,
          genre: importedGenres,
          subGenres: importedSubGenres,
          romanceTropes: importedTropes,
          tags: Array.isArray(item.tags) ? item.tags.map((t: any) => sanitizeInput(String(t))!).filter(Boolean) : [],
          format: normalizeFormat(item.format),
          pages: typeof item.pages === 'number' ? item.pages : 0,
          finishYear: typeof item.finishYear === 'number' ? item.finishYear : undefined,
          finishMonth: typeof item.finishMonth === 'number' && item.finishMonth >= 1 && item.finishMonth <= 12 ? item.finishMonth : undefined,
          rating: typeof item.rating === 'number' ? item.rating : 0,
          spiceRating: typeof item.spiceRating === 'number' ? item.spiceRating : 0,
          review: sanitizeInput(item.review || ""),
        };
        
        validBooksToSave.push(newBook);
        importedCount++;
      } catch (error) {
        console.error("Failed to parse book:", item.title, error);
        skippedCount++;
      }
    }

    if (validBooksToSave.length > 0) {
      await saveBooksBatch(validBooksToSave);
    }
    
    toast({
      title: "Import Complete",
      description: `Successfully imported ${importedCount} books. Skipped ${skippedCount} invalid entries.`,
    });
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result;
        if (typeof text !== 'string') {
          throw new Error("Failed to read file.");
        }
        const data = JSON.parse(text);
        await processImportData(data);
      } catch (error) {
        console.error("Import failed:", error);
        toast({
          title: "Import Failed",
          description: error instanceof Error ? error.message : "The selected file is not valid JSON.",
          variant: "destructive",
        });
      } finally {
        if(fileInputRef.current) {
            fileInputRef.current.value = "";
        }
      }
    };
    reader.readAsText(file);
  };

  const handleImportClick = async () => {
    if (typeof window !== "undefined" && window.electronAPI) {
      try {
        const importedData = await window.electronAPI.importBooks();
        if (importedData) {
          await processImportData(importedData);
          await reloadBooks();
        }
        return;
      } catch (err: any) {
        toast({
          title: "Import Error",
          description: err.message,
          variant: "destructive",
        });
        return;
      }
    }
    fileInputRef.current?.click();
  };

  const getBookScore = (book: Book): number => {
    let score = 0;
    if (book.status && book.status !== "TBR") score += 10;
    if (book.rating && book.rating > 0) score += 5;
    if (book.spiceRating && book.spiceRating > 0) score += 2;
    if (book.review && book.review.length > 0) score += book.review.length / 50;
    if (book.pages && book.pages > 0) score += 1;
    if (book.format) score += 1;
    if (book.series) score += 1;
    if (book.genre && book.genre.length > 0) score += 1;
    if (book.tags && book.tags.length > 0) score += 1;
    return score;
  };

  const findDuplicates = () => {
    setIsProcessingDuplicates(true);
    const booksByTitleAuthor = new Map<string, Book[]>();

    books.forEach(book => {
        const key = `${book.title.toLowerCase()}|${book.author.toLowerCase()}`;
        if (!booksByTitleAuthor.has(key)) {
            booksByTitleAuthor.set(key, []);
        }
        booksByTitleAuthor.get(key)!.push(book);
    });

    const booksToDelete: Book[] = [];
    booksByTitleAuthor.forEach((group) => {
        if (group.length > 1) {
            group.sort((a, b) => getBookScore(b) - getBookScore(a));
            const booksToRemove = group.slice(1);
            booksToDelete.push(...booksToRemove);
        }
    });
    
    setDuplicatesToDelete(booksToDelete);

    if (booksToDelete.length === 0) {
        toast({ title: "No Duplicates Found", description: "Your library is clean!" });
    }
    setIsProcessingDuplicates(false);
  };
  
  const handleConfirmDeleteDuplicates = async () => {
    if (!deleteBooksBatch) return;
    setIsProcessingDuplicates(true);
    try {
        await deleteBooksBatch(duplicatesToDelete.map(b => b.id));
        toast({
            title: "Duplicates Removed",
            description: `Successfully removed ${duplicatesToDelete.length} duplicate book entries.`,
        });
    } catch (error) {
        toast({ title: "Error", description: "Failed to remove all duplicates.", variant: "destructive" });
    } finally {
        setDuplicatesToDelete([]);
        setIsProcessingDuplicates(false);
    }
  };

  const handleHalfStarToggle = async (allow: boolean) => {
    setAllowHalfStars(allow);
    if (!allow) {
        // When turning off, round down all ratings
        const booksToUpdate = books.filter(b => b.rating && b.rating % 1 !== 0);
        if (booksToUpdate.length > 0) {
            toast({
                title: "Updating ratings...",
                description: `Converting ratings for ${booksToUpdate.length} books to whole numbers.`,
            });
            const updatedBooks = booksToUpdate.map(book => {
                let newRating = Math.floor(book.rating!);
                if (book.rating === 0.5) {
                    newRating = 1;
                }
                return { ...book, rating: newRating };
            });
            await saveBooksBatch(updatedBooks);
            toast({
                title: "Ratings Updated",
                description: "All half-star ratings have been rounded down.",
            });
        }
    }
  };

  return (
    <AuthenticatedLayout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-headline text-3xl font-bold tracking-tight">
            User Preferences
          </h1>
          <p className="text-muted-foreground">
            Customize your BulletBook experience.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Appearance</CardTitle>
                    <CardDescription>Tailor the look and feel of the app.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                     <div className="space-y-4">
                        <Label>Table Display Settings</Label>
                        <div className="flex items-center justify-between">
                            <Label htmlFor="use-series-headers" className="flex flex-col space-y-1">
                                <span>Group Books by Series</span>
                                <span className="text-xs font-normal text-muted-foreground">
                                    Display books nested under series headers.
                                </span>
                            </Label>
                            <Switch
                            id="use-series-headers"
                            checked={useSeriesHeaders}
                            onCheckedChange={setUseSeriesHeaders}
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <Label htmlFor="display-pages" className="flex flex-col space-y-1">
                                <span>Display Pages Column</span>
                                <span className="text-xs font-normal text-muted-foreground">
                                    Show the page count column in the library table.
                                </span>
                            </Label>
                            <Switch
                            id="display-pages"
                            checked={displayPages}
                            onCheckedChange={setDisplayPages}
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <Label htmlFor="display-format" className="flex flex-col space-y-1">
                                <span>Display Format Column</span>
                                <span className="text-xs font-normal text-muted-foreground">
                                    Show the book format column in the library table.
                                </span>
                            </Label>
                            <Switch
                            id="display-format"
                            checked={displayFormat}
                            onCheckedChange={setDisplayFormat}
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <Label htmlFor="show-spice-rating" className="flex flex-col space-y-1">
                            <span>Show Spice Rating</span>
                            <span className="text-xs font-normal text-muted-foreground">
                                Display the spice rating feature in the app.
                            </span>
                            </Label>
                            <Switch
                            id="show-spice-rating"
                            checked={showSpiceRating}
                            onCheckedChange={setShowSpiceRating}
                            />
                        </div>
                         <div className="flex items-center justify-between">
                            <Label htmlFor="show-romance-tropes" className="flex flex-col space-y-1">
                            <span>Enable Romance Tropes</span>
                            <span className="text-xs font-normal text-muted-foreground">
                                Adds romance tropes to the book details.
                            </span>
                            </Label>
                            <Switch
                            id="show-romance-tropes"
                            checked={showRomanceTropes}
                            onCheckedChange={setShowRomanceTropes}
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <Label htmlFor="allow-half-stars" className="flex flex-col space-y-1">
                                <span>Allow Half-Star Ratings</span>
                                <span className="text-xs font-normal text-muted-foreground">
                                    Enable 0.5 increments for book ratings.
                                </span>
                            </Label>
                            <Switch
                            id="allow-half-stars"
                            checked={allowHalfStars}
                            onCheckedChange={handleHalfStarToggle}
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <Label htmlFor="display-completeness" className="flex flex-col space-y-1">
                                <span>Display 'Entry Completed' Column</span>
                                <span className="text-xs font-normal text-muted-foreground">
                                    Show a checkmark for complete entries (Eg. entry is fully filled out: rated, reviewed, etc.)
                                </span>
                            </Label>
                            <Switch
                            id="display-completeness"
                            checked={displayEntryCompleteness}
                            onCheckedChange={setDisplayEntryCompleteness}
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <Label htmlFor="track-finished-month" className="flex flex-col space-y-1">
                                <span>Track Finished Month</span>
                                <span className="text-xs font-normal text-muted-foreground">
                                    Allows tracking the specific month a book was finished.
                                </span>
                            </Label>
                            <Switch
                            id="track-finished-month"
                            checked={trackFinishedMonth}
                            onCheckedChange={setTrackFinishedMonth}
                            />
                        </div>
                     </div>
                    <div className="space-y-3 pt-2">
                        <Label className="text-sm font-semibold">App Color Scheme</Label>
                        <TooltipProvider delayDuration={100}>
                            <div className="flex flex-wrap gap-2.5 items-center">
                                {themes.map((t) => {
                                    const isSelected = theme === t.id;
                                    return (
                                        <Tooltip key={t.id}>
                                            <TooltipTrigger asChild>
                                                <button
                                                    type="button"
                                                    onClick={() => setTheme(t.id)}
                                                    aria-label={`Select ${t.name} color theme`}
                                                    className={cn(
                                                        "relative h-7 w-7 rounded-full transition-all duration-200 flex items-center justify-center border border-white/20 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer",
                                                        isSelected 
                                                          ? "ring-2 ring-primary ring-offset-2 ring-offset-background scale-110 shadow-md" 
                                                          : "hover:scale-110 opacity-85 hover:opacity-100"
                                                    )}
                                                    style={{ backgroundColor: t.color }}
                                                >
                                                    {isSelected && <Check className="h-4 w-4 text-white drop-shadow-md stroke-[3]" />}
                                                </button>
                                            </TooltipTrigger>
                                            <TooltipContent side="top" className="text-xs font-medium">
                                                {t.name}
                                            </TooltipContent>
                                        </Tooltip>
                                    );
                                })}
                            </div>
                        </TooltipProvider>
                    </div>

                    <div className="border-t pt-4 space-y-4">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="show-background" className="flex flex-col space-y-1">
                                <span className="font-semibold text-sm">Enable Page Background</span>
                                <span className="text-xs font-normal text-muted-foreground">
                                    Display an SVG hero pattern texture on page background.
                                </span>
                            </Label>
                            <Switch
                                id="show-background"
                                checked={showBackground}
                                onCheckedChange={setShowBackground}
                            />
                        </div>

                        {showBackground && (
                            <div className="space-y-4 pt-1">
                                <div className="space-y-2">
                                    <Label className="text-xs font-medium text-muted-foreground">Background Texture Pattern</Label>
                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon"
                                            onClick={handlePrevPattern}
                                            className="h-9 w-9 shrink-0 cursor-pointer"
                                            title="Previous Pattern"
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                        </Button>

                                        <Select value={pattern} onValueChange={setPattern}>
                                            <SelectTrigger className="w-56 sm:w-64">
                                                <SelectValue placeholder="Select a pattern" />
                                            </SelectTrigger>
                                            <SelectContent className="max-h-60 overflow-y-auto">
                                                {HERO_PATTERNS.map((p) => (
                                                    <SelectItem key={p.id} value={p.id}>
                                                        {p.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>

                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon"
                                            onClick={handleNextPattern}
                                            className="h-9 w-9 shrink-0 cursor-pointer"
                                            title="Next Pattern"
                                        >
                                            <ChevronRight className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-xs font-medium text-muted-foreground">Background Color Theme</Label>
                                    <TooltipProvider delayDuration={100}>
                                        <div className="flex flex-wrap gap-2.5 items-center">
                                            {themes.map((t) => {
                                                const isSelected = backgroundTheme === t.id;
                                                return (
                                                    <Tooltip key={t.id}>
                                                        <TooltipTrigger asChild>
                                                            <button
                                                                type="button"
                                                                onClick={() => setBackgroundTheme(t.id)}
                                                                aria-label={`Select ${t.name} background color`}
                                                                className={cn(
                                                                    "relative h-6 w-6 rounded-full transition-all duration-200 flex items-center justify-center border border-white/20 focus:outline-none cursor-pointer",
                                                                    isSelected 
                                                                      ? "ring-2 ring-primary ring-offset-2 ring-offset-background scale-110 shadow-md" 
                                                                      : "hover:scale-110 opacity-80 hover:opacity-100"
                                                                )}
                                                                style={{ backgroundColor: t.color }}
                                                            >
                                                                {isSelected && <Check className="h-3.5 w-3.5 text-white drop-shadow-md stroke-[3]" />}
                                                            </button>
                                                        </TooltipTrigger>
                                                        <TooltipContent side="top" className="text-xs font-medium">
                                                            Background: {t.name}
                                                        </TooltipContent>
                                                    </Tooltip>
                                                );
                                            })}
                                        </div>
                                    </TooltipProvider>
                                </div>

                                <div className="space-y-2 pt-1">
                                    <div className="flex justify-between items-center">
                                        <Label htmlFor="bg-opacity" className="text-xs font-medium text-muted-foreground">Background Opacity</Label>
                                        <span className="text-xs font-semibold text-primary">{bgOpacity}%</span>
                                    </div>
                                    <Slider
                                        id="bg-opacity"
                                        min={5}
                                        max={25}
                                        step={1}
                                        value={[bgOpacity]}
                                        onValueChange={(val) => setBgOpacity(val[0], false)}
                                        onValueCommit={(val) => setBgOpacity(val[0], true)}
                                        className="w-full cursor-pointer"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">User Profile & Startup</CardTitle>
                    <CardDescription>Manage your profile photo, display name, and launch preferences.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Profile Photo Upload */}
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-4 rounded-xl border bg-muted/20">
                        <Avatar className="h-20 w-20 border-2 border-primary/20 shadow-md">
                            {profilePhoto ? (
                                <AvatarImage src={profilePhoto} alt={username} className="object-cover" />
                            ) : null}
                            <AvatarFallback className="bg-primary/10 text-primary">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" fill="currentColor" className="h-8 w-8">
                                    <path d="M480-160q-48-38-104-59t-116-21q-42 0-82.5 11T100-198q-21 11-40.5-1T40-234v-482q0-11 5.5-21T62-752q46-24 96-36t102-12q58 0 113.5 15T480-740v484q51-32 107-48t113-16q36 0 70.5 6t69.5 18v-480q15 5 29.5 10.5T898-752q11 5 16.5 15t5.5 21v482q0 23-19.5 35t-40.5 1q-37-20-77.5-31T700-240q-60 0-116 21t-104 59Zm80-200v-380l200-200v400L560-360Zm-160 65v-396q-33-14-68.5-21.5T260-720q-37 0-72 7t-68 21v397q35-13 69.5-19t70.5-6q36 0 70.5 6t69.5 19Zm0 0v-396 396Z"/>
                                </svg>
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col items-center sm:items-start gap-2 flex-1">
                            <div>
                                <h4 className="text-sm font-semibold">Profile Photo</h4>
                                <p className="text-xs text-muted-foreground">
                                    Replaces the default book icon in the top header. Encoded to Base64 and stored in your local application database.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                <Button 
                                    type="button" 
                                    variant="secondary" 
                                    size="sm" 
                                    className="gap-1.5 text-xs"
                                    onClick={() => photoInputRef.current?.click()}
                                >
                                    <Camera className="h-3.5 w-3.5" />
                                    {profilePhoto ? "Change Photo" : "Upload Photo"}
                                </Button>
                                {profilePhoto && (
                                    <Button 
                                        type="button" 
                                        variant="ghost" 
                                        size="sm" 
                                        className="gap-1.5 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                                        onClick={handleRemovePhoto}
                                    >
                                        <Trash2 className="h-3.5 w-3.5" /> Remove
                                    </Button>
                                )}
                                <input 
                                    ref={photoInputRef}
                                    type="file" 
                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                    className="hidden" 
                                    onChange={handlePhotoUpload}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="library-username">Library Owner / Display Name</Label>
                        <Input
                            id="library-username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="e.g. Higgins"
                            className="max-w-sm"
                        />
                        <p className="text-xs text-muted-foreground">
                            Displayed on the splash screen as &quot;Open {username && username.trim() ? username.trim() : 'My'}&apos;s Library&quot;.
                        </p>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                        <Label htmlFor="skip-splash-screen" className="flex flex-col space-y-1">
                            <span>Skip Splash Screen on Launch</span>
                            <span className="text-xs font-normal text-muted-foreground">
                                Jump straight to your book library whenever BulletBook starts.
                            </span>
                        </Label>
                        <Switch
                            id="skip-splash-screen"
                            checked={skipSplashScreen}
                            onCheckedChange={setSkipSplashScreen}
                        />
                    </div>

                    <div className="pt-2">
                        <Button asChild variant="outline" size="sm" className="gap-2 text-xs">
                            <Link href="/?force=true">
                                <Users className="h-3.5 w-3.5" /> Switch Profile / View Splash Screen
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Data & Storage Management</CardTitle>
                    <CardDescription>View, backup, export, or switch your application database and library files.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                    {/* Application Database File */}
                    <div className="rounded-lg border bg-muted/40 p-3.5 flex flex-col gap-2">
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-col overflow-hidden">
                                <div className="flex items-center gap-1.5">
                                    <Database className="h-3.5 w-3.5 text-primary shrink-0" />
                                    <span className="text-xs font-semibold text-foreground">Application Database (app_database.json)</span>
                                </div>
                                <span className="text-xs text-muted-foreground mt-0.5">
                                    Stores user name, base64 profile photo, preferences, and future attached files.
                                </span>
                                <span className="text-xs text-muted-foreground font-mono truncate mt-1 bg-background/60 p-1.5 rounded border" title={appDatabasePath || "app_database.json"}>
                                    {appDatabasePath || "app_database.json"}
                                </span>
                            </div>
                            <Button 
                                variant="secondary" 
                                size="sm" 
                                onClick={openDatabaseFolder} 
                                className="shrink-0 gap-1.5 text-xs self-start mt-0.5"
                            >
                                <FolderOpen className="h-3.5 w-3.5" /> Open / Backup
                            </Button>
                        </div>
                    </div>

                    {/* Book Library File */}
                    {dataPath && (
                      <div className="rounded-lg border bg-muted/40 p-3.5 flex flex-col gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-col overflow-hidden">
                            <div className="flex items-center gap-1.5">
                              <BookOpen className="h-3.5 w-3.5 text-primary shrink-0" />
                              <span className="text-xs font-semibold text-foreground">Books Library File (books.json)</span>
                            </div>
                            <span className="text-xs text-muted-foreground mt-0.5">
                              Active book catalog, ratings, tags, and reviews.
                            </span>
                            <span className="text-xs text-muted-foreground font-mono truncate mt-1 bg-background/60 p-1.5 rounded border" title={dataPath}>
                              {dataPath}
                            </span>
                          </div>
                          <Button variant="secondary" size="sm" onClick={openDataFolder} className="shrink-0 gap-1.5 text-xs self-start mt-0.5">
                            <FolderOpen className="h-3.5 w-3.5" /> Open Folder
                          </Button>
                        </div>
                      </div>
                    )}

                    <Button variant="secondary" className="w-full gap-2" onClick={switchLibraryFile}>
                        <FolderSync className="h-4 w-4" /> Switch / Open Another Library File
                    </Button>
                    <div className="flex flex-col gap-4 sm:flex-row">
                      <Button variant="outline" className="w-full" onClick={handleExport}>
                          <Download className="mr-2 h-4 w-4" /> Export Books
                      </Button>
                      <Button variant="outline" className="w-full" onClick={handleImportClick}>
                          <Upload className="mr-2 h-4 w-4" /> Import Books via File
                      </Button>
                      <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        accept=".json"
                        onChange={handleFileChange}
                      />
                    </div>
                    <Button variant="destructive" className="w-full" onClick={findDuplicates} disabled={isProcessingDuplicates}>
                        {isProcessingDuplicates ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                        Remove Duplicate Books
                    </Button>
                </CardContent>
            </Card>
        </div>
      </div>

      <AlertDialog open={duplicatesToDelete.length > 0} onOpenChange={(isOpen) => !isOpen && setDuplicatesToDelete([])}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Duplicate Removal</AlertDialogTitle>
            <AlertDialogDescription>
              We found {duplicatesToDelete.length} duplicate book entries. We will keep the most complete entry for each book.
              <ScrollArea className="h-32 mt-2 rounded-md border p-2">
                <ul className="list-disc pl-5 text-sm">
                    {Array.from(new Set(duplicatesToDelete.map(d => d.title))).map(title => <li key={title}>{title}</li>)}
                </ul>
              </ScrollArea>
               Are you sure you want to permanently remove the redundant entries?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDuplicatesToDelete([])} disabled={isProcessingDuplicates}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDeleteDuplicates} disabled={isProcessingDuplicates} className="bg-destructive hover:bg-destructive/90">
              {isProcessingDuplicates ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
              Yes, Remove Duplicates
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AuthenticatedLayout>
  );
}
