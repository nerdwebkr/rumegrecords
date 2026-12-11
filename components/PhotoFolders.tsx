"use client";

import { useEffect, useRef, useState } from "react";
import { keep, kept } from "@/lib/keep";
import { depth, goOut, push, travel, usePop } from "@/lib/nav";
import CameraWin, { CAMERA_ICON } from "./CameraWin";
import Paint, { PaintIcon } from "./Paint";
import MinesWin, { MineIcon } from "./MinesWin";
import PokerWin, { PokerIcon } from "./PokerWin";
import { SpaceIcon, SpaceWin } from "./SantaGame";
import { pixelFont } from "./fonts";
import shared from "./PhotoBooth.module.css";
import w from "./win95.module.css";
import styles from "./PhotoFolders.module.css";

// ── 루멕 사진첩 = 컴퓨터 바탕화면 (라운지 큰 액자 누르면 열림, 2026-11-10) ──
// 사장님 아이디어: 바탕화면처럼 노란 폴더들이 있고, 폴더 누르면 탐색기 창처럼 사진 썸네일 + 파일 이름(1.jpg …)
// 2026-12-04: 바탕화면 = 사진 폴더(안에 visitors · rumeg · 뻐꾸기) · 그림판 · 그림 폴더, 창·작업표시줄 = 옛 윈도우 95 모양 (부팅·로그인은 XP 그대로)
// 사진 누르면 크게 보기 (← → 로 같은 폴더 안 다음 사진)
// 사진 파일 = public/images/photos/폴더번호/1.webp … (만드는 법 art/photos/make.js, 폴더 나누기는 Claude가 임의로)
// 그 전: 해님 → 액자 벽 → 사진 콜라주(components 에서 뺌, art/album/PhotoCollage*.backup.txt)
// 지금(2026-12-04 사장님 "사진 액자 누르면 비동기 창으로, 이 사진 위에 폴더"): 라운지 위에 뜨는 창(뒤 라운지 살짝 어둡게)
//   창 바탕 = 사장님이 준 파란 하늘·초록 언덕 바탕화면 사진(public/images/photos/desktop_bg.webp, 원본 art/photos/src) + 그 위에 폴더
//   닫기 = 창 ✕ · 바깥 · Esc. 그 전(2026-11-10 ~ 12-04) = 베이지 전체 화면 + 왼쪽 위 홈·← (art/photos/PhotoFolders.fullscreen.*.backup.txt)
const BG = "/images/photos/desktop_bg.webp?v=1";
// 열 때 먼저 부팅 화면(까만 화면 + 가운데 RUMEG + 파란 칸 셋이 흐르는 막대)을 BOOT_MS 동안 보여 주고 바탕화면 (2026-12-04 사장님 "로딩 화면 막대바 1~2초")
//   = 옛 윈도우 XP 부팅 화면 모양 (2026-12-04 사장님 "Windows 대신 Rumeg, Microsoft 대신 records, 나머지 로고나 XP는 그대로")
//   네 색 깃발은 Claude 가 SVG 로 그림. ⚠ 깃발·xp 모양 = 마이크로소프트 상표를 닮음 (CLAUDE.md 공개 전 확인)
const BOOT_MS = 1800; // 2026-12-04 사장님 "1.8초로" (그 전 같은 날 2.2초 ← 2.5초, 처음 1.6초)
// 부팅 다음 = 로그인 화면 (옛 XP 시작 화면 모양, 2026-12-04 사장님 "배경화면 뜨기 전에 이 창, 계정 이름 Rumegrecords, 누르면 배경화면으로")
//   계정 그림 = 루멕 로고 (Claude 가 고름)
const USER = "Rumegrecords";
const USER_PIC = "/images/logo.webp?v=1";

// 네 색 깃발 (빨강·초록 / 파랑·노랑, 바람에 펄럭이는 모양) — 부팅 화면 큰 로고 + 작업표시줄 start 단추에 같이 씀
//   네모 칸 네 개를 물결 모양(wave)으로 휘게 해서 그림: u = 가로 0~1, v = 세로 0~1 → 그림 위 자리
function wave(u: number, v: number) {
  const x = 16 + 90 * u - 14 * v + 3 * Math.sin(Math.PI * v);       // 아래로 갈수록 왼쪽으로 (비스듬히)
  const y = 14 + 74 * v - 12 * u - 6 * Math.sin(2 * Math.PI * u);   // 오른쪽이 조금 높고 위아래로 출렁
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}
// 칸 하나 = 네 변을 8번씩 쪼개 따라 그린 선
function pane(u0: number, u1: number, v0: number, v1: number) {
  const pts: string[] = [];
  for (let i = 0; i <= 8; i++) pts.push(wave(u0 + (u1 - u0) * i / 8, v0));
  for (let i = 1; i <= 8; i++) pts.push(wave(u1, v0 + (v1 - v0) * i / 8));
  for (let i = 1; i <= 8; i++) pts.push(wave(u1 - (u1 - u0) * i / 8, v1));
  for (let i = 1; i < 8; i++) pts.push(wave(u0, v1 - (v1 - v0) * i / 8));
  return "M" + pts.join("L") + "Z";
}
// 칸 색 [위 밝은 색, 아래 진한 색] (윤기 나게 위→아래로 진해짐)
const PANES: [string, string, string][] = [
  [pane(0, .47, 0, .46), "#ff8a4c", "#e2421b"],   // 빨강 (왼쪽 위)
  [pane(.53, 1, 0, .46), "#a6dc4a", "#5ea51b"],   // 초록 (오른쪽 위)
  [pane(0, .47, .54, 1), "#5fb4ff", "#1f6fd6"],   // 파랑 (왼쪽 아래)
  [pane(.53, 1, .54, 1), "#ffd65a", "#f0a300"],   // 노랑 (오른쪽 아래)
];
function Flag({ className, id }: { className: string; id: string }) {
  return (
    <svg viewBox="0 0 110 92" className={className} aria-hidden="true">
      <defs>
        {PANES.map(([, a, b], i) => (
          <linearGradient key={i} id={`${id}${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} />
          </linearGradient>
        ))}
      </defs>
      {PANES.map(([d], i) => <path key={i} d={d} fill={`url(#${id}${i})`} />)}
    </svg>
  );
}

// 바탕화면 (2026-12-04 사장님 "폴더는 사진 하나에 visitors · rumeg · 뻐꾸기, 그림판 하나, 그림 폴더 하나" + 같은 날 "카메라도")
//   사진 = 폴더, 그림판 = 그림 그리는 프로그램(Paint.tsx), 그림 = 그림판에서 저장한 그림들(서버, 모든 손님 공유),
//   카메라 = 셀카 찍어 사진 > visitors 에 저장(CameraWin.tsx, 서버, 모든 손님 공유)
//   그 전 = 바탕화면에 visitors · film · 루멕 식구들 · 뻐꾸기 폴더 4개 (art/photos/PhotoFolders.xp.tsx.backup.txt)
//   같은 날 잠깐 카메라 · 사진 둘만 (사장님 "작업대에 사진이랑 사진 폴더만 남겨줘") → 그림판 · 그림 폴더 다시 (사장님 "그림판도 부활시키자")
//   그 전 같은 날 순서 = 카메라 → 그림판 → 사진 → 그림 ← 사진 → 그림판 → 그림 → 카메라
//   다시 카메라 → 그림판 → 사진 → 그림 (2026-12-04 사장님 "그림판도 부활시키자" + 그림 폴더도 같이)
const DESK: { id: string; name: string; app?: "paint" | "camera" }[] = [
  { id: "camera", name: "카메라", app: "camera" },
  { id: "paint", name: "그림판", app: "paint" },
  { id: "photos", name: "사진" },
  { id: "drawings", name: "그림" },
];

// Start 메뉴 = 게임 둘 (2026-12-04 사장님 "start 누르면 게임이 뜨고 선물상자 닷지게임 + 지뢰찾기 초급·중급·고급")
//   누르면 그림판·카메라처럼 바탕화면 창 안에서 뜸. 닷지 게임 = SantaGame.tsx SpaceWin (바 선물 상자 게임과 같은 순위표), 지뢰 찾기 = MinesWin.tsx
const GAMES = [
  { id: "space", name: "닷지 게임", Icon: SpaceIcon }, // 2026-12-04 사장님 "이름을 닷지 게임으로" (그 전 같은 날 "우주 유영")
  { id: "mines", name: "지뢰 찾기", Icon: MineIcon },
  { id: "poker", name: "포커", Icon: PokerIcon }, // 2026-12-04 사장님 "그림 포커처럼, 카드 = 1~5호기, 호스트 = 6번째 사진" (PokerWin.tsx)
];
const GAME_IDS = ["space", "mines", "poker"];
const inWin = (o: string | null) => o === "paint" || o === "camera" || GAME_IDS.includes(o ?? ""); // 바탕화면 창 안에서 뜨는 프로그램

// "사진" 폴더 안 폴더들: 이름 · 사진 폴더 번호(public/images/photos/번호) · 사진마다 [가로, 세로] (art/photos/make.js 출력값)
//   rumeg = 그 전 "루멕 식구들". film(1번, 사진 2장)은 2026-12-04 사장님이 뺌 (파일은 art/unused_public/images/photos/1 로 옮겨 둠 — 최적화 11차)
//   live = 카메라로 찍은 사진(서버 app/api/visitors)을 보여 줌 (가게 사진이 있으면 그 다음 번호부터)
//   가게 사진은 2026-12-04 사장님 "사진 폴더 속 사진들 다 지워줘, 폴더는 빈 채로" → 다 뺌 (파일 = art/unused_public/images/photos/2·3·4)
//   그 전 사진 크기: visitors [[1000,750],[750,1000],[750,1000]] · rumeg [[1000,950],[750,1000]] · 뻐꾸기 [[750,1000],[750,1000],[960,720]]
//   다시 넣으려면 파일을 public/images/photos/번호 로 되돌리고 photos 에 크기 적기
const PHOTO_DIRS: { name: string; dir: string; photos: [number, number][]; live?: boolean }[] = [
  { name: "visitors", dir: "2", photos: [], live: true },
  { name: "rumeg", dir: "3", photos: [] },
  { name: "뻐꾸기", dir: "4", photos: [] },
];

const src = (dir: string, i: number) => `/images/photos/${dir}/${i + 1}.webp`;

// 로고 = 깃발 + 작은 records + 큰 Rumeg + 주황 xp (부팅 화면 · 로그인 화면에 같이, 크기는 감싼 칸 글자 크기 따라감)
function Mark({ id }: { id: string }) {
  return (
    <div className={styles.bootMark}>
      <Flag className={styles.bootFlag} id={id} />
      <p className={styles.bootSmall}>records</p>
      <p className={styles.bootName}>Rumeg<sup>xp</sup></p>
    </div>
  );
}

// 폴더 그림 = 사장님이 준 XP 화면 캡처 속 "Drive" 노란 폴더를 그대로 오린 것 (2026-12-04 사장님 "그림으로 그리지 말고 여기 있는 거 그대로")
//   오리기 = art/photos/icons.js → public/images/photos/icons/folder.webp (⚠ 마이크로소프트 아이콘 = CLAUDE.md 공개 전 확인)
//   그 전 같은 날 = Claude 가 SVG 로 그린 열린 폴더 → 95 납작한 폴더 → XP 노란 폴더 (art/photos/PhotoFolders.xp.tsx.backup.txt)
const FOLDER_ICON = "/images/photos/icons/folder.webp?v=1"; // 같은 이름으로 바꾸면 v 올리기 (카메라 아이콘 = CameraWin.tsx CAMERA_ICON)
function Folder95({ className = styles.icon }: { className?: string }) {
  return <img src={FOLDER_ICON} alt="" className={className} draggable={false} />;
}
// "한 단계 위로" 단추 그림 (폴더 + 위 화살표)
function UpIcon() {
  return (
    <svg viewBox="0 0 16 16" className={styles.upIcon} aria-hidden="true" shapeRendering="crispEdges">
      <path d="M.5 5.5h5l1 1h8v8H.5z" fill="#f8de6a" stroke="#000" />
      <path d="M8 13V7M5.5 9.5 8 7l2.5 2.5" fill="none" stroke="#000" strokeWidth="1.4" shapeRendering="auto" />
    </svg>
  );
}

type Drawing = { id: number; name: string; url: string };
type Shot = { id: number; url: string };

// 내가 저장한 그림·사진의 비밀 번호표 { id: 번호표 } (이 브라우저에만 기억, 사진 도감 rumegMyPhotos 와 같은 방식)
//   → 내 것에만 ✕ 가 보여서 직접 지울 수 있음 (2026-12-04 사장님 "자기가 그린 그림·사진 직접 지울 수 있게, 사진 도감처럼")
type Kind = "drawings" | "visitors";
const MINE_KEY: Record<Kind, string> = { drawings: "rumegMyDrawings", visitors: "rumegMyVisitors" };
function readMine(k: Kind): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(MINE_KEY[k]) || "{}"); } catch { return {}; }
}
function writeMine(k: Kind, mine: Record<string, string>) {
  try { localStorage.setItem(MINE_KEY[k], JSON.stringify(mine)); } catch {}
}

export default function PhotoFolders({ onClose }: { onClose: () => void }) {
  // 열린 창: "photos"(사진 폴더) · "photos/0"(그 안 폴더) · "drawings"(그림 폴더) · "paint"(그림판) · null(바탕화면)
  const [open, setOpen] = useState<string | null>(() => { const v = kept("folderOpen"); return typeof v === "string" ? v : null; });
  const [zoom, setZoom] = useState<number | null>(() => kept("folderZoom") ?? null);  // 크게 보는 사진 순서 (열린 폴더 안)
  // 지금 단계: boot(부팅 1.8초) → login(계정 누르기) → desk(바탕화면)
  //   로그인하면 기록 칸에 folderDesk 를 적어 둠 → 새로고침하거나 창이 다시 그려져도 바로 바탕화면 (2026-12-04 버그: 그림판·카메라 ✕ 뒤 부팅부터 다시 뜰 수 있었음)
  const [stage, setStage] = useState<"boot" | "login" | "desk">(() => typeof kept("folderOpen") === "string" || kept("folderDesk") ? "desk" : "boot");
  function logIn() { keep({ folderDesk: true }); setStage("desk"); }
  useEffect(() => {
    if (stage !== "boot") return;
    new Image().src = BG; // 부팅 화면 동안 바탕화면 사진 미리 받기
    const t = setTimeout(() => setStage("login"), BOOT_MS);
    return () => clearTimeout(t);
  }, [stage]);
  // 작업표시줄 오른쪽 시계 (지금 시각, 30초마다 다시 봄) — 처음 그릴 땐 비워 뒀다가 화면에 뜬 뒤 채움
  const [clock, setClock] = useState("");
  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
    tick();
    const t = setInterval(tick, 30000);
    return () => clearInterval(t);
  }, []);

  // 그림 폴더 = 서버에 저장된 그림들 (app/api/drawings). 그림 폴더를 열 때 · 그림판에서 저장했을 때 다시 받아옴
  const [drawings, setDrawings] = useState<Drawing[] | null>(null);
  const [drawErr, setDrawErr] = useState(false);
  function loadDrawings() {
    setDrawErr(false);
    fetch("/api/drawings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { if (d?.success) setDrawings(d.drawings); else setDrawErr(true); })
      .catch(() => setDrawErr(true));
  }
  useEffect(() => { if (open === "drawings") loadDrawings(); }, [open]);
  // visitors 폴더 = 가게 사진 + 카메라로 찍은 사진들 (app/api/visitors). 그 폴더를 열 때 · 카메라에서 저장했을 때 다시 받아옴
  const [shots, setShots] = useState<Shot[]>([]);
  function loadShots() {
    fetch("/api/visitors", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { if (d?.success) setShots(d.photos); })
      .catch(() => {}); // 못 받아오면 가게 사진만 보임
  }
  const liveIdx = PHOTO_DIRS.findIndex((d) => d.live);

  // 내 그림·사진 번호표 (화면에 ✕ 보여 줄지 정하려고 같이 들고 있음)
  const [mine, setMine] = useState<Record<Kind, Record<string, string>>>({ drawings: {}, visitors: {} });
  useEffect(() => { setMine({ drawings: readMine("drawings"), visitors: readMine("visitors") }); }, []);
  function remember(k: Kind, id: number, token: string) {
    if (!token) return;
    const next = { ...readMine(k), [id]: token };
    writeMine(k, next); setMine((m) => ({ ...m, [k]: next }));
  }
  // 지우기: ✕ → "지울까요?" 창(예 · 아니요) → 서버에 번호표 보내 지움 → 폴더 다시 받기
  const [askDel, setAskDel] = useState<{ kind: Kind; id: number; name: string; msg?: string; busy?: boolean } | null>(null);
  async function doDelete() {
    if (!askDel) return;
    const { kind, id } = askDel;
    const token = readMine(kind)[id];
    setAskDel({ ...askDel, busy: true });
    try {
      const res = await fetch(`/api/${kind}/${id}`, { method: "DELETE", headers: { "X-Owner-Token": token ?? "" } });
      const data = await res.json().catch(() => null);
      if (data?.success || res.status === 403) { // 403 = 이미 지워졌거나 내 것 아님 → 번호표도 버림
        const next = { ...readMine(kind) }; delete next[id]; writeMine(kind, next); setMine((m) => ({ ...m, [kind]: next }));
      }
      if (!data?.success) { setAskDel({ ...askDel, busy: false, msg: data?.message ?? "지우지 못했어요." }); return; }
      setAskDel(null);
      if (kind === "drawings") loadDrawings(); else loadShots();
    } catch {
      setAskDel({ ...askDel, busy: false, msg: "지우지 못했어요. 인터넷 연결을 확인해 주세요." });
    }
  }
  useEffect(() => { if (open === `photos/${liveIdx}`) loadShots(); }, [open, liveIdx]);

  // 창 열기·안으로 들어가기·크게 보기 = 뒤로가기 기록 한 칸씩 (lib/nav.ts)
  function go(path: string) {
    if (push({ folderOpen: path, folderZoom: undefined })) { setOpen(path); setZoom(null); }
  }
  // 한 단계 위로 (사진 > visitors → 사진, 사진 → 바탕화면) = 뒤로 한 칸
  function upLevel() {
    setZoom(null);
    if (typeof history.state?.folderOpen === "string") travel(-1);
    else setOpen(open?.includes("/") ? open.split("/")[0] : null);
  }
  // 창 닫기 (✕) = 바탕화면까지 한 번에 (사진첩 안에서 쌓은 기록 칸 수 = depth 만큼 뒤로)
  //   2026-12-04 버그 고침: 그 전엔 폴더 이름 깊이("사진/visitors" = 2칸)만큼 뒤로 갔는데, 기록 칸이 그보다 적으면 너무 멀리 가서 작업대(사진첩)가 통째로 닫혔음
  function closeWin() {
    const n = depth();
    setOpen(null); setZoom(null);
    if (typeof history.state?.folderOpen === "string" && n > 0) travel(-n);
  }
  function openZoom(i: number) {
    if (push({ folderZoom: i })) setZoom(i);
  }
  function closeZoom() {
    setZoom(null);
    if (history.state?.folderZoom !== undefined) travel(-1);
  }
  // 크게 보기에서 이전·다음 사진 = 새 칸은 안 쌓고 지금 칸에만 적음
  function turnZoom(i: number) { setZoom(i); keep({ folderZoom: i }); }
  // 위치 칸 ▾ 목록에서 다른 폴더로 바로 가기 (2026-12-04 사장님 "화살표 누르면 다른 폴더들이 펼쳐지고 누르면 옮겨가게")
  //   뒤로가기 기록은 늘 "바탕화면 → 사진 → visitors" 처럼 폴더 깊이대로 쌓이게 맞춤 (그래야 ✕ · 한 단계 위로 · 폰 뒤로가기가 안 꼬임)
  //   윗 폴더로 = 그만큼 뒤로 / 바로 아래 폴더로 = 한 칸 쌓기 / 그 밖(옆 폴더 등) = 바탕화면까지 뒤로 간 다음 새 길을 쌓음(pending)
  const [drop, setDrop] = useState(false);
  const pending = useRef<string | null>(null);
  function jump(path: string) {
    setDrop(false);
    const cur = history.state?.folderOpen;
    if (path === open) return;
    if (typeof cur !== "string") { setOpen(path); setZoom(null); keep({ folderOpen: path }); return; }
    const n = cur.split("/").length, m = path.split("/").length, d = depth();
    setZoom(null);
    if (cur.startsWith(path + "/") && d === n) travel(m - n);       // 윗 폴더 (기록이 폴더 깊이대로일 때만)
    else if (path.startsWith(cur + "/") && m === n + 1) go(path);    // 바로 아래 폴더
    else if (d > 0) { pending.current = path; travel(-d); }          // 그 밖 = 바탕화면 칸까지 정확히 뒤로 → 새 길 쌓기
    else { setOpen(path); keep({ folderOpen: path }); }              // 기록이 없으면 지금 칸만 바꿈
  }
  usePop(() => {
    const to = pending.current;
    pending.current = null;
    if (to && typeof history.state?.folderOpen !== "string") {
      // 바탕화면까지 돌아왔으면 가려던 폴더 길을 한 칸씩 쌓기 (사진 → visitors)
      const parts = to.split("/");
      parts.forEach((_, i) => push({ folderOpen: parts.slice(0, i + 1).join("/"), folderZoom: undefined }));
      setOpen(to); setZoom(null);
      return;
    }
    const v = history.state?.folderOpen;
    setOpen(typeof v === "string" ? v : null);
    setZoom(history.state?.folderZoom ?? null);
  });

  // 지금 열린 폴더의 제목 · 안에 든 폴더 · 파일(사진·그림)
  let title = "";
  let dirs: { name: string; path: string }[] = [];
  let files: { name: string; src: string; del?: { kind: Kind; id: number } }[] = []; // del = 내 것(지울 수 있음)
  if (open === "photos") {
    title = "사진";
    dirs = PHOTO_DIRS.map((d, k) => ({ name: d.name, path: `photos/${k}` }));
  } else if (open?.startsWith("photos/")) {
    const d = PHOTO_DIRS[Number(open.split("/")[1])];
    if (d) {
      title = d.name;
      files = d.photos.map((_, i) => ({ name: `${i + 1}.jpg`, src: src(d.dir, i) }));
      if (d.live) files = files.concat(shots.map((x, i) => ({
        name: `${d.photos.length + i + 1}.jpg`, src: x.url,
        del: mine.visitors[x.id] ? { kind: "visitors" as const, id: x.id } : undefined,
      })));
    }
  } else if (open === "drawings") {
    title = "그림";
    files = (drawings ?? []).map((x) => ({
      name: `${x.name}.png`, src: x.url,
      del: mine.drawings[x.id] ? { kind: "drawings" as const, id: x.id } : undefined,
    }));
  }
  // ▾ 목록에 보일 폴더들 (사진 아래 폴더는 한 칸 들여서)
  const places = [
    { path: "photos", name: "사진", sub: false },
    ...PHOTO_DIRS.map((d, k) => ({ path: `photos/${k}`, name: d.name, sub: true })),
    { path: "drawings", name: "그림", sub: false }, // 그림 폴더 (2026-12-04 잠깐 뺐다가 같은 날 그림판과 같이 다시)
  ];
  const count = files.length;
  const objects = dirs.length + files.length;

  // Start 메뉴 펼침 (바탕화면 아무 데나 누르면 닫힘)
  const [startOpen, setStartOpen] = useState(false);
  const run = (id: string) => { setStartOpen(false); go(id); };

  // 작업대 끄기 = 오른쪽 위 ✕ · Start 메뉴 빨간 전원 · 로그인 화면 Turn off computer 만 (2026-12-04 사장님 "이 컨텐츠만 바깥 아무 곳 눌러도 안 꺼지게")
  //   그 전 = 창 바깥 누르기 · Esc 로도 꺼짐
  // 키보드: Esc = Start 메뉴 닫기 → 크게 보기 닫기 → 폴더·카메라·지뢰 찾기 창 닫기 (작업대는 안 꺼짐). 그림판·닷지 게임은 Esc 로 안 닫힘(그리던 그림 · 순위표 Esc 와 겹쳐서)
  //   ← → = 크게 보기에서 이전·다음 사진
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { if (startOpen) setStartOpen(false); else if (askDel) setAskDel(null); else if (zoom !== null) closeZoom(); else if (open === "paint" || open === "space") return; else if (open !== null) closeWin(); } // 작업대 자체는 Esc 로 안 꺼짐 (2026-12-04 사장님 "X · 전원으로만")
      if (zoom !== null && count && e.key === "ArrowRight") turnZoom((zoom + 1) % count);
      if (zoom !== null && count && e.key === "ArrowLeft") turnZoom((zoom - 1 + count) % count);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, zoom, count, onClose, askDel, startOpen]);

  return (
    <div className={styles.room}>
      {/* 사진첩 창 = 바탕화면 사진 + 아이콘들이 왼쪽 위부터 세로로 (윈도우 바탕화면처럼). 창 바깥 누르면 닫힘 */}
      <div className={`${styles.screen} ${stage === "boot" ? styles.booting : ""}`} style={stage === "desk" ? { backgroundImage: `url(${BG})` } : undefined}
        onClick={(e) => { e.stopPropagation(); setStartOpen(false); }} role="dialog" aria-label="루멕 사진첩" aria-busy={stage === "boot"}>
        {stage === "boot" ? (
          /* 부팅 화면: 네 색 깃발 + records / Rumeg xp + 아래 막대 (파란 칸 셋이 왼쪽 → 오른쪽으로 계속 흐름) */
          <div className={styles.boot}>
            <Mark id="pfBoot" />
            <span className={styles.bootBar} aria-hidden="true"><i /><i /><i /></span>
          </div>
        ) : stage === "login" ? (
          /* 로그인 화면: 위 진한 파란 띠 · 가운데 로고 + 안내 글 + 계정(누르면 바탕화면) · 아래 띠(왼쪽 Turn off computer = 사진첩 닫기) */
          <div className={styles.login}>
            <div className={styles.loginTop} />
            <div className={styles.loginMid}>
              <div className={styles.loginLogo}><Mark id="pfLogin" /></div>
              <p className={styles.loginHint}>To begin, click your user name</p>
              <button type="button" className={styles.user} onClick={logIn}>
                <span className={styles.userPic}><img src={USER_PIC} alt="" draggable={false} /></span>
                <span className={styles.userName}>{USER}</span>
              </button>
            </div>
            <div className={styles.loginBottom}>
              <button type="button" className={styles.turnOff} onClick={() => goOut(onClose)}>
                <span className={styles.powerIcon} aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M12 3v8" /><path d="M7.2 6.2a7.5 7.5 0 1 0 9.6 0" /></svg>
                </span>
                Turn off computer
              </button>
              <p className={styles.loginNote}>After you log on, you can add or change accounts.<br />Just go to Control Panel and click User Accounts.</p>
            </div>
          </div>
        ) : (
          <>
            <button type="button" className={styles.screenClose} onClick={() => goOut(onClose)} aria-label="사진첩 닫기">✕</button>
            <div className={styles.desktop}>
              {DESK.map((it) => (
                <button key={it.id} type="button" className={styles.folder} onClick={() => go(it.id)}>
                  {it.app === "paint" ? <PaintIcon className={styles.icon} /> : it.app === "camera" ? <img src={CAMERA_ICON} alt="" className={styles.icon} draggable={false} /> : <Folder95 />}
                  <span className={`${styles.label} ${pixelFont.className}`}>{it.name}</span>
                </button>
              ))}
            </div>
            {/* 작업표시줄 = 옛 윈도우 95 (2026-12-04 사장님 "바탕화면 전체를 95로"): 회색 줄 · 왼쪽 Start(누르면 게임 메뉴, 2026-12-04) · 열린 창 단추(모양만) · 오른쪽 시계
                그 전 = XP 파란 줄 + 초록 start (art/photos/PhotoFolders.xp.*.backup.txt) */}
            <div className={styles.taskbar}>
              <button type="button" className={`${styles.start} ${startOpen ? styles.startOn : ""}`} onClick={(e) => { e.stopPropagation(); setStartOpen(!startOpen); }} aria-expanded={startOpen} aria-label="Start 메뉴 (게임)">
                <Flag className={styles.startFlag} id="pfStart" />Start
              </button>
              {(title || inWin(open)) && (
                <span className={styles.task} aria-hidden="true">
                  {open === "paint" ? <PaintIcon className={styles.taskIcon} /> : open === "camera" ? <img src={CAMERA_ICON} alt="" className={styles.taskIcon} draggable={false} /> : open === "space" ? <SpaceIcon className={styles.taskIcon} /> : open === "mines" ? <MineIcon className={styles.taskIcon} /> : open === "poker" ? <PokerIcon className={styles.taskIcon} /> : <Folder95 className={styles.taskIcon} />}
                  <span className={styles.taskText}>{open === "paint" ? "Paint" : open === "camera" ? "Camera" : open === "space" ? "닷지 게임" : open === "mines" ? "지뢰 찾기" : open === "poker" ? "포커" : title}</span>
                </span>
              )}
              <span className={styles.tray} aria-hidden="true">{clock}</span>
            </div>
            {/* Start 메뉴 = 작업표시줄 위로 펼쳐지는 회색 상자 (왼쪽 남색 띠 + 게임 목록) */}
            {startOpen && (
              <div className={styles.startMenu} role="menu" aria-label="게임" onClick={(e) => e.stopPropagation()}>
                <span className={styles.startSide} aria-hidden="true">Rumeg<b>records</b></span>
                <div className={styles.startItems}>
                  {GAMES.map(({ id, name, Icon }) => (
                    <button key={id} type="button" role="menuitem" className={styles.startItem} onClick={() => run(id)}>
                      <Icon className={styles.startIcon} />{name}
                    </button>
                  ))}
                  {/* 빨간 전원 = 작업대 끄기 (2026-12-04 사장님 "start 에 빨간 전원 버튼, 눌러야 창이 꺼지게") */}
                  <hr className={styles.startSep} />
                  <button type="button" role="menuitem" className={styles.startItem} onClick={() => goOut(onClose)}>
                    <span className={styles.startPower} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 4v8" /><path d="M7.2 7.2a7 7 0 1 0 9.6 0" /></svg></span>전원 끄기
                  </button>
                </div>
              </div>
            )}
            {/* 그림판 · 카메라 = 바탕화면 창 안(작업표시줄 위)에서 뜸 → 바탕화면 창 밖으로 안 나감 (2026-12-04 사장님 "이전 창 넘어가지 않게")
                바깥을 눌러도 안 닫힘(그리던 그림 지키려고) → 닫기 = ✕ · 그림판 File > Exit */}
            {inWin(open) && (
              <div className={`${styles.inScreen} ${GAME_IDS.includes(open ?? "") ? styles.inScreenGame : ""}`} onClick={(e) => { e.stopPropagation(); setStartOpen(false); }}>
                {open === "paint" ? <Paint onClose={closeWin} onSaved={(id, token) => { remember("drawings", id, token); loadDrawings(); }} />
                  : open === "camera" ? <CameraWin onClose={closeWin} onSaved={(id, token) => { remember("visitors", id, token); loadShots(); }} />
                  : open === "space" ? <SpaceWin onClose={closeWin} />
                  : open === "poker" ? <PokerWin onClose={closeWin} />
                  : <MinesWin onClose={closeWin} />}
              </div>
            )}
          </>
        )}
      </div>

      {/* 폴더 창 = 옛 윈도우 95 탐색기 모양 (2026-12-04 사장님 "폴더 디자인 너무 쨍해, 95 레이아웃으로", 그 전 XP 탐색기 = art/photos/PhotoFolders.xp.*.backup.txt)
          회색 창 · 남색 제목 줄(✕ = 닫기) · 메뉴 줄(모양만) · 위치 칸 + 한 단계 위로 단추 · 흰 칸(폴더 · 사진 썸네일) · 상태 줄(N object(s)) */}
      {title && (
        <div className={styles.winBg} onClick={(e) => { e.stopPropagation(); closeWin(); }}>
          <section className={`${w.win} ${styles.fwin}`} onClick={(e) => { e.stopPropagation(); setDrop(false); }} role="dialog" aria-label={title}>
            <header className={w.title}>
              <Folder95 className={w.titleIcon} />
              <span className={w.titleText}>{title}</span>
              <span className={w.tBtn} aria-hidden="true"><svg viewBox="0 0 8 7"><path d="M1 6h5" /></svg></span>
              <span className={w.tBtn} aria-hidden="true"><svg viewBox="0 0 8 7"><path d="M.8.8h6.4v5.4H.8zM.8 1.6h6.4" /></svg></span>
              <button type="button" className={`${w.tBtn} ${w.tBtnGap}`} onClick={closeWin} aria-label="창 닫기">
                <svg viewBox="0 0 8 7"><path d="M1 .5l6 6M7 .5l-6 6" /></svg>
              </button>
            </header>
            <div className={w.menu} aria-hidden="true">
              {["File", "Edit", "View", "Help"].map((m) => <span key={m} className={w.menuItem}>{m}</span>)}
            </div>
            <div className={styles.ftools}>
              {/* 위치 칸: 누르면(▾) 폴더 목록이 아래로 펼쳐짐 → 고르면 그 폴더로 */}
              <div className={styles.comboWrap}>
                <button type="button" className={`${w.sunken} ${styles.combo}`} onClick={(e) => { e.stopPropagation(); setDrop(!drop); }} aria-expanded={drop} aria-label="다른 폴더로">
                  <Folder95 className={styles.comboIcon} />
                  <span className={styles.comboText}>{open?.startsWith("photos/") ? `사진 \\ ${title}` : title}</span>
                  <span className={`${styles.comboDrop} ${drop ? styles.comboDropOn : ""}`} aria-hidden="true">▾</span>
                </button>
                {drop && (
                  <ul className={styles.dropList} role="listbox" onClick={(e) => e.stopPropagation()}>
                    {places.map((pl) => (
                      <li key={pl.path}>
                        <button type="button" role="option" aria-selected={pl.path === open}
                          className={`${styles.dropItem} ${pl.sub ? styles.dropSub : ""} ${pl.path === open ? styles.dropOn : ""}`}
                          onClick={() => jump(pl.path)}>
                          <Folder95 className={styles.comboIcon} />{pl.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <button type="button" className={styles.upBtn} onClick={upLevel} title="Up One Level" aria-label="한 단계 위로"><UpIcon /></button>
            </div>
            <div className={`${w.sunken} ${styles.fview}`}>
              {dirs.map((d) => (
                <button key={d.path} type="button" className={styles.item} onClick={() => go(d.path)}>
                  <Folder95 className={styles.itemIcon} />
                  <span className={styles.itemName}>{d.name}</span>
                </button>
              ))}
              {files.map((f, i) => (
                <div key={f.src} className={styles.cell}>
                  <button type="button" className={styles.item} onClick={() => openZoom(i)}>
                    <span className={styles.thumb}><img src={f.src} alt={f.name} loading="lazy" draggable={false} /></span>
                    <span className={styles.itemName}>{f.name}</span>
                  </button>
                  {/* 내가 저장한 것에만 ✕ (지우기) */}
                  {f.del && (
                    <button type="button" className={`${w.tBtn} ${styles.del}`} title="지우기" aria-label={`${f.name} 지우기`}
                      onClick={() => setAskDel({ ...f.del!, name: f.name })}>
                      <svg viewBox="0 0 8 7"><path d="M1 .5l6 6M7 .5l-6 6" /></svg>
                    </button>
                  )}
                </div>
              ))}
              {open === "drawings" && drawings === null && !drawErr && <p className={styles.fnote}>불러오는 중…</p>}
              {open === "drawings" && drawErr && <p className={styles.fnote}>그림을 불러오지 못했어요.</p>}
              {open === "drawings" && drawings?.length === 0 && <p className={styles.fnote}>아직 그림이 없어요. 바탕화면 &apos;그림판&apos;에서 그리고 File → Save 로 저장해 보세요.</p>}
            </div>
            <footer className={w.status}><span className={w.statusCell} style={{ flex: 1 }}>{objects} object(s)</span></footer>

            {/* 지울까요? 창 (옛 윈도우 "Confirm File Delete" 처럼) */}
            {askDel && (
              <div className={styles.dlgBg}>
                <div className={`${w.win} ${styles.dlg}`} role="alertdialog" aria-label="지우기">
                  <header className={w.title}><span className={w.titleText}>Confirm File Delete</span></header>
                  <div className={styles.dlgBody}>
                    <p className={styles.dlgMsg}>{askDel.msg ?? `'${askDel.name}' 을(를) 지울까요?`}</p>
                    {!askDel.msg && <p className={styles.dlgNote}>모든 손님 화면에서 사라지고, 되돌릴 수 없어요.</p>}
                    <div className={styles.dlgBtns}>
                      {askDel.msg ? <button type="button" className={w.btn} autoFocus onClick={() => setAskDel(null)}>OK</button> : <>
                        <button type="button" className={w.btn} autoFocus disabled={askDel.busy} onClick={doDelete}>{askDel.busy ? "지우는 중..." : "예"}</button>
                        <button type="button" className={w.btn} disabled={askDel.busy} onClick={() => setAskDel(null)}>아니요</button>
                      </>}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* 크게 보기 (도감·편지와 같은 모양) + 양옆 ‹ › 로 같은 폴더 안 사진 넘기기
          2026-12-04 사장님: 사진을 눌러도 닫힘 + ✕ 는 사진 바깥 오른쪽 위 흰 글자 */}
      {title && zoom !== null && files[zoom] && (
        <div className={shared.zoomBg} onClick={(e) => { e.stopPropagation(); closeZoom(); }}>
          <span className={styles.zoomFrame}>
            <img className={styles.zoomImg} src={files[zoom].src} alt={files[zoom].name} />
            <button type="button" className={styles.zoomX} onClick={(e) => { e.stopPropagation(); closeZoom(); }} aria-label="닫기">✕</button>
          </span>
          {count > 1 && <>
            <button type="button" className={`${styles.zoomNav} ${styles.zoomPrev}`} aria-label="이전 사진"
              onClick={(e) => { e.stopPropagation(); turnZoom((zoom - 1 + count) % count); }}>‹</button>
            <button type="button" className={`${styles.zoomNav} ${styles.zoomNext}`} aria-label="다음 사진"
              onClick={(e) => { e.stopPropagation(); turnZoom((zoom + 1) % count); }}>›</button>
          </>}
          <span className={styles.zoomName}>{files[zoom].name}</span>
        </div>
      )}
    </div>
  );
}
