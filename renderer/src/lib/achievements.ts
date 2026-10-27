import type { Book } from "@shared/types";
import { Book as BookIcon, BookCopy, BookUp, BrainCircuit, Compass, Feather, Globe, Library, Scale, VenetianMask, Award, Star, Milestone, Heart, ListPlus, BookX, CalendarCheck, CalendarClock, BookOpenCheck, PenTool, Tags, Puzzle, Crown, Swords, BookMarked } from "lucide-solid";
import type { Component } from "solid-js";
import type { LucideProps } from "lucide-solid";
type LucideIcon = Component<LucideProps>;

export interface Achievement {
    id: string;
    name: string;
    description: string;
    category: string;
    icon: LucideIcon;
    check: (books: Book[]) => boolean;
}

const finishedBooks = (books: Book[]) => books.filter(b => b.status === "Finished");

const booksByStatus = (books: Book[], status: "TBR" | "DNF") => books.filter(b => b.status === status);

const checkSameAuthor = (books: Book[], count: number) => {
    const finished = finishedBooks(books);
    if (finished.length === 0) return false;
    const authorCounts: { [key: string]: number } = {};
    finished.forEach(book => {
        authorCounts[book.author] = (authorCounts[book.author] || 0) + 1;
    });
    return Object.values(authorCounts).some(c => c >= count);
};

const checkYearlyStreak = (books: Book[], consecutiveYears: number) => {
    const finished = finishedBooks(books);
    if (finished.length < 12 * consecutiveYears) return false;

    const booksPerYear: { [year: number]: number } = {};
    finished.forEach(book => {
        if (book.finishYear) {
            booksPerYear[book.finishYear] = (booksPerYear[book.finishYear] || 0) + 1;
        }
    });

    const sortedYears = Object.keys(booksPerYear).map(Number).sort((a, b) => a - b);
    if (sortedYears.length < consecutiveYears) return false;

    for (let i = 0; i <= sortedYears.length - consecutiveYears; i++) {
        let isStreak = true;
        for (let j = 0; j < consecutiveYears; j++) {
            const currentYear = sortedYears[i + j];
            const nextYear = (i + j + 1 < sortedYears.length) ? sortedYears[i + j + 1] : currentYear + 1;
            
            if (booksPerYear[currentYear] < 12 || (j < consecutiveYears - 1 && nextYear !== currentYear + 1)) {
                isStreak = false;
                break;
            }
        }
        if (isStreak) return true;
    }

    return false;
};

const checkSeriesCompletion = (books: Book[], seriesLength: number) => {
    const finished = finishedBooks(books);
    const seriesData: { [seriesName: string]: Book[] } = {};

    finished.forEach(book => {
        if (book.series) {
            if (!seriesData[book.series]) {
                seriesData[book.series] = [];
            }
            seriesData[book.series].push(book);
        }
    });

    for (const seriesName in seriesData) {
        const seriesBooks = seriesData[seriesName];
        if (seriesBooks.length >= seriesLength) {
            // Check if all books in the series (up to seriesLength) are finished
            const seriesNumbers = new Set(seriesBooks.map(b => b.seriesOrder));
            const requiredNumbers = new Set(Array.from({ length: seriesLength }, (_, i) => i + 1));
            
            let allFound = true;
            for(const num of requiredNumbers) {
                if (!seriesNumbers.has(num)) {
                    allFound = false;
                    break;
                }
            }

            if(allFound) return true;
        }
    }

    return false;
};


export const achievements: Achievement[] = [
    // Book Count
    {
        id: 'book_1',
        name: 'Page Turner',
        description: 'Finish your first book.',
        category: 'Total Books',
        icon: BookIcon,
        check: (books) => finishedBooks(books).length >= 1,
    },
    {
        id: 'book_10',
        name: 'Bookworm',
        description: 'Finish 10 books.',
        category: 'Total Books',
        icon: BookCopy,
        check: (books) => finishedBooks(books).length >= 10,
    },
    {
        id: 'book_25',
        name: 'Avid Reader',
        description: 'Finish 25 books.',
        category: 'Total Books',
        icon: Star,
        check: (books) => finishedBooks(books).length >= 25,
    },
    {
        id: 'book_50',
        name: 'Bibliophile',
        description: 'Finish 50 books.',
        category: 'Total Books',
        icon: Library,
        check: (books) => finishedBooks(books).length >= 50,
    },
    {
        id: 'book_100',
        name: 'Librarian',
        description: 'Finish 100 books.',
        category: 'Total Books',
        icon: Award,
        check: (books) => finishedBooks(books).length >= 100,
    },
    {
        id: 'book_250',
        name: 'Book Dragon',
        description: 'Finish 250 books.',
        category: 'Total Books',
        icon: Milestone,
        check: (books) => finishedBooks(books).length >= 250,
    },
    {
        id: 'book_500',
        name: 'Reading Royalty',
        description: 'Finish 500 books.',
        category: 'Total Books',
        icon: Crown,
        check: (books) => finishedBooks(books).length >= 500,
    },
    {
        id: 'fiction_100',
        name: 'Fiction Fanatic',
        description: 'Read over 100 Fiction books.',
        category: 'Total Books',
        icon: VenetianMask,
        check: (books) => finishedBooks(books).filter(b => b.category === 'Fiction').length >= 100,
    },
    {
        id: 'nonfiction_100',
        name: 'Non-Fiction Aficionado',
        description: 'Read over 100 Non-Fiction books.',
        category: 'Total Books',
        icon: BrainCircuit,
        check: (books) => finishedBooks(books).filter(b => b.category === 'Non-Fiction').length >= 100,
    },
    // Page Count
    {
        id: 'pages_1000',
        name: 'The Journey Begins',
        description: 'Read 1,000 pages.',
        category: 'Pages Read',
        icon: BookUp,
        check: (books) => finishedBooks(books).reduce((sum, b) => sum + (b.pages || 0), 0) >= 1000,
    },
    {
        id: 'pages_10000',
        name: 'Epic Saga',
        description: 'Read 10,000 pages.',
        category: 'Pages Read',
        icon: BookUp,
        check: (books) => finishedBooks(books).reduce((sum, b) => sum + (b.pages || 0), 0) >= 10000,
    },
     {
        id: 'pages_50000',
        name: 'Tome Raider',
        description: 'Read 50,000 pages.',
        category: 'Pages Read',
        icon: BookUp,
        check: (books) => finishedBooks(books).reduce((sum, b) => sum + (b.pages || 0), 0) >= 50000,
    },
    {
        id: 'pages_100000',
        name: 'Literary Leviathan',
        description: 'Read 100,000 pages.',
        category: 'Pages Read',
        icon: BookUp,
        check: (books) => finishedBooks(books).reduce((sum, b) => sum + (b.pages || 0), 0) >= 100000,
    },
    {
        id: 'pages_250000',
        name: 'Quarter Million Club',
        description: 'Read 250,000 pages.',
        category: 'Pages Read',
        icon: BookUp,
        check: (books) => finishedBooks(books).reduce((sum, b) => sum + (b.pages || 0), 0) >= 250000,
    },
    {
        id: 'pages_500000',
        name: 'Half a Million Pages',
        description: 'Read 500,000 pages.',
        category: 'Pages Read',
        icon: BookUp,
        check: (books) => finishedBooks(books).reduce((sum, b) => sum + (b.pages || 0), 0) >= 500000,
    },
    {
        id: 'pages_1000000',
        name: 'Page Millionaire',
        description: 'Read 1,000,000 pages.',
        category: 'Pages Read',
        icon: BookUp,
        check: (books) => finishedBooks(books).reduce((sum, b) => sum + (b.pages || 0), 0) >= 1000000,
    },
    {
        id: 'long_book_1000',
        name: 'The Doorstopper',
        description: 'Read a book over 1,000 pages long.',
        category: 'Pages Read',
        icon: BookOpenCheck,
        check: (books) => finishedBooks(books).some(b => b.pages && b.pages >= 1000),
    },
    // Genre Variety
    {
        id: 'genre_1',
        name: 'First Taste',
        description: 'Read a book from 1 genre.',
        category: 'Genre Explorer',
        icon: Compass,
        check: (books) => new Set(finishedBooks(books).flatMap(b => b.genre)).size >= 1,
    },
    {
        id: 'genre_10',
        name: 'Genre Explorer',
        description: 'Read books from 10 different genres.',
        category: 'Genre Explorer',
        icon: Compass,
        check: (books) => new Set(finishedBooks(books).flatMap(b => b.genre)).size >= 10,
    },
    {
        id: 'genre_25',
        name: 'Genre Master',
        description: 'Read books from 25 different genres.',
        category: 'Genre Explorer',
        icon: BrainCircuit,
        check: (books) => new Set(finishedBooks(books).flatMap(b => b.genre)).size >= 25,
    },
    {
        id: 'genre_50',
        name: 'Genre Connoisseur',
        description: 'Read books from 50 different genres.',
        category: 'Genre Explorer',
        icon: BrainCircuit,
        check: (books) => new Set(finishedBooks(books).flatMap(b => b.genre)).size >= 50,
    },
    // Author Variety
    {
        id: 'author_1',
        name: 'New Acquaintance',
        description: 'Read a book from 1 author.',
        category: 'Authors',
        icon: VenetianMask,
        check: (books) => new Set(finishedBooks(books).map(b => b.author)).size >= 1,
    },
    {
        id: 'author_10',
        name: 'New Horizons',
        description: 'Read books from 10 different authors.',
        category: 'Authors',
        icon: VenetianMask,
        check: (books) => new Set(finishedBooks(books).map(b => b.author)).size >= 10,
    },
    {
        id: 'author_25',
        name: 'Well-Traveled Reader',
        description: 'Read books from 25 different authors.',
        category: 'Authors',
        icon: Globe,
        check: (books) => new Set(finishedBooks(books).map(b => b.author)).size >= 25,
    },
    {
        id: 'author_50',
        name: 'Literary Diplomat',
        description: 'Read books from 50 different authors.',
        category: 'Authors',
        icon: Globe,
        check: (books) => new Set(finishedBooks(books).map(b => b.author)).size >= 50,
    },
    {
        id: 'author_100',
        name: 'Global Network',
        description: 'Read books from 100 different authors.',
        category: 'Authors',
        icon: Globe,
        check: (books) => new Set(finishedBooks(books).map(b => b.author)).size >= 100,
    },
    // Same Author
    {
        id: 'same_author_5',
        name: 'Author Apprentice',
        description: 'Read 5 books by the same author.',
        category: 'Authors',
        icon: Heart,
        check: (books) => checkSameAuthor(books, 5),
    },
    {
        id: 'same_author_10',
        name: 'Author Aficionado',
        description: 'Read 10 books by the same author.',
        category: 'Authors',
        icon: Heart,
        check: (books) => checkSameAuthor(books, 10),
    },
    {
        id: 'same_author_15',
        name: 'Author Loyalist',
        description: 'Read 15 books by the same author.',
        category: 'Authors',
        icon: Heart,
        check: (books) => checkSameAuthor(books, 15),
    },
    // Tracking (TBR, DNF, Tags)
    {
        id: 'tbr_1',
        name: 'The Planner',
        description: 'Add your first book to your TBR.',
        category: 'Tracking',
        icon: ListPlus,
        check: (books) => booksByStatus(books, 'TBR').length >= 1,
    },
    {
        id: 'tbr_10',
        name: 'Wishful Thinking',
        description: 'Add 10 books to your TBR.',
        category: 'Tracking',
        icon: ListPlus,
        check: (books) => booksByStatus(books, 'TBR').length >= 10,
    },
    {
        id: 'tbr_25',
        name: 'The Hoarder',
        description: 'Add 25 books to your TBR.',
        category: 'Tracking',
        icon: ListPlus,
        check: (books) => booksByStatus(books, 'TBR').length >= 25,
    },
    {
        id: 'dnf_1',
        name: 'It\'s Not Me, It\'s You',
        description: 'DNF your first book.',
        category: 'Tracking',
        icon: BookX,
        check: (books) => booksByStatus(books, 'DNF').length >= 1,
    },
    {
        id: 'tags_5',
        name: 'Tag Navigator',
        description: 'Use at least 5 different custom tags.',
        category: 'Tracking',
        icon: Tags,
        check: (books) => new Set(books.flatMap(b => b.tags || [])).size >= 5,
    },
    // Reviewer
    {
        id: 'review_1',
        name: 'First Words',
        description: 'Write your first review.',
        category: 'Reviews',
        icon: Feather,
        check: (books) => finishedBooks(books).some(b => b.review && b.review.trim() !== ''),
    },
    {
        id: 'review_10',
        name: 'Critic',
        description: 'Write 10 reviews.',
        category: 'Reviews',
        icon: Scale,
        check: (books) => finishedBooks(books).filter(b => b.review && b.review.trim() !== '').length >= 10,
    },
    {
        id: 'long_review_1000',
        name: 'Thoughtful Critic',
        description: 'Write a review over 1,000 characters long.',
        category: 'Reviews',
        icon: PenTool,
        check: (books) => finishedBooks(books).some(b => b.review && b.review.length >= 1000),
    },
    {
        id: 'long_review_2500',
        name: 'Literary Analyst',
        description: 'Write a review over 2,500 characters long.',
        category: 'Reviews',
        icon: PenTool,
        check: (books) => finishedBooks(books).some(b => b.review && b.review.length >= 2500),
    },
    // Yearly Reading
    {
        id: 'year_12_books_1',
        name: 'Dedicated Reader',
        description: 'Finish 12+ books in a single year.',
        category: 'Reading Streaks & Habits',
        icon: CalendarCheck,
        check: (books) => Object.values(finishedBooks(books).reduce((acc, book) => {
            if (book.finishYear) {
                acc[book.finishYear] = (acc[book.finishYear] || 0) + 1;
            }
            return acc;
        }, {} as Record<number, number>)).some(count => count >= 12),
    },
    {
        id: 'year_12_books_3',
        name: 'Three-Year Streak',
        description: 'Finish 12+ books for 3 years in a row.',
        category: 'Reading Streaks & Habits',
        icon: CalendarClock,
        check: (books) => checkYearlyStreak(books, 3),
    },
    {
        id: 'year_12_books_5',
        name: 'Five-Year Plan',
        description: 'Finish 12+ books for 5 years in a row.',
        category: 'Reading Streaks & Habits',
        icon: CalendarClock,
        check: (books) => checkYearlyStreak(books, 5),
    },
    // Series Completion
    {
        id: 'series_5',
        name: 'Series Journeyman',
        description: 'Finish a series with at least 5 books.',
        category: 'Series Milestones',
        icon: Swords,
        check: (books) => checkSeriesCompletion(books, 5),
    },
    {
        id: 'series_10',
        name: 'Series Master',
        description: 'Finish a series with at least 10 books.',
        category: 'Series Milestones',
        icon: Crown,
        check: (books) => checkSeriesCompletion(books, 10),
    },
];
