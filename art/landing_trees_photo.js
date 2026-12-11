// 랜딩 은행나무 두 그루 = 사장님이 준 은행나무 사진을 오려서 씀 (2026-11-27 사장님 "직접 그리지 말고 사진 참고해서 크롭해서")
// 원본 art/landing/src/ginkgo_src.png (어두운 벽 앞 은행나무 세 그루, 736×981) 중 가운데·오른쪽 나무
// 잎 = 노란색만 골라냄(색 키) + 잎 사이 작은 구멍은 메움, 줄기 = 손으로 잰 자리(TRUNK)만 오림, 덤불·벽은 지움
// 실행: node art/landing_trees_photo.js → public/images/landing/ginkgo1.webp · ginkgo2.webp (바닥 = 줄기 밑동)
// ⚠ 남의 사진(출처 모름) → 공개 전 확인 (CLAUDE.md). 그 전 손그림 나무 = art/landing_tree.js (지금 안 씀)
const sharp = require("sharp"), path = require("path");
// h = 저장할 높이(px): 화면에서 가장 클 때(200 · 225px)의 2배 (2026-12-10 최적화, 그 전 = 원본 그대로 610 · 702)
const TREES = [
  // box = 자를 칸, leafBottom = 잎을 찾는 아래 끝(그 아래 덤불은 버림), trunk = 줄기 [위 y, 아래 y, 위 x1~x2, 아래 x1~x2]
  { name: "ginkgo1", h: 402, box: [262, 270, 204, 616], leafBottom: 690, trunk: [660, 885, [343, 357], [338, 361]] },
  { name: "ginkgo2", h: 450, box: [476, 176, 260, 716], leafBottom: 645, trunk: [600, 890, [593, 610], [590, 614]] },
];
(async () => {
  const src = path.join(__dirname, "landing/src/ginkgo_src.png");
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  for (const t of TREES) {
    const [bx, by, bw, bh] = t.box;
    // 1) 잎 마스크 (노랑: 빨강·초록 높고 파랑 낮음)
    const leaf = Buffer.alloc(bw * bh);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const X = bx + x, Y = by + y; if (Y > t.leafBottom) continue;
      const i = (Y * W + X) * 3, r = data[i], g = data[i + 1], b = data[i + 2];
      if (r > 110 && g > 0.5 * r && b < 0.3 * r && r - b > 90) leaf[y * bw + x] = 255;
    }
    // 2) 구멍 메우기: 살짝 흐리게 한 뒤 다시 자름 (가장자리는 부드럽게)
    const sb = await sharp(leaf, { raw: { width: bw, height: bh, channels: 1 } }).blur(1.6).raw().toBuffer({ resolveWithObject: true }), sc = sb.info.channels; // 결과 칸 수 확인 (1이 아닐 수 있음)
    const a = Buffer.alloc(bw * bh);
    for (let i = 0; i < bw * bh; i++) a[i] = Math.max(leaf[i], Math.min(255, Math.max(0, (sb.data[i * sc] - 70) * 2.2)));
    // 3) 줄기 (위·아래 폭을 이어 사다리꼴)
    const [ty1, ty2, [tx1, tx2], [bx1, bx2]] = t.trunk;
    for (let Y = ty1; Y <= ty2; Y++) {
      const k = (Y - ty1) / (ty2 - ty1), x1 = tx1 + (bx1 - tx1) * k, x2 = tx2 + (bx2 - tx2) * k;
      for (let X = Math.floor(x1); X <= Math.ceil(x2); X++) {
        const x = X - bx, y = Y - by; if (x < 0 || x >= bw || y < 0 || y >= bh) continue;
        const edge = Math.min(X - x1, x2 - X); a[y * bw + x] = Math.max(a[y * bw + x], edge >= 1 ? 255 : Math.max(0, edge) * 255);
      }
    }
    const rgba = Buffer.alloc(bw * bh * 4);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const i = ((by + y) * W + bx + x) * 3, o = (y * bw + x) * 4;
      rgba[o] = data[i]; rgba[o + 1] = data[i + 1]; rgba[o + 2] = data[i + 2]; rgba[o + 3] = a[y * bw + x];
    }
    const r = await sharp(rgba, { raw: { width: bw, height: bh, channels: 4 } }).trim({ threshold: 1 }).resize({ height: t.h }).webp({ quality: 85, alphaQuality: 90 })
      .toFile(path.join(__dirname, `../public/images/landing/${t.name}.webp`));
    console.log(t.name + ".webp", r.width, r.height, Math.round(r.size / 1024) + "KB");
  }
})();
