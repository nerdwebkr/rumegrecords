// 닷지 게임(바 선물 상자 · 작업대 Start 메뉴) 1~5호기 얼굴 → webp (2026-12-04 사장님 "1호기부터 5호기 얼굴만 크롭해서")
// 원본 = art/poker/src/1~5.png (포커 카드와 같은 사진) → public/images/santa/staff1~5.webp (정사각형, 게임이 동그랗게 잘라 졸라맨 머리에)
// 실행: node art/santa/faces.js   (프로젝트 폴더에서) — 사진을 바꾸면 santaDraw.ts STAFF_PHOTOS 의 ?v= 올리기
// 자리를 고치려면 BOX 만: [왼쪽 x, 위 y, 한 변] (원본 픽셀, 얼굴이 가운데)
const sharp = require("sharp");
const BOX = [
  [170, 135, 190],    // 1호기 = 얼굴을 가린 LP 표지 얼굴
  [365, 310, 300],    // 2호기
  [441, 553, 1330],   // 3호기
  [1086, 957, 773],   // 4호기
  [893, 627, 1064],   // 5호기
];
(async () => {
  for (let i = 0; i < BOX.length; i++) {
    const [left, top, s] = BOX[i], out = `public/images/santa/staff${i + 1}.webp`;
    const info = await sharp(`art/poker/src/${i + 1}.png`).extract({ left, top, width: s, height: s }).resize(192, 192).webp({ quality: 84 }).toFile(out);
    console.log(out, info.size + "B");
  }
})();
