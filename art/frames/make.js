// 루멕 사진첩(액자 벽)용 진짜 액자 그림 만들기 (2026-11-10)
// 원본 art/frames/src/102~107.png = 사장님이 보내준 액자 사진들 (⚠ 핀터레스트 등 남의 사진 — 임시. 공개 전 가게 액자 직접 찍은 사진으로 교체)
// 하는 일: 사진에서 액자 바깥 테두리만 반듯하게 잘라 → public/images/frames/이름.webp
//          + 루멕 사진이 들어갈 "창" 자리(액자 안 원래 사진·그림·빈 칸)를 액자 크기 대비 %로 계산해서 출력
//          → 그 숫자를 components/FrameWall.tsx 의 FRAME_IMGS 에 붙여 넣음
// 창 자리는 원래 사진 위에 루멕 사진을 덮어 씌우는 거라 지울 필요 없음
// 실행: 프로젝트 폴더에서 node art/frames/make.js
const sharp = require("sharp");
const fs = require("fs");

// [원본 번호, 액자 바깥 x, y, 오른쪽 x, 아래 y (원본 픽셀, 모서리 확대해서 직접 잼), 창들 [[x, y, w, h], ...]]
const F = {
  walnut2: [102, 60, 89, 723, 908, [[389, 416, 192, 132], [390, 584, 192, 132]]], // 호두나무 테 + 크림 매트, 창 2개 (위·아래)
  redCream: [104, 78, 385, 336, 740, [[180, 520, 73, 90]]],    // 빨간 테 + 노란 크림 매트
  redRed: [104, 375, 289, 631, 637, [[470, 420, 70, 88]]],     // 빨간 테 + 빨간 매트
  walnutBox: [105, 129, 167, 610, 737, [[271, 312, 198, 285]]], // 진한 호두나무 상자 액자 + 흰 매트 (원래 그림 자리)
  redBox: [107, 210, 283, 519, 668, [[310, 407, 109, 110]]],   // 빨간 상자 액자 + 폴라로이드 (사진 부분만 창)
  goldOrnate: [103, 243, 201, 392, 322, [[259, 219, 118, 86]]], // 금색 조각 테 (가로)
  blackWide: [103, 290, 347, 439, 551, [[310, 370, 108, 160]]], // 굵은 검은 테 (세로)
  goldGreen: [103, 415, 574, 530, 716, [[438, 597, 68, 95]]],   // 금색 테 + 초록 매트
  silver: [103, 289, 573, 386, 648, [[305, 587, 66, 46]]],      // 은색 테 + 흰 매트 (가로)
};

(async () => {
  fs.mkdirSync("public/images/frames", { recursive: true });
  const out = {};
  for (const [name, [n, x0, y0, x1, y1, wins]] of Object.entries(F)) {
    const w = x1 - x0, h = y1 - y0;
    const res = await sharp(`art/frames/src/${n}.png`).extract({ left: x0, top: y0, width: w, height: h })
      .webp({ quality: 88 }).toFile(`public/images/frames/${name}.webp`);
    const p = (v, of) => +((v / of) * 100).toFixed(2);
    out[name] = { w, h, wins: wins.map(([x, y, ww, hh]) => [p(x - x0, w), p(y - y0, h), p(ww, w), p(hh, h)]), kb: Math.round(res.size / 1024) };
  }
  for (const [k, v] of Object.entries(out)) console.log(`  ${k}: { w: ${v.w}, h: ${v.h}, wins: ${JSON.stringify(v.wins)} }, // ${v.kb}KB`);
})();
