import { describe, it, expect } from "vitest";
import { chunk, chunkSync } from "../src/chunker";
import type { EmbeddingFn } from "../src/types";

// Mock embedding function — returns random vectors for testing
const mockEmbeddingFn: EmbeddingFn = async (texts: string[]) => {
  return texts.map((_, i) => {
    // Generate deterministic "embeddings" based on text index
    const vec = new Array(8).fill(0).map((_, j) => Math.sin(i * 7 + j));
    return vec;
  });
};

describe("chunkSync", () => {
  const sampleText = `
The first paragraph talks about machine learning and neural networks.
It covers the basics of deep learning architectures.

The second paragraph discusses natural language processing.
It explains how transformers work and their impact on NLP.

The third paragraph is about computer vision.
It describes convolutional neural networks and image recognition.
  `.trim();

  it("chunks with sentence strategy", () => {
    const chunks = chunkSync(sampleText, {
      strategy: "sentence",
      chunkSize: 150,
      overlap: 0,
    });
    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach((c) => {
      expect(c.text.length).toBeGreaterThan(0);
      expect(c.index).toBeGreaterThanOrEqual(0);
    });
  });

  it("chunks with paragraph strategy", () => {
    const chunks = chunkSync(sampleText, {
      strategy: "paragraph",
      overlap: 0,
      minChunkSize: 10,
    });
    expect(chunks.length).toBe(3);
  });

  it("chunks with fixed strategy", () => {
    const chunks = chunkSync(sampleText, {
      strategy: "fixed",
      chunkSize: 100,
      overlap: 0,
      minChunkSize: 10,
    });
    expect(chunks.length).toBeGreaterThan(1);
  });

  it("chunks with recursive strategy", () => {
    const chunks = chunkSync(sampleText, {
      strategy: "recursive",
      chunkSize: 150,
    });
    expect(chunks.length).toBeGreaterThan(1);
  });

  it("returns empty for empty text", () => {
    expect(chunkSync("")).toEqual([]);
    expect(chunkSync("  ")).toEqual([]);
  });

  it("attaches metadata", () => {
    const chunks = chunkSync("Hello world. How are you.", {
      metadata: { source: "test.txt" },
    });
    chunks.forEach((c) => {
      expect(c.metadata?.source).toBe("test.txt");
    });
  });

  it("assigns sequential indices", () => {
    const chunks = chunkSync(sampleText, {
      strategy: "paragraph",
      overlap: 0,
    });
    chunks.forEach((c, i) => {
      expect(c.index).toBe(i);
    });
  });

  it("throws for semantic strategy", () => {
    expect(() =>
      chunkSync("test", { strategy: "semantic" as any })
    ).toThrow();
  });

  it("handles Arabic text with RTL", () => {
    const arabicText = "مرحبا بالعالم العربي. هذا نص تجريبي. نحن نختبر التقسيم.";
    const chunks = chunkSync(arabicText, {
      strategy: "sentence",
      chunkSize: 50,
      overlap: 0,
      rtlAware: true,
    });
    expect(chunks.length).toBeGreaterThanOrEqual(1);
  });
});

describe("chunk (async)", () => {
  it("handles semantic strategy with embedding fn", async () => {
    const text =
      "Machine learning is great. Deep learning is a subset. " +
      "Cats are cute. Dogs are loyal. " +
      "The weather is nice today. It might rain tomorrow.";

    const chunks = await chunk(text, {
      strategy: "semantic",
      embeddingFn: mockEmbeddingFn,
      similarityThreshold: 0.9, // high threshold = more splits
    });

    expect(chunks.length).toBeGreaterThan(0);
    chunks.forEach((c) => {
      expect(c.text.length).toBeGreaterThan(0);
    });
  });

  it("throws without embedding fn for semantic", async () => {
    await expect(
      chunk("test text here.", { strategy: "semantic" })
    ).rejects.toThrow("embeddingFn");
  });

  it("computes embeddings when requested", async () => {
    const chunks = await chunk("Hello world. How are you.", {
      strategy: "sentence",
      embeddingFn: mockEmbeddingFn,
      computeEmbeddings: true,
    });

    chunks.forEach((c) => {
      expect(c.embedding).toBeDefined();
      expect(c.embedding!.length).toBe(8);
    });
  });

  it("works with non-semantic strategies too", async () => {
    const chunks = await chunk("Hello world. How are you.", {
      strategy: "sentence",
    });
    expect(chunks.length).toBeGreaterThanOrEqual(1);
  });
});
