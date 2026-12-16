"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { screen } from "@/lib/screen";
import { kept } from "@/lib/keep";
import { depth, goBack, goOut, push, swap, travel, usePop } from "@/lib/nav";
import shared from "./PhotoBooth.module.css";
import styles from "./Letters.module.css";
const PhotoBooth = screen(() => import("./PhotoBooth")); // 루멕 도감·카메라 (누를 때만 받음)

// ── 편지 모음 (라운지 편지 누르면 열림) ──
// 원목 벽에 손님 편지·그림을 붙여 둠 (사진에서 오려낸 것: art/letters/extract.js)
//   그림·사진 = 그대로 붙임 → 누르면 크게 보기
//   편지     = 봉투 사진으로 붙임 → 누르면 봉투가 가운데로 와서 살짝 흔들리고, 편지가 봉투 뒤에서 쏙 나와 커짐 (닫으면 거꾸로)
// 위치·크기 단위 = mm (벽 BOARD_W × BOARD_H mm). 화면에서는 벽 너비에 맞춰 같은 비율로 줄어듦
// x, y = 왼쪽 위 위치, w·h = 편지·그림 실제 크기(추정), r = 기울기(도)
// env = [봉투 너비, 봉투 높이, 봉투 사진 이름] (편지만, public/images/envelopes/이름.webp). 벽에선 봉투 크기로 붙음
//   ⚠ 봉투 사진은 핀터레스트 등 남의 사진(임시, art/envelopes/extract.js). 공개 전 직접 찍은 봉투로 교체
// 카페 벽처럼 5mm 틈으로 오밀조밀 (여러 순서로 채워 보고 빈틈 가장 적은 배치 고름)
const BOARD_W = 779, BOARD_H = 715;

// booth = 누르면 루멕 도감이 열리는 칸 (그림은 도감 표지)
// page = 몇 쪽 벽에 붙는지 (안 적으면 1쪽). 2026-12-14 사장님 "편지도 1, 2, 3 이렇게 페이지 추가" — 1쪽이 꽉 차서 새 편지는 2쪽부터 (그 전 = 한 쪽, art/letters/Letters.one_page.tsx.backup.txt)
// v = 그림 파일을 같은 이름으로 바꿨을 때 올리는 번호 (주소 뒤 ?v=, 브라우저가 옛 그림을 기억해서. 2026-12-14~)
type Item = { id: string; x: number; y: number; w: number; h: number; r: number; alt: string; env?: [number, number, string]; booth?: string; page?: number; v?: number };
const LETTERS: Item[] = [
  { id: "15", x: 6,   y: 6,   w: 190, h: 181, r: -0.4, alt: "백조가 있는 호수 사진" },
  { id: "08", x: 201, y: 6,   w: 74,  h: 108, r: 0.4,  alt: "오늘 연차를 내고 광주에 사는 친구를", env: [112, 119, "bag_peach"] },
  { id: "17", x: 318, y: 6,   w: 148, h: 100, r: 0.9,  alt: "Dear Rumeg — 손님1", env: [162, 113, "dragonfly"] },
  { id: "23", x: 485, y: 6,   w: 172, h: 198, r: 0.3,  alt: "갈색 얼굴 초상화" },
  { id: "03", x: 318, y: 124, w: 150, h: 94,  r: -0.3, alt: "Rumeg records 천사 카드 — Yari (루마니아어)", env: [158, 99, "rose_fold"] },
  { id: "25", x: 6,   y: 192, w: 146, h: 200, r: 0.5,  alt: "빨간 배경 남자 초상화" },
  { id: "18", x: 481, y: 209, w: 180, h: 125, r: -0.5, alt: "ON AIR Rumeg — 손님이 그려 준 그림" },
  { id: "01", x: 157, y: 192, w: 100, h: 148, r: 0.3,  alt: "루멕 — 손님이 늘 많다 (Silver)", env: [128, 119, "bag_blue"] },
  { id: "14", x: 290, y: 228, w: 168, h: 172, r: -0.3, alt: "Art is how we decorate space; music is how we decorate time." },
  { id: "07", x: 157, y: 316, w: 100, h: 148, r: -0.7, alt: "집 가까이 새로운 카페가 생겨 좋으네요", env: [122, 125, "bag_green"] },
  { id: "02", x: 463, y: 339, w: 148, h: 100, r: 0.5,  alt: "To. Rumeg 25.12.21 일요일", env: [160, 110, "floral_wax"] },
  { id: "21", x: 628, y: 339, w: 115, h: 113, r: -0.9, alt: "To. 대표님 — 태경PD", env: [128, 136, "glassine_flower"] },
  { id: "16", x: 666, y: 6,   w: 94,  h: 150, r: -0.6, alt: "Rumeg records 천사 카드 — Haidee was here", env: [92, 204, "lace_parcel"] },
  { id: "04", x: 6,   y: 397, w: 100, h: 148, r: 0.7,  alt: "사장님께 — 손님3 올림", env: [118, 173, "white_tapes"] },
  { id: "19", x: 284, y: 405, w: 128, h: 178, r: 0.6,  alt: "일본어 편지 — 우타다 히카루 노래를 틀어 주었어요", env: [148, 184, "white_redtape"] },
  { id: "11", x: 129, y: 446, w: 142, h: 101, r: 0.5,  alt: "写给Rumeg — Mikan 2026.8.24", env: [150, 119, "glassine_clover"] },
  { id: "05", x: 666, y: 215, w: 107, h: 113, r: 0.8,  alt: "손님이 그려 준 루멕 바 스케치" },
  { id: "09", x: 437, y: 454, w: 148, h: 100, r: 0.6,  alt: "TO 주인님 — 12/30 처음 방문", env: [160, 111, "kraft_twine"] },
  // 오른쪽 아래 = 루멕 도감 표지 (2026-11-28 사장님 "가장 오른쪽 아래 종이 그림 대신 소파 누르면 나오던 도감", 그 전 = 24 손님이 연필로 그린 루멕 실내 — 그림 파일은 남음)
  // 2026-11-28 사장님 "노트를 좀 더 키우거나 오른쪽으로" → 1.13배 + 오른쪽 벽 끝 쪽으로 (그 전 x 602 · y 480 · 148×197)
  { id: "album", x: 604, y: 481, w: 168, h: 224, r: -0.6, alt: "루멕 도감 열기", booth: "/images/album_cover2_s.webp" }, // 벽용 작은 표지 240px (2026-12-14 최적화, 760px 107KB → 15KB. 도감 열 때 큰 표지 = AlbumCover.tsx album_cover2.webp)
  { id: "20", x: 6,   y: 575, w: 162, h: 113, r: -0.2, alt: "To. Rumeg — 빨간 종이 RUMEG RECORDS 그림" },
  { id: "22", x: 173, y: 570, w: 95,  h: 135, r: -0.9, alt: "꽃병 펜 그림 @j_agatha_art" },
  { id: "10", x: 273, y: 594, w: 148, h: 100, r: -0.8, alt: "Dear Rumug — 핀란드·이탈리아 손님", env: [165, 115, "eucalyptus"] },
  { id: "06", x: 443, y: 570, w: 78,  h: 65,  r: -0.4, alt: "어쩌다 들리게 된 사람입니다", env: [112, 111, "bag_red"] },
  // ── 2쪽 (2026-12-14~) ── 지금은 두 장을 5mm 틈으로 나란히 벽 가운데(27 왼쪽 · 26 오른쪽, 26은 27 높이 가운데). 더 붙으면 1쪽처럼 5mm 틈으로 채우기
  //   27 = 사장님 "가로 사진인데 좀 크게" → 실제보다 크게. 같은 날 "너무 어두운 것 같아" → 밝은 사진으로 바꿈(v 2) + "사이즈 살짝 줄여" 330×247 → 290×218
  //   (그 전 = 27 x 172 · y 234 · 330×247, 26 x 507 · y 284 / 그 전 = 26 한 장만 x 340 · y 284)
  { id: "27", x: 192, y: 249, w: 290, h: 218, r: -0.3, alt: "손님이 펜으로 그린 루멕 바 안쪽 (2026.12.14)", page: 2, v: 2 },
  { id: "26", x: 487, y: 284, w: 100, h: 147, r: 0.4,  alt: "손님이 연필로 그린 카운터 뒤 사장님 (2026.12.14)", page: 2 },
];
export const WARM = ["/images/letters_flowers.webp"]; // 라운지에서 미리 받을 그림 (page.tsx warmScreen) = 창 바탕 꽃 사진 (Letters.module.css 와 같은 주소)
const PAGES = Math.max(...LETTERS.map((l) => l.page ?? 1)); // 쪽 수 (편지에 적힌 가장 큰 쪽)
const letterSrc = (l: Item, dir: "s" | "big") => `/images/letters/${dir}/${l.id}.webp${l.v ? `?v=${l.v}` : ""}`; // 그림 주소 (s = 벽용 작은 것, big = 크게 보기)
const envSrc = (name: string) => `/images/envelopes/${name}.webp`;
const envSmall = (name: string) => `/images/envelopes/s/${name}.webp`; // 벽에 붙은 봉투 = 절반 크기 (art/letters/thumbs.js, 2026-11-29 최적화)

// ── 봉투 열기 연출 ──
// 단계: 0 벽 자리 → 1 화면 가운데로 커짐 → 2 봉투가 살짝 흔들리고 편지가 봉투 뒤에서 위로 빠져나옴
//       → 3 편지가 화면 가득 커지고 봉투는 아래로 사라짐
// 닫을 땐 3 → 0 거꾸로. DUR[i] = i 단계로 바뀌는 데 걸리는 시간(ms)
const DUR = [0, 460, 520, 520];
const LAST = DUR.length - 1;

function OpenLetter({ item, from, closing, onFold, onDone }: {
  item: Item;
  from: { cx: number; cy: number; w: number }; // 벽에 붙은 봉투의 화면 위치(가운데)·너비
  closing: boolean;    // 뒤로가기로 닫힘
  onFold: () => void;  // ✕·바깥·Esc 로 닫기 시작
  onDone: () => void;
}) {
  const [p, setP] = useState(0);
  const [dir, setDir] = useState(1); // 1 = 여는 중, -1 = 닫는 중
  const [ew, eh, name] = item.env!;

  // 단계 자동 진행 (여는 중이면 끝까지, 닫는 중이면 0까지 갔다가 창 닫기)
  useEffect(() => {
    if (dir === 1) {
      if (p >= LAST) return;
      const t = setTimeout(() => setP(p + 1), p === 0 ? 30 : DUR[p]);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => (p === 0 ? onDone() : setP(p - 1)), DUR[p + 1]);
    return () => clearTimeout(t);
  }, [p, dir, onDone]);

  // 닫기 시작 (봉투 속으로 되돌아가는 연출). closing = 뒤로가기로 닫힐 때
  function fold() {
    if (dir === -1) return;
    setDir(-1);
    setP((v) => Math.max(0, v - 1));
  }
  function close() {
    if (dir === -1) return;
    fold();
    onFold(); // 쌓아 둔 기록 칸 빼기
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (closing) fold(); }, [closing]);

  // Esc 로 닫기
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // 크기 계산 (화면 크기 기준, px)
  //   폰(700px 이하)은 작게 (2026-12-02 사장님 "휴대폰에서 너무 꽉 차게 떠" — 봉투 화면 폭 82→66%, 편지 94→78% · 높이 88→70%)
  const vw = window.innerWidth, vh = window.innerHeight, narrow = vw <= 700;
  const Ew = Math.min(vw * (narrow ? 0.66 : 0.82), 460, (vh * 0.5 * ew) / eh), Eh = (Ew * eh) / ew; // 가운데 온 봉투
  const Lw = Math.min(vw * (narrow ? 0.78 : 0.94), (vh * (narrow ? 0.7 : 0.88) * item.w) / item.h), Lh = (Lw * item.h) / item.w; // 다 나온 편지
  const sIn = Math.min((Ew * 0.86) / Lw, (Eh * 0.84) / Lh); // 봉투 뒤에 숨어 있을 때 편지 크기 배율

  // 봉투+편지 무대: 0단계 = 벽 자리(위치·기울기·크기 그대로), 그다음 = 화면 가운데
  const stage: React.CSSProperties = {
    width: Ew, height: Eh, marginLeft: -Ew / 2, marginTop: -Eh / 2,
    transform: p === 0 ? `translate(${from.cx - vw / 2}px, ${from.cy - vh / 2}px) rotate(${item.r}deg) scale(${from.w / Ew})` : "none",
  };
  // 편지: 봉투 뒤(살짝 아래) → 위로 빠져나옴 → 화면 가운데 원래 크기 (봉투 앞으로)
  const letter: React.CSSProperties = {
    width: Lw, height: Lh, marginLeft: -Lw / 2, marginTop: -Lh / 2,
    zIndex: p === LAST ? 3 : 1,
    transform: p === LAST ? "none" : `translateY(${p === 2 ? -Eh * 0.62 : Eh * 0.04}px) scale(${sIn})`,
  };

  return (
    <div className={`${styles.openBg} ${p >= 1 ? styles.openBgOn : ""}`} onClick={close}>
      <div className={styles.openStage} style={stage}>
        <img className={`${styles.openLetter} ${p === LAST ? styles.openLetterShown : ""}`} style={letter}
          src={`/images/letters/big/${item.id}.webp`} alt={item.alt} draggable={false}
          onClick={(e) => e.stopPropagation()} /> {/* 편지 자체를 누를 땐 안 닫힘 */}
        {/* 봉투 사진: 2단계에서 한 번 흔들림, 마지막 단계에선 아래로 내려가며 사라짐 */}
        <img className={`${styles.openEnv} ${p === 2 && dir === 1 ? styles.wiggle : ""}`}
          style={{ backgroundImage: `url(${envSmall(name)})`, backgroundSize: "100% 100%", ...(p === LAST ? { transform: `translateY(${Eh * 0.7}px)`, opacity: 0 } : {}) }} /* 큰 사진 받는 동안 벽의 작은 사진을 바탕으로 (빈칸 안 보이게) */
          src={envSrc(name)} alt="" draggable={false} />
      </div>
      {p === LAST && dir === 1 && (
        <button type="button" className={shared.zoomClose} onClick={(e) => { e.stopPropagation(); close(); }} aria-label="닫기">✕</button>
      )}
    </div>
  );
}

export default function Letters({ onClose }: { onClose: () => void }) {
  // 루멕 도감 = 편지 벽 위에 덮어서 열림 (2026-11-28 사장님 "편지창 위에서 도감이 열리게") — 뒤로가기 기록 한 칸 letterBooth
  const [booth, setBooth] = useState(() => !!kept("letterBooth"));
  const onBooth = () => { if (push({ letterBooth: true, boothBase: depth(), boothCamera: undefined, albumOpen: undefined, albumPage: undefined, albumZoom: undefined })) setBooth(true); };
  // 도감 ✕ = 도감 안에서 몇 칸 들어갔어도(펼치기·크게 보기) 한 번에 편지 벽으로 (boothBase = 도감 열기 전 편지 벽의 칸, 2026-12-02)
  const closeBooth = () => { const base = history.state?.boothBase; travel(typeof base === "number" ? -(depth() - base) : -1); };
  const [zoom, setZoom] = useState<Item | null>(() => LETTERS.find((l) => !l.env && l.id === kept("letterOpen")) ?? null); // 크게 보는 그림 (null = 안 봄)
  const [opening, setOpening] = useState<{ item: Item; from: { cx: number; cy: number; w: number } } | null>(null); // 여는 봉투
  // 보고 있는 쪽 (2026-12-14). 지금 칸 메모(letterPage)에 적어 둠 → 새로고침해도 그 쪽. 쪽 넘기기는 뒤로가기 칸을 안 쌓음(← = 편지 창 닫기 그대로)
  const [page, setPage] = useState(() => kept<number>("letterPage") ?? 1);
  const goPage = (n: number) => { if (n !== page && swap({ letterPage: n })) setPage(n); };

  const boardRef = useRef<HTMLDivElement>(null);
  // 편지·그림 열기 = 뒤로가기 기록 한 칸 (lib/nav.ts)
  const [closing, setClosing] = useState(false); // 뒤로가기로 봉투를 닫는 중
  const closeZoom = () => { setZoom(null); if (history.state?.letterOpen) travel(-1); };
  const [sharp, setSharp] = useState<string | null>(null); // 큰 그림을 다 받은 그림 id (그 전엔 작은 그림을 바탕으로)

  // 벽에 붙은 자리를 재서 봉투 열기 시작
  function start(l: Item, el: HTMLElement) {
    new Image().src = `/images/letters/big/${l.id}.webp`; // 봉투 여는 동안 고화질 편지 미리 받기
    const r = el.getBoundingClientRect();
    setClosing(false);
    setOpening({ item: l, from: { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: el.offsetWidth } });
  }
  // 새로고침·앞으로가기: 열려 있던 봉투를 다시 엶
  function reopen() {
    const l = LETTERS.find((l) => l.env && l.id === history.state?.letterOpen);
    const el = l && boardRef.current?.querySelector<HTMLElement>(`[data-letter="${l.id}"]`); // 지금 쪽 벽에 붙은 봉투 (쪽이 생겨서 순서 말고 이름으로 찾음, 2026-12-14)
    if (l && el) start(l, el);
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(reopen, []);
  usePop(() => {
    setPage(history.state?.letterPage ?? 1);
    setBooth(!!history.state?.letterBooth);
    const id = history.state?.letterOpen;
    setZoom(LETTERS.find((l) => !l.env && l.id === id) ?? null);
    if (!id) setClosing(true); else if (!opening) reopen();
  });

  // Esc = 크게 보기 닫기 / 아무것도 안 열려 있으면 편지 창 닫기 (봉투는 OpenLetter, 도감은 PhotoBooth 안에서 따로)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (zoom) closeZoom();
      else if (!opening && !booth) goBack(onClose);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom, opening, booth, onClose]);

  const closeEnvelope = useCallback(() => setOpening(null), []); // 다 닫히면 창 없애기 (매번 새로 안 만들어서 타이머가 안 꼬이게)

  // 창 자리 = 라운지 편지 그림 기준 (2026-12-02 사장님 "옷 창처럼 편지 쪽에"): 가로 = 편지 그림 가운데, 창 위 끝 = 편지 그림 위 끝보다 조금 위 (같은 날 "위로 좀 더" 두 번 — 처음 = 편지 그림 가운데 높이 → 위 끝 → 위 끝 − 화면 8%)
  //   화면 밖으로는 안 나가게 12px 안쪽까지만 (옷 가게 팀 사진 창 RumegShop.tsx 와 같은 방식). 화면 크기가 바뀌면 다시. 편지 그림을 못 찾으면 화면 가운데
  const winRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const place = () => {
      const win = winRef.current, item = document.querySelector<HTMLElement>("[data-id=\"letters\"]");
      if (!win) return;
      if (!item) { win.style.left = win.style.top = ""; return; }
      const r = item.getBoundingClientRect(), w = win.offsetWidth, h = win.offsetHeight, m = 12;
      // 편지 그림 위 끝보다 화면 높이의 컴퓨터 8% · 폰(700px 이하) 20% 더 위로 (2026-12-02 사장님 "조금 더 올려줘" → "휴대폰 화면에서도 좀 올려줘", 그 전 = 둘 다 8%)
      const phone = matchMedia("(max-width: 700px)").matches, UP = phone ? 0.2 : 0.08;
      // 컴퓨터는 편지 그림 가운데보다 화면 폭 6% 오른쪽으로 (2026-12-02 사장님 "오른쪽으로 좀", 그 전 = 편지 그림 가운데 · 폰은 그대로)
      const RIGHT = phone ? 0 : 0.06;
      // 폰 = 가로 가운데 (2026-12-02 창 폭을 줄이니 편지 그림 쪽 왼쪽에 붙어서)
      win.style.left = `${Math.round(phone ? (window.innerWidth - w) / 2 : Math.min(Math.max(r.left + r.width / 2 - w / 2 + window.innerWidth * RIGHT, m), window.innerWidth - w - m))}px`;
      win.style.top = `${Math.round(Math.min(Math.max(r.top - window.innerHeight * UP, m), window.innerHeight - h - m))}px`;
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, []);

  function pick(l: Item, el: HTMLElement) {
    if (opening || !push({ letterOpen: l.id })) return;
    if (l.env) start(l, el); else setZoom(l); // 편지 = 봉투 열기, 그림 = 바로 크게 보기
  }

  return (
    // 라운지 위에 뜨는 창 (2026-12-02 사장님 "편지 누르면 편지 페이지도 창으로") — 뒤 라운지가 보임, 바깥 누르기·Esc = 닫기
    //   봉투 열기·크게 보기·도감은 창 밖(화면 전체)에 그대로 덮음. 그 전 = 화면 전체 (art/letters/Letters.fullscreen.*.backup.txt)
    <div className={styles.room} onClick={(e) => { if (e.target === e.currentTarget) goBack(onClose); }}>
      <div ref={winRef} className={styles.roomWin} role="dialog" aria-label="편지 모음">
        {/* 오른쪽 위 ✕ = 편지 창 닫기 (2026-12-02 사장님 "홈·뒤로가기 말고 X 만", 그 전 왼쪽 위 홈·←) */}
        <button type="button" className={styles.winX} onClick={() => goOut(onClose)} aria-label="닫기">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 L19 19 M19 5 L5 19" /></svg>
        </button>

        {/* 편지 벽: 위치는 벽 크기 대비 %로 → 화면 크기가 달라도 배치 그대로 */}
        {/* 편지 벽 위 작은 안내 문구 (2026-11-10 사장님 요청, 2026-12-03 영어 + 아래 화살표로 — 그 전 "봉투를 클릭하세요") */}
        <p className={styles.hint}>click the letters ↓</p>
        <div ref={boardRef} className={styles.board} style={{ aspectRatio: `${BOARD_W} / ${BOARD_H}` }}>
          {LETTERS.filter((l) => (l.page ?? 1) === page).map((l) => { /* 지금 쪽에 붙은 것만 */
            const [w, h] = l.env ?? [l.w, l.h]; // 편지는 봉투 크기로 붙음
            return (
              <button
                key={l.id}
                data-letter={l.id}
                type="button"
                className={`${styles.letter} ${l.env ? styles.envelope : ""} ${l.booth ? styles.notebook : ""}`}
                onClick={(e) => (l.booth ? onBooth() : pick(l, e.currentTarget))}
                onPointerEnter={l.booth ? () => { PhotoBooth.load().catch(() => {}); } : undefined} /* 수첩에 커서·손가락이 닿으면 도감 코드부터 받기 (2026-12-17 최적화) */
                aria-label={l.booth ? l.alt : l.env ? `편지 열기: ${l.alt}` : `${l.alt} 크게 보기`}
                style={{
                  left: `${(l.x / BOARD_W) * 100}%`,
                  top: `${(l.y / BOARD_H) * 100}%`,
                  width: `${(w / BOARD_W) * 100}%`,
                  aspectRatio: `${w} / ${h}`,
                  transform: `rotate(${l.r}deg)`,
                  visibility: opening?.item.id === l.id ? "hidden" : undefined, // 여는 동안 벽에서 떼어 낸 것처럼
                }}
              >
                <img src={l.booth ?? (l.env ? envSmall(l.env[2]) : letterSrc(l, "s"))} alt={l.env ? "" : l.alt} draggable={false} loading="lazy" />
              </button>
            );
          })}
        </div>
        {/* 쪽 넘기기 (2026-12-14 사장님 "편지도 1, 2, 3 이렇게 페이지 추가"): 벽 아래 여백에 작은 숫자. 지금 쪽 = 밝게 + 밑줄 */}
        {PAGES > 1 && (
          <nav className={styles.pages} aria-label="편지 쪽">
            {Array.from({ length: PAGES }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" className={n === page ? styles.pageOn : ""} onClick={() => goPage(n)}
                aria-label={`${n}쪽`} aria-current={n === page ? "page" : undefined}>{n}</button>
            ))}
          </nav>
        )}
      </div>

      {/* 루멕 도감·카메라 (편지 벽 위에 덮음). ← 로 닫으면 편지 벽 */}
      {booth && <PhotoBooth overlay onClose={closeBooth} />}

      {/* 봉투 열기 */}
      {opening && <OpenLetter item={opening.item} from={opening.from} closing={closing} onFold={() => { if (history.state?.letterOpen) travel(-1); }} onDone={closeEnvelope} />}

      {/* 그림 크게 보기 (도감 사진 크게 보기와 같은 모양): 어두운 바탕 아무 데나 누르거나 ✕·Esc로 닫기 */}
      {zoom && (
        <div className={shared.zoomBg} onClick={closeZoom}>
          {/* 고화질 그림(letters/big). 화면 안에 들어오는 가장 큰 크기 = 폭 94vw 와 높이 88vh 중 먼저 닿는 쪽 */}
          {/* 큰 그림 받는 동안 = 벽에서 이미 받은 작은 그림을 바탕으로 깔아 바로 보이게 (봉투 열기와 같은 방식, 2026-12-14 최적화 — 그 전 = 큰 그림이 올 때까지 빈 화면, 폰 4G 2.3초)
              다 받으면 바탕을 뺌 (찢긴 종이는 투명한 곳에 작은 그림이 비치면 안 돼서) */}
          <img key={zoom.id} className={styles.zoomImg} src={letterSrc(zoom, "big")} alt={zoom.alt} onLoad={() => setSharp(zoom.id)}
            style={{ width: window.innerWidth <= 700 ? `min(78vw, ${(70 * zoom.w) / zoom.h}vh)` : `min(94vw, ${(88 * zoom.w) / zoom.h}vh)`, aspectRatio: `${zoom.w} / ${zoom.h}`, /* 폰은 작게 (2026-12-02 "너무 꽉 차게", 그 전 94vw · 88vh) */
              ...(sharp === zoom.id ? {} : { backgroundImage: `url(${letterSrc(zoom, "s")})`, backgroundSize: "100% 100%" }) }}
            /> {/* 그림을 다시 눌러도 닫힘 (누르면 바탕으로 전해져 closeZoom, 2026-12-02 사장님 "사진을 다시 누르면 접어지게". 그 전 = 그림은 눌러도 안 닫힘) */}
          <button type="button" className={shared.zoomClose} onClick={(e) => { e.stopPropagation(); closeZoom(); }} aria-label="닫기">✕</button>
        </div>
      )}
    </div>
  );
}
