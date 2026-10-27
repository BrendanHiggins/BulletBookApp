
"use client";

import { AuthenticatedLayout } from "@/components/layout/authenticated-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Charts } from "@/components/charts";
import { Book, BookCopy, BookUp, FileText, LayoutDashboard, Library, Trophy } from "lucide-react";
import { useMemo, useState } from "react";
import type { Book as BookType } from "@/types";
import { useBooks } from "@/hooks/use-books";

import { useSettings } from "@/context/settings-provider";

interface ChartData {
  name: string;
  count?: number;
  pages?: number;
  avgRating?: number;
  fill?: string;
}

const processChartData = (books: BookType[], key: keyof BookType, filterFn: (b: BookType) => boolean): ChartData[] => {
  const counts: { [key: string]: number } = {};
  
  books.filter(filterFn).forEach(book => {
    const value = book[key];
    if (Array.isArray(value)) {
      value.forEach(v => {
        if (typeof v === 'string') {
          counts[v] = (counts[v] || 0) + 1;
        }
      });
    } else if (typeof value === 'string') {
      counts[value] = (counts[value] || 0) + 1;
    }
  });

  return Object.entries(counts)
    .sort(([, a], [, b]) => b - a)
    .map(([name, count]) => ({ name, count }));
};

const processCombinedYearlyData = (books: BookType[]): ChartData[] => {
    const yearlyData: { [year: string]: { pages: number; count: number } } = {};
    books
        .filter(b => b.status === "Finished" && b.finishYear)
        .forEach(book => {
            const year = book.finishYear!.toString();
            if (!yearlyData[year]) {
                yearlyData[year] = { pages: 0, count: 0 };
            }
            yearlyData[year].pages += book.pages || 0;
            yearlyData[year].count += 1;
        });

    return Object.entries(yearlyData)
        .map(([year, data]) => ({ name: year, pages: data.pages, count: data.count }))
        .sort((a, b) => Number(a.name) - Number(b.name));
}

const processAvgRatingByGenre = (books: BookType[]): ChartData[] => {
    const finishedBooks = books.filter(b => b.status === "Finished");
    const genreCounts: { [key: string]: number } = {};
    finishedBooks.forEach(book => {
        book.genre.forEach(g => {
            genreCounts[g] = (genreCounts[g] || 0) + 1;
        });
    });

    const top5Genres = Object.entries(genreCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([name]) => name);

    const genreRatings: { [key: string]: { totalRating: number; count: number } } = {};
    finishedBooks.forEach(book => {
        if (book.rating && book.rating > 0) {
            book.genre.forEach(g => {
                if (top5Genres.includes(g)) {
                    if (!genreRatings[g]) {
                        genreRatings[g] = { totalRating: 0, count: 0 };
                    }
                    genreRatings[g].totalRating += book.rating!;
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
        .sort((a, b) => b.avgRating! - a.avgRating!);
};

const processBooksByAuthor = (books: BookType[]): ChartData[] => {
    const authorCounts: { [key: string]: number } = {};
    books.filter(b => b.status === "Finished").forEach(book => {
        authorCounts[book.author] = (authorCounts[book.author] || 0) + 1;
    });

    return Object.entries(authorCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([name, count]) => ({ name, count }));
};


export default function DashboardPage() {
    const { books, loading } = useBooks();

    return (
        <AuthenticatedLayout>
            <MetricsDashboard books={books} loading={loading} />
        </AuthenticatedLayout>
    );
}

interface MetricsDashboardProps {
    books: BookType[];
    loading: boolean;
}

function MetricsDashboard({ books, loading }: MetricsDashboardProps) {
    const { username } = useSettings();
    const displayName = username && username.trim() ? username.trim() : "My";

    const { 
        metrics, genreData, formatData, statusData, combinedYearlyData, 
        avgRatingByGenreData, booksByAuthorData 
    } = useMemo(() => {
        const finishedBooks = books.filter((b) => b.status === "Finished");
        const totalFinished = finishedBooks.length;
        const totalFiction = finishedBooks.filter(
        (b) => b.category === "Fiction"
        ).length;
        const totalNonFiction = finishedBooks.filter(
        (b) => b.category === "Non-Fiction"
        ).length;
        const totalPages = finishedBooks.reduce((sum, b) => sum + (b.pages || 0), 0);
        
        const genreData = processChartData(books, 'genre', b => b.status === "Finished").slice(0, 5);
        const formatData = processChartData(books, 'format', b => b.status === "Finished");
        const statusData = processChartData(books, 'status', () => true);
        const combinedYearlyData = processCombinedYearlyData(books);
        const avgRatingByGenreData = processAvgRatingByGenre(books);
        const booksByAuthorData = processBooksByAuthor(books);


        return { 
            metrics: { totalFinished, totalFiction, totalNonFiction, totalPages },
            genreData,
            formatData,
            statusData,
            combinedYearlyData,
            avgRatingByGenreData,
            booksByAuthorData,
        };
    }, [books]);


  return (
    
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-headline text-3xl font-bold tracking-tight">
            {displayName === "My" ? "My Reading Dashboard" : `${displayName}'s Reading Dashboard`}
          </h1>
          <p className="text-muted-foreground">
            Visualize your reading habits and library statistics.
          </p>
        </div>

        {loading ? (
             <div className="flex justify-center items-center h-64">
                <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-primary"></div>
             </div>
        ) : books.length === 0 ? (
            <Card>
                <CardContent className="pt-6">
                    <p className="text-center text-muted-foreground">No book data available. Add books to your library to see your metrics.</p>
                </CardContent>
            </Card>
        ) : (
        <>
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline text-accent">Overall Finished Metrics</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                    <Card className="border-0 bg-transparent shadow-none">
                        <CardHeader className="flex flex-col items-center justify-center space-y-2 p-4 text-center">
                            <Book className="h-8 w-8 text-muted-foreground" />
                            <CardTitle className="text-sm font-medium uppercase tracking-wider text-muted-foreground">Finished Books</CardTitle>
                        </CardHeader>
                        <CardContent className="p-2 text-center">
                            <div className="text-4xl font-bold text-primary">{metrics.totalFinished}</div>
                        </CardContent>
                    </Card>
                    <Card className="border-0 bg-transparent shadow-none">
                        <CardHeader className="flex flex-col items-center justify-center space-y-2 p-4 text-center">
                            <BookCopy className="h-8 w-8 text-muted-foreground" />
                            <CardTitle className="text-sm font-medium uppercase tracking-wider text-muted-foreground">Finished Fiction</CardTitle>
                        </CardHeader>
                        <CardContent className="p-2 text-center">
                            <div className="text-4xl font-bold text-primary">{metrics.totalFiction}</div>
                        </CardContent>
                    </Card>
                    <Card className="border-0 bg-transparent shadow-none">
                        <CardHeader className="flex flex-col items-center justify-center space-y-2 p-4 text-center">
                            <FileText className="h-8 w-8 text-muted-foreground" />
                            <CardTitle className="text-sm font-medium uppercase tracking-wider text-muted-foreground">Finished Non-Fiction</CardTitle>
                        </CardHeader>
                        <CardContent className="p-2 text-center">
                            <div className="text-4xl font-bold text-primary">{metrics.totalNonFiction}</div>
                        </CardContent>
                    </Card>
                    <Card className="border-0 bg-transparent shadow-none">
                        <CardHeader className="flex flex-col items-center justify-center space-y-2 p-4 text-center">
                            <BookUp className="h-8 w-8 text-muted-foreground" />
                            <CardTitle className="text-sm font-medium uppercase tracking-wider text-muted-foreground">Total Pages Finished</CardTitle>
                        </CardHeader>
                        <CardContent className="p-2 text-center">
                            <div className="text-4xl font-bold text-primary">{metrics.totalPages.toLocaleString()}</div>
                        </CardContent>
                    </Card>
                </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-3">
            <Card>
                <CardHeader>
                <CardTitle className="font-headline">Top 5 Genres (Finished)</CardTitle>
                </CardHeader>
                <CardContent>
                <Charts chartType="genres" data={genreData} />
                </CardContent>
            </Card>
            
            <Card>
                <CardHeader>
                <CardTitle className="font-headline">Format Breakdown (Finished)</CardTitle>
                </CardHeader>
                <CardContent>
                <Charts chartType="formats" data={formatData} />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                <CardTitle className="font-headline">Status Breakdown (All)</CardTitle>
                </CardHeader>
                <CardContent>
                <Charts chartType="statuses" data={statusData} />
                </CardContent>
            </Card>
            </div>
            
            <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                    <CardTitle className="font-headline">Average Rating by Top 5 Genres</CardTitle>
                    </CardHeader>
                    <CardContent>
                    <Charts chartType="avgRatingByGenre" data={avgRatingByGenreData} />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                    <CardTitle className="font-headline">Top 10 Authors by Book Count</CardTitle>
                    </CardHeader>
                    <CardContent>
                    <Charts chartType="booksByAuthor" data={booksByAuthorData} />
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                <CardTitle className="font-headline">Books & Pages Read Over Time</CardTitle>
                </CardHeader>
                <CardContent>
                <Charts chartType="pagesAndBooksPerYear" data={combinedYearlyData} />
                </CardContent>
            </Card>
        </>
        )}

      </div>
  );
}
