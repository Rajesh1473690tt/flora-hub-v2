import { J, limited, getJson, answer, json } from "@/lib/api";
export const maxDuration = 60;
const M = {
  gpt: (q) => `${J}/ai/gpt?q=${q}`,
  gemini: (q) => `${J}/ai/gemini?prompt=${q}`,
};
export async function POST(req) {
  if (limited(req)) return json({ error: "Too many requests. Try again soon." }, 429);
  try {
    const { model, q } = await req.json();
    const text = String(q || "").trim().slice(0, 1500);
    if (!text || !M[model]) return json({ error: "Type a question." }, 400);
    const a = answer(await getJson(M[model](encodeURIComponent(text))));
    if (!a) throw new Error("empty");
    return json({ answer: a });
  } catch { return json({ error: "No answer. Try the other model." }, 502); }
}
