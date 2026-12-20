"use client";
import { useEffect, useRef, useState } from "react";

const FLOWERS = ["🌸", "🌺", "🌼", "🌷", "🌹", "💮", "🌻"];
const TABS = [["chat", "💬 CHAT"], ["music", "🎵 MUSIC"], ["video", "🎬 VIDEO"], ["image", "🎨 IMAGE"]];
const MODELS = [["gpt", "GPT"], ["gemini", "GEMINI"]];

async function call(url, opt) {
  const r = await fetch(url, opt);
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "Something went wrong");
  return d;
}

let player = null, token = 0;
function stopVoice() { token++; player?.pause(); player = null; }
function chunks(text) {
  const parts = text.replace(/[*#`_]/g, "").match(/[^.!?।\n]+[.!?।]?/g) || [];
  const out = [];
  for (let p of parts) {
    p = p.trim();
    while (p.length > 180) { let i = p.lastIndexOf(" ", 180); if (i < 40) i = 180; out.push(p.slice(0, i)); p = p.slice(i).trim(); }
    if (!p) continue;
    if (out.length && out[out.length - 1].length + p.length < 180) out[out.length - 1] += " " + p; else out.push(p);
  }
  return out.slice(0, 6);
}
async function speak(text) {
  stopVoice();
  const my = token, lang = /[\u0980-\u09FF]/.test(text) ? "bn" : "en";
  for (const c of chunks(text)) {
    if (my !== token) return;
    await new Promise((res) => {
      const a = new Audio(`/api/tts?lang=${lang}&q=${encodeURIComponent(c)}`);
      player = a; a.onended = res; a.onerror = res; a.play().catch(res);
    });
  }
}

function Flowers() {
  const [list, setList] = useState([]);
  useEffect(() => {
    setList(Array.from({ length: 16 }, (_, i) => ({
      e: FLOWERS[i % FLOWERS.length], left: Math.random() * 100, size: 18 + Math.random() * 22,
      fall: 9 + Math.random() * 10, sway: 2 + Math.random() * 3, delay: -Math.random() * 15,
    })));
  }, []);
  return list.map((f, i) => (
    <span key={i} className="petal" style={{ left: f.left + "vw", fontSize: f.size, animationDuration: `${f.fall}s,${f.sway}s`, animationDelay: `${f.delay}s,0s` }}>{f.e}</span>
  ));
}

function Splash() {
  const [gone, setGone] = useState(false), [fade, setFade] = useState(false);
  useEffect(() => { const a = setTimeout(() => setFade(true), 5000), b = setTimeout(() => setGone(true), 5600); return () => { clearTimeout(a); clearTimeout(b); }; }, []);
  if (gone) return null;
  return (
    <div className={`splash ${fade ? "out" : ""}`}>
      <div className="ring" /><h2>FLORA HUB</h2><div className="bar"><i /></div>
      <p style={{ margin: 0, letterSpacing: 4, fontSize: 12 }}>LOADING...</p>
    </div>
  );
}

function Chat() {
  const [msgs, setMsgs] = useState([]), [q, setQ] = useState(""), [model, setModel] = useState("gpt");
  const [busy, setBusy] = useState(false), [voice, setVoice] = useState(true), [listening, setListening] = useState(false), [micLang, setMicLang] = useState("bn-BD");
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  async function send(text) {
    const t = (text ?? q).trim();
    if (!t || busy) return;
    setMsgs((m) => [...m, { r: "user", t }]); setQ(""); setBusy(true);
    try {
      const { answer } = await call("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model, q: t }) });
      setMsgs((m) => [...m, { r: "bot", t: answer }]);
      if (voice) speak(answer);
    } catch (e) { setMsgs((m) => [...m, { r: "bot", t: e.message }]); }
    setBusy(false);
  }
  function mic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return alert("Voice input needs Chrome.");
    stopVoice();
    const r = new SR(); r.lang = micLang;
    r.onstart = () => setListening(true); r.onend = () => setListening(false);
    r.onresult = (e) => send(e.results[0][0].transcript);
    r.start();
  }
  return (
    <div className="card">
      <div className="row" style={{ marginTop: 0 }}>
        <select value={model} onChange={(e) => setModel(e.target.value)}>{MODELS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
        <button className={`ghost ${voice ? "on" : ""}`} onClick={() => { stopVoice(); setVoice(!voice); }}>🔊 VOICE {voice ? "ON" : "OFF"}</button>
      </div>
      <div className="msgs">
        {!msgs.length && <p className="hint">ASK ANYTHING OR TAP 🎤 AND SPEAK</p>}
        {msgs.map((m, i) => (
          <div key={i} className={`b ${m.r}`}>{m.t}{m.r === "bot" && <button className="ghost" onClick={() => speak(m.t)}>🔊 PLAY</button>}</div>
        ))}
        {busy && <div className="b bot">THINKING... 🌼</div>}
        <div ref={end} />
      </div>
      <div className="row">
        <button className="ghost" onClick={() => setMicLang(micLang === "bn-BD" ? "en-US" : "bn-BD")}>{micLang === "bn-BD" ? "BN" : "EN"}</button>
        <button className={`ghost ${listening ? "on" : ""}`} onClick={mic}>🎤</button>
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="TYPE YOUR QUESTION" />
        <button onClick={() => send()} disabled={busy || !q.trim()}>➤</button>
      </div>
    </div>
  );
}

function Music() {
  const [q, setQ] = useState(""), [items, setItems] = useState([]), [now, setNow] = useState(null);
  const [src, setSrc] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  async function play(url, title) {
    setBusy(true); setErr(""); setNow(title || url); setSrc("");
    try { setSrc((await call(`/api/media?type=mp3&url=${encodeURIComponent(url)}`)).links[0].url); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function go() {
    const t = q.trim(); if (!t) return;
    if (/^https?:\/\//.test(t)) return play(t);
    setBusy(true); setErr("");
    try { setItems((await call(`/api/search?q=${encodeURIComponent(t)}`)).items); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  return (
    <div className="card">
      <div className="row" style={{ marginTop: 0 }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} placeholder="SONG NAME OR YOUTUBE LINK" />
        <button onClick={go} disabled={busy}>{busy ? "..." : "🔍"}</button>
      </div>
      {err && <div className="err">{err}</div>}
      {now && <p style={{ marginBottom: 0 }}>🎶 NOW PLAYING: {now}</p>}
      {src && <audio src={src} controls autoPlay />}
      {items.map((x) => (
        <button key={x.id} className="item" onClick={() => play(`https://youtu.be/${x.id}`, x.title)}>
          {x.thumb && <img src={x.thumb} alt="" />}<span>{x.title}<small>{x.by}</small></span>
        </button>
      ))}
    </div>
  );
}

function Video() {
  const [url, setUrl] = useState(""), [links, setLinks] = useState([]), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  async function go() {
    if (!url.trim()) return;
    setBusy(true); setErr(""); setLinks([]);
    try { setLinks((await call(`/api/media?type=mp4&url=${encodeURIComponent(url.trim())}`)).links); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  const vid = links.find((l) => /\.mp4|video/i.test(l.url + l.key));
  return (
    <div className="card">
      <div className="row" style={{ marginTop: 0 }}>
        <input value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} placeholder="PASTE YOUTUBE LINK" />
        <button onClick={go} disabled={busy}>{busy ? "..." : "⬇"}</button>
      </div>
      {err && <div className="err">{err}</div>}
      <div className="out">{vid && <video src={vid.url} controls playsInline />}</div>
      {links.map((l, i) => <a key={i} className="dl" href={l.url} target="_blank" rel="noreferrer">⬇ DOWNLOAD {i + 1}</a>)}
    </div>
  );
}

function Image() {
  const [p, setP] = useState(""), [img, setImg] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  async function go() {
    if (!p.trim()) return;
    setBusy(true); setErr(""); setImg("");
    try {
      const r = await fetch(`/api/image?prompt=${encodeURIComponent(p.trim())}`);
      if ((r.headers.get("content-type") || "").startsWith("image/")) setImg(URL.createObjectURL(await r.blob()));
      else { const d = await r.json(); if (!r.ok) throw new Error(d.error); setImg(d.url); }
    } catch (e) { setErr(e.message || "Something went wrong"); }
    setBusy(false);
  }
  return (
    <div className="card">
      <div className="row" style={{ marginTop: 0 }}>
        <input value={p} onChange={(e) => setP(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} placeholder="DESCRIBE THE IMAGE" />
        <button onClick={go} disabled={busy}>{busy ? "..." : "✨"}</button>
      </div>
      {busy && <p className="hint">DRAWING... 🎨</p>}
      {err && <div className="err">{err}</div>}
      {img && <div className="out"><img src={img} alt={p} /><a className="dl" href={img} download="flora.png" target="_blank" rel="noreferrer">⬇ SAVE IMAGE</a></div>}
    </div>
  );
}

export default function Home() {
  const [tab, setTab] = useState("chat");
  return (
    <>
      <div className="bg" />
      <Flowers />
      <div className="edge glow" /><div className="edge" />
      <Splash />
      <main className="app">
        <div className="dps">{[1, 2, 3, 4].map((n) => <div className="dp" key={n}><img src={`/dp/dp${n}.jpg`} alt="" /></div>)}</div>
        <h1>FLORA HUB</h1>
        <p className="sub">CHAT • MUSIC • VIDEO • IMAGE</p>
        <div className="card video">
          <video src="/video/clip.mp4" poster="/video/poster.jpg" controls playsInline muted loop autoPlay />
          <p>FEATURED</p>
        </div>
        <div hidden={tab !== "chat"}><Chat /></div>
        <div hidden={tab !== "music"}><Music /></div>
        <div hidden={tab !== "video"}><Video /></div>
        <div hidden={tab !== "image"}><Image /></div>
      </main>
      <nav>{TABS.map(([k, n]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{n}</button>)}</nav>
    </>
  );
}
