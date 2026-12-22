import { detectFrenchAudio } from "./detectFrenchAudio.js";
import { detectFrenchEmbeddedSubs } from "./detectFrenchSubs.js";
import type { Detection, Stream } from "./types.js";

type ClassifiedStream = {
  stream: Stream;
  audio: Detection;
  subtitles: Detection;
  originalIndex: number;
};

function parseResolution(stream: Stream): number {
  const text = `${stream.name ?? ""} ${stream.title ?? ""} ${stream.description ?? ""}`;
  const m = text.match(/\b(2160|1440|1080|720|576|480)p?\b/i);
  if (m) return Number(m[1]);
  if (/\b4K\b/i.test(text)) return 2160;
  return 0;
}

function prependMarkers(stream: Stream, markers: string[]): Stream {
  if (markers.length === 0) return stream;
  const marker = markers.join(" • ");
  const name = typeof stream.name === "string" ? stream.name : "";
  const title = typeof stream.title === "string" ? stream.title : "";
  return {
    ...stream,
    name: name ? `${marker} • ${name}` : marker,
    title: title ? `${marker}\n${title}` : marker
  };
}

function confidenceRank(detection: Detection): number {
  if (detection.confidence === "high") return 2;
  if (detection.confidence === "medium") return 1;
  return 0;
}

export function rankStreams(
  streams: Stream[],
  options: {
    keepUnknown: boolean;
    annotateStreams: boolean;
    prioritizeFrenchAudio: boolean;
    annotateFrenchAudio: boolean;
  }
): Stream[] {
  const ranked: ClassifiedStream[] = streams.map((stream, originalIndex) => ({
    stream,
    audio: detectFrenchAudio(stream),
    subtitles: detectFrenchEmbeddedSubs(stream),
    originalIndex
  }));

  ranked.sort((a, b) => {
    const category = (item: ClassifiedStream): number => {
      if (options.prioritizeFrenchAudio && item.audio.confidence === "high") return 4;
      if (item.subtitles.confidence === "high") return 3;
      if (options.prioritizeFrenchAudio && item.audio.confidence === "medium") return 2;
      if (item.subtitles.confidence === "medium") return 1;
      return 0;
    };

    const categoryDiff = category(b) - category(a);
    if (categoryDiff !== 0) return categoryDiff;

    if (options.prioritizeFrenchAudio && confidenceRank(a.audio) === confidenceRank(b.audio)) {
      const audioScoreDiff = b.audio.score - a.audio.score;
      if (audioScoreDiff !== 0) return audioScoreDiff;
    }

    const subtitleScoreDiff = b.subtitles.score - a.subtitles.score;
    if (subtitleScoreDiff !== 0) return subtitleScoreDiff;

    return parseResolution(b.stream) - parseResolution(a.stream) || a.originalIndex - b.originalIndex;
  });

  return ranked
    .filter(({ audio, subtitles }) =>
      options.keepUnknown ||
      audio.confidence !== "none" ||
      subtitles.confidence !== "none"
    )
    .map(({ stream, audio, subtitles }) => {
      const markers: string[] = [];

      if (options.annotateFrenchAudio && audio.confidence !== "none") {
        markers.push(audio.confidence === "high" ? "🇫🇷 VF AUDIO" : "🟠 VF POSSIBLE");
      }

      if (options.annotateStreams && subtitles.confidence !== "none") {
        markers.push(subtitles.confidence === "high" ? "🇫🇷 FR SUB EMBEDDED" : "🟡 FR SUB POSSIBLE");
      }

      return prependMarkers(stream, markers);
    });
}
