import { J, limited, links, json } from "@/lib/api";
export const maxDuration = 60;
export async function GET(req) {
  if (limited(req, 15)) return json({ error: "Too many requests. Try again soon." }, 429);
  const p = (new URL(req.url).searchParams.get("prompt") || "").trim().slice(0, 300);
  if (!p) return json({ error: "Describe the image." }, 400);
  try {
    const r = await fetch(`${J}/ai/poll?prompt=${encodeURIComponent(p)}`, { cache: "no-store", signal: AbortSignal.timeout(55000) });
    if (!r.ok) throw new Error("bad");
    const ct = r.headers.get("content-type") || "";
    if (ct.startsWith("image/")) return new Response(r.body, { headers: { "content-type": ct } });
    const l = links(await r.json());
    if (!l.length) throw new Error("none");
    return json({ url: l[0].url });
  } catch { return json({ error: "Image failed. Try again." }, 502); }
}
