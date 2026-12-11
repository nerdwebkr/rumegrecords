// 첫 화면 문이 밀렸을 때 문 자리에 보이는 가게 안 → public/images/door_inside.webp (100×206 = 문짝과 같은 크기)
// 원본 art/exterior_night_src.png 에서 문 유리 너머로 보이는 실내(벽·액자·조명)를 그대로 가져와
//   위쪽 = 유리 너머 실내 (문틀 빼고 문 자리 너비로 늘림)
//   아래쪽 = 사진에 안 보이는 부분이라, 실내를 뒤집어 흐리게·어둡게 깔아 바닥에 비친 불빛처럼 이어 붙임
// 실행: 프로젝트 폴더에서 node art/inside.js
const sharp = require("sharp");

const SRC = "art/exterior_night_src.png";
const GLASS = { left: 303, top: 234, width: 82, height: 86 }; // 문 유리 안쪽 (문틀 제외)
const W = 100, H = 206, TOP_H = 120; // 결과 크기, 위쪽 실내 높이

(async () => {
  const glass = await sharp(SRC).extract(GLASS).toBuffer();

  // 위쪽: 유리 너머 실내를 문 너비에 맞게 (위아래 조금 넉넉히, 아래 18px는 바닥과 섞이는 자리)
  const top = await sharp(glass).resize(W, TOP_H + 18, { fit: "cover" }).blur(0.4).png().toBuffer();
  // 아래 18px를 점점 투명하게 → 바닥과 자연스럽게 섞임
  const fadeMask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${TOP_H + 18}">
    <defs><linearGradient id="m" x1="0" y1="0" x2="0" y2="1">
      <stop offset="${(TOP_H - 18) / (TOP_H + 18)}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient></defs><rect width="100%" height="100%" fill="url(#m)"/></svg>`);
  const topFaded = await sharp(top).ensureAlpha().composite([{ input: fadeMask, blend: "dest-in" }]).png().toBuffer();

  // 아래쪽(바닥): 실내를 뒤집어 크게 흐리고, 안쪽 깊을수록(위) 밝고 문턱 쪽(아래)으로 갈수록 어두운 따뜻한 갈색으로 덮음
  const floorH = H - TOP_H + 18;
  const refl = await sharp(glass).flip().resize(W, floorH, { fit: "cover" }).blur(5).modulate({ brightness: 0.55 }).png().toBuffer();
  const shade = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${floorH}">
    <defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8a6040" stop-opacity=".45"/><stop offset="1" stop-color="#1e130b" stop-opacity=".92"/>
    </linearGradient></defs><rect width="100%" height="100%" fill="url(#f)"/></svg>`);
  const floor = await sharp(refl).composite([{ input: shade }]).png().toBuffer();

  const out = await sharp({ create: { width: W, height: H, channels: 3, background: "#5a3c24" } })
    .composite([{ input: floor, top: TOP_H - 18, left: 0 }, { input: topFaded, top: 0, left: 0 }])
    .webp({ quality: 92 })
    .toFile("public/images/door_inside.webp");
  console.log("ok", out.width, out.height, Math.round(out.size / 1024) + "KB");
})();
