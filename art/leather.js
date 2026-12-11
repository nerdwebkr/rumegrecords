// 루멕 도감 표지 가죽 만들기 → public/images/album_leather.webp
// 원본: Poly Haven "Fabric Leather 02" (CC0 = 상업용 포함 자유 사용, 출처 표기 의무 없음)
//   https://polyhaven.com/a/fabric_leather_02  → art/fabric_leather_02_diff_2k.jpg (2048×2048)
// 하는 일: 이음선 없는 오른쪽 부분만 노트 비율(1200×1680)로 자르고,
//          황갈색 → 사장님 사진 속 낡은 먹색 가죽(평균 74,68,62)으로 바꾸고, 주름·얼룩은 살짝 진하게
// 실행: 프로젝트 폴더에서 node art/leather.js
const sharp = require("sharp");

const SRC = "art/fabric_leather_02_diff_2k.jpg";
const TARGET = [74, 68, 62]; // 원하는 평균 색 (회갈색 먹색)
const CONTRAST = 1.5;        // 1보다 크면 낡은 얼룩·주름이 더 잘 보임

(async () => {
  // 1) 자르기 + 색 빼기 (거의 흑백)
  const grey = await sharp(SRC)
    .extract({ left: 840, top: 0, width: 1200, height: 1680 })
    .modulate({ saturation: 0.12 })
    .toBuffer();
  // 2) 평균을 목표 색으로 + 대비 올리기: 결과 = 평균색 + (원래 - 원래평균) × 배율 × CONTRAST
  const { channels } = await sharp(grey).stats();
  const mul = TARGET.map((t, i) => (t / channels[i].mean) * CONTRAST);
  const add = TARGET.map((t) => t * (1 - CONTRAST));
  const info = await sharp(grey)
    .linear(mul, add)
    .resize(720, 1008)
    .webp({ quality: 78 })
    .toFile("public/images/album_leather.webp");
  console.log("ok", info.width, info.height, Math.round(info.size / 1024) + "KB");
})();
