// 랜딩(첫 화면) 루멕 왼쪽 옆 건물 "마포갈비" 손그림 (2026-11-27 사장님 "마포갈비 집도 루멕처럼 손그림처럼 다시 그려줘") — 루멕과 같은 붓(art/brush.js)
// 간판 없음. 평평한 지붕(루멕 지붕 왼쪽 끝 높이 = 가게 그림 y 132, 처마 두 줄) · 벽 · 창문 하나(가운데 창살, 노란 유리) · 나무 벽 결 · 바닥 · 인도 두 줄
// 좌표 = 루멕 가게 그림(800×440)과 같은 단위, 이 그림의 x 0 = 루멕 그림의 x -400 (오른쪽 끝 x 404 = 루멕 그림 x 4 = 마포갈비 벽)
// 화면 왼쪽 끝 밖은 잘려도 됨 (LandingRide.tsx 가 루멕 왼쪽에 붙여 그림, NEIGHBOR_W 와 맞추기)
// 실행: node art/landing_neighbor.js → public/images/landing/neighbor.webp  (그 전 = 간판 단 판 art/landing/landing_neighbor.v1.backup.txt, 그 뒤 SVG 선만)
const sharp = require("sharp"), path = require("path"), fs = require("fs"), brush = require("./brush");
const W = 404, H = 440, K = 2, INK = "#1f1b18", O = 400; // O = 루멕 그림 x 0 자리
const b = brush({ ink: INK, jitter: 0.7, seed: 63 }), { stroke, raw } = b;
const X = (x) => x + O; // 루멕 그림 좌표 → 이 그림 좌표
const box = (x1, y1, x2, y2, w = 4) => { stroke([[x1 - 2, y1], [(x1 + x2) / 2, y1 - 1], [x2 + 2, y1]], w); stroke([[x2, y1 - 2], [x2 + 1, (y1 + y2) / 2], [x2, y2 + 2]], w); stroke([[x2 + 2, y2], [(x1 + x2) / 2, y2 + 1], [x1 - 2, y2]], w); stroke([[x1, y2 + 2], [x1 - 1, (y1 + y2) / 2], [x1, y1 - 2]], w); };

// 창 유리 (먹선 뒤)
raw(`<rect x="${X(-118)}" y="214" width="84" height="72" fill="#f6d58a" opacity=".55"/>`);
// 지붕 (평평, 처마 두 줄, 루멕 쪽 끝이 살짝 내려옴)
stroke([[0, 131], [X(-200), 130], [X(-60), 131], [X(8), 132]], 5.2);
stroke([[0, 141], [X(-200), 140], [X(-60), 141], [X(6), 142]], 3.2);
stroke([[X(8), 132], [X(6), 142]], 3.2);
// 루멕 쪽 벽 · 바닥
stroke([[X(4), 142], [X(5), 260], [X(4), 381]], 4.6);
stroke([[0, 381], [X(-200), 380], [X(4), 381]], 4.8);
// 창문 하나 (가운데 창살)
box(X(-120), 214, X(-32), 286, 4); stroke([[X(-76), 216], [X(-75), 284]], 3.2);
// 나무 벽 결 (몇 줄만 흐리게)
for (const x of [-170, -14, -300]) stroke([[X(x), 152 + (x % 5)], [X(x) + 1, 205]], 1.6, 0.4, "#8a8378");
for (const x of [-150, -10]) stroke([[X(x), 334], [X(x), 372]], 1.6, 0.4, "#8a8378");
// 지붕 위 간판 (2026-11-27 사장님 "갈비집 위에 간판, 갈비까지만 글씨") — 왼쪽은 화면 밖으로 이어지고, 보이는 쪽에 손글씨 "갈비"
stroke([[0, 46], [X(-200), 45], [X(-12), 46], [X(-6), 51]], 4.6);
stroke([[X(-6), 51], [X(-5), 92], [X(-6), 131]], 4.6);
// "갈" = ㄱ + ㅏ + ㄹ
stroke([[X(-166), 72], [X(-140), 71]], 4.2); stroke([[X(-140), 71], [X(-142), 82], [X(-147), 92]], 4.2);
stroke([[X(-124), 64], [X(-123), 80], [X(-124), 97]], 4.2); stroke([[X(-123), 80], [X(-113), 80]], 4.2);
stroke([[X(-162), 101], [X(-130), 100], [X(-131), 109], [X(-160), 109], [X(-161), 118], [X(-126), 118]], 4.2);
// "비" = ㅂ + ㅣ
stroke([[X(-101), 72], [X(-100), 92], [X(-101), 113]], 4.2); stroke([[X(-81), 71], [X(-80), 92], [X(-81), 113]], 4.2);
stroke([[X(-100), 92], [X(-81), 92]], 4.2); stroke([[X(-101), 113], [X(-81), 113]], 4.2);
stroke([[X(-62), 64], [X(-61), 90], [X(-63), 118]], 4.2);
// 인도 (루멕 그림과 이어짐)
stroke([[0, 393], [X(-200), 392], [W, 393]], 4.2);
stroke([[0, 424], [X(-200), 422], [W, 424]], 2.6);

(async () => {
  const out = path.join(__dirname, "../public/images/landing/neighbor.webp");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const r = await sharp(b.svg(W, H, 4), { unlimited: true }).resize(W * K, H * K).webp({ quality: 88, alphaQuality: 90 }).toFile(out);
  console.log("neighbor.webp", r.width, r.height, Math.round(r.size / 1024) + "KB");
})();
