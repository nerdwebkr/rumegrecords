"use client";

import { useEffect, useState } from "react";
import { kept } from "@/lib/keep";
import { push, travel, usePop } from "@/lib/nav";
import { loadLps, smallCover, type Lp } from "@/lib/lps";
import LpWall from "./LpWall";
import styles from "./LpShelf.module.css";

// ── 루멕 LP장 (라운지 LP장 그림 누르면 열림, hash #lp) ──
// 2026-11-29 사장님: 화면 전체 = 선반·턴테이블 방 사진 (LpWall.tsx). 분류를 누르면 같은 방 벽에 그 분류 LP 가 한 줄 4장씩 (위아래 스크롤)
//   판 누르면 이 파일의 창(LpDetail) = 표지 + 정보 + 직원 감상평 + 앨범 이야기
//   (그 전 = 음반 웹진 The Blimp 같은 회색 목록 화면 + 탭·검색·줄 세우기 → art/lp/backup-list/ 에 백업, docs/history.md)
// LP 목록 = public/data/lps.json (화면 열 때 받아옴, lib/lps.ts). 이달의 추천 곡(턴테이블) = components/lpSides.ts

export const WARM = ["/images/lp/room.webp?v=7"]; // 라운지에서 미리 받을 그림 (page.tsx warmScreen) = 방 사진 (LpWall.module.css 와 같은 주소 — ?v= 를 올리면 여기도)

// 판 누르면 뜨는 창: 표지 + 정보 + 직원 감상평 + 앨범 이야기 (비어 있는 칸은 안 나옴)
function LpDetail({ lp, onClose }: { lp: Lp; onClose: () => void }) {
  return (
    <div className={styles.modalBg} onClick={onClose}>
      <article className={styles.modal} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`${lp.artist} - ${lp.title}`}>
        <button type="button" className={styles.modalClose} onClick={onClose} aria-label="닫기">✕</button>
        {/* 큰 표지 받는 동안 이미 받아 둔 작은 표지를 바탕으로 먼저 보여줌 (빈 칸으로 기다리지 않게) */}
        <img className={styles.modalCover} src={lp.cover} alt={`${lp.title} 표지`} draggable={false}
          style={{ backgroundImage: `url(${smallCover(lp.cover)})`, backgroundSize: "cover" }} />
        <div className={styles.modalText}>
          <p className={styles.modalTop}>
            {lp.category}{lp.year ? ` / ${lp.year}` : ""}{lp.pick ? " / ■ 이번 달 추천" : ""}
          </p>
          <h2 className={styles.modalTitle}>{lp.title}</h2>
          <p className={styles.modalArtist}>{lp.artist}</p>
          <p className={styles.modalIntro}>{lp.intro}</p>

          {lp.tracks.length > 0 && (
            <section className={styles.block}>
              <h3 className={styles.blockHead}>대표곡</h3>
              <ol className={styles.tracks}>
                {lp.tracks.map((t, i) => (
                  <li key={i}><span>{String(i + 1).padStart(2, "0")}</span>{t}</li>
                ))}
              </ol>
            </section>
          )}

          {/* 직원 감상평 (평론가 한 줄 평처럼): 글 + 쓴 직원 이름 */}
          {lp.review && (
            <section className={`${styles.block} ${styles.review}`}>
              <h3 className={styles.blockHead}>루멕 감상평</h3>
              <p className={styles.reviewText}>{lp.review}</p>
              {lp.reviewer && <p className={styles.reviewer}>— {lp.reviewer}</p>}
            </section>
          )}

          {lp.story && (
            <section className={styles.block}>
              <h3 className={styles.blockHead}>앨범 이야기</h3>
              <p className={styles.story}>{lp.story}</p>
            </section>
          )}
        </div>
      </article>
    </div>
  );
}

export default function LpShelf({ onClose }: { onClose: () => void }) {
  const [lps, setLps] = useState<Lp[] | null>(null);   // null = 아직 받는 중
  const [open, setOpen] = useState<Lp | null>(null);    // 창으로 보고 있는 판
  const [cat, setCat] = useState<string | null>(() => kept<string>("lpCat") ?? null); // 선반에 펼친 분류 (null = 분류 6칸)

  // LP 목록 받아오기 (라운지에서 미리 받아 뒀으면 바로) + 새로고침 전에 열려 있던 판도 다시 엶
  useEffect(() => {
    loadLps().then((d) => { setLps(d); setOpen(d.find((x) => x.id === kept("lpOpen")) ?? null); }).catch(() => setLps([]));
  }, []);

  // 분류 펼치기 = 뒤로가기 기록 한 칸 (← = 분류 6칸으로)
  function openCat(key: string) {
    if (push({ lpCat: key })) setCat(key);
  }
  // 판 창 = 기록 한 칸. 닫기(✕·바깥·Esc) = 창은 바로 닫고 쌓은 칸을 뺌
  function openLp(lp: Lp) { if (push({ lpOpen: lp.id })) setOpen(lp); }
  function closeLp() { setOpen(null); if (history.state?.lpOpen !== undefined) travel(-1); }
  usePop(() => {
    const st = history.state;
    setCat(st?.lpCat ?? null);
    setOpen(lps?.find((x) => x.id === st?.lpOpen) ?? null);
  });
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeLp(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <LpWall lps={lps} cat={cat} onCat={openCat} onOpenLp={openLp} onExit={onClose} />
      {open && <div className={styles.vars}><LpDetail lp={open} onClose={closeLp} /></div>}
    </>
  );
}
