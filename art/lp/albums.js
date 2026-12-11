// LP 앨범 전곡 목록 만들기 (2026-11-29 사장님 "LP 누르면 그 앨범 전곡, 뮤직비디오·대표곡을 맨 위, 나머지는 순서대로")
// 재료 = art/lp/album_playlists.json (유튜브에서 찾은 앨범 전곡 재생목록: { LP id: { list, plTitle, tracks: [{ yt, t }] } | { none } })
//   찾는 법 = 유튜브 "재생목록" 검색 "가수 앨범 full album" → 제목에 앨범·가수 이름이 들어간 재생목록의 곡들 (공식이든 아니든)
// 결과 = public/data/lp_albums.json { LP id: [[유튜브 id, 곡 이름], …] } — 맨 앞 = lps.json 의 대표곡(yt · ytTrack), 같은 곡은 아래에서 뺌
// 실행: node art/lp/albums.js
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "../..");
const lps = JSON.parse(fs.readFileSync(path.join(ROOT, "public/data/lps.json"), "utf8"));
const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "album_playlists.json"), "utf8"));
const norm = (s) => (s || "").toLowerCase().normalize("NFKC").replace(/\(.*?\)|\[.*?\]/g, "").replace(/[\s'’"「」『』().,·\-:!?&#]/g, "");
// 곡 이름 다듬기: "가수 - 곡 (Official Video) [HD]" → "곡"
function clean(t, artists) {
  let s = t.replace(/^.*?'\d\d [AB]\d\d\s*/, "").replace(/^\[[^\]]*\]\s*/, "").replace(/\s*[\[(【][^\])】]*(official|audio|video|lyric|m\/?v|hd|hq|4k|remaster|visualizer|가사|뮤직비디오|full)[^\])】]*[\])】]/gi, "").trim();
  const dash = s.split(/\s*[-–—|]\s+|\s+[-–—|]\s*/);
  if (dash.length > 1 && artists.some((a) => a && norm(dash[0]).includes(norm(a)))) s = dash.slice(1).join(" - ");
  else if (dash.length > 1 && artists.some((a) => a && norm(dash[dash.length - 1]).includes(norm(a)))) s = dash.slice(0, -1).join(" - ");
  s = s.replace(/\s*\((?:[^()]|\([^()]*\))*\)\s*$/, (m, at) => { const k = (x) => x.replace(/[\s()]/g, "").toLowerCase(), head = k(s.slice(0, at)); return head && k(m).startsWith(head.slice(0, 3)) ? "" : m; }); // "고백 (고백)" 처럼 끝 괄호가 곡 이름 되풀이면 뺌
  s = s.replace(/\s+(kpop\s*)?韓國歌謠\s*$|\s+lyrics?\s*$|\s+\(?\d{4}年?\)?\s*$/i, "").replace(/^\d{1,2}[.)]\s+/, ""); // 끝에 붙은 "kpop 韓國歌謠"·"Lyrics"·연도, 앞의 "01. "
  return s.replace(/^["'“]|["'”]$/g, "").trim() || t;
}
// 재생목록에 섞인 딴 영상(모음 플레이리스트·커버·피아노 악보·slowed 등)은 곡에서 뺌
const JUNK = /playlist|플레이리스트|1 ?hour|1시간|cover|커버|악보|slowed|reverb|karaoke|노래방|reaction|tutorial|asmr|looped|top 100|best .*songs/i;
// 재생목록이 그 앨범이 아니거나 딴 영상투성이라 통째로 안 쓰는 LP (2026-11-29 눈으로 확인)
const SKIP = new Set(["yoojaeha-saranghagi", "chungking-express-ost", "christmas-jazz", "choisungsoo-pulip", "leejungsuk-1", "leesunhee-algo-sipeoyo", "haebaragi-89", "mr2-1", "sx68-popular-hit-album"]);
const out = {}; const none = [];
for (const l of lps) {
  const r = raw[l.id];
  const artists = [l.artist.replace(/\s*\(.*\)\s*$/, ""), (l.artist.match(/\(([^)]+)\)/) || [])[1], (l.artist_ko || "").replace(/\s*\(.*\)/, "")];
  const lead = l.yt ? [l.yt, l.ytTrack || l.tracks[0] || l.title] : null;
  // 사장님 링크(album_add.js)·유튜브 뮤직 앨범으로 넣은 건(by 있음) SKIP 보다 우선
  if (!r || r.none || !r.tracks?.length || (SKIP.has(l.id) && !r.by)) { if (!lead) none.push(l.id); continue; }
  // 같은 곡인지 = " - " 양쪽을 정렬해 비교, "feat …"·". Track 06" 은 빼고
  const key = (t) => t.replace(/\s*\.\s*track\s*\d+\s*$/i, "").replace(/\s*\(?feat\.?.*$/i, "").split(/\s+-\s+/).map(norm).sort().join("|");
  // [유튜브 id, 곡 이름, 시작 초?, 끝 초?] — 시작·끝 = 앨범 통째 영상 하나를 곡마다 나눈 것 (album_add.js, 설명란 시간)
  let rest = r.tracks.filter((x) => !JUNK.test(x.t)).map((x) => { const t = clean(x.t, artists).replace(/\s*\.\s*track\s*\d+\s*$/i, ""); return x.s != null ? [x.yt, t, x.s, x.e] : [x.yt, t]; })
  // 곡마다 똑같이 붙은 "가수 - " 머리말(로마자 이름 등)은 뺌
  const heads = rest.map(([, t]) => (t.match(/^(.+?)\s+-\s+/) || [])[1]).filter(Boolean);
  if (rest.length > 2 && heads.length >= rest.length * 0.7 && heads.every((h) => h === heads[0])) for (const r2 of rest) r2[1] = r2[1].replace(heads[0] + " - ", "");
  rest = rest.filter(([yt, t]) => !lead || (yt !== lead[0] && key(t) !== key(lead[1]))); // 대표곡과 같은 곡은 아래에서 뺌
  out[l.id] = lead ? [lead, ...rest] : rest;
}
fs.writeFileSync(path.join(ROOT, "public/data/lp_albums.json"), JSON.stringify(out));
console.log("앨범 전곡", Object.keys(out).length, "/", lps.length, "| 곡 합", Object.values(out).reduce((s, a) => s + a.length, 0), "| 아무것도 없는 LP", none.length);
const noAlbum = lps.filter((l) => !out[l.id]).map((l) => l.id);
fs.writeFileSync(path.join(__dirname, "album_missing.txt"), noAlbum.join("\n"));
