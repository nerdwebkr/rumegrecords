"use client";

import { useEffect, useRef, useState } from "react";
import { keep, kept } from "@/lib/keep";
import { push, travel, usePop } from "@/lib/nav";
import { uiFont, titleFont } from "./fonts";
import AlbumCover from "./AlbumCover";
import shared from "./PhotoBooth.module.css";
import styles from "./PhotoAlbum.module.css";

type Photo = { id: number; url: string; message: string | null; slot: number; created_at: string };

const PER_PAGE = 4;   // 한 페이지 4칸 (2×2)
const MIN_PAGES = 25; // 기본 25페이지 = 100칸 (2026-11-29 사장님 "최소 100번까지", 그 전 10페이지 = 40칸). 다 차면 자동으로 늘어남

const ADMIN_STORAGE = "rumegAdmin";   // 관리자 비번을 저장하는 localStorage 키 (방명록과 같음)
const MINE_STORAGE = "rumegMyPhotos"; // 내가 등록한 사진의 비밀 번호표 { 사진id: 번호표 } (이 브라우저에만)

// 내 사진 번호표 읽기·쓰기 (저장 못 하는 브라우저도 있어서 try). 카메라 화면(등록할 때)도 같이 씀
export function readMine(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(MINE_STORAGE) || "{}"); } catch { return {}; }
}
export function writeMine(mine: Record<string, string>) {
  try { localStorage.setItem(MINE_STORAGE, JSON.stringify(mine)); } catch {}
}

const FLIP_MS = 700; // 페이지 넘기는 시간
const COVER_MS = 750; // 표지 넘기는 시간 (2026-12-02 사장님 "수첩도 다음 페이지로 넘어가는 애니메이션으로")

// 페이지 넘길 때 쓰는 자리 정보 (넘기기 시작할 때 화면에서 잼, px)
type Box = { l: number; t: number; w: number; h: number };
type Flip = { dir: 1 | -1; to: number; slots: Box[]; pad: string; W: number; H: number; bgW: number };

const no = (slot: number) => `No.${String(slot).padStart(3, "0")}`; // 7 → "No.007"

// ── 루멕 도감: 손님 폴라로이드를 카드 바인더처럼 모아 둠 (소파 누르면 처음 뜨는 화면) ──
// 덮인 표지 → 누르면 펼쳐짐 (컴퓨터 = 양쪽 두 페이지, 폰 = 한 페이지씩) → 사진 누르면 크게 보기
// newSlot: 방금 등록한 번호가 있으면 펼친 채로 그 페이지에서 시작 + 그 칸 반짝
// 도감 오른쪽 위 모서리 ✕ (표지·펼친 도감 공용)
function CloseX({ onClose }: { onClose: () => void }) {
  return (
    <button type="button" className={styles.closeX} onClick={onClose} aria-label="도감 닫기">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18" /></svg>
    </button>
  );
}

export default function PhotoAlbum({ newSlot, onCamera, onClose, overlay = false }: {
  overlay?: boolean;    // 편지 벽 위에 덮어 열림 → 바탕 반투명 (2026-11-28)
  newSlot: number | null;
  onCamera: (slot: number) => void; // 빈 칸 + → 그 번호로 사진 찍으러 가기
  onClose: () => void;  // 라운지로 나가기
}) {
  const [photos, setPhotos] = useState<Photo[] | null>(null);   // null = 불러오는 중
  const [open, setOpen] = useState(() => newSlot !== null || !!kept("albumOpen"));           // 도감 펼쳤는지
  const [page, setPage] = useState(() => (newSlot ? Math.floor((newSlot - 1) / PER_PAGE) : kept<number>("albumPage") ?? 0)); // 보고 있는 (왼쪽) 페이지, 0부터
  const [wide, setWide] = useState(false);                      // 컴퓨터 화면이면 양쪽 두 페이지
  const [admin, setAdmin] = useState(false);                    // 관리자 모드 여부
  const [mine, setMine] = useState<Record<string, string>>({}); // 내가 등록한 사진 번호표
  const [clicks, setClicks] = useState(0);                      // 제목 클릭 횟수
  const [zoom, setZoom] = useState<Photo | null>(null);         // 크게 보는 사진 (null = 안 봄)
  const [flip, setFlip] = useState<Flip | null>(null);          // 넘기는 중인 페이지 (null = 안 넘김)
  const [coverTurn, setCoverTurn] = useState(false);           // 표지 넘기는 중
  const [found, setFound] = useState<number | null>(null);      // 번호 찾기로 찾은 칸 (반짝)
  const [query, setQuery] = useState("");                       // 번호 찾기 칸에 친 글자
  const [miss, setMiss] = useState(false);                      // 없는 번호를 찾음 (잠깐 안내)
  const binderRef = useRef<HTMLDivElement>(null);
  const [lastZoom] = useState(() => kept<number>("albumZoom")); // 새로고침 전에 크게 보던 사진 번호
  useEffect(() => { if (history.state?.albumOpen) keep({ albumPage: page }); }, [page]); // 새로고침해도 펼친 쪽 그대로

  // 도감 펼치기·크게 보기 = 뒤로가기 기록 한 칸씩 (lib/nav.ts). 페이지 넘기기는 안 쌓음
  //   표지 누르면 = 페이지 넘기듯 표지가 왼쪽(책등)을 축으로 넘어가며 밑의 종이가 드러난 뒤 펼친 도감 (2026-12-02 사장님, 그 전 = 바로 펼친 도감)
  function openAlbum() {
    if (coverTurn) return;
    const show = () => { setCoverTurn(false); if (push({ albumOpen: true, albumPage: page })) setOpen(true); };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return show();
    setCoverTurn(true);
    window.setTimeout(show, COVER_MS);
  }
  function openZoom(p: Photo) {
    if (push({ albumZoom: p.slot })) setZoom(p);
  }
  function closeZoom() {
    setZoom(null);
    if (history.state?.albumZoom) travel(-1);
  }
  usePop(() => {
    const st = history.state;
    setOpen(!!st?.albumOpen);
    if (st?.albumOpen && typeof st.albumPage === "number") setPage(st.albumPage);
    setZoom((photos ?? []).find((p) => p.slot === st?.albumZoom) ?? null);
  });

  // 처음 열릴 때: 사진 불러오기 + 관리자 모드·내 사진 번호표 + 화면 너비 확인
  useEffect(() => {
    load();
    try { setAdmin(!!localStorage.getItem(ADMIN_STORAGE)); } catch {}
    setMine(readMine());
    const mq = window.matchMedia("(min-width: 760px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  async function load() {
    try {
      const res = await fetch("/api/photos");
      const data = await res.json();
      const list: Photo[] = data.success ? data.photos : [];
      setPhotos(list);
      if (photos === null && lastZoom && newSlot === null) setZoom(list.find((p) => p.slot === lastZoom) ?? null);
    } catch {
      setPhotos([]);
    }
  }

  // ── 페이지 계산 ──
  const bySlot = new Map((photos ?? []).map((p) => [p.slot, p]));
  const maxSlot = Math.max(0, ...(photos ?? []).map((p) => p.slot));
  const totalPages = Math.max(MIN_PAGES, Math.ceil((maxSlot + 1) / PER_PAGE)); // 꽉 차면 다음 빈 페이지가 생김
  const step = wide ? 2 : 1;                       // 한 번에 넘기는 페이지 수
  const first = wide ? page - (page % 2) : page;   // 지금 보이는 첫 페이지 (컴퓨터는 짝수 페이지부터)
  const canPrev = first > 0;
  const canNext = first + step < totalPages;

  // 페이지 넘기기: 종이 한 장이 책 가운데(묶은 곳)를 축으로 넘어가는 애니메이션 후 페이지 바꿈
  function go(d: 1 | -1) { turnTo(first + d * step); }
  // 아무 페이지로 (아래 숫자·번호 찾기). 컴퓨터는 그 페이지가 들어 있는 양쪽 펼침으로
  function turnTo(target: number) {
    let to = Math.min(totalPages - 1, Math.max(0, target));
    if (wide) to -= to % 2;
    if (flip || to === first) return;
    const d: 1 | -1 = to > first ? 1 : -1;
    const binder = binderRef.current;
    if (!binder || matchMedia("(prefers-reduced-motion: reduce)").matches) return setPage(to);
    // 지금 페이지 칸들의 자리·안쪽 여백을 재서, 넘어가는 종이를 똑같은 자리·모양으로 만듦
    const pages = [...binder.children].filter((el) => el.classList.contains(styles.page)) as HTMLElement[];
    const W = binder.offsetWidth, H = binder.offsetHeight;
    setFlip({
      dir: d, to, W, H,
      bgW: wide ? W : W * 2, // 배경 사진 너비 (폰은 사진 오른쪽 절반만 보이게 2배)
      slots: pages.map((p) => ({ l: p.offsetLeft, t: p.offsetTop, w: p.offsetWidth, h: p.offsetHeight })),
      pad: getComputedStyle(pages[0]).padding,
    });
    window.setTimeout(() => { setPage(to); setFlip(null); }, FLIP_MS);
  }

  // 바닥에 깔린 페이지 (넘기는 동안엔 넘어가는 종이 밑에서 드러날 페이지들)
  //   컴퓨터 다음: 왼쪽 = 지금 왼쪽, 오른쪽 = 다음 오른쪽 / 이전: 왼쪽 = 이전 왼쪽, 오른쪽 = 지금 오른쪽
  //   폰 다음: 다음 페이지 (지금 페이지가 그 위에서 넘어감) / 이전: 지금 페이지 (이전 페이지가 위로 덮어옴)
  const shown = !flip ? (wide ? [first, first + 1] : [first])
    : wide ? (flip.dir === 1 ? [first, flip.to + 1] : [flip.to, first + 1])
    : [flip.dir === 1 ? flip.to : first];

  // 아래 페이지 숫자: 10개씩 (1~10, 11~20 …). 앞뒤 묶음이 있으면 … 로 넘어감 (2026-11-28 사장님)
  const block = Math.floor(first / 10) * 10;
  const pageNums = Array.from({ length: Math.min(10, totalPages - block) }, (_, i) => block + i);
  // 번호 찾기: 도감 번호(No.023 → 23)를 치면 그 칸이 있는 페이지로 넘기고 그 칸 반짝 (2026-11-28 사장님)
  function search(e: React.FormEvent) {
    e.preventDefault();
    const n = parseInt(query, 10);
    if (!(n >= 1 && n <= totalPages * PER_PAGE)) { setQuery(""); setMiss(true); window.setTimeout(() => setMiss(false), 1500); return; }
    turnTo(Math.floor((n - 1) / PER_PAGE));
    setFound(n); window.setTimeout(() => setFound((f) => (f === n ? null : f)), 3200);
  }

  // 키보드: ← → 페이지 넘기기, Esc 크게 보기 닫기
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return; // 번호 찾기 칸에 쓰는 중엔 ← → 로 안 넘김
      if (e.key === "Escape" && zoom) closeZoom();
      else if (open && !zoom && e.key === "ArrowLeft" && canPrev) go(-1);
      else if (open && !zoom && e.key === "ArrowRight" && canNext) go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // 제목 3번 연속 클릭 → 관리자 비번 입력 (방명록과 같은 숨은 입구)
  function titleClick() {
    const n = clicks + 1;
    if (n < 3) return setClicks(n);
    setClicks(0);
    if (admin) { // 이미 관리자면 해제
      localStorage.removeItem(ADMIN_STORAGE); setAdmin(false); alert("관리자 모드 해제"); return;
    }
    const key = prompt("관리자 비밀번호");
    if (key) { localStorage.setItem(ADMIN_STORAGE, key); setAdmin(true); }
  }

  // 사진 옮기기 (사장님 모드만, 2026-11-29): 옮길 번호를 물어봄 → 그 번호에 사진이 있으면 서로 바뀜 → 그 쪽으로 넘기고 반짝
  async function move(p: Photo) {
    const ans = prompt(`${no(p.slot)} 사진을 몇 번으로 옮길까요?\n(그 번호에 사진이 있으면 서로 자리가 바뀌어요)`);
    const to = parseInt(ans ?? "", 10);
    if (!ans) return;
    if (!(to >= 1 && to <= 9999)) return alert("번호를 숫자로 써 주세요");
    const res = await fetch(`/api/photos/${p.id}`, { method: "PATCH", headers: { "Content-Type": "application/json", "X-Admin-Key": localStorage.getItem(ADMIN_STORAGE) || "" }, body: JSON.stringify({ slot: to }) });
    const data = await res.json().catch(() => ({}));
    if (!data.success) {
      alert(data.message || "옮기기 실패");
      if (res.status === 403) { localStorage.removeItem(ADMIN_STORAGE); setAdmin(false); } // 비번 틀리면 해제
      return;
    }
    await load();
    turnTo(Math.floor((to - 1) / PER_PAGE));
    setFound(to); window.setTimeout(() => setFound((f) => (f === to ? null : f)), 3200);
  }

  // 사진 빼기: 내 사진이면 번호표로, 사장님이면 관리자 비번으로. 뺀 번호 칸은 비고, 다음 등록이 채움
  async function remove(p: Photo) {
    if (!confirm(`${no(p.slot)} 사진을 도감에서 뺄까요?`)) return;
    const token = mine[p.id];
    const headers: Record<string, string> = token
      ? { "X-Owner-Token": token }
      : { "X-Admin-Key": localStorage.getItem(ADMIN_STORAGE) || "" };
    const res = await fetch(`/api/photos/${p.id}`, { method: "DELETE", headers });
    const data = await res.json();
    if (data.success) {
      if (zoom) closeZoom(); // 크게 보던 사진이면 창도 닫기
      if (token) { const next = { ...readMine() }; delete next[p.id]; writeMine(next); setMine(next); } // 번호표도 버림
      load();
    } else {
      alert(data.message || "삭제 실패");
      if (res.status === 403 && !token) { localStorage.removeItem(ADMIN_STORAGE); setAdmin(false); } // 비번 틀리면 해제
    }
  }

  // 한 페이지 = 비닐 포켓 4칸. 칸마다 번호, 사진 있으면 사진
  // face = 넘어가는 종이 위에 그릴 때 (종이 무늬·여백 스타일)
  function renderPage(pi: number, face?: React.CSSProperties) {
    return (
      <div key={pi} className={`${styles.page} ${face ? styles.pageFace : ""}`} style={face}>
        <div className={styles.grid}>
          {Array.from({ length: PER_PAGE }, (_, k) => {
            const slot = pi * PER_PAGE + k + 1;
            const p = bySlot.get(slot);
            return (
              <div key={slot} className={`${styles.pocket} ${slot === newSlot || slot === found ? styles.fresh : ""}`}>
                <span className={`${styles.no} ${titleFont.className}`}>{no(slot)}</span>
                {/* 빈 칸: 번호 아래 + → 누르면 카메라, 찍어서 "도감에 등록" 하면 이 번호에 들어감 (2026-11-28 사장님, 그 전 = 오른쪽 아래 "사진찍기" → 가장 앞의 빈 번호) */}
                {!p && !face && (
                  <button type="button" className={`${styles.add} ${titleFont.className}`} onClick={() => onCamera(slot)} aria-label={`${no(slot)} 에 사진 등록하기`}>+</button>
                )}
                {p && (
                  <button type="button" className={styles.card} onClick={() => openZoom(p)} aria-label={`${no(slot)} 크게 보기`}>
                    <img src={p.url} alt={p.message || `루멕 도감 ${no(slot)}`} loading="lazy" draggable={false} />
                  </button>
                )}
                {p && (admin || mine[p.id]) && (
                  <button type="button" className={shared.del} title="빼기" onClick={() => remove(p)}>✕</button>
                )}
                {p && admin && !face && (
                  <button type="button" className={`${shared.del} ${styles.move}`} title="다른 번호로 옮기기" aria-label={`${no(slot)} 사진 옮기기`} onClick={() => move(p)}>⇄</button>
                )}
              </div>
            );
          })}
        </div>
        <span className={styles.pageNo}>{pi + 1}</span>
      </div>
    );
  }

  // 넘어가는 종이 한 장 (앞면·뒷면). 종이 무늬 = 배경 노트 사진에서 그 자리만 오려 보이게 (background-position)
  //   컴퓨터 다음: 오른쪽 장이 왼쪽으로 넘어감 (앞 = 지금 오른쪽, 뒤 = 다음 왼쪽)
  //   컴퓨터 이전: 왼쪽 장이 오른쪽으로 넘어감 (앞 = 지금 왼쪽, 뒤 = 이전 오른쪽)
  //   폰 다음: 지금 페이지가 왼쪽(묶은 곳)으로 넘어가며 사라짐 / 이전: 이전 페이지가 왼쪽에서 넘어와 덮음
  function renderLeaf(f: Flip) {
    const paper = (b: Box): React.CSSProperties => ({
      backgroundSize: `${f.bgW}px ${f.H}px`,
      backgroundPosition: `${f.W - f.bgW - b.l}px ${-b.t}px`,
      padding: f.pad,
    });
    let slot: Box, front: number, back: number | null, backBox: Box, anim: string;
    if (wide) {
      const [L, R] = f.slots;
      if (f.dir === 1) { slot = R; front = first + 1; back = f.to; backBox = L; anim = styles.turnNext; }
      else { slot = L; front = first; back = f.to + 1; backBox = R; anim = styles.turnPrev; }
    } else {
      slot = backBox = f.slots[0]; back = null;
      if (f.dir === 1) { front = first; anim = styles.turnAway; } else { front = f.to; anim = styles.turnBack; }
    }
    return (
      <div className={`${styles.leaf} ${anim}`} aria-hidden="true"
        style={{ left: slot.l, top: slot.t, width: slot.w, height: slot.h, animationDuration: `${FLIP_MS}ms` }}>
        <div className={styles.face}>{renderPage(front, paper(slot))}<i className={styles.shade} /></div>
        <div className={`${styles.face} ${styles.faceBack}`}>
          {back !== null && back < totalPages
            ? renderPage(back, paper(backBox))
            : <div className={`${styles.page} ${styles.pageFace}`} style={paper(backBox)} />}
          <i className={styles.shade} />
        </div>
      </div>
    );
  }

  return (
    <div className={`${shared.booth} ${shared.wall} ${overlay ? shared.overlay : shared.lounge} ${uiFont.className}`}>
      {/* 배경 = 라운지와 같은 쿨톤 베이지 (.lounge, 2026-11-10 사장님 요청. 카메라 화면은 그대로 먹색 .film) */}
      {/* 닫기 = 표지·펼친 도감 오른쪽 위 ✕ 하나 (2026-12-02 사장님 "홈·뒤로가기가 멀찌감치 있는데 그냥 X 로") → 한 번에 편지 벽으로
          그 전 = 화면 왼쪽 위 홈(표지로)·← (코드 = art/PhotoAlbum.navbtn.tsx.backup.txt) */}
      {/* 관리자 숨은 입구: 예전 제목 글씨 자리(위 가운데)의 안 보이는 칸. 3번 연속 클릭 */}
      <div className={shared.adminSpot} onClick={titleClick} aria-hidden="true" />

      {!open ? (
        // ── 덮인 도감 (표지) ── (위 문구 "소파에서 수상한 수첩을 발견했다.."는 2026-11-10 사장님 요청으로 뺌)
        <>
          <div className={`${styles.book} ${coverTurn ? styles.coverTurning : ""}`}>
            {coverTurn && <div className={styles.coverUnder} aria-hidden="true" />} {/* 표지 밑 종이 (넘기는 동안만) */}
            <AlbumCover count={photos ? photos.length : null} onOpen={openAlbum} />
            {/* 표지엔 ✕ 없음 = 무조건 열어 보게 (2026-12-02 사장님, ✕ 는 펼친 뒤에만. 그 전 = 표지에도 ✕ → art/PhotoAlbum.cover_x.tsx.backup.txt) */}
          </div>
        </>
      ) : (
        // ── 펼친 도감: 양옆 ‹ › 로 넘기기 + 아래 페이지 숫자 · 번호 찾기 (2026-11-28 사장님, 그 전 = 아래 ‹ 5–6 / 10 ›) ──
        <>
          <div className={styles.book}>
            <button type="button" className={`${styles.side} ${styles.sidePrev}`} onClick={() => go(-1)} disabled={!canPrev} aria-label="이전 페이지">‹</button>
            <div ref={binderRef} className={`${styles.binder} ${wide ? styles.binderWide : ""}`}>
              {shown.filter((pi) => pi < totalPages).map((pi) => renderPage(pi))}
              {flip && renderLeaf(flip)}
            </div>
            <button type="button" className={`${styles.side} ${styles.sideNext}`} onClick={() => go(1)} disabled={!canNext} aria-label="다음 페이지">›</button>
            {/* 오른쪽 위 = 번호 찾기 + ✕ 나란히 (2026-12-02 사장님 "검색과 X 를 오른쪽 위에 함께 깔끔하게", 그 전 찾기 = 아래 페이지 숫자 줄 끝) */}
            <div className={styles.tools}>
              <form className={styles.find} onSubmit={search} role="search">
                <input value={query} onChange={(e) => setQuery(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric"
                  placeholder={miss ? "없는 번호" : "No."} aria-label="도감 번호 찾기" className={miss ? styles.findMiss : ""} />
                <button type="submit" aria-label="찾기">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
                </button>
              </form>
              <CloseX onClose={onClose} />
            </div>
          </div>
          {/* 아래 페이지 숫자 = 흰 글씨, 바탕 띠 없이 (2026-12-02 사장님 "흰색으로 테두리 없이", 그 전 = 크림색 둥근 띠 + 갈색 글씨) */}
          <div className={styles.nav}>
            {block > 0 && <button type="button" className={styles.num} onClick={() => turnTo(block - 1)} aria-label="앞 페이지들">…</button>}
            {pageNums.map((pi) => (
              <button type="button" key={pi} className={`${styles.num} ${pi === first || (wide && pi === first + 1) ? styles.numOn : ""}`}
                onClick={() => turnTo(pi)} aria-label={`${pi + 1}페이지`}>{pi + 1}</button>
            ))}
            {block + 10 < totalPages && <button type="button" className={styles.num} onClick={() => turnTo(block + 10)} aria-label="뒤 페이지들">…</button>}
          </div>
        </>
      )}

      {/* 크게 보기 창: 어두운 바탕 아무 데나 누르거나 ✕·Esc로 닫기 */}
      {zoom && (
        <div className={shared.zoomBg} onClick={closeZoom}>
          <img className={shared.zoomImg} src={zoom.url} alt={zoom.message || `루멕 도감 ${no(zoom.slot)}`}
            onClick={(e) => e.stopPropagation()} /> {/* 사진 자체를 누를 땐 안 닫힘 */}
          <span className={`${styles.zoomNo} ${titleFont.className}`}>{no(zoom.slot)}</span>
          <button type="button" className={shared.zoomClose} onClick={(e) => { e.stopPropagation(); closeZoom(); }} aria-label="닫기">✕</button>
        </div>
      )}

    </div>
  );
}
