// 유튜브 뮤직 "앨범" 검색으로 아직 전곡 없는 LP 앨범 찾기 (2026-11-30, 공식 앨범 재생목록 OLAK…) → 후보 + 곡 목록을 출력 파일에 (눈으로 확인 후 album_playlists.json 에 by: "유튜브 뮤직" 으로 넣고 albums.js)
const fs = require("fs");
const R = "C:/Users/tkrhk/OneDrive/Desktop/rumegrecords/";
const L = JSON.parse(fs.readFileSync(R + "public/data/lps.json", "utf8"));
const A = JSON.parse(fs.readFileSync(R + "public/data/lp_albums.json", "utf8"));
const OUT = __dirname + "/ytm_out.json";
const done = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CTX = { client: { clientName: "WEB_REMIX", clientVersion: "1.20241120.01.00", hl: "ko", gl: "KR" } };
const api = async (ep, body) => { const r = await fetch(`https://music.youtube.com/youtubei/v1/${ep}?prettyPrint=false`, { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0", Origin: "https://music.youtube.com" }, body: JSON.stringify({ context: CTX, ...body }) }); if (r.status !== 200) throw new Error("http " + r.status); return r.json(); };
const cols = (v) => (v.flexColumns || []).map((c) => (c.musicResponsiveListItemFlexColumnRenderer?.text?.runs || []).map((x) => x.text).join(""));
const norm = (s) => (s || "").toLowerCase().normalize("NFKC").replace(/[\s'’"「」『』().,·\-:!?&\[\]#~]/g, "");
async function searchAlbums(q) {
  const d = await api("search", { query: q, params: "EgWKAQIYAWoKEAkQBRAKEAMQBA%3D%3D" }); const out = [];
  (function w(o) { if (!o || typeof o !== "object") return; if (o.musicResponsiveListItemRenderer) { const v = o.musicResponsiveListItemRenderer, c = cols(v); const id = v.navigationEndpoint?.browseEndpoint?.browseId; if (id?.startsWith("MPRE")) out.push({ id, title: c[0], sub: c[1] || "" }); } for (const k in o) w(o[k]); })(d);
  return out;
}
async function albumTracks(browseId) {
  const d = await api("browse", { browseId }); const tr = []; let list = "";
  (function w(o) { if (!o || typeof o !== "object") return;
    if (o.musicResponsiveListItemRenderer) { const v = o.musicResponsiveListItemRenderer, vid = v.playlistItemData?.videoId; if (vid) tr.push({ yt: vid, t: cols(v)[0] }); }
    if (!list && typeof o.playlistId === "string" && o.playlistId.startsWith("OLAK")) list = o.playlistId;
    for (const k in o) w(o[k]); })(d);
  return { list, tracks: tr };
}
(async () => {
  const todo = L.filter((l) => !A[l.id] && !done[l.id]);
  console.log("할 것", todo.length);
  for (const l of todo) {
    const various = /^various/i.test(l.artist);
    const album = l.title.replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+/g, " ").trim();
    const artist = l.artist.replace(/\s*\(.*\)\s*$/, "").split(/[·,&]/)[0].trim(), alt = (l.artist.match(/\(([^)]+)\)/) || [])[1] || "";
    const qs = various ? [album] : [`${artist} ${album}`, ...(alt ? [`${alt} ${album}`] : []), ...(l.tracks[0] ? [`${artist} ${l.tracks[0].split(" - ")[0]}`] : [])];
    let cands = [];
    try { for (const q of qs) { cands.push(...(await searchAlbums(q))); await sleep(800); } } catch (e) { console.log("막힘", l.id, e.message); await sleep(20000); continue; }
    const seen = new Set(); cands = cands.filter((c) => !seen.has(c.id) && seen.add(c.id));
    const na = norm(album), names = [artist, alt, (l.artist_ko || "").replace(/\s*\(.*\)/, "")].map(norm).filter((x) => x.length > 1);
    const sc = cands.map((c) => { const t = norm(c.title), s2 = norm(c.sub); let s = 0;
      if (na && (t === na || t.includes(na) || na.includes(t))) s += 5;
      if (names.some((n) => s2.includes(n) || t.includes(n))) s += 3;
      if (l.year && c.sub.includes(String(l.year))) s += 2;
      return { ...c, s }; }).sort((a, b) => b.s - a.s);
    const best = sc[0];
    let got = null;
    if (best && best.s >= 5) { try { got = { ...best, ...(await albumTracks(best.id)) }; } catch (e) { console.log("막힘(곡)", l.id); await sleep(20000); continue; } }
    done[l.id] = got || { none: true, seen: sc.slice(0, 3).map((c) => c.title + " / " + c.sub) };
    console.log((got ? `O ${got.s} ${got.tracks.length}곡` : "-") + "\t" + l.id + "\t" + l.title.slice(0, 26) + (got ? "  =>  " + got.title + " / " + got.sub : ""));
    fs.writeFileSync(OUT, JSON.stringify(done, null, 1));
    await sleep(1200);
  }
  console.log("끝");
})();
