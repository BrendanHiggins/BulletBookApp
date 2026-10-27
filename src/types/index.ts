
export type BookStatus = "TBR" | "Reading" | "Finished" | "DNF";

export type BookFormat = "Physical" | "E-book" | "Audiobook";

export interface Book {
  id: string;
  title: string;
  author: string;
  series?: string;
  seriesOrder?: number;
  genre: string[];
  subGenres?: string[];
  tags?: string[];
  romanceTropes?: string[];
  category: "Fiction" | "Non-Fiction";
  status: BookStatus | string; // Can be a string for series summary
  format?: BookFormat;
  finishYear?: number;
  finishMonth?: number; // 1-12
  rating?: number; // 1-5
  spiceRating?: number; // 1-5
  review?: string;
  pages?: number;
  // For table grouping
  isSeries?: boolean;
  subRows?: Book[];
}

export interface User {
  id: string;
  username: string;
  avatarUrl?: string;
  books: Book[];
}

export interface ProfileItem {
  id: string;
  username: string; // one word lowercase, no spaces
  displayName?: string;
  photo?: string | null;
  appDatabasePath: string;
  bookDataPath: string;
  bookCount?: number;
  createdAt: string;
  lastActiveAt: string;
}

export interface UserProfile {
    id: string;
    username: string;
    theme: string;
    backgroundTheme?: string;
    pattern?: string;
    bgOpacity?: number;
    showBackground?: boolean;
    showSpiceRating: boolean;
    showRomanceTropes: boolean;
    displayPages: boolean;
    displayFormat: boolean;
    useSeriesHeaders: boolean;
    displayEntryCompleteness: boolean;
    trackFinishedMonth: boolean;
    allowHalfStars: boolean;
    bookmarks?: string[]; // Array of bookmarked usernames
}
