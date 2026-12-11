// 모델 사진(손 뺀 두 번째 사진) 얼굴을 첫 사진(주머니 손) 얼굴로 바꾸기 (2026-12-02 사장님 "주머니 넣은 사진 얼굴이 딱 좋은데")
//   같은 스튜디오 빛이라 잘 붙음. 셀카(src/face_selfie.png)로도 시험해 봤음 → 아래 FACE 를 SELFIE_FACE 로 바꾸면 됨
// 실행: node art/shop/face.js  → art/shop/src/model_src_face.png (얼굴 바꾼 원본) 를 만듦. 그다음 model.js 가 이걸로 3색을 만듦
// 방법: 눈 2개 + 입 가운데 3점을 맞춰 셀카를 옮겨 그리고(기울기·크기), 모델 얼굴 안쪽 타원에만 부드럽게 겹침
//       색은 모델 얼굴의 밝기·색 분포에 맞춤 (셀카 = 집 안 따뜻한 빛, 모델 = 스튜디오 흰 빛). 턱선·머리·귀는 모델 그대로
const sharp = require("sharp"), path = require("path");
const SRC = path.join(__dirname, "src");
// 기준점 (각 원본 사진 좌표): 왼쪽 눈 · 오른쪽 눈 · 입 가운데
const MODEL = [[322, 135], [367, 135], [337.5, 182]];
const POCKETS_FACE = { file: "model_src.v1_pockets.png", pts: [[322, 99.5], [365, 99.5], [344, 144]] }; // 첫 사진 (주머니 손)
const SELFIE_FACE = { file: "face_selfie.png", pts: [[285, 400], [490, 405], [380, 630]] };          // 셀카 (집 안)
const FACE = POCKETS_FACE;
const MATCH_COLOR = FACE === SELFIE_FACE; // 셀카만 색 맞춤 (첫 사진은 같은 스튜디오 빛이라 그대로 — 맞추면 콧구멍이 너무 진해지고 피부가 하얘짐)
// 바꿀 자리 = 모델 얼굴 안쪽 타원 (가운데·가로 반지름·세로 반지름) + 가장자리 흐림 폭
const OVAL = { cx: 342, cy: 160, rx: 46, ry: 47, feather: 9 };

// 3점 → 3점 변환 (모델 좌표 → 셀카 좌표)
function affine(from, to) {
  const [[x1, y1], [x2, y2], [x3, y3]] = from, det = x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2);
  const solve = (v1, v2, v3) => [
    (v1 * (y2 - y3) + v2 * (y3 - y1) + v3 * (y1 - y2)) / det,
    (v1 * (x3 - x2) + v2 * (x1 - x3) + v3 * (x2 - x1)) / det,
    (v1 * (x2 * y3 - x3 * y2) + v2 * (x3 * y1 - x1 * y3) + v3 * (x1 * y2 - x2 * y1)) / det,
  ];
  const a = solve(to[0][0], to[1][0], to[2][0]), b = solve(to[0][1], to[1][1], to[2][1]);
  return (x, y) => [a[0] * x + a[1] * y + a[2], b[0] * x + b[1] * y + b[2]];
}

(async () => {
  const m = await sharp(path.join(SRC, "model_src.png")).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const M = m.data, MW = m.info.width, MH = m.info.height;
  // 셀카는 모델 얼굴 크기에 가깝게 먼저 줄임 (깨끗하게 줄이려고)
  const SP = FACE.pts, full = await sharp(path.join(SRC, FACE.file)).metadata();
  const eyeM = Math.hypot(MODEL[1][0] - MODEL[0][0], MODEL[1][1] - MODEL[0][1]), eyeS = Math.hypot(SP[1][0] - SP[0][0], SP[1][1] - SP[0][1]);
  const k = Math.min(1, (eyeM / eyeS) * 2); // 큰 사진(셀카)은 2배 크기까지만 줄여 두고 아래에서 다시 샘플
  const s = await sharp(path.join(SRC, FACE.file)).removeAlpha().resize({ width: Math.round(full.width * k) }).raw().toBuffer({ resolveWithObject: true });
  const F = s.data, FW = s.info.width, FH = s.info.height;
  const toSelfie = affine(MODEL, SP.map(([x, y]) => [x * (FW / full.width), y * (FW / full.width)]));
  const sample = (x, y) => { // 겹선형 보간
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, out = [0, 0, 0];
    for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
      const X = Math.min(FW - 1, Math.max(0, x0 + dx)), Y = Math.min(FH - 1, Math.max(0, y0 + dy)), i = (Y * FW + X) * 3;
      out[0] += F[i] * w; out[1] += F[i + 1] * w; out[2] += F[i + 2] * w;
    }
    return out;
  };
  // 타원 안 칸들: 셀카 색 · 모델 색 · 섞는 정도
  const x0 = OVAL.cx - OVAL.rx - 2, x1 = OVAL.cx + OVAL.rx + 2, y0 = OVAL.cy - OVAL.ry - 2, y1 = OVAL.cy + OVAL.ry + 2;
  const cells = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    // 타원 경계까지 거리(px 비슷하게): 안쪽 = 양수
    const e = 1 - Math.hypot((x - OVAL.cx) / OVAL.rx, (y - OVAL.cy) / OVAL.ry), dist = e * Math.min(OVAL.rx, OVAL.ry);
    if (dist <= 0) continue;
    const [sx, sy] = toSelfie(x, y), f = sample(sx, sy);
    let w = Math.min(1, dist / OVAL.feather);
    // 눈 아래쪽에서 붙일 얼굴 쪽이 피부가 아니라 뒤 벽·창문이면 모델 그대로 — 셀카 얼굴이 모델 얼굴보다 좁은 자리
    //   벽 = 밝고 색이 없는 칸만 (콧구멍처럼 어두운 칸은 얼굴이니 그대로 씀)
    if (y > MODEL[0][1] + 8 && f[0] + f[1] + f[2] > 480) w *= Math.max(0, Math.min(1, (f[0] - f[2] - 18) / 18));
    const i = (y * MW + x) * 3;
    cells.push({ i, w, f, m: [M[i], M[i + 1], M[i + 2]] });
  }
  // 색 맞추기: 타원 안쪽(섞는 정도 1)끼리 채널마다 평균·퍼짐을 같게
  const inner = cells.filter((c) => c.w >= 1), stat = (key, ch) => { const v = inner.map((c) => c[key][ch]), mu = v.reduce((a, b) => a + b, 0) / v.length; return [mu, Math.sqrt(v.reduce((a, b) => a + (b - mu) ** 2, 0) / v.length)]; };
  const fix = !MATCH_COLOR ? [0, 1, 2].map(() => (v) => v) : [0, 1, 2].map((ch) => { const [fm, fs] = stat("f", ch), [mm, ms] = stat("m", ch); return (v) => mm + ((v - fm) * ms) / fs; });
  const out = Buffer.from(M);
  for (const c of cells) for (let ch = 0; ch < 3; ch++) out[c.i + ch] = Math.max(0, Math.min(255, Math.round(fix[ch](c.f[ch]) * c.w + c.m[ch] * (1 - c.w))));
  await sharp(out, { raw: { width: MW, height: MH, channels: 3 } }).png().toFile(path.join(SRC, "model_src_face.png"));
  console.log("바꾼 칸", cells.length, "→ src/model_src_face.png");
})();
