import type { Detection, Stream } from "./types.js";

const FRENCH_LANGUAGE_VALUES = new Set([
  "fr", "fra", "fre", "french", "français", "francais"
]);

// Release tags that are strong evidence of a French audio track.
// Keep these independent from subtitle detection: VOSTFR/SUBFRENCH must never become VF.
const STRONG_RELEASE_PATTERNS: Array<[RegExp, number, string]> = [
  [/\bTRUE[\s._-]?FRENCH\b/i, 98, "TRUEFRENCH"],
  [/\bVF\b/i, 82, "VF release tag"],
  [/\bVFF\b/i, 96, "VFF (France French dub)"],
  [/\bVFQ\b/i, 95, "VFQ (Québec French dub)"],
  [/\bVFI\b/i, 94, "VFI (international French dub)"],
  [/\bVF2\b/i, 97, "VF2 (multiple French dubs)"],
  [/\bVOF\b/i, 96, "VOF (original French audio)"],
  [/\b(?:AUDIO|DUB(?:BED)?|LANG(?:UAGE)?)[\s._:=+-]*(?:FR|FRA|FRE|FRENCH|FRAN[ÇC]AIS)\b/i, 92, "Explicit French audio tag"],
  [/\b(?:FR|FRA|FRE|FRENCH|FRAN[ÇC]AIS)[\s._:=+-]*(?:AUDIO|DUB(?:BED)?)\b/i, 92, "Explicit French audio tag"],
  [/\b(?:MULTI|DUAL)[\s._-]*(?:AUDIO)?[^|\n]{0,48}\b(?:VFF|VFQ|VFI|VF2|VOF|TRUE[\s._-]?FRENCH)\b/i, 94, "French audio inside MULTI/DUAL tag"],
  [/\b(?:VFF|VFQ|VFI|VF2|VOF|TRUE[\s._-]?FRENCH)\b[^|\n]{0,48}\b(?:MULTI|DUAL)\b/i, 94, "French audio inside MULTI/DUAL tag"]
];

// Common release tag. In scene/P2P naming, a standalone FRENCH normally means French audio,
// but we only accept it after subtitle-only contexts have been removed/guarded below.
const CLEAN_FRENCH_RELEASE_PATTERNS: Array<[RegExp, number, string]> = [
  [/\bFRENCH\b/i, 78, "Standalone FRENCH release tag"],
  [/\bFRAN[ÇC]AIS\b/i, 76, "Standalone French release tag"],

];

const SUBTITLE_CONTEXT_PATTERNS = [
  /\bVOST(?:FR)?\b/i,
  /\bVO[ .-]?ST[ .-]?FR\b/i,
  /\bSUB(?:S|TITLE|TITLES)?[\s._:=+-]*(?:FR|FRA|FRE|FRENCH|FRAN[ÇC]AIS)\b/i,
  /\b(?:FR|FRA|FRE|FRENCH|FRAN[ÇC]AIS)[\s._:=+-]*(?:SUBS?|SUBTITLES?)\b/i,
  /\bSUB[\s._-]?FRENCH\b/i,
  /\bMULTI[\s._-]?SUBS?\b/i,
  /\bSUBS?[\s._-]?MULTI\b/i,
  /\bSOUS[\s._-]?TITRES?\b/i,
  /\bSTFR\b/i,
  /\bFORCED[\s._-]?(?:FR|FRA|FRE|FRENCH)\b/i,
  /\b(?:FR|FRA|FRE|FRENCH)[\s._-]?FORCED\b/i
];

const ORIGINAL_LANGUAGE_NEGATIVES = [
  /\bVO(?:ST)?(?:EN|ENG)\b/i,
  /\bENGLISH[\s._-]?AUDIO\b/i,
  /\bAUDIO[\s._-]?ENGLISH\b/i
];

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
  return [obj.lang, obj.language, obj.languageCode, obj.locale, obj.name, obj.title].some(isFrenchValue);
}

function objectLooksLikeAudio(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return [obj.type, obj.kind, obj.codecType, obj.trackType, obj.streamType]
    .some(v => typeof v === "string" && /audio/i.test(v));
}

function collectionHasFrenchAudio(value: unknown, assumeAudio = false): boolean {
  if (Array.isArray(value)) {
    return value.some(item =>
      (assumeAudio && (isFrenchValue(item) || objectHasFrenchLanguage(item))) ||
      (objectLooksLikeAudio(item) && objectHasFrenchLanguage(item))
    );
  }
  if (assumeAudio && (isFrenchValue(value) || objectHasFrenchLanguage(value))) return true;
  return objectLooksLikeAudio(value) && objectHasFrenchLanguage(value);
}

function hasExplicitFrenchAudioMetadata(stream: Stream): boolean {
  // Keys whose semantics already imply audio.
  for (const key of ["audioTracks", "audio", "audios", "audioLanguages", "audio_languages"]) {
    if (collectionHasFrenchAudio(stream[key], true)) return true;
  }

  // Generic track containers require each matching item to explicitly identify itself as audio.
  for (const key of ["tracks", "mediaInfo", "mediainfo", "media", "streams"]) {
    if (collectionHasFrenchAudio(stream[key], false)) return true;
  }

  return false;
}

function hasFrenchLanguageHint(stream: Stream): boolean {
  for (const key of ["language", "languages", "lang", "locale"]) {
    const value = stream[key];
    if (isFrenchValue(value)) return true;
    if (Array.isArray(value) && value.some(isFrenchValue)) return true;
  }
  return false;
}

function maxPatternScore(text: string, patterns: Array<[RegExp, number, string]>): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];
  for (const [pattern, patternScore, reason] of patterns) {
    if (pattern.test(text)) {
      score = Math.max(score, patternScore);
      reasons.push(reason);
    }
  }
  return { score, reasons };
}

export function detectFrenchAudio(stream: Stream): Detection {
  const text = baseText(stream).replaceAll("_", " ");
  let score = 0;
  const reasons: string[] = [];

  if (hasExplicitFrenchAudioMetadata(stream)) {
    score = 100;
    reasons.push("French audio track metadata");
  }

  const strong = maxPatternScore(text, STRONG_RELEASE_PATTERNS);
  score = Math.max(score, strong.score);
  reasons.push(...strong.reasons);

  const subtitleContext = SUBTITLE_CONTEXT_PATTERNS.some(pattern => pattern.test(text));

  // Only interpret generic FRENCH/VF as audio if the same release text does not frame French as subtitles.
  // Explicit VFF/VFQ/etc above remain valid even when French subtitles are also present.
  if (!subtitleContext) {
    const clean = maxPatternScore(text, CLEAN_FRENCH_RELEASE_PATTERNS);
    score = Math.max(score, clean.score);
    reasons.push(...clean.reasons);
  } else if (score === 0) {
    reasons.push("French mention belongs to subtitle context");
  }

  // A generic language field is useful, but less reliable than an actual audio-track object.
  if (score === 0 && hasFrenchLanguageHint(stream)) {
    score = 35;
    reasons.push("Generic French language metadata (audio not explicit)");
  }

  // MULTI by itself is deliberately not enough. On French trackers it often includes French,
  // but globally it only means more than one language and would create too many false positives.
  if (score === 0 && /\bMULTI\b/i.test(text)) {
    reasons.push("MULTI alone is not proof of French audio");
  }

  // If the only evidence is a weak generic language hint and the release explicitly says English/VO audio,
  // downgrade it rather than promoting it as VF.
  if (score > 0 && score < 70 && ORIGINAL_LANGUAGE_NEGATIVES.some(pattern => pattern.test(text))) {
    score = Math.min(score, 10);
    reasons.push("Conflicting non-French audio tag");
  }

  const confidence = score >= 70 ? "high" : score >= 20 ? "medium" : "none";
  return { score, confidence, reasons: [...new Set(reasons)] };
}


