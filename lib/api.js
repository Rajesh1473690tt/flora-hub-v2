export const J = process.env.JERRY_API || "https://jerrycoder.oggyapi.workers.dev";
const hits = new Map();
export function limited(req, max = 40) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "x";
  const now = Date.now(), e = hits.get(ip);
  if (!e || e.reset < now) { hits.set(ip, { count: 1, reset: now + 60000 }); return false; }
  return ++e.count > max;
}
export async function getJson(url) {
  const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(50000) });
  if (!r.ok) throw new Error("upstream " + r.status);
  const t = await r.text();
  try { return JSON.parse(t); } catch { return t; }
}
const KEYS = ["response", "answer", "result", "reply", "message", "text", "content", "output", "data"];
export function answer(v, d = 0) {
  if (typeof v === "string") return v.trim() || null;
  if (!v || typeof v !== "object" || d > 4) return null;
  for (const k of KEYS) if (k in v) { const f = answer(v[k], d + 1); if (f) return f; }
  return null;
}
// JSON-এর ভেতরের সব http লিংক খুঁজে বের করে
export function links(v, key = "", out = [], d = 0) {
  if (typeof v === "string") { if (/^https?:\/\//.test(v)) out.push({ key, url: v }); }
  else if (v && typeof v === "object" && d < 6) for (const k in v) links(v[k], k, out, d + 1);
  return out;
}
export const json = (o, status = 200) => Response.json(o, { status });
