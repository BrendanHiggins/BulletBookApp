"use client";

import { useState, useEffect, useCallback, useRef, createContext, useContext, useMemo } from 'react';
import * as React from 'react';
import type { Book } from '@/types';
import { achievements } from '@/lib/achievements';
import { useToast } from './use-toast';
import { Award } from 'lucide-react';

const LOCAL_STORAGE_KEY = 'bulletbook_books';

const DEFAULT_STARTER_BOOKS: Book[] = [
  {
    id: "starter-1",
    title: "Dune",
    author: "Frank Herbert",
    series: "Dune",
    seriesOrder: 1,
    genre: ["Science Fiction"],
    subGenres: ["Space Opera"],
    tags: ["sci-fi", "classic", "epic"],
    category: "Fiction",
    status: "Finished",
    format: "Physical",
    finishYear: 2026,
    finishMonth: 3,
    rating: 5,
    spiceRating: 0,
    review: "A masterpiece of worldbuilding, politics, and ecology.",
    pages: 688,
  },
  {
    id: "starter-2",
    title: "Project Hail Mary",
    author: "Andy Weir",
    genre: ["Science Fiction"],
    subGenres: ["Hard Sci-Fi"],
    tags: ["space", "survival", "first-contact"],
    category: "Fiction",
    status: "Reading",
    format: "Audiobook",
    rating: 5,
    spiceRating: 0,
    review: "Incredible narration and deeply engaging problem-solving.",
    pages: 496,
  },
  {
    id: "starter-3",
    title: "Atomic Habits",
    author: "James Clear",
    genre: ["Self-Help"],
    subGenres: ["Productivity"],
    tags: ["habits", "psychology"],
    category: "Non-Fiction",
    status: "Finished",
    format: "Physical",
    finishYear: 2025,
    finishMonth: 1,
    rating: 4,
    pages: 320,
  },
  {
    id: "starter-4",
    title: "The Way of Kings",
    author: "Brandon Sanderson",
    series: "The Stormlight Archive",
    seriesOrder: 1,
    genre: ["Fantasy"],
    subGenres: ["High/Epic"],
    tags: ["epic-fantasy", "magic-system"],
    category: "Fiction",
    status: "TBR",
    format: "E-book",
    pages: 1007,
  },
];

interface BooksContextType {
    books: Book[];
    saveBook: (book: Book) => Promise<void>;
    saveBooksBatch: (booksToSave: Book[]) => Promise<void>;
    deleteBook: (id: string) => Promise<void>;
    deleteBooksBatch: (ids: string[]) => Promise<void>;
    reloadBooks: () => Promise<void>;
    dataPath: string;
    openDataFolder: () => Promise<void>;
    switchLibraryFile: () => Promise<{ success?: boolean; filePath?: string; books?: Book[]; canceled?: boolean; error?: string } | null>;
    loading: boolean;
}

const BooksContext = createContext<BooksContextType | undefined>(undefined);

function useBooksInternal(): BooksContextType {
    const [books, setBooks] = useState<Book[]>([]);
    const [loading, setLoading] = useState(true);
    const [dataPath, setDataPath] = useState<string>('');
    const { toast } = useToast();
    const prevUnlockedRef = useRef<Set<string>>(new Set());
    const isInitialLoadRef = useRef(true);

    const persistBooks = useCallback(async (newBooks: Book[]) => {
        setBooks(newBooks);
        if (typeof window !== 'undefined' && window.electronAPI) {
            try {
                const res = await window.electronAPI.saveBooks(newBooks);
                if (res && !res.success) {
                    toast({
                        title: "Save Warning",
                        description: res.error || "Failed to write book changes to disk.",
                        variant: "destructive",
                    });
                }
            } catch (err: any) {
                console.error("Failed to save books:", err);
                toast({
                    title: "Save Error",
                    description: err?.message || "Failed to persist books.",
                    variant: "destructive",
                });
            }
        } else if (typeof window !== 'undefined' && window.localStorage) {
            try {
                window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newBooks));
            } catch (err) {
                console.error("Failed to save books to localStorage:", err);
            }
        }
    }, [toast]);

    const loadBooksData = useCallback(async () => {
        setLoading(true);
        try {
            if (typeof window !== 'undefined' && window.electronAPI) {
                const loaded = await window.electronAPI.loadBooks();
                const path = await window.electronAPI.getDataPath();
                setDataPath(path);
                if (Array.isArray(loaded) && loaded.length > 0) {
                    setBooks(loaded);
                } else if (Array.isArray(loaded) && loaded.length === 0) {
                    // Seed initial data if empty
                    await window.electronAPI.saveBooks(DEFAULT_STARTER_BOOKS);
                    setBooks(DEFAULT_STARTER_BOOKS);
                } else {
                    setBooks([]);
                }
            } else if (typeof window !== 'undefined') {
                const saved = window.localStorage.getItem(LOCAL_STORAGE_KEY);
                if (saved) {
                    try {
                        setBooks(JSON.parse(saved));
                    } catch {
                        setBooks(DEFAULT_STARTER_BOOKS);
                    }
                } else {
                    setBooks(DEFAULT_STARTER_BOOKS);
                    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_STARTER_BOOKS));
                }
                setDataPath('Local Browser Storage');
            }
        } catch (error) {
            console.error("Error loading books:", error);
            setBooks(DEFAULT_STARTER_BOOKS);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadBooksData();

        const handleProfileSwitch = () => {
            loadBooksData();
        };

        if (typeof window !== 'undefined') {
            window.addEventListener('bulletbook:profile-switched', handleProfileSwitch);
        }
        return () => {
            if (typeof window !== 'undefined') {
                window.removeEventListener('bulletbook:profile-switched', handleProfileSwitch);
            }
        };
    }, [loadBooksData]);

    // Achievement checks
    useEffect(() => {
        if (loading) return;
        if (books.length === 0) return;

        const currentUnlocked = new Set<string>();
        achievements.forEach(achievement => {
            if (achievement.check(books)) {
                currentUnlocked.add(achievement.id);
            }
        });

        if (isInitialLoadRef.current) {
            prevUnlockedRef.current = currentUnlocked;
            isInitialLoadRef.current = false;
            return;
        }

        const prevUnlocked = prevUnlockedRef.current;
        const newUnlocks = [...currentUnlocked].filter(id => !prevUnlocked.has(id));

        newUnlocks.forEach(id => {
            const achievement = achievements.find(a => a.id === id);
            if (achievement) {
                toast({
                    title: "Achievement Unlocked!",
                    description: React.createElement(
                        'div',
                        { className: "flex items-center gap-2" },
                        React.createElement(Award, { className: "h-5 w-5 text-accent" }),
                        React.createElement('p', null, 'You\'ve earned: ', React.createElement('strong', null, achievement.name))
                    ),
                });
            }
        });
        
        prevUnlockedRef.current = currentUnlocked;
    }, [books, toast, loading]);

    const saveBook = useCallback(async (book: Book) => {
        if (!book.id) {
            book.id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        }
        setBooks(prev => {
            const index = prev.findIndex(b => b.id === book.id);
            let next: Book[];
            if (index >= 0) {
                next = [...prev];
                next[index] = { ...next[index], ...book };
            } else {
                next = [book, ...prev];
            }
            persistBooks(next);
            return next;
        });
    }, [persistBooks]);

    const saveBooksBatch = useCallback(async (booksToSave: Book[]) => {
        if (booksToSave.length === 0) return;
        setBooks(prev => {
            const bookMap = new Map(prev.map(b => [b.id, b]));
            booksToSave.forEach(b => {
                const id = b.id || `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
                bookMap.set(id, { ...b, id });
            });
            const next = Array.from(bookMap.values());
            persistBooks(next);
            return next;
        });
    }, [persistBooks]);

    const deleteBook = useCallback(async (id: string) => {
        setBooks(prev => {
            const next = prev.filter(b => b.id !== id);
            persistBooks(next);
            return next;
        });
    }, [persistBooks]);

    const deleteBooksBatch = useCallback(async (ids: string[]) => {
        if (ids.length === 0) return;
        const idSet = new Set(ids);
        setBooks(prev => {
            const next = prev.filter(b => !idSet.has(b.id));
            persistBooks(next);
            return next;
        });
    }, [persistBooks]);

    const openDataFolder = useCallback(async () => {
        if (typeof window !== 'undefined' && window.electronAPI) {
            await window.electronAPI.openDataFolder();
        }
    }, []);

    const switchLibraryFile = useCallback(async () => {
        if (typeof window !== 'undefined' && window.electronAPI) {
            try {
                const res = await window.electronAPI.switchLibraryFile();
                if (res?.success && res.filePath) {
                    setDataPath(res.filePath);
                    if (Array.isArray(res.books)) {
                        setBooks(res.books);
                    }
                    toast({
                        title: "Library File Switched",
                        description: `Active file: ${res.filePath.split(/[/\\]/).pop()}`,
                    });
                    return res;
                }
                if (res && res.error) {
                    toast({
                        title: "Switch Failed",
                        description: res.error,
                        variant: "destructive",
                    });
                }
                return res;
            } catch (err: any) {
                console.error("Error switching file in Electron:", err);
                toast({
                    title: "Error",
                    description: err?.message || "Failed to switch library file.",
                    variant: "destructive",
                });
                return null;
            }
        } else if (typeof window !== 'undefined') {
            // Web browser preview fallback: open file dialog for JSON
            return new Promise<{ success?: boolean; filePath?: string; books?: Book[]; canceled?: boolean } | null>((resolve) => {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = '.json';
                input.onchange = (e) => {
                    const file = (e.target as HTMLInputElement).files?.[0];
                    if (!file) {
                        resolve({ canceled: true });
                        return;
                    }
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        try {
                            const parsed = JSON.parse(event.target?.result as string);
                            if (Array.isArray(parsed)) {
                                setBooks(parsed);
                                setDataPath(file.name);
                                window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(parsed));
                                toast({
                                    title: "Library File Loaded",
                                    description: `Loaded ${file.name} (${parsed.length} books)`,
                                });
                                resolve({ success: true, filePath: file.name, books: parsed });
                            } else {
                                toast({
                                    title: "Invalid File Format",
                                    description: "Selected file must contain an array of books.",
                                    variant: "destructive",
                                });
                                resolve({ canceled: true });
                            }
                        } catch (err: any) {
                            toast({
                                title: "Read Error",
                                description: err?.message || "Could not parse JSON file.",
                                variant: "destructive",
                            });
                            resolve({ canceled: true });
                        }
                    };
                    reader.readAsText(file);
                };
                input.click();
            });
        }
        return null;
    }, [toast]);

    return useMemo(() => ({
        books,
        saveBook,
        saveBooksBatch,
        deleteBook,
        deleteBooksBatch,
        reloadBooks: loadBooksData,
        dataPath,
        openDataFolder,
        switchLibraryFile,
        loading
    }), [books, saveBook, saveBooksBatch, deleteBook, deleteBooksBatch, loadBooksData, dataPath, openDataFolder, switchLibraryFile, loading]);
}

export function BooksProvider({ children }: { children: React.ReactNode }) {
    const value = useBooksInternal();
    return React.createElement(BooksContext.Provider, { value }, children);
}

export function useBooks(): BooksContextType {
    const context = useContext(BooksContext);
    if (context === undefined) {
        throw new Error("useBooks must be used within a BooksProvider");
    }
    return context;
}
