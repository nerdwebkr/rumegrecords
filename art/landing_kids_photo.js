// 랜딩(첫 화면) 썰매 탄 두 아이 = 사장님이 준 눈썰매 사진을 오려서 씀 (2026-11-27 사장님 "그림 말고 사진 잘라서")
// 원본 art/landing/src/kids_src.png (720×490). 배경(눈 언덕)을 지우는 도구가 없어서 아이들 + 썰매 테두리를 손으로 딴 점(OUTLINE)으로 오림
// → 썰매 바닥이 수평이 되게 20° 돌림 → 남는 투명 테두리 잘라냄 → public/images/landing/kids.webp
// ⚠ 실제 아이들 사진(출처 모름) → 공개 전 확인 (CLAUDE.md). 손그림 판 = art/landing_kids.js (지금 안 씀)
// 실행: node art/landing_kids_photo.js — 나온 크기·썰매 바닥 자리를 LandingRide.tsx 의 RIDER_PHOTO 에 맞추기
const sharp = require("sharp"), path = require("path");
const OUTLINE = [
  [234, 429], [236, 404], [239, 394], [246, 386], [222, 350], [221, 340], [230, 331], [262, 327], [300, 322], [318, 302],
  [332, 281], [345, 258], [354, 236], [356, 222], [366, 202], [370, 186], [372, 162], [384, 142], [396, 132], [416, 131],
  [436, 145], [452, 160], [466, 182], [470, 205], [478, 192], [490, 184], [502, 166], [502, 140], [506, 122], [528, 100],
  [553, 94], [574, 108], [582, 128], [583, 152], [576, 176], [598, 186], [616, 210], [627, 238], [630, 262], [622, 290],
  [600, 302], [588, 310], [566, 316], [548, 336], [528, 352], [490, 370], [450, 386], [400, 408], [346, 421], [282, 426],
];
const ROT = 20; // 썰매 바닥 기울기 (원본에서 오른쪽이 약 20° 올라가 있음)
(async () => {
  const src = path.join(__dirname, "landing/src/kids_src.png");
  const { width: W, height: H } = await sharp(src).metadata();
  // 테두리 안 = 불투명, 가장자리는 살짝 흐리게 (1채널 그레이 마스크, raw 로 받아 채널 수 확인)
  const m = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#000"/><polygon points="${OUTLINE.map((p) => p.join(",")).join(" ")}" fill="#fff"/></svg>`)).blur(1.2).greyscale().raw().toBuffer({ resolveWithObject: true });
  const p = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const mc = m.info.channels, pc = p.info.channels;
  const rgba = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) { rgba[i * 4] = p.data[i * pc]; rgba[i * 4 + 1] = p.data[i * pc + 1]; rgba[i * 4 + 2] = p.data[i * pc + 2]; rgba[i * 4 + 3] = m.data[i * mc]; }
  const rotated = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).rotate(ROT, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  // 폭 264 = 화면에서 가장 클 때(119px)의 2배 남짓 (2026-12-10 최적화, 그 전 440)
  const out = path.join(__dirname, "../public/images/landing/kids.webp");
  const r = await sharp(rotated).trim({ threshold: 1 }).resize({ width: 264 }).webp({ quality: 86, alphaQuality: 95 }).toFile(out);
  console.log("kids.webp", r.width, r.height, Math.round(r.size / 1024) + "KB");
})();
