import { detectFrenchAudio } from "./detectFrenchAudio.js";
import { detectFrenchEmbeddedSubs } from "./detectFrenchSubs.js";
import type { Stream } from "./types.js";

export type Mode = "vf" | "stfr";

function classify(stream: Stream, mode: Mode) {
  const text = [stream.name, stream.title, stream.description].join(" ").replaceAll("_", " ");
  const detection = mode === "vf" ? detectFrenchAudio(stream) : detectFrenchEmbeddedSubs(stream);
  const vo = mode === "stfr" && /\bVO[ .-]?ST[ .-]?FR\b/i.test(text);
  const resolution = Number(text.match(/\b(2160|1440|1080|720|576|480)p?\b/i)?.[1] ??
    (/\b4K\b/i.test(text) ? 2160 : 0));
  return { stream, text, detection, vo, resolution };
}

function compact({ stream, text, vo, resolution }: ReturnType<typeof classify>, mode: Mode): Stream {
  const label = mode === "vf" ? "VF" : vo ? "VOSTFR" : "ST FR";
  const size = text.match(/\b\d+(?:[.,]\d+)?\s*[GMT](?:i?B|o)\b/i)?.[0];
  const source = text.match(/\b(?:Blu[ .-]?Ray|WEB[ .-]?DL|WEBRip|HDTV|REMUX)\b/i)?.[0];
  const codec = text.match(/\b(?:HEVC|[hx]\.?26[45]|AV1)\b/i)?.[0];
  const provider = stream.name
    ?.replace(/\b(?:2160|1440|1080|720|576|480)p?\b|\b(?:4K|VF|VOSTFR)\b/gi, "")
    .replace(/\s+/g, " ").trim();
  const filename = stream.behaviorHints?.filename;
  const raw = stream.title?.trim().split(/\r?\n/)[0] ||
    (typeof filename === "string" && filename.split(/[\\/]/).pop()) ||
    stream.description?.trim().split(/\r?\n/)[0] || "";
  const displayName = raw.replace(/\.(mkv|mp4|avi|m4v|webm)$/i, "")
    .replace(/[._]+/g, " ")
    .replace(/\b(?:VO[ -]?ST[ -]?FR|VF|STFR|4K|(?:2160|1440|1080|720|576|480)p|Blu[ -]?Ray|WEB[ -]?DL|WEBRip|HDTV|REMUX|HEVC|[hx] ?26[45]|AV1)\b/gi, "")
    .replace(/\s+/g, " ").trim();
  const details = [source, codec, size].filter(Boolean).join(" · ");
  const title = [displayName, provider, details].filter(Boolean).join("\n") || raw || "Vidéo";
  return {
    ...stream,
    name: resolution ? label + "\n" + (resolution === 2160 ? "4K" : resolution + "p") : label,
    title,
    description: title
  };
}

export function rankStreams(streams: Stream[], mode: Mode): Stream[] {
  return streams.map(stream => classify(stream, mode))
    .filter(item => item.detection.confidence === "high")
    .sort((a, b) => Number(b.vo) - Number(a.vo) ||
      b.detection.score - a.detection.score || b.resolution - a.resolution)
    .map(item => compact(item, mode));
}

