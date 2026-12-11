// 랜딩 말풍선 (2026-11-27 사장님이 준 종이 질감 말풍선 그림 art/landing/src/bubble_src.png, 꼬리 = 왼쪽 아래)
// 원본 바탕이 하얀색이라 → 가장자리에서 이어진 하얀 부분만 투명하게 오림(flood fill), 가장자리는 1px 부드럽게
// 실행: node art/landing_bubble.js → public/images/landing/bubble.webp
const sharp = require("sharp"), path = require("path");
(async () => {
  const src = path.join(__dirname, "landing/src/bubble_src.png");
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, out = Buffer.from(data), seen = new Uint8Array(W * H);
  const white = (i) => data[i * 4] >= 249 && data[i * 4 + 1] >= 249 && data[i * 4 + 2] >= 249;
  const q = [];
  for (let x = 0; x < W; x++) q.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) q.push(y * W, y * W + W - 1);
  while (q.length) {
    const i = q.pop(); if (seen[i] || !white(i)) continue; seen[i] = 1; out[i * 4 + 3] = 0;
    const x = i % W, y = (i / W) | 0;
    if (x > 0) q.push(i - 1); if (x < W - 1) q.push(i + 1); if (y > 0) q.push(i - W); if (y < H - 1) q.push(i + W);
  }
  // 오린 자리 바로 옆 픽셀은 반투명 (가장자리 계단 줄이기)
  for (let i = 0; i < W * H; i++) if (!seen[i]) { const x = i % W, y = (i / W) | 0; const n = [i - 1, i + 1, i - W, i + W].filter((j, k) => (k > 1 || (k === 0 ? x > 0 : x < W - 1)) && j >= 0 && j < W * H && seen[j]).length; if (n >= 2) out[i * 4 + 3] = 150; }
  const r = await sharp(out, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 90, alphaQuality: 100 }).toFile(path.join(__dirname, "../public/images/landing/bubble.webp"));
  console.log("bubble.webp", r.width, r.height, Math.round(r.size / 1024) + "KB");
})();
