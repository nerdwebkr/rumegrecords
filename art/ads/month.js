// 이달의 술과 바이츠 기사 사진 만들기 (MonthArticle.tsx).  실행: node art/ads/month.js
// 샌드위치 원본 = art/ads/src/month.png, 술 = art/whisky/src/kilchoman-sanaig.png (350×350 작은 사진이라 2배로 키움 — 큰 원본 받으면 교체)
const sharp = require("sharp"), path = require("path"), P = (p) => path.join(__dirname, p), O = (n) => P("../../public/images/month/" + n + ".webp"),
  OFF = (n) => P("../unused_public/images/month/" + n + ".webp"); // bites2 · drink = 지금 안 씀 (2026-12-06 public 밖으로)
(async () => {
  const S = P("src/month.png"), m = await sharp(S).metadata();
  await sharp(S).extract({ left: 700, top: 0, width: Math.round(m.height * 0.8), height: m.height }).resize(1100, 1375).webp({ quality: 86 }).toFile(O("bites"));
  await sharp(S).extract({ left: 1050, top: 900, width: 1360, height: 1700 }).resize(900, 1125).webp({ quality: 86 }).toFile(OFF("bites2"));
  await sharp(P("../whisky/src/kilchoman-sanaig.png")).resize(700, 700, { kernel: "lanczos3" }).sharpen({ sigma: 1 }).webp({ quality: 88 }).toFile(OFF("drink"));
})();
