"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { goBack } from "@/lib/nav";
import NavButtons from "./NavButtons";
import { uiFont } from "./fonts";
import { moveBy, newDodge, step as stepDodge } from "./santaDodge";
import { makeDrawer, staffFaces } from "./santaDraw";
import w from "./win95.module.css";
import styles from "./SantaGame.module.css";

// ── 바 선물 상자 = 이스터에그 (그림 목록에 없고 마우스를 올려도 안 커짐, 누르면 바 위에 작은 창, hash #santa) ── 2026-11-28 사장님
// 캐릭터 생성 없이 바로: 졸라맨 사장님이 별을 피해 우주를 유영 (1~5호기도 떠다니는데 닿으면 끝). 오른쪽 위 = 버틴 시간
// 기록 세우기 (2026-12-01 사장님 "30초 뒤 바이츠 주는 거 삭제하고 기록 세우는 걸로"): 맞으면 끝 → 결과 창 = 내 기록 + 닉네임 등록(선택) + 순위표 10등 + 내 등수 + 다시 하기
//   순위 = 전체 누적, 닉네임마다 최고 기록 한 줄 (서버 app/api/santa/route.ts → Supabase santa_scores · santa_best)
//   (그 전 = 30초 버티면 "직원의 특별 선물 쿠폰" 창, 하루 한 번 art/santa/*.coupon.*.backup.txt · 그 전 = 셀카 캐릭터 + UFO … art/santa/*.backup.txt)
// 화면 = 크림색 바탕 + 먹선, 게임 판만 우주. 게임 규칙·숫자 = santaDodge.ts / 그림·1~5호기 사진 = santaDraw.ts

type At = { x: number; y: number };
type Row = { name: string; score: number };
type Board = { top: Row[]; me: (Row & { rank: number }) | null };
const NAME_KEY = "rumegSantaName"; // 지난번에 쓴 닉네임 (이 브라우저에만) → 다음엔 칸에 미리 들어가 있음
const NAME_MAX = 10;
const sec = (ms: number) => (ms / 1000).toFixed(2) + "초"; // 12340 → "12.34초"

export default function SantaGame({ onClose }: { onClose: () => void }) {
  const [round, setRound] = useState(0);              // 다시 하기 누를 때마다 새 판
  const [score, setScore] = useState<number | null>(null); // 끝난 판의 기록 (ms), null = 하는 중
  const [ranks, setRanks] = useState(false);          // 오른쪽 위 트로피 → 순위표 창 (보는 동안 게임 멈춤)
  const closeRanks = useCallback(() => setRanks(false), []);
  const quit = () => goBack(onClose);                 // 게임 종료 = ← 와 같음 (바로 돌아감)

  return (
    <div className={`${styles.screen} ${uiFont.className}`}>
      <div className={styles.win} role="dialog" aria-label="우주 유영">
        <NavButtons className={styles.back} onExit={onClose} />
        {/* 오른쪽 위 트로피 = 순위 보기 (2026-12-01 사장님) — 홈·← 와 같은 먹선 아이콘 */}
        <button type="button" className={styles.trophy} onClick={() => setRanks(true)} aria-label="순위 보기" title="순위">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" /><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5" /><path d="M12 14v3.5M8.5 20.5h7M9.5 20.5c0-1.7 1.1-3 2.5-3s2.5 1.3 2.5 3" /></svg>
        </button>
        <Dodge key={round} onOver={setScore} paused={ranks} />
        {score !== null && <Result key={`r${round}`} score={score} onAgain={() => { setScore(null); setRound((n) => n + 1); }} onQuit={quit} />}
        {ranks && <Ranks onClose={closeRanks} />}
      </div>
    </div>
  );
}

// ── 작업대 바탕화면 Start 메뉴 → 닷지 게임 (2026-12-04 사장님 "선물상자 닷지게임을 Start 에 넣어줘" + 이름 "닷지 게임", 같은 날 잠깐 "우주 유영". 바탕화면 창 안에서 뜸 — PhotoFolders.tsx) ──
// 게임·결과 창·순위표는 선물 상자 창과 똑같고, 겉만 옛 윈도우 95 창 (제목 줄 ✕ · 메뉴 줄 새 게임 · 순위). 게임 종료 = 창 닫기
export function SpaceIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
      <rect x=".5" y=".5" width="15" height="15" fill="#0b1026" stroke="#000" />
      <path d="M8 2.5 9.2 6.8 13.5 8 9.2 9.2 8 13.5 6.8 9.2 2.5 8 6.8 6.8z" fill="#ffd65a" />
      <circle cx="3.5" cy="3.5" r=".8" fill="#fff" /><circle cx="12.5" cy="12" r=".7" fill="#fff" />
    </svg>
  );
}
export function SpaceWin({ onClose }: { onClose: () => void }) {
  const [round, setRound] = useState(0);
  const [score, setScore] = useState<number | null>(null);
  const [ranks, setRanks] = useState(false);
  const closeRanks = useCallback(() => setRanks(false), []);
  const again = () => { setScore(null); setRanks(false); setRound((n) => n + 1); };
  return (
    <section className={`${w.win} ${styles.spaceWin}`} role="dialog" aria-label="닷지 게임">
      <header className={w.title}>
        <SpaceIcon className={w.titleIcon} />
        <span className={w.titleText}>닷지 게임</span>
        <span className={w.tBtn} aria-hidden="true"><svg viewBox="0 0 8 7"><path d="M1 6h5" /></svg></span>
        <button type="button" className={`${w.tBtn} ${w.tBtnGap}`} onClick={onClose} aria-label="창 닫기">
          <svg viewBox="0 0 8 7"><path d="M1 .5l6 6M7 .5l-6 6" /></svg>
        </button>
      </header>
      <div className={w.menu}>
        <button type="button" className={w.menuItem} onClick={again}>새 게임</button>
        <button type="button" className={w.menuItem} onClick={() => setRanks(true)}>순위</button>
      </div>
      <div className={`${styles.embed} ${w.sunken} ${uiFont.className}`}>
        <Dodge key={round} onOver={setScore} paused={ranks} bare />
        {score !== null && <Result key={`r${round}`} score={score} onAgain={again} onQuit={onClose} />}
        {ranks && <Ranks onClose={closeRanks} />}
      </div>
    </section>
  );
}

// 캔버스를 화면 크기(× 화면 배율)에 맞추고 매 장면 frame(지난 시간, 그림 도구). 그림은 santaDraw.ts
function useCanvas(frame: (dt: number, draw: ReturnType<typeof makeDrawer>) => void) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fn = useRef(frame);
  useEffect(() => { fn.current = frame; });
  useEffect(() => {
    const cv = ref.current, ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const d = makeDrawer(ctx);
    let raf = 0, last = performance.now();
    const fit = () => { const dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr); };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); // 다른 탭에 갔다 와도 한꺼번에 흐르지 않게
      last = now;
      if (cv.width) fn.current(dt, d);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);
  return ref;
}

// ── 우주 유영 ── 졸라맨 사장님으로 별과 1~5호기를 피해 오래 버티기. 규칙 = santaDodge.ts
// 맞으면 0.6초 깜빡인 다음 멈추고 onOver(버틴 시간 ms) → 결과 창 (2026-12-01, 그 전 = 저절로 처음부터)
// 폰 = 화면 아무 데나 대고 끌기(끈 만큼 따라 움직임), 컴퓨터 = 방향키(또는 WASD)를 누르고 있기
// paused = 트로피 순위표 창을 보는 동안 멈춤 / bare = 작업대 95 창 안 (위 홈·← 자리 없이 판만)
function Dodge({ onOver, paused = false, bare = false }: { onOver: (ms: number) => void; paused?: boolean; bare?: boolean }) {
  const game = useRef(newDodge());
  const [staff] = useState(staffFaces);
  const told = useRef(false);
  const view = useRef({ s: 1, ox: 0, oy: 0 }), drag = useRef<At | null>(null), keys = useRef(new Set<string>()), clock = useRef(0);

  const ref = useCanvas((dt, d) => {
    const g = game.current;
    if (paused) { view.current = d.drawDodge(g, staff, clock.current); return; } // 멈춤: 그림만 그대로
    stepDodge(g, dt);
    clock.current += dt;
    view.current = d.drawDodge(g, staff, clock.current);
    if (g.mode === "hit" && g.modeT > 0.6 && !told.current) { told.current = true; onOver(Math.max(1, Math.round(g.t * 1000))); } // 끝 → 결과 창
  });

  // 방향키: 누르고 있는 동안 계속 (닉네임 칸에 글씨 칠 땐 무시 — WASD 가 안 써지면 안 되니까)
  useEffect(() => {
    const aim = () => { const k = keys.current, g = game.current; g.key = { dx: (k.has("r") ? 1 : 0) - (k.has("l") ? 1 : 0), dy: (k.has("d") ? 1 : 0) - (k.has("u") ? 1 : 0) }; if ((g.key.dx || g.key.dy) && g.mode === "ready") moveBy(g, 0.01, 0); };
    const name = (e: KeyboardEvent) => ({ ArrowRight: "r", ArrowLeft: "l", ArrowDown: "d", ArrowUp: "u", d: "r", a: "l", s: "d", w: "u" } as Record<string, string>)[e.key.length > 1 ? e.key : e.key.toLowerCase()];
    const typing = (e: KeyboardEvent) => e.target instanceof HTMLInputElement;
    const down = (e: KeyboardEvent) => { const n = name(e); if (n && !typing(e)) { e.preventDefault(); keys.current.add(n); aim(); } };
    const up = (e: KeyboardEvent) => { const n = name(e); if (n) { keys.current.delete(n); aim(); } };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);
  // 손가락으로 끌기: 끈 만큼 판 단위로 바꿔서 움직임
  const move = (e: React.PointerEvent) => {
    const p = drag.current; if (!p || paused) return;
    moveBy(game.current, (e.clientX - p.x) / view.current.s * 1.15, (e.clientY - p.y) / view.current.s * 1.15);
    drag.current = { x: e.clientX, y: e.clientY };
  };

  return (
    <main className={`${styles.maze} ${bare ? styles.mazeBare : ""}`}>
      <div className={styles.field} onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; }} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        <canvas ref={ref} aria-label="우주 유영: 별과 1~5호기를 피해 사장님을 움직이세요" />
      </div>
    </main>
  );
}

// ── 결과 창 (게임 판 위에 덮음) ── 내 기록 · 닉네임 등록(선택) · 순위표 10등 + 내 등수 · 다시 하기
function Result({ score, onAgain, onQuit }: { score: number; onAgain: () => void; onQuit: () => void }) {
  const [name, setName] = useState(() => { try { return localStorage.getItem(NAME_KEY) ?? ""; } catch { return ""; } });
  const [board, setBoard] = useState<Board | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [msg, setMsg] = useState("");  // 안내·오류 한 줄
  const [mine, setMine] = useState(""); // 등록한 닉네임 (순위표에서 표시)
  const againRef = useRef<HTMLButtonElement>(null);

  // 열리자마자 순위표 받기 (등록 전에도 볼 수 있게)
  useEffect(() => {
    let live = true;
    fetch("/api/santa").then((r) => r.json()).then((j) => { if (!live) return; if (j.success) setBoard(j); else setMsg(j.message ?? "순위표를 불러오지 못했어요"); })
      .catch(() => live && setMsg("순위표를 불러오지 못했어요"));
    return () => { live = false; };
  }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const n = name.replace(/\s+/g, " ").trim();
    if (!n) { setMsg("닉네임을 적어 주세요"); return; }
    if (state !== "idle") return;
    setState("sending"); setMsg("");
    try {
      const j = await (await fetch("/api/santa", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: n, score }) })).json();
      if (!j.success) { setState("idle"); setMsg(j.message ?? "등록하지 못했어요"); return; }
      try { localStorage.setItem(NAME_KEY, n); } catch {}
      setBoard(j); setMine(n); setState("done");
      againRef.current?.focus(); // 엔터 한 번 더 = 다시 하기
    } catch { setState("idle"); setMsg("등록하지 못했어요. 잠시 후 다시 해 주세요"); }
  }

  const me = board?.me && mine ? board.me : null;
  return (
    <div className={styles.result}>
      <div className={styles.card} role="dialog" aria-label="기록">
        <p className={styles.rLabel}>내 기록</p>
        <p className={styles.rScore}>{sec(score)}</p>

        {state === "done" ? (
          <p className={styles.rDone}>{me ? (me.score > score ? `등록했어요 · 최고 기록 ${sec(me.score)}로 ${me.rank}등` : `등록했어요 · ${me.rank}등`) : "등록했어요"}</p>
        ) : (
          <form className={styles.rForm} onSubmit={send}>
            <input value={name} onChange={(e) => setName([...e.target.value].slice(0, NAME_MAX).join(""))} placeholder="닉네임 (10자까지)" aria-label="닉네임" maxLength={NAME_MAX * 2} autoComplete="nickname" enterKeyHint="send" />
            <button type="submit" disabled={state === "sending"}>{state === "sending" ? "등록 중" : "기록 등록"}</button>
          </form>
        )}
        {msg && <p className={styles.rMsg}>{msg}</p>}

        <RankList board={board} mine={mine} failed={!!msg} />

        {/* 다시 하기 · 게임 종료(= ←, 바로 돌아감, 2026-12-01 사장님) */}
        <div className={styles.btns}>
          <button ref={againRef} type="button" className={styles.again} onClick={onAgain}>다시 하기</button>
          <button type="button" className={styles.quit} onClick={onQuit}>게임 종료</button>
        </div>
      </div>
    </div>
  );
}

// ── 순위표 (결과 창 · 트로피 창 같이 씀) = 전체 누적, 닉네임마다 최고 기록. 10등까지 + 내가 10등 밖이면 맨 아래 한 줄 ──
// mine = 내 닉네임 (그 줄을 연한 주황으로)
function RankList({ board, mine, failed }: { board: Board | null; mine: string; failed: boolean }) {
  const me = board?.me && mine ? board.me : null;
  const meInTop = !!me && !!board?.top.some((r) => r.name === me.name);
  return (
    <>
      <p className={styles.rHead}>순위</p>
      {board ? (
        board.top.length ? (
          <ol className={styles.rank}>
            {board.top.map((r, i) => (
              <li key={r.name} className={mine && r.name === mine ? styles.rankMe : undefined}><b>{i + 1}</b><span>{r.name}</span><em>{sec(r.score)}</em></li>
            ))}
            {me && !meInTop && <li className={`${styles.rankMe} ${styles.rankGap}`}><b>{me.rank}</b><span>{me.name}</span><em>{sec(me.score)}</em></li>}
          </ol>
        ) : <p className={styles.rEmpty}>아직 기록이 없어요. 첫 기록을 남겨 보세요!</p>
      ) : !failed && <p className={styles.rEmpty}>불러오는 중…</p>}
    </>
  );
}

// ── 트로피 → 순위표 창 (게임 중이든 언제든, 보는 동안 게임 멈춤, 2026-12-01 사장님) ──
// 이 브라우저로 등록한 닉네임이 있으면 내 등수도. ✕ · 바깥 · Esc = 닫기
// 닉네임 찾기 칸 (2026-12-01 사장님 "내 순위가 낮으면 나중에라도 알고 싶어") = 어느 폰에서든 닉네임을 치면 그 등수·최고 기록
//   칸에는 이 브라우저가 기억한 닉네임이 미리 들어가 있음. 찾은 닉네임 = 순위표에서 연한 주황 줄 (10등 밖이면 맨 아래 한 줄)
function Ranks({ onClose }: { onClose: () => void }) {
  const [board, setBoard] = useState<Board | null>(null);
  const [msg, setMsg] = useState("");
  const [q, setQ] = useState(() => { try { return localStorage.getItem(NAME_KEY) ?? ""; } catch { return ""; } }); // 찾기 칸 글씨
  const [who, setWho] = useState(q.trim()); // 지금 찾은 닉네임 ("" = 순위표만)
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    setBusy(true);
    fetch("/api/santa" + (who ? "?name=" + encodeURIComponent(who) : "")).then((r) => r.json())
      .then((j) => { if (!live) return; if (j.success) { setBoard(j); setMsg(""); } else setMsg(j.message ?? "순위표를 불러오지 못했어요"); })
      .catch(() => live && setMsg("순위표를 불러오지 못했어요"))
      .finally(() => live && setBusy(false));
    return () => { live = false; };
  }, [who]);
  // 찾은 결과 한 줄: "명자 · 2등 · 30.74초" / 없으면 "기록이 없어요"
  const found = board && who && !busy ? (board.me ? `${board.me.name} · ${board.me.rank}등 · ${sec(board.me.score)}` : `'${who}' 닉네임의 기록이 없어요`) : "";
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className={styles.result} onClick={onClose}>
      <div className={styles.card} role="dialog" aria-label="순위" onClick={(e) => e.stopPropagation()}>
        <button type="button" className={styles.cardX} onClick={onClose} aria-label="닫기">✕</button>
        <form className={`${styles.rForm} ${styles.findForm}`} role="search" onSubmit={(e) => { e.preventDefault(); setWho(q.replace(/\s+/g, " ").trim()); }}>
          <input value={q} onChange={(e) => setQ([...e.target.value].slice(0, NAME_MAX).join(""))} placeholder="닉네임으로 내 순위 찾기" aria-label="닉네임 찾기" autoComplete="off" enterKeyHint="search" />
          <button type="submit">찾기</button>
        </form>
        {found && <p className={board?.me ? styles.rDone : styles.rMsg}>{found}</p>}
        {msg && <p className={styles.rMsg}>{msg}</p>}
        <RankList board={board} mine={board?.me ? who : ""} failed={!!msg} />
      </div>
    </div>
  );
}
