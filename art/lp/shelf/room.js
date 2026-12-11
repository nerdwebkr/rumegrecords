// LP장 화면 배경 = 사장님이 보낸 선반·턴테이블 사진(736×1308)을 가운데 두고 꽉 찬 방으로 이어 만든 그림 (2026-11-29)
//   1) 선반의 원래 LP 표지 6장 + 긴 선반 레일 2개는 지우고 빈 벽으로 (LP 와 판마다 따로 붙는 받침은 화면에서 올림, LpWall.tsx
//      2026-11-29 사장님 "선반이 자글자글 무너졌어, 따로따로 띄워 깔끔하게" — 그 전 = 레일을 양옆으로 이어 늘림)
//   3) 양옆 = 벽을 이어 만듦 (그 줄 사진 끝 벽 색 + 위쪽 빈 벽의 울퉁불퉁 질감)
//   4) LP 장식장 = 길이 2배 · 몸통(LP 칸) 높이 2/3 (2026-11-29 사장님): 윗판은 나무결을 양옆으로 이어 늘리고 양끝 모서리는 사진 모서리를 옮겨 씀,
//      사진 속 장식장은 오른쪽으로 살짝 기울어 있음(앞 모서리 왼쪽 1050 → 오른쪽 1064) → 늘린 곳도 그 높이에 맞춤 (안 맞추면 오른쪽 윗판이 깨져 보임)
//      LP 칸 3개를 두 번 이어 6칸(가운데 칸막이 하나 더) + 세로로 2/3, 양끝 나무 옆판, 짧고 뭉툭한 일자 다리 4개, 걸레받이 + 나무 바닥
//      장식장 그림자(밑 벽·바닥·옆 벽)는 장식장 밖으로 부드럽게 번지게 (네모 상자처럼 안 보이게)
//   5) 가운데서 멀어질수록 살짝 어둡게 (조명이 가운데)
// 실행: node art/lp/shelf/room.js → public/images/lp/room.webp (LpWall.tsx PH = 그림 높이 OH, LpWall.module.css 의 가로 비율 = OW/736)
// (그 전: wide.js = 장식장까지 옆으로 이어 붙임 → "가운데가 잘려 보임", make.js = 사진만, 다리 긴 판 → docs/history.md)
const sharp = require("sharp"), path = require("path");
const SRC = path.join(__dirname, "shelf_src.png"), OUT = path.join(__dirname, "../../../public/images/lp/room.webp");
const EXT = 1132;                          // 양옆으로 늘리는 폭 (사진 px) → 전체 3000
// 장식장: 사진 속 장식장(가로 0~736)을 가운데 두고 양쪽으로 368 씩 → 길이 1472 (2배)
const CX0 = -368, CX1 = 736 + 368;         // 장식장 앞면 왼쪽 · 오른쪽 끝 (사진 가로 기준)
const TILT = 0.0214;                       // 사진 속 장식장 기울기 (가로 1px 에 아래로 0.0214px)
const edgeX = (x) => Math.min(736, Math.max(0, x));
const RDROP = Math.round(TILT * 736);           // 오른쪽 끝이 왼쪽 끝보다 아래인 만큼 (16px)
const bodyTop = (x) => 1050 + TILT * edgeX(x);   // 앞면(LP 칸) 시작 줄 = 윗판 앞 모서리 바로 아래 (사진 밖은 양끝 높이 그대로)
const backTop = (x) => 900 + TILT * edgeX(x);    // 윗판 뒤 모서리 (벽과 닿는 줄)
const SRC_BOTTOM = 1306;                   // 사진 속 앞면 아래 끝 (바닥판)
const FRONT_TOP = 1050;
const FRONT_H = Math.round((SRC_BOTTOM - FRONT_TOP) * 2 / 3); // 앞면 높이 2/3
const CAB_BOTTOM = FRONT_TOP + FRONT_H + 6; // 장식장 아래 끝 (바닥판 마무리 6줄)
const PANEL = 14;                          // 옆판 두께
const FLOOR = CAB_BOTTOM + 22;             // 벽과 바닥이 만나는 줄 (장식장 뒤)
const OH = FLOOR + 68;                     // 그림 높이 (바닥 68줄)
(async () => {
  const { data: s0, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, OW = W + EXT * 2;
  const s = Buffer.from(s0);
  const at = (x, y, c) => s[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 3 + c];
  const px = (x, y) => [0, 1, 2].map((c) => at(x, y, c));
  // 벽 질감 = 위쪽 빈 벽(10~210줄)에서 (그 점 - 주변 평균)
  const blurTex = await sharp(SRC).removeAlpha().extract({ left: 0, top: 10, width: W, height: 200 }).blur(6).raw().toBuffer();
  const tex = (x, y) => { const tx = ((x % W) + W) % W, ty = ((y % 200) + 200) % 200, i = (ty * W + tx) * 3; return [0, 1, 2].map((c) => s0[((ty + 10) * W + tx) * 3 + c] - blurTex[i + c]); };
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const avg = (x0, x1, y) => { const m = [0, 0, 0]; for (let x = x0; x < x1; x++) for (let c = 0; c < 3; c++) m[c] += at(x, y, c); return m.map((v) => v / (x1 - x0)); };
  const lum = (p) => (p[0] + p[1] + p[2]) / 3;

  // 1) 원래 표지 지우기: 선반 줄 띠를 (표지 바로 위 빈 벽의 그 세로줄 색) × (그 줄 양끝 벽 밝기 ÷ 위 빈 벽 줄 밝기) 로 다시 칠함
  for (const [Y1, Y2, X1, X2, R1, R2, L0, L1, Q0, Q1] of [[226, 430, 28, 692, 200, 224, 6, 20, 700, 720], [494, 692, 34, 694, 462, 492, 10, 30, 700, 720]]) {
    const col = []; for (let x = 0; x < W; x++) { const m = [0, 0, 0]; for (let y = R1; y < R2; y++) for (let c = 0; c < 3; c++) m[c] += at(x, y, c); col.push(m.map((v) => v / (R2 - R1))); }
    const colS = col.map((_, x) => { const m = [0, 0, 0]; let n = 0; for (let k = -14; k <= 14; k++) { const xx = Math.min(W - 1, Math.max(0, x + k)); for (let c = 0; c < 3; c++) m[c] += col[xx][c]; n++; } return m.map((v) => v / n); });
    const ref = (lum(avg(L0, L1, Math.round((R1 + R2) / 2))) + lum(avg(Q0, Q1, Math.round((R1 + R2) / 2)))) / 2;
    const rowK = []; for (let y = Y1; y < Y2; y++) rowK.push((lum(avg(L0, L1, y)) + lum(avg(Q0, Q1, y))) / 2 / ref);
    const rowS = rowK.map((_, i) => { let m = 0, n = 0; for (let j = -8; j <= 8; j++) { m += rowK[Math.min(rowK.length - 1, Math.max(0, i + j))]; n++; } return m / n; });
    for (let y = Y1; y < Y2; y++) for (let x = X1; x < X2; x++) {
      const e = Math.min(x - X1, X2 - 1 - x, y - Y1), m = Math.min(1, e / 6);
      const tx = tex(x + 37, y + 91), shade = 1, i = (y * W + x) * 3;
      for (let c = 0; c < 3; c++) s[i + c] = clamp(s0[i + c] * (1 - m) + (colS[x][c] * rowS[y - Y1] + tx[c] * 0.9) * shade * m);
    }
  }
  // 긴 선반 레일(+받침대·그림자) 지우기: 레일 위아래 벽 색을 세로로 이어 칠함 (그 세로줄 밝기 그대로라 티 안 남)
  for (const [Ya, Yb, X1, X2] of [[424, 464, 14, 708], [687, 728, 22, 710]]) for (let x = X1; x < X2; x++) {
    const blk = (yy) => { const m = [0, 0, 0]; let n = 0; for (let dy = -3; dy <= 3; dy++) { const p = avg(Math.max(0, x - 8), Math.min(W, x + 9), yy + dy); for (let c = 0; c < 3; c++) m[c] += p[c]; n++; } return m.map((v) => v / n); }; // 주변 평균 (세로 줄무늬 안 생기게)
    const a = blk(Ya - 3), b = blk(Yb + 3), m = Math.min(1, Math.min(x - X1, X2 - 1 - x) / 5);
    for (let y = Ya + 1; y < Yb; y++) { const u = (y - Ya) / (Yb - Ya), tx = tex(x + 53, y + 17), i = (y * W + x) * 3; for (let c = 0; c < 3; c++) s[i + c] = clamp(s0[i + c] * (1 - m) + (a[c] * (1 - u) + b[c] * u + tx[c] * 0.9) * m); }
  }
  for (let y = 1299; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) s[(y * W + x) * 3 + c] = s[((y - 8) * W + x) * 3 + c]; // 맨 아래 흰 줄 → 바닥판 나무

  // 2) 줄마다 사진 끝 벽 색 (선반 줄은 위아래 벽 색으로 먼저 채운 뒤 부드럽게, 장식장 줄은 안 씀)
  const SHELF_ROWS = [[420, 462], [682, 724]], WALL_END = 850;
  const edgeColor = (x0, x1, skip = []) => { const rows = []; for (let y = 0; y < H; y++) rows.push(avg(x0, x1, Math.min(y, WALL_END)));
    for (const [a, b] of skip) for (let y = a; y <= b; y++) { const k = (y - a) / (b - a); rows[y] = rows[a - 1].map((v, c) => v * (1 - k) + rows[b + 1][c] * k); }
    return rows.map((_, y) => { const m = [0, 0, 0]; let n = 0; for (let k = -45; k <= 45; k++) { const yy = Math.min(H - 1, Math.max(0, y + k)); for (let c = 0; c < 3; c++) m[c] += rows[yy][c]; n++; } return m.map((v) => v / n); }); };
  const wallL = edgeColor(24, 44, SHELF_ROWS), wallR = edgeColor(704, 720);
  // 벽 색: 아래로 갈수록 조금 어둡게, 가로는 왼쪽 벽 ~ 오른쪽 벽 사이를 부드럽게 (사진 폭 안팎 같은 식 → 이음매 없음)
  const wallBase = (x, y) => { const yy = Math.min(y, H - 1), k = y > WALL_END ? 1 - 0.16 * ss(WALL_END, FLOOR, y) : 1, u = Math.min(1, Math.max(0, x / W)), l = wallL[yy], r = wallR[yy]; return l.map((v, c) => (v * (1 - u) + r[c] * u) * k); };
  const sideWall = (x, y) => wallBase(x < 0 ? 0 : x >= W ? W - 1 : x, y);
  // 장식장 그림자: inside = 장식장(옆판 포함) 안쪽일수록 1, 밖으로 40px 에 걸쳐 0 으로
  const inside = (x) => ss(-40, 24, Math.min(x - (CX0 - PANEL), CX1 + PANEL - 1 - x));
  const wall = (ox, x, y) => { const b = sideWall(x, y), t = tex(ox, y);
    const under = y >= CAB_BOTTOM ? 0.42 * (1 - 0.45 * ss(CAB_BOTTOM, FLOOR, y)) * inside(x) : 0;  // 장식장 밑 = 진하게
    const nearSide = Math.min(Math.abs(x - (CX0 - PANEL)), Math.abs(x - (CX1 + PANEL - 1)));
    const side = y < CAB_BOTTOM && y > 900 ? 0.14 * (1 - ss(0, 46, nearSide)) * ss(950, 1010, x < 368 ? y : y - RDROP) : 0; // 장식장 옆 벽 = 옆판 가까이 살짝
    const k = 1 - under - side; return b.map((v, c) => (v + t[c] * 0.9) * k); };

  // 사진 벽 줄 양끝은 이어 만든 벽과 섞음 (선반·스피커·병이 가까운 줄은 좁게)
  const bwRaw = (y, left) => left ? 110 : (y >= 850 && y < 932) ? 30 : 110; // 선반 레일·표지를 지웠으니 넓게 섞음 (오른쪽 병·주황 물건 줄만 좁게)
  const bwRow = [true, false].map((left) => Array.from({ length: H }, (_, y) => { let m = 0, n = 0; for (let k = -10; k <= 10; k++) m += bwRaw(Math.min(H - 1, Math.max(0, y + k)), left), n++; return Math.min(bwRaw(y, left), m / n); }));

  // 장식장 윗판: 왼쪽 나무 띠(40~118) 거울 이음 (오른쪽은 뒤 모서리 높이를 맞춰 줄을 옮김), 양끝 모서리 = 사진 모서리(0~40, 696~736)를 옮겨 씀
  const mirror = (d, a, b) => { const n = b - a, p = ((d % (2 * n)) + 2 * n) % (2 * n); return p < n ? b - 1 - p : a + (p - n); };
  const cabTopAt = (sx) => sx < 40 ? 960 - (sx / 40) * 60 : sx > 700 ? 915 + ((sx - 700) / 36) * 75 : 0; // 사진 모서리 비스듬한 선 (이 위 = 벽)
  const topWood = (x, y, right) => { const yb = backTop(x), yf = bodyTop(x), sy = Math.round(900 + ((y - yb) * 150) / (yf - yb)); return px(mirror(Math.round(x * 0.3), 40, 118), sy); }; // 나무 띠를 옆으로 길게 늘여 씀 (거울 무늬가 덜 보이게, 나뭇결은 가로라 자연스러움)
  // 앞면: 사진 앞면(LP 칸 3개)을 두 번 이어 6칸, 세로 2/3. 이음매(가운데)에 칸막이 하나 더
  // 사진 오른쪽 끝(680~736)은 비스듬히 기댄 LP·잘린 끝이라 이으면 가운데·오른쪽 끝이 지저분함 → 같은 칸 안쪽 곧은 LP(520~576)로 채움 (2026-11-30 사장님 "여기 그래픽 보완")
  const LEAN = 680, LEAN_FROM = 160;
  const front = (x, y) => { const u = x - CX0, seg = u < W ? 0 : 1, sx0 = u - W * seg, sx = sx0 >= LEAN ? sx0 - LEAN_FROM : sx0;
    const top = bodyTop(x), src = bodyTop(sx), k = (y - top) / (CAB_BOTTOM - 6 - top), sy = k >= 1 ? SRC_BOTTOM - 4 : Math.round(src + k * (SRC_BOTTOM - src));
    if (Math.abs(u - W) < 8 && k < 0.93) return px(222 + Math.round(u - W + 8) % 14, sy); // 가운데 칸막이 = 사진 칸막이 나무
    return px(sx, sy); };
  const woodBase = avg(60, 400, 1294);
  const wood = (x, y) => { const g = Math.sin(x * 1.7 + y * 0.05) * 4 + Math.sin(y * 0.9 + x * 0.3) * 3; return woodBase.map((v) => v * 0.8 + g); };
  const panelAt = (x, y) => { const left = x < CX0, d = left ? CX0 - x : x - (CX1 - 1); if (d < 1 || d > PANEL) return null;
    const top = left ? 962 : 962 + RDROP; if (y < top || y >= CAB_BOTTOM) return null; // 오른쪽 = 왼쪽과 같은 모양, 기울기만큼 아래로
    const k = 0.95 - 0.25 * (d / PANEL) - (y - top < 3 ? 0.15 : 0); return wood(x * 3, y).map((v) => v * k * 1.05); };
  // 다리: [가운데 x, 폭, 아래 끝 y, 앞(1)/뒤(0)] — 짧고 뭉툭한 일자
  const LEGS = [[CX0 - 6, 26, CAB_BOTTOM + 38, 1], [CX1 + 6, 26, CAB_BOTTOM + 38, 1], [CX0 + 50, 22, CAB_BOTTOM + 28, 0], [CX1 - 50, 22, CAB_BOTTOM + 28, 0]];
  const legAt = (x, y) => { for (const [cx, w, yb, fr] of LEGS) { if (y < CAB_BOTTOM - 2 || y > yb) continue; const half = w / 2, dx = Math.abs(x - cx), round = y > yb - 4 ? half - (4 - (yb - y)) * 0.8 : half;
      if (dx <= round) { const edge = (x - (cx - half)) / w; return wood(x, y).map((v) => v * (0.72 + 0.3 * Math.sin(edge * Math.PI) - (fr ? 0 : 0.22) - (y - CAB_BOTTOM < 4 ? 0.2 : 0))); } } return null; };

  // 장식장 (x = 사진 가로 기준) — 해당 없으면 null
  const cabinet = (x, y) => {
    if (x < CX0 - PANEL || x >= CX1 + PANEL || y >= CAB_BOTTOM) return null;
    const p = panelAt(x, y); if (p) return p;
    if (x < CX0 || x >= CX1) return null;
    if (y >= bodyTop(x)) return front(x, y);
    const right = x >= W / 2;
    if (x >= 40 && x <= 150 && y >= backTop(x) && y < bodyTop(x)) { const m = ss(40, 150, x); const w = topWood(x, y, false), p = px(x, y); return w.map((v, c) => v * (1 - m) + p[c] * m); } // 왼쪽 이음매 섞기 (2026-11-30 "가운데 그래픽 깨짐": 늘린 나무 → 사진 나무로 110px 에 걸쳐 스르르)
    if (x >= 616 && x <= 696 && y >= 948) { const m = ss(616, 696, x); const w = topWood(x, y, true), p = px(x, y); return p.map((v, c) => v * (1 - m) + w[c] * m); } // 오른쪽 이음매 섞기 (물건 아래 줄)
    if (x >= 40 && x <= 696) return null; // 가운데 = 사진 그대로 (턴테이블·스피커 등)
    if (x < CX0 + 40) { const sx = x - CX0; return y >= cabTopAt(sx) ? px(sx, y) : null; }      // 왼쪽 끝 모서리 (사진 왼쪽 모서리를 옮김)
    if (x >= CX1 - 40) { const sx = CX1 - 1 - x, sy = y - RDROP; return sy >= cabTopAt(sx) ? px(sx, sy) : null; } // 오른쪽 끝 모서리 = 왼쪽 모서리를 거울로 뒤집어 기울기만큼 아래로 (양끝 똑같이, 2026-11-29 "왼쪽 끝이랑 오른쪽 끝 차이")
    return y >= backTop(x) ? topWood(x, y, right) : null;                                       // 윗판 늘린 곳
  };

  const out = Buffer.alloc(OW * OH * 3);
  const put = (o, p) => { for (let c = 0; c < 3; c++) out[o + c] = clamp(p[c]); };
  for (let y = 0; y < OH; y++) for (let ox = 0; ox < OW; ox++) {
    const o = (y * OW + ox) * 3, x = ox - EXT, inPhoto = x >= 0 && x < W;
    const cab = cabinet(x, y); if (cab) { put(o, cab); continue; }
    const leg = legAt(x, y); if (leg) { put(o, leg); continue; }
    if (inPhoto && y < bodyTop(x)) { // 사진 (벽 줄 양끝은 이어 만든 벽과 섞음) — 장식장 줄은 위 cabinet 에서
      const left = x < W / 2, i = (y * W + x) * 3, e = Math.min(x, W - 1 - x), bw = bwRow[left ? 0 : 1][y];
      let p = [s[i], s[i + 1], s[i + 2]];
      if (e < bw && y < (left ? 898 : 915)) { const b = wall(ox, x, y), m = 1 - e / bw; p = p.map((v, c) => v * (1 - m) + b[c] * m); }
      put(o, p); continue;
    }
    if (y < FLOOR) { put(o, wall(ox, x, y)); continue; }
    // 바닥: 나무 바닥, 판자 줄은 앞뒤 방향(가운데로 모이는 선), 장식장·다리 그림자
    const t = tex(ox, y), fy = (y - FLOOR) / (OH - FLOOR), vx = (ox - OW / 2) / (1 + fy * 3.2), plank = Math.abs(((vx / 95) % 1 + 1) % 1 - 0.5) > 0.485 ? 0.9 : 1;
    let shadow = 1 - 0.4 * inside(x) * Math.exp(-(y - FLOOR) / 20);
    for (const [cx, , yb, fr] of LEGS) { if (!fr) continue; const d = Math.hypot((x - cx) / 20, (y - yb) / 5); if (d < 1.6) shadow *= 1 - 0.35 * (1 - d / 1.6); }
    put(o, [132, 112, 92].map((v, c) => ((v - 20 * fy) * plank + t[c] * 0.3) * shadow));
  }
  // 걸레받이: 벽과 바닥 사이 얇은 밝은 띠 + 아래 어두운 선 (다리 앞은 그대로)
  for (let y = FLOOR - 9; y < FLOOR + 1; y++) for (let ox = 0; ox < OW; ox++) {
    const x = ox - EXT; if (legAt(x, y) || cabinet(x, y)) continue; const o = (y * OW + ox) * 3, k = y === FLOOR ? 0.6 : 1.06;
    for (let c = 0; c < 3; c++) out[o + c] = clamp(out[o + c] * k);
  }
  // 가운데서 멀어질수록 살짝 어둡게
  const fin = Buffer.alloc(OW * OH * 3);
  for (let y = 0; y < OH; y++) for (let ox = 0; ox < OW; ox++) {
    const o = (y * OW + ox) * 3, d = ox < EXT ? EXT - ox : ox >= EXT + W ? ox - (EXT + W - 1) : 0, dark = 1 - 0.55 * ss(420, EXT, d) ** 1.1;
    for (let c = 0; c < 3; c++) fin[o + c] = clamp(out[o + c] * dark);
  }
  const r = await sharp(fin, { raw: { width: OW, height: OH, channels: 3 } }).webp({ quality: 82 }).toFile(OUT);
  console.log("room.webp", r.width, r.height, Math.round(r.size / 1024) + "KB", "| 사진 가로", EXT, "~", EXT + W, "| 높이 OH =", OH, "| 장식장 아래", CAB_BOTTOM);
})();
