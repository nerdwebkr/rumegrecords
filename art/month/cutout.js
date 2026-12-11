// 이달의 술과 바이츠 잡지형 기사 사진 = 배경을 지운 "누끼" 사진 만들기 (2026-12-05 사장님 "잡지처럼 엎어버리자")
// 실행: node art/month/cutout.js  → public/images/month/drink_cut.webp · bites_cut.webp (투명 배경)
// 방법: 사진 가장자리에서 시작해 "배경 색"(나무 탁자 주황 · 쟁반 회색)인 곳을 번져 가며 지움 → 남은 덩어리 중 큰 것만 남김 → 가장자리 살짝 부드럽게
// 사진을 바꾸면 BG(배경 색 조건)와 숫자를 다시 맞추고, MonthArticle.tsx 사진 주소 ?v= 올리기
const sharp = require("sharp"), path = require("path"), P = (p) => path.join(__dirname, p), O = (n) => P("../../public/images/month/" + n + ".webp");

// RGB → 색상(0~360)·채도·밝기
function hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx / 255];
}

async function cut(src, out, { width, BG, minArea, crop, outH }) {
  let img = sharp(src);
  if (crop) img = img.extract(crop);
  const { data, info } = await img.resize(width).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, N = W * H;
  const bg = new Uint8Array(N); // 1 = 배경
  const isBg = (i) => { const [h, s, v] = hsv(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]); return BG(h, s, v); };
  // 가장자리에서 번지기 (배경 색인 곳만)
  const stack = [];
  for (let x = 0; x < W; x++) { stack.push(x, (H - 1) * W + x); }
  for (let y = 0; y < H; y++) { stack.push(y * W, y * W + W - 1); }
  while (stack.length) {
    const i = stack.pop();
    if (bg[i] || !isBg(i)) continue;
    bg[i] = 1;
    const x = i % W, y = (i / W) | 0;
    if (x > 0) stack.push(i - 1); if (x < W - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - W); if (y < H - 1) stack.push(i + W);
  }
  // 남은 덩어리 중 minArea 보다 큰 것만 (반짝이는 쟁반 조각 같은 부스러기 지우기)
  const lab = new Int32Array(N).fill(-1), keep = new Uint8Array(N);
  for (let s0 = 0; s0 < N; s0++) {
    if (bg[s0] || lab[s0] >= 0) continue;
    const comp = [s0]; lab[s0] = s0;
    for (let k = 0; k < comp.length; k++) {
      const i = comp[k], x = i % W, y = (i / W) | 0;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1])
        if (j >= 0 && !bg[j] && lab[j] < 0) { lab[j] = s0; comp.push(j); }
    }
    if (comp.length >= minArea * N) for (const i of comp) keep[i] = 1;
  }
  // 덩어리 안 구멍 메우기: 바깥에서 닿지 않는 빈 곳 = 덩어리 안쪽
  const outside = new Uint8Array(N); const st = [];
  for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
  while (st.length) { const i = st.pop(); if (outside[i] || keep[i]) continue; outside[i] = 1; const x = i % W, y = (i / W) | 0; if (x > 0) st.push(i - 1); if (x < W - 1) st.push(i + 1); if (y > 0) st.push(i - W); if (y < H - 1) st.push(i + W); }
  const alpha = Buffer.alloc(N); for (let i = 0; i < N; i++) alpha[i] = outside[i] ? 0 : 255;
  // 가장자리: 1px 안으로 줄이고(배경 색 테두리 빼기) 살짝 흐리게
  const a2 = await sharp(alpha, { raw: { width: W, height: H, channels: 1 } }).blur(1.6).linear(1.6, -0.6 * 255).extractChannel(0).raw().toBuffer();
  // 덩어리 둘레로 자르기
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let i = 0; i < N; i++) if (a2[i] > 20) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const pad = 6; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
  const rgba = Buffer.alloc(N * 4); for (let i = 0; i < N; i++) { rgba[i * 4] = data[i * 3]; rgba[i * 4 + 1] = data[i * 3 + 1]; rgba[i * 4 + 2] = data[i * 3 + 2]; rgba[i * 4 + 3] = a2[i]; }
  await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })
    .resize({ height: outH }).webp({ quality: 88, alphaQuality: 90 }).toFile(out);
  console.log(path.basename(out), x1 - x0 + 1, y1 - y0 + 1);
}

(async () => {
  // 산토리 올드 병 (원본 = 사장님이 준 사진 art/month/src/suntory-old.png, 주황 나무 탁자 위)
  // 배경 = 진한 주황(색상 10~40°, 채도 0.55 넘게, 밝기 0.38 넘게) — 잰 색: 나무 (176,85,38) · 어두운 나무 (123,59,24)
  // 남기는 것: 빨간 뚜껑·목(색상 356~359°) · 위 작은 상표(채도 0.40) · 병 가장자리 어두운 반사(밝기 0.29)
  await cut(P("src/suntory-old.png"), O("drink_cut"), { width: 1100, minArea: 0.02, outH: 900, BG: (h, s, v) => h >= 10 && h <= 40 && s > 0.55 && v > 0.38 });
})();

// 팥 토스트 = 쟁반과 빵 색이 비슷해서 누끼 대신 둥글게 오림 (원본 art/ads/src/month.png 3648×2699, 두 조각 가운데를 중심으로 사진 안에 들어가는 가장 큰 원)
(async () => {
  const S = P("../ads/src/month.png"), cx = 1763, cy = 1429, r = 1265, D = 900;
  const circle = Buffer.from(`<svg width="${D}" height="${D}"><circle cx="${D / 2}" cy="${D / 2}" r="${D / 2}" fill="#fff"/></svg>`);
  await sharp(S).extract({ left: cx - r, top: cy - r, width: r * 2, height: r * 2 }).resize(D, D).composite([{ input: circle, blend: "dest-in" }]).webp({ quality: 86, alphaQuality: 90 }).toFile(O("bites_cut"));
  console.log("bites_cut.webp", D, D);
})();
