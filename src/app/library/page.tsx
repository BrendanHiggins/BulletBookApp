
"use client";

import * as React from "react";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  SortingState,
  Row,
  CellContext,
} from "@tanstack/react-table";

import { AuthenticatedLayout } from "@/components/layout/authenticated-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PlusCircle, Search, Star, ChevronDown, X, ChevronsDownUp, ChevronsUpDown, Library, LayoutDashboard, Loader2, CheckCircle2, XCircle, BookmarkCheck, StarHalf, Trophy, ArrowUp, ArrowDown, BookOpen } from "lucide-react";
import { BookDetailModal } from "@/components/book-detail-modal";
import type { Book } from "@/types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { BookLoader } from "@/components/ui/book-loader";
import { useSettings } from "@/context/settings-provider";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useBooks } from "@/hooks/use-books";
import { Skeleton } from "@/components/ui/skeleton";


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

const renderStars = (rating: number, allowHalfStars: boolean) => {
    const fullStars = Math.floor(rating);
    const halfStar = allowHalfStars && rating % 1 !== 0;
    const emptyStars = 5 - fullStars - (halfStar ? 1 : 0);
    const color = getRatingColor(rating);

    return (
        <div className="flex items-center">
            {Array.from({ length: fullStars }, (_, i) => (
                <Star key={`full-${i}`} className={cn("w-4 h-4", color)} />
            ))}
            {halfStar && <StarHalf key="half" className={cn("w-4 h-4", color)} />}
            {Array.from({ length: emptyStars }, (_, i) => (
                <Star key={`empty-${i}`} className="w-4 h-4 text-gray-600" />
            ))}
        </div>
    );
};

const renderSpice = (info: CellContext<Book, unknown>) => {
    const rating = info.getValue() as number;
    if (!rating) return <span className="text-muted-foreground text-xs">No Spice</span>;
    return (
        <div className="flex items-center">
            {Array.from({ length: 5 }, (_, i) => (
            <svg key={i} xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={cn("w-4 h-4", i < rating ? getSpiceColor(rating) : 'text-gray-600')}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.362 5.214A8.252 8.252 0 0 1 12 21 8.25 8.25 0 0 1 6.038 7.047 8.287 8.287 0 0 0 9 9.601a8.983 8.983 0 0 1 3.361-6.867 8.21 8.21 0 0 0 3 2.48Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 18a3.75 3.75 0 0 0 .495-7.468 5.99 5.99 0 0 0-1.925 3.547 5.975 5.975 0 0 1-2.133-1.001A3.75 3.75 0 0 0 12 18Z" />
            </svg>
            ))}
        </div>
    );
};

const isEntryComplete = (book: Book): boolean => {
    if (book.status !== 'Finished') return false;
    
    return !!book.pages && book.pages > 0 &&
           !!book.finishYear && book.finishYear > 0 &&
           !!book.rating && book.rating > 0 &&
           !!book.review && book.review.trim() !== '' &&
           !!book.format;
};

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function LibraryPage() {
  const { books, saveBook, deleteBook, loading } = useBooks();
  const { showSpiceRating, showRomanceTropes, displayPages, displayFormat, useSeriesHeaders, displayEntryCompleteness, trackFinishedMonth, allowHalfStars } = useSettings();

  return (
    <AuthenticatedLayout>
      <BookLibrary
        books={books}
        loading={loading}
        saveBook={saveBook}
        deleteBook={deleteBook}
        showSpiceRating={showSpiceRating}
        showRomanceTropes={showRomanceTropes}
        displayPages={displayPages}
        displayFormat={displayFormat}
        useSeriesHeaders={useSeriesHeaders}
        displayEntryCompleteness={displayEntryCompleteness}
        trackFinishedMonth={trackFinishedMonth}
        allowHalfStars={allowHalfStars}
      />
    </AuthenticatedLayout>
  );
}

interface BookLibraryProps {
    books: Book[];
    loading: boolean;
    saveBook?: (book: Book) => Promise<void>;
    deleteBook?: (bookId: string) => Promise<void>;
    showSpiceRating: boolean;
    showRomanceTropes: boolean;
    displayPages: boolean;
    displayFormat: boolean;
    useSeriesHeaders: boolean;
    displayEntryCompleteness: boolean;
    trackFinishedMonth: boolean;
    allowHalfStars: boolean;
}

function BookLibrary({ 
    books, loading, saveBook, deleteBook, 
    showSpiceRating, showRomanceTropes, displayPages, displayFormat, useSeriesHeaders, displayEntryCompleteness,
    trackFinishedMonth, allowHalfStars
}: BookLibraryProps) {
  const { username } = useSettings();
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [selectedBook, setSelectedBook] = React.useState<Book | null>(null);
  const [sorting, setSorting] = React.useState<SortingState>([{ id: 'finishYear', desc: true }]);
  const [expandedSeries, setExpandedSeries] = React.useState<string[]>([]);
  
  const [statusFilters, setStatusFilters] = React.useState<string[]>([]);
  const [genreFilters, setGenreFilters] = React.useState<string[]>([]);
  const [tagFilters, setTagFilters] = React.useState<string[]>([]);
  const [formatFilters, setFormatFilters] = React.useState<string[]>([]);
  const [yearFilters, setYearFilters] = React.useState<string[]>([]);
  const [ratingFilters, setRatingFilters] = React.useState<number[]>([]);
  const [spiceRatingFilters, setSpiceRatingFilters] = React.useState<number[]>([]);
  const [completenessFilter, setCompletenessFilter] = React.useState<string | null>(null);

  const currentUseSeriesHeaders = useSeriesHeaders;


  const seenSeriesRef = React.useRef<Set<string>>(new Set());

  const allSeriesTitles = React.useMemo(() => {
    const seriesTitles = new Set<string>();
    books.forEach(book => {
      if (book.series) {
        seriesTitles.add(book.series);
      }
    });
    return Array.from(seriesTitles);
  }, [books]);

  React.useEffect(() => {
    const newSeries = allSeriesTitles.filter(title => !seenSeriesRef.current.has(title));
    if (newSeries.length > 0) {
      newSeries.forEach(title => seenSeriesRef.current.add(title));
      setExpandedSeries(prev => Array.from(new Set([...prev, ...newSeries])));
    }
  }, [allSeriesTitles]);

  const toggleAllSeries = () => {
    if (expandedSeries.length === allSeriesTitles.length) {
      setExpandedSeries([]);
    } else {
      setExpandedSeries(allSeriesTitles);
    }
  };

  const filterOptions = React.useMemo(() => {
    const genres = new Set<string>();
    const tags = new Set<string>();
    const formats = new Set<string>();
    const years = new Set<string>();

    books.forEach(book => {
      book.genre.forEach(g => genres.add(g));
      book.tags?.forEach(t => tags.add(t));
      if (book.format) formats.add(book.format);
      if (book.finishYear && book.status === 'Finished') {
        years.add(book.finishYear.toString());
      }
    });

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
  }, [books]);

  const handleFilterChange = (setter: React.Dispatch<React.SetStateAction<string[]>>) => (item: string) => {
    setter(prev => prev.includes(item) ? prev.filter(f => f !== item) : [...prev, item]);
  };
  
  const handleNumericFilterChange = (setter: React.Dispatch<React.SetStateAction<number[]>>) => (item: number) => {
    setter(prev => prev.includes(item) ? prev.filter(f => f !== item) : [...prev, item]);
  };

  const handleCompletenessFilterChange = (item: string) => {
    setCompletenessFilter(prev => prev === item ? null : item);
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
  }
  
  const activeFilterCount = [statusFilters, genreFilters, tagFilters, formatFilters, yearFilters, ratingFilters, spiceRatingFilters].reduce((count, arr) => count + arr.length, 0) + (searchTerm ? 1 : 0) + (completenessFilter ? 1 : 0);


  const handleRowClick = (book: Book) => {
    if (book.isSeries) return;
    setSelectedBook(book);
    setIsModalOpen(true);
  };

  const handleAddBook = () => {
    setSelectedBook(null);
    setIsModalOpen(true);
  };

  const handleSaveBook = async (book: Book) => {
    if (saveBook) {
      await saveBook(book);
      setSelectedBook(null);
      setIsModalOpen(false);
    }
  };

  const handleDeleteBook = async (bookId: string) => {
    if (deleteBook) {
        await deleteBook(bookId);
        setIsModalOpen(false);
        setSelectedBook(null);
    }
  }

  const toggleSeries = (seriesTitle: string) => {
    setExpandedSeries(prev => 
        prev.includes(seriesTitle) 
        ? prev.filter(t => t !== seriesTitle) 
        : [...prev, seriesTitle]
    );
  };

  const getRowStyle = (item: Book) => {
    if (item.category === 'Fiction') return { borderLeft: '4px solid hsl(var(--primary))' };
    if (item.category === 'Non-Fiction') return { borderLeft: '4px solid hsl(var(--accent))' };
    return { borderLeft: '4px solid hsl(var(--muted))' };
  };

  const { processedData, filteredBookCount } = React.useMemo(() => {
    const lowerSearch = searchTerm.toLowerCase();
    const filteredBooks = books.filter(book => {
        const textMatch = searchTerm ? 
            book.title.toLowerCase().includes(lowerSearch) ||
            book.author.toLowerCase().includes(lowerSearch) ||
            book.series?.toLowerCase().includes(lowerSearch) ||
            book.tags?.some(t => t.toLowerCase().includes(lowerSearch)) ||
            book.subGenres?.some(sg => sg.toLowerCase().includes(lowerSearch))
            : true;
            
        const statusMatch = statusFilters.length > 0 ? statusFilters.includes(book.status) : true;
        const genreMatch = genreFilters.length > 0 ? book.genre.some(g => genreFilters.includes(g)) : true;
        const tagMatch = tagFilters.length > 0 ? book.tags?.some(t => tagFilters.includes(t)) : true;
        const formatMatch = formatFilters.length > 0 ? formatFilters.includes(book.format!) : true;
        
        const yearMatch = yearFilters.length > 0 
            ? yearFilters.some(filter => {
                if (filter === "N/A") return book.status !== 'Finished' || !book.finishYear;
                return book.status === 'Finished' && !!book.finishYear && filter === book.finishYear.toString();
              })
            : true;

        const ratingMatch = ratingFilters.length > 0 ? ratingFilters.includes(Math.ceil(book.rating!)) : true;
        const spiceRatingMatch = spiceRatingFilters.length > 0 ? spiceRatingFilters.includes(book.spiceRating!) : true;
        
        const completenessMatch = (() => {
            if (!completenessFilter) return true;
            if (book.status !== 'Finished') return false;
            const isComplete = isEntryComplete(book);
            if (completenessFilter === 'Complete') return isComplete;
            if (completenessFilter === 'Incomplete') return !isComplete;
            return true;
        })();

        return textMatch && statusMatch && genreMatch && tagMatch && formatMatch && yearMatch && ratingMatch && spiceRatingMatch && completenessMatch;
    });

    if (!currentUseSeriesHeaders) {
        return {
            processedData: filteredBooks.map(b => ({ ...b, subRows: undefined, isSeries: false })),
            filteredBookCount: filteredBooks.length
        };
    }

    const seriesBooks: { [key: string]: Book[] } = {};
    const standaloneBooks: Book[] = [];

    filteredBooks.forEach((book) => {
        if (book.series) {
          if (!seriesBooks[book.series]) {
            seriesBooks[book.series] = [];
          }
          seriesBooks[book.series].push(book);
        } else {
          standaloneBooks.push(book);
        }
    });

    const seriesRows: Book[] = Object.values(seriesBooks).map((series) => {
      series.sort((a, b) => (a.seriesOrder || 0) - (b.seriesOrder || 0));
      const finishedCount = series.filter(b => b.status === "Finished").length;
      const totalCount = series.length;
      const ratedBooks = series.filter(b => b.rating);
      const spiceRatedBooks = series.filter(b => b.spiceRating);
      const totalPages = series.reduce((sum, b) => {
        return b.status !== 'TBR' ? sum + (b.pages || 0) : sum;
      }, 0);

      const avgRating = ratedBooks.length > 0
        ? ratedBooks.reduce((sum, b) => sum + (b.rating || 0), 0) / ratedBooks.length
        : 0;

      const avgSpiceRating = spiceRatedBooks.length > 0
        ? spiceRatedBooks.reduce((sum, b) => sum + (b.spiceRating || 0), 0) / spiceRatedBooks.length
        : 0;
      
      const latestFinishedBook = series
        .filter(b => b.status === 'Finished' && b.finishYear)
        .sort((a, b) => {
            const dateA = (a.finishYear! * 100) + (a.finishMonth || 0);
            const dateB = (b.finishYear! * 100) + (b.finishMonth || 0);
            return dateB - dateA;
        })[0];

      return {
        id: `series-${series[0].series}`,
        title: series[0].series!,
        author: series[0].author,
        isSeries: true,
        subRows: series,
        rating: avgRating,
        spiceRating: Math.ceil(avgSpiceRating),
        status: `${finishedCount}/${totalCount} Finished`,
        genre: [],
        category: series[0].category,
        pages: totalPages,
        finishYear: latestFinishedBook?.finishYear,
        finishMonth: latestFinishedBook?.finishMonth,
      };
    });

    return { 
        processedData: [...seriesRows, ...standaloneBooks],
        filteredBookCount: filteredBooks.length
    };
  }, [books, searchTerm, statusFilters, genreFilters, tagFilters, formatFilters, yearFilters, ratingFilters, spiceRatingFilters, currentUseSeriesHeaders, completenessFilter]);
  
  const columns: ColumnDef<Book>[] = React.useMemo(() => {
    let baseColumns: ColumnDef<Book>[] = [
      {
        id: "title",
        accessorKey: "title",
        header: "Title",
        cell: (info) => {
          const { row, table } = info;
          if (row.original.isSeries) {
            const meta = (table?.options?.meta || {}) as any;
            const isExpanded = (meta.expandedSeries || expandedSeries).includes(row.original.title);
            const seriesCount = row.original.subRows?.length || 0;
            return (
              <div className="flex items-center gap-2">
                <button onClick={(e) => { e.stopPropagation(); (meta.toggleSeries || toggleSeries)(row.original.title); }} className="p-1">
                  <ChevronDown className={cn("w-4 h-4 transition-transform", isExpanded && "rotate-180")} />
                </button>
                <span className="font-bold text-accent">
                  {row.original.title}
                  {seriesCount > 1 && (
                    <span className="ml-1.5 text-xs font-normal text-muted-foreground">({seriesCount})</span>
                  )}
                </span>
              </div>
            );
          }
          if (row.original.series && currentUseSeriesHeaders) {
            return `#${row.original.seriesOrder}: ${row.original.title}`;
          }
          return row.original.title;
        },
      },
      {
        id: "author",
        accessorKey: "author",
        header: "Author",
        cell: ({ row }) => row.original.author,
      },
    ];

    if (!currentUseSeriesHeaders) {
        baseColumns.push({
            id: 'series',
            header: 'Series',
            accessorKey: 'series',
            cell: ({ row }) => row.original.series ? `${row.original.series} #${row.original.seriesOrder}` : 'N/A'
        });
    }

    baseColumns.push({
        id: "rating",
        accessorKey: "rating",
        header: "Rating",
        cell: (info) => {
            const rating = info.getValue() as number;
            if (!rating) return <span className="text-muted-foreground text-xs">Unrated</span>;
            return renderStars(rating, allowHalfStars);
        },
    });

    if (showSpiceRating) {
      baseColumns.push({
        id: "spiceRating",
        accessorKey: "spiceRating",
        header: "Spice",
        cell: renderSpice,
      });
    }

    baseColumns.push(
      {
        id: "status",
        accessorKey: "status",
        header: "Status",
        cell: (info) => {
          const { row } = info;
          const status = info.getValue() as string;
          if(row.original.isSeries) {
             return <Badge variant="secondary">{status}</Badge>;
          }
          const statusColors: { [key: string]: string } = {
              "Finished": "bg-green-500/20 text-green-400 border-green-500/30",
              "Reading": "bg-blue-500/20 text-blue-400 border-blue-500/30",
              "TBR": "bg-purple-500/20 text-purple-400 border-purple-500/30",
              "DNF": "bg-red-500/20 text-red-400 border-red-500/30",
          };
          return <Badge variant="outline" className={cn("w-fit", statusColors[status])}>{status}</Badge>;
        },
      },
      {
        id: "genre",
        accessorKey: "genre",
        header: "Genres",
        cell: (info) => {
            const { row } = info;
            if (row.original.isSeries) return null;
            const genres = info.getValue() as string[] || [];
            const subGenres = row.original.subGenres || [];
            return (
                <div className="flex flex-col gap-1 items-start">
                    <div className="flex flex-wrap gap-1">
                        {genres.map(g => {
                            const meta = (info.table?.options?.meta || {}) as any;
                            const isSelected = (meta.genreFilters || genreFilters).includes(g);
                            return (
                                <Badge 
                                    variant="outline" 
                                    className={cn("bg-blue-500/20 text-blue-400 border-blue-500/30 cursor-pointer hover:bg-blue-500/30", isSelected && "ring-1 ring-blue-400")} 
                                    key={g}
                                    onClick={(e) => { e.stopPropagation(); (meta.toggleGenreFilter || handleFilterChange(setGenreFilters))(g); }}
                                >
                                    {g}
                                </Badge>
                            );
                        })}
                    </div>
                    <div className="flex flex-wrap gap-1">
                        {subGenres.map(sg => <Badge variant="outline" className="bg-sky-500/10 text-sky-300 border-sky-500/20" key={sg}>{sg}</Badge>)}
                    </div>
                </div>
            )
        }
      },
      {
        id: "tags",
        accessorKey: "tags",
        header: "Tags",
        cell: (info) => {
            const { row } = info;
            if (row.original.isSeries) return null;
            const tags = info.getValue() as string[] || [];
            return (
                <div className="flex flex-wrap gap-1 items-start">
                    {tags.map(t => {
                        const meta = (info.table?.options?.meta || {}) as any;
                        const isSelected = (meta.tagFilters || tagFilters).includes(t);
                        return (
                            <Badge 
                                key={t} 
                                variant="outline" 
                                className={cn("bg-violet-500/20 text-violet-200 border-violet-500/30 cursor-pointer hover:bg-violet-500/30", isSelected && "ring-1 ring-violet-300")}
                                onClick={(e) => { e.stopPropagation(); (meta.toggleTagFilter || handleFilterChange(setTagFilters))(t); }}
                            >
                                {t}
                            </Badge>
                        );
                    })}
                </div>
            )
        }
      });
    
    if (showRomanceTropes) {
        baseColumns.push({
            id: "romanceTropes",
            accessorKey: "romanceTropes",
            header: "Tropes",
            cell: (info) => {
                const { row } = info;
                if (row.original.isSeries) return null;
                const tropes = info.getValue() as string[] || [];
                return <div className="flex flex-wrap gap-1 items-start">{tropes.map(t => <Badge key={t} variant="outline" className="bg-pink-500/20 text-pink-300 border-pink-500/30">{t}</Badge>)}</div>
            }
        });
    }

    if (displayPages) {
       baseColumns.push({
            id: "pages",
            accessorKey: "pages",
            header: "Pages",
            cell: (info) => {
              const { row } = info;
              const pages = info.getValue() as number;
              if (row.original.isSeries) {
                return pages > 0 ? pages.toLocaleString() : null;
              }
              if (row.original.status === 'TBR') {
                return "N/A";
              }
              return pages > 0 ? pages.toLocaleString() : "N/A";
            },
        });
    }

    if (displayFormat) {
        baseColumns.push({
            id: "format",
            accessorKey: "format",
            header: "Format",
            cell: (info) => {
                const { row } = info;
                if (row.original.isSeries) return null;
                const format = info.getValue() as Book["format"];
                const formatColors: { [key: string]: string } = {
                    "Physical": "bg-sky-500/20 text-sky-400 border-sky-500/30",
                    "E-book": "bg-amber-500/20 text-amber-400 border-amber-500/30",
                    "Audiobook": "bg-lime-500/20 text-lime-400 border-lime-500/30",
                };
                if (!format) return null;
                return <Badge variant="outline" className={cn("w-fit", formatColors[format])}>{format}</Badge>;
            },
        });
    }
    
    if (displayEntryCompleteness) {
        baseColumns.push({
            id: 'entryCompleteness',
            header: 'Entry Completed',
            accessorFn: (row) => isEntryComplete(row),
            cell: ({ row }) => {
                if (row.original.isSeries || row.original.status !== 'Finished') {
                    return null;
                }
                const isComplete = isEntryComplete(row.original);
                return (
                    <div className="flex items-center justify-center w-full">
                        {isComplete ? (
                            <CheckCircle2 className="h-5 w-5 text-green-500" />
                        ) : (
                            <XCircle className="h-5 w-5 text-red-500" />
                        )}
                    </div>
                );
            }
        });
    }

    baseColumns.push({
        id: "finishYear",
        accessorKey: "finishYear",
        header: "Finished",
        cell: (info) => {
            const { row } = info;
            const finishYear = info.getValue() as number;
            const finishMonth = row.original.finishMonth;

            if (row.original.isSeries) {
                if (!finishYear) return null;
                 if (trackFinishedMonth && finishMonth) {
                    return `${months[finishMonth - 1]}-${finishYear}`;
                }
                return finishYear;
            }
            
            if (row.original.status !== 'Finished') {
              return 'N/A';
            }

            if (!finishYear) return "N/A";

            if (trackFinishedMonth && finishMonth) {
                return `${months[finishMonth - 1]}-${finishYear}`;
            }

            return finishYear;
        },
    });
    
    return baseColumns;

  }, [showSpiceRating, showRomanceTropes, displayPages, displayFormat, currentUseSeriesHeaders, displayEntryCompleteness, trackFinishedMonth, allowHalfStars]);



  React.useEffect(() => {
    const handleAdd = () => {
      setSelectedBook(null);
      setIsModalOpen(true);
    };
    const handleSearch = () => {
      searchInputRef.current?.focus();
    };

    window.addEventListener("bulletbook:add-book", handleAdd);
    window.addEventListener("bulletbook:focus-search", handleSearch);

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("add") === "true") {
        handleAdd();
      }
      if (params.get("search") === "true") {
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
    }

    return () => {
      window.removeEventListener("bulletbook:add-book", handleAdd);
      window.removeEventListener("bulletbook:focus-search", handleSearch);
    };
  }, []);

  const table = useReactTable({
    data: processedData,
    columns,
    state: {
      sorting,
    },
    meta: {
      expandedSeries,
      toggleSeries,
      genreFilters,
      toggleGenreFilter: handleFilterChange(setGenreFilters),
      tagFilters,
      toggleTagFilter: handleFilterChange(setTagFilters),
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getRowId: (row) => row.id,
  });

  return (
    <>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex-1">
                <div className="flex items-center gap-4">
                  <h1 className="font-headline text-3xl font-bold tracking-tight">
                    {username && username.trim() ? `${username.trim()}'s Library` : "My Book Library"}
                  </h1>
                </div>
                <p className="text-muted-foreground text-sm">
                  Your personal, private desktop book collection · {filteredBookCount === books.length ? `${books.length} books` : `Showing ${filteredBookCount} of ${books.length} books`}
                </p>
            </div>
            
            <Button onClick={handleAddBook} className="gap-2 shrink-0">
                <PlusCircle className="h-4 w-4" />
                <span>Add New Book</span>
                <kbd className="hidden sm:inline-block text-[10px] bg-primary-foreground/20 text-primary-foreground px-1.5 py-0.5 rounded font-mono">Ctrl+N</kbd>
            </Button>
        </div>

        <div className="flex flex-col gap-4 rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                ref={searchInputRef}
                placeholder="Search by title, author, series, tag, or sub-genre... (Press / to search)"
                className="pl-9 pr-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded"
                  title="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">Rating {ratingFilters.length > 0 && `(${ratingFilters.length})`}</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-[300px] overflow-y-auto">
                  <DropdownMenuLabel>Filter by Rating</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {filterOptions.ratings.map(rating => (
                    <DropdownMenuCheckboxItem key={rating} checked={ratingFilters.includes(rating)} onCheckedChange={() => handleNumericFilterChange(setRatingFilters)(rating)}>
                      <div className="flex items-center gap-2">{renderStars(rating, false)} ({rating})</div>
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {showSpiceRating && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">Spice {spiceRatingFilters.length > 0 && `(${spiceRatingFilters.length})`}</Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="max-h-[300px] overflow-y-auto">
                    <DropdownMenuLabel>Filter by Spice Rating</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {filterOptions.spiceRatings.map(rating => (
                      <DropdownMenuCheckboxItem key={rating} checked={spiceRatingFilters.includes(rating)} onCheckedChange={() => handleNumericFilterChange(setSpiceRatingFilters)(rating)}>
                        <div className="flex items-center gap-2">{renderSpice({ getValue: () => rating } as any)} ({rating})</div>
                      </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">Status {statusFilters.length > 0 && `(${statusFilters.length})`}</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-[300px] overflow-y-auto">
                  <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {filterOptions.statuses.map(status => (
                    <DropdownMenuCheckboxItem key={status} checked={statusFilters.includes(status)} onCheckedChange={() => handleFilterChange(setStatusFilters)(status)}>
                      {status}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">Genre {genreFilters.length > 0 && `(${genreFilters.length})`}</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-[300px] overflow-y-auto">
                  <DropdownMenuLabel>Filter by Genre</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {filterOptions.genres.map(genre => (
                    <DropdownMenuCheckboxItem key={genre} checked={genreFilters.includes(genre)} onCheckedChange={() => handleFilterChange(setGenreFilters)(genre)}>
                      {genre}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">Tags {tagFilters.length > 0 && `(${tagFilters.length})`}</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-[300px] overflow-y-auto">
                  <DropdownMenuLabel>Filter by Tag</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {filterOptions.tags.map(tag => (
                    <DropdownMenuCheckboxItem key={tag} checked={tagFilters.includes(tag)} onCheckedChange={() => handleFilterChange(setTagFilters)(tag)}>
                      {tag}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {displayFormat && <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">Format {formatFilters.length > 0 && `(${formatFilters.length})`}</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-[300px] overflow-y-auto">
                  <DropdownMenuLabel>Filter by Format</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {filterOptions.formats.map(format => (
                    <DropdownMenuCheckboxItem key={format} checked={formatFilters.includes(format)} onCheckedChange={() => handleFilterChange(setFormatFilters)(format)}>
                      {format}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>}
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">Year {yearFilters.length > 0 && `(${yearFilters.length})`}</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-[300px] overflow-y-auto">
                  <DropdownMenuLabel>Filter by Year Finished</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {filterOptions.years.map(year => (
                    <DropdownMenuCheckboxItem key={year} checked={yearFilters.includes(year)} onCheckedChange={() => handleFilterChange(setYearFilters)(year)}>
                      {year}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              
              {displayEntryCompleteness && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">Entry Completed {completenessFilter && `(${completenessFilter})`}</Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="max-h-[300px] overflow-y-auto">
                    <DropdownMenuLabel>Filter by Entry Completed</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {filterOptions.completeness.map(item => (
                      <DropdownMenuCheckboxItem key={item} checked={completenessFilter === item} onCheckedChange={() => handleCompletenessFilterChange(item)}>
                        {item}
                      </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              {activeFilterCount > 0 && (
                <Button variant="ghost" onClick={clearFilters}>
                  <X className="mr-2 h-4 w-4" />
                  Clear Filters ({activeFilterCount})
                </Button>
              )}
            </div>
            {currentUseSeriesHeaders && <Button variant="outline" onClick={toggleAllSeries}>
                {expandedSeries.length === allSeriesTitles.length ? <ChevronsDownUp className="mr-2 h-4 w-4" /> : <ChevronsUpDown className="mr-2 h-4 w-4" />}
                {expandedSeries.length === allSeriesTitles.length ? 'Collapse All Series' : 'Expand All Series'}
            </Button>}
          </div>
        </div>

        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const sorted = header.column.getIsSorted();
                    return (
                    <TableHead
                      key={header.id}
                      onClick={header.column.getToggleSortingHandler()}
                      className={cn(
                        header.column.getCanSort() && "cursor-pointer select-none",
                        sorted && "text-foreground font-bold"
                      )}
                    >
                      {header.isPlaceholder ? null : (
                        <div className="flex items-center gap-1">
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                          {sorted === "asc" && <ArrowUp className="h-3.5 w-3.5 text-primary shrink-0" />}
                          {sorted === "desc" && <ArrowDown className="h-3.5 w-3.5 text-primary shrink-0" />}
                        </div>
                      )}
                    </TableHead>
                  )})}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                    <TableCell colSpan={columns.length} className="h-32 text-center">
                        <div className="flex justify-center items-center py-4">
                            <BookLoader label="Loading books..." />
                        </div>
                    </TableCell>
                </TableRow>
              ) : table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => {
                  const isExpanded = row.original.isSeries ? expandedSeries.includes(row.original.title) : false;
                  return (
                    <React.Fragment key={row.id}>
                      <TableRow
                        data-state={row.getIsSelected() && "selected"}
                        onClick={() => handleRowClick(row.original)}
                        style={getRowStyle(row.original)}
                        className={cn("cursor-pointer", row.original.isSeries && "bg-muted/50 hover:bg-muted/80 font-semibold")}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id}>
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </TableCell>
                        ))}
                      </TableRow>
                      {row.original.isSeries && isExpanded && row.original.subRows?.map(subRowBook => {
                        const subRowContext = {
                          ...row,
                          original: subRowBook,
                        };
                        return (
                            <TableRow
                                key={subRowBook.id}
                                onClick={() => handleRowClick(subRowBook)}
                                style={getRowStyle(subRowBook)}
                                className="cursor-pointer bg-card hover:bg-muted/30"
                            >
                                {columns.map(column => (
                                    <TableCell key={`${subRowBook.id}-${column.id}`} style={{ paddingLeft: column.id === 'title' ? '2.5rem' : undefined }}>
                                        {flexRender(
                                            (column.cell as any),
                                            { 
                                              table,
                                              column,
                                              row: subRowContext,
                                              getValue: () => (subRowBook as any)[(column as any).accessorKey],
                                              renderValue: () => (subRowBook as any)[(column as any).accessorKey],
                                            }
                                        )}
                                    </TableCell>
                                ))}
                            </TableRow>
                        );
                      })}
                    </React.Fragment>
                  )
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-40 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 py-6">
                      {books.length === 0 ? (
                        <>
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <BookOpen className="h-6 w-6" />
                          </div>
                          <p className="text-sm font-semibold">Your library is empty</p>
                          <p className="text-xs text-muted-foreground">Start logging your reading journey by adding your first book.</p>
                          <Button size="sm" onClick={handleAddBook} className="mt-2 gap-1.5 text-xs">
                            <PlusCircle className="h-3.5 w-3.5" /> Add Your First Book
                          </Button>
                        </>
                      ) : (
                        <>
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                            <Search className="h-6 w-6" />
                          </div>
                          <p className="text-sm font-semibold">No books match your current search or filters</p>
                          {searchTerm && <p className="text-xs text-muted-foreground font-mono">No matches found for &quot;{searchTerm}&quot;</p>}
                          <Button variant="outline" size="sm" onClick={clearFilters} className="mt-2 gap-1.5 text-xs">
                            <X className="h-3.5 w-3.5" /> Clear All Filters
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
        <BookDetailModal
            isOpen={isModalOpen}
            setIsOpen={setIsModalOpen}
            book={selectedBook}
            onSave={handleSaveBook}
            onDelete={handleDeleteBook}
            showSpiceRating={showSpiceRating}
            showRomanceTropes={showRomanceTropes}
            allowHalfStars={allowHalfStars}
        />
    </>
  );
}
