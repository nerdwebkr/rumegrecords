// 가게 폰 사진 (2026-12-02 사장님이 준 아이폰 사진, 원본 art/shop/src/iphone_src.png — 앞면 + 옆면, 남의 사이트 사진)
// 실행: node art/shop/phone.js → public/images/shop/phone.webp (앞면만 자르고 흰 바탕 지움)
// 화면 자리(앱이 덮는 곳)는 RumegShop.module.css .phoneScreen 의 % = 아래 SCREEN 을 자른 사진 기준으로 바꾼 값
const sharp = require("sharp"), path = require("path");
const CROP = { left: 4, top: 4, width: 303, height: 587 };      // 앞면 폰 (옆 버튼 포함), 아래 끝 워터마크 글씨 줄 빼고
const SCREEN = { x0: 29.5, y0: 107.5, x1: 284, y1: 490.5 };     // 원본 사진 기준 화면 (사진 속 아이콘 = 앱이 덮음)
(async () => {
  const { data, info } = await sharp(path.join(__dirname, "src", "iphone_src.png")).extract(CROP).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, N = W * H, rgba = Buffer.alloc(N * 4);
  const white = (p) => Math.min(data[p * 3], data[p * 3 + 1], data[p * 3 + 2]) > 232;
  const bg = new Uint8Array(N), st = [];
  const push = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const p = y * W + x; if (bg[p] || !white(p)) return; bg[p] = 1; st.push(p); };
  for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); }
  for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
  while (st.length) { const p = st.pop(), x = p % W, y = (p / W) | 0; push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
  for (let p = 0; p < N; p++) {
    rgba[p * 4] = data[p * 3]; rgba[p * 4 + 1] = data[p * 3 + 1]; rgba[p * 4 + 2] = data[p * 3 + 2];
    const x = p % W, y = (p / W) | 0;
    const edge = !bg[p] && ((x > 0 && bg[p - 1]) || (x < W - 1 && bg[p + 1]) || (y > 0 && bg[p - W]) || (y < H - 1 && bg[p + W]));
    rgba[p * 4 + 3] = bg[p] ? 0 : edge ? 170 : 255; // 바탕과 닿은 테두리는 살짝 투명 (계단 덜 지게)
  }
  const out = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 90, alphaQuality: 100 }).toFile(path.join(__dirname, "..", "..", "public", "images", "shop", "phone.webp"));
  const pct = (v) => (v * 100).toFixed(2) + "%";
  console.log(`phone.webp ${out.width}x${out.height} ${Math.round(out.size / 1024)}KB`);
  console.log(`.phoneScreen left ${pct((SCREEN.x0 - CROP.left) / W)} right ${pct((CROP.left + W - SCREEN.x1) / W)} top ${pct((SCREEN.y0 - CROP.top) / H)} bottom ${pct((CROP.top + H - SCREEN.y1) / H)} · aspect ${W}/${H}`);
})();
