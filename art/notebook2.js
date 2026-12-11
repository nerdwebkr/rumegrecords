// 도감 표지 = 사장님이 준 낡은 가죽 수첩 사진 → public/images/album_cover2.webp (2026-11-02)
// 원본 art/notebook2_src.png (1080×1439, 바깥 배경이 완전 검정)
// ⚠ 인터넷에서 받은 사진이면 남의 저작물 — 임시. 공개 전에 루멕 수첩 직접 찍은 사진으로 교체
// 하는 일: 가장자리에서 이어진 '거의 순수 검정'(가장 밝은 색 채널 < 14)만 투명하게 → 가죽 안 어두운 부분은 안 지워짐
//          → 경계 살짝 부드럽게 → 빈 여백 잘라내고 → 너비 760으로 줄여 webp
// 실행: 프로젝트 폴더에서 node art/notebook2.js
const sharp = require("sharp");

const SRC = "art/notebook2_src.png";
const BLACK = 14;

(async () => {
  const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const dark = (i) => Math.max(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]) < BLACK;
  const bg = new Uint8Array(W * H), st = [];
  for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
  while (st.length) {
    const i = st.pop();
    if (bg[i] || !dark(i)) continue;
    bg[i] = 1;
    const x = i % W;
    if (x > 0) st.push(i - 1); if (x < W - 1) st.push(i + 1);
    if (i >= W) st.push(i - W); if (i < W * (H - 1)) st.push(i + W);
  }
  const alpha = await sharp(Buffer.from(bg.map((v) => (v ? 0 : 255))), { raw: { width: W, height: H, channels: 1 } })
    .blur(0.8).toColourspace("b-w").raw().toBuffer();
  const cut = await sharp(data, { raw: { width: W, height: H, channels: 3 } })
    .joinChannel(alpha, { raw: { width: W, height: H, channels: 1 } }).png().toBuffer();
  const out = await sharp(cut).trim({ threshold: 1 }).resize(760).webp({ quality: 86, alphaQuality: 90 })
    .toFile("public/images/album_cover2.webp");
  console.log("ok", out.width, out.height, Math.round(out.size / 1024) + "KB");
})();
