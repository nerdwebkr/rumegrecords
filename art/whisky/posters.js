// 위스키 포스터 그림 줄이기 (2026-11-20)
// art/whisky/src/술id.png|jpg (사장님이 준 포스터 원본) → public/images/whisky/술id.webp (높이 1000px — 화면엔 높이 400px 로 나옴, 폰 화면 선명하게 2.5배)
// 새 포스터: src 에 술 id 이름으로 넣고 실행 → components/whiskyData.ts 의 poster.img 에 "/images/whisky/술id.webp"
// 실행: node art/whisky/posters.js   (프로젝트 폴더에서)
// 2026-11-27: 메뉴 칸용 작은 사진도 같이 만듦 → public/images/whisky/thumb/술id.webp (폭 440px = 칸 폭 약 215px 의 2배, 폰 선명하게)
//   + 사진 크기 목록 components/posterSizes.ts (자동 생성 — 직접 고치지 말기). 칸이 사진 받기 전에 자리를 미리 잡아서 사진이 들어올 때 안 밀림
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const SRC = "art/whisky/src", OUT = "public/images/whisky", THUMB = OUT + "/thumb";
(async () => {
  fs.mkdirSync(THUMB, { recursive: true });
  const sizes = {};
  for (const f of fs.readdirSync(SRC)) {
    if (!/\.(png|jpe?g|webp)$/i.test(f)) continue;
    const out = path.join(OUT, f.replace(/\.\w+$/, ".webp"));
    await sharp(path.join(SRC, f)).resize({ height: 1000, withoutEnlargement: true }).webp({ quality: 84 }).toFile(out);
    const m = await sharp(out).metadata();
    const small = path.join(THUMB, path.basename(out));
    await sharp(out).resize({ width: 440, withoutEnlargement: true }).webp({ quality: 78 }).toFile(small);
    sizes[path.basename(out, ".webp")] = [m.width, m.height];
    console.log(out, `${m.width}x${m.height}`, Math.round(fs.statSync(out).size / 1024) + "KB", "→ 작은 것", Math.round(fs.statSync(small).size / 1024) + "KB");
  }
  const lines = Object.keys(sizes).sort().map((k) => `  "${k}": [${sizes[k].join(", ")}],`).join("\n");
  fs.writeFileSync("components/posterSizes.ts", `// ⚠ 자동 생성 파일 — 직접 고치지 말고 node art/whisky/posters.js 로 다시 만들기
// 술 사진 크기 [폭, 높이] (public/images/whisky/술id.webp). 메뉴 칸이 사진 받기 전에 비율대로 자리를 잡는 데 씀
export const POSTER_SIZE: Record<string, [number, number]> = {
${lines}
};
`);
})();
