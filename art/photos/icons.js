// 사진첩 바탕화면 아이콘 오리기 (2026-12-04 사장님 "윈도우 아이콘 그림으로 그리지 말고 여기 있는 거 그대로 써줘")
// 원본 = art/photos/src/xp_icons.png (사장님이 준 XP 모양 휴대폰 화면 캡처) → 아이콘 칸만 잘라 파란 하늘 배경을 투명하게
//   + 그림판 = art/photos/src/paint_palette.png · 카메라 = art/photos/src/camera_pixel.png (사장님이 따로 준 옛 윈도우 픽셀 아이콘, 연회색 배경 → 투명, 2026-12-04)
//     (그 전 같은 날: 그림판 = paint_icon.png 붓 꽂힌 노란 통, 카메라 = xp_icons.png 캠코더 → 파일은 남김)
//   → public/images/photos/icons/폴더 이름.webp
// 배경 지우기: 가장자리부터 "파란 기가 도는" 칸을 이어서 지움(가운데 파란 렌즈처럼 안쪽은 안 지워짐) + 경계 1칸은 반투명으로 부드럽게
// 실행: 프로젝트 폴더에서 node art/photos/icons.js (다시 만들면 PhotoFolders.tsx FOLDER_ICON · CameraWin.tsx CAMERA_ICON 의 ?v= 올리기)
const sharp = require("sharp");
const fs = require("fs");
const SRC = "art/photos/src/xp_icons.png";
// 배경 고르는 법: 파란 하늘 = 파란 기(b - max(r,g))가 기준보다 큼 / 청록 = 청록(0,128,128)과 색 차이가 작음
const sky = (k) => (r, g, b) => b - Math.max(r, g) > k;
const teal = (r, g, b) => r + Math.abs(g - 128) + Math.abs(b - 128) < 110;
const grey = (c, tol) => (r, g, b) => Math.abs(r - c) + Math.abs(g - c) + Math.abs(b - c) < tol; // 연회색 c 와 비슷한 색
const ICONS = [
  // 이름, 자를 칸(원본 기준), 배경 판단, (줄일 너비)
  { name: "folder", src: SRC, box: { left: 288, top: 246, width: 104, height: 92 }, isBg: sky(40) },  // Drive
  { name: "camera", src: "art/photos/src/camera_pixel.png", box: { left: 3, top: 0, width: 83, height: 64 }, isBg: grey(229, 24) }, // 왼쪽 3px = 옆 그림 조각이라 자름
  { name: "paint", src: "art/photos/src/paint_palette.png", box: { left: 0, top: 0, width: 280, height: 226 }, isBg: grey(240, 24), width: 128 },
  // 예전 그림판 아이콘(붓 꽂힌 노란 통): { name: "paint", src: "art/photos/src/paint_icon.png", box: { left: 120, top: 160, width: 760, height: 760 }, isBg: teal, width: 128, all: true }
];
(async () => {
  fs.mkdirSync("public/images/photos/icons", { recursive: true });
  for (const ic of ICONS) {
    const { data, info } = await sharp(ic.src).extract(ic.box).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const W = info.width, H = info.height;
    const bg = new Uint8Array(W * H);
    const isBlue = (i) => ic.isBg(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
    const stack = [];
    for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
    for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
    while (stack.length) {
      const i = stack.pop();
      if (bg[i] || !isBlue(i)) continue;
      bg[i] = 1;
      const x = i % W, y = (i / W) | 0;
      if (x > 0) stack.push(i - 1); if (x < W - 1) stack.push(i + 1);
      if (y > 0) stack.push(i - W); if (y < H - 1) stack.push(i + W);
    }
    if (ic.all) for (let i = 0; i < W * H; i++) if (isBlue(i)) bg[i] = 1;
    for (let i = 0; i < W * H; i++) {
      if (bg[i]) { data[i * 4 + 3] = 0; continue; }
      // 배경 옆 경계 칸 = 반투명 (계단 줄이기)
      const x = i % W, y = (i / W) | 0;
      const near = (x > 0 && bg[i - 1]) || (x < W - 1 && bg[i + 1]) || (y > 0 && bg[i - W]) || (y < H - 1 && bg[i + W]);
      if (near) data[i * 4 + 3] = 150;
    }
    const out = `public/images/photos/icons/${ic.name}.webp`;
    const trimmed = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).trim().png().toBuffer();
    await sharp(trimmed).resize(ic.width ? { width: ic.width } : undefined).webp({ quality: 92, alphaQuality: 100 }).toFile(out);
    const m = await sharp(out).metadata();
    console.log(out, m.width + "×" + m.height);
  }
})();
