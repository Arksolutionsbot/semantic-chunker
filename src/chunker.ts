/**
 * Core chunking engine
 */

import type { Chunk, ChunkOptions, RecursiveChunkOptions } from "./types";
import { getSimilarityFn } from "./similarity";
import {
  splitSentences,
  splitParagraphs,
  splitFixed,
  splitRecursive,
} from "./splitters";

const DEFAULT_OPTIONS: Required<
  Omit<ChunkOptions, "embeddingFn" | "metadata" | "sentenceSplitter">
> = {
  strategy: "sentence",
  chunkSize: 1000,
  overlap: 200,
  minChunkSize: 100,
  maxChunkSize: 2000,
  similarityThreshold: 0.5,
  similarityMetric: "cosine",
  computeEmbeddings: false,
  rtlAware: false,
};

/**
 * Apply overlap to a list of raw text segments
 */
function applyOverlap(segments: string[], overlap: number): string[] {
  if (overlap <= 0 || segments.length <= 1) return segments;

  const result: string[] = [];

  for (let i = 0; i < segments.length; i++) {
    let text = segments[i];

    // Prepend overlap from previous segment
    if (i > 0) {
      const prev = segments[i - 1];
      const overlapText = prev.slice(-overlap);
      // Try to break at word boundary
      const spaceIdx = overlapText.indexOf(" ");
      const cleanOverlap = spaceIdx >= 0 ? overlapText.slice(spaceIdx + 1) : overlapText;
      text = cleanOverlap + " " + text;
    }

    result.push(text.trim());
  }

  return result;
}

/**
 * Merge small chunks into neighbors
 */
function mergeSmallChunks(segments: string[], minSize: number): string[] {
  if (segments.length <= 1) return segments;

  const merged: string[] = [];
  let buffer = "";

  for (const seg of segments) {
    if (buffer.length > 0 && buffer.length + seg.length + 1 <= minSize * 3) {
      buffer += " " + seg;
    } else if (buffer.length > 0) {
      merged.push(buffer);
      buffer = seg;
    } else {
      buffer = seg;
    }
  }

  if (buffer.length > 0) {
    if (merged.length > 0 && buffer.length < minSize) {
      merged[merged.length - 1] += " " + buffer;
    } else {
      merged.push(buffer);
    }
  }

  return merged;
}

/**
 * Create Chunk objects from text segments
 */
function buildChunks(
  segments: string[],
  originalText: string,
  metadata?: Record<string, unknown>
): Chunk[] {
  const chunks: Chunk[] = [];
  let searchFrom = 0;

  for (let i = 0; i < segments.length; i++) {
    const text = segments[i];
    const startIndex = originalText.indexOf(text.slice(0, 50), searchFrom);
    const actualStart = startIndex >= 0 ? startIndex : searchFrom;

    chunks.push({
      text,
      startIndex: actualStart,
      endIndex: actualStart + text.length,
      index: i,
      metadata: metadata ? { ...metadata } : undefined,
    });

    if (startIndex >= 0) {
      searchFrom = startIndex + 1;
    }
  }

  return chunks;
}

/**
 * Semantic chunking — groups sentences by embedding similarity
 */
async function semanticChunk(
  text: string,
  options: Required<
    Omit<ChunkOptions, "embeddingFn" | "metadata" | "sentenceSplitter">
  > &
    Pick<ChunkOptions, "embeddingFn" | "sentenceSplitter">
): Promise<string[]> {
  if (!options.embeddingFn) {
    throw new Error(
      "embeddingFn is required for semantic chunking strategy. " +
        "Provide an embedding function, e.g.: (texts) => openai.embeddings.create(...)"
    );
  }

  const splitter = options.sentenceSplitter || ((t: string) => splitSentences(t, options.rtlAware));
  const sentences = splitter(text);

  if (sentences.length <= 1) return sentences;

  // Get embeddings for all sentences
  const embeddings = await options.embeddingFn(sentences);
  const simFn = getSimilarityFn(options.similarityMetric);

  // Calculate similarity between consecutive sentences
  const similarities: number[] = [];
  for (let i = 0; i < embeddings.length - 1; i++) {
    similarities.push(simFn(embeddings[i], embeddings[i + 1]));
  }

  // Group sentences: start a new chunk when similarity drops below threshold
  const groups: string[][] = [[]];
  let currentGroup = groups[0];
  let currentLength = 0;

  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i];

    // Check if we should break here
    const shouldBreak =
      i > 0 &&
      (similarities[i - 1] < options.similarityThreshold ||
        currentLength + sentence.length > options.maxChunkSize);

    if (shouldBreak) {
      const newGroup: string[] = [];
      groups.push(newGroup);
      currentGroup = newGroup;
      currentLength = 0;
    }

    currentGroup.push(sentence);
    currentLength += sentence.length;
  }

  return groups.map((g) => g.join(" "));
}

/**
 * Chunk text using the specified strategy
 *
 * @example
 * ```ts
 * import { chunk } from "@arksolutions/semantic-chunker";
 *
 * // Simple sentence-based chunking
 * const chunks = await chunk("Your long document text...", {
 *   strategy: "sentence",
 *   chunkSize: 500,
 *   overlap: 50,
 * });
 *
 * // Semantic chunking with embeddings
 * const chunks = await chunk(text, {
 *   strategy: "semantic",
 *   embeddingFn: async (texts) => {
 *     const res = await openai.embeddings.create({
 *       model: "text-embedding-3-small",
 *       input: texts,
 *     });
 *     return res.data.map(d => d.embedding);
 *   },
 *   similarityThreshold: 0.5,
 * });
 * ```
 */
export async function chunk(
  text: string,
  options: ChunkOptions | RecursiveChunkOptions = {}
): Promise<Chunk[]> {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  if (!text || text.trim().length === 0) return [];

  let segments: string[];

  switch (opts.strategy) {
    case "fixed":
      segments = splitFixed(text, opts.chunkSize, opts.overlap);
      break;

    case "paragraph":
      segments = splitParagraphs(text);
      segments = applyOverlap(segments, opts.overlap);
      break;

    case "sentence": {
      const splitter = options.sentenceSplitter || ((t: string) => splitSentences(t, opts.rtlAware));
      const sentences = splitter(text);
      // Group sentences to fit within chunkSize
      segments = [];
      let current = "";
      for (const s of sentences) {
        if (current.length + s.length + 1 > opts.chunkSize && current.length > 0) {
          segments.push(current.trim());
          current = s;
        } else {
          current = current ? current + " " + s : s;
        }
      }
      if (current.trim()) segments.push(current.trim());
      segments = applyOverlap(segments, opts.overlap);
      break;
    }

    case "recursive": {
      const recursiveOpts = options as RecursiveChunkOptions;
      segments = splitRecursive(
        text,
        opts.chunkSize,
        recursiveOpts.separators
      );
      break;
    }

    case "semantic":
      segments = await semanticChunk(text, {
        ...opts,
        embeddingFn: options.embeddingFn,
        sentenceSplitter: options.sentenceSplitter,
      });
      break;

    default:
      throw new Error(`Unknown chunking strategy: ${opts.strategy}`);
  }

  // Merge small chunks
  segments = mergeSmallChunks(segments, opts.minChunkSize);

  // Enforce max chunk size
  segments = segments.flatMap((s) =>
    s.length > opts.maxChunkSize
      ? splitFixed(s, opts.maxChunkSize, 0)
      : [s]
  );

  // Build chunk objects
  const chunks = buildChunks(segments, text, options.metadata);

  // Optionally compute embeddings
  if (opts.computeEmbeddings && options.embeddingFn) {
    const embeddings = await options.embeddingFn(
      chunks.map((c) => c.text)
    );
    for (let i = 0; i < chunks.length; i++) {
      chunks[i].embedding = embeddings[i];
    }
  }

  return chunks;
}

/**
 * Synchronous chunking — all strategies except "semantic"
 */
export function chunkSync(
  text: string,
  options: Omit<ChunkOptions, "embeddingFn" | "computeEmbeddings"> = {}
): Chunk[] {
  if (options.strategy === "semantic") {
    throw new Error("Semantic strategy requires async chunk(). Use chunk() instead.");
  }

  const opts = { ...DEFAULT_OPTIONS, ...options, computeEmbeddings: false };

  if (!text || text.trim().length === 0) return [];

  let segments: string[];

  switch (opts.strategy) {
    case "fixed":
      segments = splitFixed(text, opts.chunkSize, opts.overlap);
      break;

    case "paragraph":
      segments = splitParagraphs(text);
      segments = applyOverlap(segments, opts.overlap);
      break;

    case "sentence": {
      const splitter = options.sentenceSplitter || ((t: string) => splitSentences(t, opts.rtlAware));
      const sentences = splitter(text);
      segments = [];
      let current = "";
      for (const s of sentences) {
        if (current.length + s.length + 1 > opts.chunkSize && current.length > 0) {
          segments.push(current.trim());
          current = s;
        } else {
          current = current ? current + " " + s : s;
        }
      }
      if (current.trim()) segments.push(current.trim());
      segments = applyOverlap(segments, opts.overlap);
      break;
    }

    case "recursive": {
      const recursiveOpts = options as RecursiveChunkOptions;
      segments = splitRecursive(
        text,
        opts.chunkSize,
        recursiveOpts.separators
      );
      break;
    }

    default:
      throw new Error(`Unknown strategy: ${opts.strategy}. Use chunk() for semantic.`);
  }

  segments = mergeSmallChunks(segments, opts.minChunkSize);
  segments = segments.flatMap((s) =>
    s.length > opts.maxChunkSize
      ? splitFixed(s, opts.maxChunkSize, 0)
      : [s]
  );

  return buildChunks(segments, text, options.metadata);
}
