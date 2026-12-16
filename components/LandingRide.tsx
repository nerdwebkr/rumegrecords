"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { hintFont, popFont } from "./landingFont";
import styles from "./LandingRide.module.css";

// ── 첫 화면(랜딩): 선을 그려 썰매 탄 산타를 루멕 문으로 보내기 ── 2026-11-27 사장님
// "라인 라이더처럼" = 그린 선 위로 썰매가 미끄러지는 방식만 빌림 (그 게임의 캐릭터·그림·화면은 따라 하지 않음, 산타·가게는 Claude 가 직접 그림)
// 왼쪽 아래 = 마포갈비 · 루멕 외관 사진을 오린 것(mapo_photo.webp · shop_photo.webp, art/landing_photos.js — 2026-11-28, 그 전 손그림 art/landing_shop.js), 오른쪽 위 = 눈썰매 탄 두 아이 사진(사장님이 준 사진을 오림 kids.webp, art/landing_kids_photo.js — 그 전 손그림 art/landing_kids.js)
//   (2026-11-27 사장님 "산타 대신 이 아이들로" — 그 전 산타 = santa.webp, art/landing_santa.js. 코드 안 이름 santa·ride 는 그대로 = 썰매 탄 아이들)
// 아이들 머리 위 말풍선 "야르" + "(비탈길을 그려주세요.)" (2026-11-27 사장님 — 그 전 "루멕으로 보내주삼", 왼쪽 위 제목·설명은 뺌 art/landing/*.v1.backup.txt)
// 손가락·마우스로 선을 그리면 다 그리자마자 산타가 출발 → 문에 닿으면 문 안으로 쏙 → 화면이 밝아지며 라운지(/main)
// 떨어지거나 멈추면 산타만 제자리로 (그린 선은 남음, 다시 그리면 또 출발). "선 지우기" = 그린 선 다 지움
// 사이트 주소(/)로 들어올 때마다 이 화면부터. /main 으로 바로 오면 건너뜀
// ⚠ 건물·나무·문이 "보이는 자리" = LandingRide.module.css 맨 위 계산식, "부딪히는 자리" = 아래 숫자 + fit() → 한쪽을 고치면 다른 쪽도 같이 (2026-12-10 최적화: 화면 코드가 뜨기 전부터 그림이 보이게)

// 가게 그림 안 좌표 (art/landing_shop.js 의 800×440 그림 기준)
// 2026-11-28 사장님 "루멕·마포갈비 그림 대신 사진 크롭해서" → 사진을 오린 shop_photo.webp (art/landing_photos.js, 단위 = 루멕 폭 800)
// (그 전 손그림 = shop.webp 800×440, 문 294~390 · 198~380, 땅 393 — art/landing_shop.js)
const SHOP = { w: 800, h: 272 };
const DOOR = { x1: 341, x2: 473, y1: 65, y2: 207 }; // 문 (사진 속 두 짝 문)
// 문으로 들어가지는 범위 (루멕 사진 단위, 차원문 빛 크기는 그대로) = 왼쪽 창문(빨간 동그라미 왼쪽) ~ 오른쪽 창문, 지붕 ~ 문 아래
//   2026-12-02 사장님이 보낸 사진만큼 ("범위를 내가 보낸 사진 만큼으로") — 그 전 같은 날 = 문 + 양옆 산타 1.6개 · 위 3개, 2026-11-28 = 양옆 0.4 · 위 2
const ENTER = { x1: 215, x2: 605, y1: 0 };
// 땅 = 사진 속 인도 (길이 오른쪽으로 오르막이라 기울어짐): 루멕 왼쪽 끝(단위 x 0) y 248 → 오른쪽 끝(x 800) y 181, 왼쪽 화면 끝까지 같은 기울기로 이어짐
const GROUND_L = 248, GROUND_R = 181;
const groundAt = (x: number) => GROUND_L + ((GROUND_R - GROUND_L) * x) / SHOP.w; // 단위 x → 땅 높이(단위)
// 은행나무 두 그루 = 사장님이 준 사진을 오린 것 (2026-11-27 "직접 그리지 말고 사진 크롭해서", art/landing_trees_photo.js → ginkgo1·2.webp, 바닥 = 줄기 밑동)
// 루멕 오른쪽에 바짝 붙여 세움, 높이 = 가게 그림 높이 × h ("너무 크지 않게"). 부딪힘 = 사진의 안 투명한 자리 그대로 (그 전 손그림 한 그루 = art/landing_tree.js)
const TREES = [
  { src: "ginkgo1", ratio: 196 / 610, h: 1.0 },
  { src: "ginkgo2", ratio: 259 / 702, h: 1.12 },
];
// 그림 주소: 컴퓨터 = 이름.webp, 폰 = 이름_s.webp (폰 화면 크기에 맞춘 작은 그림, 2026-12-11 "휴대폰 랜딩이 느려" — art/landing_small.js). ⚠ 그림을 바꾸면 V 를 올리고 landing_small.js 다시
const V = 7;
const url = (name: string, small = false) => `/images/landing/${name}${small ? "_s" : ""}.webp?v=${V}`;
// <picture> = 화면 폭을 보고 브라우저가 작은 그림·큰 그림 중 하나만 받음
const Pic = ({ name, ...img }: { name: string } & React.ImgHTMLAttributes<HTMLImageElement>) => (
  <picture><source media="(max-width: 699.98px)" srcSet={url(name, true)} /><img src={url(name)} fetchPriority="high" draggable={false} {...img} /></picture>
);
const TREE_SCALE = 2 / 3; // 은행나무 크기 (2026-12-02 사장님 "높이 좀 낮춰, 2/3 정도로") — 폭도 같이 줄어 모양 그대로, 밑동은 땅에 그대로
const TREE_DOWN = 14; // 은행나무를 땅 선보다 아래로 (루멕 사진 단위, 2026-12-02 사장님 "공중에 떠 있는 것 같아, 좀만 내려줘" — 밑동이 루멕 사진 아래 끝쯤)
const PHOTO_UP = (W: number) => (W < 700 ? 0.75 : 1.1); // 사진 루멕·마포갈비 크기: 컴퓨터 1.1 · 폰 0.75 (2026-11-28 "폰 가게가 너무 작아 키워줘 · 컴퓨터 살짝 키워도 돼", 그 전 1 · 0.5). 나무는 그대로
const SHOP_SHIFT = (W: number) => (W < 700 ? 0 : W * 0.06); // 컴퓨터는 건물을 오른쪽으로 화면 폭 6% (2026-11-28 "건물들을 오른쪽으로")
const SHOP_SCALE = 2 / 3; // 가게 그림 크기 (2026-11-27 사장님 "2/3 만큼 줄여주고")
const SHOP_LEFT = 170;    // 루멕 왼쪽에 남기는 자리 (가게 그림 단위) = 마포갈비가 조금만 보이게 (2026-11-28 "둘 다 왼쪽으로, 마포갈비 더 잘려도 돼" 260 → 170)
// 루멕 왼쪽 옆 건물 "마포갈비" = 사진을 오린 mapo_photo.webp (2026-11-28, art/landing_photos.js — 그 전 손그림 neighbor.webp = art/landing_neighbor.js)
// 자리(단위): 오른쪽 끝이 루멕 왼쪽 끝(x 0)에 붙음, 폭 340 · 높이 333, 위쪽 = y -54 (간판이 루멕 지붕보다 높음, 바닥이 루멕 왼쪽 인도와 맞음)
const MAPO = { top: -54 };
// 썰매가 마포갈비 간판 아래 · 루멕 벽(x 0) 왼쪽에 들어가면 "마포갈비 아주머니의 분노" 창
const NEIGHBOR = { roof: MAPO.top, wall: 0 };
// 차원문 빛 알갱이 [가로 자리 %, 늦게 시작(초), 올라가는 시간(초), 크기 px] — 매번 같은 자리 (화면이 다시 그려져도 안 튀게)
const PORTAL_DOTS: [number, number, number, number][] = [[18, 0, 1.9, 3], [30, .7, 2.3, 2], [42, .3, 1.7, 3], [50, 1.2, 2.1, 4], [58, .5, 1.8, 2], [66, 1.6, 2.4, 3], [76, .9, 2, 2], [36, 1.9, 2.2, 2], [62, 2.3, 1.9, 3], [24, 1.4, 2.5, 2]];
// 아이들 그림 칸 (art/landing_kids.js 의 X0·Y0·W·H, 단위 = 크기 R 의 1/14, 모자 꼭대기 ≈ -34) — 그림 한가운데(썰매 위) = 산타 자리, 썰매 날 바닥 = +12
// 2026-11-27 사진(440×266)으로 바꿈: 폭 76 단위(보이는 크기만 키움, 부딪히는 크기 R 은 그대로), 썰매 바닥 ≈ +13.5 (그 전 손그림 칸 = x0 -26, y0 -40, w 50, h 56)
const SANTA_BOX = { x0: -38, y0: -32.5, w: 76, h: 46 };
// 처음 자리 (화면 비율) — 2026-11-27 사장님 "살짝 내리고"(0.15 → 0.32) → "애들 좀만 더 위로"(0.32 → 0.27), 폰 = 오른쪽 위 구석
// 2026-11-28 사장님: 말풍선 그림을 없애고 아이들 머리 위에 "draw the line to rumeg ..." 글씨가 떴다 사라졌다 (그 전 말풍선 = art/landing/LandingRide.v8.backup.txt, 그림 public/images/landing/bubble.webp 는 남겨 둠)
type P = { x: number; y: number };
const HEAD = 2.35; // 아이들 모자 꼭대기 = 자리에서 R × 2.35 위 (사진 기준)
const TEXT_GAP = 16; // 글씨 아랫줄 ~ 모자 꼭대기 사이 (px) — 2026-11-28 "조금만 위로, 너무 붙어 있어" (그 전 6)
const PHONE = (W: number) => W < 700;
const KID_HALF = 2.7; // 아이들 사진 폭의 절반 = R × 2.7 (SANTA_BOX 폭 76 단위)
const startAt = (W: number, H: number, R: number) => {
  // 폰 = 오른쪽, 화면 높이 32% 쯤 (2026-12-01 사장님 "너무 위에 말고 좀 더 아래로" → "더 아래로", 22% → 32%, 그 전 = 맨 위 구석 R × 2.35 + 50px ≈ 80px)
  if (PHONE(W)) return { x: W - R * KID_HALF - 8, y: Math.max(H * 0.32, R * HEAD + TEXT_GAP + 34) };
  return { x: Math.min(W * 0.86, W - R * KID_HALF - 12), y: Math.max(H * 0.2, R * HEAD + TEXT_GAP + 40) }; // 컴퓨터 = 오른쪽 위 (2026-11-28 사장님이 동그라미 친 자리, 그 전 82% · 27%)
};
// 글씨 자리: 아이들 머리 위 가운데, 화면 밖으로는 안 나가게 (half = 글씨 폭의 절반)
// 타는 중 글씨(지금은 실패 "ㄱ-" 만)는 머리에 더 가깝게 (2026-11-28 "야르는 너무 띄워져 있어") — 썰매가 기울면 모자가 낮아져서 기다릴 때보다 훨씬 적게
const RIDE_GAP = -6;
const hintAt = (W: number, R: number, p: P, half: number, gap = TEXT_GAP) => ({ left: Math.max(half + 6, Math.min(W - half - 6, p.x)), top: Math.max(4, p.y - R * HEAD - gap) });

type Seg = [P, P];
type Ride = { p: P; v: P; ang: number; dir: number; mode: "wait" | "go" | "in" | "fail" | "angry"; t: number; still: number; inT: number };
type Leaf = { x: number; y: number; vx: number; vy: number; a: number; va: number; t: number }; // 나무에 박을 때 떨어지는 은행잎

export default function LandingRide() {
  const router = useRouter();
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [angry, setAngry] = useState(false);                     // "마포갈비 아주머니의 분노" 창
  const [shake, setShake] = useState(0);                         // 나무 흔들림 (박을 때마다 숫자를 올려 애니메이션을 다시 시작)
  const [hitTree, setHitTree] = useState(-1);                     // 방금 박은 나무 (그 나무만 흔들림)
  const [phase, setPhase] = useState<"play" | "in" | "out">("play");
  const [miss, setMiss] = useState(false); // 방금 실패 → 말풍선 글씨 잠깐 바뀜
  const [bubble, setBubble] = useState<{ x: number; y: number; r: number; w: number; h: number } | null>(null); // 머리 위 글씨 처음 자리 (아이들 자리)
  const [riding, setRiding] = useState(false); // 타고 내려가는 중 (2026-11-27 사장님) — 이때는 머리 위 글씨 없음 (2026-12-05 "야르" 뺌)
  const bubRef = useRef<HTMLDivElement>(null);
  const kidRef = useRef<HTMLImageElement>(null); // 화면 코드가 뜨기 전에 먼저 보이는 아이들 (그림판이 그리기 시작하면 숨김)
  const lines = useRef<P[][]>([]);         // 그린 선들
  const ride = useRef<Ride | null>(null);
  const api = useRef({ clear: () => {}, calm: () => {} });

  // 라운지(/main) 미리 받기 (2026-12-11 "휴대폰 랜딩이 느려": 문에 들어가고 라운지가 2초 넘게 걸렸음)
  //   랜딩이 다 뜨고 1초 뒤 라운지 페이지 글(HTML)을 한 번 읽어서, 거기 적힌 코드·글꼴·라운지 그림을 하나씩 받아 브라우저가 기억하게 함. 데이터 절약 모드면 안 함
  //   ⚠ router.prefetch 는 쓰지 말기 (2026-11-28: 배포 서버에서 끝없이 다시 받아서 첫 화면 인터넷을 잡아먹었음)
  useEffect(() => {
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const low = { priority: "low" } as RequestInit; // 다른 것보다 나중에
    const warm = async () => {
      try {
        // 라운지가 열리자마자 쓰는 것만 = 미리 받기 표시가 붙은 글꼴 2개 + 코드 + 라운지 그림
        // (2026-12-17 최적화: 그 전엔 글 속의 파일 주소를 전부 골라서, 글꼴 목록에 이름만 적힌 안 쓰는 글꼴 10개(1MB)까지 받느라 라운지 그림이 뒤로 밀렸음)
        const page = new DOMParser().parseFromString(await (await fetch("/main", low)).text(), "text/html");
        const files = new Set([...page.querySelectorAll('link[rel="preload"], link[rel="stylesheet"], script[src]:not([nomodule]), img[src^="/images/page1/"]')].map((e) => e.getAttribute("href") ?? e.getAttribute("src")).filter((f) => f?.startsWith("/")) as string[]);
        await Promise.all([...files].map((f) => fetch(f, low)));
      } catch { /* 못 받아도 괜찮음 → 문에 들어갈 때 받음 */ }
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const later = () => { timer = setTimeout(warm, 1000); };
    if (document.readyState === "complete") later(); else window.addEventListener("load", later, { once: true });
    return () => { window.removeEventListener("load", later); clearTimeout(timer); };
  }, []);

  useEffect(() => {
    const cv = cvRef.current!, c = cv.getContext("2d")!;
    let W = 0, H = 0, R = 14, raf = 0, last = 0, drawing: P[] | null = null;
    let sh = { x: 0, y: 0, w: 0, h: 0 }, trs: { x: number; y: number; w: number; h: number }[] = [], ground: Seg = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
    // 은행나무 사진의 투명도 지도 (작게 줄여 한 번 읽어 둠) → 썰매가 잎·줄기 위인지 확인
    const alpha = TREES.map((t) => { const im = new Image(), m = { w: 0, h: 0, a: new Uint8ClampedArray(0) };
      im.onload = () => { const w = 80, h = Math.round(w / t.ratio), cv2 = document.createElement("canvas"); cv2.width = w; cv2.height = h; const c2 = cv2.getContext("2d")!; c2.drawImage(im, 0, 0, w, h); const d = c2.getImageData(0, 0, w, h).data; m.a = new Uint8ClampedArray(w * h); for (let i = 0; i < w * h; i++) m.a[i] = d[i * 4 + 3]; m.w = w; m.h = h; };
      im.src = url(t.src, innerWidth < 700); return m; });
    let leaves: Leaf[] = [];
    // 그린 선이 바뀔 때만 다시 만드는 것 두 가지 (2026-12-10 최적화, 그 전엔 타는 동안 한 장면에 10번씩 새로 만듦): walls = 부딪히는 선 조각들(땅 + 그린 선), ink = 화면에 그릴 선 모양
    let walls: Seg[] = [], ink = new Path2D();
    const trace = (path: Path2D, l: P[]) => l.forEach((q, i) => (i ? path.lineTo(q.x, q.y) : path.moveTo(q.x, q.y)));
    const setLines = (ls: P[][]) => {
      lines.current = ls; ink = new Path2D(); for (const l of ls) trace(ink, l);
      walls = [ground, ...ls.flatMap((l) => l.slice(1).map((q, i) => [l[i], q] as Seg))];
    };
    // 그림판은 움직이는 게 있을 때만 그림 (2026-12-10 최적화, 그 전엔 가만히 기다릴 때도 1초에 60번씩 다시 그림) → 뭔가 바뀌면 wake() 로 깨움
    const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
    const start = () => startAt(W, H, R);
    const pic = new Image(); pic.onload = wake; pic.src = url("kids", innerWidth < 700);
    // 말풍선 자리를 아이들 머리 위로 (화면 밖으로는 안 나가게). 타는 동안은 매 장면, 처음으로 돌아갈 때도 바로 옮김
    // — 2026-11-27 고침: 마포갈비·나무에 박고 처음으로 돌아가도 말풍선이 박은 자리에 남아 있던 버그 (React 는 같은 값이면 자리를 다시 안 써서)
    const placeBubble = (p: P, gap = TEXT_GAP) => {
      const b = bubRef.current; if (!b) return;
      const at = hintAt(W, R, p, b.offsetWidth / 2, gap);
      b.style.left = `${at.left}px`; b.style.top = `${at.top}px`;
    };
    const reset = (mode: Ride["mode"] = "wait") => { ride.current = { p: start(), v: { x: 0, y: 0 }, ang: 0, dir: -1, mode, t: 0, still: 0, inT: 0 }; setBubble({ ...start(), r: R, w: W, h: H }); setRiding(false); placeBubble(start()); wake(); };

    // 화면 크기 → 가게 그림 크기·자리, 땅 선 (크기가 바뀌면 그린 선은 지움)
    const fit = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      W = innerWidth; H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      // 루멕 = 원래 자리 (왼쪽 끝 쪽, 2026-11-27 사장님 "원래 루멕으로 돌려주고"), 그 왼쪽 화면 끝까지 = 마포갈비 선, 오른쪽 = 은행나무
      // 사진은 손그림보다 납작해서 컴퓨터에선 1.25배 (문 크기가 예전과 비슷하게, 2026-11-28). 폰은 좁아서 그대로
      const w = Math.min(W < 700 ? W * 0.96 : W * 0.56, 820) * SHOP_SCALE * PHOTO_UP(W), h = (w * SHOP.h) / SHOP.w;
      sh = { x: SHOP_SHIFT(W) + (SHOP_LEFT * w) / SHOP.w, y: H - h - (W < 700 ? H * 0.06 : H * 0.05), w, h };
      const u = w / SHOP.w, gyAt = (sx: number) => sh.y + groundAt((sx - sh.x) / u) * u; // 화면 x → 땅 높이(px)
      const gy = gyAt(sh.x + w); // 루멕 오른쪽 끝 땅 = 은행나무 서는 곳
      ground = [{ x: -20, y: gyAt(-20) }, { x: sh.x + w, y: gy }]; // 땅 = 화면 왼쪽 끝(마포갈비 앞 인도) ~ 루멕 인도 끝, 기울어짐 (그 밖은 떨어짐)
      // 은행나무 두 그루: 루멕 오른쪽에 바짝 붙여 땅에 세움 (나무끼리 살짝 겹침)
      const sizes = TREES.map((t) => { const th = (w / PHOTO_UP(W)) * 0.55 * t.h * TREE_SCALE; return { w: th * t.ratio, h: th }; }); // 나무 크기는 손그림 가게 때와 같게 (그때 가게 높이 = 폭 × 0.55)
      let x = sh.x + w - sizes[0].w * 0.12;
      trs = sizes.map((z) => { const t = { x, y: gy + 2 + TREE_DOWN * u - z.h, w: z.w, h: z.h }; x += z.w * 0.8; return t; });
      R = Math.max(13, Math.min(22, W / 55)); // 산타 크기 (2026-11-27 손그림으로 바꾸며 조금 키움, 그 전 10~16)
      setLines([]); reset();
    };
    // 썰매가 은행나무(사진의 잎·줄기 자리)에 들어갔는지 — 썰매 가운데와 둘레 네 점 중 하나라도 진한 자리면 박음 (몇 번째 나무인지, 없으면 -1)
    const inTree = (p: P) => trs.findIndex((t, i) => {
      const m = alpha[i]; if (!m.w) return false;
      return [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].some(([dx, dy]) => {
        const x = Math.floor(((p.x + dx * R - t.x) / t.w) * m.w), y = Math.floor(((p.y + dy * R - t.y) / t.h) * m.h);
        return x >= 0 && y >= 0 && x < m.w && y < m.h && m.a[y * m.w + x] > 140;
      });
    });
    // 썰매가 옆 건물(마포갈비)에 들어갔는지 (지붕 아래 · 벽 안)
    const inNeighbor = (p: P) => p.x < sh.x + sh.w * (NEIGHBOR.wall / SHOP.w) + R * 0.3 && p.y > sh.y + sh.h * (NEIGHBOR.roof / SHOP.h) - R * 0.3;
    const door = () => ({ x1: sh.x + (DOOR.x1 / SHOP.w) * sh.w, x2: sh.x + (DOOR.x2 / SHOP.w) * sh.w, y1: sh.y + (DOOR.y1 / SHOP.h) * sh.h, y2: sh.y + (DOOR.y2 / SHOP.h) * sh.h });
    api.current.clear = () => { setLines([]); wake(); if (ride.current?.mode !== "in" && ride.current?.mode !== "angry") reset(); };
    api.current.calm = () => { setLines([]); reset(); }; // 마포갈비 창 닫으면 처음으로 (그린 선도 지움)

    // ── 물리: 중력 + 선에 닿으면 밀려나며 미끄러짐 ──
    // 중력·빠르기 기준 길이 = 화면 높이, 단 폭 × 0.8 보다는 안 큼 (2026-11-28 사장님 "휴대폰에서 중력이 너무 세서 루멕에 넣기 힘들어")
    // 폰은 세로로 길어서 높이로만 정하면 가게 크기에 비해 중력이 컴퓨터의 2.5배였음 → 이제 폰도 컴퓨터와 비슷한 느낌 (컴퓨터는 그대로)
    const G = () => Math.min(H, W * 0.8);
    const step = (r: Ride, dt: number) => {
      const g = G() * 1.5, vmax = G() * 2.2;
      r.v.y += g * dt; r.p.x += r.v.x * dt; r.p.y += r.v.y * dt;
      let touch = false;
      for (const [a, b] of walls) {
        // 썰매에서 멀리 있는 선은 계산 없이 건너뜀 (결과는 같음)
        if (r.p.x <= Math.min(a.x, b.x) - R || r.p.x >= Math.max(a.x, b.x) + R || r.p.y <= Math.min(a.y, b.y) - R || r.p.y >= Math.max(a.y, b.y) + R) continue;
        const ax = b.x - a.x, ay = b.y - a.y, L = ax * ax + ay * ay || 1;
        const t = Math.max(0, Math.min(1, ((r.p.x - a.x) * ax + (r.p.y - a.y) * ay) / L));
        const cx = a.x + ax * t, cy = a.y + ay * t, dx = r.p.x - cx, dy = r.p.y - cy, d = Math.hypot(dx, dy);
        if (d >= R) continue;
        let nx = dx / (d || 1), ny = dy / (d || 1);
        if (!d) { const l = Math.sqrt(L); nx = ay / l; ny = -ax / l; if (ny > 0) { nx = -nx; ny = -ny; } }
        r.p.x = cx + nx * R; r.p.y = cy + ny * R;
        const vn = r.v.x * nx + r.v.y * ny;
        if (vn < 0) { r.v.x -= nx * vn; r.v.y -= ny * vn; }
        touch = true;
        // 썰매가 선 기울기를 따라 누움
        if (ny < 0) r.ang += (Math.atan2(-nx, -ny) - r.ang) * 0.35;
      }
      if (touch) { r.v.x *= 1 - 0.25 * dt; r.v.y *= 1 - 0.25 * dt; }
      const sp = Math.hypot(r.v.x, r.v.y); if (sp > vmax) { r.v.x *= vmax / sp; r.v.y *= vmax / sp; }
      if (Math.abs(r.v.x) > 20) r.dir = r.v.x < 0 ? -1 : 1;
      if (!touch) r.ang *= 1 - 2 * dt;
    };

    const fail = () => {
      const r = ride.current!; r.mode = "fail"; r.t = 0; setMiss(true); setRiding(false); setBubble({ ...start(), r: R, w: W, h: H });
      setTimeout(() => { setMiss(false); if (ride.current?.mode === "fail") reset(); }, 1100);
    };
    // 은행나무에 박음: 박자마자 그린 선 다 지우고 처음으로 + 말풍선 "ㄱ-" (2026-11-27 사장님 "쿵! 말고 박자마자 그냥 ㄱ- 띄우고 초기화")
    // 나무는 살짝 흔들리고 은행잎이 떨어짐 (그 전 = 쿵! + 썰매가 튕겨 빙글 떨어지는 0.9초, art/landing/LandingRide.v3.backup.txt 다음 판)
    const crash = (n: number) => {
      setLines([]); reset(); setMiss(true); setTimeout(() => setMiss(false), 1200);
      setShake((s) => s + 1); setHitTree(n);
      const tr = trs[n];
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random());
        leaves.push({ x: tr.x + tr.w * (0.5 + Math.cos(a) * 0.35 * d), y: tr.y + tr.h * (0.35 + Math.sin(a) * 0.25 * d), vx: (Math.random() - 0.5) * 40, vy: 20 + Math.random() * 40, a: Math.random() * 6, va: (Math.random() - 0.5) * 6, t: 0 });
      }
    };
    const go = () => { const r = ride.current; if (r && (r.mode === "wait")) { r.mode = "go"; r.t = 0; r.still = 0; setRiding(true); } };

    // ── 그림 ──
    // 썰매 탄 산타 = 손그림(santa.webp, 기본 = 왼쪽을 봄). 그림을 아직 못 받았으면 아래 선 그림으로
    const santa = (r: Ride, s = 1) => {
      c.save(); c.translate(r.p.x, r.p.y); c.rotate(r.ang); c.scale(r.dir * -s, s);
      const u = R / 14; c.scale(u, u);
      if (pic.complete && pic.naturalWidth) { c.drawImage(pic, SANTA_BOX.x0, SANTA_BOX.y0, SANTA_BOX.w, SANTA_BOX.h); c.restore(); if (kidRef.current) kidRef.current.style.display = "none"; return; }
      if (r.mode === "wait" && kidRef.current?.style.display !== "none") { c.restore(); return; } // 기다리는 동안엔 먼저 보이는 아이들 그림으로 충분
      if (kidRef.current) kidRef.current.style.display = "none";
      c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "#1f1b18"; c.lineWidth = 2.2;
      // 썰매 날 (앞이 말려 올라감) + 다리
      c.beginPath(); c.moveTo(16, 12); c.lineTo(-14, 12); c.quadraticCurveTo(-22, 12, -22, 5); c.quadraticCurveTo(-22, 0, -17, 1); c.stroke();
      c.beginPath(); c.moveTo(-8, 12); c.lineTo(-8, 7); c.moveTo(9, 12); c.lineTo(9, 7); c.stroke();
      // 썰매 몸통
      c.fillStyle = "#8a4a1c"; c.beginPath(); c.moveTo(-14, 7); c.lineTo(17, 7); c.lineTo(19, -4); c.lineTo(10, -2); c.lineTo(-12, -2); c.closePath(); c.fill(); c.stroke();
      // 산타 몸 (빨간 옷)
      c.fillStyle = "#c8463c"; c.beginPath(); c.ellipse(3, -9, 9, 9, 0, 0, 7); c.fill(); c.stroke();
      // 얼굴 + 수염
      c.fillStyle = "#f3d2b4"; c.beginPath(); c.arc(-3, -20, 6, 0, 7); c.fill(); c.stroke();
      c.fillStyle = "#fffaf0"; c.beginPath(); c.moveTo(-9, -19); c.quadraticCurveTo(-8, -9, -2, -9); c.quadraticCurveTo(3, -12, 2, -18); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = "#1f1b18"; c.beginPath(); c.arc(-5.5, -21.5, 0.9, 0, 7); c.fill();
      // 모자 (뒤로 넘어간 끝 + 하얀 방울)
      c.fillStyle = "#c8463c"; c.beginPath(); c.moveTo(-9, -24); c.quadraticCurveTo(-2, -36, 8, -30); c.lineTo(3, -24); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = "#fffaf0"; c.beginPath(); c.arc(9, -30, 2.6, 0, 7); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-10, -24); c.lineTo(4, -23.5); c.lineWidth = 4.5; c.strokeStyle = "#fffaf0"; c.stroke();
      // 선물 자루
      c.lineWidth = 2.2; c.strokeStyle = "#1f1b18"; c.fillStyle = "#d9b77a"; c.beginPath(); c.ellipse(14, -9, 6, 7, 0.2, 0, 7); c.fill(); c.stroke();
      c.restore();
    };
    const frame = (now: number) => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016; // 최대 0.1초 (2026-12-11, 그 전 0.033 → 느린 폰에서 장면이 1초 30장 아래로 떨어지면 썰매·문 장면이 슬로모션이 됐음)
      last = now; // 막 깨어난 첫 장면 = 60분의 1초로 침
      const r = ride.current!;
      if (r.mode === "go") {
        // 잘게 나눠 움직이며 한 걸음마다 문에 닿았는지 봄 (문이 작아서 빨리 지나가면 건너뛰지 않게, 2026-11-28)
        const dr = door(), ex1 = sh.x + (ENTER.x1 / SHOP.w) * sh.w, ex2 = sh.x + (ENTER.x2 / SHOP.w) * sh.w, ey1 = sh.y + (ENTER.y1 / SHOP.h) * sh.h;
        const atDoor = () => r.p.x > ex1 && r.p.x < ex2 && r.p.y > ey1 && r.p.y < dr.y2 + R; // 루멕 앞(ENTER)을 지나면 차원문이 빨아들임
        let hitDoor = false;
        const n = Math.max(10, Math.ceil(dt / 0.0033)); for (let i = 0; i < n && !hitDoor; i++) { step(r, dt / n); hitDoor = atDoor(); }
        r.t += dt;
        if (hitDoor) { r.mode = "in"; r.inT = 0; setPhase("in"); } // 문에 닿음
        else if (inTree(r.p) >= 0) crash(inTree(r.p));                                                                                                            // 은행나무에 박음
        else if (inNeighbor(r.p)) { r.mode = "angry"; setAngry(true); }                                                                         // 마포갈비에 박음
        else if (r.p.y > H + 80 || r.p.x < -80 || r.p.x > W + 80) fail();                                                                      // 화면 밖으로
        else { r.still = Math.hypot(r.v.x, r.v.y) < G() * 0.02 ? r.still + dt : 0; if (r.still > 0.9 || r.t > 14) fail(); }                     // 멈춤 · 너무 오래
        // 말풍선이 아이들을 따라감 — 이번 장면에 박아서 처음으로 돌아갔으면(ride 가 새것) 안 따라감 (2026-11-27 고침: 박은 자리로 말풍선이 다시 끌려가던 버그)
        if (ride.current === r && r.mode === "go") placeBubble(r.p, RIDE_GAP);
      } else if (r.mode === "in") {
        // 문 안으로 쏙: 문 가운데로 끌려가며 작아짐 → 끝나면 화면이 밝아지고 라운지로
        r.inT += dt; const dr = door(), k = Math.min(1, dt * 7);
        r.p.x += ((dr.x1 + dr.x2) / 2 - r.p.x) * k; r.p.y += ((dr.y1 + dr.y2) / 2 - r.p.y) * k;
        if (r.inT > 0.75 && r.inT - dt <= 0.75) setPhase("out");
      }
      c.clearRect(0, 0, W, H);
      c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "#1f1b18"; c.lineWidth = 3;
      c.stroke(ink);
      if (drawing && drawing.length > 1) { const live = new Path2D(); trace(live, drawing); c.stroke(live); }
      if (r.mode === "in") { c.globalAlpha = Math.max(0, 1 - r.inT / 0.7); santa(r, Math.max(0.05, 1 - r.inT / 0.7)); c.globalAlpha = 1; }
      else { c.globalAlpha = r.mode === "fail" ? (Math.floor(r.t * 10) % 2 ? 0.3 : 0.8) : 1; santa(r); c.globalAlpha = 1; if (r.mode === "fail") r.t += dt; }
      // 떨어지는 은행잎 (부채꼴, 흔들리며 내려옴)
      for (const f of leaves) {
        f.t += dt; f.x += (f.vx + Math.sin(f.t * 4 + f.a) * 30) * dt; f.y += f.vy * dt; f.a += f.va * dt;
        c.save(); c.translate(f.x, f.y); c.rotate(f.a); c.globalAlpha = Math.max(0, 1 - f.t / 1.8);
        c.fillStyle = "#f2b51c"; c.strokeStyle = "#8a5a10"; c.lineWidth = 0.8; const s = R * 0.45;
        c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, s, -2.4, -0.75); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(0, 0); c.lineTo(0, s * 0.5); c.stroke(); c.restore();
      }
      leaves = leaves.filter((f) => f.t < 1.8);
      // 타는 중 · 문에 들어가는 중 · 깜빡이는 중 · 은행잎이 떨어지는 중이면 다음 장면도, 아니면 쉼 (다음에 wake() 가 깨울 때까지)
      const m = ride.current!.mode;
      raf = m === "go" || m === "in" || m === "fail" || leaves.length ? requestAnimationFrame(frame) : 0;
    };

    // ── 선 그리기 (손가락·마우스) — 다 그리자마자 출발 ──
    const at = (e: PointerEvent): P => ({ x: e.clientX, y: e.clientY });
    const down = (e: PointerEvent) => { if (ride.current?.mode === "in" || ride.current?.mode === "angry") return; cv.setPointerCapture(e.pointerId); drawing = [at(e)]; wake(); };
    const move = (e: PointerEvent) => { if (!drawing) return; const q = at(e), l = drawing[drawing.length - 1]; if (Math.hypot(q.x - l.x, q.y - l.y) > 5) { drawing.push(q); wake(); } };
    const up = () => { if (!drawing) return; if (drawing.length > 1) { setLines([...lines.current, drawing]); go(); } drawing = null; wake(); };
    cv.addEventListener("pointerdown", down); cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    fit(); addEventListener("resize", fit); // fit → reset → wake 로 첫 장면을 그림
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", fit); cv.removeEventListener("pointerdown", down); cv.removeEventListener("pointermove", move); cv.removeEventListener("pointerup", up); cv.removeEventListener("pointercancel", up); };
  }, []);

  // 화면이 밝아지는 동안 라운지로 (뒤로가기로 이 화면에 다시 안 오게 replace)
  //   서버에서 받아 오는 데 0.4초쯤 걸려서 다 밝아지기(0.6초) 전에 미리 부름 → 다 밝아질 때쯤 라운지가 나옴 (2026-12-11, 그 전 = 다 밝아진 뒤 0.65초에 부름)
  useEffect(() => { if (phase !== "out") return; const id = setTimeout(() => router.replace("/main"), 250); return () => clearTimeout(id); }, [phase, router]);

  return (
    <main className={styles.stage}>
      {/* 마포갈비 = 손그림 (루멕 그림 x -400 ~ 4, 화면 왼쪽 밖은 잘림) */}
      <Pic name="mapo_photo" className={`${styles.shop} ${styles.mapo}`} alt="옆 건물 마포갈비" />
      <Pic name="shop_photo" className={`${styles.shop} ${styles.rumeg}`} alt="루멕 가게" />
      {TREES.map((t, i) => <Pic key={`${i} ${hitTree === i ? shake : 0}`} name={t.src} className={`${styles.tree} ${i ? styles.tree2 : styles.tree1} ${hitTree === i && shake ? styles.shake : ""}`} alt="은행나무" />)}
      {/* 먼저 보이는 아이들: 화면 코드가 다 뜨기 전(폰 0.6초쯤)에도 보이게. 그림판이 그리기 시작하면 숨김 (2026-12-11) */}
      <picture><source media="(max-width: 699.98px)" srcSet={url("kids", true)} /><img ref={kidRef} className={styles.kids} src={url("kids")} alt="" fetchPriority="high" draggable={false} /></picture>
      {/* 문 = 차원문 (2026-11-28 사장님이 보낸 게임 속 차원문처럼): 문 아래에서 하얗고 푸른 빛이 계속 솟아오름 — 바닥 빛 웅덩이 + 빛기둥 + 위로 떠오르는 빛 알갱이
          (그 전 = 문이 들썩이며 테두리가 노랗게 빛남 .doorLift → 편지 벽 수첩으로 옮김) */}
      {phase === "play" && <span className={`${styles.doorAt} ${styles.portal}`} aria-hidden="true">
        {PORTAL_DOTS.map(([l, dl, du, s], i) => <i key={i} style={{ left: `${l}%`, animationDelay: `${dl}s`, animationDuration: `${du}s`, width: s }} />)}
      </span>}
      <span className={`${styles.doorAt} ${styles.door} ${phase !== "play" ? styles.doorOn : ""}`} aria-hidden="true" />
      <canvas ref={cvRef} className={styles.canvas} aria-label="비탈길을 그려 썰매를 루멕 문으로 보내 주세요" />
      {/* 아이들 머리 위 글씨 (말풍선 없이, 2026-11-28 사장님): 기다릴 때 "draw the line to rumeg ..." 떴다 사라졌다 · 실패 "ㄱ-"
          타고 내려갈 때는 글씨 없음 (2026-12-05 사장님 "야르 대사 없애줘", 그 전 = "야르"가 아이들을 따라감) */}
      {phase === "play" && (miss || !riding) && (
        <div ref={bubRef} className={`${styles.hint} ${!miss && !riding ? styles.blink : ""}`} role="status"
          style={bubble ? (() => { const at = hintAt(bubble.w, bubble.r, bubble, 100); return { left: at.left, top: at.top }; })() : undefined}>
          {miss ? "ㄱ-" : "draw the line to rumeg ..."}
        </div>
      )}
      <button type="button" className={styles.clear} onClick={() => api.current.clear()} disabled={phase !== "play" || angry}>선 지우기</button>
      {/* 마포갈비에 박으면: 아이템 획득 창 (사장님이 보낸 "아이템 획득" 화면 모양) — 닫으면 처음으로 */}
      {angry && (
        <div className={styles.popBg} onClick={() => { setAngry(false); api.current.calm(); }}>
          {/* 2026-11-27 사장님: 제목 칸 = "마포갈비 아주머니의 분노", 가운데 = "왔니?" 만, 사진은 테두리 없이 (그 전 = 아이템 획득 · 점선 사진 · rare item · 누구야!!!) */}
          <div className={styles.pop} role="dialog" aria-label="마포갈비 아주머니의 분노" onClick={(e) => e.stopPropagation()}>
            <div className={`${styles.popHead} ${popFont.className}`}>마포갈비 아주머니의 분노</div>
            <div className={styles.popBody}>
              <img className={styles.popPic} src="/images/landing/grandma.webp?v=2" alt="마포갈비 아주머니" draggable={false} />
              <b className={`${styles.popSay} ${hintFont.className}`}>왔니?</b>
            </div>
            <button type="button" className={styles.popOk} onClick={() => { setAngry(false); api.current.calm(); }}>확인</button>
          </div>
        </div>
      )}
      <div className={`${styles.fade} ${phase === "out" ? styles.fadeOn : ""}`} aria-hidden="true" />
    </main>
  );
}
