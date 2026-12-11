// 첫 화면(가게 외관) = 사장님이 준 밤 사진 → public/images/exterior_night.webp + 미닫이 문짝 door_slide.webp
// 원본 art/exterior_night_src.png (773×515). 가운데 창의 왼쪽 칸(문)만 따로 잘라 위에 얹고, 그걸 오른쪽으로 밀어서 열기
// 문 자리 (원본 좌표): x 290~390, y 221~427 → 화면 % 는 app/landing.module.css 의 .door·.glow 와 맞출 것
//   left 37.52%  top 42.91%  width 12.94%  height 40.00%
// 실행: 프로젝트 폴더에서 node art/exterior_night.js
const sharp = require("sharp");

const SRC = "art/exterior_night_src.png";
const DOOR = { left: 290, top: 221, width: 100, height: 206 };

(async () => {
  const bg = await sharp(SRC).webp({ quality: 90 }).toFile("public/images/exterior_night.webp");
  const door = await sharp(SRC).extract(DOOR).webp({ quality: 92 }).toFile("public/images/door_slide.webp");
  console.log("ok", Math.round(bg.size / 1024) + "KB", Math.round(door.size / 1024) + "KB");
})();
