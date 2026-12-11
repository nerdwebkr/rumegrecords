// 루멕 공식 로고 (2026-11-25 사장님이 준 그림) → public/images/logo.webp (술 메뉴 첫 화면·결과 화면)
// 원본 art/logo/rumeg_logo_src.png (440×412, 회색 동그라미 안에 천사 + Rumeg records)
// 하는 일: 동그라미 안쪽만 자르기 → 크게 키우기 → 흐려진 가장자리를 다시 또렷하게 → 흰 바탕 투명 → 여백 자르기
// 더 큰 원본을 받으면 rumeg_logo_src.png 를 바꾸고 CROP 만 다시 맞추면 됨
// 실행: 프로젝트 폴더에서 node art/logo/logo.js
const sharp = require("sharp");

const SRC = "art/logo/rumeg_logo_src.png";
const CROP = { left: 115, top: 135, width: 268, height: 170 }; // 동그라미 선이 안 들어오는 안쪽
const SCALE = 6;              // 몇 배로 키울지
const SOFT = 1.3;             // 키운 뒤 계단을 문지르는 정도
const DARK = 80, LIGHT = 130;  // 밝기 DARK 이하 = 완전 검정, LIGHT 이상 = 투명, 사이 = 반투명 (가장자리 부드럽게)
const OUT_W = 1000;           // 저장 가로 크기

(async () => {
  // 1) 흰 바탕 위에 올려 흑백으로 → 동그라미 안쪽 자르기 → 크게 → 살짝 문지르기
  const crop = await sharp(SRC).flatten({ background: "#ffffff" }).greyscale().extract(CROP).png().toBuffer();
  const { data, info } = await sharp(crop)
    .resize(CROP.width * SCALE, CROP.height * SCALE, { kernel: "cubic" })
    .blur(SOFT)
    .raw().toBuffer({ resolveWithObject: true });

  // 2) 어두운 곳 = 검정, 밝은 곳 = 투명
  const n = info.width * info.height;
  const out = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, Math.min(1, (LIGHT - data[i * info.channels]) / (LIGHT - DARK)));
    out[i * 4 + 3] = Math.round(a * 255); // 색은 0,0,0 (검정)
  }

  // 3) 투명 여백 자르고 줄여서 저장
  const trimmed = await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
    .trim({ threshold: 1 }).png().toBuffer();
  const small = await sharp(trimmed).resize(OUT_W).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < small.data.length; i += 4) { // 검정 하나 + 투명도 16단계로 (용량 줄이기, art/to_webp.js 와 같은 방식)
    small.data[i] = small.data[i + 1] = small.data[i + 2] = 0;
    small.data[i + 3] = Math.round(small.data[i + 3] / 17) * 17;
  }
  const res = await sharp(small.data, { raw: { width: small.info.width, height: small.info.height, channels: 4 } })
    .webp({ lossless: true, effort: 6 }).toFile("public/images/logo.webp");
  console.log("ok", res.width, res.height, (res.width / res.height).toFixed(3), Math.round(res.size / 1024) + "KB");
})();
