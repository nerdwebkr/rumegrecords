// 랜딩 "마포갈비 아주머니의 분노" 창 사진 (2026-11-27 사장님이 준 사진 art/landing/src/grandma_src.png → 가운데 정사각형으로 자름)
// 실행: node art/landing_grandma.js → public/images/landing/grandma.webp
// ⚠ 실제 인물(방송 화면으로 보임) → 공개 전 확인 (CLAUDE.md)
const sharp = require("sharp"), path = require("path");
(async () => {
  const src = path.join(__dirname, "landing/src/grandma_src.png");
  const { width: w, height: h } = await sharp(src).metadata(), s = Math.min(w, h);
  const r = await sharp(src).extract({ left: Math.round((w - s) / 2), top: 0, width: s, height: s }).resize(300, 300).webp({ quality: 86 }).toFile(path.join(__dirname, "../public/images/landing/grandma.webp"));
  console.log("grandma.webp", r.width, r.height, Math.round(r.size / 1024) + "KB");
})();
