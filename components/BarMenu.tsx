"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { keep, kept } from "@/lib/keep";
import { depth, goBack, goHome, push, restoreScroll, swap, travel, usePop } from "@/lib/nav";
import { MONTHS } from "./monthData";
import NavButtons from "./NavButtons";
import navStyles from "./NavButtons.module.css";
import { titleFont, editKo, editLatin } from "./fonts";
import type { Category, Menu, Whisky } from "./whiskyData";
import { POSTER_SIZE } from "./posterSizes";
import { screen } from "@/lib/screen";
import WhiskyQuiz from "./WhiskyQuiz";
import { loadGlobe } from "./globeData";
import { MENU_TAGS, rank, scoreOf, squash, topicMenus } from "./menuSearch";
import styles from "./BarMenu.module.css";

// ── 루멕 바 메뉴 화면 (위스키·칵테일·와인·맥주 공용, 2026-11-20) ──
// 바 선반 4개를 누르면 열림: 위스키 #whisky (whiskyData.ts) / 칵테일·하이볼 #cocktail · 와인 #wine · 맥주 #beer (barMenusData.ts)
// (처음엔 위스키 전용 WhiskyShelf 였다가 칵테일·와인·맥주도 같은 화면으로 쓰려고 이름 바꿈)
// 2026-11-20 둘째 판: 사장님이 준 "브라우저 창" 그림처럼 — 위에 탭 5개(카테고리) + 주소 줄, 창 안에 그 카테고리 술 포스터들
//   (첫 판 = 카드 서랍 인덱스 탭 그림. 사장님 "탭으로 나눠줘"로 바꿈. 탭 그림은 나중에 사장님이 직접 그려서 줄 예정)
// 포스터는 전부 같은 높이로 나란히, 폭은 포스터 비율 그대로 (그림 포스터는 그림 비율, 그린 포스터는 3:4) — 자르거나 찌그러뜨리지 않음
// 설명은 포스터를 눌러야만 정보 창(같은 화면 위에 뜨는 창)으로 나옴. 창 열 때 뒤로가기 기록 한 칸 → 폰 뒤로가기 = 창만 닫힘
// 데이터 = 위 파일들의 Menu (탭 = categories, 탭 하나뿐이어도 됨)

const pad = (n: number) => String(n).padStart(2, "0");

// 사진 주소 → 메뉴 칸용 작은 사진 주소 (public/images/whisky/thumb/, art/whisky/posters.js 가 만듦). 다른 폴더 그림이면 그대로
const thumbOf = (src: string) => src.replace(/^\/images\/whisky\/(?!thumb\/)/, "/images/whisky/thumb/");
// 사진의 [폭, 높이] (posterSizes.ts) — 받기 전에 자리를 잡음
const sizeOf = (src: string) => POSTER_SIZE[src.match(/\/([^/?]+)\.webp/)?.[1] ?? ""];

// ── 포스터 (Claude가 그린 빈티지 광고 느낌. poster.img 가 있으면 그 그림을 원래 크기 그대로) ──
// small = 메뉴 칸 (작은 사진), eager = 첫 줄이라 바로 받기 (아니면 화면 가까이 올 때 받음) — 2026-11-27 "사진이 시간차를 두고 떠"
function PosterArt({ w, no, word, onRatio, small, eager }: { w: Whisky; no: number; word: string; onRatio?: (r: number) => void; small?: boolean; eager?: boolean }) {
  const p = w.poster;
  const [sharp, setSharp] = useState(false); // 큰 사진을 다 받았는지
  // 사진 받기 전 회색 빈칸 (카페 메뉴, 2026-12-01 사장님 "회색 빈칸")
  if (p.v === "blank") return <div className={`${styles.poster} ${styles.blank} ${p.sq ? styles.blankSq : ""}`} style={{ "--bg": p.bg, "--fg": p.fg } as React.CSSProperties}><span>사진 준비중</span></div>;
  const place = w.region || w.type; // 포스터 작은 글씨 (위스키 = 지역, 칵테일 등 지역 없으면 종류)
  const vars = { "--bg": p.bg, "--fg": p.fg, "--ac": p.accent } as React.CSSProperties;
  const words = w.en.split(" ");
  const age = w.en.match(/\b(\d{2})\b/)?.[1];      // "12" 같은 숫자
  const nameWords = age ? words.filter((x) => x !== age) : words;

  if (p.img) {
    const img = (
      <img src={small ? thumbOf(p.img) : p.img} alt={w.name} className={styles.posterImg} draggable={false}
        width={sizeOf(p.img)?.[0]} height={sizeOf(p.img)?.[1]} decoding="async"
        loading={small && !eager ? "lazy" : undefined} fetchPriority={small && eager ? "high" : undefined}
        // 정보 창 큰 사진: 받는 동안 메뉴 칸에서 이미 받은 작은 사진을 바탕으로 바로 보여 줌 (2026-12-17 최적화, 그 전 = 다 받을 때까지 빈칸)
        style={small || sharp ? undefined : { backgroundImage: `url("${thumbOf(p.img)}")`, backgroundSize: "100% 100%" }}
        onLoad={(e) => { if (!small) setSharp(true); const im = e.currentTarget; if (im.naturalHeight) onRatio?.(im.naturalWidth / im.naturalHeight); }} />
    );
    // 이달의 위스키 노란 스티커는 뺌 (2026-11-27 사장님) — 정보 창 위 "· 이달의 위스키" 글씨만 남음
    return img;
  }

  return (
    <div className={`${styles.poster} ${styles[p.v]}`} style={vars}>

      {p.v === "classic" && (
        <>
          <p className={styles.pTop}>RUMEG RECORDS · No.{pad(no)}</p>
          <div className={`${styles.pBig} ${titleFont.className}`}>{nameWords.map((x) => <span key={x}>{x}</span>)}</div>
          <p className={styles.pRule} />
          <p className={styles.pKo}>{w.name}</p>
          {place && <p className={styles.pRegion}>{place}</p>}
          {age && <span className={`${styles.pAge} ${titleFont.className}`}>{age}</span>}
          <p className={styles.pFoot}>SEOUL STATION · CAFE &amp; BAR</p>
        </>
      )}

      {p.v === "solid" && (
        <>
          <p className={styles.pTop}>DISCOVER</p>
          <div className={`${styles.pBig} ${titleFont.className}`}>{words.map((x, i) => <span key={x + i}>{x}</span>)}</div>
          <p className={styles.pKo}>{w.name}</p>
          {w.abv && !w.abv.includes("약") && <span className={styles.pBadge}>{w.abv}</span>}
          <p className={styles.pFoot}>{w.top.join(" · ")}</p>
        </>
      )}

      {p.v === "label" && (
        <div className={styles.pFrame}>
          <p className={styles.pTop}>— {word} —</p>
          <div className={`${styles.pBig} ${titleFont.className}`}>{words.map((x, i) => <span key={x + i}>{x}</span>)}</div>
          <p className={styles.pOrn}>✦</p>
          <p className={styles.pKo}>{w.name}</p>
          {place && <p className={styles.pRegion}>{place}</p>}
          <p className={styles.pFoot}>No.{pad(no)} · RUMEG RECORDS</p>
        </div>
      )}

      {p.v === "vertical" && (
        <>
          <span className={styles.pSun} />
          <p className={styles.pVert}>{w.name}</p>
          <div className={`${styles.pBig} ${titleFont.className}`}>{words.map((x, i) => <span key={x + i}>{x}</span>)}</div>
          <p className={styles.pFoot}>{place ? `${place} · ` : ""}No.{pad(no)}</p>
        </>
      )}
    </div>
  );
}

// ── 술 정보 창 ──
function Detail({ w, no, cat, word, unit, onClose }: { w: Whisky; no: number; cat: Category; word: string; unit?: string; onClose: () => void }) {
  const info: [string, string][] = [...(w.rows ?? ([["지역", w.region], ["종류", w.type], ["도수", w.abv], ["숙성", w.cask]] as [string, string][])),
    ["가격", priceText(w, unit)] as [string, string]].filter(([, v]) => v);
  const boxRef = useRef<HTMLElement>(null);
  useEffect(() => { boxRef.current?.focus(); }, []); // 열리면 키보드 초점을 창으로 (뒤의 포스터가 Enter 로 또 눌리지 않게)
  return (
    <div className={styles.modalBg} onClick={onClose}>
      <article ref={boxRef} tabIndex={-1} style={{ outline: "none" }} className={styles.modal} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={w.name}>
        <button type="button" className={styles.modalClose} onClick={onClose} aria-label="닫기">✕</button>
        <div className={styles.modalPoster}><PosterArt w={w} no={no} word={word} /></div>
        <div className={styles.modalText}>
          <p className={styles.modalTop}>No.{pad(no)} · {cat.en}{w.month ? " · 이달의 위스키" : ""}</p>
          <h2 className={styles.modalName}>{w.name}</h2>
          <p className={`${styles.modalEn} ${titleFont.className}`}>{w.en}</p>
          {w.intro && <p className={styles.modalIntro}>{w.intro}</p>}

          {/* 소개 아래 = INFO (도수 줄 + 가격). TASTE(향·맛·여운)는 2026-12-07 사장님 "메뉴판 설명대로만" → 데이터째 뺌 (그 전 코드·데이터 = art/backup_*.beforeDose.ts.txt)
              TOP NOTES(검은 칩) = 2026-12-04 사장님 "탑노트는 없애자" → 뺌. top 값은 검색·그린 포스터 아래 글에 그대로 씀 */}
          {info.length > 0 && (
            <>
              <p className={styles.modalLabel}>INFO</p>
              <dl className={styles.rows}>{info.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </>
          )}
        </div>
      </article>
    </div>
  );
}

// 술 세계지도 = 누를 때만 코드(three.js 포함)를 받음 (2026-11-24)
const WorldMap = screen(() => import("./WorldMap"));
// 지구본 미리 받기 (2026-12-17 최적화): 술 메뉴 첫 화면에 1.2초 머물거나 지구본 기사에 커서·손가락이 닿으면
const warmGlobe = () => { WorldMap.load().catch(() => {}); loadGlobe().catch(() => {}); }; // 못 받아도 그만 (누르면 다시 받음)
// 이달의 술과 바이츠 기사 (2026-11-25)
const MonthArticle = screen(() => import("./MonthArticle"));

// ── 검색 첫 화면용 ──
// 연관 검색어 = 결과 화면 위 탭 4개 (2026-11-23 사장님, 2026-11-27 하이볼 뺌 — 하이볼은 칵테일 안의 칸으로만): 누르면 그 메뉴 전체
// 순서 = 칵테일 · 위스키 · 와인 · 맥주 · 안주 (2026-12-01 사장님, 그 전 = 위스키 · 칵테일 · 맥주 · 와인)
type Chip = { label: string; menu: string; cat?: string };
const CHIPS: Chip[] = [
  { label: "칵테일", menu: "cocktail" },
  { label: "위스키", menu: "whisky" },
  { label: "와인", menu: "wine" },
  { label: "맥주", menu: "beer" },
  { label: "안주", menu: "bites" }, // 스몰 바이트 (2026-12-01 사장님, 카페 메뉴에서 옮김)
];
// 카페 메뉴 창 (바 컵·케이크, 2026-12-01 사장님 "술 페이지처럼 똑같은 구조로", 데이터 cafeMenusData.ts) = 같은 화면에 탭·글씨만 바꿔 끼움
//   술 = 연관 검색어·탭 CHIPS + 더 둘러보기(질문지·지구본·이달의 기사) / 카페 = 탭 3개, 더 둘러보기 없음 (술 이야기라서)
//   술 메뉴 창(선반·Search)도 카페 메뉴까지 찾음 (2026-12-01 사장님 "Search 에서 커피·디저트도") → 연관 검색어 = 술 5개 + 카페 3개
//   결과 화면 위 탭은 지금 보는 메뉴 쪽 묶음만 (술이면 칵테일~안주, 카페면 커피·음료·티·디저트 — 8개 다 놓으면 폰에서 넘침)
const CAFE_CHIPS: Chip[] = [{ label: "커피", menu: "coffee" }, { label: "음료·티", menu: "drink-tea" }, { label: "디저트", menu: "dessert" }];
// 인기 검색어 (2026-12-01 사장님, 그 전 = 연관 검색어 = 메뉴 종류 8개): 술 메뉴 창 첫 화면 검색창 밑. 메뉴 id 순서대로, 누르면 그 메뉴 페이지 + 정보 창
//   바꾸려면 이 목록의 id (whiskyData·barMenusData·cafeMenusData 의 id). label 을 적으면 칩 글씨만 그걸로 (없으면 메뉴 이름 그대로)
//   같은 날 5개(이수민·피치우롱·호지 크림 라떼·김명진·몽키숄더) → 폰에서 빠듯해서 4개로 (사장님)
const POPULAR: { id: string; label?: string }[] = [
  { id: "hoji-cream-latte" },
  { id: "lee-sumin" },
  { id: "peach-oolong", label: "피치우롱 티" },
  { id: "kim-myungjin" },
];
const KINDS = {
  drinks: { chips: [...CHIPS, ...CAFE_CHIPS], groups: [CHIPS, CAFE_CHIPS], popular: POPULAR, ads: true, hint: "어떤 메뉴가 궁금하세요? ex. 칵테일, 디저트, 커피 등..", none: "찾는 메뉴가 없어요" },
  cafe: { chips: CAFE_CHIPS, groups: [CAFE_CHIPS], popular: null, ads: false, hint: "어떤 메뉴를 찾으시나요? ex. 라떼, 디저트 등..", none: "찾는 메뉴가 없어요" },
};
// "사진을 클릭하면 ○○의 정보를" — 카페 메뉴·안주면 "메뉴", 술이면 "술"
const nounOf = (menuKey?: string) => (!menuKey || menuKey === "bites" || CAFE_CHIPS.some((c) => c.menu === menuKey) ? "메뉴" : "술");
// 전체 칸 정렬 (2026-11-27 사장님): 추천순 = Menu.rec 순서 → 나머지 랜덤 / 가격순 = price (없는 술은 맨 뒤)
type Sort = "rec" | "low" | "high";
const SORTS: [Sort, string][] = [["rec", "추천순"], ["low", "가격 낮은 순"], ["high", "가격 높은 순"]];
const won = (n: number) => n.toLocaleString("ko-KR") + "원";
// 보여 줄 가격 글씨: 잔·병 = "잔 15,000원 · 병 200,000원" / 병만 = "병 48,000원" / 하나만 = "9,000원"
// unit = 메뉴의 잔 양 (위스키 = "18,000원 (45ml)")
const priceText = (w: Whisky, unit?: string) => w.price != null && w.bottle != null ? `잔 ${won(w.price)} · 병 ${won(w.bottle)}`
  : w.bottle != null ? `병 ${won(w.bottle)}` : w.price != null ? won(w.price) + (unit ? ` (${unit})` : "") : "";
const priceOf = (w: Whisky) => w.price ?? w.bottle; // 가격순 정렬 기준

type Hit = { w: Whisky; menu: Menu; cat: Category };

// 첫 화면 기사 박스 3칸 = 네이버 뉴스 박스처럼 위 사진 + 아래 제목 두 줄 (2026-11-23 사장님, 이달의 술·추천 술 광고 기사)
// img = 사진 주소 (public/images/ads/ 에 넣고 "/images/ads/1.webp" 처럼, "" = 회색 사진 자리)
// title = 제목 (길면 두 줄까지만 보이고 "…"), drink = 누르면 열 술 id (whiskyData·barMenusData 의 id, 예 "kilchoman-sanaig"), quiz = 누르면 취향 질문지, map = 누르면 술 세계지도, month = 누르면 이달의 술과 바이츠. 다 없으면 안 눌림
// 칸 수를 바꾸려면 이 목록에서 줄을 더하거나 빼면 됨
const ADS: { img: string; title: string; drink?: string; quiz?: boolean; map?: boolean; month?: boolean }[] = [
  { img: "/images/ads/quiz2.webp", title: "사장님 아무거나 추천 좀 해주세요..", quiz: true },
  { img: "/images/ads/map.webp", title: "위스키 잘 모르는데요", map: true },
  // 제목 앞 = 이번 달 (monthData.ts 맨 앞 달, 2026-11-27 사장님 "속보 말고 12월로" — 새 달을 넣으면 저절로 바뀜)
  { img: "/images/ads/month.webp", title: `[${Number(MONTHS[0].month.slice(5))}월] 이달의 술과 바이츠`, month: true },
];

// (오른쪽 세로 광고 배너 2개 · 폰 광고 창은 2026-12-01 사장님 "Search 페이지에서 광고는 전부 빼자" 로 뺌 — 예전 모양은 docs/history.md)

// 루멕 공식 로고 그림 (2026-11-25 사장님, 그 전 = Google 색 "Ruumeg" 글씨). 만드는 법 art/logo/logo.js, 그림을 바꾸면 ?v= 숫자 올리기
const LOGO = "/images/logo.webp?v=1";
// 라운지에서 미리 받을 것 (page.tsx warmScreen): 로고 + 메뉴 글꼴 두 굵기 (메뉴 코드가 온 뒤에 부름)
export const WARM = [LOGO];
export const warmFonts = () => { for (const w of [400, 600]) document.fonts.load(`${w} 16px ${editKo.style.fontFamily}`, "루멕").catch(() => {}); };

// cafe = 카페 메뉴 창으로 쓸 때 (cafeMenus.tsx)
export default function BarMenu({ menus, onClose, panel, slideIn, leaving, onPanelClose, cafe }: { menus: Menu[]; onClose: () => void; panel?: boolean; slideIn?: boolean; leaving?: boolean; onPanelClose?: () => void; cafe?: boolean }) {
  const kind = cafe ? KINDS.cafe : KINDS.drinks;
  const CHIPS = kind.chips; // 연관 검색어 (술 창 = 술 + 카페 / 카페 창 = 카페)
  // 지금 보는 메뉴 (null = 검색 첫 화면)
  // 처음 값은 기록 메모에서 읽음 → 새로고침해도 보던 화면 그대로 (2026-11-24, lib/keep.ts)
  const [menuKey, setMenuKey] = useState<string | null>(() => kept("drinkMenu") ?? null);
  const menu = menus.find((m) => m.key === menuKey) ?? null;
  // 메뉴마다 번호 (01부터 카테고리 순서대로)
  const no = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of menus) m.categories.flatMap((c) => c.items).forEach((w, i) => map.set(w.id, i + 1));
    return map;
  }, [menus]);
  // 검색용 전체 목록 (술 + 그 술의 메뉴·탭)
  const allHits = useMemo<Hit[]>(() => menus.flatMap((m) => m.categories.flatMap((c) => c.items.map((w) => ({ w, menu: m, cat: c })))), [menus]);

  const [catKey, setCatKey] = useState<string | null>(() => kept("drinkCat") ?? null);  // 고른 분류 칩 (null = 전체)
  const [sortBy, setSortBy] = useState<Record<string, Sort>>({}); // 메뉴별 전체 칸 정렬 (기본 = 추천순)
  // 사진 격자 줄 수 (컴퓨터 = 폭에 맞춰 최대 5줄·한 줄 최소 200px, 폰 = 3줄 — 2026-12-01 사장님 "사진 줄여서 한 화면에 더 많이", 그 전 2줄)
  const gridRef = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(5);
  const inResults = !!menuKey;
  useEffect(() => {
    const el = gridRef.current; if (!el) return;
    // 컴퓨터 Search 반쪽 창 = 한 줄 최대 4장 (2026-12-02 사장님 "다섯 개 말고 네 개로", 그 전 = 최소 120px · 최대 6장 → art/BarMenu.panel_6cols.tsx.backup.txt, 처음 = 200px · 최대 5장)
    const fit = () => setCols(matchMedia("(max-width: 700px)").matches ? 3 : panel ? Math.max(3, Math.min(4, Math.floor((el.clientWidth + 8) / 128))) : Math.max(1, Math.min(5, Math.floor((el.clientWidth + 20) / 220))));
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, [inResults, panel]);
  // 추천순 뒤쪽 랜덤 순서 = 창을 열 때 한 번 정함 (보는 동안엔 안 바뀜)
  const [luck] = useState(() => new Map(menus.flatMap((m) => m.categories.flatMap((c) => c.items.map((w) => [w.id, Math.random()] as const)))));
  const cat = menu && catKey ? menu.categories.find((c) => c.key === catKey) ?? null : null;
  const [open, setOpen] = useState<Whisky | null>(() => allHits.find((h) => h.w.id === kept("menuItem"))?.w ?? null);      // 정보 창으로 보고 있는 술
  const [q, setQ] = useState("");                             // 검색창에 친 글자
  const [typing, setTyping] = useState(false);                // 검색창에 직접 치는 중 (이때만 결과 목록 펼침)
  const [quiz, setQuiz] = useState(() => !!kept("drinkQuiz"));                    // 위스키 취향 질문지 질문지 열림
  const [month, setMonth] = useState<string | null>(() => kept("drinkMonth") ?? null);   // 이달의 술과 바이츠: 열린 달 ("all" = 전체보기)
  const [map, setMap] = useState(() => !!kept("drinkMap"));                      // 술 세계지도 열림
  const [mapArea, setMapArea] = useState<string | null>(() => kept("mapArea") ?? null); // 그 나라 안에서 고른 지역
  const [mapRegion, setMapRegion] = useState<string | null>(() => kept("mapRegion") ?? null); // 세계지도에서 설명 카드가 열린 나라
  // 술 메뉴 첫 화면에 머무는 동안 지구본을 미리 받아 둠 (데이터 절약 모드면 안 받음)
  const onAds = kind.ads && !menu && !quiz && !month && !map;
  useEffect(() => {
    if (!onAds || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const t = setTimeout(warmGlobe, 1200);
    return () => clearTimeout(t);
  }, [onAds]);
  const jumpTo = useRef<string | null>(null);                 // 지구본: 지역에서 다른 나라로 옮기는 중인 나라
  const closedAt = useRef(0);                                 // 정보 창을 마지막으로 닫은 시각
  const inputRef = useRef<HTMLInputElement>(null);            // 검색창 (✕ 로 지운 뒤 바로 다시 치게)
  const screenRef = useRef<HTMLDivElement>(null);

  // ── 화면 이동 + 뒤로가기 기록 (lib/nav.ts) ──
  // 기록 = [검색 첫 화면] → [결과 · 질문지 · 지구본 · 이달의 기사] → [나라 카드 → 지역] → [정보 창]
  // 결과 안에서 탭·칩·검색으로, 나라 카드에서 다른 나라로 옮기는 건 지금 칸만 바꿈(swap) → ← / 폰 뒤로가기 = 한 번에 검색 첫 화면(지구본이면 지구본)
  // 홈 버튼 = 어디서든 바로 바 (2026-11-25 사장님 "홈은 무조건 Bar, 뒤로가기 원상복구"), 작은 로고 = 검색 첫 화면
  function openMenu(mKey: string, cKey?: string, item?: Whisky) {
    const st = history.state, c = cKey ?? null;
    const next = { drinkMenu: mKey, drinkCat: c, menuItem: undefined, drinkQuiz: undefined, quizAnswers: undefined, quizKind: undefined, scroll: 0 };
    // 이미 결과 화면이거나 취향 질문지에서 온 거면 그 칸을 바꾸고, 첫 화면에서 온 거면 한 칸 쌓음
    if (!(st?.drinkMenu || st?.drinkQuiz ? swap(next) : push(next, screenRef.current))) return;
    screenRef.current?.scrollTo({ top: 0 });
    setMenuKey(mKey); setCatKey(c); setQ(""); setTyping(false); setQuiz(false);
    if (item && push({ menuItem: item.id })) setOpen(item);
  }
  // 분류 칩 고르기 (null = 전체)
  function pickCat(key: string | null) {
    if (menu && key !== catKey) openMenu(menu.key, key ?? undefined);
  }
  function openQuiz() {
    if (push({ drinkQuiz: true, quizAnswers: undefined, quizKind: undefined, quizAt: depth() + 1 }, screenRef.current)) setQuiz(true); // quizAt = 질문지 처음 칸 ("다시 하기")
  }
  // 이달의 술과 바이츠 열기 (key = 달 "2026-11" 또는 "all" = 전체보기). 기사 안에서 다른 달로 옮기는 건 지금 칸만 바꿈
  function openMonth(key = MONTHS[0].month) {
    // drinkQuiz: undefined = 질문지 결과에서 열었을 때 질문지는 접음 (뒤로 오면 기록의 질문지 결과로 돌아감, 2026-12-01)
    if (history.state?.drinkMonth ? swap({ drinkMonth: key }) : push({ drinkMonth: key, drinkQuiz: undefined }, screenRef.current)) { setMonth(key); setQuiz(false); }
  }
  // 술 지구본 열기 (mapAt = 지구본이 몇 번째 칸인지 — 나라 카드를 여러 장 넘겨 봤어도 ✕ 한 번에 지구본으로)
  function openMap() {
    if (push({ drinkMap: true, mapRegion: undefined, mapArea: undefined, mapType: undefined, mapAt: depth() + 1, drinkQuiz: undefined }, screenRef.current)) { setMap(true); setQuiz(false); } // drinkQuiz: 위 openMonth 와 같은 이유
  }
  function openRegion(id: string | null) {
    if (id === null) { // 카드 닫기
      const st = history.state;
      setMapRegion(null); setMapArea(null);
      if (st?.mapRegion) travel((st.mapAt ?? depth() - 1) - depth());
      return;
    }
    if (id === mapRegion && !mapArea) return;
    const next = { mapRegion: id, mapArea: undefined };
    if (history.state?.mapArea) { jumpTo.current = id; travel(-1); return; } // 지역 안에서 다른 나라로: 나라 칸으로 돌아간 다음 바꿈 (usePop 에서)
    // regionAt = 나라 카드가 몇 번째 칸인지 (지역 카드의 ✕ 가 그 칸으로)
    if (history.state?.mapRegion ? swap(next) : push({ ...next, regionAt: depth() + 1 })) { setMapRegion(id); setMapArea(null); }
  }
  // 나라 안 지역 열기 (스코틀랜드 → 스페이사이드 …), null = 나라 전체로
  function openArea(id: string | null) {
    if (id === null) { const st = history.state; setMapArea(null); if (st?.mapArea) travel((st.regionAt ?? depth() - 1) - depth()); return; }
    if (id !== mapArea && (history.state?.mapArea ? swap({ mapArea: id }) : push({ mapArea: id }))) setMapArea(id);
  }
  function openItem(w: Whisky) {
    if (Date.now() - closedAt.current < 350) return; // 방금 닫았으면 무시 (✕ 를 빠르게 두 번 누르면 뒤의 포스터가 눌렸음)
    // 이미 정보 창 칸이면 바꾸기만 함 (같은 창이 두 번 쌓이면 ✕ 한 번에 안 닫힘 — 2026-11-24 버그)
    if (history.state?.menuItem) keep({ menuItem: w.id });
    else if (!push({ menuItem: w.id })) return;
    setOpen(w);
  }
  // 정보 창 닫기 (✕ · 바깥 · Esc): 창을 먼저 바로 닫고, 쌓아 둔 기록 칸은 그다음에 뺌
  // (2026-11-24 버그: 뒤로가기 완료 신호를 기다렸다 닫아서, 신호가 안 오면 ✕ 를 눌러도 영영 안 닫혔음)
  function closeItem() {
    closedAt.current = Date.now();
    setOpen(null);
    if (history.state?.menuItem) travel(-1);
  }
  usePop(() => {
    if (jumpTo.current) { keep({ mapRegion: jumpTo.current, mapArea: undefined }); jumpTo.current = null; }
    const st = history.state;
    setMenuKey(st?.drinkMenu ?? null);
    setCatKey(st?.drinkCat ?? null);
    setQuiz(!!st?.drinkQuiz);
    setMap(!!st?.drinkMap);
    setMonth(st?.drinkMonth ?? null);
    setMapRegion(st?.mapRegion ?? null);
    setMapArea(st?.mapArea ?? null);
    setOpen(allHits.find((h) => h.w.id === st?.menuItem)?.w ?? null);
    setTyping(false);
    restoreScroll(screenRef.current);
  });

  // Esc = 정보 창 닫기
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeItem(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ── 검색 (최대 8개, 점수 높은 순) = menuSearch.ts ──
  // 이름 > 종류·분류·키워드 > 소개·재료·맛 설명, 비슷한 말("차" → 티), 살짝 틀린 오타(몽키숄도 → 몽키숄더)까지 (2026-12-01 사장님, 그 전 = 이름·종류·키워드에 그대로 들어 있을 때만)
  const searchFields = useMemo(() => new Map(allHits.map(({ w, cat: c, menu: m }) => [w.id, {
    name: [w.name, w.en],
    tag: [w.type, c.label, c.en, ...w.top, w.region, ...(MENU_TAGS[m.key] ?? [])], // MENU_TAGS = 큰 분류 말 (음식·술·음료 …)
    text: [w.intro, w.cask, ...(w.rows ?? []).flatMap(([k, v]) => [v, k + v])],
  }])), [allHits]);
  const { hits, typoOnly } = useMemo(() => {
    if (!q.trim()) return { hits: [] as Hit[], typoOnly: false };
    const scored = allHits.map((h) => ({ h, ...scoreOf(q, searchFields.get(h.w.id)!) })).filter((x) => x.score > 0);
    // 점수 높은 순, 같은 점수끼리는 메뉴 종류 번갈아 (menuSearch.ts rank)
    return { hits: rank(scored.map((x) => ({ item: x.h, score: x.score, group: x.h.menu.key }))).slice(0, 8), typoOnly: scored.length > 0 && scored.every((x) => x.typo) };
  }, [q, allHits, searchFields]);
  // 검색어가 메뉴 종류(위스키·커피 등)와 맞으면 그 페이지도 맨 위에 추천 (살짝 틀려도: "위스크" → 위스키)
  const chipHit = q.trim() ? CHIPS.find((c) => squash(c.label).includes(squash(q.trim()))) ?? CHIPS.find((c) => scoreOf(q, { name: [c.label], tag: [], text: [] }).typo) : undefined;
  // 대주제 검색어(술·음식·음료·디저트 …)면 그 메뉴들의 "전체 보기" 줄을 결과 맨 위에 (2026-12-01 사장님): 술 = 칵테일·위스키·와인·맥주, 음식 = 안주·디저트
  //   대주제가 아니면 그 전처럼 메뉴 종류 이름과 맞는 하나만 (커피 → 커피)
  const topics = topicMenus(q);
  const chipHits = topics.length ? CHIPS.filter((c) => topics.includes(c.menu)) : chipHit ? [chipHit] : [];
  const showResults = typing && q.trim() !== "";

  // 세계지도 카드에 쓸 루멕 술 이름
  const drinkNames = useMemo(() => Object.fromEntries(allHits.map((h) => [h.w.id, { name: h.w.name, sub: `${h.cat.label} · ${h.w.en}` }])), [allHits]);
  const openHit = open ? allHits.find((h) => h.w.id === open.id) : null;
  // 결과 화면 위 탭 중 지금 것
  const activeChip = menu ? CHIPS.find((c) => c.menu === menu.key) : undefined;
  // 결과에 보일 술 (칩 = 그 분류만 데이터 순서, 전체 = 메뉴 전부를 고른 정렬로) + 각 술의 분류
  const sort: Sort = menu ? sortBy[menu.key] ?? "rec" : "rec";
  const shown = useMemo(() => {
    if (!menu) return [];
    const list = menu.categories.flatMap((c) => (cat && c.key !== cat.key ? [] : c.items.map((w) => ({ w, c }))));
    if (cat) return list;
    const rec = menu.rec ?? [], at = (id: string) => { const i = rec.indexOf(id); return i < 0 ? Infinity : i; };
    // 추천순: rec 에 있는 술 먼저(그 순서), 나머지는 랜덤 — rec 가 없는 메뉴(맥주·와인)는 데이터 순서
    const byRec = menu.rec ? [...list].sort((a, b) => at(a.w.id) - at(b.w.id) || (luck.get(a.w.id) ?? 0) - (luck.get(b.w.id) ?? 0)) : list;
    if (sort === "rec") return byRec;
    // 가격순: 가격 없는 술은 맨 뒤 (추천순 그대로)
    const dir = sort === "low" ? 1 : -1;
    return [...byRec].sort((a, b) => { const x = priceOf(a.w), y = priceOf(b.w); return (x == null ? 1 : 0) - (y == null ? 1 : 0) || (x != null && y != null ? (x - y) * dir : 0); });
  }, [menu, cat, sort, luck]);

  // 검색창 (첫 화면 = 큰 것, 결과 화면 = 위쪽 작은 것). 결과 화면에선 지금 메뉴 이름이 들어가 있음 (구글처럼)
  const searchForm = (compact: boolean) => (
    <form className={`${styles.searchBox} ${compact ? styles.searchCompact : ""} ${showResults && (hits.length || chipHits.length) ? styles.searchOpen : ""}`} role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (!typing) return;
        // 엔터: 대주제거나 메뉴 종류 이름 그대로면 맨 위 "전체 보기", 아니면 맨 위 메뉴
        const top = chipHits[0];
        if (top && (!hits.length || topics.length || squash(top.label) === squash(q.trim()))) openMenu(top.menu, top.cat);
        else if (hits[0]) openMenu(hits[0].menu.key, hits[0].cat.key, hits[0].w);
      }}>
      <div className={styles.searchRow}>
        <svg viewBox="0 0 24 24" className={styles.searchIcon} aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 L21 21" /></svg>
        <input ref={inputRef} value={typing ? q : compact && activeChip ? activeChip.label : q}
          onChange={(e) => { setQ(e.target.value); setTyping(true); }}
          onFocus={(e) => { if (compact) e.currentTarget.select(); }} /* 누르면 전체 선택 → 바로 치면 새 검색어로 바뀜 */
          onBlur={() => setTimeout(() => setTyping(false), 150)}
          placeholder={kind.hint} aria-label="메뉴 검색" autoComplete="off" enterKeyHint="search" />
        {(typing ? q : compact) && (
          <button type="button" className={styles.searchClear} onMouseDown={(e) => e.preventDefault()} /* 누를 때 검색창 초점이 안 빠지게 */
            onClick={() => { setQ(""); setTyping(true); inputRef.current?.focus(); }} aria-label="검색어 지우기">✕</button>
        )}
      </div>
      {/* 검색 결과 (치는 대로) */}
      {showResults && (hits.length > 0 || chipHits.length > 0) && (
        <ul className={styles.results}>
          {typoOnly && !chipHits.length && <li className={styles.resultsNote}>혹시 이걸 찾으셨나요?</li>}
          {chipHits.map((c) => (
            <li key={"all-" + c.menu}><button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => openMenu(c.menu, c.cat)}>
              <strong>{c.label}</strong><span>메뉴 전체 보기</span>
            </button></li>
          ))}
          {hits.map((h) => (
            <li key={h.w.id}><button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => openMenu(h.menu.key, h.cat.key, h.w)}>
              <strong>{h.w.name}</strong><span>{h.cat.label} · {h.w.en}</span>
            </button></li>
          ))}
        </ul>
      )}
      {showResults && !hits.length && !chipHits.length && <p className={styles.noResult}>{kind.none}. 아래 {kind.popular ? "인기" : "연관"} 검색어로 둘러보세요</p>}
    </form>
  );

  // 검색 첫 화면 (구글 첫 화면처럼 — 라운지 배경색 위에 로고 + 검색창 + 연관 검색어 + 기사 박스, 2026-11-23 사장님)
  const home = (
    <div className={styles.home}>
      {/* 로고 = 루멕 공식 로고 그림 (2026-11-25 사장님) */}
      <h1 className={styles.homeLogo}><img src={LOGO} alt="Rumeg records" width={1000} height={644} draggable={false} /></h1>
      {searchForm(false)}
      {/* 술 메뉴 창 = 인기 검색어 (메뉴 하나하나, 누르면 그 메뉴 정보 창) / 카페 메뉴 창 = 연관 검색어 (메뉴 종류) */}
      <div className={styles.related}>
        <span className={styles.relatedLabel}>{kind.popular ? "인기 검색어" : "연관 검색어"}</span>
        {kind.popular
          ? kind.popular.map((p) => ({ p, h: allHits.find((x) => x.w.id === p.id) })).map(({ p, h }) => h && (
            <button key={h.w.id} type="button" className={styles.chip} onClick={() => openMenu(h.menu.key, h.cat.key, h.w)}>{p.label ?? h.w.name}</button>
          ))
          : CHIPS.map((c) => (
            <button key={c.label} type="button" className={styles.chip} onClick={() => openMenu(c.menu, c.cat)}>{c.label}</button>
          ))}
      </div>
      {/* 기사 박스 3칸 (네이버 뉴스 박스처럼: 사진 + 제목 두 줄) — 위에 "추가 컨텐츠" (질문지 결과와 같은 검정 15px, 2026-12-01 사장님). 카페 메뉴 창엔 없음 */}
      {kind.ads && <>
      <p className={styles.adsHead}>더 둘러보기</p>{/* 2026-12-01 "추가 컨텐츠" → Contents → More... → "더 둘러보기", 조금 굵게 */}
      <div className={styles.ads}>
        {ADS.map((ad, i) => {
          const hit = ad.drink ? allHits.find((h) => h.w.id === ad.drink) : undefined;
          const go = ad.quiz ? openQuiz : ad.map ? openMap : ad.month ? () => openMonth() : hit ? () => openMenu(hit.menu.key, hit.cat.key, hit.w) : undefined;
          const body = (
            <>
              <span className={styles.adImg}>{ad.img ? <img src={ad.img} alt="" /> : <span>사진 자리</span>}</span>
              <span className={styles.adTitle}>{ad.title}</span>
            </>
          );
          return go
            ? <button key={i} type="button" className={styles.ad} onClick={go} onPointerEnter={ad.map ? warmGlobe : ad.month ? () => { MonthArticle.load().catch(() => {}); } : undefined}>{body}</button>
            : <div key={i} className={styles.ad}>{body}</div>;
        })}
      </div>
      </>}
    </div>
  );

  // 검색 반쪽 창 (Search 로 열었을 때): 첫 화면 = 왼쪽 위 → 하나(닫기, 창이 오른쪽으로 미끄러져 나감) /
  //   안으로 들어가면(결과·취향 질문지·지구본·이달의 기사) = 홈·← (홈 = 검색 첫 화면, 첫 화면에서 한 번 더 = 닫기 · ← = 한 칸 뒤로)
  //   (2026-12-04 사장님 "컨텐츠나 검색창 들어가면 홈과 뒤로가기, 검색창 메인 페이지에서 닫기만" — 그 전 2026-12-02 = 어디서든 → 하나만, 2026-12-01 = 첫 화면 오른쪽 위 ✕ · 안 = 홈(바로 닫기)·←)
  //   창 안의 고정 요소(→·홈·← 버튼, 정보 창 등)는 반쪽 창 기준 (CSS .panel 의 transform)
  const panelHome = !!panel && !menu && !quiz && !map && !month;

  return (
    <div ref={screenRef} className={`${styles.screen} ${menu ? styles.screenResults : styles.screenHome} ${editKo.variable} ${editLatin.variable} ${panel ? styles.panel : ""} ${slideIn ? styles.pageIn : ""} ${leaving ? styles.pageOut : ""}`}>
      {panelHome ? (
        <div className={`${navStyles.nav} ${styles.back}`}>
          <button type="button" onClick={onPanelClose} aria-label="검색 창 닫기" title="닫기">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17M13.5 5.5 20 12l-6.5 6.5" /></svg>
          </button>
        </div>
      ) : (
        /* 전체 화면 술 메뉴: ← = 한 칸 뒤로(첫 화면이면 바) / 홈 = 어디서든 바
           Search 반쪽 창 안: ← = 한 칸 뒤로 / 홈 = 검색 첫 화면 */
        <NavButtons className={styles.back} onExit={panel && onPanelClose ? onPanelClose : onClose} homeOut={!panel} />
      )}

      {menu ? (
        /* ── 결과 화면 = 구글 이미지 검색처럼 (2026-11-23 사장님) ──
           위: 작은 로고 + 검색창(지금 메뉴 이름) / 탭: 칵테일·위스키·와인·맥주 / 칩: 전체 + 분류(작은 사진)
           아래: 포스터 사진이 엇갈려 쌓이는 격자 + 사진 아래 술 이름, 누르면 정보 창
           (그 전 = 사장님 손그림 브라우저 창 껍데기 + 탭 + 포스터 — 그림 public/images/popup/ 은 남겨 둠) */
        <div className={styles.results2}>
          <header className={styles.rHead}>
            <button type="button" className={styles.rLogo} onClick={() => goHome(onClose)} aria-label="Rumeg records 처음으로">
              <img src={LOGO} alt="" width={1000} height={644} draggable={false} />
            </button>
            <div className={styles.rSearch}>{searchForm(true)}</div>
          </header>
          <nav className={styles.rTabs} aria-label="메뉴 종류">
            {(kind.groups.find((g) => g.some((c) => c.menu === menu.key)) ?? CHIPS).map((c) => (
              <button key={c.label} type="button" className={`${styles.rTab} ${activeChip === c ? styles.rTabOn : ""}`}
                onClick={() => { if (activeChip !== c) openMenu(c.menu, c.cat); }}>{c.label}</button>
            ))}
          </nav>
          {menu.categories.length > 1 && (
            <div className={styles.rChips} role="tablist">
              <button type="button" role="tab" aria-selected={!catKey} className={`${styles.rChip} ${!catKey ? styles.rChipOn : ""}`} onClick={() => pickCat(null)}>
                <span>전체</span>
              </button>
              {menu.categories.map((c) => {
                const first = c.items.find((w) => w.poster.img)?.poster.img, thumb = first && thumbOf(first); // 칩 작은 사진도 작은 것으로
                return (
                  <button key={c.key} type="button" role="tab" aria-selected={catKey === c.key}
                    className={`${styles.rChip} ${catKey === c.key ? styles.rChipOn : ""}`} onClick={() => pickCat(c.key)}>
                    <span className={styles.rChipImg} style={thumb ? { backgroundImage: `url(${thumb})` } : { background: c.items[0]?.poster.bg }} aria-hidden="true" />
                    <span>{c.label}</span>
                  </button>
                );
              })}
            </div>
          )}
          {/* 사진 위 안내 (2026-11-27 사장님): 모든 메뉴 = 사진 클릭 안내 → 그 아래 메뉴 안내(위스키 = 하이볼 +2,000원) → 칸 안내(잔으로·병으로) */}
          <div className={styles.rBar}>
            <div className={styles.rNotes}>
              <p>*사진을 클릭하면 {nounOf(menu.key)}의 정보를 확인하실 수 있습니다.</p>
              {menu.note && <p>{menu.note}</p>}
              {cat?.note && <p>{cat.note}</p>}
            </div>
            {/* 정렬 = 전체 칸에서만, 사진들 오른쪽 위 (2026-11-27 사장님). 가격이 하나도 없는 메뉴(카페, 2026-12-01)는 안 보임 */}
            {!cat && shown.some(({ w }) => priceOf(w) != null) && (
              <div className={styles.rSort} role="group" aria-label="정렬">
                {SORTS.map(([k, label]) => (
                  <button key={k} type="button" className={sort === k ? styles.rSortOn : ""} aria-pressed={sort === k}
                    onClick={() => setSortBy((s) => ({ ...s, [menu.key]: k }))}>{label}</button>
                ))}
              </div>
            )}
          </div>
          {/* 사진 격자 = 세로줄 cols 개에 순서대로 하나씩 나눠 담음 (1번째 = 맨 왼쪽 위, 2번째 = 그 오른쪽 …) → 추천순·가격순이 왼쪽→오른쪽으로 읽힘
              (2026-11-27 바꿈, 그 전 = CSS columns 라 위→아래로 먼저 채워졌음) */}
          <div ref={gridRef} className={styles.grid}>
            {Array.from({ length: cols }, (_, k) => (
              <div key={k} className={styles.gridCol}>
                {shown.map((s, i) => ({ ...s, i })).filter(({ i }) => i % cols === k).map(({ w, c, i }) => (
                  <button key={w.id} type="button" className={styles.card} onClick={() => openItem(w)} aria-label={`${w.name} 정보 보기`}>
                    <span className={styles.cardImg}><PosterArt w={w} no={no.get(w.id) ?? 0} word={menu.word} small eager={i < cols * 2} /></span>
                    <span className={styles.cardName}>{w.name}</span>
                    <span className={styles.cardSub}>{c.label} · {w.en}</span>
                    {priceText(w, menu.unit) && <span className={styles.cardPrice}>{priceText(w, menu.unit)}</span>}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* 검색 첫 화면 = 창 없이 가운데 (광고 배너는 2026-12-01 뺌) */
        <div className={styles.homeWrap}>
          {home}
        </div>
      )}

      {/* 취향 질문지 (첫 화면 위에 덮어서, 첫 질문 = 술 종류 2026-11-27) — 추천 술 누르면 질문지 위에 그 술 정보 창, 닫으면 다시 결과 (2026-11-30 사장님, 그 전 = 그 술 메뉴 화면으로 넘어감) */}
      {quiz && !menu && (
        <WhiskyQuiz drinks={Object.fromEntries(menus.map((m) => [m.key, m.categories.flatMap((c) => c.items)]))}
          onPick={openItem}
          more={ADS.filter((ad) => ad.map || ad.month).map((ad) => ({ img: ad.img, title: ad.title, go: ad.map ? openMap : () => openMonth() }))}
          onClose={() => goBack(onClose)} />
      )}

      {/* 술 세계지도 (첫 화면 위에 덮어서) — 카드의 루멕 술 누르면 정보 창 */}
      {map && !menu && (
        <WorldMap regionId={mapRegion} areaId={mapArea} onRegion={openRegion} onArea={openArea} drinks={drinkNames}
          onPick={(id) => { const h = allHits.find((x) => x.w.id === id); if (h) openItem(h.w); }} />
      )}

      {/* 이달의 술과 바이츠 = 신문 기사 모양 + 왼쪽 카테고리 — 화살표 누르면 그 술 정보 창 */}
      {month && !menu && <MonthArticle view={month} onView={openMonth} find={(id) => allHits.find((h) => h.w.id === id)?.w} onPick={openItem} />}

      {open && openHit && (
        <Detail w={open} no={no.get(open.id) ?? 0} cat={openHit.cat} word={openHit.menu.word} unit={openHit.menu.unit} onClose={closeItem} />
      )}
    </div>
  );
}
