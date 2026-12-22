import type { VercelRequest, VercelResponse } from "@vercel/node";
import { manifests } from "../src/manifest.js";
export default function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin","*"); res.setHeader("Content-Type","application/json; charset=utf-8"); res.setHeader("Cache-Control","no-store");
  return res.status(200).json(manifests[req.query.mode === "stfr" ? "stfr" : "vf"]);
}

