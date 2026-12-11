// 도감 화면 오른쪽 아래 카메라 버튼 그림 → public/images/camera.webp (2026-11-10)
// 원본 art/camera3_src.png = 사장님이 준 옛날 카메라 광고 그림 (여자가 카메라를 들고 찍는 모습, 714×940, 화면 캡처라 아래에 "사이트 방문" 버튼이 겹쳐 있음)
// 사장님 요청: 광고 회사 이름(아래 큰 상표 글씨) 빼고 불필요한 것 빼서 카메라 버튼으로
// 하는 일:
//   1) 아래쪽 큰 상표 글씨·"사이트 방문" 버튼 줄은 통째로 잘라냄 (CUT_Y 아래)
//   2) 노란 광고 바탕 = 투명 (사람·카메라는 흑백이라 노란색만 골라 지움). 바탕 얼룩도 같이 사라짐
//   3) 사람과 안 붙어 있는 조각(왼쪽 위 검은 곡선·흰 곡선 등)은 지움 = 가장 큰 덩어리(사람)만 남김
//   4) 잘린 아래쪽은 부드럽게 흐려지게 (딱 잘린 선이 안 보이게)
//   0) 먼저 정리: 이마의 세로 얼룩(인쇄물 자국) 지우기 + 렌즈 둘레의 작은 상표 글씨 2곳을 둘레 검은 띠 색으로 덮기
// 실행: 프로젝트 폴더에서 node art/camera3.js
const sharp = require("sharp");

const SRC = "art/camera3_src.png";
const OUT = "public/images/camera.webp";
const CUT_Y = 730;     // 이 줄부터 아래(상표 글씨·버튼) 버림
const FADE = 90;       // 아래쪽 흐려지는 높이(px)
const OUT_W = 360;     // 저장 너비 (버튼은 최대 약 130px, 선명하게 2~3배)
// 이마 세로 얼룩: 위(y 40, x 300) → 아래(y 325, x 285)로 살짝 기운 점선. 줄마다 얼룩 폭(±STAIN_W)을 양옆 색으로 메움
const STAIN = { y0: 40, y1: 325, x0: 301, x1: 285, w: 7 };
// 렌즈 가운데(원본 좌표)와 상표 글씨가 있는 둘레 띠 [안쪽 반지름, 바깥 반지름, 시작 각도, 끝 각도] (각도: 오른쪽 0도, 아래 +)
const LENS = { cx: 295, cy: 495 };
const LOGO_RINGS = [[32, 45, -42, 44], [20, 30, -132, -28]];

(async () => {
  const { data, info } = await sharp(SRC).extract({ left: 0, top: 0, width: 714, height: CUT_Y })
    .removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const out = Buffer.alloc(W * H * 4);
  const px = (x, y) => (y * W + x) * 3;

  // 0-1) 이마 얼룩: 줄마다 얼룩 칸들을 왼쪽 끝·오른쪽 끝 색 사이로 자연스럽게 이어 칠함
  for (let y = STAIN.y0; y <= STAIN.y1; y++) {
    const cx = Math.round(STAIN.x0 + (STAIN.x1 - STAIN.x0) * (y - STAIN.y0) / (STAIN.y1 - STAIN.y0));
    const L = cx - STAIN.w - 2, R = cx + STAIN.w + 2;
    for (let x = L + 1; x < R; x++) {
      const t = (x - L) / (R - L);
      for (let c = 0; c < 3; c++) data[px(x, y) + c] = Math.round(data[px(L, y) + c] * (1 - t) + data[px(R, y) + c] * t);
    }
  }
  // 0-2) 렌즈 상표 글씨: 둘레 띠 안의 밝은 글자만 띠의 어두운 색으로 (띠 색 = 띠 안 어두운 칸들 평균)
  for (const [r0, r1, a0, a1] of LOGO_RINGS) {
    const inBand = (x, y) => {
      const dx = x - LENS.cx, dy = y - LENS.cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) * 180 / Math.PI;
      return r >= r0 && r <= r1 && a >= a0 && a <= a1;
    };
    let sum = [0, 0, 0], n = 0;
    for (let y = LENS.cy - r1; y <= LENS.cy + r1; y++) for (let x = LENS.cx - r1; x <= LENS.cx + r1; x++) {
      if (!inBand(x, y)) continue;
      const i = px(x, y), lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
      if (lum < 70) { sum[0] += data[i]; sum[1] += data[i + 1]; sum[2] += data[i + 2]; n++; }
    }
    const dark = sum.map((v) => v / Math.max(1, n));
    for (let y = LENS.cy - r1; y <= LENS.cy + r1; y++) for (let x = LENS.cx - r1; x <= LENS.cx + r1; x++) {
      if (!inBand(x, y)) continue;
      const i = px(x, y), lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
      const t = Math.min(1, Math.max(0, (lum - 60) / 40)); // 밝을수록 더 덮음 (글자 가장자리 부드럽게)
      for (let c = 0; c < 3; c++) data[i + c] = Math.round(data[i + c] * (1 - t) + dark[c] * t);
    }
  }
  const keep = new Float32Array(W * H); // 0~1 남길 정도

  // 2) 노란색 정도: 채도(얼마나 색이 진한지) + 노랑 쪽 색인지(빨강 ≥ 초록 > 파랑)
  for (let i = 0; i < W * H; i++) {
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const sat = mx ? (mx - mn) / mx : 0;
    const yellowish = r >= g * 0.92 && g > b; // 노랑·황토·갈색 얼룩
    // 채도 .16 이하 = 흑백(사람) → 남김, .30 이상 노랑 = 지움, 사이는 반투명 (머리카락 가장자리 부드럽게)
    const t = yellowish ? Math.min(1, Math.max(0, (sat - 0.16) / (0.30 - 0.16))) : 0;
    keep[i] = 1 - t;
  }

  // 3) 가장 큰 덩어리만 남기기 (반 이상 남는 칸끼리 이어진 덩어리)
  const label = new Int32Array(W * H).fill(-1);
  const sizes = [];
  const stack = [];
  for (let s = 0; s < W * H; s++) {
    if (label[s] >= 0 || keep[s] < 0.5) continue;
    const id = sizes.length; let n = 0;
    label[s] = id; stack.push(s);
    while (stack.length) {
      const i = stack.pop(); n++;
      const x = i % W, y = (i - x) / W;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const j = yy * W + xx;
        if (label[j] < 0 && keep[j] >= 0.5) { label[j] = id; stack.push(j); }
      }
    }
    sizes.push(n);
  }
  const main = sizes.indexOf(Math.max(...sizes));
  // 큰 덩어리에서 4칸 넘게 떨어진 반투명 조각도 지우려고, 큰 덩어리 둘레 4칸까지만 허용
  const near = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) if (label[i] === main) {
    const x = i % W, y = (i - x) / W;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < W && yy < H) near[yy * W + xx] = 1;
    }
  }

  for (let i = 0; i < W * H; i++) {
    const y = Math.floor(i / W);
    let a = near[i] ? keep[i] : 0;
    if (y > H - FADE) a *= (H - y) / FADE; // 4) 아래쪽 흐려짐
    out[i * 4] = data[i * 3]; out[i * 4 + 1] = data[i * 3 + 1]; out[i * 4 + 2] = data[i * 3 + 2];
    out[i * 4 + 3] = Math.round(a * 255);
  }

  const res = await sharp(out, { raw: { width: W, height: H, channels: 4 } })
    .trim({ threshold: 1 })
    .resize(OUT_W)
    .webp({ quality: 88, alphaQuality: 95 })
    .toFile(OUT);
  console.log("ok", res.width, res.height, (res.width / res.height).toFixed(3), Math.round(res.size / 1024) + "KB");
})();
