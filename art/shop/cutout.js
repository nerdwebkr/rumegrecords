// 옷 사진 흰 바탕 지우기 → public/images/shop/이름_front.webp (2026-12-02, 사장님이 준 반팔 사진 3장)
// 실행: node art/shop/cutout.js   (원본 = art/shop/src/이름_front.png, 흰 바탕 사진)
// 방법: 사진 가장자리에서부터 "거의 흰색"인 칸만 번져 나가며 지움 → 옷 안쪽 흰 라벨·흰 프린트는 옷에 둘러싸여 있어서 안 지워짐
//       지운 곳과 닿은 옷 테두리 한 줄은 흰색에 가까운 만큼 살짝 투명하게 (계단 안 지게) → 옷 둘레에 맞춰 자르고 긴 쪽 1000px
const sharp = require("sharp"), path = require("path");
const NAMES = ["tee01", "tee02", "tee03"];
const WHITE = 236; // R·G·B 가 다 이 값보다 크면 바탕(흰색)으로 봄
const OUT = 1000;  // 긴 쪽 크기

(async () => {
  for (const n of NAMES) {
    const src = path.join(__dirname, "src", `${n}_front.png`);
    const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const W = info.width, H = info.height, rgba = Buffer.alloc(W * H * 4);
    const white = (p) => data[p * 3] > WHITE && data[p * 3 + 1] > WHITE && data[p * 3 + 2] > WHITE;
    // 가장자리에서 번지기 (바탕 = 1)
    const bg = new Uint8Array(W * H), stack = [];
    const push = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const p = y * W + x; if (bg[p] || !white(p)) return; bg[p] = 1; stack.push(p); };
    for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); }
    for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
    while (stack.length) { const p = stack.pop(), x = p % W, y = (p / W) | 0; push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
    // 색 + 투명도
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let p = 0; p < W * H; p++) {
      const x = p % W, y = (p / W) | 0;
      rgba[p * 4] = data[p * 3]; rgba[p * 4 + 1] = data[p * 3 + 1]; rgba[p * 4 + 2] = data[p * 3 + 2];
      let a = 255;
      if (bg[p]) a = 0;
      else if ((x > 0 && bg[p - 1]) || (x < W - 1 && bg[p + 1]) || (y > 0 && bg[p - W]) || (y < H - 1 && bg[p + W])) {
        const m = Math.min(data[p * 3], data[p * 3 + 1], data[p * 3 + 2]); // 바탕과 닿은 테두리: 흰색에 가까울수록 투명
        a = Math.round(255 * Math.min(1, Math.max(0.35, (255 - m) / 60)));
      }
      rgba[p * 4 + 3] = a;
      if (a) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
    const pad = 6, left = Math.max(0, x0 - pad), top = Math.max(0, y0 - pad);
    const width = Math.min(W, x1 + pad + 1) - left, height = Math.min(H, y1 + pad + 1) - top;
    const out = path.join(__dirname, "..", "..", "public", "images", "shop", `${n}_front.webp`);
    const info2 = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
      .extract({ left, top, width, height })
      .resize(width >= height ? { width: OUT } : { height: OUT })
      .webp({ quality: 86, alphaQuality: 90 })
      .toFile(out);
    console.log(n, `${width}x${height} → ${info2.width}x${info2.height}`, Math.round(info2.size / 1024) + "KB");
  }
})();
