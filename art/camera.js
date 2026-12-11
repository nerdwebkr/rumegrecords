// 도감 화면 카메라 버튼 그림 = 사장님이 준 즉석카메라 사진 → public/images/camera.webp
// 원본 art/camera_src.png (1761×1876, 배경은 이미 투명). 가장자리에 주황색 번짐이 남아 있어서 정리함
// 하는 일: 반투명 주황 테두리 버리기(투명도 160 미만 → 투명) → 테두리 안쪽 띠(약 10px)의 주황빛 색 빼고 살짝 어둡게
//          → instax 상호·로고 지우기 → 빈 여백 잘라내기 → 버튼 크기에 맞게 줄여 webp 저장
// 실행: 프로젝트 폴더에서 node art/camera.js
const sharp = require("sharp");

const SRC = "art/camera_src.png";
const CUT = 160;  // 이보다 투명하면 버림 (주황 번짐)
const BAND = 7;   // 가장자리 띠 두께 (흐림 정도, 클수록 두꺼움)
const OUT_W = 360;

(async () => {
  const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;

  // 1) 딱 떨어지는 투명도 판 (남길 곳 255)
  const hard = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) hard[i] = data[i * 4 + 3] >= CUT ? 255 : 0;

  // 2) 판을 흐리게 → 아직 255에 가까운 곳 = 가장자리에서 먼 안쪽. 나머지(남길 곳 중)는 가장자리 띠
  const blurred = await sharp(hard, { raw: { width: W, height: H, channels: 1 } }).blur(BAND).toColourspace("b-w").raw().toBuffer();
  for (let i = 0; i < W * H; i++) {
    const o = i * 4;
    if (!hard[i]) { data[o + 3] = 0; continue; }
    data[o + 3] = 255;
    if (blurred[i] < 250) { // 가장자리 띠: 회색으로 (주황 빼기) + 살짝 어둡게
      const g = (0.3 * data[o] + 0.59 * data[o + 1] + 0.11 * data[o + 2]) * 0.6;
      data[o] = data[o + 1] = data[o + 2] = g;
    }
  }

  // 3) instax 상호·로고 지우기 (사장님 요청 2026-11-02, 남의 상표가 가게 사이트에 크게 안 보이게)
  //    text: 상자 안 밝은 글씨(밝기 > 80)만 + 둘레 몇 px / all: 상자 통째로 (배지처럼 판 모양까지 있는 것)
  //    지운 자리는 주변 검은 몸체 평균색 + 아주 옅은 잡티로 채우고, 경계는 흐리게 섞음
  const ERASE = [
    { x0: 120, y0: 1160, x1: 390, y1: 1410, mode: "text" }, // 왼쪽 아래 "instax mini 99"
    { x0: 1265, y0: 235, x1: 1515, y1: 375, mode: "all" },  // 오른쪽 위 "INSTAX IMAGECONTROL" 배지 (판까지 통째로)
    { x0: 720, y0: 455, x1: 1410, y1: 610, mode: "text" },  // 렌즈 위 둥근 글씨 "INSTAX LENS 60mm F12.1" (한 줄 통째로)
  ];
  const lum = (o) => 0.3 * data[o] + 0.59 * data[o + 1] + 0.11 * data[o + 2];
  const region = Buffer.alloc(W * H); // 지울 곳 = 255
  const fill = [];                    // 상자마다 채울 색
  for (const b of ERASE) {
    const R = [], G = [], B = []; // 주변 색 모음 → 가운데값(중앙값) 사용 (홈 파인 검은 선에 끌려 너무 어두워지지 않게)
    const add = (o) => { R.push(data[o]); G.push(data[o + 1]); B.push(data[o + 2]); };
    if (b.mode === "all") {
      for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) region[y * W + x] = 255;
      for (let y = b.y0 - 20; y < b.y1 + 20; y++) for (let x = b.x0 - 20; x < b.x1 + 20; x++) // 상자 바깥 20px 띠의 색
        if (x < b.x0 || x >= b.x1 || y < b.y0 || y >= b.y1) { const o = (y * W + x) * 4; if (lum(o) < 80) add(o); }
    } else {
      for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) {
        const o = (y * W + x) * 4;
        if (lum(o) > 80) region[y * W + x] = 255; else add(o);
      }
    }
    const med = (a) => a.sort((p, q) => p - q)[a.length >> 1];
    fill.push([med(R), med(G), med(B)]);
  }
  // 글씨 둘레 반짝임까지 덮게 넓힘 + 경계를 부드럽게 (soft = 0~255 섞는 비율)
  const soft = await sharp(region, { raw: { width: W, height: H, channels: 1 } }).blur(6).linear(3, 0).blur(2).toColourspace("b-w").raw().toBuffer();
  ERASE.forEach((b, k) => {
    const [fr, fg, fb] = fill[k];
    for (let y = b.y0 - 15; y < b.y1 + 15; y++) for (let x = b.x0 - 15; x < b.x1 + 15; x++) {
      const i = y * W + x, a = soft[i] / 255;
      if (!a) continue;
      const o = i * 4, noise = (Math.random() - 0.5) * 6; // 옅은 잡티 (평평해 보이지 않게)
      data[o] = data[o] * (1 - a) + (fr + noise) * a;
      data[o + 1] = data[o + 1] * (1 - a) + (fg + noise) * a;
      data[o + 2] = data[o + 2] * (1 - a) + (fb + noise) * a;
    }
  });
  // 4) 투명 여백 잘라내고 줄여서 저장 (줄이면 경계는 자연스럽게 부드러워짐)
  const out = await sharp(data, { raw: { width: W, height: H, channels: 4 } })
    .trim({ threshold: 1 })
    .resize(OUT_W)
    .webp({ quality: 86, alphaQuality: 90 })
    .toFile("public/images/camera.webp");
  console.log("ok", out.width, out.height, (out.height / out.width).toFixed(3), Math.round(out.size / 1024) + "KB");
})();
