/**
 * Vector similarity functions
 */

/** Cosine similarity between two vectors */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error(`Vector length mismatch: ${a.length} vs ${b.length}`);
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;

  return dotProduct / denominator;
}

/** Euclidean distance between two vectors (returns similarity: 1 / (1 + distance)) */
export function euclideanSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error(`Vector length mismatch: ${a.length} vs ${b.length}`);
  }

  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }

  return 1 / (1 + Math.sqrt(sum));
}

/** Dot product similarity */
export function dotSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error(`Vector length mismatch: ${a.length} vs ${b.length}`);
  }

  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

/** Get similarity function by name */
export function getSimilarityFn(
  metric: "cosine" | "euclidean" | "dot"
): (a: number[], b: number[]) => number {
  switch (metric) {
    case "cosine":
      return cosineSimilarity;
    case "euclidean":
      return euclideanSimilarity;
    case "dot":
      return dotSimilarity;
    default:
      return cosineSimilarity;
  }
}
