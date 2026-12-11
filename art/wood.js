// 편지 화면 원목 바탕 만들기 → public/images/letters_wood.webp
// 원본: Poly Haven "Oak Veneer 03" (CC0 = 상업용 포함 자유 사용, 출처 표기 의무 없음)
//   https://polyhaven.com/a/oak_veneer_03  → art/oak_veneer_03_4k.jpg (4096×4096)
// 처음엔 코드로 나뭇결을 만들었는데 무늬가 너무 일정해서(AI 티) 진짜 나무 사진으로 바꿈
// 진짜 사진도 결(아치 모양)이 같은 간격으로 줄지어 있어서 일정해 보임 → 결을 부드럽게 비틀어 불규칙하게 (2026-10-31)
// 하는 일: 1) 살짝 분홍빛인 원본 색을 밝은 베이지(평균 234,217,189)로
//          2) 큰 물결 + 작은 물결을 섞은 '비틀기 지도'로 결을 위아래로 휘게, 가로 간격은 들쭉날쭉하게 (원본을 조금 확대해서 가져옴)
//          3) 2560×2560으로 저장
// 실행: 프로젝트 폴더에서 node art/wood.js   (SEED 바꾸면 다른 무늬)
const sharp = require("sharp");

const SRC = "art/oak_veneer_03_4k.jpg";
const TARGET = [216, 192, 156]; // 원하는 평균 색 (조금 어두운 베이지. 처음 234,217,189 → 사장님 "조금 더 어둡게" 2026-10-31)
const OUT = 2560;               // 결과 크기
const ZOOM = 0.78;              // 원본의 78% 영역만 씀 (결이 조금 커지고, 비틀 여유가 생김)
const SEED = 7;

// ── 부드러운 무작위 물결 (값 노이즈): 격자점마다 무작위 값 → 사이를 매끄럽게 이음 ──
let seed = SEED;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function makeNoise(cells) {
  const g = Array.from({ length: (cells + 2) ** 2 }, () => rand() * 2 - 1);
  const smooth = (t) => t * t * (3 - 2 * t);
  return (u, v) => { // u, v: 0~1
    const x = u * cells, y = v * cells, xi = Math.floor(x), yi = Math.floor(y);
    const fx = smooth(x - xi), fy = smooth(y - yi), at = (i, j) => g[(j * (cells + 2)) + i];
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * fx;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * fx;
    return a + (b - a) * fy;
  };
}
const bigY = makeNoise(3), smallY = makeNoise(9), bigX = makeNoise(4);

(async () => {
  // 1) 색 맞추기
  const { channels } = await sharp(SRC).stats();
  const mul = TARGET.map((t, i) => t / channels[i].mean);
  const { data: src, info } = await sharp(SRC).linear(mul, [0, 0, 0]).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const SW = info.width, SH = info.height;

  // 2) 비틀기: 결과 픽셀 (x, y) 가 원본 어디서 색을 가져올지 계산
  const span = SW * ZOOM;              // 원본에서 쓰는 영역 크기
  const margin = (SW - span) / 2;      // 비틀어도 원본 밖으로 안 나가는 여유
  const out = Buffer.alloc(OUT * OUT * 3);
  for (let y = 0; y < OUT; y++) {
    for (let x = 0; x < OUT; x++) {
      const u = x / OUT, v = y / OUT;
      // 세로로 휨: 큰 물결(최대 ±55px) + 작은 물결(±12px) → 결이 곳곳에서 살짝 다르게 휘어짐 (130·35는 너무 휘어서 줄임)
      const dy = bigY(u, v) * 55 + smallY(u, v) * 12;
      // 가로로 늘었다 줄었다: 줄마다 아치 간격이 달라짐 (최대 ±200px)
      const dx = bigX(u * 0.6, v) * 200;
      let sx = margin + u * span + dx, sy = margin + v * span + dy;
      sx = Math.min(SW - 2, Math.max(0, sx)); sy = Math.min(SH - 2, Math.max(0, sy));
      // 주변 4픽셀을 섞어서 가져옴 (계단 없이 부드럽게)
      const x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0;
      for (let c = 0; c < 3; c++) {
        const p = (yy, xx) => src[(yy * SW + xx) * 3 + c];
        const top = p(y0, x0) + (p(y0, x0 + 1) - p(y0, x0)) * fx;
        const bot = p(y0 + 1, x0) + (p(y0 + 1, x0 + 1) - p(y0 + 1, x0)) * fx;
        out[(y * OUT + x) * 3 + c] = top + (bot - top) * fy;
      }
    }
  }

  // 3) 저장
  const res = await sharp(out, { raw: { width: OUT, height: OUT, channels: 3 } })
    .webp({ quality: 74 })
    .toFile("public/images/letters_wood.webp");
  console.log("ok", res.width, res.height, Math.round(res.size / 1024) + "KB");
})();
