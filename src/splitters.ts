/**
 * Text splitting utilities
 *
 * Handles sentence detection for multiple languages including Arabic/RTL text.
 */

// Arabic sentence terminators
const AR_PERIOD = "\u06D4";        // Arabic full stop ۔
const AR_QUESTION = "\u061F";      // Arabic question mark ؟
const AR_COMMA = "\u060C";         // Arabic comma ،
const AR_SEMICOLON = "\u061B";     // Arabic semicolon ؛

/**
 * Split text into sentences — language-aware
 *
 * Handles English, Arabic, and mixed text. Recognizes both Latin and
 * Arabic sentence terminators.
 */
export function splitSentences(text: string, rtlAware = false): string[] {
  if (!text || text.trim().length === 0) return [];

  // Build terminator pattern
  let pattern: RegExp;
  if (rtlAware) {
    // Include Arabic terminators
    pattern = new RegExp(
      `(?<=[.!?${AR_PERIOD}${AR_QUESTION}])\\s+|(?<=\\n)\\s*`,
      "g"
    );
  } else {
    pattern = /(?<=[.!?])\s+|(?<=\n)\s*/g;
  }

  const sentences = text
    .split(pattern)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  return sentences;
}

/**
 * Split text into paragraphs
 */
export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

/**
 * Split text by fixed character count with overlap
 */
export function splitFixed(
  text: string,
  chunkSize: number,
  overlap: number
): string[] {
  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    let chunk = text.slice(start, end);

    // Try to break at word boundary if not at end
    if (end < text.length) {
      const lastSpace = chunk.lastIndexOf(" ");
      if (lastSpace > chunkSize * 0.5) {
        chunk = chunk.slice(0, lastSpace);
      }
    }

    chunks.push(chunk.trim());
    start += chunk.length - overlap;

    // Prevent infinite loop
    if (start <= chunks.length - 1 && chunks[chunks.length - 1] === chunk) {
      start = end;
    }
  }

  return chunks.filter((c) => c.length > 0);
}

/**
 * Recursive text splitting — tries separators in order
 *
 * Similar to LangChain's RecursiveCharacterTextSplitter concept.
 */
export function splitRecursive(
  text: string,
  chunkSize: number,
  separators: string[] = ["\n\n", "\n", ". ", " "]
): string[] {
  if (text.length <= chunkSize) {
    return [text];
  }

  // Find the first separator that produces splits
  for (const sep of separators) {
    const parts = text.split(sep);
    if (parts.length > 1) {
      const chunks: string[] = [];
      let current = "";

      for (const part of parts) {
        const candidate = current ? current + sep + part : part;

        if (candidate.length > chunkSize && current.length > 0) {
          chunks.push(current.trim());
          current = part;
        } else {
          current = candidate;
        }
      }

      if (current.trim().length > 0) {
        chunks.push(current.trim());
      }

      // If any chunk is still too large, recurse with next separators
      const remainingSeps = separators.slice(separators.indexOf(sep) + 1);
      if (remainingSeps.length > 0) {
        return chunks.flatMap((c) =>
          c.length > chunkSize
            ? splitRecursive(c, chunkSize, remainingSeps)
            : [c]
        );
      }

      return chunks;
    }
  }

  // Fallback: fixed-size split
  return splitFixed(text, chunkSize, 0);
}
