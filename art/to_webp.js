// 라운지·바 그림(public/images/page1, page2 의 .png)을 같은 이름 .webp 로 바꿔 저장 (2026-11-14, 2026-11-25 더 가볍게)
// 전부 먹색(#1f1b18) 한 가지 선 그림이라: 색을 하나로 통일 + 투명도를 16단계로 정리 → 무손실 저장. 눈으로는 똑같고 용량은 예전 무손실의 절반 이하
// 언제 다시 돌리나: art/compose.py · compose3.py · frame_fix.js 로 그림을 새로 뽑으면(.png 가 바뀌면) 그 다음에 한 번 실행
// 실행: node art/to_webp.js   (프로젝트 폴더에서)
const sharp = require("sharp"), fs = require("fs"), path = require("path");
const DIRS = ["public/images/page1", "public/images/page2"], INK = [31, 27, 24];

// png 한 장 → 가벼운 webp (frame_fix.js 도 씀)
async function inkWebp(src, out) {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    data[i] = INK[0]; data[i + 1] = INK[1]; data[i + 2] = INK[2];
    data[i + 3] = a < 24 ? 0 : a > 232 ? 255 : Math.round(a / 17) * 17;
  }
  return sharp(data, { raw: info }).webp({ lossless: true, effort: 6 }).toFile(out);
}
module.exports = inkWebp;

if (require.main === module) (async () => {
  let before = 0, after = 0;
  for (const dir of DIRS) for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".png"))) {
    const src = path.join(dir, f), r = await inkWebp(src, src.replace(/\.png$/, ".webp")), a = fs.statSync(src).size;
    before += a; after += r.size;
    console.log(`${src} ${Math.round(a / 1024)}KB → ${(r.size / 1024).toFixed(1)}KB`);
  }
  console.log(`합계 ${Math.round(before / 1024)}KB → ${Math.round(after / 1024)}KB`);
})();
