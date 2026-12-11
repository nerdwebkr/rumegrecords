"use client";

import { useEffect, useRef, useState } from "react";
import { XMAS } from "./xmasPieces";
import { XMAS_ON } from "./xmasOn";
import styles from "./Xmas.module.css";

// ── 라운지·바 크리스마스 장식 (2026-11-25 사장님, 사진 두 장 참고해 Claude 가 그림) ──
// 불 켜짐(낮) = 먹색 선 + 차분한 색, 불 꺼짐(밤) = 흰 선 + 색 + 조명(꼬마전구·미러볼 반짝이·금색 별 불빛)
// 그림과 자리 = art/xmas.js 가 만듦 (components/xmasPieces.ts · public/images/xmas/). 누르는 걸 막지 않음
// ★ 크리스마스가 지나면 xmasOn.ts 의 XMAS_ON 을 false 로 → 장식이 통째로 안 나옴

const src = (name: string, v: "d" | "n") => `/images/xmas/${name}_${v}.webp?v=10`;

// scene 1 = 라운지, 2 = 바(간단하게)
// back = 라운지 그림(소파·스탠드)보다 뒤에 까는 것만 (소파 뒤 트리)
// go = 낮 그림을 받아도 되는지 (page.tsx: 라운지 그림이 다 뜨면 켬. 2026-12-10 최적화 — 그 전엔 화면 코드·바 그림까지 다 받은 뒤(window load)라 늦게 떴음)
// night = 밤 그림을 받아도 되는지 (page.tsx 가 한가할 때 미리, 아니면 처음 불을 끌 때 켬)
export default function Xmas({ dark, go, night, scene, back = false }: { dark: boolean; go: boolean; night: boolean; scene: 1 | 2; back?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [day, setDay] = useState(false);     // 낮 그림을 받기 시작했는지 (라운지 그림이 다 뜬 다음. 바 장식은 바가 화면에 가까워지면, 아니면 6초 뒤)
  useEffect(() => {
    if (!XMAS_ON || !go || !ref.current) return;
    if (scene === 1) { setDay(true); return; }
    const start = () => { clearTimeout(timer); io.disconnect(); setDay(true); };
    const timer = setTimeout(start, 6000), io = new IntersectionObserver(([e]) => { if (e.isIntersecting) start(); }, { rootMargin: "25%" });
    io.observe(ref.current);
    return () => { clearTimeout(timer); io.disconnect(); };
  }, [scene, go]);
  // 밤 그림이 다 온 장식부터 낮 → 밤으로 바뀜 (받는 동안 장식이 비지 않게)
  const ready = (e: React.SyntheticEvent<HTMLImageElement>) => e.currentTarget.parentElement?.classList.add(styles.ready);
  const shown = (e: React.SyntheticEvent<HTMLImageElement>) => e.currentTarget.classList.add(styles.shown);
  return (
    <div ref={ref} className={`${styles.xmas} ${dark ? styles.dark : ""}`} aria-hidden="true">
      {day && XMAS.filter((p) => p.scene === scene && !!p.back === back).map((p, i) => (
        <span key={p.name} data-follow={p.follow} className={`${styles.piece} ${p.move ? styles[p.move] : ""}`}
          style={{ left: `${p.pos[0]}%`, top: `${p.pos[1]}%`, width: `${p.pos[2]}%`, height: `${p.pos[3]}%`, transformOrigin: p.origin, "--d": `${(i * 0.05).toFixed(2)}s`, "--t": `${(3.4 + ((i * 7) % 5) * 0.45).toFixed(2)}s` } as React.CSSProperties}>
          {!p.night && <img className={styles.day} src={src(p.name, "d")} alt="" draggable={false} onLoad={shown} />}
          {night && <img className={styles.night} src={src(p.name, "n")} alt="" draggable={false} fetchPriority={dark ? "auto" : "low"} onLoad={ready} />}
        </span>
      ))}
    </div>
  );
}
