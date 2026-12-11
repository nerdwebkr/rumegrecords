// 랜딩(첫 화면) 썰매 탄 산타 손그림 (2026-11-27 사장님 "산타도 손그림으로") — 가게 그림과 같은 붓(art/brush.js)
// 왼쪽을 봄: 앞이 말려 올라간 썰매 날 · 갈색 썰매 · 빨간 옷 · 하얀 수염 · 뒤로 넘어간 빨간 모자 + 방울 · 등 뒤 선물 자루
// 좌표 = 산타 한가운데(썰매 위)가 (0,0), 썰매 날 바닥이 y=12 — components/LandingRide.tsx 가 이 자리에 맞춰 그림 (SANTA_BOX 와 맞추기)
// 실행: node art/landing_santa.js → public/images/landing/santa.webp
const sharp = require("sharp"), path = require("path"), fs = require("fs"), brush = require("./brush");
const X0 = -26, Y0 = -40, W = 50, H = 56, K = 10; // 그림 칸 (x -26~24, y -40~16)
const INK = "#1f1b18";
const b = brush({ ink: INK, jitter: 0.18, seed: 77 }), { raw } = b;
const stroke = (pts, w, ...r) => b.stroke(pts, w * 0.62, ...r); // 선 굵기 = 가게 그림과 비슷하게 가늘게
const ring = (cx, cy, rx, ry, w, n = 13) => stroke(Array.from({ length: n }, (_, i) => { const a = -1.9 + (i / (n - 1.2)) * Math.PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; }), w);

// 색 (먹선 뒤)
raw(`<path d="M-14 7 L17 7 L19 -4 L10 -2 L-12 -2 Z" fill="#8a4a1c"/>`);                      // 썰매 몸통
raw(`<ellipse cx="14.5" cy="-9" rx="6.2" ry="7.2" transform="rotate(12 14.5 -9)" fill="#d9b77a"/>`); // 선물 자루
raw(`<ellipse cx="3" cy="-9" rx="9" ry="9" fill="#c8463c"/>`);                                 // 몸 (빨간 옷)
raw(`<circle cx="-3" cy="-20" r="6" fill="#f3d2b4"/>`);                                        // 얼굴
raw(`<path d="M-9.5 -19 Q-8.5 -8.5 -2 -8.6 Q3.4 -11.5 2.2 -18 Z" fill="#fffaf0"/>`);          // 수염
raw(`<path d="M-9 -24 Q-2 -36.5 8.5 -30 L3 -24 Z" fill="#c8463c"/>`);                          // 모자
raw(`<circle cx="9.3" cy="-30" r="2.7" fill="#fffaf0"/>`);                                     // 방울
raw(`<path d="M-10.5 -26 L4.5 -25.5 L4.5 -22 L-10.5 -22.4 Z" fill="#fffaf0"/>`);               // 모자 털 테두리

// 먹선
stroke([[17, 12], [0, 12.3], [-14, 12], [-20, 11], [-22.5, 6], [-21, 1.5], [-17, 1.2]], 2.3);   // 썰매 날 (앞이 말림)
stroke([[-8, 12], [-8.2, 7]], 2); stroke([[9, 12], [9.2, 7]], 2);                                // 날 다리
stroke([[-14.5, 7], [2, 7.2], [17.5, 7]], 2.3); stroke([[17.5, 7], [19, -4]], 2.2); stroke([[19, -4], [10, -2], [-12, -2.2]], 2.2); stroke([[-12, -2.2], [-14.5, 7]], 2.2); // 썰매 몸통
ring(14.5, -9, 6.2, 7.2, 2); stroke([[12.5, -16], [14, -18], [16.5, -16.5]], 1.8);              // 선물 자루 + 묶은 끈
ring(3, -9, 9, 9, 2.2);                                                                           // 몸
stroke([[-4, -6], [-9, -4], [-12, -3]], 2.2);                                                     // 팔 (썰매 잡음)
ring(-3, -20, 6, 6, 2);                                                                           // 얼굴
stroke([[-9.5, -19.5], [-8.6, -12.5], [-4, -8.8], [0, -9.6], [2.2, -13], [2.4, -17.5]], 2);           // 수염
stroke([[-7, -15.5], [-4.5, -16.2], [-2.5, -15.5]], 1.4);                                         // 콧수염
raw(`<circle cx="-5.6" cy="-21.4" r="0.95" fill="${INK}"/>`); raw(`<circle cx="-8.2" cy="-18.6" r="1.4" fill="#e59a8a"/>`); // 눈 · 볼
stroke([[-9, -24], [-5, -31], [1, -34.5], [6, -33], [8.5, -30]], 2.1); stroke([[8.5, -30], [3, -24]], 2);   // 모자
ring(9.3, -30, 2.7, 2.7, 1.6, 10);                                                                // 방울
stroke([[-10.5, -26], [-3, -25.6], [4.5, -25.5], [4.6, -22], [-3, -22.2], [-10.5, -22.4], [-10.6, -26]], 1.8); // 모자 털 테두리 (한 바퀴)

(async () => {
  const out = path.join(__dirname, "../public/images/landing/santa.webp");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const r = await sharp(b.svg(W, H, K, X0, Y0), { unlimited: true }).webp({ quality: 90, alphaQuality: 95 }).toFile(out);
  console.log("santa.webp", r.width, r.height, Math.round(r.size / 1024) + "KB");
})();
