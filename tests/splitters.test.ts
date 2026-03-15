import { describe, it, expect } from "vitest";
import {
  splitSentences,
  splitParagraphs,
  splitFixed,
  splitRecursive,
} from "../src/splitters";

describe("splitSentences", () => {
  it("splits English sentences", () => {
    const result = splitSentences("Hello world. How are you? I am fine!");
    expect(result).toEqual(["Hello world.", "How are you?", "I am fine!"]);
  });

  it("handles single sentence", () => {
    expect(splitSentences("Just one sentence")).toEqual(["Just one sentence"]);
  });

  it("handles empty text", () => {
    expect(splitSentences("")).toEqual([]);
    expect(splitSentences("  ")).toEqual([]);
  });

  it("splits on newlines", () => {
    const result = splitSentences("Line one.\nLine two.");
    expect(result.length).toBe(2);
  });

  it("splits Arabic text with RTL awareness", () => {
    const text = "مرحبا بالعالم. كيف حالك؟ أنا بخير!";
    const result = splitSentences(text, true);
    expect(result.length).toBeGreaterThanOrEqual(2);
  });

  it("handles Arabic question mark", () => {
    const text = "ما اسمك؟ اسمي أحمد";
    const result = splitSentences(text, true);
    expect(result.length).toBe(2);
  });
});

describe("splitParagraphs", () => {
  it("splits on double newlines", () => {
    const result = splitParagraphs("Para one.\n\nPara two.\n\nPara three.");
    expect(result).toEqual(["Para one.", "Para two.", "Para three."]);
  });

  it("handles single paragraph", () => {
    expect(splitParagraphs("Just one paragraph")).toEqual([
      "Just one paragraph",
    ]);
  });
});

describe("splitFixed", () => {
  it("splits text into fixed-size chunks", () => {
    const text = "a".repeat(100);
    const result = splitFixed(text, 30, 0);
    expect(result.length).toBeGreaterThanOrEqual(3);
    result.forEach((c) => expect(c.length).toBeLessThanOrEqual(30));
  });

  it("respects overlap", () => {
    const text = "word1 word2 word3 word4 word5 word6 word7 word8 word9 word10";
    const result = splitFixed(text, 25, 5);
    expect(result.length).toBeGreaterThan(1);
  });

  it("handles short text", () => {
    const result = splitFixed("short", 100, 0);
    expect(result).toEqual(["short"]);
  });
});

describe("splitRecursive", () => {
  it("splits on double newline first", () => {
    const text = "Part one content here that is long enough.\n\nPart two content here that is also long enough.";
    const result = splitRecursive(text, 50);
    expect(result.length).toBe(2);
    expect(result[0]).toContain("Part one");
    expect(result[1]).toContain("Part two");
  });

  it("falls back to single newline", () => {
    const text = "Line one.\nLine two.\nLine three.";
    const result = splitRecursive(text, 20);
    expect(result.length).toBeGreaterThanOrEqual(2);
  });

  it("handles text within chunk size", () => {
    const result = splitRecursive("short text", 1000);
    expect(result).toEqual(["short text"]);
  });

  it("uses custom separators", () => {
    const text = "aaa|bbb|ccc|ddd";
    const result = splitRecursive(text, 5, ["|"]);
    expect(result.length).toBe(4);
  });
});
