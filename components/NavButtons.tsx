"use client";

import { goBack, goHome, goOut } from "@/lib/nav";
import styles from "./NavButtons.module.css";

// 왼쪽 위 홈 · ← 버튼 (모든 화면 공용, 2026-11-24 사장님 / 2026-11-27 사장님 "홈과 뒤로가기 자리 바꿔" → 홈이 왼쪽, ← 가 오른쪽)
// ← = 진짜 뒤로가기 / 홈 = 그 화면 처음으로, 처음 화면이면 라운지·바로 (lib/nav.ts)
// className = 화면마다 자리·색, onExit = 라운지·바로 나가기, homeOut = 홈을 누르면 어디서든 바로 라운지·바로 (술 메뉴)
export default function NavButtons({ className, onExit, homeOut = false }: { className: string; onExit: () => void; homeOut?: boolean }) {
  return (
    <div className={`${styles.nav} ${className}`}>
      <button type="button" onClick={() => (homeOut ? goOut : goHome)(onExit)} aria-label="홈" title="홈">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.2 12 4l8.5 7.2M6 9.4V20h4.6v-5.6h2.8V20H18V9.4" /></svg>
      </button>
      <button type="button" onClick={() => goBack(onExit)} aria-label="뒤로" title="뒤로">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12H4M10.5 5.5 4 12l6.5 6.5" /></svg>
      </button>
    </div>
  );
}
