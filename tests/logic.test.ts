import { describe, it, expect } from "vitest";
import { sanitizeUsername, MAX_PROFILES, DEFAULT_SETTINGS, type Book } from "../shared/types";
import { isValidHex, normalizeHex, hexToHsl, getLuminance } from "../renderer/src/lib/color";
import { achievements } from "../renderer/src/lib/achievements";

describe("Shared logic", () => {
  it("sanitizes usernames correctly", () => {
    expect(sanitizeUsername(" Brendan ")).toBe("brendan");
    expect(sanitizeUsername("John_Doe-99!")).toBe("john_doe-99");
    expect(sanitizeUsername("")).toBe("");
    expect(sanitizeUsername(null)).toBe("");
  });

  it("enforces maximum profile limit", () => {
    expect(MAX_PROFILES).toBe(6);
  });

  it("defaults textSize to 'default' scale", () => {
    expect(DEFAULT_SETTINGS.textSize).toBe("default");
  });

  it("defaults baseTheme to 'navy'", () => {
    expect(DEFAULT_SETTINGS.baseTheme).toBe("navy");
  });
});

describe("Color Math Utilities", () => {
  it("validates hex color strings", () => {
    expect(isValidHex("#6366f1")).toBe(true);
    expect(isValidHex("#FFF")).toBe(true);
    expect(isValidHex("6366f1")).toBe(false);
    expect(isValidHex("#xyz123")).toBe(false);
  });

  it("normalizes 3-character and 6-character hex strings", () => {
    expect(normalizeHex("#f06")).toBe("#FF0066");
    expect(normalizeHex("6366f1")).toBe("#6366F1");
  });

  it("converts hex to accurate HSL values", () => {
    const redHsl = hexToHsl("#ff0000");
    expect(redHsl.h).toBe(0);
    expect(redHsl.s).toBe(100);
    expect(redHsl.l).toBe(50);
  });

  it("computes luminance for contrast calculation", () => {
    expect(getLuminance("#ffffff")).toBeGreaterThan(0.95);
    expect(getLuminance("#000000")).toBe(0);
    expect(getLuminance("#facc15")).toBeGreaterThan(0.55); // bright yellow -> dark text
    expect(getLuminance("#1e3a8a")).toBeLessThan(0.55); // deep blue -> white text
  });
});

describe("Achievements checks", () => {
  const sampleBooks: Book[] = [
    {
      id: "1",
      title: "Dune",
      author: "Frank Herbert",
      category: "Fiction",
      status: "Finished",
      pages: 688,
      rating: 5,
      genre: ["Science Fiction"],
      finishYear: 2026,
    },
    {
      id: "2",
      title: "The Hobbit",
      author: "J.R.R. Tolkien",
      category: "Fiction",
      status: "Finished",
      pages: 310,
      rating: 5,
      genre: ["Fantasy"],
      finishYear: 2026,
    },
  ];

  it("unlocks first finished book achievement", () => {
    const firstBook = achievements.find((a) => a.id === "book_1");
    expect(firstBook).toBeDefined();
    expect(firstBook!.check(sampleBooks)).toBe(true);
    expect(firstBook!.check([])).toBe(false);
  });

  it("calculates page count achievements", () => {
    const page1000 = achievements.find((a) => a.id === "pages_1000");
    expect(page1000).toBeDefined();
    // sampleBooks has 688 + 310 = 998 pages (not quite 1000)
    expect(page1000!.check(sampleBooks)).toBe(false);
    expect(page1000!.check([...sampleBooks, { ...sampleBooks[0], id: "3", pages: 10 }])).toBe(true);
  });
});

describe("Series Grouping and Counts", () => {
  const seriesBooks: Book[] = [
    {
      id: "dcc-1",
      title: "Dungeon Crawler Carl",
      author: "Matt Dinniman",
      series: "Dungeon Crawler Carl",
      seriesOrder: 1,
      category: "Fiction",
      status: "Finished",
      genre: ["LitRPG"],
    },
    {
      id: "dcc-2",
      title: "Carl's Doomsday Scenario",
      author: "Matt Dinniman",
      series: "Dungeon Crawler Carl",
      seriesOrder: 2,
      category: "Fiction",
      status: "Finished",
      genre: ["LitRPG"],
    },
    {
      id: "dcc-3",
      title: "The Dungeon Anarchist's Cookbook",
      author: "Matt Dinniman",
      series: "Dungeon Crawler Carl",
      seriesOrder: 3,
      category: "Fiction",
      status: "Reading",
      genre: ["LitRPG"],
    },
  ];

  it("correctly groups series books and tallies series count", () => {
    const seriesMap: Record<string, Book[]> = {};
    for (const b of seriesBooks) {
      if (b.series) {
        if (!seriesMap[b.series]) seriesMap[b.series] = [];
        seriesMap[b.series].push(b);
      }
    }

    const dcc = seriesMap["Dungeon Crawler Carl"];
    expect(dcc).toBeDefined();
    expect(dcc.length).toBe(3);
    const finishedCount = dcc.filter((b) => b.status === "Finished").length;
    expect(finishedCount).toBe(2);
    expect(`${finishedCount}/${dcc.length} Finished`).toBe("2/3 Finished");
  });
});
