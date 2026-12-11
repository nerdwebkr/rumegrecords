// ── 바 선물 상자 = 이스터에그 게임 규칙 (그림은 santaDraw.ts drawDodge, 화면은 SantaGame.tsx Dodge) ── 2026-11-28 사장님
// 졸라맨 사장님이 우주를 유영하며 사방에서 날아오는 별을 피함. 중간중간 1~5호기가 떠다니며 지나가는데, 닿아도 별처럼 끝
// 맞으면 끝 → 버틴 시간 = 기록 (닉네임 적어 순위표에, 2026-12-01 사장님. 그 전 = 30초 GOAL 버티면 깜짝 선물 쿠폰 art/santa/*.coupon.*). 오른쪽 위 = 버틴 초
// (그 전 = 내 UFO로 1~4호기를 구해 지구로 + 무지개별 아이템 art/santa/*.ufo.*.backup.txt · 그 전 = 로켓·코인 미로 … art/santa/*.backup.txt)
// 어렵거나 쉬우면 아래 숫자만 고치면 됨
export const AW = 400, AH = 400;          // 판 크기 = 정사각형 (2026-11-28 사장님 "게임 화면은 정사각형", 그 전 360×480). 화면에 맞춰 늘리고 줄임
export const U = 56;                      // 떠다니는 1~5호기(졸라맨) 키 (판 단위)
export const ME = 52;                     // 사장님(졸라맨) 키 (판 단위)
const SPEED = 175;                        // 사장님 빠르기 (방향키, 1초에 판 단위)
const DOT_GAP = [0.63, 0.215];            // 별이 나오는 간격 (처음 · 가장 빠를 때, 초)
const DOT_SPEED = [97, 194];              // 별 빠르기 (처음 · 가장 빠를 때)
const RAMP = 45;                          // 이 시간(초)에 가장 어려워짐
const STAFF_FIRST = 5, STAFF_GAP = [5, 8]; // 1~5호기가 처음 나오는 때 · 그다음 간격 (초)
const R_DOT = 4, R_STAFF = 22;            // 별 크기 · 1~5호기와 닿는 거리 (몸 가운데끼리)

export type Dot = { x: number; y: number; vx: number; vy: number };
// 1~5호기: i = 0~4 (2026-12-04, 그 전 = 2~4호기 i = 1·2·3), 판을 가로질러 떠다니다 밖으로 나가면 사라짐, a = 빙글 각도
export type Floater = { i: number; x: number; y: number; vx: number; vy: number; a: number; va: number; t: number };
// ready 움직이기 전 · play 하는 중 · hit 맞음(why = 별·직원) = 끝, t = 버틴 시간(초) = 기록. (x, y) = 사장님 몸 가운데
export type Dodge = {
  mode: "ready" | "play" | "hit"; why?: "star" | "staff"; t: number; modeT: number;
  x: number; y: number; dir: number;    // dir = 마지막으로 움직인 가로 방향 (몸을 살짝 기울임)
  dots: Dot[]; floaters: Floater[]; nextDot: number; nextStaff: number;
  key: { dx: number; dy: number };      // 누르고 있는 방향키
};

export const newDodge = (): Dodge => ({ mode: "ready", t: 0, modeT: 0, x: AW / 2, y: AH * 0.6, dir: 0, dots: [], floaters: [], nextDot: 0.8, nextStaff: STAFF_FIRST, key: { dx: 0, dy: 0 } });
const lerp = (a: number, b: number, u: number) => a + (b - a) * Math.min(1, Math.max(0, u));

// 사장님 움직이기 (손가락으로 끈 만큼 · 방향키). 판 밖으로는 못 나감
export function moveBy(g: Dodge, dx: number, dy: number) {
  if (g.mode === "hit") return;
  if (g.mode === "ready" && (dx || dy)) { g.mode = "play"; g.modeT = 0; }
  g.x = Math.min(AW - ME * 0.3, Math.max(ME * 0.3, g.x + dx));
  g.y = Math.min(AH - ME * 0.55, Math.max(ME * 0.55, g.y + dy));
  g.dir = dx > 0.3 ? 1 : dx < -0.3 ? -1 : g.dir * 0.9;
}

// 판 가장자리 아무 데서 (오른쪽 위 초 표시 자리는 빼고)
function edge(rnd: () => number) {
  for (;;) {
    const s = Math.floor(rnd() * 4), u = rnd();
    const p = s === 0 ? { x: u * AW, y: -10 } : s === 1 ? { x: AW + 10, y: u * AH } : s === 2 ? { x: u * AW, y: AH + 10 } : { x: -10, y: u * AH };
    if (Math.hypot(p.x - (AW - 45), p.y - 22) > 60) return p;
  }
}

export function step(g: Dodge, dt: number, rnd: () => number = Math.random) {
  g.modeT += dt;
  if (g.mode !== "play") return;
  g.t += dt;
  if (g.key.dx || g.key.dy) { const n = Math.hypot(g.key.dx, g.key.dy); moveBy(g, (g.key.dx / n) * SPEED * dt, (g.key.dy / n) * SPEED * dt); }
  else g.dir *= 0.9;
  const hard = g.t / RAMP;
  // 별 만들기: 사장님 쪽으로 (조금 빗나가게)
  g.nextDot -= dt;
  while (g.nextDot <= 0) {
    g.nextDot += lerp(DOT_GAP[0], DOT_GAP[1], hard) * (0.7 + rnd() * 0.6);
    const p = edge(rnd), a = Math.atan2(g.y - p.y, g.x - p.x) + (rnd() - 0.5) * 0.7, v = lerp(DOT_SPEED[0], DOT_SPEED[1], hard) * (0.8 + rnd() * 0.4);
    g.dots.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v });
  }
  for (const d of g.dots) { d.x += d.vx * dt; d.y += d.vy * dt; }
  g.dots = g.dots.filter((d) => d.x > -20 && d.x < AW + 20 && d.y > -20 && d.y < AH + 20);
  // 1~5호기 (2026-12-04 사장님 "1호기부터 5호기 얼굴 사진으로", 그 전 = 2~4호기): 가끔 하나씩 가장자리에서 들어와 판을 천천히 가로질러 떠다니다(빙글빙글) 반대쪽으로 나감. 같은 직원이 동시에 둘 나오진 않음
  g.nextStaff -= dt;
  if (g.nextStaff <= 0) {
    g.nextStaff = STAFF_GAP[0] + rnd() * (STAFF_GAP[1] - STAFF_GAP[0]);
    const free = [0, 1, 2, 3, 4].filter((i) => !g.floaters.some((f) => f.i === i));
    if (free.length) {
      const i = free[Math.floor(rnd() * free.length)], p = edge(rnd), q = { x: AW * (0.25 + rnd() * 0.5), y: AH * (0.25 + rnd() * 0.5) };
      const a = Math.atan2(q.y - p.y, q.x - p.x), v = 32 + rnd() * 18;
      g.floaters.push({ i, x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: rnd() * 6.28, va: (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.6), t: 0 });
    }
  }
  for (const f of g.floaters) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.va * dt; }
  g.floaters = g.floaters.filter((f) => f.t < 2 || (f.x > -60 && f.x < AW + 60 && f.y > -60 && f.y < AH + 60));
  // 별에 맞았는지: 머리 + 몸 동그라미 둘 / 1~5호기와 닿았는지
  const parts: [number, number, number][] = [[0, -ME * 0.3, ME * 0.2], [0, ME * 0.12, ME * 0.17]];
  if (g.dots.some((d) => parts.some(([px, py, r]) => Math.hypot(d.x - (g.x + px), d.y - (g.y + py)) < r + R_DOT))) { g.mode = "hit"; g.why = "star"; g.modeT = 0; return; }
  if (g.floaters.some((f) => Math.hypot(f.x - g.x, f.y - g.y) < R_STAFF + ME * 0.15)) { g.mode = "hit"; g.why = "staff"; g.modeT = 0; }
}
