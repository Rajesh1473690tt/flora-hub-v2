import { limited } from "@/lib/api";
export const maxDuration = 30;
export async function GET(req) {
  if (limited(req, 80)) return new Response("limit", { status: 429 });
  const { searchParams: s } = new URL(req.url);
  const q = (s.get("q") || "").slice(0, 200), lang = s.get("lang") === "en" ? "en" : "bn";
  if (!q.trim()) return new Response("empty", { status: 400 });
  try {
    const r = await fetch(`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(q)}`, {
      headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36" },
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) throw new Error("tts");
    return new Response(r.body, { headers: { "content-type": "audio/mpeg", "cache-control": "public, max-age=86400" } });
  } catch { return new Response("tts error", { status: 502 }); }
}
