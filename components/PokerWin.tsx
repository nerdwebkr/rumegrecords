"use client";

import { useEffect, useRef, useState } from "react";
import w from "./win95.module.css";
import styles from "./PokerWin.module.css";

// ── 포커 (작업대 바탕화면 Start 메뉴, 2026-12-04 사장님 "그림 포커처럼, 카드 = 1~5호기 사진, 호스트 = 6번째 사진") ──
// 규칙 (그림 맞추기 포커): 코인을 걸고 카드 5장 → 남길 카드(HOLD)를 고르고 나머지를 한 번 바꿈 → 호스트도 바꾼 다음 족보 비교
//   족보 = 같은 그림 5장 ×16 · 4장 ×8 · 풀 하우스(3+2) ×6 · 3장 ×4 · 투 페어 ×3 · 원 페어 ×2 (이기면 건 코인 × 배수를 받음)
//   족보가 같으면 그림이 센 쪽 (1호기 > 2호기 > … > 5호기, Claude 가 정함), 그래도 같거나 둘 다 노 페어면 비김(건 코인 돌려받음)
//   카드 = 1~5호기 6장씩 30장을 판마다 섞음. 코인은 처음 10개, 이 브라우저에 기억(localStorage rumegPokerCoins), 다 잃으면 다시 10개로
//   베팅 = 카드를 받을 때 1개, 바꾸기 전까지 "베팅 +" 로 5개까지
// 화면 (2026-12-04 사장님이 보낸 그림 포커 화면 배치대로) = 옛 윈도우 95 창 안에
//   위 = 무대(가운데 호스트 사진 크게 · 왼쪽 위 배당표) + 호스트 말 한 줄
//   아래 = 초록 판: 왼쪽 줄(코인 · BET! · 센 그림 순서) + 오른쪽(호스트 카드 · 큰 단추 · 내 카드)
//   원래 게임의 캐릭터·그림(별·버섯·카지노 배경)은 쓰지 않고 배치와 규칙만 같게, 그림은 루멕 사진으로 (Claude)
// 카드 사진 = 직원 소개 사진 public/images/staff/1~5.webp (2026-12-04 사장님 "직원정보 사진으로", StaffIntro.tsx 와 같은 ?v)
// 호스트 = public/images/poker/host.webp (만드는 법 art/poker/cards.js, 바꾸면 HOST_V 올리기)
const STAFF_V = 8, HOST_V = 1; // 8 = 2026-12-13 5호기 사진 바꿈 (StaffIntro.tsx 와 같은 숫자)
const card = (c: number) => `/images/staff/${c + 1}.webp?v=${STAFF_V}`;
const HOST = `/images/poker/host.webp?v=${HOST_V}`;
const KINDS = 5, EACH = 6;           // 그림 5가지(1~5호기) × 6장 = 30장
const START = 10, MAX_BET = 5;
const COIN_KEY = "rumegPokerCoins";
// 족보 (rank 클수록 셈) · 이름 · 배수
// look = 배당표 작은 칸 모양 (A = 같은 그림 묶음, B = 다른 묶음, - = 상관없는 카드)
const HANDS = [
  { rank: 6, name: "다섯 장", x: 16, look: "AAAAA" },
  { rank: 5, name: "포 카드", x: 8, look: "AAAA-" },
  { rank: 4, name: "풀 하우스", x: 6, look: "AAABB" },
  { rank: 3, name: "트리플", x: 4, look: "AAA--" },
  { rank: 2, name: "투 페어", x: 3, look: "AABB-" },
  { rank: 1, name: "원 페어", x: 2, look: "AA---" },
];
const handName = (r: number) => HANDS.find((h) => h.rank === r)?.name ?? "노 페어";

// 포커 그림 (Start 메뉴 · 작업표시줄 · 창 제목 줄)
export function PokerIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
      <rect x="1.5" y="3" width="8" height="11" rx="1" fill="#fff" stroke="#000" transform="rotate(-12 5.5 8.5)" />
      <rect x="6.5" y="2" width="8" height="11" rx="1" fill="#b3261e" stroke="#000" transform="rotate(10 10.5 7.5)" />
      <path d="M10.6 5.2l.8 1.7 1.8.2-1.3 1.2.4 1.8-1.7-.9-1.6.9.3-1.8-1.3-1.2 1.8-.2z" fill="#ffd65a" transform="rotate(10 10.5 7.5)" />
    </svg>
  );
}

// 손패 판정: 족보 rank + 비교용 key (센 그림일수록 큰 수, 큰 묶음부터) + 족보를 이룬 그림들
function judge(h: number[]) {
  const cnt = Array(KINDS).fill(0);
  h.forEach((c) => cnt[c]++);
  const groups = cnt.map((n, c) => ({ n, c })).filter((g) => g.n >= 2).sort((a, b) => b.n - a.n || a.c - b.c);
  const [g1, g2] = groups;
  const rank = g1?.n === 5 ? 6 : g1?.n === 4 ? 5 : g1?.n === 3 && g2?.n === 2 ? 4 : g1?.n === 3 ? 3 : g1?.n === 2 && g2?.n === 2 ? 2 : g1?.n === 2 ? 1 : 0;
  return { rank, key: groups.map((g) => KINDS - g.c), set: new Set(groups.map((g) => g.c)) };
}
// 나 − 호스트: 양수 = 내가 이김, 0 = 비김
function compare(a: ReturnType<typeof judge>, b: ReturnType<typeof judge>) {
  if (a.rank !== b.rank) return a.rank - b.rank;
  for (let i = 0; i < Math.max(a.key.length, b.key.length); i++) if ((a.key[i] ?? 0) !== (b.key[i] ?? 0)) return (a.key[i] ?? 0) - (b.key[i] ?? 0);
  return 0;
}
function shuffled() {
  const d = Array.from({ length: KINDS * EACH }, (_, i) => i % KINDS);
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}

type Phase = "idle" | "hold" | "show";
type Result = { diff: number; mine: number; host: number; pay: number };

export default function PokerWin({ onClose }: { onClose: () => void }) {
  const [coins, setCoins] = useState(START);
  const [ready, setReady] = useState(false); // 기억해 둔 코인을 불러왔는지
  const [phase, setPhase] = useState<Phase>("idle");
  const [bet, setBet] = useState(0);
  const [mine, setMine] = useState<number[]>([]);
  const [host, setHost] = useState<number[]>([]);
  const [hold, setHold] = useState<boolean[]>(Array(5).fill(false));
  const [res, setRes] = useState<Result | null>(null);
  const [round, setRound] = useState(0); // 카드 나눠 줄 때마다 (나눠 주는 움직임 다시)
  const deck = useRef<number[]>([]);

  // 코인: 처음에 불러오고, 바뀔 때마다 기억
  useEffect(() => {
    try { const raw = localStorage.getItem(COIN_KEY), v = Number(raw); if (raw !== null && Number.isInteger(v) && v >= 0) setCoins(v); } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) try { localStorage.setItem(COIN_KEY, String(coins)); } catch {} }, [coins, ready]);

  // 카드 받기 = 1코인 걸고 5장씩
  function deal() {
    if (coins < 1) return;
    const d = shuffled();
    setMine(d.slice(0, 5)); setHost(d.slice(5, 10)); deck.current = d.slice(10);
    setHold(Array(5).fill(false)); setRes(null);
    setBet(1); setCoins((c) => c - 1);
    setPhase("hold"); setRound((r) => r + 1);
  }
  // 베팅 + (바꾸기 전까지, 5개까지)
  function raise() {
    if (phase !== "hold" || bet >= MAX_BET || coins < 1) return;
    setBet(bet + 1); setCoins(coins - 1);
  }
  // 바꾸기: HOLD 안 한 카드를 새로 → 호스트도 (같은 그림 묶음은 남기고 나머지를 바꿈) → 결과
  function draw() {
    if (phase !== "hold") return;
    const d = deck.current;
    const me = mine.map((c, i) => (hold[i] ? c : d.shift()!));
    const hj = judge(host);
    const ho = host.map((c) => (hj.set.has(c) ? c : d.shift()!));
    const a = judge(me), b = judge(ho), diff = compare(a, b);
    const x = HANDS.find((h) => h.rank === a.rank)?.x ?? 0;
    const pay = diff > 0 ? bet * x : diff === 0 ? bet : 0; // 이김 = 건 코인 × 배수, 비김 = 돌려받음
    setMine(me); setHost(ho); setRes({ diff, mine: a.rank, host: b.rank, pay });
    setCoins((c) => c + pay);
    setPhase("show");
  }
  const restart = () => { setCoins(START); setPhase("idle"); setRes(null); setMine([]); setHost([]); setBet(0); };

  const mj = phase !== "idle" && mine.length ? judge(mine) : null;
  const hj = phase === "show" ? judge(host) : null;
  const broke = phase !== "hold" && coins < 1;
  const say = broke ? "코인이 다 떨어졌네요. 다시 시작할까요?"
    : phase === "idle" ? "한 판 할래요? '카드 받기'를 누르세요"
    : phase === "hold" ? "남길 카드를 누르고 '바꾸기'!"
    : res!.diff > 0 ? `${handName(res!.mine)}! 제가 졌네요. ${res!.pay}코인 가져가세요`
    : res!.diff < 0 ? `제 ${handName(res!.host)}! 제가 이겼네요`
    : "비겼네요. 건 코인은 돌려드릴게요";

  return (
    <section className={`${w.win} ${styles.win}`} role="dialog" aria-label="포커">
      <header className={w.title}>
        <PokerIcon className={w.titleIcon} />
        <span className={w.titleText}>포커</span>
        <span className={w.tBtn} aria-hidden="true"><svg viewBox="0 0 8 7"><path d="M1 6h5" /></svg></span>
        <button type="button" className={`${w.tBtn} ${w.tBtnGap}`} onClick={onClose} aria-label="창 닫기">
          <svg viewBox="0 0 8 7"><path d="M1 .5l6 6M7 .5l-6 6" /></svg>
        </button>
      </header>
      <div className={`${styles.table} ${w.sunken}`}>
        {/* 위 = 무대: 가운데 호스트 사진 · 왼쪽 위 배당표 (이번 판 내 족보는 표시) · 아래 호스트 말 */}
        <div className={styles.stage}>
          <img className={styles.host} src={HOST} alt="호스트" draggable={false} />
          <ol className={styles.pays} aria-label="배당표">
            {HANDS.map((h) => (
              <li key={h.rank} aria-label={`${h.name} ×${h.x}`}
                className={phase === "show" && res!.diff > 0 && res!.mine === h.rank ? styles.payOn : mj && phase === "hold" && mj.rank === h.rank ? styles.payNow : undefined}>
                <span className={styles.minis} aria-hidden="true">{[...h.look].map((k, i) => <i key={i} data-k={k} />)}</span>
                <b>{h.x}</b>
              </li>
            ))}
          </ol>
        </div>
        <p className={styles.say} role="status">{say}</p>
        {/* 아래 = 판: 왼쪽 줄(코인 · BET · 그림 순서) + 오른쪽(호스트 카드 · 큰 단추 · 내 카드) */}
        <div className={styles.board}>
          <div className={styles.side}>
            <span className={styles.coin} aria-label={`코인 ${coins}개`}><i aria-hidden="true" />{coins}</span>
            <button type="button" className={styles.bet} onClick={raise} disabled={phase !== "hold" || bet >= MAX_BET || coins < 1} aria-label={`베팅 올리기 (지금 ${bet}개)`}>
              BET!<small>{bet}</small>
            </button>
            <ol className={styles.order} aria-label="센 그림 순서 (1호기가 가장 셈)">
              {Array.from({ length: KINDS }, (_, c) => <li key={c}><img src={card(c)} alt={`${c + 1}호기`} draggable={false} /></li>)}
            </ol>
          </div>
          <div className={styles.cards}>
            {/* 호스트 카드: 결과 때만 뒤집힘 */}
            <div className={styles.row} aria-label="호스트 카드">
              {Array.from({ length: 5 }, (_, i) => {
                const c = host[i], open = phase === "show";
                return (
                  <span key={`h${round}-${i}`} className={`${styles.card} ${styles.deal} ${open ? styles.flip : ""} ${open && hj?.set.has(c) ? styles.win8 : ""}`} style={{ animationDelay: `${i * 60}ms` }}>
                    {open ? <Face c={c} /> : <span className={styles.back} />}
                  </span>
                );
              })}
            </div>
            {/* 큰 단추 하나: 카드 받기 → 바꾸기 → 다음 판 (코인 다 잃으면 다시 시작) */}
            {phase === "hold" ? (
              <button type="button" className={styles.big} onClick={draw}>바꾸기</button>
            ) : broke ? (
              <button type="button" className={styles.big} onClick={restart}>다시 시작</button>
            ) : (
              <button type="button" className={styles.big} onClick={deal}>{phase === "show" ? "다음 판" : "카드 받기"}</button>
            )}
            {/* 내 카드: 바꾸기 전엔 눌러서 HOLD (남길 카드) */}
            <div className={styles.row} aria-label="내 카드">
              {Array.from({ length: 5 }, (_, i) => {
                const c = mine[i];
                if (phase === "idle" || c === undefined) return <span key={`m-${i}`} className={styles.card}><span className={styles.back} /></span>;
                return (
                  <button key={`m${round}-${i}`} type="button" disabled={phase !== "hold"} aria-pressed={hold[i]} aria-label={`${c + 1}호기 카드${hold[i] ? " (남김)" : ""}`}
                    className={`${styles.card} ${styles.deal} ${hold[i] ? styles.held : ""} ${phase === "show" && mj?.set.has(c) ? styles.win8 : ""}`} style={{ animationDelay: `${300 + i * 60}ms` }}
                    onClick={() => setHold(hold.map((v, k) => (k === i ? !v : v)))}>
                    <Face c={c} />
                    {hold[i] && <span className={styles.holdTag}>HOLD</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// 카드 앞면 = 그 호기 사진 + 왼쪽 위 번호
function Face({ c }: { c: number }) {
  return (
    <>
      <img className={styles.photo} src={card(c)} alt="" draggable={false} />
      <span className={styles.num}>{c + 1}</span>
    </>
  );
}
