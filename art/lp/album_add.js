// 사장님이 보내 준 유튜브 재생목록 링크로 LP 앨범 전곡 넣기 (2026-11-30)
// 실행: node art/lp/album_add.js <LP id> <유튜브 링크(list= 들어간 것)>
//   예: node art/lp/album_add.js leesora-1 "https://www.youtube.com/watch?v=uo39J1lwO-I&list=PLeOb8..."
// → art/lp/album_playlists.json 의 그 LP 칸을 이 재생목록 곡들로 바꾸고 (by: "사장님 링크"), albums.js 로 lp_albums.json 다시 만듦
// LP id = public/data/lps.json 의 id (모르면 art/lp/album_missing.txt 에서)
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const [id, url] = process.argv.slice(2);
// 재생목록 링크(list=) → 그 안의 곡들. 영상 하나 링크(또는 list=RD… 자동 믹스) → 그 영상 설명란의 "00:00 곡 이름" 시간으로 곡을 나눔 (2026-11-30)
let list = (url || "").match(/[?&]list=([\w-]+)/)?.[1];
const video = (url || "").match(/[?&]v=([\w-]{11})|youtu\.be\/([\w-]{11})/)?.slice(1).find(Boolean);
if (list?.startsWith("RD")) list = undefined; // 자동 믹스 = 앨범이 아님
if (!id || (!list && !video)) { console.log("사용법: node art/lp/album_add.js <LP id> <유튜브 링크>"); process.exit(1); }
const lps = JSON.parse(fs.readFileSync(path.join(__dirname, "../../public/data/lps.json"), "utf8"));
if (!lps.some((l) => l.id === id)) { console.log("없는 LP id:", id); process.exit(1); }
const H = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36", "Accept-Language": "en" };
async function splitVideo() {
  const h = await (await fetch("https://www.youtube.com/watch?hl=en&v=" + video, { headers: H })).text();
  const dm = h.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/), desc = dm ? JSON.parse('"' + dm[1] + '"') : "";
  const len = +(h.match(/"lengthSeconds":"(\d+)"/) || [])[1] || 0, title = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
  const sec = (s) => s.split(":").reduce((a, b) => a * 60 + +b, 0);
  const marks = [...desc.matchAll(/^\s*\[?((?:\d{1,2}:)?\d{1,2}:\d{2})\]?\s*[-.)]?\s*(?:\d{1,2}[.)]\s*)?(.+)$/gm)].map((m) => ({ s: sec(m[1]), t: m[2].trim() }));
  if (marks.length < 2) { console.log("설명란에 곡별 시간이 없어서 영상 통째로 한 곡처럼 넣음"); return { plTitle: title, tracks: [{ yt: video, t: title.replace(/ - YouTube$/, "") }] }; }
  return { plTitle: title.replace(/ - YouTube$/, ""), tracks: marks.map((m, i) => ({ yt: video, t: m.t, s: m.s, e: marks[i + 1]?.s ?? (len || undefined) })) };
}
(async () => {
  if (!list) {
    const r = await fetch("https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=" + video); if (r.status !== 200) { console.log("사이트에서 못 트는 영상"); process.exit(1); }
    const got = await splitVideo(), F = path.join(__dirname, "album_playlists.json"), raw = JSON.parse(fs.readFileSync(F, "utf8"));
    raw[id] = { video, ...got, by: "사장님 링크" }; fs.writeFileSync(F, JSON.stringify(raw, null, 1));
    console.log(id, "←", got.plTitle, got.tracks.length + "곡 (영상 하나를 나눔)"); got.tracks.forEach((t) => console.log("  ", t.s ?? "", t.t));
    execFileSync(process.execPath, [path.join(__dirname, "albums.js")], { stdio: "inherit" }); return;
  }
  const h = await (await fetch("https://www.youtube.com/playlist?hl=en&list=" + list, { headers: H })).text();
  const m = h.match(/var ytInitialData = (\{.*?\});<\/script>/s); if (!m) { console.log("재생목록을 못 읽음 (비공개이거나 주소가 틀림)"); process.exit(1); }
  const d = JSON.parse(m[1]), out = [];
  (function w(o) { if (!o || typeof o !== "object") return;
    if (o.playlistVideoRenderer) { const v = o.playlistVideoRenderer; if (v.videoId) out.push({ yt: v.videoId, t: v.title?.runs?.[0]?.text || "" }); }
    else if (o.lockupViewModel && o.lockupViewModel.contentType === "LOCKUP_CONTENT_TYPE_VIDEO") out.push({ yt: o.lockupViewModel.contentId, t: o.lockupViewModel.metadata?.lockupMetadataViewModel?.title?.content || "" });
    for (const k in o) w(o[k]); })(d);
  const seen = new Set(), tracks = out.filter((x) => x.t && !/^\[(Deleted|Private) video\]$/.test(x.t) && !seen.has(x.yt) && seen.add(x.yt));
  // 사이트에서 틀 수 있는 영상인지 (퍼가기 막힌 건 뺌)
  const ok = [];
  for (const t of tracks) { const r = await fetch("https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=" + t.yt); if (r.status === 200) ok.push(t); else console.log("  못 트는 영상 뺌:", t.t); }
  const F = path.join(__dirname, "album_playlists.json"), raw = JSON.parse(fs.readFileSync(F, "utf8"));
  raw[id] = { list, plTitle: d.metadata?.playlistMetadataRenderer?.title || "", by: "사장님 링크", tracks: ok };
  fs.writeFileSync(F, JSON.stringify(raw, null, 1));
  console.log(id, "←", raw[id].plTitle, ok.length + "곡");
  execFileSync(process.execPath, [path.join(__dirname, "albums.js")], { stdio: "inherit" });
})();
