// 루멕 도감 표지(임시) = 사장님이 준 노트 사진에서 배경 지우기 → public/images/album_cover.webp
// ⚠ 원본 art/notebook_ref.png 는 핀터레스트에서 받은 남의 사진 (저작권 있음).
//    로컬 확인용 임시. 사이트 공개(배포) 전에 루멕 노트를 직접 찍은 사진으로 바꿀 것.
// 하는 일: 노트 부분만 자르기 → 노트 테두리(직접 잰 다각형) 안만 남기고 검은 천 배경은 투명하게
//          → 테두리 밖으로 삐져나온 열쇠 장식은 밝은 부분(쇠)만 살림 → 경계 살짝 부드럽게 → webp 저장
//          (가죽 일부가 배경만큼 어두워서 밝기로만 자르면 노트까지 지워짐 → 테두리를 직접 잼)
// 실행: 프로젝트 폴더에서 node art/notebook.js
const sharp = require("sharp");

const SRC = "art/notebook_ref.png"; // 736×701
const CROP = { left: 130, top: 50, width: 440, height: 595 };
// 노트 테두리 (원본 사진 좌표, 왼쪽 위 책등부터 시계 방향)
const OUTLINE = [[174, 82], [184, 73], [254, 62], [420, 66], [538, 76], [551, 86], [553, 300], [551, 598], [545, 617],
  [420, 621], [254, 629], [183, 625], [174, 617], [171, 400]];
const KEY = { x0: 135, x1: 192, y0: 98, y1: 206 }; // 왼쪽 위 열쇠 장식 자리
const METAL = 60; // 열쇠 자리에서 이보다 밝으면 쇠로 보고 남김

(async () => {
  const { width: W, height: H } = CROP;
  const { data } = await sharp(SRC).extract(CROP).removeAlpha().raw().toBuffer({ resolveWithObject: true });

  // 1) 테두리 다각형을 흰색으로 칠한 판 = 노트 자리
  const pts = OUTLINE.map(([x, y]) => `${x - CROP.left},${y - CROP.top}`).join(" ");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#000"/><polygon points="${pts}" fill="#fff"/></svg>`;
  const mask = await sharp(Buffer.from(svg)).toColourspace("b-w").raw().toBuffer();

  // 2) 열쇠 자리: 밝은 쇠 부분도 남김
  for (let y = KEY.y0 - CROP.top; y < KEY.y1 - CROP.top; y++) {
    for (let x = KEY.x0 - CROP.left; x < KEY.x1 - CROP.left; x++) {
      const i = y * W + x;
      const lum = 0.3 * data[i * 3] + 0.59 * data[i * 3 + 1] + 0.11 * data[i * 3 + 2];
      if (lum > METAL) mask[i] = 255;
    }
  }

  // 3) 경계 부드럽게 (흑백 1채널 유지)
  const soft = await sharp(mask, { raw: { width: W, height: H, channels: 1 } }).blur(0.8).toColourspace("b-w").raw().toBuffer();

  const out = await sharp(data, { raw: { width: W, height: H, channels: 3 } })
    .joinChannel(soft, { raw: { width: W, height: H, channels: 1 } })
    .webp({ quality: 88, alphaQuality: 90 })
    .toFile("public/images/album_cover.webp");
  console.log("ok", out.width, out.height, Math.round(out.size / 1024) + "KB");
})();
