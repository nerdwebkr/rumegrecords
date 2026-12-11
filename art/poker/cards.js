// 포커 게임 카드 사진 · 호스트 사진 → webp (2026-12-04 사장님 "1호기부터 5호기 사진으로, 6번째 사진은 잘 크롭해서 호스트로")
// 원본 = art/poker/src/1~5.png (1~5호기, 사장님이 보낸 순서) · host.png (폴라로이드 "양캐리" — 사진 칸만 오림)
//   → public/images/poker/1~5.webp (카드 그림, 3:4) · host.webp (호스트, 3:4)
// 실행: node art/poker/cards.js   (프로젝트 폴더에서) — 사진을 바꾸면 PokerWin.tsx 의 CARD_V 숫자 올리기
// 자리를 고치려면 BOX 만: [왼쪽 x, 위 y, 폭] (원본 픽셀, 높이 = 폭 × 4/3)
const sharp = require("sharp");
const BOX = {
  1: [140, 100, 380],    // 1호기 = LP 로 얼굴 가리고 브이
  2: [215, 180, 600],   // 2호기 = 스티커 기타
  3: [340, 250, 1500],  // 3호기 = 동그란 안경 셀카
  4: [840, 700, 1300],  // 4호기 = 턴테이블 앞
  5: [775, 500, 1300],  // 5호기 = 노란 모자 + 책
  host: [170, 250, 330], // 호스트 = 파란 모자 (폴라로이드 사진 칸 오른쪽)
};
const OUT_W = { host: 420 }; // 저장 폭 (카드 = 300)
(async () => {
  for (const [k, [left, top, w]] of Object.entries(BOX)) {
    const h = Math.round((w * 4) / 3);
    const out = `public/images/poker/${k}.webp`;
    const info = await sharp(`art/poker/src/${k}.png`).extract({ left, top, width: w, height: h })
      .resize({ width: Math.min(OUT_W[k] ?? 300, w) }).webp({ quality: 84 }).toFile(out);
    console.log(out, info.width + "x" + info.height, info.size + "B");
  }
})();
