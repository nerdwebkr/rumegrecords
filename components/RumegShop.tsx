"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { keep, kept } from "@/lib/keep";
import { goBack, goHome, goOut, push, usePop } from "@/lib/nav";
import NavButtons from "./NavButtons";
import { editLatin } from "./fonts";
import { titleFont } from "./titleFont";
import { PRODUCTS, MAX_QTY, won, soldOut, maxQty, type Product, type CartLine } from "@/lib/shop";
import styles from "./RumegShop.module.css";

// ── 루멕 옷 가게 (라운지 옷 그림 누르면 열림, 2026-11-18, hash #shop) ──
// 화면 순서 (2026-12-02 사장님): 라운지 위 팀 사진 창(photo) → 사진 누르면 경기장 페이지(team, 잔디 + 루멕 로고 + 반팔 11벌)
//   → 반팔 누르면 같은 페이지에서 경기장이 왼쪽으로 비켜나고 오른쪽에 상품 정보 칸이 들어옴(detail: 옷 사진 · 이름 · 가격 · 설명 · 사이즈 · 개수 · 카트 담기)
//   → 카트(cart) → 주문서(order) → 완료(done)
//   한 단계 들어갈 때마다 뒤로가기 기록을 한 칸 쌓음 → 폰 뒤로가기·← = 한 단계 뒤로 (정보 칸이 열려 있으면 ← = 칸 닫기)
// 그 전 (같은 날): 포메이션 카드 페이지 (art/shop/RumegShop.team.*) → 주머니에서 튀어나오는 아이폰 (art/shop/RumegShop.iphone.*) — 사장님 "휴대폰 하지 말자"
//   → 상세 = 따로 넘어가는 전체 페이지 (art/shop/RumegShop.detailpage.*) — 사장님 "페이지 옮기지 말고 경기장 왼쪽 · 정보 오른쪽"
// 결제 없음: 주문서를 쓰면 /api/order 가 사장님 이메일로 주문 내용을 보냄
// 제품 목록·가격 = lib/shop.ts

type View = "photo" | "team" | "detail" | "cart" | "order" | "done";
const VIEWS: View[] = ["photo", "team", "detail", "cart", "order", "done"];
const asView = (v: unknown): View => (VIEWS.includes(v as View) ? (v as View) : "photo"); // 예전 단계 이름(phone 등)이 기억돼 있으면 첫 창으로

// 첫 창 팀 사진. 사진 파일을 public/images/shop/ 에 넣고 주소를 적으면 바뀜, 비워 두면 "TEAM PHOTO COMING SOON" 자리
//   ⚠ 실제 축구 선수 등 남의 얼굴이 나오는 사진은 넣지 않기 (초상권)
const TEAM_PHOTO = "/images/shop/team.webp"; // 2026-12-02 사장님 팀 사진에 11명 얼굴을 사장님 셀카로 바꿈 (art/shop/team_face.js)

export const WARM = [TEAM_PHOTO]; // 라운지에서 미리 받을 그림 (page.tsx warmScreen)

const CART_KEY = "rumegCart"; // 카트를 브라우저에 기억하는 키 (새로고침해도 카트 그대로)

// 임시 그림: 반팔 (사진 오기 전까지)
function TeeDrawing({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 200 200" className={styles.art} aria-hidden="true">
      <path d="M70 30 L50 38 L18 62 L34 92 L52 82 L52 176 L148 176 L148 82 L166 92 L182 62 L150 38 L130 30 Q100 52 70 30 Z"
        fill={color} stroke="#333" strokeWidth="2.5" strokeLinejoin="round" />
      <text x="100" y="92" textAnchor="middle" fontSize="13" fontWeight="700" letterSpacing="2"
        fill={color === "#2a2a2a" ? "#eee" : "#333"}>RUMEG</text>
    </svg>
  );
}

// 옷 사진 (없으면 임시 그림)
function Front({ item }: { item: Product }) {
  return item.front
    ? <img src={item.front} alt={item.name} className={styles.art} draggable={false} />
    : <TeeDrawing color={item.color} />;
}

// ── 경기장 페이지 (2026-12-02 사장님 레퍼런스 = 축구팀 포메이션 그림: 초록 잔디 + 가운데 팀 로고 흐리게 + 유니폼 11벌) ──
// 로고 = 루멕 로고 흐리게, 유니폼 = 루멕 반팔 사진(3종을 11자리에 섞어서, 열 때마다 다르게). 반팔 누르면 그 반팔 상세 페이지
// 11자리 (경기장 안 %: 가운데 가로·세로) — 레퍼런스처럼 위 = 골키퍼, 수비 4, 수비형 미드 1, 미드 2, 공격형 미드 1, 공격 2
const SLOTS: [number, number][] = [
  [50, 8],
  [13, 24], [36, 24], [64, 24], [87, 24],
  [50, 38],
  [24, 49], [76, 49],
  [50, 60],
  [31, 70], [69, 70],
];
const LOGO = "/images/logo.webp?v=1"; // 루멕 로고 (BarMenu.tsx 와 같은 그림)

// 경기장 선 (흰 선, 가로 64 · 세로 100 판) — 바깥 선 · 가운데 줄 · 가운데 원 · 양쪽 골대 상자
function Pitch() {
  return (
    <svg className={styles.pitchLines} viewBox="0 0 64 100" preserveAspectRatio="none" aria-hidden="true">
      <rect x="2" y="1.5" width="60" height="97" />
      <line x1="2" y1="50" x2="62" y2="50" />
      <ellipse cx="32" cy="50" rx="9" ry="5.8" />
      <rect x="14" y="1.5" width="36" height="13.5" /><rect x="23" y="1.5" width="18" height="5" />
      <path d="M26 15 A6 4 0 0 0 38 15" />
      <rect x="14" y="85" width="36" height="13.5" /><rect x="23" y="93.5" width="18" height="5" />
      <path d="M26 85 A6 4 0 0 1 38 85" />
    </svg>
  );
}

// 반팔 3종을 11자리에 섞기: 3종이 거의 같은 수(3~4벌)로 나오게 섞은 뒤 11개
function makeLineup(n: number) {
  const a = Array.from({ length: Math.ceil(11 / n) * n }, (_, i) => i % n);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, 11);
}

// 브라우저에 기억해 둔 카트 불러오기 (지금 목록에 없는 제품·사이즈·품절된 사이즈는 버림, 남은 개수보다 많으면 남은 개수로 줄임)
function readCart(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((l) => {
      const p = PRODUCTS.find((x) => x.id === l?.id);
      return p && p.sizes.includes(l.size) && !soldOut(p, l.size) && Number.isInteger(l.qty) && l.qty >= 1 && l.qty <= MAX_QTY;
    }).map((l) => ({ ...l, qty: Math.min(l.qty, maxQty(PRODUCTS.find((x) => x.id === l.id)!, l.size)) }));
  } catch { return []; }
}

export default function RumegShop({ onClose }: { onClose: () => void }) {
  const n = PRODUCTS.length;
  const [view, setView] = useState<View>(() => asView(kept("shopView")));   // 새로고침해도 보던 단계 그대로
  const [cur, setCur] = useState(() => { const i = kept<number>("shopItem"); return typeof i === "number" && i < n ? i : 0; }); // 상세에서 보는 반팔
  const [lineup] = useState(() => makeLineup(n)); // 경기장 11자리 반팔 (열 때마다 섞임)
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartReady, setCartReady] = useState(false); // 기억해 둔 카트를 다 불러왔는지 (불러오기 전에 빈 카트로 덮어쓰지 않게)
  const [size, setSize] = useState<string | null>(null); // 상세: 고른 사이즈
  const [qty, setQty] = useState(1);                     // 상세: 개수
  const [warn, setWarn] = useState("");                  // 상세: "사이즈를 골라 주세요"
  const [toast, setToast] = useState(false);             // "카트에 담았어요"
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const photoRef = useRef<HTMLDivElement>(null);

  // ── 화면 단계 이동 (뒤로가기 기록과 맞춤, lib/nav.ts) ── 들어갈 때마다 한 칸 쌓음
  function openView(v: View, extra: Record<string, unknown> = {}) {
    if (push({ shopView: v, ...extra })) setView(v);
  }
  const backToShop = () => goHome(() => setView("photo")); // 가게 첫 화면으로 한 번에 (주문 완료 뒤)
  usePop(() => {
    setView(asView(history.state?.shopView));
    const i = history.state?.shopItem;
    if (typeof i === "number" && i < n) setCur(i);
  });

  // 카트: 처음에 불러오고, 바뀔 때마다 기억
  useEffect(() => { setCart(readCart()); setCartReady(true); }, []);
  useEffect(() => {
    if (!cartReady) return;
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch {}
  }, [cart, cartReady]);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const p = PRODUCTS[cur];
  const cartCount = cart.reduce((s, l) => s + l.qty, 0);
  const cartTotal = cart.reduce((s, l) => s + (PRODUCTS.find((x) => x.id === l.id)?.price ?? 0) * l.qty, 0);
  // 상세: 고른 사이즈를 더 담을 수 있는 개수 = 남은 개수 − 이미 카트에 담은 개수 (사이즈 안 골랐으면 MAX_QTY)
  const inCart = size ? cart.find((l) => l.id === p.id && l.size === size)?.qty ?? 0 : 0;
  const left = size ? maxQty(p, size) - inCart : MAX_QTY;

  // 경기장에서 반팔 누르면 → 오른쪽 정보 칸에 그 반팔 (사이즈·개수는 새로)
  //   칸이 이미 열려 있으면 내용만 바꿈 (뒤로가기 기록은 안 쌓고 지금 칸의 반팔 번호만 고침 → ← 한 번 = 칸 닫기)
  function openDetail(i: number) {
    setCur(i); setSize(null); setQty(1); setWarn(""); setToast(false);
    if (view === "detail") keep({ shopItem: i });
    else openView("detail", { shopItem: i });
  }

  // 카트에 담기 (같은 제품·같은 사이즈가 있으면 개수만 더함)
  function addToCart() {
    if (!size) return setWarn("사이즈를 골라 주세요");
    if (qty > left) return setWarn(`남은 개수는 ${maxQty(p, size)}개예요${inCart ? ` (카트에 ${inCart}개 담겨 있어요)` : ""}`); // 남은 개수까지만 (2026-12-04)
    setCart((c) => {
      const i = c.findIndex((l) => l.id === p.id && l.size === size);
      if (i < 0) return [...c, { id: p.id, size, qty }];
      return c.map((l, j) => (j === i ? { ...l, qty: Math.min(maxQty(p, size), l.qty + qty) } : l));
    });
    setToast(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(false), 2200);
  }

  // 카트 한 줄 개수 바꾸기 / 빼기 (+ 는 남은 개수까지만)
  const lineMax = (l: CartLine) => { const x = PRODUCTS.find((y) => y.id === l.id); return x ? maxQty(x, l.size) : 1; };
  const changeQty = (i: number, d: number) =>
    setCart((c) => c.map((l, j) => (j === i ? { ...l, qty: Math.max(1, Math.min(lineMax(l), l.qty + d)) } : l)));
  const removeLine = (i: number) => setCart((c) => c.filter((_, j) => j !== i));

  // Esc = 사진 창 닫기
  const popup = view === "photo";
  useEffect(() => {
    if (!popup) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") goBack(onClose); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [popup, onClose]);

  // 팀 사진 창 자리 = 라운지 옷 그림 기준: 가로 = 옷 그림 가운데, 창 위 끝 = 옷 그림 가운데 높이 (2026-12-02 사장님 "여기가 딱 좋아, 고정")
  //   화면 밖으로는 안 나가게 12px 안쪽까지만. 화면 크기가 바뀌면 다시
  useLayoutEffect(() => {
    if (!popup) return;
    const place = () => {
      const win = photoRef.current, shirt = document.querySelector<HTMLElement>("[data-id=\"shirt\"]");
      if (!win) return;
      if (!shirt) { win.style.left = win.style.top = ""; return; } // 옷 그림이 없으면 화면 가운데
      const r = shirt.getBoundingClientRect(), w = win.offsetWidth, h = win.offsetHeight, m = 12;
      win.style.left = `${Math.round(Math.min(Math.max(r.left + r.width / 2 - w / 2, m), window.innerWidth - w - m))}px`;
      // 폰(600px 이하)은 화면 높이의 20% 더 위로 (2026-12-02 사장님 "휴대폰에서 좀 더 올려줘", 그 전 = 컴퓨터와 같게 옷 그림 가운데 높이, art/shop/RumegShop.phone_mid.tsx.backup.txt)
      const UP = matchMedia("(max-width: 600px)").matches ? window.innerHeight * 0.2 : 0;
      win.style.top = `${Math.round(Math.min(Math.max(r.top + r.height / 2 - UP, m), window.innerHeight - h - m))}px`;
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [popup]);

  if (popup) {
    return (
      <div className={`${styles.popBg} ${editLatin.variable}`} onClick={() => goOut(onClose)}>
        {/* 팀 사진 창 = 사진 한 장만 (테두리·바탕 없이 모서리 직각). 닫기 = ✕·바깥·Esc·폰 뒤로가기. 사진 누르면 경기장 페이지 */}
        <div ref={photoRef} className={styles.photoWin} role="dialog" aria-label="RUMEG SHOP" onClick={(e) => e.stopPropagation()}>
          <button type="button" className={styles.teamPhoto} onClick={() => openView("team")} aria-label="팀 사진 — 눌러서 가게 보기">
            {TEAM_PHOTO ? <img src={TEAM_PHOTO} alt="루멕 팀 사진" draggable={false} />
              : <span className={styles.teamPhotoSoon}><b>RUMEG SHOP</b><span>TEAM PHOTO COMING SOON</span></span>}
          </button>
          {/* 사진 왼쪽 아래 "buy the clothes →" (얇은 글씨, 2026-12-02 사장님 — 그 전 "click the photo →") = 나타났다 사라졌다 — 사진을 누르게 유도 */}
          <button type="button" className={styles.clickPhoto} onClick={() => openView("team")} tabIndex={-1} aria-hidden="true">buy the clothes →</button>
          {/* 오른쪽 위 ✕ = 창 닫기 */}
          <button type="button" className={styles.photoX} onClick={() => goOut(onClose)} aria-label="닫기">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 L19 19 M19 5 L5 19" /></svg>
          </button>
        </div>

      </div>
    );
  }

  const onPitch = view === "team" || view === "detail"; // 경기장 페이지 (detail = 경기장 + 오른쪽 정보 칸)
  return (
    <div className={`${styles.screen} ${onPitch ? styles.screenTeam : ""} ${view === "detail" ? styles.screenInfo : ""} ${editLatin.variable}`}>
      {/* ← = 바로 전 단계 / 홈 = 가게 첫 화면(팀 사진), 거기서 또 누르면 라운지로 */}
      <NavButtons className={`${styles.back} ${onPitch ? styles.backLight : ""}`} onExit={onClose} />

      {/* 오른쪽 위 손그림 카트 (담은 게 있으면 개수). 왼쪽 "going to shop →" 깜빡 글씨는 뺌 (2026-12-02 사장님) */}
      {onPitch && (
        <>
          <button type="button" className={`${styles.cartBtn} ${styles.cartLight}`} onClick={() => openView("cart")} aria-label={`카트 (${cartCount}개)`}>
            <svg viewBox="0 0 48 40" aria-hidden="true">
              <path d="M2.6 6.9 C5 6.3 7.5 6.6 9.5 7.5 L13.3 25.7 C20.5 26.3 28.4 25.9 35.8 25.3" />
              <path d="M10.4 11.7 C20.2 11.2 31.1 11.9 42 11.2 C40.8 15.7 39.5 19.5 38 22.5 C30 23 21.1 23.2 12.6 22.9" />
              <path d="M18.6 12.1 L19.5 22.9 M26.3 11.9 L26.8 23.1 M33.9 11.7 L32.9 22.7 M11.4 17.3 C21 16.9 31 17.5 40.3 17" />
              <path d="M16.6 29.4 C18.5 29.3 19.4 30.9 19.2 32.3 C18.9 34 17.2 34.8 15.8 34.3 C14.3 33.8 13.7 32 14.4 30.8 C14.8 30 15.6 29.5 16.6 29.4 Z" />
              <path d="M32.4 29 C34.3 29 35.2 30.6 35 32 C34.7 33.7 33 34.5 31.6 34 C30.1 33.5 29.5 31.7 30.2 30.5 C30.6 29.6 31.4 29.1 32.4 29 Z" />
            </svg>
            {cartCount > 0 && <span className={styles.cartNum}>{cartCount}</span>}
          </button>
        </>
      )}

      {/* ── 경기장: 잔디 + 흰 선 + 가운데 루멕 로고(흐리게) + 반팔 11벌 (누르면 오른쪽 정보 칸) ──
          team·detail 둘 다 같은 경기장을 그대로 둠 → 칸이 열리고 닫힐 때 경기장이 미끄러지듯 왼쪽·가운데로 움직임 */}
      {onPitch && (
        <div className={`${styles.teamPage} ${view === "detail" ? styles.teamAside : ""}`}>
          {/* 경기장 위 제목 (2026-12-02 사장님 레퍼런스 = 축구 "25/26 XI" 그림): 작은 줄 RUMEG 25/26 Summer + 큰 줄 CLOTHES XI
              (2026-12-04 사장님 "25/26 옆에 Summer, STARTING 대신 CLOTHES", 그 전 = RUMEG 25/26 · STARTING XI) */}
          <h1 className={styles.xiTitle}><span>RUMEG 25/26 Summer</span><b className={titleFont.className}>CLOTHES XI</b></h1>
          <div className={styles.pitch}>
            <Pitch />
            <img className={styles.pitchLogo} src={LOGO} alt="" draggable={false} />
            {SLOTS.map(([x, y], k) => {
              const it = PRODUCTS[lineup[k]];
              return (
                <button key={k} type="button" className={styles.kit} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${k * 40}ms` }}
                  onClick={() => openDetail(lineup[k])} aria-label={`${it.name} 자세히 보기`} title={it.name}>
                  <Front item={it} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 정보 칸 (2026-12-02 사장님 "페이지 옮기지 말고 경기장은 왼쪽으로, 오른쪽에 상품 정보"):
          컴퓨터 = 오른쪽에서 밀려 들어오는 세로 칸 / 폰 = 화면 가운데 뜨는 창 (뒤 어둡게, 바깥·✕ = 닫기, 2026-12-02 사장님). 옷 사진 · 이름 · 가격 · 설명 · 사이즈 · 개수 · 카트 담기
          닫혀 있을 땐 화면 밖에 숨겨 두고 눌리지 않게(inert) — 닫히는 동안에도 내용이 보이게 늘 그려 둠 ── */}
      {onPitch && <div className={`${styles.infoBg} ${view === "detail" ? styles.infoBgOn : ""}`} onClick={() => goBack(onClose)} aria-hidden="true" />}
      {onPitch && (
        <aside className={`${styles.info} ${view === "detail" ? styles.infoOpen : ""}`} inert={view !== "detail"} aria-label="상품 정보">
          {/* 폰 창 오른쪽 위 ✕ = 창 닫기 (컴퓨터에선 안 보임, ← 로 닫음) */}
          <button type="button" className={styles.infoX} onClick={() => goBack(onClose)} aria-label="닫기">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 L19 19 M19 5 L5 19" /></svg>
          </button>
          {/* 칸 안에서 내용만 위아래로 스크롤 (아래 "담았어요" 알림은 칸 바닥에 고정) */}
          <div className={styles.infoScroll}>
            <div className={styles.detailArt}><Front item={p} /></div>
            <div className={styles.detailInfo}>
              <p className={styles.small}>RUMEG RECORDS · TEE</p>
              <h1 className={styles.title}>{p.name}</h1>
              <p className={styles.price}>{won(p.price)}</p>
              <p className={styles.desc}>{p.desc}</p>
              <p className={styles.label}>SIZE</p>
              <div className={styles.methods}>
                {p.sizes.map((sz) => {
                  const out = soldOut(p, sz); // 품절 = 글자에 줄 긋고 못 누름 (2026-12-04 사장님)
                  return <button key={sz} type="button" className={`${styles.sizeBtn} ${size === sz ? styles.sizeOn : ""} ${out ? styles.sizeOut : ""}`} disabled={out} aria-label={out ? `${sz} 품절` : undefined} onClick={() => { setSize(sz); setWarn(""); setQty((q) => Math.max(1, Math.min(q, maxQty(p, sz) - (cart.find((l) => l.id === p.id && l.size === sz)?.qty ?? 0)))); }}>{sz}</button>;
                })}
              </div>
              <p className={styles.label}>QTY</p>
              <div className={styles.qty}>
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="하나 빼기">−</button>
                <span>{qty}</span>
                <button type="button" onClick={() => setQty((q) => Math.min(Math.max(1, left), q + 1))} disabled={qty >= left} aria-label="하나 더하기">+</button>
              </div>
              <button type="button" className={styles.mainBtn} onClick={addToCart}>ADD TO CART · {won(p.price * qty)}</button>
              {warn && <p className={styles.warn}>{warn}</p>}
              {p.details.length > 0 && <ul className={styles.details}>{p.details.map((d) => <li key={d}>{d}</li>)}</ul>} {/* 정보 줄이 없으면 위 선까지 안 보임 (2026-12-04) */}
            </div>
          </div>
          {/* "카트에 담았어요" = 정보 칸 아래 가운데 */}
          {toast && (
            <div className={styles.toast}>
              카트에 담았어요
              <button type="button" onClick={() => { setToast(false); openView("cart"); }}>카트 보기 →</button>
            </div>
          )}
        </aside>
      )}

      {/* ── 카트 ── */}
      {view === "cart" && (
        <div className={styles.page}>
          <div className={styles.panel}>
            <h1 className={styles.title}>CART</h1>
            {cart.length === 0 ? (
              <>
                <p className={styles.empty}>카트가 비어 있어요</p>
                <button type="button" className={styles.subBtn} onClick={() => goBack(onClose)}>쇼핑 계속하기</button>
              </>
            ) : (
              <>
                <ul className={styles.lines}>
                  {cart.map((l, i) => {
                    const item = PRODUCTS.find((x) => x.id === l.id)!;
                    return (
                      <li key={`${l.id}-${l.size}`} className={styles.line}>
                        <div className={styles.lineThumb}><Front item={item} /></div>
                        <div className={styles.lineText}>
                          <strong>{item.name}</strong>
                          <span>SIZE {l.size}</span>
                          <div className={styles.qty}>
                            <button type="button" onClick={() => changeQty(i, -1)} aria-label="하나 빼기">−</button>
                            <span>{l.qty}</span>
                            <button type="button" onClick={() => changeQty(i, 1)} disabled={l.qty >= lineMax(l)} aria-label="하나 더하기">+</button>
                          </div>
                        </div>
                        <div className={styles.lineRight}>
                          <span>{won(item.price * l.qty)}</span>
                          <button type="button" className={styles.remove} onClick={() => removeLine(i)} aria-label="빼기">✕</button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <div className={styles.total}><span>합계</span><strong>{won(cartTotal)}</strong></div>
                <button type="button" className={styles.mainBtn} onClick={() => openView("order")}>구매하기</button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── 주문서 ── */}
      {view === "order" && (
        <OrderForm cart={cart} total={cartTotal}
          onDone={() => {
            setCart([]);
            history.replaceState({ ...history.state, shopView: "done" }, "", location.href); // 뒤로가기로 주문서에 다시 안 오게
            setView("done");
          }} />
      )}

      {/* ── 주문 완료 ── */}
      {view === "done" && (
        <div className={styles.page}>
          <div className={`${styles.panel} ${styles.doneBox}`}>
            <h1 className={styles.title}>THANK YOU</h1>
            <p className={styles.desc}>주문서가 루멕에 전달됐어요.<br />적어 주신 연락처로 사장님이 입금·받는 방법을 안내드릴게요.</p>
            <button type="button" className={styles.mainBtn} onClick={backToShop}>가게로 돌아가기</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── 주문서: 손님 정보 쓰고 "주문 완료" → /api/order → 사장님 메일 ──
function OrderForm({ cart, total, onDone }: { cart: CartLine[]; total: number; onDone: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState<"pickup" | "delivery">("pickup");
  const [address, setAddress] = useState("");
  const [memo, setMemo] = useState("");
  const [website, setWebsite] = useState(""); // 로봇 걸러내기용 숨은 칸 (사람은 안 보임)
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    setSending(true); setError("");
    try {
      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: cart, name, phone, method, address, memo, website }),
      });
      const data = await res.json();
      if (data.success) onDone();
      else setError(data.message || "주문을 보내지 못했어요");
    } catch {
      setError("인터넷 연결을 확인해 주세요");
    }
    setSending(false);
  }

  return (
    <div className={styles.page}>
      <form className={styles.panel} onSubmit={submit}>
        <h1 className={styles.title}>ORDER</h1>

        {/* 주문 내용 요약 */}
        <ul className={styles.summary}>
          {cart.map((l) => {
            const item = PRODUCTS.find((x) => x.id === l.id)!;
            return <li key={`${l.id}-${l.size}`}><span>{item.name} · {l.size} · {l.qty}개</span><span>{won(item.price * l.qty)}</span></li>;
          })}
        </ul>
        <div className={styles.total}><span>합계</span><strong>{won(total)}</strong></div>

        <label className={styles.field}>
          <span>이름</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} required autoComplete="name" />
        </label>
        <label className={styles.field}>
          <span>연락처</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} required
            inputMode="tel" autoComplete="tel" placeholder="010-0000-0000" />
        </label>

        <div className={styles.field}>
          <span>받는 방법</span>
          <div className={styles.methods}>
            <button type="button" className={`${styles.sizeBtn} ${method === "pickup" ? styles.sizeOn : ""}`}
              onClick={() => setMethod("pickup")}>매장에서 받기</button>
            <button type="button" className={`${styles.sizeBtn} ${method === "delivery" ? styles.sizeOn : ""}`}
              onClick={() => setMethod("delivery")}>택배</button>
          </div>
        </div>
        {method === "delivery" && (
          <label className={styles.field}>
            <span>주소</span>
            <input value={address} onChange={(e) => setAddress(e.target.value)} maxLength={200} required autoComplete="street-address" />
          </label>
        )}
        <label className={styles.field}>
          <span>요청사항 (선택)</span>
          <textarea value={memo} onChange={(e) => setMemo(e.target.value)} maxLength={300} rows={3} />
        </label>

        {/* 로봇 걸러내기: 화면 밖으로 숨긴 칸. 사람은 못 보니 비어 있고, 로봇은 채움 */}
        <input className={styles.trap} value={website} onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1} autoComplete="off" aria-hidden="true" />

        <p className={styles.note}>온라인 결제는 없어요. 주문서를 보내면 사장님이 연락드려 입금·받는 방법을 안내해요.</p>
        <button type="submit" className={styles.mainBtn} disabled={sending}>{sending ? "보내는 중…" : "주문 완료"}</button>
        {error && <p className={styles.warn}>{error}</p>}
      </form>
    </div>
  );
}
