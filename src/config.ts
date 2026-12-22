export const timeoutMs = Number(process.env.UPSTREAM_TIMEOUT_MS ?? 8000);
export const keepUnknown = (process.env.KEEP_UNKNOWN_STREAMS ?? "true").toLowerCase() === "true";
export const annotateStreams = (process.env.ANNOTATE_STREAMS ?? "true").toLowerCase() === "true";
export const prioritizeFrenchAudio = (process.env.PRIORITIZE_FRENCH_AUDIO ?? "true").toLowerCase() === "true";
export const annotateFrenchAudio = (process.env.ANNOTATE_FRENCH_AUDIO ?? "true").toLowerCase() === "true";
export const upstreamAddons = (process.env.UPSTREAM_ADDONS ?? "").split(",").map(v => v.trim()).filter(Boolean);
