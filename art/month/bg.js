// ── 이달의 술과 바이츠 기사 종이 바탕 = 가게 창가 사진 (2026-12-05 사장님) ──
// 원본 = art/month/src/bg_shop.png (사장님이 찍은 루멕 창가 사진)
//   bg_mid.webp  = 중간만큼 흐리게 (폭 700px, "선명한 것과 흐린 것의 딱 중간" — 지금 MonthArticle.module.css .spread 가 씀) → public/images/month/
//   bg_shop.webp = 선명한 원본 (폭 1000px) · bg_blur.webp = 아주 흐리게 (폭 480px) → 안 씀, art/unused_public/images/month/ 로
//   (2026-12-06 사장님 "선명한 사진은 빼고" — 사이트 주소로 열리지 않게 public 밖으로)
// 실행: node art/month/bg.js  (다시 만들면 MonthArticle.module.css 의 ?v= 올리기)
const sharp = require("sharp");
const path = require("path");

const SRC = path.join(__dirname, "src/bg_shop.png");
const DIR = path.join(__dirname, "../../public/images/month");
const OFF = path.join(__dirname, "../unused_public/images/month"); // 안 쓰는 것 = 사이트에 안 올라감
const done = (name) => (i) => console.log(name, i.width + "x" + i.height, Math.round(i.size / 1024) + "KB");

// 선명한 원본
sharp(SRC).resize({ width: 1000 }).webp({ quality: 74 }).toFile(path.join(OFF, "bg_shop.webp")).then(done("bg_shop.webp"));

// 중간 = 흐린 것(폭 480px 에서 18)의 절반 세기 → 폭 700px 기준으로 바꾸면 18 ÷ 2 × 700/480 ≈ 13
sharp(SRC).resize({ width: 700 }).blur(13).modulate({ brightness: 1.02, saturation: 0.95 })
  .webp({ quality: 72 }).toFile(path.join(DIR, "bg_mid.webp")).then(done("bg_mid.webp"));

// 아주 흐리게 = 사진 속 얼굴·글자가 안 알아보이게, 색은 살짝만 차분하게
sharp(SRC).resize({ width: 480 }).blur(18).modulate({ brightness: 1.02, saturation: 0.9 })
  .webp({ quality: 70 }).toFile(path.join(OFF, "bg_blur.webp")).then(done("bg_blur.webp"));
