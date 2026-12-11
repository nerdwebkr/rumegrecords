// 불 끄면 바 창밖에 보이는 눈 쌓인 트리 두 그루 + 눈 언덕 (2026-11-25 사장님 "비에이 크리스마스트리처럼, 키 차이 나게") — Claude 가 그림
// 먹색 가지 위에 하얀 눈. 그림 칸 = Snow.tsx 의 창 네모(597×767, 바 그림에서 x 1391·y 363 부터)와 같은 크기라 그대로 겹치면 됨
// 실행: node art/trees.js → public/images/page2/snow_trees.webp
const sharp = require("sharp"), path = require("path"), brush = require("./brush");
const W = 597, H = 767;
const ink = brush({ ink: "#1f1b18", jitter: 0.8, seed: 21 }), snow = brush({ ink: "#f7f2e6", jitter: 0.7, seed: 33 });
const r = snow.rnd;

// 눈 언덕 (멀리 지평선 한 줄 + 앞쪽 옅은 굴곡)
snow.stroke([[196, 490], [250, 473], [300, 464], [380, 452], [458, 445], [530, 444], [600, 450]], 4.6);
snow.stroke([[236, 520], [300, 506], [356, 503]], 2.6); snow.stroke([[430, 500], [490, 490], [540, 491]], 2.6);
snow.stroke([[380, 570], [440, 556], [500, 556]], 2.4); snow.stroke([[500, 640], [548, 630], [588, 634]], 2.4);

// 트리 (통통한 원뿔): cx = 가운데, top·base = 꼭대기·밑동 y, half = 맨 아래 반너비, n = 층 수, k = 붓 굵기
// 층마다 처마처럼 바깥이 늘어진 치마 모양 → 먹으로 왔다 갔다 낙서해 채우고, 층 윗면에 눈을 두툼하게 얹음
function tree(cx, top, base, half, n, k) {
  const h = base - top, foot = base - h * 0.06, jit = (v) => (r() - 0.5) * v;
  ink.stroke([[cx - 5 * k, foot - 6], [cx - 5 * k, base + 2]], 6 * k); ink.stroke([[cx + 4 * k, foot - 6], [cx + 4 * k, base + 2]], 6 * k); // 밑동
  for (let i = n - 1; i >= 0; i--) { // 아래층부터 (윗층이 앞에 덮이게)
    const y0 = top + (foot - top) * (i === 0 ? 0 : (i - 0.32) / n), y1 = top + (foot - top) * ((i + 1) / n), w0 = half * Math.max(0, i - 0.5) / n * 0.72, w1 = half * ((i + 1) / n) ** 0.94;
    // 먹으로 채우기: 한 붓으로 왔다 갔다
    const z = [], rows = Math.max(4, Math.round((y1 - y0) / (5.2 * k)));
    for (let q = 0; q <= rows; q++) { const t = q / rows, w = w0 + (w1 - w0) * t ** 0.85, side = q % 2 ? 1 : -1; z.push([cx + side * w * (0.9 + r() * 0.12), y0 + (y1 - y0) * t * 0.9 + w * 0.1 + jit(2)]); }
    ink.stroke(z, 4.6 * k);
    // 처마 끝: 삐죽삐죽 늘어진 가지
    const m = 5 + i;
    for (let q = 0; q <= m; q++) { const u = -1 + (2 * q) / m, x = cx + u * w1 * 0.97; ink.stroke([[x - u * 5 * k, y1 - 10 * k - Math.abs(u) * 1], [x + u * 4 * k, y1 + 2 * k + Math.abs(u) * h * 0.022 + r() * 4 * k]], [5.4 * k, 2.8 * k]); }
  }
  // 눈: 층 윗면 바깥쪽으로 흘러내리는 두툼한 덩이 (좌우 다르게, 군데군데 비게)
  for (let i = 0; i < n; i++) {
    const y1 = top + (foot - top) * ((i + 1) / n), y0 = top + (foot - top) * (i / n), w1 = half * ((i + 1) / n) ** 0.94, gap = y1 - y0;
    for (const sd of [-1, 1]) {
      const e = 0.8 + r() * 0.14, st = 0.12 + r() * 0.16;
      snow.stroke([[cx + sd * w1 * st, y0 + gap * (0.42 + r() * 0.12)], [cx + sd * w1 * 0.52, y0 + gap * 0.66], [cx + sd * w1 * e, y1 - 2 * k + r() * 3]], [5 * k + i * 0.35, 9 * k]);
      if (r() > 0.25 && i > 0) snow.stroke([[cx + sd * w1 * (0.3 + r() * 0.1), y1 - gap * 0.2], [cx + sd * w1 * (0.52 + r() * 0.1), y1 - gap * 0.06]], [4.4 * k, 6.4 * k]);
      if (i > 1) snow.stroke([[cx + sd * w1 * (0.06 + r() * 0.06), y1 - gap * (0.2 + r() * 0.1)], [cx + sd * w1 * (0.2 + r() * 0.06), y1 - gap * 0.12]], 4.6 * k);
    }
  }
  snow.stroke([[cx - 3 * k, top + 12 * k], [cx, top - 2], [cx + 3 * k, top + 11 * k]], 5.4 * k); // 꼭대기
  snow.stroke([[cx - half * 0.5, base + 12], [cx, base + 8], [cx + half * 0.55, base + 11]], 3.4 * k); // 밑동 앞 눈
}
tree(458, 182, 440, 92, 6, 1);      // 큰 나무
tree(300, 336, 456, 45, 4, 0.78);   // 작은 나무

(async () => {
  const a = await sharp(ink.svg(W, H, 3), { unlimited: true }).resize(W * 2, H * 2).png().toBuffer(), b = await sharp(snow.svg(W, H, 3), { unlimited: true }).resize(W * 2, H * 2).png().toBuffer();
  const o = await sharp({ create: { width: W * 2, height: H * 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: a }, { input: b }]).webp({ quality: 88, alphaQuality: 95 }).toFile(path.join(__dirname, "../public/images/page2/snow_trees.webp"));
  console.log(o.width, o.height, o.size);
})();
