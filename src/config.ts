export const timeoutMs = Number(process.env.UPSTREAM_TIMEOUT_MS ?? 8000);
export const upstreamAddons = (process.env.UPSTREAM_ADDONS ?? "").split(",").map(v => v.trim()).filter(Boolean);
