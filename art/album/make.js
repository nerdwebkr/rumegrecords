// 루멕 사진첩(라운지 큰 액자) 그림 만들기 → public/images/album/
// 원본: art/album/sun_bg_src.png (배경, 736×552), art/album/src/01~10.jpg (사진)
// ⚠ 배경은 인터넷 밈 그림(윈도우 XP 배경 + 텔레토비 해님) = 남의 저작물. 임시, 공개 전 교체 권장
// 하는 일
//   1) 배경 그대로 webp → bg.webp (지금 안 씀) + 큰 해님 지운 배경 → bg_nosun.webp (화면·새로고침 가림막에서 씀)
//   2) 해님만 잘라 → sun.webp (하늘·구름은 투명. 화면에선 원래 자리에 0.6배로 올림, 누르면 움찔)
//      해님 자리(원본 좌표): 가운데 (553,130), 잘라낸 네모 x 413~693, y -10~270 (위 10px은 그림 밖이라 투명)
//   3) 사진 10장: 긴 쪽 1000px webp → 01~10.webp + 크기 목록 sizes.json (화면에서 비율 맞출 때 씀)
// 실행: 프로젝트 폴더에서 node art/album/make.js
const sharp = require("sharp");
const fs = require("fs");

const OUT = "public/images/album";
const SUN = { cx: 553, cy: 130, size: 280 }; // 해님 가운데·잘라낼 네모 한 변

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const SRC = "art/album/sun_bg_src.png";
  const bg = await sharp(SRC).webp({ quality: 90 }).toFile(`${OUT}/bg.webp`);
  console.log("bg", Math.round(bg.size / 1024) + "KB");

  // 해님 지운 배경 → bg_nosun.webp (해님을 작게 보여 주려고 큰 해님 자리를 하늘로 덮음)
  //   왼쪽 위 하늘 조각(x 20~368, y 0~290)을 좌우로 뒤집어 해님 자리 ~ 그림 오른쪽 끝(x 388~736)에 붙임
  //   해님 빛살(x 413~693, y 0~265)은 완전히 덮고, 왼쪽·아래 바깥 25px만 흐리게 섞음 (오른쪽은 그림 끝까지 덮어서 세로 이음선 안 생김)
  const PW = 348, PH = 290, PL = 388;
  const patch = await sharp(SRC).extract({ left: 20, top: 0, width: PW, height: PH }).flop().ensureAlpha().png().toBuffer();
  const rect = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}">
    <rect x="25" y="-40" width="${PW - 25 + 40}" height="${PH - 25 + 40}" rx="40" fill="#fff"/></svg>`);
  const pmask = await sharp(rect).blur(10).png().toBuffer();
  const soft = await sharp(patch).composite([{ input: pmask, blend: "dest-in" }]).png().toBuffer();
  const ns = await sharp(SRC).composite([{ input: soft, left: PL, top: 0 }]).webp({ quality: 90 }).toFile(`${OUT}/bg_nosun.webp`);
  console.log("bg_nosun", Math.round(ns.size / 1024) + "KB");

  // 해님: 그림 밖으로 나가는 위쪽은 투명하게 늘린 뒤 잘라내고, 동그란 마스크(가장자리 흐림) 씌움
  const L = SUN.cx - SUN.size / 2, T = SUN.cy - SUN.size / 2; // 413, -10
  const padTop = Math.max(0, -T);
  const ext = await sharp(SRC).ensureAlpha().extend({ top: padTop, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const sq = await sharp(ext).extract({ left: L, top: T + padTop, width: SUN.size, height: SUN.size }).png().toBuffer();
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SUN.size}" height="${SUN.size}">
    <defs><radialGradient id="m"><stop offset=".78" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <circle cx="${SUN.size / 2}" cy="${SUN.size / 2}" r="${SUN.size / 2}" fill="url(#m)"/></svg>`);
  // 동그라미 안에서도 파란 하늘·흰 구름은 투명하게: 해님은 노랑·주황(빨강이 파랑보다 훨씬 큼), 하늘·구름은 아님
  //   → 해님만 깔끔히 남아서, 하늘을 덮은 배경(bg_nosun) 위에 작게 올려도 둘레에 옛 하늘 동그라미가 안 보임
  const circ = await sharp(sq).composite([{ input: mask, blend: "dest-in" }]).raw().toBuffer();
  for (let i = 0; i < circ.length; i += 4) {
    const warm = Math.min(1, Math.max(0, (circ[i] - circ[i + 2] - 15) / 45)); // 빨강-파랑 15 이하 0, 60 이상 1
    circ[i + 3] = Math.round(circ[i + 3] * warm);
  }
  const sun = await sharp(circ, { raw: { width: SUN.size, height: SUN.size, channels: 4 } })
    .webp({ quality: 90, alphaQuality: 90 }).toFile(`${OUT}/sun.webp`);
  console.log("sun", Math.round(sun.size / 1024) + "KB");

  // 사진들
  const sizes = {};
  for (const f of fs.readdirSync("art/album/src").sort()) {
    const n = f.replace(/\.\w+$/, "");
    const r = await sharp(`art/album/src/${f}`).rotate().resize(1000, 1000, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toFile(`${OUT}/${n}.webp`);
    sizes[n] = [r.width, r.height];
    console.log(n, r.width, r.height, Math.round(r.size / 1024) + "KB");
  }
  fs.writeFileSync("art/album/sizes.json", JSON.stringify(sizes));
})();
