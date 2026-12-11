// 라운지 크리스마스 장식 — 낮(불 켜짐 = 먹색 선 + 차분한 색) / 밤(불 꺼짐 = 흰 선 + 색 + 조명) 두 벌 (2026-11-25 사장님이 준 사진 두 장을 참고해 Claude 가 새로 그림)
//   사진1 = 전나무 가지에 종이공·줄무늬공·버섯·솔방울·종이별 / 불 켜진 작은 집 / 고깔 인형, 사진2 = 종이 고리·별 줄·미러볼·종이별
// 좌표 = 라운지·바 그림(2016×1472). 장식 하나가 그림 두 장(이름_d.webp 낮 · 이름_n.webp 밤, 조명은 밤만) → public/images/xmas/ + 자리 목록 components/xmasPieces.ts 를 같이 만듦
// 실행: node art/xmas.js
const sharp = require("sharp"), fs = require("fs"), path = require("path"), brush = require("./brush");
const OUT = path.join(__dirname, "../public/images/xmas"), LIST = path.join(__dirname, "../components/xmasPieces.ts");
const NIGHT = { cream: "#f7f2e6", white: "#f7f2e6", red: "#c4493f", deep: "#9c2f2c", gold: "#e8b653", green: "#8aa873", dark: "#5f7f57", wood: "#b48a5c", pink: "#dc9c94", blue: "#8fb3c4", body: "#75716b", bulb: "#a08a56", link: "#f7f2e6" };
// cream = 테두리 선 (낮엔 먹색), white = 흰 칠 (버섯 점·줄무늬), link = 종이 고리 중 흰 것
const DAY = { cream: "#1f1b18", white: "#fffaf0", red: "#b9554c", deep: "#8f3834", gold: "#cfa24a", green: "#7f9a69", dark: "#57765a", wood: "#9a764c", pink: "#cf938b", blue: "#7f9fae", body: "#efe7d8", bulb: "#cfa24a", link: "#b8ab94" };
let C = NIGHT;
const OFF = ["house1", "house2", "doll1", "doll2"]; // 뺀 장식 (2026-11-25 사장님: LP장 위 작은 집 두 채 · 소파 위 인형 둘 빼기). 다시 넣으려면 여기서 지우고 실행
const pieces = [];
let B; // 지금 그리는 붓
const S = (pts, w = 5, c = C.cream, j = 0.55) => B.stroke(pts, w, j, c);
const rnd = () => B.rnd(), j = (v) => (rnd() - 0.5) * v;
const ring = (cx, cy, rx, ry = rx, w = 4.4, c = C.cream, a0 = -1.9) => S(Array.from({ length: 13 }, (_, i) => { const a = a0 + (i / 11.5) * Math.PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; }), w, c);
// 왔다 갔다 칠하기: 높이 t(0~1)마다 왼쪽·오른쪽 끝을 알려 주는 함수
const scrib = (y0, y1, f, w, c, step = 0.75) => { const n = Math.max(3, Math.round((y1 - y0) / (w * step))), z = []; for (let i = 0; i <= n; i++) { const t = i / n, [l, r] = f(t); z.push([(i % 2 ? r : l) + j(1.5), y0 + (y1 - y0) * t]); } S(z, w, c, 0.3); };
const along = (pts, n) => { // 곡선 위 같은 간격 점 + 방향
  const o = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 40; k++) { const P = (q) => pts[Math.max(0, Math.min(pts.length - 1, q))], t = k / 40, f = (d) => 0.5 * (2 * P(i)[d] + (P(i + 1)[d] - P(i - 1)[d]) * t + (2 * P(i - 1)[d] - 5 * P(i)[d] + 4 * P(i + 1)[d] - P(i + 2)[d]) * t * t + (3 * P(i)[d] - P(i - 1)[d] - 3 * P(i + 1)[d] + P(i + 2)[d]) * t ** 3); o.push([f(0), f(1)]); }
  o.push(pts[pts.length - 1]); const L = [0]; for (let i = 1; i < o.length; i++) L.push(L[i - 1] + Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]));
  return Array.from({ length: n }, (_, q) => { const d = (L[L.length - 1] * q) / (n - 1); let i = 1; while (i < o.length - 1 && L[i] < d) i++; const u = (d - L[i - 1]) / Math.max(0.01, L[i] - L[i - 1]); return { x: o[i - 1][0] + (o[i][0] - o[i - 1][0]) * u, y: o[i - 1][1] + (o[i][1] - o[i - 1][1]) * u, a: Math.atan2(o[i][1] - o[i - 1][1], o[i][0] - o[i - 1][0]) }; });
};
const glow = (x, y, r, o = 0.5) => { const id = "g" + Math.round(x * 7 + y * 13 + r); B.raw(`<radialGradient id="${id}"><stop offset="0" stop-color="#ffd98a" stop-opacity="${o}"/><stop offset=".45" stop-color="#ffcf73" stop-opacity="${o * 0.35}"/><stop offset="1" stop-color="#ffcf73" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`); };
// 장식 등록: 이름, [왼쪽, 위, 오른쪽, 아래], 움직임(sway = 매달려 흔들 / blink = 반짝 / 없음), 그리기
// night = 밤에만 있는 것(조명), follow = 커서를 올리면 커지는 라운지 그림에 붙어 있는 장식(같이 커짐)
const twigs = (pts, n, len, fade) => along(pts, n).forEach((p, i) => { const f = fade ? 1 - (i / n) * 0.55 : 0.8 + 0.2 * Math.sin(i * 0.7); for (const sd of [-1, 1]) for (let q = 0; q < 2; q++) { const a = p.a + sd * (0.5 + rnd() * 0.55), l = len * f * (0.7 + rnd() * 0.5); S([[p.x, p.y], [p.x + Math.cos(a) * l * 0.5, p.y + Math.sin(a) * l * 0.5], [p.x + Math.cos(a) * l, p.y + Math.sin(a) * l + 2]], [4, 2.2], rnd() > 0.45 ? C.green : C.dark, 0.3); } }); // 전나무 잎
const piece = (name, box, move, draw, { night = false, follow = "", scene = 1, back = false } = {}) => pieces.push({ name, box, move, draw, night, follow, scene, back }); // scene 1 = 라운지, 2 = 바 / back = 라운지 그림(소파·스탠드)보다 뒤에 깖

// ── 매달 것들 ──
const ribbon = (x, y0, y1) => { S([[x - 1, y0], [x + 2, (y0 + y1) / 2], [x, y1]], 5, C.red); };
const bow = (x, y, k = 1) => { S([[x, y], [x - 16 * k, y - 11 * k], [x - 24 * k, y + 1], [x - 14 * k, y + 7 * k], [x, y]], 5 * k, C.red); S([[x, y], [x + 16 * k, y - 11 * k], [x + 24 * k, y + 1], [x + 14 * k, y + 7 * k], [x, y]], 5 * k, C.red); S([[x, y], [x - 9 * k, y + 16 * k], [x - 13 * k, y + 29 * k]], 4.4 * k, C.red); S([[x, y], [x + 8 * k, y + 15 * k], [x + 14 * k, y + 27 * k]], 4.4 * k, C.red); };
const paperBall = (x, y, r) => { ring(x, y, r, r * 1.02, 5); for (const q of [-0.66, -0.36, 0.36, 0.66]) S([[x, y - r], [x + r * q * 1.1, y - r * 0.45], [x + r * q * 1.25, y], [x + r * q * 1.1, y + r * 0.45], [x, y + r]], 3); S([[x - 4, y - r], [x - 7, y], [x - 4, y + r]], 5, C.red); S([[x + 3, y - r], [x + 5, y], [x + 3, y + r]], 5, C.red); };
const stripeBall = (x, y, r) => { ring(x, y, r, r, 4.6); for (const q of [-0.72, -0.27, 0.2, 0.66]) S([[x + q * 5, y - r * 0.95], [x + r * q, y], [x + q * 5, y + r * 0.95]], r * 0.2, C.red); S([[x - 5, y - r - 4], [x + 5, y - r - 4]], 5, C.gold); };
const mushroom = (x, y, k) => { scrib(y - 26 * k, y, (t) => { const w = 40 * k * Math.sin(0.25 + t * 1.3); return [x - w, x + w]; }, 6 * k, C.red); S([[x - 40 * k, y - 2], [x - 30 * k, y - 22 * k], [x, y - 33 * k], [x + 30 * k, y - 22 * k], [x + 40 * k, y - 2]], 4.6 * k, C.red); S([[x - 41 * k, y], [x, y + 5 * k], [x + 41 * k, y]], 4.4 * k, C.red);
  for (const [a, b] of [[-20, -9], [-4, -22], [14, -11], [27, -6], [-30, -3]]) S([[x + a * k, y + b * k], [x + a * k + 1, y + b * k]], 7 * k, C.white);
  S([[x - 11 * k, y + 6 * k], [x - 10 * k, y + 26 * k], [x - 16 * k, y + 44 * k], [x, y + 51 * k], [x + 15 * k, y + 44 * k], [x + 10 * k, y + 26 * k], [x + 11 * k, y + 6 * k]], 4.4 * k); };
const pinecone = (x, y, k) => { // 달걀 모양으로 칠하고 비늘을 얹음 (위가 넓고 아래가 뾰족)
  const half = (t) => 27 * k * Math.sin(Math.PI * (0.16 + t * 0.78)) ** 0.8 * (1.12 - t * 0.34);
  scrib(y - 38 * k, y + 40 * k, (t) => [x - half(t), x + half(t)], 5 * k, "#6f4f34", 0.6);
  for (let i = 0; i < 6; i++) { const t = 0.08 + i * 0.16, w = half(t) * 1.02, yy = y - 38 * k + t * 78 * k, n = i % 2 ? 3 : 2; for (let q = 0; q < n; q++) { const u = n === 2 ? (q ? 0.5 : -0.5) : q - 1, sx = x + u * w * 0.8, hw = w * 0.4; S([[sx - hw, yy - 1 * k], [sx, yy + 9 * k], [sx + hw, yy - 1 * k]], 4.2 * k, C.wood, 0.4); } }
  S([[x - 5 * k, y - 43 * k], [x + 5 * k, y - 42 * k]], 7 * k, C.wood); };
// 종이별: 손으로 휙휙 그은 것처럼 — 뾰족한 끝마다 길이·각도가 다르고, 변이 살짝 휘고, 선 끝이 서로 삐져나오고, 접힌 면에 빗금 (2026-11-25 사장님 "너무 올곧아서 그림체 냄새가 안 나")
const paperStar = (x, y, R, n, c = C.cream) => {
  const k = Math.min(1, 0.45 + R / 130), tip = [], dip = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n + j(0.2), r = R * (0.82 + rnd() * 0.26), b = -Math.PI / 2 + ((i + 0.5) * 2 * Math.PI) / n + j(0.18), q = R * (0.34 + rnd() * 0.12);
    tip.push([x + Math.cos(a) * r, y + Math.sin(a) * r, a]); dip.push([x + Math.cos(b) * q, y + Math.sin(b) * q]);
  }
  const line = (p, q, w, over0, over1, bend) => { // p → q 로 긋되 양 끝이 조금 삐져나오고 가운데가 휨
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, o = bend * L;
    S([[p[0] - ux * over0, p[1] - uy * over0], [(p[0] + q[0]) / 2 - uy * o, (p[1] + q[1]) / 2 + ux * o], [q[0] + ux * over1, q[1] + uy * over1]], [w, w * 0.78], c, 0.9);
  };
  for (let i = 0; i < n; i++) {
    const t = tip[i], d0 = dip[(i + n - 1) % n], d1 = dip[i];
    line(d0, t, 5 * k, R * 0.04, R * (0.02 + rnd() * 0.07), j(0.1)); line(t, d1, 5 * k, R * (0.01 + rnd() * 0.06), R * (0.03 + rnd() * 0.05), j(0.1));
    line([x + j(R * 0.1), y + j(R * 0.1)], [x + (t[0] - x) * (0.72 + rnd() * 0.2), y + (t[1] - y) * (0.72 + rnd() * 0.2)], 3.6 * k, 0, 0, j(0.06)); // 접힌 선 (끝까지 안 감)
    if (i % 3 !== 2) line([x + (d1[0] - x) * 0.25, y + (d1[1] - y) * 0.25], d1, 3 * k, 0, 0, j(0.08));
    if (i % 2 === 0) for (let h = 0; h < 3; h++) { const u = 0.34 + h * 0.17 + j(0.04), m = [x + (t[0] - x) * u, y + (t[1] - y) * u], e = [d1[0] + (t[0] - d1[0]) * u * 0.9, d1[1] + (t[1] - d1[1]) * u * 0.9]; S([m, [m[0] + (e[0] - m[0]) * 0.8, m[1] + (e[1] - m[1]) * 0.8]], 2.6 * k, c, 0.7); } // 빗금
  }
};
const paperTree = (x, y, k) => { let top = y - 48 * k; for (let i = 0; i < 3; i++) { const w = (22 + i * 13) * k, h = 34 * k, t0 = top + i * 25 * k; S([[x, t0], [x - w * 0.55, t0 + h * 0.65], [x - w, t0 + h]], 4.4 * k); S([[x, t0], [x + w * 0.55, t0 + h * 0.65], [x + w, t0 + h]], 4.4 * k); S([[x - w, t0 + h], [x - w * 0.4, t0 + h + 5 * k], [x + w * 0.35, t0 + h + 4 * k], [x + w, t0 + h]], 4.2 * k); for (const q of [-0.5, 0, 0.5]) S([[x + q * 6, t0 + 12 * k], [x + w * q, t0 + h]], 2.6 * k); } };
const disco = (x, y, r) => { ring(x, y, r, r, 5); for (const q of [-0.6, -0.2, 0.2, 0.6]) { const w = Math.sqrt(1 - q * q) * r; S([[x - w, y + q * r - 2], [x, y + q * r + 4], [x + w, y + q * r - 2]], 3); S([[x + q * 4, y - r], [x + r * q * 1.1, y], [x + q * 4, y + r]], 3); } for (const [a, b] of [[-0.32, -0.42], [0.36, -0.02], [-0.02, 0.38], [-0.62, 0.1]]) S([[x + a * r - 4, y + b * r], [x + a * r + 4, y + b * r]], r * 0.2, C.gold); };
const star5 = (x, y, R, c, rot = 0) => { const p = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + rot + (i * Math.PI) / 5, r = i % 2 ? R * 0.45 : R; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }); p.forEach((q, i) => { S([q, p[(i + 1) % 10]], 3.6, c, 0.2); S([[x, y], q], R * 0.34, c === C.cream && C === DAY ? "none" : c, 0.1); }); };

// ── 1. 전나무 가지 (왼쪽 ~ 가운데 위) ──
const BR = [[150, 205], [310, 172], [520, 152], [740, 150], [950, 164], [1120, 146], [1235, 112]];
piece("branch", [90, 40, 1320, 290], "", () => {
  const twig = (pts, n, len, fade) => along(pts, n).forEach((p, i) => { const f = fade ? 1 - (i / n) * 0.55 : 0.8 + 0.2 * Math.sin(i * 0.7); for (const sd of [-1, 1]) for (let q = 0; q < 2; q++) { const a = p.a + sd * (0.5 + rnd() * 0.55), l = len * f * (0.7 + rnd() * 0.5); S([[p.x, p.y], [p.x + Math.cos(a) * l * 0.5, p.y + Math.sin(a) * l * 0.5], [p.x + Math.cos(a) * l, p.y + Math.sin(a) * l + 2]], [4, 2.2], rnd() > 0.45 ? C.green : C.dark, 0.3); } });
  S(BR, 7, C.wood); twig(BR, 118, 27, false);
  for (const t of [[[300, 172], [252, 205], [196, 254]], [[520, 152], [470, 190], [430, 214]], [[600, 150], [660, 110], [720, 84]], [[760, 150], [810, 188], [862, 208]], [[960, 164], [1020, 118], [1086, 92]], [[1080, 152], [1010, 196], [960, 214]], [[1190, 126], [1240, 160], [1282, 190]], [[200, 195], [150, 176], [112, 180]], [[1180, 130], [1224, 86], [1262, 62]]]) { S(t, 4.6, C.wood); twig(t, 22, 22, true); }
  for (const [x, y] of [[262, 196], [276, 206], [486, 176], [498, 186], [846, 196], [858, 190], [1036, 120], [1048, 112], [1244, 160], [640, 128]]) S([[x, y], [x + 1, y]], 9, C.red, 0.1); // 빨간 열매
});
// 가지에 매단 것 (이름, 가운데 x, 매단 y, 물건 가운데 y, 반너비, 반높이, 그리기)
const hang = (name, x, y0, y, hw, hh, top, draw) => piece(name, [x - hw, y0 - 6, x + hw, y + hh], "sway", () => { ribbon(x, y0, top); draw(); });
hang("ball1", 212, 192, 410, 72, 72, 350, () => paperBall(212, 412, 60));
hang("ball2", 326, 172, 300, 44, 46, 266, () => stripeBall(326, 304, 36));
hang("mush1", 412, 162, 448, 50, 62, 414, () => mushroom(412, 446, 0.98));
hang("cone1", 556, 152, 236, 38, 46, 196, () => pinecone(556, 240, 0.86));
hang("tree1", 690, 150, 244, 56, 56, 196, () => paperTree(690, 246, 0.94));
hang("ball3", 818, 152, 246, 40, 42, 216, () => stripeBall(818, 250, 31));
hang("mush2", 918, 160, 244, 40, 46, 222, () => mushroom(918, 246, 0.74));
hang("star1", 1078, 152, 298, 98, 98, 212, () => paperStar(1078, 300, 88, 8));
hang("cone2", 1196, 126, 280, 44, 54, 232, () => { bow(1196, 226); pinecone(1196, 284, 0.95); });

// ── 2. 종이 고리 + 별 줄 (오른쪽 위) ──
const chain = (pts, n) => along(pts, n).forEach((p, i) => { const c = [C.red, C.gold, C.link, C.green, C.pink, C.blue][(i * 5 + (i >> 1)) % 6], w = i % 2 ? 4.5 : 8.5, L = 12.5; S(Array.from({ length: 10 }, (_, k) => { const a = (k / 8.6) * Math.PI * 2, u = Math.cos(a) * L, v = Math.sin(a) * w; return [p.x + u * Math.cos(p.a) - v * Math.sin(p.a), p.y + u * Math.sin(p.a) + v * Math.cos(p.a)]; }), 4.4, c, 0.3); });
piece("chain", [1150, 20, 2016, 480], "", () => {
  const st = [[1150, 66], [1320, 118], [1500, 132], [1680, 96], [1850, 112], [2010, 44]]; S(st, 2.4); // 별 줄
  along(st, 13).forEach((p, i) => { if (i) star5(p.x, p.y + 9, i % 3 === 1 ? 15 : 11, i % 2 ? C.gold : C.cream, j(0.8)); });
  chain([[1232, 92], [1310, 186], [1430, 236], [1545, 208], [1638, 84]], 27);
  chain([[1638, 84], [1712, 176], [1812, 204], [1920, 164], [1990, 66]], 25);
  chain([[1988, 70], [1980, 190], [1990, 310], [1984, 452]], 18);
  S([[1638, 78], [1600, 180], [1570, 260]], 5, C.pink); S([[1642, 80], [1612, 190], [1590, 250]], 4, C.gold); // 늘어진 리본
});
piece("disco", [1586, 78, 1724, 396], "sway", () => { S([[1655, 84], [1656, 190], [1655, 282]], 3); S([[1648, 284], [1662, 284]], 6, C.gold); disco(1655, 336, 50); });
piece("sparkA", [1560, 260, 1750, 420], "blinkA", () => { for (const [x, y, r] of [[1584, 300, 11], [1728, 352, 13], [1612, 396, 9]]) { S([[x - r, y], [x + r, y]], 3); S([[x, y - r], [x, y + r]], 3); } }, { night: true });
piece("sparkB", [1560, 250, 1750, 420], "blinkB", () => { for (const [x, y, r] of [[1718, 284, 12], [1606, 268, 9], [1704, 404, 9]]) { S([[x - r, y], [x + r, y]], 3); S([[x, y - r], [x, y + r]], 3); } }, { night: true });
piece("starGlow", [1756, 254, 1964, 462], "glow", () => glow(1860, 358, 100, 0.6), { night: true }); // 금색 별 안쪽 불빛
piece("star2", [1782, 196, 1938, 440], "sway", () => { S([[1860, 204], [1861, 250], [1860, 284]], 3, C.gold); paperStar(1860, 358, 70, 9, C.gold); });
piece("star3", [1494, 214, 1590, 402], "sway", () => { S([[1542, 222], [1543, 270], [1542, 302]], 3); paperStar(1542, 350, 44, 8); });

// ── 3. 꼬마전구 (편지 액자 위 · LP장) : 줄 + 반짝이는 전구 두 벌 ──
const W1 = [[482, 314], [600, 356], [722, 320], [852, 360], [978, 312]], W2 = [[1476, 650], [1590, 706], [1706, 662], [1836, 722], [2008, 668]];
const bulb = (p) => { S([[p.x, p.y], [p.x, p.y + 6]], 4.6, C.green, 0.2); S([[p.x, p.y + 9], [p.x, p.y + 13], [p.x, p.y + 19]], [12, 6], C.gold, 0.1); S([[p.x - 1.6, p.y + 10], [p.x - 1.6, p.y + 12.5]], 2.6, C.white, 0); };
const bulbs = (pts, n) => along(pts, n + 2).slice(1, -1);
const off = (p) => { S([[p.x, p.y], [p.x, p.y + 6]], 4.6, C.green, 0.2); S([[p.x, p.y + 9], [p.x, p.y + 13], [p.x, p.y + 19]], [12.5, 6.5], C.cream, 0.1); S([[p.x, p.y + 9.5], [p.x, p.y + 13], [p.x, p.y + 18]], [8.4, 3], C.bulb, 0.1); }; // 꺼진 전구
piece("wire1", [470, 296, 992, 396], "", () => { S(W1, 3); bulbs(W1, 14).forEach(off); }, { follow: "letters" }); piece("wire2", [1466, 636, 2016, 760], "", () => { S(W2, 3); bulbs(W2, 15).forEach(off); }, { follow: "lpshelf" });
for (const [nm, pts, n, box, follow] of [["lights1", W1, 14, [440, 270, 1020, 430], "letters"], ["lights2", W2, 15, [1436, 616, 2016, 800], "lpshelf"]]) for (const ab of ["A", "B"]) piece(nm + ab, box, "blink" + ab, () => bulbs(pts, n).forEach((p, i) => { if ((i % 2 ? "B" : "A") === ab) { glow(p.x, p.y + 14, 34, 0.6); bulb(p); } }), { night: true, follow });

// ── 4. LP장 위 불 켜진 작은 집 ──
const house = (x, y, w, h, rows, cols) => { glow(x + w / 2, y - h * 0.45, h * 0.85, 0.32); const r = w * 0.55; S([[x, y], [x + 1, y - h * 0.5], [x, y - h]], 4.6); S([[x + w, y], [x + w - 1, y - h * 0.5], [x + w, y - h]], 4.6); S([[x - 3, y], [x + w + 3, y]], 4.6); S([[x - 6, y - h + 3], [x + w / 2, y - h - r], [x + w + 6, y - h + 3]], 4.6); S([[x + w * 0.74, y - h - r * 0.5], [x + w * 0.74, y - h - r * 1.05], [x + w * 0.9, y - h - r * 1.05], [x + w * 0.9, y - h - r * 0.25]], 4); for (let a = 0; a < rows; a++) for (let b = 0; b < cols; b++) { const wx = x + (w * (b + 0.5)) / cols, wy = y - h * 0.12 - ((h * 0.8) * (a + 0.4)) / rows; scrib(wy - 6, wy + 6, () => [wx - 3.6, wx + 3.6], 4, C.gold, 0.6); } };
piece("house1", [1490, 420, 1650, 690], "", () => house(1549, 629, 48, 96, 4, 2));
piece("house2", [1900, 510, 2016, 700], "", () => house(1944, 648, 52, 58, 2, 2));

// ── 5. 소파 위 고깔 인형 둘 ──
const doll = (x, y, coat, tall) => { // y = 앉은 자리
  scrib(y - 158 - tall, y - 92, (t) => [x + 8 - 10 * t - 19 * t, x + 8 - 10 * t + 23 * t], 5.4, C.red, 0.7); S([[x - 22, y - 91], [x - 4, y - 130], [x + 9, y - 162 - tall], [x + 14, y - 128], [x + 24, y - 92]], 4.8, C.red); // 고깔모자
  S([[x - 24, y - 91], [x, y - 87], [x + 26, y - 92]], 5.4, C.deep);
  scrib(y - 88, y - 56, (t) => { const w = 18 * Math.sin(0.35 + t * 2.45); return [x - w, x + w]; }, 6, "#ecd9c0", 0.6); ring(x, y - 72, 20, 18, 4); // 얼굴
  for (const e of [-7, 8]) S([[x + e, y - 74], [x + e + 1, y - 74]], 5, "#3a2f28", 0); S([[x - 4, y - 64], [x + 1, y - 62], [x + 6, y - 64]], 3, "#3a2f28"); for (const e of [-13, 14]) S([[x + e, y - 67], [x + e + 2, y - 67]], 6, C.pink, 0);
  if (coat) scrib(y - 50, y + 2, (t) => [x - 14 - 16 * t, x + 14 + 16 * t], 5.6, C.red, 0.55); else { scrib(y - 50, y + 3, (t) => [x - 13 - 16 * t, x + 13 + 16 * t], 6, C.body, 0.5); for (let q = 0; q < 5; q++) S([[x - 14 - 3 * q, y - 47 + q * 11], [x + 14 + 3 * q, y - 47 + q * 11]], 4.4, q % 2 ? C.white : C.green); }
  S([[x - 13, y - 52], [x - 24, y - 24], [x - 30, y + 4]], 4.6); S([[x + 13, y - 52], [x + 24, y - 24], [x + 30, y + 4]], 4.6); S([[x - 31, y + 4], [x, y + 8], [x + 31, y + 4]], 4.6);
  S([[x - 14, y - 46], [x - 33, y - 24], [x - 36, y - 6]], 5); S([[x + 14, y - 46], [x + 33, y - 24], [x + 37, y - 6]], 5); // 팔
  for (const sd of [-1, 1]) { for (let q = 0; q < 6; q++) S([[x + sd * 11 - 6, y + 13 + q * 8], [x + sd * 11 + 6, y + 13 + q * 8]], 4.4, q % 2 ? C.red : C.white); S([[x + sd * 11 - 8, y + 62], [x + sd * 11 + sd * 7, y + 64]], 10, C.red); } // 줄무늬 다리 + 신발
};
piece("doll1", [150, 758, 246, 1026], "", () => doll(193, 948, true, 8), { follow: "sofa" }); // 스탠드 왼쪽 (2026-11-25 오른쪽에서 옮김)
piece("doll2", [210, 780, 306, 1028], "", () => doll(256, 952, false, -10), { follow: "sofa" });

// ── 6. 바 (간단하게만, 2026-11-25): 천장 아래 꼬마전구 한 줄 + 선반 사이 벽에 작은 리스 ──
const W3 = [[326, 230], [456, 270], [600, 216], [764, 264], [930, 200], [1086, 236], [1254, 184]];
piece("bar_wire", [312, 168, 1270, 310], "", () => { S(W3, 3); bulbs(W3, 22).forEach(off); }, { scene: 2 });
for (const ab of ["A", "B"]) piece("bar_lights" + ab, [282, 150, 1296, 350], "blink" + ab, () => bulbs(W3, 22).forEach((p, i) => { if ((i % 2 ? "B" : "A") === ab) { glow(p.x, p.y + 14, 34, 0.6); bulb(p); } }), { night: true, scene: 2 });
piece("bar_wreath", [676, 306, 862, 520], "", () => {
  const cx = 769, cy = 408, rr = 50; S([[768, 318], [769, 340], [769, 360]], 3.4, C.red);
  for (let q = 0; q < 2; q++) for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2 + j(0.1), r0 = rr + j(12), px = cx + Math.cos(a) * r0, py = cy + Math.sin(a) * r0; for (const sd of [-1, 1]) { const b = a + Math.PI / 2 + sd * (0.35 + rnd() * 0.75), l = 15 + rnd() * 10; S([[px, py], [px + Math.cos(b) * l * 0.5, py + Math.sin(b) * l * 0.5], [px + Math.cos(b) * l, py + Math.sin(b) * l]], [4, 2.2], rnd() > 0.45 ? C.green : C.dark, 0.3); } }
  for (const a of [0.4, 1.15, 2.2, 2.95, 3.75, 4.5, 5.5]) { const px = cx + Math.cos(a) * (rr + j(16)), py = cy + Math.sin(a) * (rr + j(16)); S([[px, py], [px + 1, py]], 9, C.red, 0.1); }
  bow(cx, cy + rr + 4, 1.25);
}, { scene: 2 });
// 창틀 위 전나무 가지 + 작은 장식 셋 (2026-11-25 "바에 장식 좀만 더")
const BW = [[1372, 346], [1480, 380], [1600, 404], [1760, 444], [1880, 470], [1986, 498]];
piece("bar_branch", [1330, 290, 2016, 560], "", () => {
  S(BW, 6, C.wood); twigs(BW, 60, 23, false);
  for (const t of [[[1440, 368], [1480, 340], [1524, 328]], [[1660, 420], [1628, 446], [1588, 462]], [[1800, 452], [1848, 432], [1896, 430]], [[1920, 480], [1888, 508], [1850, 520]]]) { S(t, 4.2, C.wood); twigs(t, 15, 19, true); }
  for (const [x, y] of [[1410, 360], [1420, 368], [1560, 400], [1700, 426], [1710, 434], [1846, 458], [1940, 490]]) S([[x, y], [x + 1, y]], 8.5, C.red, 0.1);
}, { scene: 2 });
const hang2 = (name, x, y0, y, hw, hh, top, draw) => piece(name, [x - hw, y0 - 6, x + hw, y + hh], "sway", () => { S([[x - 1, y0], [x + 1, (y0 + top) / 2], [x, top]], 4.4, C.red); draw(); }, { scene: 2 });
hang2("bar_ball", 1516, 388, 466, 34, 36, 438, () => stripeBall(1516, 468, 25));
hang2("bar_star", 1652, 416, 536, 56, 60, 484, () => paperStar(1652, 538, 46, 8));
hang2("bar_cone", 1806, 454, 556, 36, 44, 520, () => pinecone(1806, 560, 0.8));
// 왼쪽 벽 천장에 매단 종이별 · 줄무늬공
hang2("bar_star2", 208, 226, 418, 60, 64, 364, () => paperStar(208, 420, 48, 9, C.gold));
hang2("bar_ball2", 280, 216, 338, 36, 38, 308, () => stripeBall(280, 340, 26));

// 바 테이블 위 선물 상자 둘(컵 오른쪽) · 초(케이크 왼쪽, 밤에 불) (2026-11-25 "bar에도 좀만 더")
const gift = (x, y, w, h, c, rib) => { // x·y = 왼쪽 아래
  scrib(y - h + 4, y - 3, () => [x + 4, x + w - 4], 6, c, 0.7);
  S([[x - 2, y - h], [x + 1, y - h / 2], [x, y]], 4.6); S([[x + w + 1, y - h - 2], [x + w - 1, y - h / 2], [x + w, y + 1]], 4.6); S([[x - 4, y + 1], [x + w / 2, y + 3], [x + w + 4, y]], 4.6); S([[x - 8, y - h], [x + w / 2, y - h - 2], [x + w + 8, y - h + 1]], 4.6); S([[x - 8, y - h - 14], [x + w / 2, y - h - 16], [x + w + 8, y - h - 14]], 4.6); S([[x - 7, y - h - 15], [x - 8, y - h + 1]], 4.2); S([[x + w + 7, y - h - 15], [x + w + 8, y - h + 1]], 4.2); // 상자 + 뚜껑
  S([[x + w * 0.5, y - h - 14], [x + w * 0.49, y - h / 2], [x + w * 0.5, y]], 8, rib, 0.3);
  for (const sd of [-1, 1]) S([[x + w / 2, y - h - 16], [x + w / 2 + sd * 15, y - h - 32], [x + w / 2 + sd * 25, y - h - 24], [x + w / 2 + sd * 14, y - h - 16], [x + w / 2, y - h - 15]], 5, rib);
};
piece("bar_gift", [1222, 1140, 1410, 1330], "", () => { gift(1246, 1304, 78, 70, C.red, C.gold); gift(1338, 1312, 54, 46, C.green, C.red); }, { scene: 2, follow: "gift" });
piece("bar_candle", [432, 1150, 540, 1330], "", () => {
  S([[462, 1228], [463, 1260], [461, 1296]], 4.8); S([[504, 1226], [503, 1260], [505, 1296]], 4.8); ring(483, 1227, 21, 6, 4.2); S([[483, 1224], [484, 1212]], 3.4); S([[494, 1230], [496, 1244], [493, 1252]], 4); // 초 + 심지 + 흘러내린 촛농
  ring(483, 1300, 38, 10, 4.6); twigs([[452, 1304], [483, 1314], [516, 1303]], 14, 13, false); for (const [x, y] of [[462, 1308], [488, 1314], [507, 1306]]) S([[x, y], [x + 1, y]], 8, C.red, 0.1); // 받침 + 전나무 잎·열매
}, { scene: 2 });
piece("bar_flame", [383, 1098, 583, 1298], "glow", () => { glow(483, 1198, 92, 0.7); scrib(1182, 1213, (t) => { const w = 8 * Math.sin(0.2 + t * 2.5); return [483 - w, 483 + w]; }, 4, C.gold, 0.5); S([[483, 1210], [474, 1198], [479, 1188], [484, 1172], [489, 1188], [492, 1199], [483, 1210]], 3.4, C.gold); S([[483, 1204], [483, 1197]], 5, C.white, 0); }, { night: true, scene: 2 });

// ── 7. 소파 뒤 크리스마스 트리 (2026-11-25) : 아래는 소파 등받이 선에 가려지게 자름 ──
const TX = 302, T0 = 640, TK = 1.62, T1 = T0 + 272 * TK, TH = 106 * TK; // 가운데 x · 꼭대기 y · 크기 배율(꼭대기는 그대로, 아래로 커짐) · 맨 아래 가지 y · 반너비
const tp = (x, y) => [TX + (x - 205) * TK, T0 + (y - 640) * TK]; // 처음 그린 자리 → 지금 크기 자리
const BEHIND = [[50, 540], [560, 540], [560, 667], [339, 667], [337, 682], [329, 714], [319, 752], [306, 788], [297, 799], [300, 813], [560, 813], [560, 900], [470, 922], [444, 929], [430, 940], [406, 950], [390, 944], [377, 927], [346, 912], [310, 903], [290, 898], [252, 895], [222, 896], [212, 888], [199, 884], [186, 892], [168, 907], [150, 928], [136, 946], [134, 964], [128, 1000], [122, 1030], [124, 1040], [128, 1064], [40, 1064]]; // 소파 선 위쪽·왼쪽 바깥만 보임 (트리는 스탠드 뒤 — 갓 안쪽은 비우고 갓에 1/3쯤 가려짐)
const treeBulbs = [[206, 676], [184, 706], [230, 718], [196, 748], [160, 768], [244, 768], [214, 792], [172, 818], [262, 820], [138, 838], [222, 846], [284, 862], [180, 866], [120, 884], [250, 878]].concat([[170, 730], [236, 742], [208, 730], [198, 660], [217, 696], [178, 756], [226, 786], [156, 786], [252, 790], [190, 778]]).map(([x, y]) => { const p = tp(x, y); return { x: p[0], y: p[1] }; });
piece("tree", [100, 566, 510, 1064], "", () => {
  B.raw(`<clipPath id="sofa"><polygon points="${BEHIND.map((p) => p.join(",")).join(" ")}"/></clipPath><g clip-path="url(#sofa)">`);
  const N = 10;
  for (let i = N - 1; i >= 0; i--) { // 아래층부터 (윗층이 앞에 덮임)
    const t = (i + 1) / N, y = T0 + (T1 - T0) * t, w = TH * (0.12 + 0.88 * t ** 0.95), up = (T1 - T0) / N;
    scrib(y - up * 1.05, y + 4, (q) => { const h = w * (0.5 + 0.42 * q); return [TX - h * 0.9, TX + h * 0.9]; }, 7, C.dark, 0.55); // 속을 채우는 어두운 초록
    const m = 3 + Math.ceil(i * 0.75);
    for (let k = 0; k <= m; k++) { const u = -1 + (2 * k) / m + j(0.1), e = [TX + u * w * (0.92 + rnd() * 0.16), y + 5 + Math.abs(u) * 9 + j(7)], b = [TX + u * w * 0.16, y - up * 1.15]; twigs([b, [(b[0] + e[0]) / 2 + u * 5, (b[1] + e[1]) / 2 - 3], e], Math.max(5, Math.round(Math.hypot(e[0] - b[0], e[1] - b[1]) / 8)), 17, false); }
  }
  twigs([[TX, T0 + 22], [TX + 1, T0 + 6], [TX, T0 - 12]], 7, 12, true);
  // 공 · 리본 줄
  for (const [x, y, r, c] of [[218, 700, 9, C.red], [180, 734, 10, C.gold], [226, 752, 10, C.red], [204, 776, 9, C.white], [152, 800, 11, C.red], [244, 800, 10, C.gold], [196, 826, 11, C.red], [270, 846, 11, C.red], [146, 866, 10, C.gold], [214, 872, 10, C.white], [112, 902, 11, C.red], [292, 892, 9, C.gold], [197, 690, 7, C.gold], [238, 730, 7, C.white], [166, 762, 8, C.red], [232, 776, 8, C.red], [180, 792, 8, C.gold]]) { const [bx, by] = tp(x, y), q = r * 1.2; S([[bx - q * 0.3, by], [bx + q * 0.3, by]], q * 1.7, c, 0.1); ring(bx, by, q, q, 3); }
  treeBulbs.forEach(off);
  star5(TX, T0 - 24, 25, C.gold, 0.08); B.raw("</g>");
}, { back: true });
for (const ab of ["A", "B"]) piece("tree_lights" + ab, [80, 570, 530, 1060], "blink" + ab, () => { B.raw('<g clip-path="url(#sofa2)">' + `<clipPath id="sofa2"><polygon points="${BEHIND.map((p) => p.join(",")).join(" ")}"/></clipPath>`); treeBulbs.forEach((p, i) => { if ((i % 2 ? "B" : "A") === ab) { glow(p.x, p.y + 14, 30, 0.6); bulb(p); } }); B.raw("</g>"); }, { night: true, back: true });
piece("tree_star", [222, 536, 382, 696], "glow", () => glow(TX, T0 - 24, 72, 0.6), { night: true, back: true });

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const list = []; let seed = 40, sum = { d: 0, n: 0 };
  const AT = { letters: [729, 479.5], lpshelf: [1746, 635], sofa: [402.5, 1050.5], gift: [1316, 1235] }; // 따라 커질 때 기준점 = 그 그림이 커지는 기준점 (page1 자리 · .lpshelf transform-origin)
  for (const p of pieces) {
    const [l, t, r, b] = p.box, w = r - l, h = b - t; seed += 17; if (OFF.includes(p.name)) continue;
    for (const v of p.night ? ["n"] : ["d", "n"]) {
      C = v === "d" ? DAY : NIGHT; B = brush({ ink: C.cream, jitter: 0.5, seed }); p.draw(); // 같은 씨앗 = 낮·밤 모양이 똑같이 겹침
      const o = await sharp(B.svg(w, h, 2, l, t), { unlimited: true }).resize(Math.round(w * 1.35)).webp({ quality: 78, alphaQuality: 80, effort: 6 }) // 1.35배 = 큰 모니터·폰에서 선명한 만큼만 (2배는 용량만 큼)
       .toFile(path.join(OUT, p.name + "_" + v + ".webp")); sum[v] += o.size;
    }
    const pc = (x, m) => +((x / m) * 100).toFixed(2), a = AT[p.follow];
    list.push(`  { name: "${p.name}", pos: [${pc(l, 2016)}, ${pc(t, 1472)}, ${pc(w, 2016)}, ${pc(h, 1472)}], scene: ${p.scene}, move: "${p.move}"${p.night ? ", night: true" : ""}${p.back ? ", back: true" : ""}${a ? `, follow: "${p.follow}", origin: "${pc(a[0] - l, w)}% ${pc(a[1] - t, h)}%"` : ""} },`);
  }
  fs.writeFileSync(LIST, `// 자동으로 만들어진 파일 (art/xmas.js) — 라운지 크리스마스 장식 그림과 자리 (그림 2016×1472 기준 %, scene 1 = 라운지 · 2 = 바)\n// move: sway = 매달려 살랑살랑, blinkA·blinkB = 번갈아 반짝, glow = 은은하게, "" = 가만히 / night = 밤에만(조명)\n// follow = 그 라운지 그림에 커서를 올려 커질 때 같이 커짐 (origin = 기준점)\nexport const XMAS: { name: string; pos: [number, number, number, number]; scene: 1 | 2; move: "" | "sway" | "blinkA" | "blinkB" | "glow"; night?: boolean; back?: boolean; follow?: string; origin?: string }[] = [\n${list.join("\n")}\n];\n`);
  console.log(list.length + "개, 낮", Math.round(sum.d / 1024) + "KB, 밤", Math.round(sum.n / 1024) + "KB");
})();
