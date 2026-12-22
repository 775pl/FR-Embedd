import type { VercelRequest, VercelResponse } from "@vercel/node";
import { annotateFrenchAudio, annotateStreams, keepUnknown, prioritizeFrenchAudio, timeoutMs, upstreamAddons } from "../src/config.js";
import { fetchAllUpstreams } from "../src/upstream.js";
import { rankStreams } from "../src/rankStreams.js";
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin","*"); res.setHeader("Content-Type","application/json; charset=utf-8"); res.setHeader("Cache-Control","no-store");
  const type = typeof req.query.type === "string" ? req.query.type : ""; const id = typeof req.query.id === "string" ? req.query.id : "";
  if (!type || !id) return res.status(400).json({streams:[],error:"Missing type or id"});
  if (!["movie","series"].includes(type)) return res.status(400).json({streams:[],error:"Unsupported type"});
  if (upstreamAddons.length === 0) { console.warn("[config] No UPSTREAM_ADDONS configured in Vercel Environment Variables."); return res.status(200).json({streams:[],cacheMaxAge:0,staleRevalidate:0,staleError:0}); }
  try {
    const upstreamStreams = await fetchAllUpstreams(upstreamAddons,type,id,timeoutMs);
    const streams = rankStreams(upstreamStreams,{keepUnknown,annotateStreams,prioritizeFrenchAudio,annotateFrenchAudio});
    console.log(`[stream] ${type}/${id}: ${upstreamStreams.length} upstream -> ${streams.length} returned`);
    return res.status(200).json({streams,cacheMaxAge:0,staleRevalidate:0,staleError:0});
  } catch (error) { console.error("[stream] failed:", error); return res.status(200).json({streams:[],cacheMaxAge:0,staleRevalidate:0,staleError:0}); }
}
