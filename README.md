# Semantic Chunker — Smart Text Splitting for RAG

> Multi-strategy chunking engine for retrieval-augmented generation pipelines. TypeScript-first. Zero dependencies.

## What You Get

- **5 chunking strategies** — fixed, sentence, paragraph, recursive, semantic (embedding-based)
- **Any embedding provider** — OpenAI, Cohere, local models — just pass a function
- **Arabic/RTL support** — recognizes Arabic sentence terminators (؟ ۔ ؛)
- **Sync + Async API** — `chunkSync()` for simple strategies, `chunk()` for embeddings
- **Similarity toolkit** — cosine, euclidean, dot product built in

## Install

```bash
npm install @arksolutions/semantic-chunker
```

## Quick Example

```ts
import { chunkSync, chunk } from "@arksolutions/semantic-chunker";

// Simple — sentence-based
const chunks = chunkSync(document, { strategy: "sentence", chunkSize: 500 });

// Smart — embedding-based topic detection
const chunks = await chunk(document, {
  strategy: "semantic",
  embeddingFn: myEmbeddingFunction,
  similarityThreshold: 0.5,
});
```

## Strategies

| Strategy | Best For | Async Required |
|----------|----------|---------------|
| `fixed` | Uniform chunks, simple use cases | No |
| `sentence` | General purpose (default) | No |
| `paragraph` | Well-structured documents | No |
| `recursive` | Mixed content, LangChain-style | No |
| `semantic` | Topic-aware splitting | Yes |

## License

MIT — [Ark Solutions](https://arksolutionsglobal.com)
