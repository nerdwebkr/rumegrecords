"use client";

import styles from "./LoungeRadio.module.css";

// ── 불 끄면 LP장 위에 나타나는 미니 라디오 (2026-11-25) ──
// 지금(2026-12-04 사장님): 라디오 버튼(왼쪽·오른쪽 아무 데나)을 누르면 루멕 유튜브 채널이 새 탭으로 열림
//   그 전 = 왼쪽 절반 재생/멈춤 · 오른쪽 절반 다음 곡 (음악 = lib/useRadio.ts, 곡 = lib/playlist.ts — 곡이 비어 있어 소리 없었음).
//   음악으로 되돌리려면 useRadio 의 playing·toggle·next 를 다시 버튼에 연결 (docs/history.md)
// 그림 = 몸통 + 버튼 세 장을 같은 크기로 겹침 (art/radio.js). 처음 불을 끌 때부터 page.tsx 가 그림·코드를 받음
const CHANNEL = "https://www.youtube.com/@Rumeg.records/featured";

export default function LoungeRadio({ on, pos, body }: { on: boolean; pos: React.CSSProperties; body: string }) {
  // 버튼 눌림: 손가락이 닿는 순간 쏙 들어가고, 짧게 톡 눌러도 0.14초는 들어가 있게
  function press(e: React.PointerEvent<HTMLButtonElement>) {
    const b = e.currentTarget;
    b.classList.add(styles.down);
    setTimeout(() => b.classList.remove(styles.down), 140);
  }
  // 유튜브 채널 새 탭으로 (사이트는 그대로 남음)
  const open = () => window.open(CHANNEL, "_blank", "noopener,noreferrer");
  const key = (n: number) => <img src={`/images/page1/radio_key${n}.webp`} alt="" draggable={false} />;
  return (
    <div data-id="radio" className={`obj ${styles.radio} ${on ? styles.on : ""}`} style={pos}>
      <div className={styles.body}>
        <img src={body} alt="" draggable={false} />
        <button type="button" className={styles.key} onPointerDown={press} onClick={open} aria-label="루멕 유튜브 채널 열기">{key(1)}</button>
        <button type="button" className={`${styles.key} ${styles.right}`} onPointerDown={press} onClick={open} aria-label="루멕 유튜브 채널 열기">{key(3)}</button>
      </div>
    </div>
  );
}
