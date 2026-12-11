// 두 번째 기사 사진 만들기 (2026-11-24): 머리와 자막이 세로로 멀어서 16:10 에 다 안 들어감
// → "뭐예요?" 자막만 모양대로 오려 살짝 키워 위로 올리고, 위에서부터 16:10 으로 자름.  실행: node art/ads/map.js
const sharp = require("sharp"), path = require("path");
const SRC = path.join(__dirname, "src/map.png"), OUT = path.join(__dirname, "../../public/images/ads/map.webp");
const BOX = { left: 80, top: 352, width: 324, height: 196 }, K = 1.16; // 자막 자리 · 키우는 배율
(async () => {
  // 자막 모양 (말풍선 + 꼬리 + 물음표 구름)
  const mask = Buffer.from(`<svg width="${BOX.width}" height="${BOX.height}"><g fill="#fff"><rect x="30" y="64" width="283" height="123" rx="14"/><path d="M152 68 L171 31 L190 68Z"/><circle cx="58" cy="61" r="48"/></g></svg>`);
  const cut = await sharp(await sharp(SRC).extract(BOX).ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png().toBuffer()).resize(Math.round(BOX.width * K)).png().toBuffer();
  const W = 728, H = 455, m = await sharp(cut).metadata();
  const base = await sharp(SRC).extract({ left: 6, top: 0, width: W, height: H }).png().toBuffer();
  // 원래 자막 윗부분(잘리고 남은 것)이 다 덮이게 왼쪽 아래에 놓음
  await sharp(base).composite([{ input: await sharp(cut).extract({ left: 0, top: 0, width: m.width, height: m.height }).toBuffer(), left: 46, top: H - m.height + 11 }]).webp({ quality: 88 }).toFile(OUT);
  console.log("ok");
})();
