// 랜딩(첫 화면) 가게 외관 손그림 (2026-11-27 사장님 "루멕 가게 외관을 손그림으로 대충 본따서") — 밤 사진 art/exterior_night_src.png 를 보고 Claude 가 그림
// 낮은 박공지붕 · 왼쪽 작은 창 + 빨간 동그란 간판 둘(Cafe · Bar) · 가운데 두 짝 문(위 유리) · 오른쪽 큰 창 두 칸 + 창 아래 나무 벤치 · 문 위 등
// (2026-11-27 사장님: 오른쪽 창은 세 칸 → 두 칸, 입간판 뺌, 창 아래 벤치 — 그 전 = art/landing/landing_shop.v1.backup.txt)
// 실행: node art/landing_shop.js → public/images/landing/shop.webp (800×440 그림을 2배로)
// ⚠ 문·땅 자리는 components/LandingRide.tsx 의 DOOR · GROUND_Y 와 맞추기 (이 그림의 800×440 좌표)
const sharp = require("sharp"), path = require("path"), fs = require("fs"), brush = require("./brush");
const W = 800, H = 440, K = 2;
const INK = "#1f1b18", GLASS = "#f6d58a", RED = "#c8463c";

const b = brush({ ink: INK, jitter: 0.7, seed: 41 }), { stroke, raw } = b;
// 창 유리 (따뜻한 불빛, 먹선 뒤에 깔림)
const glass = (x, y, w, h) => raw(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${GLASS}" opacity=".55"/>`);
const box = (x1, y1, x2, y2, w = 4) => { stroke([[x1 - 2, y1], [(x1 + x2) / 2, y1 - 1], [x2 + 2, y1]], w); stroke([[x2, y1 - 2], [x2 + 1, (y1 + y2) / 2], [x2, y2 + 2]], w); stroke([[x2 + 2, y2], [(x1 + x2) / 2, y2 + 1], [x1 - 2, y2]], w); stroke([[x1, y2 + 2], [x1 - 1, (y1 + y2) / 2], [x1, y1 - 2]], w); };

// 문 위 등 불빛 번짐
raw(`<defs><radialGradient id="lamp" cx="50%" cy="40%" r="50%"><stop offset="0" stop-color="#fff6d8" stop-opacity=".9"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient></defs><ellipse cx="342" cy="162" rx="86" ry="36" fill="url(#lamp)"/>`);
// 유리 (먼저 깔기)
glass(92, 228, 112, 96);                         // 왼쪽 작은 창
glass(298, 206, 38, 92); glass(346, 206, 38, 92); // 문 위쪽 유리 두 짝
glass(414, 204, 158, 114); glass(580, 204, 158, 114); // 오른쪽 큰 창 두 칸

// 지붕 (낮은 박공, 처마가 살짝 나옴) + 처마 두께
stroke([[12, 132], [210, 106], [400, 80], [600, 98], [788, 122]], 5.2);
stroke([[26, 144], [220, 118], [400, 94], [590, 110], [774, 134]], 3.4);
stroke([[12, 132], [16, 140], [26, 144]], 3.4); stroke([[788, 122], [784, 130], [774, 134]], 3.4);
// 벽 · 바닥
stroke([[32, 142], [33, 260], [34, 380]], 4.6);
stroke([[768, 134], [767, 260], [766, 380]], 4.6);
stroke([[28, 381], [300, 380], [560, 381], [772, 380]], 4.8);
// 나무 벽 결 (몇 줄만 흐리게)
for (const x of [60, 236, 404, 750]) stroke([[x, 150 + (x % 7)], [x + 1, 210]], 1.6, 0.4, "#8a8378");
for (const x of [70, 250, 760]) stroke([[x, 336], [x, 374]], 1.6, 0.4, "#8a8378");

// 문 위 등
// 문 위 간판 "Rumeg records" (2026-11-27 사장님 "원래 거기에 rumegrecords 적혀 있거든", 좌우로 늘림 — 그 전 = 빈 등 박스 322~360)
raw(`<rect x="292" y="150" width="100" height="22" fill="#fffbea"/><text x="342" y="165.5" font-family="Georgia, serif" font-size="11" font-weight="700" fill="#1f1b18" text-anchor="middle">Rumeg records</text>`);
box(292, 150, 392, 172, 3.2); // 박스 = 문 폭(294~390)만큼
// 왼쪽 작은 창 (가운데 창살)
box(90, 226, 206, 326, 4); stroke([[148, 228], [148, 324]], 3.2);
// 빨간 동그란 간판 둘 (Cafe · Bar)
for (const [cy, word] of [[246, "Cafe"], [292, "Bar"]]) {
  raw(`<circle cx="240" cy="${cy}" r="17" fill="${RED}"/><text x="240" y="${cy + 4.5}" font-family="Georgia, serif" font-size="12" font-weight="700" fill="#fff6e8" text-anchor="middle">${word}</text>`);
  stroke(Array.from({ length: 12 }, (_, i) => { const a = -1.7 + (i / 10.8) * Math.PI * 2; return [240 + Math.cos(a) * 18, cy + Math.sin(a) * 18]; }), 2.8);
}
// 문 (두 짝, 위 유리 · 아래 판, 손잡이)
box(294, 198, 390, 380, 4.4);
stroke([[342, 200], [341, 290], [342, 378]], 3.4);
stroke([[296, 300], [340, 301]], 3); stroke([[344, 301], [388, 300]], 3);
stroke([[334, 318], [334, 334]], 3.2); stroke([[350, 318], [350, 334]], 3.2);
// 오른쪽 큰 창 두 칸
box(410, 200, 742, 322, 4.4);
stroke([[576, 202], [575, 262], [576, 320]], 3.4);
// 창 아래 나무 벤치 (앉는 판 + 다리 셋)
raw(`<path d="M452 344 L702 342 L702 354 L452 356 Z" fill="#b07a45"/>`);
stroke([[448, 344], [580, 342], [706, 342]], 3.6); stroke([[450, 356], [580, 354], [704, 354]], 3.4);
stroke([[448, 344], [449, 356]], 3); stroke([[706, 342], [705, 354]], 3);
for (const x of [466, 578, 690]) stroke([[x, 356], [x + 1, 379]], 3.6);
// 인도 (땅) + 연석
stroke([[0, 393], [200, 392], [420, 393], [640, 392], [800, 393]], 4.2);
stroke([[0, 424], [260, 422], [520, 425], [800, 423]], 2.6);

(async () => {
  const out = path.join(__dirname, "../public/images/landing/shop.webp");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const r = await sharp(b.svg(W, H, 4), { unlimited: true }).resize(W * K, H * K).webp({ quality: 88, alphaQuality: 90 }).toFile(out);
  console.log("shop.webp", r.width, r.height, Math.round(r.size / 1024) + "KB");
})();
