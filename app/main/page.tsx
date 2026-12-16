"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { keep, kept } from "@/lib/keep";
import { travel, depth } from "@/lib/nav";
import { screen } from "@/lib/screen";
import Overlay from "@/components/Overlay";
import { preloadLps } from "@/lib/lps";
import { listFont, titleFont } from "@/components/titleFont";
import { XMAS_ON } from "@/components/xmasOn";
import { ITEMS, PAGE1, PAGE2, type Obj } from "./objs";
import styles from "./main.module.css";

// ── 전체 화면들은 "누를 때만" 코드를 받아옴 (2026-11-20 속도 개선) ──
// 예전엔 라운지를 열 때 신문·LP장·카메라·옷 가게·술 메뉴 코드까지 한꺼번에 받아서 첫 화면이 무거웠음
// screen = 그 화면이 처음 열릴 때 받아옴, 미리 받아 뒀으면 바로 뜸 (lib/screen.tsx, 받는 동안은 globals.css 의 data-screen 바탕색이 라운지를 가려 줌)
// 서버에서는 미리 그리지 않음 (어차피 처음엔 안 보이는 화면들)
const PhotoBooth = screen(() => import("@/components/PhotoBooth"));
const LoungeRadio = screen(() => import("@/components/LoungeRadio"));
const Snow = screen(() => import("@/components/Snow"));
const Xmas = screen(() => import("@/components/Xmas"));
const Letters = screen(() => import("@/components/Letters"));
const PhotoFolders = screen(() => import("@/components/PhotoFolders"));
const LpShelf = screen(() => import("@/components/LpShelf"));
const RumegShop = screen(() => import("@/components/RumegShop"));
const StaffIntro = screen(() => import("@/components/StaffIntro"));
const SantaGame = screen(() => import("@/components/SantaGame"));
const Drinks = screen(() => import("@/components/barMenus"));
const Cafe = screen(() => import("@/components/cafeMenus"));

// ── 화면을 누르기 전에 미리 받기 (2026-12-17 최적화) ──
// 우리 서버까지 한 번 갔다 오는 데 0.2초쯤 걸리는데, 그 전엔 누른 다음에야 "화면 코드 → 그 안의 사진"을 차례로 받아서 두 번 기다렸음
//   → 라운지가 한가할 때 하나씩(아래 WARM_ORDER 순서), 그 전에 커서·손가락이 닿으면 그 화면부터. 한 번 받은 건 다시 안 받음
// WARM = 그 화면이 처음 보여 주는 큰 사진 주소 (화면 파일마다 적혀 있음)
const WARM_SCREENS: Record<string, () => Promise<{ WARM?: string[] }>> = {
  drinks: () => Drinks.load().then(async (m) => { (await import("@/components/barMenus")).warmFonts(); return m; }), // 메뉴 글꼴까지
  letters: Letters.load,
  lpshelf: LpShelf.load, // LP 목록·표지 = lib/lps.ts preloadLps
  shirt: RumegShop.load,
  guest: PhotoFolders.load,
  staff: StaffIntro.load,
};
const WARM_ORDER = Object.keys(WARM_SCREENS);
const warmed = new Set<string>();
async function warmScreen(id: string) {
  const key = id.startsWith("shelf_") || id === "cup" || id === "cake" ? "drinks" : id; // 선반·컵·케이크 = 같은 술·음식 메뉴 창
  if (!WARM_SCREENS[key] || warmed.has(key)) return;
  warmed.add(key);
  try {
    const { WARM = [] } = await WARM_SCREENS[key]();
    await Promise.all(WARM.filter(Boolean).map((src) => new Promise<unknown>((ok) => { const im = new Image(); im.onload = im.onerror = ok; im.fetchPriority = "low"; im.src = src; })));
  } catch { warmed.delete(key); } // 못 받았으면 누를 때 다시
}

const SCENES = [
  { key: "page1", name: "Lounge", objs: PAGE1, items: ITEMS.page1 },
  { key: "page2", name: "Bar",    objs: PAGE2, items: ITEMS.page2.filter((it) => it.id !== "gift" || XMAS_ON) }, // 선물 상자는 크리스마스 동안만
];
const ALL = [...PAGE1, ...PAGE2];

// 작은 안내창 대신 전체 화면으로 열리는 그림들 + 열려 있을 때 주소 끝 표시
// (주소에 표시가 남아 있어서 새로고침해도 그 화면이 다시 열림. 예: /main#wall)
const SCREEN_HASH: Record<string, string> = {
  sofa: "#wall",       // 루멕 도감·촬영 — 2026-11-28 ~ 소파는 장식이고 도감은 편지 벽 위에 덮어 열림(Letters.tsx). 예전 주소 #wall 로 들어오면 여기로
  letters: "#letters", // 편지 그림 → 편지 모음 (2026-11-25, 2026-12-02~ 라운지 위에 뜨는 창. 그 전엔 루멕 신문 #news — 손님 기사는 나중에 다시 생각해 보기로 해서 뺌, 코드는 RumegNews.tsx 에 남김)
  guest: "#photos", // 루멕 사진첩 "작업대" (컴퓨터 바탕화면 + 폴더, 2026-11-10) = 테이블 손님 그림 (2026-12-04 사장님 "액자 기능을 사람 그림으로". 그 전 = 아래 작은 액자 frame_sub(2026-12-01 ~) → 위 큰 액자 frame_main. guest 는 2026-11-25 ~ 기능 없음, 그 전엔 편지 모음)
  // frame_main · frame_sub(액자 둘) = 기능 없음 (2026-12-04 ~. 큰 액자 그 전엔 해님 → 액자 벽 → 사진 콜라주, 작은 액자 그 전엔 인스타 링크)
  lpshelf: "#lp",      // LP장 → 이번 달 추천 + 분류별 LP 목록 (2026-11-10)
  shirt: "#shop",      // 옷 그림 → 루멕 옷 가게 (2026-11-18, 2026-12-02~ 라운지 위에 뜨는 창 → 카드 누르면 전체 화면 상세)
  // coffee(바 커피 그라인더) = 기능 없음 (2026-11-25. 그 전엔 루멕 원두 #beans — 코드는 Beans.tsx 에 남김)
  staff: "#staff",     // 바 직원 → 1~4호기 소개 (사진 + 능력치 그래프, 2026-11-20)
  gift: "#santa",      // 바 선물 상자 → 산타 게임(코인 미로) (2026-11-25, 크리스마스 동안만. 바 위에 작은 창)
  // 바 선반 4개 → 모두 같은 술 메뉴 창 (검색 첫 화면 → 위스키·칵테일·하이볼·맥주·와인, 2026-11-23 하나로 묶음)
  shelf_1: "#drinks",
  shelf_2: "#drinks",
  shelf_3: "#drinks",
  shelf_4: "#drinks",
  // 바 컵·케이크 → 카페 메뉴 창 (커피 · 음료·티 · 디저트, 술 메뉴와 같은 모양, 2026-12-01 사장님. 그 전 = "메뉴 (준비 중)" 작은 안내창)
  cup: "#cafe",
  cake: "#cafe",
};
const FULL_SCREEN = Object.keys(SCREEN_HASH).filter((k) => k !== "gift" || XMAS_ON);
// 주소 끝 h가 그 화면 표시인지: "#news" 그대로거나 "#news-3"처럼 뒤에 세부 번호가 붙은 것 (신문 몇 호)
const isScreenHash = (h: string, base: string) => h === base || h.startsWith(base + "-");

// 그림마다 따로 주는 모양 (main.module.css): 선반 4개·케이크+컵은 한 덩어리로 같이 커짐, LP장·소파는 커질 때 기준점이 다름, 소파는 그림 모양대로 눌림
function objClass(id: string) {
  if (id.startsWith("shelf_")) return styles.shelf;
  if (id === "cake" || id === "cup") return styles.menu;
  if (id === "lpshelf") return styles.lpshelf;
  if (id === "sofa") return styles.sofa;
  if (id === "lantern") return styles.lantern;
}

// 한 덩어리로 같이 움직이는 그림인지 (선반 4개 / 케이크 + 컵)
const together = (a: string, b: string) => a === b || (a.startsWith("shelf_") && b.startsWith("shelf_")) || (a === "cake" && b === "cup");
// 폰 세로 = 위아래로 넘김 (컴퓨터·눕힌 폰은 옆으로)
const downward = () => matchMedia("(orientation: portrait)").matches;

// 목록 앞 손그림 LP판 (2026-11-26 사장님, 그 전 = 단추): 삐뚤한 판 세 가지를 번갈아, 하나씩 다르게 돌려서. LABEL = 가운데 뚫린 라벨 자리, 그 안 점 = 축 구멍
const RINGS = ["M12.4 2.3C17.8 2 21.9 6.2 21.8 11.7 21.7 17.6 17.3 21.9 11.6 21.7 5.9 21.5 2 17.2 2.2 11.8 2.4 6.3 6.6 2.4 12.9 2.4", "M11.3 2.4C17 1.9 21.5 5.8 21.7 11.3 22 17.2 17.9 21.6 12.3 21.8 6.4 22 2.3 17.7 2.1 12.3 1.9 6.7 5.6 2.9 11.9 2.3", "M12 2.1C17.4 2.3 21.6 6.6 21.6 12.1 21.6 17.9 17 21.8 11.5 21.6 5.7 21.4 2.3 16.8 2.4 11.4 2.5 5.9 6.9 2.2 12.6 2.5"];
const LABEL = "ZM12 8.2C9.8 8.2 8.2 9.9 8.2 12S9.9 15.8 12 15.8 15.8 14.1 15.8 12 14.2 8.2 12 8.2Z";
const TURNS = [0, 40, 80, 120, 200, 260];
const Dot = ({ i }: { i: number }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" style={{ rotate: `${TURNS[i % TURNS.length]}deg` }}>
    <path fillRule="evenodd" d={RINGS[i % RINGS.length] + LABEL} /><circle cx="12" cy="12" r="1.5" />
  </svg>
);

// ── 가게 내부: 라운지 → 바 (컴퓨터 = 옆으로, 폰 세로 = 아래로) ──
export default function Main() {
  const [active, setActive] = useState<string | null>(null); // 지금 열린 오버레이 id
  const [lightOn, setLightOn] = useState(true);              // 랜턴 상태 (기본: 켜짐)
  const sceneRefs = useRef<(HTMLDivElement | null)[]>([]);   // 장면으로 스크롤 이동할 때 사용
  const current = ALL.find((o) => o.id === active);
  const panoRef = useRef<HTMLDivElement>(null);

  // 새로고침이면 랜턴 상태 그대로
  // + 주소 끝 표시(#wall 등)가 있으면 그 화면 열기 (새로고침해도 그 화면 그대로)
  // useLayoutEffect = 화면에 그리기 직전에 실행 → 라운지가 한 번 그려졌다가 바뀌는 깜빡임 없음
  useLayoutEffect(() => {
    if (kept("dark")) setLightOn(false); // 새로고침이면 불 끈 채로, 새로 들어오면 항상 켜진 채로 시작 (2026-11-25)
    const id = FULL_SCREEN.find((k) => isScreenHash(location.hash, SCREEN_HASH[k]));
    if (id) {
      // 링크로 화면이 바로 열렸을 때도 뒤로가기 = 라운지가 되게: 기록을 [라운지, 그 화면] 두 칸으로 만듦
      // 새로고침이면 이미 두 칸이 있으니(rumegScreen) 건드리지 않음 — 지우면 화면 안에서 들어간 곳(지구본 등)을 잊어버림 (2026-11-24 버그)
      if (!history.state?.rumegScreen) {
        const hash = location.hash;
        history.replaceState(null, "", location.pathname + location.search);
        history.pushState({ rumegScreen: true }, "", location.pathname + location.search + hash);
      }
      setActive(id);
    }
    // 새로고침 전에 보던 자리(라운지·바)로 바로 옮김
    const pano = panoRef.current, at = kept<number>("pano"), atY = kept<number>("panoY");
    if (pano && (at || atY)) pano.scrollTo({ left: (at ?? 0) * pano.scrollWidth, top: (atY ?? 0) * pano.scrollHeight, behavior: "instant" });
  }, []);

  // 휴대폰·브라우저 뒤로가기 → 주소 끝 표시가 빠짐 → 화면 닫고 라운지로 (2026-11-09 사장님 "뒤로가기 누르면 라운지로")
  useEffect(() => {
    const onPop = () => { setActive(FULL_SCREEN.find((k) => isScreenHash(location.hash, SCREEN_HASH[k])) ?? null); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // 라운지가 다 뜨고(load) 브라우저가 한가할 때 미리 받아 두는 것 (2026-11-25). 데이터 절약 모드면 안 받음
  //   2.5초 뒤 = 밤(불 끈) 그림·라디오·눈 → 랜턴을 눌렀을 때 바로 바뀜
  //   1초 뒤   = 누르면 열리는 화면들의 코드 + 큰 사진, 하나씩 차례로 (warmScreen)
  //   6초 뒤   = LP장 목록·추천 표지 → LP장을 눌렀을 때 바로 뜸 (2026-11-14 "LP 페이지 너무 느려")
  useEffect(() => {
    const net = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (net?.saveData) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (ms: number, job: () => void) => timers.push(setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(job, { timeout: 3000 }); // 사파리엔 없음
      else job();
    }, ms));
    const start = () => { later(2500, () => setNight(true)); later(1000, async () => { for (const id of WARM_ORDER) await warmScreen(id); }); later(6000, preloadLps); };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => { window.removeEventListener("load", start); timers.forEach(clearTimeout); };
  }, []);

  // 바 그림·장식은 라운지 그림이 다 뜬 다음에 받음 — 장식 먼저, 바 그림은 뒤에(fetchPriority low) (2026-12-10 최적화: loading="lazy" 만으론 바로 옆 장면이라 처음부터 같이 받아서 라운지 장식이 늦게 떴음)
  // 그 전에 바로 넘어가거나(밀기·화살표) 바에서 새로고침하면 바로 받음
  const [loungeDone, setLoungeDone] = useState(false);
  useEffect(() => {
    const pano = panoRef.current, show = () => setLoungeDone(true);
    if (!pano || kept<number>("pano") || kept<number>("panoY")) { show(); return; }
    const lounge = [...pano.querySelectorAll<HTMLImageElement>('img[src*="/page1/"]')].filter((im) => !im.complete); // 아직 덜 뜬 라운지 그림
    Promise.all(lounge.map((im) => new Promise((ok) => { im.addEventListener("load", ok, { once: true }); im.addEventListener("error", ok, { once: true }); }))).then(show);
    pano.addEventListener("scroll", show, { once: true, passive: true });
    return () => pano.removeEventListener("scroll", show);
  }, []);

  // 화면에 안 보이는 장면의 장식 움직임은 쉼 (main.module.css .rest, 2026-12-10 최적화)
  useEffect(() => {
    const io = new IntersectionObserver((list) => { for (const e of list) e.target.classList.toggle(styles.rest, !e.isIntersecting); });
    for (const el of sceneRefs.current) if (el) io.observe(el);
    return () => io.disconnect();
  }, []);

  // 전체 화면이 열려 있는 동안만 주소 끝에 표시 붙이기
  // + <html data-screen> 도 맞춰줌 (닫으면 지워서 라운지 가림막이 사라지게. layout.tsx·globals.css 참고)
  useEffect(() => {
    const hash = (active && SCREEN_HASH[active]) || "";
    // 이미 그 화면의 세부 표시(예: 신문 "#news-3")가 붙어 있으면 그대로 둠 (화면이 직접 붙인 거라서)
    // history.state 는 그대로 넘김 (뒤로가기 기록 표시가 지워지지 않게)
    if (!(hash && isScreenHash(location.hash, hash))) history.replaceState(history.state, "", location.pathname + location.search + hash);
    // 검색 반쪽 창(Search)이면 라운지 가림막을 안 씀 — 왼쪽 반에 라운지·바가 그대로 보여야 해서 (2026-12-01)
    if (hash && !kept("drinkSearch")) document.documentElement.setAttribute("data-screen", hash.slice(1));
    else document.documentElement.removeAttribute("data-screen");
  }, [active]);

  // 불을 꺼도 모든 그림·목록을 누를 수 있음 (2026-11-27 사장님 "라디오만 되게 하지 말고 다른 메뉴도 다") — 그 전엔 라디오·랜턴만 (asleep)

  // 목록에서 고른 그림 (빛나는 중): over = 커서가 올라간 것, open = 눌러서 설명이 나온 것
  // open 은 다시 누르거나, 다른 곳을 누르거나, 장면을 넘기면 꺼짐 (2026-11-26 사장님)
  const [over, setOver] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const lit = over ?? open;
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!listRef.current?.contains(e.target as Node)) setOpen(null); };
    window.addEventListener("pointerdown", away);
    return () => window.removeEventListener("pointerdown", away);
  }, [open]);
  // 폰 세로(목록이 가로 한 줄): 설명 왼쪽 끝 = 누른 이름의 LP판 왼쪽 끝 (2026-12-01 사장님 "LP 이모지 아래 기준 왼쪽 정렬", 잠깐 = 이름 아래 가운데)
  //   오른쪽 끝 이름(조명 등)은 설명이 화면 밖으로 안 나가게 오른쪽 24px 안으로 밀어 넣음. 컴퓨터(세로 목록)는 CSS 그대로
  const noteRef = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const n = noteRef.current, list = listRef.current;
    if (!n || !list) return;
    if (!matchMedia("(orientation: portrait)").matches) { n.style.left = ""; return; }
    const b = (n.previousElementSibling as HTMLElement).getBoundingClientRect(); // 누른 이름
    const w = n.offsetWidth, pad = 24;
    const x = Math.max(Math.min(b.left, window.innerWidth - pad - w), pad); // 버튼 왼쪽 = LP판 왼쪽
    n.style.left = `${x - list.getBoundingClientRect().left}px`; // 목록 기준 자리
  }, [open]); // 장면이 바뀌면 설명은 꺼지니까 open 만 봄

  // 밤 그림(장식 조명·라디오·랜턴 불꽃·눈)을 받기 시작했는지: 한가할 때 미리 / 소파 옆 조명에 커서·손가락이 닿으면 / 불을 끄면
  const [night, setNight] = useState(false);
  useEffect(() => { if (!lightOn) setNight(true); }, [lightOn]);

  function toggleLight() {
    const next = !lightOn;
    setLightOn(next);
    keep({ dark: !next }); // 새로고침해도 그대로
  }

  function onClick(id: string) {
    if (id === "lamp") return toggleLight();                                      // 소파 옆 조명: 창 없이 밝기만 바꿈 (2026-11-28, 그 전 = 랜턴)
    // 술 선반·컵·케이크 = 오른쪽 "Search" 반쪽 창을 열면서 그 안의 메뉴로 바로 (2026-12-02 사장님 "창이 열리는 게 아니라 search 창 안의 술·음식 메뉴로")
    //   선반 = 칵테일, 컵 = 커피, 케이크 = 디저트. 그 전 = 선반 → 전체 화면 술 메뉴(#drinks) · 컵·케이크 → 전체 화면 카페 메뉴(#cafe)
    if (id.startsWith("shelf_")) return openSearch("cocktail");
    if (id === "cup") return openSearch("coffee");
    if (id === "cake") return openSearch("dessert");
    // 전체 화면은 뒤로가기 기록을 한 칸 쌓으며 열기 → 뒤로가기 누르면 이 칸이 빠지면서 라운지로
    if (SCREEN_HASH[id]) {
      savePano(); // 지금 보던 자리도 같이 기억
      history.pushState({ rumegScreen: true, pano: kept("pano"), panoY: kept("panoY") }, "", location.pathname + location.search + SCREEN_HASH[id]);
    }
    setActive(id);
  }
  // 오른쪽 위 "Search" = 술 메뉴 검색 첫 화면을 오른쪽 반쪽 창으로 (2026-12-01 사장님 — 라운지든 바든 지금 화면 오른쪽에서 미끄러져 들어옴)
  //   기록 칸에 drinkSearch: true → BarMenu 가 반쪽 창 모양, 왼쪽 반 = 라운지·바가 흐리게 보이고 누르면 닫힘. 창 안에서 술 종류·검색 등은 그 반쪽 안에서
  //   (같은 날 잠깐 = 왼쪽 위 탭 "Page" 로 바 다음 세 번째 장면처럼 → 사장님 "Search 로, 제일 오른쪽에, 반쪽 창으로")
  const [searchSlide, setSearchSlide] = useState(false); // 방금 미끄러져 들어오는 중 (새로고침으로 바로 뜬 건 안 미끄러짐)
  const [searchLeaving, setSearchLeaving] = useState(false); // 미끄러져 나가는 중
  useEffect(() => { if (!active) { setSearchSlide(false); setSearchLeaving(false); } }, [active]);
  // menu = 창 안에서 바로 열 메뉴 (술 선반 = cocktail · 컵 = coffee · 케이크 = dessert, 없으면 검색 첫 화면). 그때 ← = 창 닫기
  function openSearch(menu?: string) {
    savePano();
    const start = menu ? { drinkMenu: menu, drinkCat: null } : {};
    history.pushState({ rumegScreen: true, pano: kept("pano"), panoY: kept("panoY"), drinkSearch: true, ...start }, "", location.pathname + location.search + SCREEN_HASH.shelf_1);
    setSearchSlide(true);
    setActive("shelf_1");
  }
  function closeSearch() {
    if (searchLeaving) return;
    setSearchLeaving(true);
    setTimeout(() => { travel(-(depth() + 1)); }, 380); // 창 안에서 몇 칸 들어갔어도 한 번에 라운지·바로
  }
  const searchOpen = !!active?.startsWith("shelf_") && !!kept("drinkSearch");

  // 전체 화면 닫기 (← 버튼): 열 때 쌓은 칸이 있으면 뒤로가기로 빼서 닫음 (기록에 빈 칸이 남지 않게), 없으면 그냥 닫기
  function closeScreen() {
    if (history.state?.rumegScreen) travel(-1); // → popstate 가 화면을 닫음 (두 번 눌러도 한 번만 — lib/nav.ts)
    else setActive(null);
  }

  function goTo(i: number) {
    // 화살표 누르면 이름표·화살표를 바로 바꾸고, 미끄러지는 동안(약 0.9초)은 스크롤로 다시 바뀌지 않게
    goingRef.current = true;
    clearTimeout(goingTimer.current);
    goingTimer.current = setTimeout(() => { goingRef.current = false; }, 900);
    setSceneIdx(i);
    const down = downward();
    sceneRefs.current[i]?.scrollIntoView({ behavior: "smooth", inline: down ? "nearest" : "start", block: down ? "start" : "nearest" });
  }

  // 지금 보고 있는 장면 (0 = 라운지, 1 = 바): 화면 가운데가 바 장면 시작을 넘었으면 바
  // → 왼쪽 위 이름표·넘기기 화살표를 장면에 맞게 바꿈 (2026-11-23)
  const [sceneIdx, setSceneIdx] = useState(0);
  useEffect(() => { setOpen(null); setOver(null); }, [sceneIdx]); // 장면이 바뀌면 빛·설명 끔
  const goingRef = useRef(false); // 화살표로 넘어가는 중
  const panoTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // 라운지·바를 어디까지 밀었는지 기억 (전체에서 몇 % 자리인지, pano = 옆으로 · panoY = 아래로)
  function savePano() {
    clearTimeout(panoTimer.current);
    const pano = panoRef.current;
    if (pano) keep({ pano: pano.scrollLeft / pano.scrollWidth, panoY: pano.scrollTop / pano.scrollHeight });
  }
  const goingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    const pano = panoRef.current;
    if (!pano) return;
    const onScroll = () => {
      clearTimeout(panoTimer.current);
      panoTimer.current = setTimeout(savePano, 250); // 멈추면 자리 기억 (새로고침용)
      if (goingRef.current) return;
      const bar = sceneRefs.current[1];
      if (!bar) return;
      const center = pano.scrollLeft + pano.clientWidth / 2;
      setSceneIdx(downward() ? (pano.scrollTop > pano.clientHeight / 2 ? 1 : 0) : center >= bar.offsetLeft - pano.offsetLeft ? 1 : 0);
    };
    onScroll();
    // 폰 세로: 짧게 밀어도 확실히 다음 장면으로 (브라우저가 덜 밀었다고 되돌리는 일이 있어서)
    let from: Touch | null = null;
    const touchStart = (e: TouchEvent) => { from = e.touches.length === 1 ? e.touches[0] : null; };
    const touchEnd = (e: TouchEvent) => {
      const to = e.changedTouches[0], dy = from ? to.clientY - from.clientY : 0, dx = from ? to.clientX - from.clientX : 0;
      from = null;
      if (downward() && Math.abs(dy) > 45 && Math.abs(dy) > Math.abs(dx)) requestAnimationFrame(() => goTo(dy < 0 ? 1 : 0));
    };
    pano.addEventListener("touchstart", touchStart, { passive: true });
    pano.addEventListener("touchend", touchEnd, { passive: true });
    pano.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { clearTimeout(panoTimer.current); pano.removeEventListener("touchstart", touchStart); pano.removeEventListener("touchend", touchEnd); pano.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, []);

  // 그림 하나 그리기
  function renderObj(scene: string, o: Obj) {
    const src = scene === "page1" || loungeDone ? `/images/${scene}/${o.img}` : undefined, pos = { left: `${o.pos[0]}%`, top: `${o.pos[1]}%`, width: `${o.pos[2]}%`, height: `${o.pos[3]}%` };
    // 라운지 그림 = 먼저 받기, 바 그림 = 라운지가 다 뜬 다음 (위 loungeDone)
    const load = scene === "page1" ? { fetchPriority: "high" as const } : { fetchPriority: "low" as const };
    if (o.deco) return <img key={o.id} className={styles.deco} src={src} alt="" {...load} style={pos} />;
    if (o.id === "radio") return night && <LoungeRadio key={o.id} on={!lightOn} pos={pos} body={src!} />;
    if (o.id === "gift" && !XMAS_ON) return null;
    // LP장 위 랜턴 = 장식 (2026-11-28): 누를 수 없고, 불 끄면 불꽃이 켜지고 빛이 번짐 (먹선 그림 뒤에)
    if (o.id === "lantern") return (
      <span key={o.id} data-id={o.id} style={pos} aria-hidden="true" className={[styles.deco, styles.lantern, !lightOn && styles.lanternOn].filter(Boolean).join(" ")}>
        {night && <><span className={styles.lanternGlow} /><img className={styles.lanternLit} src="/images/page1/lantern_lit.webp" alt="" /></>}
        <img src={src} alt="" {...load} />
      </span>
    );
    const lamp = o.id === "lamp", label = lamp ? (lightOn ? "조명 끄기" : "조명 켜기") : o.title;
    const glow = !!lit && together(lit, o.id); // 목록에서 고른 그림 = 빛남
    const egg = lamp || o.id === "guest"; // 이스터에그(조명·작업대) = 마우스 올려도 이름 말풍선 안 뜸 (2026-12-04)
    return (
      <button key={o.id} type="button" data-id={o.id} style={pos} onClick={() => onClick(o.id)} onPointerEnter={() => { if (lamp) setNight(true); else warmScreen(o.id); }} title={egg ? undefined : label} aria-label={label}
        className={["obj", styles.hot, objClass(o.id), glow && styles.lit].filter(Boolean).join(" ")}>
        {o.img && glow && <img className={styles.glow} src={src} alt="" />}
        {o.img && <img src={src} alt="" {...load} />}
      </button>
    );
  }

  // behind = 전체 화면(LP장·술 메뉴 등)이 라운지를 덮고 있는 동안 뒤 장식 움직임 멈춤 (안 보이는데 계속 그리면 폰이 버벅임, 2026-11-30 최적화). 선물 상자·옷 가게·편지·직원(2026-12-02~)·사진첩(2026-12-04~) 작은 창은 뒤가 보여서 제외
  return (
    <div className={`${styles.body} ${lightOn ? "" : styles.bodyDim} ${active && active !== "gift" && active !== "shirt" && active !== "letters" && active !== "staff" && active !== "guest" && !searchOpen && FULL_SCREEN.includes(active) ? styles.behind : ""}`}>
      {/* 스크롤 상자: 컴퓨터는 옆으로, 폰 세로는 아래로 한 장면씩 넘김 */}
      <div ref={panoRef} className={styles.pano}>
        {SCENES.map((sc, i) => (
          <div key={sc.key} ref={(el) => { sceneRefs.current[i] = el; }} className={styles.scene} aria-label={sc.name}>
            {sc.key === "page1" && <Xmas dark={!lightOn} go={loungeDone} night={night} scene={1} back />} {/* 소파·스탠드 뒤 크리스마스 트리 */}
            {sc.objs.map((o) => renderObj(sc.key, o))}
            {sc.key === "page2" && night && <Snow on={!lightOn} paused={!!active && active !== "gift"} />}          {/* 불 끄면 바 창밖에 눈 */}
            <Xmas dark={!lightOn} go={loungeDone} night={night} scene={sc.key === "page1" ? 1 : 2} /> {/* 크리스마스 장식 (불 끄면 조명이 켜짐) */}
          </div>
        ))}
      </div>

      {/* 장면 이름표 + 넘기기 화살표 (2026-11-23 사장님: 예전 오른쪽 아래 "Lounge / Bar" 대신)
          왼쪽 위 = 지금 장면 이름 / 라운지 = 오른쪽 화살표 → 바, 바 = 왼쪽 화살표 → 라운지 (폰 세로는 아래 ↓ · 위 ↑) */}
      {/* 2026-12-01 사장님: 이름표 = 글씨 탭 "Lounge · Bar" — 지금 장면은 크게, 나머지는 작고 흐리게, 누르면 그 장면으로 */}
      <nav className={`${styles.sceneName} ${titleFont.className}`} aria-label="장면">
        {SCENES.map((sc, i) => (
          <button key={sc.key} type="button" className={i === sceneIdx ? styles.sceneOn : undefined} aria-current={i === sceneIdx ? "true" : undefined} onClick={() => goTo(i)}>{sc.name}</button>
        ))}
      </nav>
      {/* 오른쪽 위 = Search (누르면 술 메뉴 검색 창이 오른쪽에서 반쪽으로, 2026-12-01) */}
      <button type="button" className={`${styles.searchBtn} ${titleFont.className}`} onClick={() => openSearch()} onPointerEnter={() => warmScreen("drinks")}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 L21 21" /></svg>Search
      </button>
      {/* 그림 목록 (objs.ts ITEMS): 장면 이름 바로 밑에 컴퓨터 = 세로, 폰 세로 = 가로 한 줄
          커서를 올리면 그 그림이 빛남, 누르면 빛나면서 설명이 나옴. 화면은 그림을 눌러야 열림 (2026-11-26 사장님) */}
      <ul ref={listRef} className={`${styles.list} ${listFont.variable}`}>
        {SCENES[sceneIdx].items.map((it, i) => (
          <li key={it.id}>
            <button type="button" className={lit === it.id ? styles.on : undefined} onClick={() => setOpen(open === it.id ? null : it.id)} aria-expanded={it.note ? open === it.id : undefined}
              onPointerEnter={(e) => { if (e.pointerType === "mouse") setOver(it.id); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") setOver(null); }}
              onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setOver(it.id); }} onBlur={() => setOver(null)}>
              <Dot i={i} />{it.name}
            </button>
            {open === it.id && it.note && <p ref={noteRef} className={styles.note}>{it.note}</p>}
          </li>
        ))}
      </ul>
      {sceneIdx === 0 ? (
        <button type="button" className={`${styles.arrow} ${styles.arrowRight}`} onClick={() => goTo(1)} aria-label="바로 넘어가기">
          <svg viewBox="0 0 48 24" aria-hidden="true"><path d="M2 12 H44 M34 3 L45 12 L34 21" /></svg>
        </button>
      ) : (
        <button type="button" className={`${styles.arrow} ${styles.arrowLeft}`} onClick={() => goTo(0)} aria-label="라운지로 넘어가기">
          <svg viewBox="0 0 48 24" aria-hidden="true"><path d="M46 12 H4 M14 3 L3 12 L14 21" /></svg>
        </button>
      )}

      {/* 소파 = 루멕 필터 사진 (흰 화면 전체) */}
      {active === "sofa" && <PhotoBooth onClose={closeScreen} />}

      {/* 편지 그림 = 편지 모음 (흑백 꽃 사진 바탕 전체 화면) */}
      {active === "letters" && <Letters onClose={closeScreen} />}

      {/* 큰 액자 = 루멕 사진첩 (바탕화면처럼 노란 폴더들 → 누르면 탐색기 창) */}
      {active === "guest" && <PhotoFolders onClose={closeScreen} />}

      {/* LP장 = 이번 달 추천 LP + 분류별 목록 (회색 웹진 스타일) */}
      {active === "lpshelf" && <LpShelf onClose={closeScreen} />}

      {/* 옷 그림 = 루멕 옷 가게 (점선 휴대폰 틀 + 빙글빙글 도는 반팔, ‹ › 로 넘기기) */}
      {active === "shirt" && <RumegShop onClose={closeScreen} />}

      {/* 바 선반 4개 = 술 메뉴 한 창 (검색 첫 화면 → 술 페이지(탭 + 포스터) → 정보 창) */}
      {/* 검색 반쪽 창일 때 왼쪽 반 = 라운지·바가 살짝 어둡게 보이고, 누르면 창이 미끄러져 나가며 닫힘 */}
      {searchOpen && <div className={`${styles.searchDim} ${searchLeaving ? styles.searchDimOut : ""}`} onClick={closeSearch} aria-hidden="true" />}
      {active?.startsWith("shelf_") && <Drinks onClose={closeScreen} panel={searchOpen} slideIn={searchSlide} leaving={searchLeaving} onPanelClose={closeSearch} />}

      {/* 바 컵·케이크 = 카페 메뉴 창 (커피 · 음료·티 · 디저트, 술 메뉴와 같은 화면) */}
      {(active === "cup" || active === "cake") && <Cafe onClose={closeScreen} />}

      {/* 바 선물 상자 = 산타 게임 (셀카 졸라맨 → 미로에서 코인 25개 → 산타가 선물 → 이달의 바이츠 쿠폰) */}
      {active === "gift" && <SantaGame onClose={closeScreen} />}

      {/* 바 직원 = 1~4호기 소개 (사진 · 이름/나이/설명 · 육각형 능력치) */}
      {active === "staff" && <StaffIntro onClose={closeScreen} />}

      {/* 작은 안내창: 장식(deco)·제목 없는 그림이면 안 띄움 — 2026-12-04 사진첩을 액자 → 사람 그림으로 옮길 때 열려 있던 액자 상태가 남아 빈 흰 창이 뜬 일이 있어서 */}
      <Overlay open={!!current && !current.deco && !!current.title && !FULL_SCREEN.includes(active!)} onClose={() => setActive(null)}>
        <div className="overlay-text"><strong>{current?.title}</strong>{current?.body}</div>
      </Overlay>
    </div>
  );
}
