// 랜딩 그림의 폰용 작은 그림 (2026-12-11 "휴대폰 랜딩이 느려"): public/images/landing/이름.webp → 이름_s.webp
// 폰 화면(폭 700px 아래)에서 보이는 크기의 3배까지만 (요즘 폰 = 1px 에 점 3개). 큰 그림을 다시 만들면 이것도 다시 + LandingRide.tsx V 올리기
// 실행: node art/landing_small.js
const sharp = require("sharp"), path = require("path"), D = path.join(__dirname, "../public/images/landing");
const WIDTH = { shop_photo: 620, mapo_photo: 270, ginkgo1: 98, ginkgo2: 126, kids: 214 };
(async () => { for (const [n, width] of Object.entries(WIDTH)) { const r = await sharp(path.join(D, n + ".webp")).resize({ width }).webp({ quality: 82, alphaQuality: 90 }).toFile(path.join(D, n + "_s.webp")); console.log(n + "_s.webp", r.width, r.height, (r.size / 1024).toFixed(1) + "KB"); } })();
