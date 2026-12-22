export type Stream = {
  name?: string; title?: string; description?: string; url?: string; externalUrl?: string;
  infoHash?: string; fileIdx?: number; behaviorHints?: Record<string, unknown>;
  subtitles?: Array<{id?: string; url?: string; lang?: string; language?: string; name?: string}>;
  [key: string]: unknown;
};
export type StreamResponse = { streams?: Stream[]; cacheMaxAge?: number; staleRevalidate?: number; staleError?: number };
export type Detection = { score: number; confidence: "high" | "medium" | "none"; reasons: string[] };
export type RankedStream = { stream: Stream; detection: Detection; originalIndex: number };
