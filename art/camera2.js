// 도감 화면 카메라 버튼 그림 = 사장님이 준 빈티지 카메라 사진 → public/images/camera.webp (2026-11-02 교체)
// 원본 art/camera2_src.png (흰 배경). 그 전 즉석카메라 = art/camera.js (camera_src.png)
// ⚠ 인터넷 제품 사진이면 남의 저작물 — 임시. 공개 전 직접 찍은 사진으로 교체 권장
// 하는 일: 가장자리에서 이어진 흰 배경(밝고 색 없는 곳)만 투명하게 → 경계 살짝 부드럽게
//          → 빈 여백 잘라내기 → 너비 360 webp. 마지막에 화면 비율·렌즈 자리(% 좌표)를 출력
// 실행: 프로젝트 폴더에서 node art/camera2.js
const sharp = require("sharp");

const SRC = "art/camera2_src.png";

(async () => {
  const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const isBg = (i) => {
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
    return Math.min(r, g, b) > 228 && Math.max(r, g, b) - Math.min(r, g, b) < 18;
  };
  const bg = new Uint8Array(W * H), st = [];
  for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
  while (st.length) {
    const i = st.pop();
    if (bg[i] || !isBg(i)) continue;
    bg[i] = 1;
    const x = i % W;
    if (x > 0) st.push(i - 1); if (x < W - 1) st.push(i + 1);
    if (i >= W) st.push(i - W); if (i < W * (H - 1)) st.push(i + W);
  }
  const alpha = await sharp(Buffer.from(bg.map((v) => (v ? 0 : 255))), { raw: { width: W, height: H, channels: 1 } })
    .blur(0.8).toColourspace("b-w").raw().toBuffer();
  const cut = await sharp(data, { raw: { width: W, height: H, channels: 3 } })
    .joinChannel(alpha, { raw: { width: W, height: H, channels: 1 } }).png().toBuffer();
  const trimmed = await sharp(cut).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  const out = await sharp(trimmed.data).resize(360).webp({ quality: 88, alphaQuality: 90 }).toFile("public/images/camera.webp");
  const offX = -trimmed.info.trimOffsetLeft, offY = -trimmed.info.trimOffsetTop;
  console.log("ok", out.width, out.height, "ratio", (out.height / out.width).toFixed(3), Math.round(out.size / 1024) + "KB",
    "trim", offX, offY, trimmed.info.width, trimmed.info.height);
})();
