// LP 표지 사진 → 웹용으로 가볍게 (2026-11-10)
// 원본 art/lp/src/*.jpg (사장님이 준 600×600 표지) → public/images/lp/*.webp (같은 크기, 용량만 줄임)
// 그리고 public/data/lps.json 의 cover 주소도 .webp 로 바꿈
// 표지를 새로 넣으면: art/lp/src 에 jpg 넣고 → 프로젝트 폴더에서 node art/lp/covers.js
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const SRC = "art/lp/src";
const OUT = "public/images/lp";
const DATA = "public/data/lps.json";
const QUALITY = 80; // 화질 (높을수록 선명하지만 무거움)
const SMALL = 300;  // 작은 표지 크기(px)

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let before = 0, after = 0, afterSmall = 0;
  for (const f of fs.readdirSync(SRC).filter((f) => /\.(jpe?g|png)$/i.test(f))) {
    const name = f.replace(/\.\w+$/, "");
    const res = await sharp(path.join(SRC, f)).webp({ quality: QUALITY }).toFile(path.join(OUT, name + ".webp"));
    // 작은 칸용 작은 표지 (2026-11-14, LP장 빨리 뜨게): 300px → public/images/lp/s/이름.webp
    // 작은 칸 표지는 화면에서 가로 150px 정도라 300px(선명한 폰 화면 2배)면 충분. 큰 칸·창은 원래 600px 그대로
    fs.mkdirSync(path.join(OUT, "s"), { recursive: true });
    const small = await sharp(path.join(SRC, f)).resize(SMALL, SMALL, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: QUALITY }).toFile(path.join(OUT, "s", name + ".webp"));
    before += fs.statSync(path.join(SRC, f)).size;
    after += res.size;
    afterSmall += small.size;
  }
  // LP 목록의 표지 주소: /images/lp/이름.jpg → /images/lp/이름.webp (나머지 내용은 그대로)
  const lps = JSON.parse(fs.readFileSync(DATA, "utf8"));
  for (const lp of lps) lp.cover = lp.cover.replace(/\.(jpe?g|png)$/i, ".webp");
  fs.writeFileSync(DATA, JSON.stringify(lps, null, 2));
  console.log(`표지 ${Math.round(before / 1024)}KB → ${Math.round(after / 1024)}KB (작은 표지 합 ${Math.round(afterSmall / 1024)}KB)`);
})();
