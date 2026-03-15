/**
 * @arksolutions/semantic-chunker
 *
 * Semantic text chunking for RAG pipelines.
 * Multi-strategy, multi-model, Arabic/RTL aware.
 *
 * @author Ark Solutions
 * @license MIT
 */

export { chunk, chunkSync } from "./chunker";
export { cosineSimilarity, euclideanSimilarity, dotSimilarity } from "./similarity";
export { splitSentences, splitParagraphs, splitFixed, splitRecursive } from "./splitters";

export type {
  Chunk,
  ChunkOptions,
  RecursiveChunkOptions,
  EmbeddingFn,
  SimilarityMetric,
  ChunkingStrategy,
} from "./types";
