"use client";

import { useEffect, useRef, useState } from "react";
import w from "./win95.module.css";
import styles from "./MinesWin.module.css";

// ── 지뢰 찾기 (작업대 바탕화면 Start 메뉴, 2026-12-04 사장님 "지뢰찾기도 초급·중급·고급으로") ──
// 창 모양 = 옛 윈도우 95 (win95.module.css). 바탕화면 창 안(작업표시줄 위)에서 뜸 — PhotoFolders.tsx
// 규칙: 칸을 열어 숫자(둘레 8칸의 지뢰 수)로 지뢰 자리를 알아내기. 지뢰 아닌 칸을 다 열면 성공, 지뢰를 열면 끝
//   첫 칸은 늘 안전 (첫 칸 + 둘레엔 지뢰를 안 놓음) / 숫자 칸을 누르면 둘레 깃발 수가 맞을 때 나머지를 한 번에 엶
//   깃발 = 컴퓨터 오른쪽 클릭 · 폰 길게 누르기 · 위 깃발 단추를 켜고 누르기
//   컴퓨터: 왼쪽·오른쪽 버튼을 같이 누르면(또는 가운데 버튼) 누르는 동안 둘레 닫힌 칸이 눌린 모양으로 보이고, 떼면 깃발 수가 맞을 때 한 번에 엶 (2026-12-04 사장님)
//   기록 경쟁 (2026-12-04 사장님 "닷지게임처럼 초수 세우고 닉네임 적어서"): 깨면 기록 창 = 깬 시간(0.01초까지) + 닉네임 등록(선택) + 그 단계 순위표 10등 + 내 등수
//     Game > 순위 = 언제든 단계별 순위표 + 닉네임 찾기. 서버 = app/api/mines (Supabase mines_scores · mines_best), 빠를수록 위, 단계마다 따로
//     닉네임은 닷지 게임과 같이 기억 (localStorage rumegSantaName)
//   숫자판 = 세 자리(010 · 000), 시간은 첫 칸을 열면 1초부터 999초까지 (원래 게임처럼, 2026-12-04 사장님 "초수도 최대한 비슷하게")
// 모양은 Claude 가 새로 그림 (가운데 단추 = 글자, 숫자 칸 = 흰 칸 — 원래 게임의 웃는 얼굴·빨간 숫자판은 따라 하지 않음)
export const LEVELS = [
  { name: "초급", cols: 9, rows: 9, mines: 10 },
  { name: "중급", cols: 16, rows: 16, mines: 40 },
  { name: "고급", cols: 30, rows: 16, mines: 99 },
];

// 지뢰 그림 (바탕화면 Start 메뉴 · 작업표시줄 · 창 제목 줄 · 판에 같이 씀)
export function MineIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
      <path d="M8 1v14M1 8h14M3.2 3.2l9.6 9.6M12.8 3.2l-9.6 9.6" stroke="#000" strokeWidth="1.4" />
      <circle cx="8" cy="8" r="4.6" fill="#000" />
      <rect x="5.6" y="5.6" width="2" height="2" fill="#fff" />
    </svg>
  );
}
function FlagIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true" shapeRendering="crispEdges">
      <path d="M9 2v9" stroke="#000" strokeWidth="1.5" />
      <path d="M9 2 3 5l6 3z" fill="#e01b1b" />
      <path d="M5 12h7v2H5z" fill="#000" />
    </svg>
  );
}

type Cell = { mine: boolean; open: boolean; flag: boolean; n: number }; // n = 둘레 지뢰 수
type State = "ready" | "play" | "won" | "lost";
type Row = { name: string; score: number };
type Rank = { top: Row[]; me: (Row & { rank: number }) | null };
const NAME_KEY = "rumegSantaName"; // 지난번에 쓴 닉네임 (닷지 게임과 같이 씀)
const NAME_MAX = 10;
const sec = (ms: number) => (ms / 1000).toFixed(2) + "초"; // 12340 → "12.34초"
const savedName = () => { try { return localStorage.getItem(NAME_KEY) ?? ""; } catch { return ""; } };
const pad3 = (n: number) => (n < 0 ? "-" + String(Math.min(99, -n)).padStart(2, "0") : String(Math.min(999, n)).padStart(3, "0")); // 10 → "010", -1 → "-01"

export default function MinesWin({ onClose }: { onClose: () => void }) {
  const [lv, setLv] = useState(0);
  const [round, setRound] = useState(0); // 새 게임 누를 때마다 새 판
  const [menu, setMenu] = useState(false); // Game 메뉴 펼침
  const [ranks, setRanks] = useState<number | null>(null); // 순위표 창 (보여 줄 단계)
  // 폰 세로 화면: 고급(가로 30칸)은 세로로 돌려 16×30 으로 (위아래로 밀어서 봄)
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const m = matchMedia("(max-width: 600px)");
    const f = () => setNarrow(m.matches);
    f(); m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  const L = LEVELS[lv];
  const turn = narrow && L.cols > L.rows;
  const cols = turn ? L.rows : L.cols, rows = turn ? L.cols : L.rows;
  const pick = (k: number) => { setMenu(false); setLv(k); setRound((r) => r + 1); };

  return (
    <section className={`${w.win} ${styles.win}`} role="dialog" aria-label="지뢰 찾기" onClick={() => setMenu(false)}>
      <header className={w.title}>
        <MineIcon className={w.titleIcon} />
        <span className={w.titleText}>지뢰 찾기</span>
        <span className={w.tBtn} aria-hidden="true"><svg viewBox="0 0 8 7"><path d="M1 6h5" /></svg></span>
        <button type="button" className={`${w.tBtn} ${w.tBtnGap}`} onClick={onClose} aria-label="창 닫기">
          <svg viewBox="0 0 8 7"><path d="M1 .5l6 6M7 .5l-6 6" /></svg>
        </button>
      </header>
      {/* 메뉴 줄: Game ▾ = 새 게임 · 초급/중급/고급 · 닫기 */}
      <div className={w.menu}>
        <button type="button" className={`${w.menuItem} ${menu ? w.on : ""}`} onClick={(e) => { e.stopPropagation(); setMenu(!menu); }} aria-expanded={menu}>Game</button>
        {menu && (
          <div className={w.drop} role="menu" onClick={(e) => e.stopPropagation()}>
            <button type="button" role="menuitem" className={w.dropItem} onClick={() => { setMenu(false); setRound((r) => r + 1); }}>새 게임</button>
            <hr className={styles.sep} />
            {LEVELS.map((x, k) => (
              <button key={x.name} type="button" role="menuitemradio" aria-checked={k === lv} className={w.dropItem} onClick={() => pick(k)}>
                <span><i className={styles.check}>{k === lv ? "✓" : ""}</i>{x.name}</span>
                <span className={styles.dim}>{x.cols}×{x.rows} · 지뢰 {x.mines}</span>
              </button>
            ))}
            <hr className={styles.sep} />
            <button type="button" role="menuitem" className={w.dropItem} onClick={() => { setMenu(false); setRanks(lv); }}>순위</button>
            <hr className={styles.sep} />
            <button type="button" role="menuitem" className={w.dropItem} onClick={onClose}>닫기</button>
          </div>
        )}
      </div>
      <Board key={`${lv}-${round}-${cols}`} cols={cols} rows={rows} mines={L.mines} level={L.name} lv={lv} onNew={() => setRound((r) => r + 1)} />
      {ranks !== null && <Ranks start={ranks} onClose={() => setRanks(null)} />}
    </section>
  );
}

// ── 한 판 ── (판 크기·지뢰 수가 바뀌거나 새 게임이면 key 가 바뀌어 처음부터)
function Board({ cols, rows, mines, level, lv, onNew }: { cols: number; rows: number; mines: number; level: string; lv: number; onNew: () => void }) {
  const total = cols * rows;
  const [cells, setCells] = useState<Cell[]>(() => Array.from({ length: total }, () => ({ mine: false, open: false, flag: false, n: 0 })));
  const [state, setState] = useState<State>("ready");
  const [boom, setBoom] = useState(-1); // 터진 지뢰 칸 (빨갛게)
  const [time, setTime] = useState(0);
  const [flagMode, setFlagMode] = useState(false); // 깃발 단추 켜짐 = 누르면 깃발
  const press = useRef<{ t?: ReturnType<typeof setTimeout>; fired: boolean }>({ fired: false });
  // 마우스로 누르고 있는 칸 (떼기 전): chord = 양쪽 버튼(또는 가운데) → 둘레까지 눌린 모양
  const [hold, setHold] = useState<{ i: number; chord: boolean } | null>(null);
  const skipClick = useRef(false); // 양쪽 버튼으로 연 뒤 따라오는 왼쪽 click 은 무시
  const started = useRef(0);          // 첫 칸을 연 때 (기록 = 지금 − 이때, 0.001초까지)
  const [record, setRecord] = useState<number | null>(null); // 깬 기록 (ms)
  const [recOpen, setRecOpen] = useState(false);               // 기록 창 (닫아도 아래 줄엔 기록이 남음)

  // 시계: 첫 칸을 연 뒤부터 1초마다 (999초까지)
  useEffect(() => {
    if (state !== "play") return;
    const t = setInterval(() => setTime((s) => Math.min(999, s + 1)), 1000);
    return () => clearInterval(t);
  }, [state]);
  useEffect(() => () => clearTimeout(press.current.t), []);

  // 둘레 8칸 번호
  const around = (i: number) => {
    const x = i % cols, y = (i - x) / cols, out: number[] = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows) out.push(ny * cols + nx);
    }
    return out;
  };

  // 첫 칸을 열 때 지뢰 놓기 (첫 칸 + 둘레는 비움)
  function plant(b: Cell[], first: number) {
    const safe = new Set([first, ...around(first)]);
    const spots = [...Array(total).keys()].filter((k) => !safe.has(k));
    for (let k = 0; k < mines; k++) {
      const j = k + Math.floor(Math.random() * (spots.length - k));
      [spots[k], spots[j]] = [spots[j], spots[k]];
      b[spots[k]].mine = true;
    }
    b.forEach((c, k) => { c.n = around(k).filter((j) => b[j].mine).length; });
  }

  // 칸 열기: 0 칸이면 둘레까지 번져서 열림. 지뢰를 열면 끝, 지뢰 아닌 칸을 다 열면 성공
  function openCells(b: Cell[], start: number[]) {
    const stack = [...start];
    let hit = -1;
    while (stack.length) {
      const k = stack.pop()!, c = b[k];
      if (c.open || c.flag) continue;
      c.open = true;
      if (c.mine) { hit = k; continue; }
      if (c.n === 0) stack.push(...around(k));
    }
    if (hit >= 0) {
      b.forEach((c) => { if (c.mine && !c.flag) c.open = true; });
      setBoom(hit); setState("lost");
    } else if (b.filter((c) => c.open).length === total - mines) {
      b.forEach((c) => { if (c.mine) c.flag = true; });
      setState("won");
      setRecord(Math.max(1, Math.round(performance.now() - started.current))); setRecOpen(true); // 기록 창
    }
    setCells(b);
  }

  function toggleFlag(i: number) {
    if (state === "won" || state === "lost" || cells[i].open) return;
    setCells(cells.map((c, k) => (k === i ? { ...c, flag: !c.flag } : c)));
  }

  function hit(i: number) {
    if (state === "won" || state === "lost") return;
    if (flagMode) return toggleFlag(i);
    const c = cells[i];
    if (c.flag) return;
    const b = cells.map((x) => ({ ...x }));
    if (state === "ready") { plant(b, i); setState("play"); setTime(1); started.current = performance.now(); } // 첫 칸 = 1초부터
    if (c.open) {
      // 숫자 칸: 둘레 깃발 수 = 숫자면 나머지 칸을 한 번에 엶
      const ar = around(i);
      if (c.n > 0 && ar.filter((j) => b[j].flag).length === c.n) openCells(b, ar.filter((j) => !b[j].open && !b[j].flag));
      return;
    }
    openCells(b, [i]);
  }

  // 폰: 길게 누르면(0.4초) 깃발 / 컴퓨터: 오른쪽 클릭 = 깃발
  const down = (i: number) => (e: React.PointerEvent) => {
    press.current.fired = false;
    clearTimeout(press.current.t);
    if (e.pointerType !== "mouse") press.current.t = setTimeout(() => { press.current.fired = true; toggleFlag(i); navigator.vibrate?.(20); }, 400);
  };
  const up = () => clearTimeout(press.current.t);
  const click = (i: number) => () => {
    if (press.current.fired) { press.current.fired = false; return; }
    if (skipClick.current) { skipClick.current = false; return; }
    hit(i);
  };
  // 양쪽 버튼으로 열기: 숫자 칸 둘레 깃발 수 = 숫자면 나머지 닫힌 칸을 엶 (아니면 아무 일 없음)
  function chord(i: number) {
    const c = cells[i];
    if (state !== "play" || !c.open || !c.n) return;
    const ar = around(i);
    if (ar.filter((j) => cells[j].flag).length !== c.n) return;
    openCells(cells.map((x) => ({ ...x })), ar.filter((j) => !cells[j].open && !cells[j].flag));
  }
  // 마우스 누름: 오른쪽만 = 깃발 / 왼쪽·오른쪽 같이 · 가운데 = 둘레 눌린 모양 / 왼쪽만 = 그 칸 눌린 모양
  const mDown = (i: number) => (e: React.MouseEvent) => {
    if (state === "won" || state === "lost") return;
    const both = (e.buttons & 3) === 3 || e.button === 1;
    if (both) { e.preventDefault(); setHold({ i, chord: true }); }
    else if (e.button === 2) toggleFlag(i);
    else if (e.button === 0) setHold({ i, chord: false });
  };
  // 누른 채로 다른 칸으로 옮기면 따라감
  const mEnter = (i: number) => (e: React.MouseEvent) => { if (hold && e.buttons) setHold({ ...hold, i }); };
  // 떼기: 양쪽 누르던 중이면 그 자리에서 한 번에 열기 (왼쪽만이면 click 이 엶)
  const mUp = () => {
    if (hold?.chord) { chord(hold.i); skipClick.current = true; setTimeout(() => { skipClick.current = false; }, 0); }
    setHold(null);
  };
  const menuFlag = (e: React.MouseEvent) => e.preventDefault(); // 오른쪽 클릭 메뉴 안 뜨게 (깃발은 누를 때 바로)
  const pressed = (k: number) => !!hold && !cells[k].open && !cells[k].flag && (k === hold.i || (hold.chord && around(hold.i).includes(k)));

  const left = mines - cells.filter((c) => c.flag).length;
  const face = state === "won" ? "성공!" : state === "lost" ? "다시" : "새 게임";
  const note = state === "won" ? `${record ? sec(record) : `${time}초`} 만에 성공!` : state === "lost" ? "펑! 다시 해 보세요" : state === "ready" ? "아무 칸이나 눌러 시작" : flagMode ? "깃발 꽂는 중 (깃발 단추를 끄면 칸 열기)" : "";

  return (
    <>
      {/* 위 칸: 남은 지뢰 · 깃발 단추 · 새 게임 · 시간 */}
      <div className={`${styles.top} ${w.sunken}`}>
        <span className={`${styles.count} ${w.sunken}`} aria-label={`남은 지뢰 ${left}개`}><MineIcon className={styles.countIcon} />{pad3(left)}</span>
        <button type="button" className={`${w.btn} ${styles.flagBtn} ${flagMode ? styles.flagOn : ""}`} onClick={() => setFlagMode(!flagMode)} aria-pressed={flagMode} title="깃발 꽂기 (컴퓨터 = 오른쪽 클릭, 폰 = 길게 누르기)">
          <FlagIcon className={styles.countIcon} />깃발
        </button>
        <button type="button" className={`${w.btn} ${styles.face}`} onClick={onNew}>{face}</button>
        <span className={`${styles.count} ${w.sunken}`} aria-label={`${time}초`}>{pad3(time)}</span>
      </div>
      {/* 판: 칸 크기 = 바탕화면 창 크기에 맞춰 12~24px (넘치면 밀어서 봄) */}
      <div className={`${styles.field} ${w.sunken}`}>
        <div className={styles.grid} style={{ "--c": cols, "--r": rows } as React.CSSProperties} role="grid" aria-label={`${level} 지뢰 찾기 판`} onMouseLeave={() => setHold(null)} onMouseUp={mUp}>
          {cells.map((c, i) => (
            <button key={i} type="button" data-n={c.open && !c.mine ? c.n : undefined}
              className={`${styles.cell} ${c.open || pressed(i) ? styles.open : ""} ${i === boom ? styles.boom : ""} ${state === "lost" && c.flag && !c.mine ? styles.wrong : ""}`}
              onClick={click(i)} onContextMenu={menuFlag} onMouseDown={mDown(i)} onMouseEnter={mEnter(i)} onPointerDown={down(i)} onPointerUp={up} onPointerLeave={up} onPointerCancel={up}
              aria-label={c.open ? (c.mine ? "지뢰" : c.n ? String(c.n) : "빈 칸") : c.flag ? "깃발" : "닫힌 칸"}>
              {c.open && c.mine ? <MineIcon className={styles.cellIcon} /> : c.flag ? <FlagIcon className={styles.cellIcon} /> : c.open && c.n ? c.n : null}
            </button>
          ))}
        </div>
      </div>
      <footer className={w.status}>
        <span className={w.statusCell}>{level}</span>
        <span className={w.statusCell} style={{ flex: 1 }}>{note}</span>
      </footer>
      {record !== null && recOpen && <Result lv={lv} score={record} onAgain={onNew} onClose={() => setRecOpen(false)} />}
    </>
  );
}

// ── 순위표 줄들 (기록 창 · 순위 창 같이 씀): 10등까지 + 내가 10등 밖이면 맨 아래 한 줄, mine = 이 줄을 남색으로 ──
function RankRows({ board, mine }: { board: Rank; mine: string }) {
  const me = board.me && mine ? board.me : null;
  const meInTop = !!me && board.top.some((r) => r.name === me.name);
  if (!board.top.length) return <p className={styles.rEmpty}>아직 기록이 없어요. 첫 기록을 남겨 보세요!</p>;
  return (
    <ol className={`${styles.rank} ${w.sunken}`}>
      {board.top.map((r, i) => (
        <li key={r.name} className={mine && r.name === mine ? styles.rankMe : undefined}><b>{i + 1}</b><span>{r.name}</span><em>{sec(r.score)}</em></li>
      ))}
      {me && !meInTop && <li className={`${styles.rankMe} ${styles.rankGap}`}><b>{me.rank}</b><span>{me.name}</span><em>{sec(me.score)}</em></li>}
    </ol>
  );
}

// ── 기록 창 (깨면 판 위에 뜸): 깬 시간 · 닉네임 등록(선택) · 그 단계 순위표 · 다시 하기 · 닫기 ──
function Result({ lv, score, onAgain, onClose }: { lv: number; score: number; onAgain: () => void; onClose: () => void }) {
  const [name, setName] = useState(savedName);
  const [board, setBoard] = useState<Rank | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [msg, setMsg] = useState("");
  const [mine, setMine] = useState("");
  useEffect(() => {
    let live = true;
    fetch(`/api/mines?level=${lv}`).then((r) => r.json()).then((j) => { if (!live) return; if (j.success) setBoard(j); else setMsg(j.message ?? "순위표를 불러오지 못했어요"); })
      .catch(() => live && setMsg("순위표를 불러오지 못했어요"));
    return () => { live = false; };
  }, [lv]);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const n = name.replace(/\s+/g, " ").trim();
    if (!n) { setMsg("닉네임을 적어 주세요"); return; }
    if (state !== "idle") return;
    setState("sending"); setMsg("");
    try {
      const j = await (await fetch("/api/mines", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ level: lv, name: n, score }) })).json();
      if (!j.success) { setState("idle"); setMsg(j.message ?? "등록하지 못했어요"); return; }
      try { localStorage.setItem(NAME_KEY, n); } catch {}
      setBoard(j); setMine(n); setState("done");
    } catch { setState("idle"); setMsg("등록하지 못했어요. 잠시 후 다시 해 주세요"); }
  }
  const me = board?.me && mine ? board.me : null;
  return (
    <div className={styles.dlgBg} onClick={(e) => e.stopPropagation()}>
      <div className={`${w.win} ${styles.dlg}`} role="dialog" aria-label="기록">
        <header className={w.title}><MineIcon className={w.titleIcon} /><span className={w.titleText}>{LEVELS[lv].name} 성공!</span>
          <button type="button" className={`${w.tBtn} ${w.tBtnGap}`} onClick={onClose} aria-label="기록 창 닫기"><svg viewBox="0 0 8 7"><path d="M1 .5l6 6M7 .5l-6 6" /></svg></button>
        </header>
        <div className={styles.dlgBody}>
          <p className={styles.rScore}>{sec(score)}</p>
          {state === "done" ? (
            <p className={styles.rDone}>{me ? (me.score < score ? `등록했어요 · 최고 기록 ${sec(me.score)}로 ${me.rank}등` : `등록했어요 · ${me.rank}등`) : "등록했어요"}</p>
          ) : (
            <form className={styles.rForm} onSubmit={send}>
              <input className={w.sunken} value={name} onChange={(e) => setName([...e.target.value].slice(0, NAME_MAX).join(""))} placeholder="닉네임 (10자까지)" aria-label="닉네임" maxLength={NAME_MAX * 2} autoComplete="nickname" enterKeyHint="send" />
              <button type="submit" className={w.btn} disabled={state === "sending"}>{state === "sending" ? "등록 중" : "기록 등록"}</button>
            </form>
          )}
          {msg && <p className={styles.rMsg}>{msg}</p>}
          <p className={styles.rHead}>{LEVELS[lv].name} 순위</p>
          {board ? <RankRows board={board} mine={mine} /> : !msg && <p className={styles.rEmpty}>불러오는 중…</p>}
          <div className={styles.dlgBtns}>
            <button type="button" className={w.btn} onClick={onAgain}>다시 하기</button>
            <button type="button" className={w.btn} onClick={onClose}>닫기</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── 순위 창 (Game > 순위): 단계 고르기 · 닉네임 찾기 · 그 단계 순위표 (닷지 게임 트로피 창과 같은 방식) ──
function Ranks({ start, onClose }: { start: number; onClose: () => void }) {
  const [lv, setLv] = useState(start);
  const [q, setQ] = useState(savedName);
  const [who, setWho] = useState(() => savedName().trim());
  const [board, setBoard] = useState<Rank | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    setBusy(true); setBoard(null);
    fetch(`/api/mines?level=${lv}` + (who ? "&name=" + encodeURIComponent(who) : "")).then((r) => r.json())
      .then((j) => { if (!live) return; if (j.success) { setBoard(j); setMsg(""); } else setMsg(j.message ?? "순위표를 불러오지 못했어요"); })
      .catch(() => live && setMsg("순위표를 불러오지 못했어요"))
      .finally(() => live && setBusy(false));
    return () => { live = false; };
  }, [lv, who]);
  const found = board && who && !busy ? (board.me ? `${board.me.name} · ${board.me.rank}등 · ${sec(board.me.score)}` : `'${who}' 닉네임의 ${LEVELS[lv].name} 기록이 없어요`) : "";
  return (
    <div className={styles.dlgBg} onClick={(e) => { e.stopPropagation(); onClose(); }}>
      <div className={`${w.win} ${styles.dlg}`} role="dialog" aria-label="순위" onClick={(e) => e.stopPropagation()}>
        <header className={w.title}><MineIcon className={w.titleIcon} /><span className={w.titleText}>순위</span>
          <button type="button" className={`${w.tBtn} ${w.tBtnGap}`} onClick={onClose} aria-label="순위 창 닫기"><svg viewBox="0 0 8 7"><path d="M1 .5l6 6M7 .5l-6 6" /></svg></button>
        </header>
        <div className={styles.dlgBody}>
          <div className={styles.tabs} role="tablist">
            {LEVELS.map((x, k) => <button key={x.name} type="button" role="tab" aria-selected={k === lv} className={`${w.btn} ${styles.tab} ${k === lv ? styles.tabOn : ""}`} onClick={() => setLv(k)}>{x.name}</button>)}
          </div>
          <form className={styles.rForm} role="search" onSubmit={(e) => { e.preventDefault(); setWho(q.replace(/\s+/g, " ").trim()); }}>
            <input className={w.sunken} value={q} onChange={(e) => setQ([...e.target.value].slice(0, NAME_MAX).join(""))} placeholder="닉네임으로 내 순위 찾기" aria-label="닉네임 찾기" autoComplete="off" enterKeyHint="search" />
            <button type="submit" className={w.btn}>찾기</button>
          </form>
          {found && <p className={board?.me ? styles.rDone : styles.rMsg}>{found}</p>}
          {msg && <p className={styles.rMsg}>{msg}</p>}
          {board ? <RankRows board={board} mine={board.me ? who : ""} /> : !msg && <p className={styles.rEmpty}>불러오는 중…</p>}
        </div>
      </div>
    </div>
  );
}
