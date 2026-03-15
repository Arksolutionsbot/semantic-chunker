/**
 * Types for semantic-chunker
 */

/** A chunk of text with metadata */
export interface Chunk {
  /** The chunk text content */
  text: string;
  /** Start character index in original document */
  startIndex: number;
  /** End character index in original document */
  endIndex: number;
  /** Chunk index (0-based) */
  index: number;
  /** Embedding vector (if computed) */
  embedding?: number[];
  /** Metadata from the document */
  metadata?: Record<string, unknown>;
}

/** Embedding function signature */
export type EmbeddingFn = (texts: string[]) => Promise<number[][]>;

/** Similarity metric */
export type SimilarityMetric = "cosine" | "euclidean" | "dot";

/** Chunking strategy */
export type ChunkingStrategy =
  | "fixed"
  | "sentence"
  | "paragraph"
  | "semantic"
  | "recursive";

/** Options for text chunking */
export interface ChunkOptions {
  /** Chunking strategy. Default: "sentence" */
  strategy?: ChunkingStrategy;

  /** Target chunk size in characters. Default: 1000 */
  chunkSize?: number;

  /** Overlap between adjacent chunks in characters. Default: 200 */
  overlap?: number;

  /** Minimum chunk size. Chunks smaller than this get merged. Default: 100 */
  minChunkSize?: number;

  /** Maximum chunk size. Hard limit. Default: 2000 */
  maxChunkSize?: number;

  /**
   * For semantic strategy: similarity threshold (0-1).
   * Sentences below this threshold become chunk boundaries. Default: 0.5
   */
  similarityThreshold?: number;

  /** Similarity metric for semantic chunking. Default: "cosine" */
  similarityMetric?: SimilarityMetric;

  /** Embedding function for semantic chunking */
  embeddingFn?: EmbeddingFn;

  /** Whether to compute and attach embeddings to chunks. Default: false */
  computeEmbeddings?: boolean;

  /** Metadata to attach to all chunks */
  metadata?: Record<string, unknown>;

  /** Custom sentence splitter function */
  sentenceSplitter?: (text: string) => string[];

  /**
   * Enable RTL/Arabic-aware sentence splitting.
   * When true, recognizes Arabic sentence terminators. Default: false
   */
  rtlAware?: boolean;
}

/** Recursive chunking options (extends ChunkOptions) */
export interface RecursiveChunkOptions extends ChunkOptions {
  /** Separators to try in order. Default: ["\n\n", "\n", ". ", " "] */
  separators?: string[];
}
