
import type { Book, User } from "@/types";

export const fictionGenres = [
    "Adventure", "Children's Lit", "Classic", "Comedy/Satire", "Crime", "Dystopian", "Fantasy", "Historical Fiction", 
    "Horror", "Literary Fiction", "Military", "Mystery", "Mythic", "Philosophical", "Psychological", "Romance", 
    "Science Fiction", "Thriller", "Western", "Young Adult", "Other"
].sort((a, b) => {
    if (a === "Other") return 1;
    if (b === "Other") return -1;
    return a.localeCompare(b);
});

export const nonFictionGenres = [
    "Biography", "Business", "Classic", "Comedy/Satire", "History", "Memoir", "Military", "Philosophy", "Poetry",
    "Political", "Religion/Spiritual", "Science", "Self-Help", "Technology", 
    "Travel", "True Crime", "Other"
].sort((a, b) => {
    if (a === "Other") return 1;
    if (b === "Other") return -1;
    return a.localeCompare(b);
});

export const romanceTropes = [
    "Enemies to Lovers", "Fake Relationship", "Forced Proximity", "Friends to Lovers",
    "Love Triangle", "Second Chance", "Forbidden/Impossible Love", "Small Town Romance",
    "Grump and Sunshine", "Slow Burn", "Soulmates", "Marriage"
].sort();

export const subGenreMapping: { [key: string]: string[] } = {
    // Fiction
    "Adventure": ["Survival", "Quest", "Swashbuckler"],
    "Classic": ["Gothic", "Modern"],
    "Crime": ["Gritty", "Cozy", "Procedural"],
    "Dystopian": ["Technological", "Post-Apocalyptic"],
    "Fantasy": ["High/Epic", "Urban", "Dark"],
    "Horror": ["Cosmic", "Psychological", "Supernatural"],
    "Mystery": ["Noir", "Whodunit"],
    "Mythic": ["Greek", "Fairytale/Legend"],
    "Romance": ["Dark", "Historical", "Contemporary"],
    "Science Fiction": ["Space Opera", "Cyberpunk", "Hard Sci-Fi"],
    "Thriller": ["Spy", "Political", "Techno"],
    // Non-Fiction
    "Biography": ["Celebrity", "Historical Figure", "Autobiography"],
    "Business": ["Leadership", "Finance/Investment", "Productivity"],
    "History": ["Social", "Military", "Political"],
    "Science": ["Natural", "Tech", "Futurism", "Popular"],
    "Philosophy": ["Ethics", "Theology", "Metaphysics"],
};

