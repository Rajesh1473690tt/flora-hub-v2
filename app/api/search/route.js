import { limited, getJson, json } from "@/lib/api";
const BASES = (process.env.YT_SEARCH || "https://pipedapi.kavin.rocks").split(",").map((s) => s.trim());
export async function GET(req) {
  if (limited(req)) return json({ error: "Too many requests. Try again soon." }, 429);
  const q = (new URL(req.url).searchParams.get("q") || "").trim().slice(0, 100);
  if (!q) return json({ error: "Type a song name." }, 400);
  for (const b of BASES) {
    try {
      const d = await getJson(`${b}/search?q=${encodeURIComponent(q)}&filter=videos`);
      const arr = Array.isArray(d) ? d : d.items || [];
      const items = arr.map((x) => {
        const id = x.videoId || (x.url || "").split("v=")[1];
        return id && { id, title: x.title, by: x.uploaderName || x.author, thumb: x.thumbnail || x.videoThumbnails?.[0]?.url };
      }).filter(Boolean).slice(0, 10);
      if (items.length) return json({ items });
    } catch {}
  }
  return json({ error: "Search is down. Paste a YouTube link." }, 502);
}
