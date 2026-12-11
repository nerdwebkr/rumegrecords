"use client";

import { useEffect, useRef } from "react";
import styles from "./Snow.module.css";

// ── 바 창밖에 내리는 눈 (불 끄면, 2026-11-25 사장님) ──
// 바 그림(2016×1472) 안 창 모양대로 오려서, 커피머신·턴테이블을 안 가림. 손그림처럼 크기가 들쭉날쭉한 하얀 점 + 중간중간 결정 모양 눈
// (눈 쌓인 트리 두 그루는 사장님이 별로라고 해서 뺌 — 그리는 법은 art/trees.js 에 남김)
const SCENE = { w: 2016, h: 1472 };
// 창 모양 (그림 좌표): 창틀 윗선 → 오른쪽 세로선 → 턴테이블 판 가장자리 → 커피머신 → 왼쪽 세로선
const WINDOW: [number, number][] = [
  [1391, 363], [1440, 376], [1500, 389], [1572, 401], [1640, 418], [1760, 446], [1880, 473], [1962, 489], [1966, 498], [1972, 640], [1980, 800], [1985, 900], [1988, 1130],
  [1930, 1092], [1860, 1044], [1810, 1012], [1735, 988], [1700, 950], [1652, 905], [1630, 868], [1600, 850], [1592, 790], [1592, 710], [1596, 655], [1586, 668], [1570, 645], [1520, 616], [1450, 588],
  [1436, 540], [1421, 478],
];
const X0 = Math.min(...WINDOW.map((p) => p[0])), X1 = Math.max(...WINDOW.map((p) => p[0])), Y0 = Math.min(...WINDOW.map((p) => p[1])), Y1 = Math.max(...WINDOW.map((p) => p[1]));
const BW = X1 - X0, BH = Y1 - Y0;
const CLIP = `polygon(${WINDOW.map(([x, y]) => `${(((x - X0) / BW) * 100).toFixed(2)}% ${(((y - Y0) / BH) * 100).toFixed(2)}%`).join(", ")})`;
const COUNT = 110, CRYSTALS = 14; // 점 눈 · 결정 모양 눈 개수

// paused = 전체 화면(LP장·술 메뉴 등)이 위를 덮고 있을 때 멈춤 (안 보이는데 계속 그리면 폰이 버벅임, 2026-11-29 최적화)
export default function Snow({ on, paused = false }: { on: boolean; paused?: boolean }) {
  const pausedRef = useRef(paused);
  const ctl = useRef<{ start: () => void; stop: () => void } | null>(null);
  useEffect(() => { pausedRef.current = paused; if (paused) ctl.current?.stop(); else ctl.current?.start(); }, [paused]);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current, ctx = cv?.getContext("2d");
    if (!on || !cv || !ctx) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; // 움직임 줄이기 = 멈춘 눈
    // 눈송이: 자리(그림 좌표) · 크기 · 떨어지는 속도 · 흔들림. 큰 눈송이일수록 가까이 있는 거라 빨리 떨어짐
    const flakes = Array.from({ length: COUNT }, () => {
      const near = Math.random() ** 1.6;
      return { x: Math.random() * BW, y: Math.random() * BH, r: 2 + near * 4.6, v: 34 + near * 62, sway: 6 + Math.random() * 16, f: 0.4 + Math.random() * 0.7, p: Math.random() * 7, sq: 0.8 + Math.random() * 0.4, a: 0.55 + near * 0.45 };
    });
    // 결정 모양 눈: 여섯 가지 + 가지마다 잔가지, 천천히 돌면서 떨어짐. 손으로 그은 것처럼 가지 길이·각도가 조금씩 다름
    const crystals = Array.from({ length: CRYSTALS }, (_, i) => {
      const R = 11 + Math.random() * 10;
      return {
        x: ((i + Math.random()) / CRYSTALS) * BW, y: Math.random() * BH, R, v: 22 + R * 1.5, sway: 10 + Math.random() * 18, f: 0.3 + Math.random() * 0.5, p: Math.random() * 7,
        turn: (Math.random() - 0.5) * 0.9, w: 1.9 + R * 0.05, a: 0.8 + Math.random() * 0.2,
        arms: Array.from({ length: 6 }, (_, k) => ({ a: (k * Math.PI) / 3 + (Math.random() - 0.5) * 0.14, l: 0.9 + Math.random() * 0.18, b: 0.5 + Math.random() * 0.14, t: 0.3 + Math.random() * 0.1 })),
      };
    });
    // 눈송이 도장 (2026-12-10 최적화): 눈송이 124개를 종이 한 장(stamp)에 미리 한 번 그려 두고, 매 장면엔 도장 찍듯 옮겨 찍기만 함 (그 전엔 매 장면 선·동그라미를 새로 그림)
    // 도장 칸 = 눈송이가 다 들어가는 정사각형, 한 줄에 COLS 개. 화면 크기가 바뀌면 그 크기에 맞춰 다시 만듦
    const COLS = 16, DOT = 20, STAR = 52; // 칸 크기 (그림 좌표): 점 눈 · 결정 눈
    const dotH = Math.ceil(COUNT / COLS) * DOT, stamp = document.createElement("canvas"), sx = stamp.getContext("2d")!;
    const makeStamp = () => {
      stamp.width = Math.ceil(COLS * STAR * scale); stamp.height = Math.ceil((dotH + Math.ceil(CRYSTALS / COLS) * STAR) * scale);
      sx.fillStyle = sx.strokeStyle = "#f7f2e6"; sx.lineCap = "round";
      flakes.forEach((s, i) => {
        sx.setTransform(scale, 0, 0, scale, ((i % COLS) + 0.5) * DOT * scale, (Math.floor(i / COLS) + 0.5) * DOT * scale);
        sx.globalAlpha = s.a; sx.beginPath(); sx.ellipse(0, 0, s.r, s.r * s.sq, s.p, 0, Math.PI * 2); sx.fill(); // 살짝 찌그러진 동그라미
      });
      crystals.forEach((s, i) => {
        sx.setTransform(scale, 0, 0, scale, ((i % COLS) + 0.5) * STAR * scale, (dotH + (Math.floor(i / COLS) + 0.5) * STAR) * scale);
        sx.globalAlpha = s.a; sx.lineWidth = s.w; sx.beginPath();
        for (const m of s.arms) {
          const L = s.R * m.l, c = Math.cos(m.a), n = Math.sin(m.a);
          sx.moveTo(0, 0); sx.lineTo(c * L, n * L);
          for (const sd of [-1, 1]) { sx.moveTo(c * L * m.b, n * L * m.b); sx.lineTo(c * L * m.b + Math.cos(m.a + sd * 0.95) * L * m.t, n * L * m.b + Math.sin(m.a + sd * 0.95) * L * m.t); }
        }
        sx.stroke();
      });
    };
    let scale = 1, raf = 0, nap: ReturnType<typeof setTimeout> | undefined, last = performance.now(), seen = true;
    const stop = () => { cancelAnimationFrame(raf); clearTimeout(nap); };
    const draw = (t: number) => {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, BW, BH);
      flakes.forEach((s, i) => {
        const x = s.x + Math.sin(t * s.f + s.p) * s.sway;
        ctx.drawImage(stamp, (i % COLS) * DOT * scale, Math.floor(i / COLS) * DOT * scale, DOT * scale, DOT * scale, x - DOT / 2, s.y - DOT / 2, DOT, DOT);
      });
      crystals.forEach((s, i) => { // 결정 눈은 천천히 돌려서 찍음
        const a = s.p + t * s.turn, c = Math.cos(a) * scale, n = Math.sin(a) * scale;
        ctx.setTransform(c, n, -n, c, (s.x + Math.sin(t * s.f + s.p) * s.sway) * scale, s.y * scale);
        ctx.drawImage(stamp, (i % COLS) * STAR * scale, (dotH + Math.floor(i / COLS) * STAR) * scale, STAR * scale, STAR * scale, -STAR / 2, -STAR / 2, STAR, STAR);
      });
    };
    const tick = (now: number) => {
      // 1초에 30장 (2026-12-10 최적화, 그 전 60장): 한 장 그리고 한 장 쉼 — 천천히 내리는 눈이라 눈으로는 거의 같고 일은 절반
      nap = setTimeout(() => { raf = requestAnimationFrame(tick); }, 20);
      const dt = Math.min(0.06, (now - last) / 1000); last = now;
      for (const s of flakes) {
        s.y += s.v * dt; s.x -= s.v * 0.12 * dt; // 왼쪽으로 조금 비스듬히
        if (s.y > BH + 8) { s.y = -8; s.x = Math.random() * BW * 1.1; }
        if (s.x < -24) s.x += BW + 48;
      }
      for (const s of crystals) {
        s.y += s.v * dt; s.x -= s.v * 0.08 * dt;
        if (s.y > BH + 24) { s.y = -24; s.x = Math.random() * BW * 1.05; }
        if (s.x < -30) s.x += BW + 60;
      }
      draw(now / 1000);
    };
    const start = () => { stop(); if (!calm && seen && !pausedRef.current) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    // 화면 크기에 맞춰 선명하게
    const size = () => { const w = cv.clientWidth, d = Math.min(devicePixelRatio || 1, 2); if (!w) return; cv.width = Math.round(w * d); cv.height = Math.round(cv.clientHeight * d); scale = cv.width / BW; makeStamp(); draw(performance.now() / 1000); };
    const ro = new ResizeObserver(size); ro.observe(cv); size();
    // 라운지를 보고 있을 땐 쉬기 (바가 화면에 보일 때만 움직임)
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; start(); }); io.observe(cv);
    ctl.current = { start, stop };
    start();
    return () => { stop(); ro.disconnect(); io.disconnect(); ctl.current = null; };
  }, [on]);

  return (
    <div aria-hidden="true" className={`${styles.snow} ${on ? styles.on : ""}`}
      style={{ left: `${(X0 / SCENE.w) * 100}%`, top: `${(Y0 / SCENE.h) * 100}%`, width: `${(BW / SCENE.w) * 100}%`, height: `${(BH / SCENE.h) * 100}%`, clipPath: CLIP }}>
      <canvas ref={ref} />
    </div>
  );
}
