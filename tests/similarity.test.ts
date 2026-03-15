import { describe, it, expect } from "vitest";
import {
  cosineSimilarity,
  euclideanSimilarity,
  dotSimilarity,
  getSimilarityFn,
} from "../src/similarity";

describe("cosineSimilarity", () => {
  it("returns 1 for identical vectors", () => {
    expect(cosineSimilarity([1, 2, 3], [1, 2, 3])).toBeCloseTo(1.0);
  });

  it("returns 0 for orthogonal vectors", () => {
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
  });

  it("returns -1 for opposite vectors", () => {
    expect(cosineSimilarity([1, 0], [-1, 0])).toBeCloseTo(-1);
  });

  it("handles zero vectors", () => {
    expect(cosineSimilarity([0, 0], [1, 2])).toBe(0);
  });

  it("throws on length mismatch", () => {
    expect(() => cosineSimilarity([1, 2], [1, 2, 3])).toThrow("mismatch");
  });
});

describe("euclideanSimilarity", () => {
  it("returns 1 for identical vectors", () => {
    expect(euclideanSimilarity([1, 2, 3], [1, 2, 3])).toBeCloseTo(1.0);
  });

  it("returns value between 0 and 1", () => {
    const sim = euclideanSimilarity([0, 0], [10, 10]);
    expect(sim).toBeGreaterThan(0);
    expect(sim).toBeLessThan(1);
  });
});

describe("dotSimilarity", () => {
  it("computes dot product", () => {
    expect(dotSimilarity([1, 2, 3], [4, 5, 6])).toBe(32);
  });

  it("returns 0 for orthogonal", () => {
    expect(dotSimilarity([1, 0], [0, 1])).toBe(0);
  });
});

describe("getSimilarityFn", () => {
  it("returns cosine by default", () => {
    const fn = getSimilarityFn("cosine");
    expect(fn([1, 0], [1, 0])).toBeCloseTo(1);
  });

  it("returns euclidean", () => {
    const fn = getSimilarityFn("euclidean");
    expect(fn([0, 0], [0, 0])).toBeCloseTo(1);
  });

  it("returns dot", () => {
    const fn = getSimilarityFn("dot");
    expect(fn([2, 3], [4, 5])).toBe(23);
  });
});
