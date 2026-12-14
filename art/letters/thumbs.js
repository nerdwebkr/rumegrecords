// 편지 벽에 붙는 작은 그림 만들기 (2026-11-29 최적화): public/images/letters/*.webp(6px/mm) · envelopes/*.webp(900px) 를 반의반(1/4)으로 → 각 폴더의 s/
//   2026-12-14 최적화: 절반 → 반의반. 편지 벽이 2026-12-02 창 안으로 들어가며 폭 900 → 430px(폰 314px)로 작아져서 벽에서 1mm ≈ 0.55px (레티나 1.1px, 폰 3배 화면 1.2px)
//   → 1.5px/mm 면 충분 (그 전 3px/mm = 2~3배 큼)
//   (봉투가 가운데로 커지며 열릴 때는 원래 크기 envelopes/*.webp)
// 왜: 벽에선 편지 한 장이 화면에 작게(컴퓨터 레티나에서도 1mm ≈ 3px) 보여서 원래 크기는 2배 큼 → 벽 열 때 받는 양 절반 아래로. 크게 보기는 그대로 letters/big/
// 실행: node art/letters/thumbs.js (편지 그림을 새로 만들거나 바꾸면 extract.js 다음에 이것도)
const sharp = require("sharp"), fs = require("fs"), path = require("path");
(async () => {
  let a = 0, b = 0;
  for (const dir of ["letters", "envelopes"]) { const DIR = path.join(__dirname, "../../public/images", dir), OUT = path.join(DIR, "s"); fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(DIR).filter((f) => f.endsWith(".webp"))) {
    const src = path.join(DIR, f), m = await sharp(src).metadata();
    const r = await sharp(src).resize(Math.round(m.width / 4)).webp({ quality: 82, alphaQuality: 90 }).toFile(path.join(OUT, f));
    a += fs.statSync(src).size; b += r.size;
  } }
  console.log("편지 벽 그림", Math.round(a / 1024) + "KB →", Math.round(b / 1024) + "KB");
})();
