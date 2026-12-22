import type { Stream, StreamResponse } from "./types.js";
function streamUrlFromManifest(manifestUrl: string, type: string, id: string): string {
  const url = new URL(manifestUrl);
  url.pathname = url.pathname.replace(/manifest\.json\/?$/i, `stream/${encodeURIComponent(type)}/${encodeURIComponent(id)}.json`);
  return url.toString();
}
export async function fetchUpstreamStreams(manifestUrl: string, type: string, id: string, timeoutMs: number): Promise<Stream[]> {
  const endpoint = streamUrlFromManifest(manifestUrl,type,id); const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    console.log(`[upstream] requesting ${type}/${id}`);
    const response = await fetch(endpoint,{headers:{accept:"application/json","user-agent":"stremio-fr-embedded/1.0"},signal:controller.signal});
    console.log(`[upstream] response HTTP ${response.status}`);
    if (!response.ok) { const body = await response.text(); console.error(`[upstream] error ${response.status}:`, body.slice(0,500)); throw new Error(`HTTP ${response.status}`); }
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("application/json")) { const body = await response.text(); console.error("[upstream] expected JSON but received:", contentType || "unknown", body.slice(0,200)); throw new Error("Upstream response is not JSON"); }
    const data = await response.json() as StreamResponse;
    console.log(`[upstream] received ${Array.isArray(data.streams) ? data.streams.length : 0} streams`);
    return Array.isArray(data.streams) ? data.streams : [];
  } finally { clearTimeout(timeout); }
}
export async function fetchAllUpstreams(manifestUrls: string[], type: string, id: string, timeoutMs: number): Promise<Stream[]> {
  const results = await Promise.allSettled(manifestUrls.map(u => fetchUpstreamStreams(u,type,id,timeoutMs))); const streams: Stream[] = [];
  results.forEach((r,i) => { if (r.status === "fulfilled") streams.push(...r.value); else console.error(`[upstream ${i+1}] failed:`, r.reason instanceof Error ? r.reason.message : r.reason); });
  return streams;
}
