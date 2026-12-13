// 직원 증명사진 → webp (2026-12-04)
// 원본 = art/staff/src/team.png (사장님이 준 단체 사진 1200×1200) 에서 1~5호기를 3:4 로 잘라냄 (누가 몇 호기인지 = 아래 BOX 순서)
//   → public/images/staff/1.webp ~ 5.webp
//   (그 전 = 사장님이 직접 자른 사진 5장 art/staff/src/old/1~5.png — 비율이 제각각이라 바꿈)
// 실행: node art/staff/photos.js   (프로젝트 폴더에서) — 사진을 바꾸면 StaffIntro.tsx 의 ?v= 숫자 올리기
// 자리를 고치려면 BOX 만: [왼쪽 x, 위 y, 폭] (높이 = 폭 × 4/3, 사진 창 칸이 3:4)
// 2026-12-13: 네 번째 칸에 원본 파일을 적으면 단체 사진 대신 그 사진에서 자름 (5호기 = 사장님이 준 따로 찍은 사진 art/staff/src/5.jpg)
const sharp = require("sharp");
const SRC = "art/staff/src/team.png";
const BOX = [ // 2026-12-04 사장님 "끝자락에 다른 사람이 들어와 지저분" → 얼굴 중심으로 더 확대 (폭 290 → 204)
  // 같은 날 사장님이 호기 바꿈 (1↔3, 2↔5, 3↔5) + "2·3·5호기 위로 좀 올려줘 1호기랑 비슷하게" → 위 y 를 키워 얼굴이 칸 위쪽으로
  [493, 184, 204],  // 1호기 = 단체 사진 가운데 사람
  [902, 191, 204],  // 2호기 = 맨 오른쪽 사람
  [253, 216, 204],  // 3호기 = 왼쪽 두 번째 사람
  [723, 260, 200],  // 4호기 = 오른쪽 두 번째 사람
  [775, 520, 1300, "art/staff/src/5.jpg"], // 5호기 = 2026-12-13 사장님이 준 사진(책장 앞, 2869×4594)에서 얼굴·어깨 (그 전 = 단체 사진 맨 왼쪽 사람 [33, 211, 204])
];
const OUT_W = 360; // 저장 폭 (자른 것보다 크면 그대로 둠 — 억지로 키우면 흐려짐)
// (5호기처럼 큰 사진은 360 으로 줄어듦, 나머지 단체 사진 칸은 204 그대로)
(async () => {
  for (let i = 0; i < BOX.length; i++) {
    const [left, top, w, src = SRC] = BOX[i], h = Math.round((w * 4) / 3); // src = 따로 준 원본이 있으면 그것
    const out = `public/images/staff/${i + 1}.webp`;
    const info = await sharp(src).extract({ left, top, width: w, height: h })
      .resize({ width: Math.min(OUT_W, w) }).webp({ quality: 84 }).toFile(out);
    console.log(out, info.width + "x" + info.height, info.size + "B");
  }
})();
