// 랜딩(첫 화면) 루멕 · 마포갈비 = 사장님이 준 외관 사진을 오려서 씀 (2026-11-28 사장님 "루멕과 마포갈비 그림 대신 이 사진 크롭해서")
// 원본: art/landing/src/rumeg_photo_src.png (루멕 정면) · mapo_photo_src.png (마포갈비 + 루멕 왼쪽)
// 하늘·뒤 건물은 지우고 건물만 (손으로 딴 테두리 점, 좌표 = 원본을 폭 2000 으로 줄인 화면 기준 → 실제 = × 원본폭/2000)
// 결과 단위 = "가게 그림 단위"(루멕 폭 800) → components/LandingRide.tsx 의 SHOP·DOOR·GROUND·MAPO 숫자와 맞추기 (아래 콘솔에 찍힘)
// 실행: node art/landing_photos.js → public/images/landing/shop_photo.webp · mapo_photo.webp  (그 전 손그림 = art/landing_shop.js · art/landing_neighbor.js)
const sharp = require("sharp"), path = require("path");
const D = 2000;
const UP = 1.5; // 단위 1 = 1.5px. 컴퓨터에서 루멕이 가장 클 때 601px(= 단위 0.75px) → 고해상도 화면(2배)에서도 딱 맞음 (2026-12-10 최적화, 그 전 2 = 필요보다 큼)
// 루멕: 왼쪽 벽 52 ~ 오른쪽 벽 1905, 지붕 꼭대기 620 ~ 인도 아래 1250
const RUMEG = { src: "rumeg_photo_src.png", out: "shop_photo.webp", box: [52, 620, 1905, 1250],
  // 왼쪽 위 = 검은 지붕 선을 따라 (그 위 파란 천·실외기·뒤 지붕은 뺌, 2026-11-28 사장님이 선으로 그려 준 부분)
  // 지붕 = 곧은 선 두 개 (왼쪽 벽 위 → 꼭대기 → 오른쪽 끝, 2026-11-28 "선이 삐뚤빼뚤, 일직선으로 곧게") — 실외기·파란 천은 선 아래로 안 들어옴
  poly: [[52, 1250], [52, 856], [1012, 646], [1872, 684], [1906, 700], [1906, 1088], [52, 1250]] };
// 마포갈비: 왼쪽 끝 0 ~ 루멕 벽 바로 앞 945, 간판 위 395 ~ 길 1320
const MAPO = { src: "mapo_photo_src.png", out: "mapo_photo.webp", box: [0, 395, 945, 1320],
  poly: [[0, 395], [815, 395], [818, 648], [870, 652], [940, 740], [945, 1250], [0, 1320]] };
const K = 800 / (RUMEG.box[2] - RUMEG.box[0]); // 화면 px → 가게 그림 단위 (루멕)
const K2 = K / 1.2;                             // 마포갈비 사진은 루멕 사진보다 1.2배 가까이 찍힘 (창문·간판 크기로 잼)

async function cut(o, unit) {
  const src = path.join(__dirname, "landing/src", o.src);
  const { width: W, height: H } = await sharp(src).metadata(), s = W / D;
  const [x0, y0, x1, y1] = o.box, w = Math.round((x1 - x0) * s), h = Math.round((y1 - y0) * s);
  const pts = o.poly.map(([x, y]) => `${((x - x0) * s).toFixed(1)},${((y - y0) * s).toFixed(1)}`).join(" ");
  const mask = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><polygon points="${pts}" fill="#fff"/></svg>`)).blur(2).extractChannel(0).raw().toBuffer();
  const rgb = await sharp(src).extract({ left: Math.round(x0 * s), top: Math.round(y0 * s), width: w, height: h }).removeAlpha().raw().toBuffer();
  const rgba = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) { rgba[i * 4] = rgb[i * 3]; rgba[i * 4 + 1] = rgb[i * 3 + 1]; rgba[i * 4 + 2] = rgb[i * 3 + 2]; rgba[i * 4 + 3] = mask[i]; }
  const outW = Math.round((x1 - x0) * unit * UP), outH = Math.round((y1 - y0) * unit * UP);
  const r = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).resize(outW, outH).webp({ quality: 82, alphaQuality: 90 })
    .toFile(path.join(__dirname, "../public/images/landing", o.out));
  console.log(o.out, r.width, r.height, Math.round(r.size / 1024) + "KB", "→ 단위", (r.width / UP).toFixed(1), "×", (r.height / UP).toFixed(1));
}
(async () => {
  await cut(RUMEG, K); await cut(MAPO, K2);
  const u = (x, y) => [((x - RUMEG.box[0]) * K).toFixed(1), ((y - RUMEG.box[1]) * K).toFixed(1)];
  console.log("루멕 문 (x1,y1)-(x2,y2):", u(842, 770), u(1148, 1100), "| 땅 왼쪽·오른쪽 y:", u(52, 1195)[1], u(1905, 1040)[1]);
  console.log("마포갈비: 폭·높이", ((MAPO.box[2] - MAPO.box[0]) * K2).toFixed(1), ((MAPO.box[3] - MAPO.box[1]) * K2).toFixed(1), "| 땅(루멕 벽 앞)이 위에서", ((1235 - MAPO.box[1]) * K2).toFixed(1));
})();
