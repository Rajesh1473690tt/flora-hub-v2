import { J, limited, getJson, links, json } from "@/lib/api";
export const maxDuration = 60;
export async function GET(req) {
  if (limited(req, 20)) return json({ error: "Too many requests. Try again soon." }, 429);
  const { searchParams: s } = new URL(req.url);
  const type = s.get("type") === "mp4" ? "mp4" : "mp3", url = (s.get("url") || "").trim();
  if (!/^https?:\/\/(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//.test(url)) return json({ error: "Enter a valid YouTube link." }, 400);
  try {
    const all = links(await getJson(`${J}/down/yt${type}?url=${encodeURIComponent(url)}`));
    const pref = /download|url|link|mp3|mp4|audio|video/i;
    const media = all.filter((l) => !/thumb|image|poster|cover|avatar/i.test(l.key));
    const list = (media.length ? media : all).sort((a, b) => pref.test(b.key) - pref.test(a.key)).slice(0, 4);
    if (!list.length) throw new Error("none");
    return json({ links: list });
  } catch { return json({ error: "Could not get the link. Try again." }, 502); }
}
