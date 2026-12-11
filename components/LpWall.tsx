"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import NavButtons from "./NavButtons";
import { smallCover, type Lp } from "@/lib/lps";
import { SIDES, SIDES_MONTH } from "./lpSides";
import styles from "./LpWall.module.css";

// ── LP장 화면 = 선반 두 줄 + 턴테이블이 있는 방 (2026-11-29 사장님이 보낸 사진을 그대로 쓰고 양옆·아래를 이어 만든 그림 art/lp/shelf/room.js) ──
// 분류 6칸(선반 LP 6장, 판마다 나무 받침) → 누르면 같은 방 벽에 그 분류 LP 전부가 한 줄 4장씩 (판마다 받침), 두 줄씩 보이고 위아래로 스크롤 (오른쪽 막대)
// 턴테이블 누르면 판이 돌면서 이달의 추천 곡 재생 (유튜브, 곡 목록 = lpSides.ts), 판 아래 "A면 ⇄ B면" = 판 뒤집기(뒤집히는 움직임)
// 재생 중엔 오른쪽 위 창 = 지금 곡 + 그 곡이 실린 LP + 유튜브 재생기 + 이달의 추천 곡 목록 (누르면 그 곡, 다른 면이면 판이 뒤집히고 그 곡)
// 자리 숫자 = 원래 사진 픽셀 (사진 폭 736, 방 그림 높이 1317 — art/lp/shelf/room.js 의 OH) → 화면에선 % 로
const PW = 736, PH = 1317;
const box = (x1: number, y1: number, x2: number, y2: number) => ({ left: `${(x1 / PW) * 100}%`, top: `${(y1 / PH) * 100}%`, width: `${((x2 - x1) / PW) * 100}%`, height: `${((y2 - y1) / PH) * 100}%` });
const at = (x: number, y: number) => ({ left: `${(x / PW) * 100}%`, top: `${(y / PH) * 100}%` });
type Rect = [number, number, number, number];

// 분류 묶음 2026-11-30: K-팝 → POP, 일렉트로닉 → HIP-HOP · R&B, 기타(효과음·요들 등) → JAZZ · CLASSICAL (이제 모든 LP 가 다섯 칸 중 하나에)
// 분류 (선반 6칸). 대표 판 = 2026-11-30 사장님: 한영애 · 해리 스타일스 · 퓨지스 · 福居良 Scenery · 핑크 플로이드
// cats = lps.json 분류 묶음 (없으면 전체), covers = 분류 6칸에서 보여 줄 대표 판 (4장이면 2×2 모음)
// en = 화면에 보이는 영어 이름 (2026-11-29 사장님 "한국말이라 어색, 영어로"), label = 한글 이름 (읽어 주는 글·주석용)
const CATS: { key: string; en: string; label: string; cats: string[] | null; covers: string[] }[] = [
  { key: "gayo", en: "K-CLASSICS", label: "가요", cats: ["80·90 가요"], covers: ["hanyoungae-2"] },
  { key: "pop", en: "POP", label: "팝", cats: ["팝", "일본 음반", "K-팝"], covers: ["harry-styles"] }, // J-pop(일본 음반)도 POP 에 (2026-11-30)
  { key: "hiprnb", en: "HIP-HOP · R&B", label: "힙합 · R&B", cats: ["힙합", "재즈힙합", "R&B·소울", "일렉트로닉"], covers: ["fugees-the-score"] },
  { key: "jazzclassic", en: "JAZZ · CLASSICAL", label: "재즈 · 클래식", cats: ["재즈", "클래식", "기타"], covers: ["ryo-fukui-scenery"] },
  { key: "rock", en: "ROCK · INDIE", label: "록 · 인디", cats: ["록·인디", "한국 인디"], covers: ["pink-floyd-dsotm"] }, // 한국 인디도 ROCK · INDIE 에 (2026-11-30)
  { key: "all", en: "ALL", label: "전체", cats: null, covers: ["chungking-express-ost", "mariya-takeuchi-university-street", "hyukoh-20", "sade-diamond-life"] },
];
// 분류 화면 = 그 분류 LP 전부를 한 줄 4장씩 벽에 (판마다 나무 받침, 사진처럼 띄엄띄엄), 두 줄 높이 창 안에서 위아래로 스크롤 (2026-11-29 사장님
//   "선반이 자글자글 → 따로따로 띄워 깔끔하게", "초기화됐다 새 LP 가 깔리는 게 아니라 내리는 대로 보이게", "LP 살짝 더 크게")
//   w = 판 크기, gap = 판 사이, row = 줄 사이 (사진 px). 넓은 화면 = 사진 밖까지 크게, 폰 = 화면 폭 안
// cols = 한 줄에 몇 장 (폰 = 3장, 2026-11-29 사장님 "휴대폰에선 3줄로" — 그 전 4장이라 양옆이 잘려 보임)
const SHELF_WIDE = { cols: 4, w: 196, gap: 40, row: 46, top: 208 }, SHELF_NARROW = { cols: 3, w: 200, gap: 28, row: 40, top: 232 };
const LEDGE = 14; // 받침 두께 (사진 px)
// 분류 이름 = 판 위 (2026-11-29 "한번 올려봐", 그 전 판 아래)
// 분류 6칸 자리 (3장 × 2줄, 판 사이를 띄우고 크게 — 2026-11-29 사장님 "엘피들도 좀 띄워줘, 메인치고 무게감이 없어", 그 전 = 사진 속 원래 표지 자리 rect)
//   넓은 화면 = 220px 판 + 60px 틈 (사진 밖까지), 폰 = 화면 폭 안에 176px + 40px 틈. 줄 바닥 = 376 · 690 (윗줄 이름과 아랫줄 판 사이를 띄움)
const mainRects = (w: number, gap: number): Rect[] => { const x0 = 368 - (3 * w + 2 * gap) / 2; return [376, 690].flatMap((b) => [0, 1, 2].map((i): Rect => [x0 + i * (w + gap), b - w, x0 + i * (w + gap) + w, b])); };
const MAIN_WIDE = mainRects(220, 60), MAIN_NARROW = mainRects(176, 40); // 폰 = 176px + 40px 틈 (2026-11-29 "폰에서 너무 가득 차", 그 전 200 + 28)
const WIDE_Q = "(min-aspect-ratio: 900/1317) and (min-width: 700px)"; // 화면에 사진 밖(-84~820)까지 보이고 폰이 아니면 넓은 배치
const cq = (px: number) => `${(px / PW) * 100}cqw`; // 사진 px → cqw (사진 폭 기준 글자·크기 단위)
const coverOf = (id: string) => `/images/lp/${id}.webp`;
// 최신순 (나온 해가 최근인 것부터, 해 모르는 판은 맨 뒤 → 같은 해면 가수 이름순)
const newest = (a: Lp, b: Lp) => (b.year ?? -1) - (a.year ?? -1) || a.artist.localeCompare(b.artist, "ko");

// 턴테이블: 누르는 자리 = 몸통, 판 = 사진 속 판 자리 (가운데 354,928 · 반지름 103, 비스듬히 봐서 세로 0.39배)
const DECK: Rect = [228, 850, 492, 1020];
const DISC = { cx: 354, cy: 928, r: 103, squash: 0.39 };
const FLIP_MS = 900; // 판 뒤집는 시간 (반쯤에서 면이 바뀜)

// 앨범 전곡 (public/data/lp_albums.json, art/lp/albums.js 가 만듦): { LP id: [[유튜브 id, 곡 이름], …] } — 맨 앞 = 대표곡(뮤직비디오), 나머지 = 앨범 순서
// LP장을 열 때 한 번만 받아 둠 (2026-11-29 사장님 "LP 누르면 그 앨범 전곡")
type AlbumTrack = [string, string, number?, number?]; // [유튜브 id, 곡 이름, 시작 초, 끝 초] — 시작·끝 = 앨범 통째 영상 하나를 나눈 곡
let albumsP: Promise<Record<string, AlbumTrack[]>> | null = null;
const loadAlbums = () => (albumsP ??= fetch("/data/lp_albums.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));

// 유튜브 재생기 (한 번만 불러옴). 소리만 몰래 틀지 않고 오른쪽 위 창에 재생기를 보여 줌 (유튜브 약관: 200×200 이상, 가리지 않기)
type YTPlayer = { loadVideoById: (v: string | { videoId: string; startSeconds?: number; endSeconds?: number }) => void; destroy: () => void };
let ytApi: Promise<{ Player: new (el: HTMLElement, o: object) => YTPlayer }> | null = null;
function loadYT() {
  ytApi ??= new Promise((ok) => {
    const w = window as unknown as { YT?: { Player: never }; onYouTubeIframeAPIReady?: () => void };
    if (w.YT?.Player) return ok(w.YT);
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => { prev?.(); ok(w.YT!); };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
  });
  return ytApi;
}

export default function LpWall({ lps, cat, onCat, onOpenLp, onExit }: {
  lps: Lp[] | null; cat: string | null;
  onCat: (key: string) => void; onOpenLp: (lp: Lp) => void; onExit: () => void;
}) {
  const [side, setSide] = useState<"A" | "B">("A");
  const [now, setNow] = useState<number | null>(null); // 지금 곡 번호 (null = 멈춤)
  const [paused, setPaused] = useState(false);         // 재생기에서 일시정지 → 판도 멈춤
  const [flipping, setFlipping] = useState(false);     // 판 뒤집는 중
  const [small, setSmall] = useState(false);           // 오른쪽 위 창 접기 (노래는 계속)
  const [wide, setWide] = useState(true);              // 넓은 화면 (분류 화면 판 배치)
  useEffect(() => { const mq = matchMedia(WIDE_Q), f = () => setWide(mq.matches); f(); mq.addEventListener("change", f); return () => mq.removeEventListener("change", f); }, []);
  const holder = useRef<HTMLDivElement>(null);         // 유튜브 재생기 자리
  const player = useRef<YTPlayer | null>(null);
  const ready = useRef(false);                         // 재생기 준비됐는지 (준비 전엔 곡을 못 바꿔서, 준비되면 마지막에 고른 곡으로)
  const want = useRef("");                             // 지금 틀어야 할 영상
  const sideRef = useRef(side);                        // 재생기 신호(곡 끝남)에서 지금 면을 읽으려고
  useEffect(() => { sideRef.current = side; }, [side]);
  const list = SIDES[side];
  // solo = 분류 화면에서 누른 LP 의 앨범 재생 (2026-11-29 사장님 "LP 누르면 그 앨범 전곡") — tracks = 그 앨범 곡들(맨 앞 대표곡), i = 지금 곡. 다 끝나면 멈춤
  //   전곡 목록이 없는 앨범은 대표곡 한 곡만 (lps.json yt)
  const [solo, setSolo] = useState<{ lp: string; tracks: AlbumTrack[]; i: number } | null>(null);
  const soloRef = useRef(solo); useEffect(() => { soloRef.current = solo; }, [solo]);
  const [albums, setAlbums] = useState<Record<string, AlbumTrack[]>>({});
  useEffect(() => { loadAlbums().then(setAlbums); }, []);
  const soloTrack = solo ? { lp: solo.lp, yt: solo.tracks[solo.i][0], track: solo.tracks[solo.i][1], s: solo.tracks[solo.i][2], e: solo.tracks[solo.i][3] } : null;
  const track: { lp: string; yt: string; track: string; s?: number; e?: number } | null = soloTrack ?? (now === null ? null : list[now]);
  const load = (t: { yt: string; s?: number; e?: number }) => player.current?.loadVideoById(t.s != null ? { videoId: t.yt, startSeconds: t.s, endSeconds: t.e } : t.yt);
  const wantT = useRef<{ yt: string; s?: number; e?: number } | null>(null);
  const lpOf = (id: string) => lps?.find((l) => l.id === id) ?? null;
  const shown = lpOf((track ?? list[0]).lp); // 판 가운데 라벨 = 지금 곡(멈췄으면 그 면 첫 곡)의 LP 표지

  useEffect(() => { loadYT(); }, []); // 화면 열 때 재생기 코드를 미리 받아 둠 (누르자마자 나오게)
  // 곡이 바뀌면 재생기에 그 영상. 처음이면 재생기를 만듦. 한 곡 끝나면 다음 곡, 면이 끝나면 멈춤
  useEffect(() => {
    if (!track) return;
    want.current = track.yt + ":" + (track.s ?? ""); wantT.current = track;
    if (player.current) { if (ready.current) load(track); return; }
    let gone = false;
    loadYT().then((YT) => {
      if (gone || !holder.current) return;
      const next = () => { const s = soloRef.current; if (s) { setSolo(s.i + 1 < s.tracks.length ? { ...s, i: s.i + 1 } : null); return; } setNow((n) => (n === null || n + 1 >= SIDES[sideRef.current].length ? null : n + 1)); }; // 앨범은 다음 곡, 끝나면 멈춤
      player.current = new YT.Player(holder.current, {
        videoId: track.yt, width: "100%", height: "200", // (시작 초가 있으면 준비되자마자 그 자리로 다시 불러옴)
        playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
        events: {
          onReady: () => { ready.current = true; if (wantT.current && (want.current !== track.yt + ":" || wantT.current.s != null)) load(wantT.current); },
          onStateChange: (e: { data: number }) => { if (e.data === 0) next(); else setPaused(e.data === 2); }, // 0 끝남 · 1 재생 · 2 일시정지
          onError: () => { const s = soloRef.current; if (s && s.tracks.length === 1) { setSolo(null); const l = lpsRef.current?.find((x) => x.id === s.lp); if (l) onOpenLp(l); return; } next(); }, // 못 트는 영상: 다음 곡 (한 곡뿐이면 LP 정보 창)
        },
      });
    });
    return () => { gone = true; };
  }, [track?.yt, track?.s, track?.track]);
  // 멈추면 재생기도 치움 (창이 닫힘) · LP장을 나가면 노래도 끔
  const lpsRef = useRef(lps); useEffect(() => { lpsRef.current = lps; }, [lps]);
  useEffect(() => { if (!track && player.current) { try { player.current.destroy(); } catch {} player.current = null; ready.current = false; setPaused(false); setSmall(false); } }, [track]);
  useEffect(() => () => { try { player.current?.destroy(); } catch {} }, []);

  // 턴테이블 누르기 = 멈춰 있으면 그 면 첫 곡부터, 돌고 있으면 멈춤 (바늘 들기)
  const toggle = () => { if (flipping) return; setPaused(false); if (solo) { setSolo(null); return; } setNow((n) => (n === null ? 0 : null)); }; // 대표곡이 돌고 있으면 멈춤
  // 분류 화면에서 LP 누르기: 대표곡 유튜브가 있으면 턴테이블에 올려 재생, 없으면 LP 정보 창
  const playLp = (lp: Lp) => {
    const tr = albums[lp.id] ?? (lp.yt ? [[lp.yt, lp.ytTrack ?? lp.tracks[0] ?? lp.title] as AlbumTrack] : null);
    if (!tr) return onOpenLp(lp);
    setPaused(false); setNow(null); setSolo({ lp: lp.id, tracks: tr, i: 0 });
  };
  // 판 뒤집기: 판이 들려 뒤집히는 동안(반쯤) 면이 바뀜. play = 그 면에서 틀 곡 (null 이면 돌던 중일 때만 첫 곡부터)
  const flipTo = (to: "A" | "B", play: number | null = null) => {
    if (flipping) return;
    setFlipping(true); setSolo(null);
    window.setTimeout(() => { setSide(to); setNow((n) => (play !== null ? play : n === null ? null : 0)); }, FLIP_MS / 2);
    window.setTimeout(() => setFlipping(false), FLIP_MS);
  };
  // 목록에서 곡 누르기: 같은 면이면 바로, 다른 면이면 판을 뒤집고
  const pick = (s: "A" | "B", i: number) => { if (s === side) { setPaused(false); setSolo(null); setNow(i); } else flipTo(s, i); };
  const spinning = !!track && !paused;
  const trackLp = track ? lpOf(track.lp) : null;

  // 분류 화면: 그 분류 LP (최신순) 를 8장씩
  const C = CATS.find((c) => c.key === cat) ?? null;
  // 안내 창 (라운지에서 LP장에 들어오면 왼쪽 위에 작게 뜸, 뒤 화면은 그대로 눌림 — 2026-11-30 사장님)
  //   아래 띠 = □ 오늘 하루 그만 보기 (누르면 바로 닫히고 오늘 밤 12시까지 안 뜸, localStorage lpGuideHide = 다시 뜰 시각) · ✕ = LP장을 나갈 때까지 안 뜸 (2026-11-30 사장님)
  //   ⚠ 내 컴퓨터(npm run dev, localhost)에선 "오늘 하루 그만 보기" 를 눌러도 저장 안 함 → 들어올 때마다 늘 뜸 (디자인 보며 고치기 좋게, 2026-11-30 사장님). 배포한 사이트에선 원래대로
  const GUIDE_DEV = process.env.NODE_ENV === "development";
  const [guideClosed, setGuideClosed] = useState(false);
  const [guideHidden, setGuideHidden] = useState(true); // 처음엔 숨김 → 저장된 값 읽고 나서 띄움 (깜빡임 방지)
  useEffect(() => { try { setGuideHidden(!GUIDE_DEV && Number(localStorage.getItem("lpGuideHide") || 0) > Date.now()); } catch { setGuideHidden(false); } }, [GUIDE_DEV]);
  const hideGuideUntil = (until: number) => { try { if (!GUIDE_DEV) localStorage.setItem("lpGuideHide", String(until)); } catch {} setGuideHidden(true); };
  const endOfToday = () => { const d = new Date(); d.setHours(24, 0, 0, 0); return d.getTime(); }; // 오늘 밤 12시
  const showGuide = !guideClosed && !guideHidden;
  // 검색 (분류 이름 오른쪽 작은 칸, 2026-11-29 사장님): 글자를 치면 분류와 상관없이 LP 전체에서 가수(본 이름·한글)·앨범·곡·분류로 찾아 같은 벽에 (대소문자·띄어쓰기 무시)
  const [q, setQ] = useState("");
  useEffect(() => { setQ(""); }, [cat]); // 분류 바꾸면 검색 지움
  const squash = (s: string) => s.toLowerCase().replace(/\s+/g, "");
  const query = squash(q);
  // 판 목록은 분류·검색·LP 목록이 바뀔 때만 다시 계산 (재생 창 등 다른 게 바뀔 때마다 정렬하지 않게, 2026-11-29 최적화)
  const catLps = useMemo(() => !C || !lps ? [] : (query
    ? lps.filter((l) => [l.artist, l.artist_ko ?? "", l.title, l.category, ...l.tracks].some((x) => squash(x).includes(query)))
    : lps.filter((l) => !C.cats || C.cats.includes(l.category))).sort((a, b) => +!albums[a.id] - +!albums[b.id] || newest(a, b)), [C, lps, query, albums]); // 앨범 전곡 목록 있는 판이 먼저, 없는 판은 아래로 (2026-11-30) → 그 안에서 최신순
  const S = wide ? SHELF_WIDE : SHELF_NARROW, MAIN = wide ? MAIN_WIDE : MAIN_NARROW;
  const total = S.cols * S.w + (S.cols - 1) * S.gap, x0 = 368 - total / 2, pitch = S.w + LEDGE + S.row;
  const PAD = 22, viewH = PAD + 2 * pitch - S.row + 10; // 창 = 두 줄 높이 (위 PAD = 마우스 올리면 판이 들리는 자리)
  // 스크롤: 휠·손가락으로 판 벽이 그대로 위아래로 움직임. 오른쪽 막대 = 지금 보는 자리 (끌기·누르기·↑↓)
  const area = useRef<HTMLDivElement>(null), trackEl = useRef<HTMLDivElement>(null), dragging = useRef(false), moved = useRef(false);
  // 막대 손잡이는 스크롤할 때 직접 옮김 (React 로 다시 그리면 판 수십 장을 매번 다시 그려서 버벅임, 2026-11-29 최적화). 막대가 필요한지만 상태로
  const thumbEl = useRef<HTMLSpanElement>(null);
  const [scrollable, setScrollable] = useState(false);
  const sync = () => {
    const a = area.current; if (!a) return; const max = a.scrollHeight - a.clientHeight, size = Math.min(1, a.clientHeight / a.scrollHeight), top = max > 0 ? a.scrollTop / max : 0;
    setScrollable(size < 1);
    const th = thumbEl.current; if (th) { th.style.height = `${size * 100}%`; th.style.top = `${top * (1 - size) * 100}%`; th.parentElement?.setAttribute("aria-valuenow", String(Math.round(top * 100))); }
  };
  useEffect(() => { if (scrollable) sync(); }, [scrollable]); // 막대가 처음 나타날 때 손잡이 자리 맞춤
  useEffect(() => { if (area.current) area.current.scrollTo({ top: 0, behavior: "instant" }); sync(); }, [cat, wide, catLps.length, query]); // 분류·검색 바꾸면 맨 위부터
  useEffect(() => { addEventListener("resize", sync); return () => removeEventListener("resize", sync); }, []);
  const scrollToY = (clientY: number) => { const a = area.current, r = trackEl.current?.getBoundingClientRect(); if (!a || !r) return; a.scrollTo({ top: ((clientY - r.top) / r.height) * a.scrollHeight - a.clientHeight / 2, behavior: dragging.current && moved.current ? "instant" : "smooth" }); }; // 누르면 스르르, 끌면 손 따라 바로
  // 벽 아무 데서나 휠 = 판 벽 스크롤 (판 위가 아니어도)
  useEffect(() => {
    if (!C) return;
    const onWheel = (e: WheelEvent) => { const a = area.current; if (!a || a.contains(e.target as Node)) return; a.scrollBy({ top: e.deltaY, behavior: "smooth" }); };
    addEventListener("wheel", onWheel, { passive: true });
    return () => removeEventListener("wheel", onWheel);
  });

  return (
    <>
      <div className={styles.wall}>
        <NavButtons className={styles.back} onExit={onExit} homeOut /> {/* 다른 화면들과 같은 자리 (왼쪽 위) */}
        <div className={styles.photo}>
          <span className={styles.room} aria-hidden="true" /> {/* 방 그림 (사진 자리에 맞춰 양옆으로 넓게) */}
          {!C ? (
            <>
              {/* 분류 6칸 = 선반 LP 6장 (누르면 그 분류가 선반에) */}
              {CATS.map((c, i) => (
                <button key={c.key} type="button" className={styles.cover} style={box(...MAIN[i])} onClick={() => onCat(c.key)} aria-label={`${c.label} LP 보기`}>
                  <span className={c.covers.length > 1 ? styles.quad : styles.one}>
                    {c.covers.map((id) => <img key={id} src={smallCover(coverOf(id))} alt="" draggable={false} />)} {/* 작은 표지(300px)로 충분 (2026-11-29 최적화, 그 전 큰 표지) */}
                  </span>
                </button>
              ))}
              {/* 판마다 나무 받침 (그림 속 긴 레일은 지움) + 그 아래 벽에 분류 이름 */}
              {CATS.map((c, i) => <span key={c.key} className={styles.ledge} style={box(MAIN[i][0] - 8, MAIN[i][3], MAIN[i][2] + 8, MAIN[i][3] + LEDGE)} aria-hidden="true" />)}
              {CATS.map((c, i) => (
                <span key={c.key} className={styles.tag} style={at((MAIN[i][0] + MAIN[i][2]) / 2, MAIN[i][1] - 24)} aria-hidden="true">{c.key === "all" ? "VIEW ALL" : c.en}</span>
              ))}
            </>
          ) : (
            <>
              {/* 분류 화면: 위 벽에 분류 이름, 그 아래 판 벽(스크롤), 오른쪽 세로 막대 */}
              <p className={styles.catTitle} style={at(x0, S.top - (wide ? 64 : 76))}> {/* 왼쪽 끝 = 맨 왼쪽 LP 판 (2026-11-29 "카테고리명 왼쪽 정렬") */}
                <b>{C.en}</b>
              </p>
              {/* 검색 칸 = 직사각형 안에 돋보기 + "검색" 만 (2026-11-29 사장님, 그 전 = 둥근 칸 + 긴 안내 글 + ✕). 지우기 = 글자 지우기 · Esc */}
              <label className={styles.find} style={at(x0 + total, S.top - (wide ? 64 : 76))}> {/* 오른쪽 끝 = 맨 오른쪽 LP 판 오른쪽 끝 (2026-11-29) */}
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
                <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setQ(""); }}
                  aria-label="LP 검색 (가수 · 앨범 · 곡)" enterKeyHint="search" />
              </label>
              {query && lps && catLps.length === 0 && <p className={styles.noFind} style={at(368, S.top + 80)}>찾는 LP가 없어요</p>}
              <div key={cat} ref={area} className={styles.shelfScroll} onScroll={sync}
                style={{ ...box(x0 - 30, S.top - PAD, x0 + total + 30, S.top - PAD + viewH), padding: `${cq(PAD)} ${cq(30)} 0`, scrollPaddingTop: cq(PAD),
                  gridTemplateColumns: `repeat(${S.cols}, ${cq(S.w)})`, columnGap: cq(S.gap), rowGap: cq(S.row), ["--ov" as string]: cq(Math.min(24, S.gap * 0.5)) }}> {/* --ov = 받침이 판 양옆으로 나오는 만큼 (판 사이보다 작게 → 받침끼리 안 붙음) */}
                {catLps.map((lp, i) => (
                  <div key={lp.id} className={styles.slot}>
                    <button type="button" className={`${styles.cover} ${styles.rise}`} style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
                      onClick={() => playLp(lp)} aria-label={`${lp.artist} – ${lp.title}${lp.yt ? " 대표곡 듣기" : ""}`} title={`${lp.artist} – ${lp.title}${lp.year ? ` (${lp.year})` : ""}`}>
                      <span className={styles.one}><img src={smallCover(lp.cover)} alt="" draggable={false} loading="lazy" /></span>
                    </button>
                    <span className={styles.ledge} style={{ height: cq(LEDGE) }} aria-hidden="true" />
                  </div>
                ))}
              </div>
              {scrollable && (
                <div ref={trackEl} className={styles.track} style={box(x0 + total + (wide ? 26 : 14), S.top, x0 + total + (wide ? 36 : 24), S.top + viewH - PAD - 10)}
                  role="scrollbar" aria-orientation="vertical" aria-label="LP 벽 스크롤" aria-valuemin={0} aria-valuemax={100} tabIndex={0}
                  onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); dragging.current = true; moved.current = false; scrollToY(e.clientY); }}
                  onPointerMove={(e) => { if (dragging.current) { moved.current = true; scrollToY(e.clientY); } }}
                  onPointerUp={() => { dragging.current = false; }} onPointerCancel={() => { dragging.current = false; }}
                  onKeyDown={(e) => { const d = e.key === "ArrowDown" || e.key === "PageDown" ? 1 : e.key === "ArrowUp" || e.key === "PageUp" ? -1 : 0; if (d) { e.preventDefault(); area.current?.scrollBy({ top: d * area.current.clientHeight / 2, behavior: "smooth" }); } }}>
                  <span ref={thumbEl} className={styles.thumb} />
                </div>
              )}
            </>
          )}

          {/* 턴테이블 판: 원판을 세로로 눌러(비스듬히 본 모양) 그 안에서 돌림. 뒤집을 땐 들렸다가 뒤집혀 내려앉음 */}
          <div className={styles.discWrap} style={{ ...box(DISC.cx - DISC.r, DISC.cy - DISC.r, DISC.cx + DISC.r, DISC.cy + DISC.r), transform: `scaleY(${DISC.squash})` }} aria-hidden="true">
            <div className={`${styles.flipper} ${flipping ? styles.flipping : ""}`}>
              <div className={`${styles.disc} ${spinning ? styles.spin : ""}`}>
                {shown && <img className={styles.label} src={smallCover(shown.cover)} alt="" draggable={false} />}
              </div>
            </div>
          </div>
          {/* 턴테이블 바로 위 벽에 작은 글씨 (2026-11-30 사장님) — 턴테이블을 누르면 이 플레이리스트가 나옴 */}
          <span className={styles.deckTag} style={at(360, 828)} aria-hidden="true">Rumeg Playlist</span> {/* 2026-11-30 "Rumeg Playlist 로", 폭은 턴테이블 안 */}
          <span className={styles.lidEdge} style={box(228, 949, 492, 951)} aria-hidden="true" /> {/* 덮개 앞 모서리 */}
          <button type="button" className={styles.deck} style={box(...DECK)} onClick={toggle}
            aria-label={now === null ? `턴테이블 재생 (${side}면)` : "턴테이블 멈춤"} title={now === null ? "이달의 추천 곡 듣기" : "멈추기"} />
          {/* (판 아래 "A면 ⇄ B면" 버튼은 2026-11-29 뺌 — 면 바꾸기 = 오른쪽 위 창 목록에서 다른 면 곡 누르기, 판이 뒤집힘) */}
        </div>
      </div>

      {showGuide && (
        <div className={styles.guide} role="dialog" aria-label="LP 안내">
          {/* 머리 = 천천히 도는 작은 LP 판 + RUMEG LP (2026-11-30 사장님 "세로로 긴 창, 머리에 아이콘") */}
          <div className={styles.guideHead}>
            <svg className={styles.guideDisc} viewBox="0 0 32 32" aria-hidden="true">
              <circle cx="16" cy="16" r="15" fill="#2a1f17" />
              <circle cx="16" cy="16" r="12" fill="none" stroke="rgba(255,255,255,.13)" />
              <circle cx="16" cy="16" r="9" fill="none" stroke="rgba(255,255,255,.09)" />
              <circle cx="16" cy="16" r="5.5" fill="#b5713f" />
              <circle cx="16" cy="16" r="1.2" fill="#f7f1e8" />
            </svg>
            <b>RUMEG LP</b>
          </div>
          {/* 문장마다 한 줄씩 + 작은 그림(LP 표지 · 재생 · 턴테이블), 중요한 말은 굵게 */}
          <ul className={styles.guideList}>
            <li>
              <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="11" rx="1.5" /><circle cx="8" cy="8" r="2.6" /></svg>
              <span className={styles.guideOne}>Rumeg에 있는 <b>LP 목록</b>입니다.</span>
            </li>
            <li>
              <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path d="M6.7 5.5v5L10.6 8z" fill="currentColor" stroke="none" /></svg>
              <span>카테고리 속 LP를 클릭하시면 <b>수록곡</b>을 들어보실 수 있습니다.</span>
            </li>
            <li>
              <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="3" width="13" height="10" rx="1.5" /><circle cx="6.5" cy="8" r="2.7" /><path d="M12.2 5v3.6l-1.5 1.6" /></svg>
              <span>아래의 <b>턴테이블</b>에서는 루멕의 <b>{SIDES_MONTH}월 플레이리스트</b>를 확인하실 수 있습니다.</span>{/* 달 = lpSides.ts SIDES_MONTH (곡 목록 바꿀 때 같이 바뀜) */}
            </li>
          </ul>
          <div className={styles.guideBar}>
            <label><input type="checkbox" onChange={() => hideGuideUntil(endOfToday())} /><span>오늘 하루 그만 보기</span></label>
            <button type="button" onClick={() => setGuideClosed(true)} aria-label="닫기" title="닫기">✕</button>
          </div>
        </div>
      )}

      {/* 오른쪽 위 = 지금 곡 + 그 곡이 실린 LP + 재생기 + 이달의 추천 곡 목록 (분류 화면을 봐도 떠 있음) */}
      {track && (
        <aside className={`${styles.now} ${small ? styles.small : ""}`} aria-live="polite">
          <div className={styles.nowTop}>
            {/* ("LP 정보 ›" 버튼은 2026-11-30 뺌 — 창 안에 다 안 들어가서. 누르는 기능 없이 표지·곡·가수–앨범만) */}
            <div className={styles.nowLp}>
              {trackLp && <img src={smallCover(trackLp.cover)} alt="" draggable={false} />}
              <span>
                {solo && <small>{solo.tracks.length > 1 ? `앨범 ${solo.i + 1}/${solo.tracks.length}` : "LP 대표곡"}</small>} {/* 플레이리스트 재생 땐 "이달의 추천" 글씨 없음 (2026-11-30) */} {/* 면·몇 번째는 2026-11-29 뺌 */}
                <b>{track.track}</b>
                {trackLp && <em>{trackLp.artist} – {trackLp.title}</em>}
              </span>
            </div>
            <button type="button" className={styles.nowIcon} onClick={() => setSmall((v) => !v)} aria-label={small ? "창 펼치기" : "창 접기"} title={small ? "펼치기" : "접기"}>{small ? "▾" : "▴"}</button>
            <button type="button" className={styles.nowIcon} onClick={() => { setSolo(null); setNow(null); }} aria-label="끄기" title="끄기">✕</button>
          </div>
          <div className={styles.player}><div ref={holder} /></div>
          {/* LP 앨범 재생 중 = 그 앨범 전곡 목록 (맨 앞 대표곡), 턴테이블 = 이달의 추천 목록. 지금 곡 = 굵게 + 막대 움직임. 누르면 그 곡 */}
          {solo ? (<>
          <p className={styles.plTitle}>{trackLp ? trackLp.title : "앨범"} 전곡</p>
          <ol className={styles.playlist}>
            {solo.tracks.map(([yt, name], i) => {
              const on = i === solo.i;
              return (
                <li key={yt + i}>
                  <button type="button" className={on ? styles.plOn : ""} onClick={() => { setPaused(false); setSolo({ ...solo, i }); }}>
                    <span className={styles.plNo}>{on && spinning ? <i className={styles.eq} aria-hidden="true"><i /><i /><i /></i> : i + 1}</span>
                    <span className={styles.plText}><b>{name}</b>{i === 0 && solo.tracks.length > 1 && <em>대표곡</em>}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          </>) : (<>
          <p className={styles.plTitle}>루멕의 {SIDES_MONTH}월 플레이리스트</p>
          <ol className={styles.playlist}>
            {(["A", "B"] as const).map((s) => (
              <li key={s}>
                <ol>
                  {SIDES[s].map((t, i) => {
                    const on = !solo && s === side && i === now, l = lpOf(t.lp);
                    return (
                      <li key={t.yt}>
                        <button type="button" className={on ? styles.plOn : ""} onClick={() => pick(s, i)} disabled={flipping}>
                          <span className={styles.plNo}>{on && spinning ? <i className={styles.eq} aria-hidden="true"><i /><i /><i /></i> : (s === "B" ? SIDES.A.length : 0) + i + 1}</span> {/* 번호는 A·B 이어서 1~7 (A면·B면 제목은 2026-11-29 뺌) */}
                          <span className={styles.plText}><b>{t.track}</b>{l && <em>{l.artist}</em>}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </li>
            ))}
          </ol>
          </>)}
        </aside>
      )}
    </>
  );
}
