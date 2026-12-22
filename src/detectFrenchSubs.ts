import type { Detection, Stream } from "./types.js";

const HIGH_CONFIDENCE_PATTERNS: Array<[RegExp, string]> = [
  [/\bVO[ .-]?ST[ .-]?FR\b/i, "VOSTFR"],
  [/\b(?:ST|SUBS?|SUBTITLES?|SOUS[ .-]?TITRES?)[ .:=+-]*(?:FR|FRA|FRE|FRENCH|FRAN[ÇC]AIS)\b/i, "French subtitles"],
  [/\bSUB[\s._-]?FRENCH\b/i, "SUBFRENCH"],
  [/\bFRENCH[\s._-]?SUBS?\b/i, "FRENCH SUB"],
  [/\bFR(?:ENCH)?[\s._-]?SUBS?\b/i, "FR SUB"],
  [/\bSUBS?[\s._-]?(?:FR|FRA|FRE)\b/i, "SUB FR"],
  [/\b(?:FR|FRA|FRE)[\s._-]?SUBTITLES?\b/i, "French subtitle tag"],
  [/\bSOUS[\s._-]?TITRES?[\s._-]?(?:FR|FRANCAIS|FRANÇAIS)\b/i, "Sous-titres FR"]
];

const MEDIUM_CONFIDENCE_PATTERNS: Array<[RegExp, string]> = [
  [/\bMULTI[\s._-]?SUBS?\b/i, "MULTI SUBS"],
  [/\bSUBS?[\s._-]?MULTI\b/i, "SUBS MULTI"],
  [/\bFRA\b/i, "FRA language tag"],
  [/\bFRE\b/i, "FRE language tag"]
];

const FRENCH_LANGUAGE_VALUES = new Set(["fr", "fra", "fre", "french", "français", "francais"]);

function baseText(stream: Stream): string {
  return [stream.name, stream.title, stream.description]
    .filter((value): value is string => typeof value === "string")
    .join(" | ");
}

function isFrenchValue(value: unknown): boolean {
  return typeof value === "string" && FRENCH_LANGUAGE_VALUES.has(value.trim().toLowerCase());
}

function objectHasFrenchLanguage(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return [obj.lang, obj.language, obj.languageCode, obj.locale, obj.name].some(isFrenchValue);
}

function objectLooksLikeSubtitle(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return [obj.type, obj.kind, obj.codecType, obj.trackType]
    .some(v => typeof v === "string" && /(subtitle|subtitles|text)/i.test(v));
}

function hasExplicitFrenchEmbeddedSubtitleMetadata(stream: Stream): boolean {
  const candidates = [stream["tracks"], stream["mediaInfo"], stream["mediainfo"]];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      for (const item of candidate) {
        if (objectLooksLikeSubtitle(item) && objectHasFrenchLanguage(item)) return true;
      }
    }
    if (objectLooksLikeSubtitle(candidate) && objectHasFrenchLanguage(candidate)) return true;
  }
  return false;
}

function hasExternalFrenchSubtitle(stream: Stream): boolean {
  if (!Array.isArray(stream.subtitles)) return false;
  return stream.subtitles.some(subtitle => {
    const french = [subtitle.lang, subtitle.language, subtitle.name].some(isFrenchValue);
    return french && typeof subtitle.url === "string" && subtitle.url.length > 0;
  });
}

export function detectFrenchEmbeddedSubs(stream: Stream): Detection {
  const text = baseText(stream).replaceAll("_", " ");
  let score = 0;
  const reasons: string[] = [];

  if (hasExplicitFrenchEmbeddedSubtitleMetadata(stream)) {
    score = 100;
    reasons.push("French embedded subtitle track metadata");
  }

  let hasHighTag = false;
  for (const [pattern, reason] of HIGH_CONFIDENCE_PATTERNS) {
    if (pattern.test(text)) {
      hasHighTag = true;
      reasons.push(reason);
    }
  }
  if (hasHighTag) score = Math.max(score, 60);

  if (score === 0) {
    let hasMediumTag = false;
    for (const [pattern, reason] of MEDIUM_CONFIDENCE_PATTERNS) {
      if (pattern.test(text)) {
        hasMediumTag = true;
        reasons.push(reason);
      }
    }
    if (hasMediumTag) score = 15;
  }

  // Stremio's `subtitles` array often describes external subtitle URLs.
  // It is useful context, but not proof that the subtitle is embedded in the video file.
  if (hasExternalFrenchSubtitle(stream) && score === 0) {
    reasons.push("External French subtitle available (not counted as embedded)");
  }

  const confidence = score >= 60 ? "high" : score >= 15 ? "medium" : "none";
  return { score, confidence, reasons: [...new Set(reasons)] };
}


