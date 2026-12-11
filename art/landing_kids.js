// 랜딩(첫 화면) 썰매 탄 두 아이 손그림 (2026-11-27 사장님 "산타 대신 이 아이들로" — 사장님이 준 눈썰매 사진은 실제 아이들이라 사진은 안 쓰고, 모습만 보고 Claude 가 그림)
// 왼쪽을 봄: 파란 플라스틱 눈썰매 · 앞 아이(파란 점퍼, 초록 줄무늬 뾰족 털모자 + 귀마개, 입 벌림, 다리 앞으로) · 뒤 아이(검은 점퍼, 귀 달린 회색 털모자, 입 벌림)
// 좌표 = 썰매 위 한가운데가 (0,0), 썰매 바닥이 y=12 — components/LandingRide.tsx 의 RIDER_BOX 와 맞추기 (산타 때와 같은 칸)
// 실행: node art/landing_kids.js → public/images/landing/kids.webp  (그 전 산타 = art/landing_santa.js → santa.webp, 지금 안 씀)
const sharp = require("sharp"), path = require("path"), fs = require("fs"), brush = require("./brush");
const X0 = -26, Y0 = -40, W = 50, H = 56, K = 10;
const INK = "#1f1b18";
const b = brush({ ink: INK, jitter: 0.18, seed: 91 }), { raw } = b;
const stroke = (pts, w, ...r) => b.stroke(pts, w * 0.62, ...r);
const ring = (cx, cy, rx, ry, w, n = 13) => stroke(Array.from({ length: n }, (_, i) => { const a = -1.9 + (i / (n - 1.2)) * Math.PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; }), w);

// ── 뒤 아이 (먼저 그림) ──
raw(`<ellipse cx="9" cy="-6" rx="7.5" ry="8.5" fill="#26282c"/>`);                       // 검은 점퍼
raw(`<circle cx="10" cy="-19.5" r="5.4" fill="#f3d2b4"/>`);                                // 얼굴
raw(`<path d="M4.2 -22.6 Q5 -31.5 10.5 -31.5 Q16 -31.5 16.2 -22.6 Z" fill="#b9bcc0"/>`);        // 회색 털모자
raw(`<path d="M5.5 -28.5 L5 -33.5 L8.3 -30.8 Z M15.5 -28.5 L16.3 -33.5 L12.8 -30.8 Z" fill="#b9bcc0"/>`); // 모자 귀
raw(`<ellipse cx="7" cy="-16.4" rx="1.1" ry="1.5" fill="#5a1f1a"/>`);                    // 벌린 입
ring(9, -6, 7.5, 8.5, 2);
ring(10, -19.5, 5.4, 5.4, 1.8);
stroke([[4.2, -22.6], [4.8, -28], [8, -31.4], [13, -31.4], [16.2, -27], [16.2, -22.6]], 1.9); stroke([[4, -22.8], [10, -23.3], [16.4, -22.8]], 1.9);
stroke([[5.4, -28.6], [5, -33.6], [8.3, -30.9]], 1.6); stroke([[15.6, -28.6], [16.3, -33.6], [12.8, -30.9]], 1.6);
raw(`<circle cx="7.8" cy="-19.6" r=".8" fill="${INK}"/>`);
stroke([[3, -4], [-2, -1.5]], 2);                                                          // 앞 아이를 잡은 팔

// ── 썰매 (파란 플라스틱, 앞이 말려 올라감) ──
raw(`<path d="M-23 3 Q-25 12 -15 12 L19 11.4 Q23 10.8 22.5 6.5 L-15 7.6 Q-20 7.6 -21 3.4 Z" fill="#3d8fd8"/>`);
stroke([[-23, 3], [-24, 9], [-16, 12], [2, 11.8], [19, 11.4], [22.6, 9], [22.5, 6.5]], 2.2);
stroke([[-21, 3.4], [-19, 7], [-14, 7.6], [4, 7.2], [22.5, 6.5]], 1.8);
stroke([[-23, 3], [-21, 3.4]], 1.8);

// ── 앞 아이 ──
raw(`<path d="M-3 -4.5 L-16.5 0 L-17 7 L-2 5.5 Z" fill="#2e3a55"/>`);                       // 바지 (다리 앞으로)
raw(`<ellipse cx="-19" cy="4.2" rx="3.6" ry="2.8" fill="#4a3a2c"/>`);                      // 장화
raw(`<ellipse cx="-4.5" cy="-7" rx="7.8" ry="8.8" fill="#3c63b8"/>`);                       // 파란 점퍼
raw(`<circle cx="-6" cy="-21" r="5.8" fill="#f3d2b4"/>`);                                   // 얼굴
raw(`<path d="M-12.4 -24 Q-12 -33 -6 -33 Q0.2 -33 0.4 -24 Z" fill="#1f2b2a"/>`);        // 털모자
raw(`<path d="M-12.4 -23 Q-14.2 -18 -12.6 -15.5 L-10.8 -16 L-11 -22.8 Z M0.4 -23 Q2 -18 0.6 -15.6 L-1 -16 L-1 -22.8 Z" fill="#a9825c"/>`); // 귀마개 털
raw(`<ellipse cx="-9.8" cy="-17.6" rx="1.3" ry="1.7" fill="#5a1f1a"/>`);                    // 벌린 입
stroke([[-3, -4.5], [-10, -2], [-16.5, 0]], 2); stroke([[-2, 5.5], [-10, 6.3], [-17, 7]], 2); // 다리 (두툼한 바지)
ring(-19, 4.2, 3.6, 2.8, 1.8);
ring(-4.5, -7, 7.8, 8.8, 2);
stroke([[-9, -5], [-13, -1], [-15, 2]], 2);                                                 // 썰매 잡은 팔
ring(-6, -21, 5.8, 5.8, 1.8);
stroke([[-12.4, -24], [-11.6, -29.5], [-6, -33], [-0.6, -29.5], [0.4, -24]], 1.9); stroke([[-12.6, -24.1], [-6, -24.8], [0.6, -24.1]], 1.9);
for (const [x1, y1, x2, y2] of [[-11.8, -27], [-0.6, -27.6], [-10.6, -30], [-1.4, -30.5]].map(([x, y], i) => [x, y, i % 2 ? x - 10.4 : x + 10.4, y]))
  stroke([[x1, y1], [x2, y2 + 0.3]], 1.5, 0.15, "#5fc24a");                                // 초록 줄무늬
for (let i = 0; i < 7; i++) { const x = -11 + i * 1.7, y = -31.4 + Math.abs(i - 3) * 0.6; stroke([[x, y], [x + (i - 3) * 0.5, y - 3.4]], 1.6, 0.1, i % 2 ? "#5fc24a" : INK); } // 뾰족한 털 (위로 삐죽)
stroke([[-12.4, -23], [-14.2, -18], [-12.6, -15.5]], 1.6); stroke([[0.4, -23], [2, -18], [0.6, -15.6]], 1.6);
raw(`<circle cx="-8.6" cy="-21.2" r=".85" fill="${INK}"/><circle cx="-4.8" cy="-21.4" r=".85" fill="${INK}"/>`);

(async () => {
  const out = path.join(__dirname, "../public/images/landing/kids.webp");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const r = await sharp(b.svg(W, H, K, X0, Y0), { unlimited: true }).webp({ quality: 90, alphaQuality: 95 }).toFile(out);
  console.log("kids.webp", r.width, r.height, Math.round(r.size / 1024) + "KB");
})();
