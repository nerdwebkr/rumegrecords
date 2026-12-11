// 루멕 원두 화면(components/Beans.tsx)에 쓸 원두 사진 오리기 (2026-11-19)
// 원본 = Wikimedia Commons "Dark roasted coffee on white background.jpg" (Jon Sullivan, 퍼블릭 도메인 — 출처 표시 없이 상업용 OK)
//   https://commons.wikimedia.org/wiki/File:Dark_roasted_coffee_on_white_background.jpg
// 한 사진에서 원두 두 알을 골라 흰 바탕을 지움 → public/images/beans/*.webp (투명 배경)
//   지금(2026-11-19 둘째 판): 둘 다 왼쪽 아래 원두(홈이 정면으로 보임)를 홈이 세로로 서게 돌려서 씀
//   espresso = 좌우 뒤집고 조금 진하게 (강배전) / drip = 밝게 (덜 볶은 느낌)
//   (첫 판은 에스프레소 = 오른쪽 위 누운 원두였는데 "누워 있어서 시선이 끌려"로 바꿈)
// 실행: node art/beans/extract.js   (프로젝트 폴더에서)
const sharp = require("sharp");
const fs = require("fs");

const SRC = "art/beans/dark_roasted_src.jpg"; // 1280×960
const OUT = "public/images/beans";

// box = 원본에서 자를 칸 [left, top, width, height]
// poly = 원두 둘레를 대충 따라 그린 다각형 (자른 칸 기준 좌표). 옆 원두와 붙은 곳은 이 선으로 끊음 (눈으로 재서 넣음)
// erode = 가는 연결 떼기 강도 (px). lim = 이보다 어두우면 원두. lift = 밝기 올리기 (1 = 그대로)
const DRIP_BOX = [130, 495, 350, 345];
const DRIP_POLY = [[75, 58], [130, 38], [170, 30], [225, 22], [262, 26], [300, 45], [318, 70], [327, 100], [330, 205], [310, 272], [262, 320], [150, 342], [58, 322], [15, 228], [10, 175], [30, 105]];
const ROT = -12;
const BEANS = [
  // 2026-11-19 사장님 "누워 있어서 시선이 끌려 → 정면으로, 크기 일정하게" → 둘 다 왼쪽 아래 원두(홈이 정면) 하나로
  //   rotate = 홈이 세로로 서게 돌리기(도), flop = 좌우 뒤집기 (두 장이 똑같아 보이지 않게)
  {
    name: "espresso", box: DRIP_BOX, erode: 2, lim: 125, lift: 0.82, rotate: ROT, flop: true, poly: DRIP_POLY,
  },
  {
    name: "drip", box: DRIP_BOX, erode: 2, lim: 125, lift: 1.4, rotate: ROT, flop: false, poly: DRIP_POLY,
  },
];

// 점 (x, y)가 다각형 안인지 (선 긋기 방식)
function inPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const b of BEANS) {
    const [left, top, width, height] = b.box;
    const { data } = await sharp(SRC).extract({ left, top, width, height }).raw().toBuffer({ resolveWithObject: true });
    const W = width, H = height, N = W * H;

    // 1) 원두인지: 밝기가 어두우면 원두 (바탕 = 크림색 약 235, 그림자 = 약 190, 원두 = 120 아래)
    const lum = new Float32Array(N);
    for (let i = 0; i < N; i++) lum[i] = 0.299 * data[i * 3] + 0.587 * data[i * 3 + 1] + 0.114 * data[i * 3 + 2];
    const solid = new Uint8Array(N);
    // 어둡고 + 다각형 안이면 원두
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      solid[i] = lum[i] < b.lim && inPoly(x, y, b.poly) ? 1 : 0;
    }

    // 2) 옆 원두와 살짝 붙은 곳 떼기: 모양을 R px 깎아서(붙은 가는 부분이 끊어짐) → 가장 큰 덩어리만 → 다시 R px 키움
    const R = b.erode;
    const shrink = (src, keepIf) => { // 사방 R 안에 원두 아닌 곳이 하나라도 있으면 지움 (keepIf=1) / 하나라도 원두면 채움 (keepIf=0)
      const out = new Uint8Array(N);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let v = keepIf;
        for (let dy = -R; dy <= R && v === keepIf; dy++) for (let dx = -R; dx <= R; dx++) {
          const nx = x + dx, ny = y + dy;
          const s = nx < 0 || ny < 0 || nx >= W || ny >= H ? 0 : src[ny * W + nx];
          if (s !== keepIf) { v = 1 - keepIf; break; }
        }
        out[y * W + x] = v;
      }
      return out;
    };
    const core = R > 0 ? shrink(solid, 1) : solid;

    // 가장 큰 덩어리 하나만 남김 (옆 원두 조각·먼지 지우기)
    const label = new Int32Array(N).fill(-1);
    let best = -1, bestSize = 0;
    for (let s = 0; s < N; s++) {
      if (!core[s] || label[s] >= 0) continue;
      const stack = [s]; label[s] = s; let size = 0;
      while (stack.length) {
        const p = stack.pop(); size++;
        const x = p % W, y = (p / W) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const q = ny * W + nx;
          if (core[q] && label[q] < 0) { label[q] = s; stack.push(q); }
        }
      }
      if (size > bestSize) { bestSize = size; best = s; }
    }
    // 깎았던 만큼 다시 키우되 원래 원두였던 곳 안에서만
    let keep = new Uint8Array(N);
    for (let i = 0; i < N; i++) keep[i] = label[i] === best ? 1 : 0;
    if (R > 0) { keep = shrink(keep, 0); for (let i = 0; i < N; i++) keep[i] &= solid[i]; }
    // 안쪽 구멍(반짝이는 하이라이트) 메우기: 바깥 테두리에서 닿는 빈 곳만 바탕
    const outside = new Uint8Array(N);
    const st = [];
    for (let x = 0; x < W; x++) { st.push(x, (H - 1) * W + x); }
    for (let y = 0; y < H; y++) { st.push(y * W, y * W + W - 1); }
    while (st.length) {
      const p = st.pop();
      if (outside[p] || keep[p]) continue;
      outside[p] = 1;
      const x = p % W, y = (p / W) | 0;
      if (x > 0) st.push(p - 1); if (x < W - 1) st.push(p + 1);
      if (y > 0) st.push(p - W); if (y < H - 1) st.push(p + W);
    }

    // 3) 투명도: 원두 = 255, 바깥 = 0. 가장자리 2px 부드럽게 (5×5 흐림)
    const a = new Float32Array(N);
    for (let i = 0; i < N; i++) a[i] = outside[i] ? 0 : 255;
    const soft = new Uint8Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let s = 0, c = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        s += a[ny * W + nx]; c++;
      }
      soft[y * W + x] = Math.round(s / c);
    }

    // 4) RGBA 만들기 (+ 밝게)
    const rgba = Buffer.alloc(N * 4);
    for (let i = 0; i < N; i++) {
      // 완전히 투명한 곳은 색도 0 (안 그러면 가장자리 자르기가 원두마다 다르게 됨)
      for (let k = 0; k < 3; k++) rgba[i * 4 + k] = soft[i] ? Math.min(255, Math.round(data[i * 3 + k] * b.lift)) : 0;
      rgba[i * 4 + 3] = soft[i];
    }
    const out = `${OUT}/${b.name}.webp`;
    // 돌리기 → (뒤집기) → 투명한 가장자리 잘라내기 → 크기 맞추기
    const turned = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
      .rotate(b.rotate || 0, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png().toBuffer();
    // 뒤집기는 돌린 다음 따로 (sharp 는 한 번에 쓰면 뒤집기를 먼저 해서 반대로 기울어짐)
    await sharp(turned)
      .flop(!!b.flop)
      .trim({ threshold: 1 })
      .resize({ width: 300, height: 360, fit: "inside" })
      .webp({ quality: 88, alphaQuality: 100 })
      .toFile(out);
    console.log(out, fs.statSync(out).size, "bytes");
  }
})();
