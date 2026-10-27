
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Book } from "@/types";
import { Star, Edit, Trash2, Plus, Minus, Library, Loader2, StarHalf, Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { fictionGenres, nonFictionGenres, romanceTropes, subGenreMapping } from "@/lib/data";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useBooks } from "@/hooks/use-books";
import { useSettings } from "@/context/settings-provider";

const invalidCharRefinement = (val: string) => !/[<>]/.test(val);
const invalidCharMessage = "Input cannot contain '<' or '>' characters.";

const bookSchema = z.object({
  title: z.string().min(1, "Title is required").max(128, "Title cannot exceed 128 characters.").refine(invalidCharRefinement, invalidCharMessage),
  author: z.string().min(1, "Author is required").max(128, "Author cannot exceed 128 characters.").refine(invalidCharRefinement, invalidCharMessage),
  series: z.string().max(128, "Series cannot exceed 128 characters.").refine(invalidCharRefinement, invalidCharMessage).optional(),
  seriesOrder: z.coerce.number().optional(),
  category: z.enum(["Fiction", "Non-Fiction"]),
  genre: z.array(z.string()).min(1, "At least one genre is required"),
  subGenres: z.array(z.string()).optional(),
  tags: z.string().max(128, "Tags cannot exceed 128 characters.").refine(invalidCharRefinement, invalidCharMessage).optional(),
  romanceTropes: z.array(z.string()).optional(),
  status: z.enum(["TBR", "Reading", "Finished", "DNF"]),
  format: z.enum(["Physical", "E-book", "Audiobook"]).optional(),
  pages: z.coerce.number().optional(),
  finishYear: z.coerce.number().optional(),
  finishMonth: z.coerce.number().optional(),
  rating: z.coerce.number().min(0).max(5).optional(),
  spiceRating: z.coerce.number().min(0).max(5).optional(),
  review: z.string().max(5000, "Review cannot exceed 5000 characters.").refine(invalidCharRefinement, invalidCharMessage).optional(),
}).refine(data => {
    if (data.status !== 'TBR') {
        return data.pages !== undefined && data.pages > 0;
    }
    return true;
}, {
    message: "Pages must be greater than 0",
    path: ["pages"],
}).refine(data => {
    if (data.status !== 'TBR') {
        return !!data.format;
    }
    return true;
}, {
    message: "Format is required",
    path: ["format"],
}).refine(data => {
    if (data.status === 'Finished') {
        const currentYear = new Date().getFullYear();
        return !!data.finishYear && data.finishYear >= 1900 && data.finishYear <= currentYear;
    }
    return true;
}, {
    message: "Please enter a valid finish year (1900 - present)",
    path: ["finishYear"],
});


interface BookDetailModalProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  book: Book | null;
  onSave?: (book: Book) => void;
  onDelete?: (bookId: string) => void;
  showSpiceRating: boolean;
  showRomanceTropes: boolean;
  allowHalfStars: boolean;
}

const statusColors: { [key: string]: string } = {
  Finished: "bg-green-500/20 text-green-400 border-green-500/30",
  Reading: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  TBR: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  DNF: "bg-red-500/20 text-red-400 border-red-500/30",
};

const getRatingColor = (rating: number) => {
    if (rating >= 5) return 'text-yellow-200 fill-yellow-200';
    if (rating >= 4) return 'text-amber-400 fill-amber-400';
    if (rating >= 3) return 'text-orange-500 fill-orange-500';
    if (rating >= 2) return 'text-red-500 fill-red-500';
    if (rating >= 1) return 'text-red-700 fill-red-700';
    return 'text-gray-600';
};

const getSpiceColor = (rating: number) => {
    if (rating >= 5) return 'text-red-600 fill-red-600';
    if (rating >= 4) return 'text-orange-600 fill-orange-600';
    if (rating >= 3) return 'text-amber-500 fill-amber-500';
    if (rating >= 2) return 'text-yellow-500 fill-yellow-500';
    if (rating >= 1) return 'text-yellow-300 fill-yellow-300';
    return 'text-gray-600';
};

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const renderStars = (rating: number = 0, allowHalfStars: boolean) => {
    const fullStars = Math.floor(rating);
    const halfStar = allowHalfStars && rating % 1 !== 0;
    const emptyStars = 5 - fullStars - (halfStar ? 1 : 0);
    const color = getRatingColor(rating);

    return (
        <div className="flex">
            {Array.from({ length: fullStars }, (_, i) => (
                <Star key={`full-${i}`} className={cn("w-5 h-5", color)} />
            ))}
            {halfStar && <StarHalf key="half" className={cn("w-5 h-5", color)} />}
            {Array.from({ length: emptyStars }, (_, i) => (
                <Star key={`empty-${i}`} className="w-5 h-5 text-gray-600" />
            ))}
        </div>
    );
};

const renderSpice = (rating: number = 0) => {
    return Array.from({ length: 5 }, (_, i) => (
       <svg key={i} xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={cn("w-5 h-5", i < rating ? getSpiceColor(rating) : 'text-gray-600')}>
         <path strokeLinecap="round" strokeLinejoin="round" d="M15.362 5.214A8.252 8.252 0 0 1 12 21 8.25 8.25 0 0 1 6.038 7.047 8.287 8.287 0 0 0 9 9.601a8.983 8.983 0 0 1 3.361-6.867 8.21 8.21 0 0 0 3 2.48Z" />
         <path strokeLinecap="round" strokeLinejoin="round" d="M12 18a3.75 3.75 0 0 0 .495-7.468 5.99 5.99 0 0 0-1.925 3.547 5.975 5.975 0 0 1-2.133-1.001A3.75 3.75 0 0 0 12 18Z" />
       </svg>
    ));
};


export function BookDetailModal({ isOpen, setIsOpen, book, onSave, onDelete, showSpiceRating, showRomanceTropes, allowHalfStars }: BookDetailModalProps) {
  const [isEditMode, setIsEditMode] = useState(false);
  const { toast } = useToast();
  const { trackFinishedMonth } = useSettings();

  const form = useForm<z.infer<typeof bookSchema>>({
    resolver: zodResolver(bookSchema),
    defaultValues: {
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
      format: undefined,
      pages: 0,
      finishYear: new Date().getFullYear(),
      finishMonth: new Date().getMonth() + 1,
      rating: 0,
      spiceRating: 0,
      review: "",
    },
  });

  const status = form.watch("status");
  const category = form.watch("category");
  const selectedGenres = form.watch("genre") || [];
  const reviewValue = form.watch("review") || "";
  const seriesValue = form.watch("series");
  const currentYear = new Date().getFullYear();

  const availableSubGenres = [...new Set(selectedGenres.flatMap(g => subGenreMapping[g] || []))];

  useEffect(() => {
    // When selected genres change, filter out sub-genres that are no longer relevant
    const currentSubGenres = form.getValues("subGenres") || [];
    const relevantSubGenres = currentSubGenres.filter(sg => availableSubGenres.includes(sg));
    if (relevantSubGenres.length !== currentSubGenres.length) {
      form.setValue("subGenres", relevantSubGenres);
    }
  }, [selectedGenres.join(','), form]);


  useEffect(() => {
    if (isOpen) {
      if (book) {
        form.reset({
          ...book,
          status: (["TBR", "Reading", "Finished", "DNF"].includes(book.status as any) ? book.status : "TBR") as "TBR" | "Reading" | "Finished" | "DNF",
          title: book.title.trim(),
          author: book.author.trim(),
          series: book.series ? book.series.trim() : "",
          tags: book.tags?.join(", ") || "",
          romanceTropes: book.romanceTropes || [],
          subGenres: book.subGenres || [],
          rating: book.rating || 0,
          spiceRating: book.spiceRating || 0,
          seriesOrder: book.seriesOrder || 0,
          finishYear: book.finishYear || 0,
          finishMonth: book.finishMonth || 0,
          pages: book.pages || 0,
        });
        setIsEditMode(false);
      } else {
        form.reset({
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
          format: undefined,
          pages: 0,
          finishYear: currentYear,
          finishMonth: new Date().getMonth() + 1,
          rating: 0,
          spiceRating: 0,
          review: "",
        });
        setIsEditMode(true);
      }
    }
  }, [book, form, isOpen, currentYear]);
  
  const handleCloneBook = () => {
    if (!book || !onSave) return;
    const clonedBook: Book = {
      ...book,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      title: `${book.title} (Copy)`,
      status: "TBR",
      finishYear: undefined,
      finishMonth: undefined,
      rating: 0,
      spiceRating: 0,
      review: "",
    };
    onSave(clonedBook);
    toast({
      title: "Book Cloned",
      description: `Created a copy of "${book.title}" in your TBR list.`,
    });
  };


  const onSubmit = (data: z.infer<typeof bookSchema>) => {
    if (!onSave) return;
    const tagsArray = data.tags ? data.tags.split(",").map(t => t.trim()).filter(t => t) : [];
    
    onSave({
      ...data,
      title: data.title.trim(),
      author: data.author.trim(),
      series: data.series ? data.series.trim() : "",
      id: book?.id || String(Date.now()),
      tags: tagsArray,
      romanceTropes: data.romanceTropes,
      subGenres: data.subGenres,
      finishYear: data.finishYear || undefined,
      finishMonth: data.finishMonth || undefined,
      pages: data.pages || undefined,
    });
    setIsEditMode(false);
  };
  

  if (!isOpen) return null;
  
  const currentBookData = book || form.getValues();
  const finalIsEditMode = isEditMode;
  const showFullDetails = book?.status === 'Finished' || book?.status === 'DNF';

  const handleRatingClick = (currentValue: number, starValue: number, allowHalf: boolean) => {
    if (allowHalf) {
      if (currentValue === starValue) {
        return starValue - 0.5;
      }
      if (currentValue === starValue - 0.5) {
        return starValue - 1;
      }
      return starValue;
    } else {
      return currentValue === starValue ? starValue - 1 : starValue;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
        if(!open) {
            setIsEditMode(false);
        }
        setIsOpen(open);
    }}>
      <DialogContent className="max-w-2xl">
        {!finalIsEditMode && book ? (
          // VIEW MODE
          <>
            <DialogHeader>
              <DialogTitle className="font-headline text-2xl">{book.title}</DialogTitle>
               {book.series && <DialogDescription>{book.series} #{book.seriesOrder}</DialogDescription>}
              <DialogDescription>{book.author}</DialogDescription>
               <div className="flex justify-center items-center flex-wrap gap-2 pt-2">
                 <Badge variant="outline" className={`${statusColors[book.status]} w-fit`}>{book.status}</Badge>
                 {book.genre.map(g => <Badge variant="secondary" key={g}>{g}</Badge>)}
                 {book.subGenres?.map(sg => <Badge variant="outline" className="bg-sky-500/10 text-sky-300 border-sky-500/20" key={sg}>{sg}</Badge>)}
                 {book.tags?.map(t => <Badge variant="outline" key={t}>{t}</Badge>)}
                 {showRomanceTropes && book.romanceTropes?.map(t => <Badge variant="outline" key={t} className="bg-pink-500/20 text-pink-300 border-pink-500/30">{t}</Badge>)}
               </div>
            </DialogHeader>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
              <div className="flex justify-around text-center">
                  {showFullDetails && book.rating ? (
                    <div>
                        {renderStars(book.rating, allowHalfStars)}
                        <p className="text-xs text-muted-foreground">Rating</p>
                    </div>
                  ): null}
                  {showFullDetails && showSpiceRating && book.spiceRating && book.spiceRating > 0 ? (
                      <div>
                          <div className="flex">{renderSpice(book.spiceRating)}</div>
                          <p className="text-xs text-muted-foreground">Spice</p>
                      </div>
                  ): null}
                  {book.pages && book.status !== 'TBR' && <div><p className="font-bold">{book.pages}</p><p className="text-xs text-muted-foreground">Pages</p></div>}
                  {book.format && book.status !== 'TBR' && <div><p className="font-bold">{book.format}</p><p className="text-xs text-muted-foreground">Format</p></div>}
              </div>

              {showFullDetails && book.review && (
                  <div>
                      <h4 className="font-semibold mb-1">Review</h4>
                      <p className="text-sm text-muted-foreground bg-secondary p-3 rounded-md">{book.review}</p>
                  </div>
              )}

              {book.finishYear && book.status === "Finished" && (
                <div className="text-sm">
                  <p><span className="font-semibold">Finished:</span> {book.finishMonth && trackFinishedMonth ? `${months[book.finishMonth - 1]}-` : ''}{book.finishYear}</p>
                </div>
              )}
            </div>
            <DialogFooter className="sm:justify-between flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={handleCloneBook} className="gap-1.5 text-xs">
                <Copy className="h-3.5 w-3.5 text-muted-foreground" /> Clone as New Entry
              </Button>
              <Button type="button" onClick={() => setIsEditMode(true)}>
                <Edit className="mr-2 h-4 w-4" /> Edit
              </Button>
            </DialogFooter>
          </>
        ) : (
          // EDIT/ADD MODE
          <>
            <DialogHeader>
              <DialogTitle className="font-headline">
                {book ? "Edit Book" : "Add New Book"}
              </DialogTitle>
              <DialogDescription>
                {book
                  ? "Update the details of your book."
                  : "Add a new book to your library."}
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <ScrollArea className="h-[60vh] pr-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <FormField name="title" control={form.control} render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Title</FormLabel>
                        <FormControl><Input {...field} maxLength={128} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField name="author" control={form.control} render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Author</FormLabel>
                        <FormControl><Input {...field} maxLength={128} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField name="series" control={form.control} render={({ field }) => (
                      <FormItem>
                        <FormLabel>Series</FormLabel>
                        <FormControl><Input {...field} maxLength={128} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    
                    {seriesValue && (
                      <FormField name="seriesOrder" control={form.control} render={({ field }) => (
                          <FormItem>
                          <FormLabel>Series Order</FormLabel>
                          <FormControl>
                              <div className="flex items-center gap-2">
                              <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  onClick={() => field.onChange(Math.max(0, (field.value || 0) - 1))}
                              >
                                  <Minus className="h-4 w-4" />
                              </Button>
                              <Input
                                  type="number"
                                  {...field}
                                  className="w-16 text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                  min="0"
                                  max="99"
                                  onChange={e => {
                                      const value = parseInt(e.target.value, 10);
                                      if (!isNaN(value) && value >= 0 && value <= 99) {
                                          field.onChange(value);
                                      } else if(e.target.value === "") {
                                          field.onChange(0);
                                      }
                                  }}
                              />
                              <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  onClick={() => field.onChange(Math.min(99, (field.value || 0) + 1))}
                              >
                                  <Plus className="h-4 w-4" />
                              </Button>
                              </div>
                          </FormControl>
                          <FormMessage />
                          </FormItem>
                      )} />
                    )}
                    
                    <div className="md:col-span-2 space-y-4">
                      <FormField name="category" control={form.control} render={({ field }) => (
                          <FormItem>
                            <FormLabel>Category</FormLabel>
                            <Select onValueChange={(value) => {
                                field.onChange(value);
                                form.setValue("genre", []); // Reset genre when category changes
                                form.setValue("subGenres", []);
                            }} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Fiction">Fiction</SelectItem>
                                <SelectItem value="Non-Fiction">Non-Fiction</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />

                      <FormField
                        control={form.control}
                        name="genre"
                        render={() => (
                          <FormItem>
                            <FormLabel>Genre(s)</FormLabel>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 rounded-md border p-2">
                              {(category === "Fiction" ? fictionGenres : nonFictionGenres).map((genre) => (
                                <FormField
                                  key={genre}
                                  control={form.control}
                                  name="genre"
                                  render={({ field }) => (
                                    <FormItem className="flex flex-row items-start space-x-2 space-y-0">
                                      <FormControl>
                                        <Checkbox
                                          checked={field.value?.includes(genre)}
                                          onCheckedChange={(checked) => {
                                            return checked
                                              ? field.onChange([...(field.value || []), genre])
                                              : field.onChange(
                                                  (field.value || []).filter(
                                                    (value) => value !== genre
                                                  )
                                                )
                                          }}
                                        />
                                      </FormControl>
                                      <FormLabel className="font-normal">
                                        {genre}
                                      </FormLabel>
                                    </FormItem>
                                  )}
                                />
                              ))}
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      {availableSubGenres.length > 0 && (
                        <FormField
                            control={form.control}
                            name="subGenres"
                            render={() => (
                            <FormItem>
                                <FormLabel>Sub-Genre(s)</FormLabel>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 rounded-md border p-2">
                                {availableSubGenres.map((subGenre) => (
                                    <FormField
                                    key={subGenre}
                                    control={form.control}
                                    name="subGenres"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-start space-x-2 space-y-0">
                                        <FormControl>
                                            <Checkbox
                                            checked={field.value?.includes(subGenre)}
                                            onCheckedChange={(checked) => {
                                                return checked
                                                ? field.onChange([...(field.value || []), subGenre])
                                                : field.onChange(
                                                    (field.value || []).filter(
                                                        (value) => value !== subGenre
                                                    )
                                                    )
                                            }}
                                            />
                                        </FormControl>
                                        <FormLabel className="font-normal">
                                            {subGenre}
                                        </FormLabel>
                                        </FormItem>
                                    )}
                                    />
                                ))}
                                </div>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                      )}
                      {showRomanceTropes && (
                         <FormField
                            control={form.control}
                            name="romanceTropes"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Romance Trope(s)</FormLabel>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 rounded-md border p-2">
                                {romanceTropes.map((trope) => (
                                    <FormField
                                    key={trope}
                                    control={form.control}
                                    name="romanceTropes"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-start space-x-2 space-y-0">
                                        <FormControl>
                                            <Checkbox
                                            checked={field.value?.includes(trope)}
                                            onCheckedChange={(checked) => {
                                                return checked
                                                ? field.onChange([...(field.value || []), trope])
                                                : field.onChange(
                                                    (field.value || []).filter(
                                                        (value) => value !== trope
                                                    )
                                                    )
                                            }}
                                            />
                                        </FormControl>
                                        <FormLabel className="font-normal">
                                            {trope}
                                        </FormLabel>
                                        </FormItem>
                                    )}
                                    />
                                ))}
                                </div>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                      )}
                      <FormField name="tags" control={form.control} render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tags (comma-separated)</FormLabel>
                            <FormControl><Input {...field} placeholder="bookclub, favorite, etc." maxLength={128} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                    </div>

                    <FormField name="status" control={form.control} render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Status</FormLabel>
                        <Select onValueChange={(value) => {
                          field.onChange(value);
                          if(value === 'Finished' && !form.getValues('finishYear')) {
                            form.setValue('finishYear', currentYear);
                          }
                        }} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="TBR">TBR</SelectItem>
                            <SelectItem value="Reading">Reading</SelectItem>
                            <SelectItem value="Finished">Finished</SelectItem>
                            <SelectItem value="DNF">DNF</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />

                    {status !== 'TBR' && (
                      <>
                        <FormField name="pages" control={form.control} render={({ field }) => (
                          <FormItem><FormLabel>Pages</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        
                        <FormField name="format" control={form.control} render={({ field }) => (
                          <FormItem>
                            <FormLabel>Format</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="Select a format" /></SelectTrigger></FormControl>
                              <SelectContent>
                                <SelectItem value="Physical">Physical</SelectItem>
                                <SelectItem value="E-book">E-book</SelectItem>
                                <SelectItem value="Audiobook">Audiobook</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />

                        {status === "Finished" && (
                          <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                            {trackFinishedMonth && (
                                <FormField name="finishMonth" control={form.control} render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Finish Month</FormLabel>
                                        <Select onValueChange={(value) => field.onChange(parseInt(value, 10))} value={field.value?.toString()}>
                                            <FormControl><SelectTrigger><SelectValue placeholder="Select month"/></SelectTrigger></FormControl>
                                            <SelectContent>
                                                {months.map((month, index) => (
                                                    <SelectItem key={month} value={(index + 1).toString()}>{month}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )} />
                            )}
                            <FormField name="finishYear" control={form.control} render={({ field }) => (
                                <FormItem>
                                <FormLabel>Finish Year</FormLabel>
                                <FormControl>
                                    <div className="flex items-center gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        onClick={() => field.onChange(Math.max(1900, (field.value || currentYear) - 1))}
                                    >
                                        <Minus className="h-4 w-4" />
                                    </Button>
                                    <Input
                                        type="number"
                                        {...field}
                                        value={field.value || ''}
                                        placeholder={String(currentYear)}
                                        min="1900"
                                        max={String(currentYear)}
                                        className="w-24 text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                        onChange={e => {
                                            const raw = e.target.value;
                                            if (raw === "") {
                                                field.onChange(undefined);
                                                return;
                                            }
                                            const value = parseInt(raw, 10);
                                            if (!isNaN(value)) {
                                                field.onChange(value);
                                            }
                                        }}
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        onClick={() => field.onChange(Math.min(currentYear, (field.value || currentYear - 1) + 1))}
                                    >
                                        <Plus className="h-4 w-4" />
                                    </Button>
                                    </div>
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )} />
                          </div>
                        )}

                        <div className="flex gap-4">
                           <FormField
                            control={form.control}
                            name="rating"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Rating</FormLabel>
                                <FormControl>
                                  <div className="flex items-center gap-1">
                                    {Array.from({ length: 5 }, (_, i) => {
                                      const starValue = i + 1;
                                      const isFull = (field.value || 0) >= starValue;
                                      const isHalf = allowHalfStars && (field.value || 0) === starValue - 0.5;
                                      const color = getRatingColor(field.value || 0);

                                      return (
                                        <div 
                                            key={i} 
                                            className="relative cursor-pointer"
                                            onClick={() => field.onChange(handleRatingClick(field.value || 0, starValue, allowHalfStars))}
                                        >
                                            {isHalf ? (
                                                <StarHalf className={cn("w-6 h-6", color)} />
                                            ) : (
                                                <Star className={cn("w-6 h-6", isFull ? color : 'text-gray-600')} />
                                            )}
                                        </div>
                                      );
                                    })}
                                    { (field.value || 0) > 0 && (
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground ml-1"
                                        onClick={() => field.onChange(0)}
                                      >
                                        Clear
                                      </Button>
                                    )}
                                  </div>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />


                          {showSpiceRating && (
                            <FormField
                                control={form.control}
                                name="spiceRating"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Spice</FormLabel>
                                    <FormControl>
                                        <div className="flex items-center gap-1">
                                            {Array.from({ length: 5 }, (_, i) => (
                                                <svg 
                                                    key={i} 
                                                    xmlns="http://www.w3.org/2000/svg" 
                                                    viewBox="0 0 24 24" 
                                                    fill="currentColor" 
                                                    strokeWidth="1.5"
                                                    stroke="currentColor"
                                                    className={cn("w-6 h-6 cursor-pointer", i < (field.value || 0) ? getSpiceColor(field.value || 0) : 'text-gray-600')}
                                                    onClick={() => field.onChange(i + 1 === field.value ? 0 : i + 1)}
                                                >
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.362 5.214A8.252 8.252 0 0 1 12 21 8.25 8.25 0 0 1 6.038 7.047 8.287 8.287 0 0 0 9 9.601a8.983 8.983 0 0 1 3.361-6.867 8.21 8.21 0 0 0 3 2.48Z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 18a3.75 3.75 0 0 0 .495-7.468 5.99 5.99 0 0 0-1.925 3.547 5.975 5.975 0 0 1-2.133-1.001A3.75 3.75 0 0 0 12 18Z" />
                                                </svg>
                                            ))}
                                            { (field.value || 0) > 0 && (
                                              <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground ml-1"
                                                onClick={() => field.onChange(0)}
                                              >
                                                Clear
                                              </Button>
                                            )}
                                        </div>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                          )}
                        </div>
                        
                        <FormField name="review" control={form.control} render={({ field }) => (
                          <FormItem className="md:col-span-2">
                            <FormLabel>Review</FormLabel>
                            <FormControl><Textarea maxLength={5000} {...field} /></FormControl>
                            <div className="text-right text-xs text-muted-foreground">
                              {reviewValue.length} / 5000
                            </div>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </>
                    )}
                  </div>
                </ScrollArea>
                <DialogFooter className="sm:justify-between pt-4">
                  {book && onDelete && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button type="button" variant="destructive">
                          <Trash2 className="mr-2 h-4 w-4" /> Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the
                            entry for <strong>{book.title}</strong>.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => onDelete(book.id)}>
                            Yes, delete book
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                  <div className="flex gap-2">
                    {book && <Button type="button" variant="ghost" onClick={() => setIsEditMode(false)}>Cancel</Button>}
                    <Button type="submit">Save Book</Button>
                  </div>
                </DialogFooter>
              </form>
            </Form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

    