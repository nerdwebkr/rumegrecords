// 루멕 사진첩(바탕화면 폴더) 사진 정리 (2026-11-10)
// public/images/album/01~10.webp 를 폴더별로 나눠 public/images/photos/폴더번호/1.webp, 2.webp … 로 복사 + 크기 출력
// 폴더 나누기는 Claude가 임의로 (사장님 "우선 임의대로 나눠줘"). 바꾸려면 아래 FOLDERS 고치고 다시 실행 → 출력된 크기를 components/PhotoFolders.tsx 에 붙여 넣기
// 실행: 프로젝트 폴더에서 node art/photos/make.js
const sharp = require("sharp");
const fs = require("fs");
const FOLDERS = [
  ["#필름(1)_루멕 [98.6.4]", ["02", "03"]],   // 날짜 찍힌 필름 사진
  ["손님들", ["01", "04", "08"]],
  ["루멕 식구들", ["05", "07"]],              // 강아지·거북이
  ["이상한 사진", ["06", "09", "10"]],
];
(async () => {
  const out = [];
  for (const [k, [name, list]] of FOLDERS.entries()) {
    const dir = `public/images/photos/${k + 1}`;
    fs.mkdirSync(dir, { recursive: true });
    const sizes = [];
    for (const [i, src] of list.entries()) {
      fs.copyFileSync(`public/images/album/${src}.webp`, `${dir}/${i + 1}.webp`);
      const m = await sharp(`${dir}/${i + 1}.webp`).metadata();
      sizes.push([m.width, m.height]);
    }
    out.push(`  { name: ${JSON.stringify(name)}, dir: "${k + 1}", photos: ${JSON.stringify(sizes)} },`);
  }
  console.log(out.join("\n"));
})();
