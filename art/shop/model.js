// 모델 사진 (2026-12-02 사장님이 뽑은 하늘색 반팔 사진) → 반팔 3색 모델 public/images/shop/teeNN_model.webp
// 실행: node art/shop/model.js   (원본 = art/shop/src/ 의 SOURCE, 왼쪽 앞모습 · 오른쪽 뒷모습 → 앞모습만 씀)
// 1) 앞모습을 머리 ~ 허벅지까지 자름  2) 회색 배경 지움 (가장자리부터 "밝고 색 없는" 칸만 번져 나가며)
// 3) 반팔 색 바꾸기: 하늘색 칸(파란 기운)을 찾아 주름 밝기는 그대로 두고 색만 바꿈
// 4) 가슴 프린트(검은 손 + RUMEG): 모양은 이 사진 그대로, 색만 —
//    tee02 검정 = 흰 프린트 / tee03 회색 = 실제 회색 반팔 사진(art/shop/src/tee03_front.png)에서 같은 자리가 빨강이면 빨간 글씨, 아니면 흰 손
//    ⚠ 색 바꾼 2장은 진짜 사진이 아니라 합성
const sharp = require("sharp"), path = require("path");
const SRC = path.join(__dirname, "src");
const OUT = path.join(__dirname, "..", "..", "public", "images", "shop");
// 쓰는 사진 = 첫 사진(주머니 손) — 2026-12-02 사장님 "손 꽂고 있던 첫 번째로 다시"
//   두 번째(손 뺀 사진 + 첫 사진 얼굴) 로 돌리려면: SOURCE "model_src_face.png"(face.js 먼저), CROP { left: 140, top: 30, width: 410, height: 730 }, PRINT { x0: 252, y0: 292, x1: 448, y1: 375 }, HEM 600
const SOURCE = "model_src.v1_pockets.png";
const CROP = { left: 110, top: 0, width: 460, height: 720 }; // 앞모습: 머리 위 ~ 허벅지 가운데
const PRINT = { x0: 250, y0: 262, x1: 445, y1: 345 };        // 원본 사진 기준 가슴 프린트 상자 (조금 넉넉히)
const HEM = 560;                                              // 원본 사진 기준 반팔 아래 끝보다 조금 아래 (이 아래는 반팔 아님)

const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const clamp = (v, a = 0, b = 255) => Math.max(a, Math.min(b, v));

(async () => {
  const { data, info } = await sharp(path.join(SRC, SOURCE)).extract(CROP).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, N = W * H;
  const R = (p) => data[p * 3], G = (p) => data[p * 3 + 1], B = (p) => data[p * 3 + 2];

  // ── 2) 배경 = 밝고(200↑) 색이 거의 없는(최대-최소 < 13) 칸, 가장자리에서부터 이어진 것만 ──
  const isBg = (p) => { const r = R(p), g = G(p), b = B(p); return Math.min(r, g, b) > 196 && Math.max(r, g, b) - Math.min(r, g, b) < 13; };
  const bg = new Uint8Array(N), st = [];
  const push = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const p = y * W + x; if (bg[p] || !isBg(p)) return; bg[p] = 1; st.push(p); };
  for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); }
  for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
  while (st.length) { const p = st.pop(), x = p % W, y = (p / W) | 0; push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
  const alpha = new Uint8ClampedArray(N);
  for (let p = 0; p < N; p++) {
    if (bg[p]) continue;
    const x = p % W, y = (p / W) | 0;
    const edge = (x > 0 && bg[p - 1]) || (x < W - 1 && bg[p + 1]) || (y > 0 && bg[p - W]) || (y < H - 1 && bg[p + W]);
    if (!edge) { alpha[p] = 255; continue; }
    // 배경과 닿은 테두리: 배경색에 가까울수록 투명 (머리카락 끝 등)
    const d = Math.hypot(R(p) - 229, G(p) - 227, B(p) - 229);
    alpha[p] = clamp(d * 4, 70, 255);
  }

  // ── 3) 반팔 칸 = 파란 기운(파랑 - 빨강 > 4)이 있는 칸 / 4) 프린트 칸 = 프린트 상자 안 어두운 정도 ──
  const px0 = PRINT.x0 - CROP.left, py0 = PRINT.y0 - CROP.top, px1 = PRINT.x1 - CROP.left, py1 = PRINT.y1 - CROP.top;
  const inPrint = (x, y) => x >= px0 && x <= px1 && y >= py0 && y <= py1;
  const shirt = new Uint8Array(N); let sum = 0, cnt = 0;
  for (let p = 0; p < N; p++) {
    if (!alpha[p]) continue;
    const r = R(p), g = G(p), b = B(p), x = p % W, y = (p / W) | 0;
    if (b - r > 4 && b > 100 && y < HEM - CROP.top) { shirt[p] = 1; if (b - r > 14) { sum += lum(r, g, b); cnt++; } } // 4 = 소매 끝처럼 배경과 섞인 칸까지
    else if (inPrint(x, y)) shirt[p] = 2; // 프린트 (어두운 칸)
  }
  for (let pass = 0; pass < 2; pass++) {
    const add = [];
    for (let p = 0; p < N; p++) {
      if (shirt[p] || !alpha[p]) continue;
      const x = p % W, y = (p / W) | 0; if (y >= HEM - CROP.top) continue;
      const near = (x > 0 && shirt[p - 1] === 1) || (x < W - 1 && shirt[p + 1] === 1) || (y > 0 && shirt[p - W] === 1) || (y < H - 1 && shirt[p + W] === 1);
      if (near && R(p) - B(p) < 8 && lum(R(p), G(p), B(p)) > 120) add.push(p); // 피부(빨간 기운)·머리·청바지(어두움)는 빼고
    }
    add.forEach((p) => (shirt[p] = 1));
  }
  const Lref = sum / cnt; // 반팔 평균 밝기 (주름 = 이보다 어둡거나 밝은 만큼)
  // 프린트 진하기 0~1: 상자 안에서 반팔 평균보다 어두운 만큼 (테두리는 반팔과 섞인 만큼)
  const ink = new Float32Array(N);
  for (let y = py0; y <= py1; y++) for (let x = px0; x <= px1; x++) {
    const p = y * W + x; if (!shirt[p]) continue;
    // 프린트 = 색 없는 검정 / 반팔 = 파란 기운 26쯤 → 파란 기운이 빠진 만큼 (주름 그림자는 어두워도 파래서 프린트 아님)
    const blue = B(p) - R(p), dark = clamp((Lref - 10 - lum(R(p), G(p), B(p))) / 60, 0, 1);
    ink[p] = Math.min(dark, clamp((24 - blue) / 20, 0, 1));
  }
  {
    const strong = new Int32Array(N).fill(-1), keep = new Uint8Array(N);
    for (let p = 0; p < N; p++) {
      if (ink[p] <= 0.5 || strong[p] !== -1) continue;
      const comp = [p], st2 = [p]; strong[p] = p;
      while (st2.length) { const q = st2.pop(), x = q % W, y = (q / W) | 0; for (const n of [q - 1, q + 1, q - W, q + W]) { if (n < 0 || n >= N || strong[n] !== -1 || ink[n] <= 0.5) continue; if (Math.abs((n % W) - x) > 1) continue; strong[n] = p; comp.push(n); st2.push(n); } void y; }
      if (comp.length >= 40) comp.forEach((q) => (keep[q] = 1));
    }
    for (let p = 0; p < N; p++) {
      if (!ink[p] || keep[p]) continue;
      const x = p % W, y = (p / W) | 0; let ok = false;
      for (let dy = -2; dy <= 2 && !ok; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && keep[Y * W + X]) { ok = true; break; } }
      if (!ok) ink[p] = 0;
    }
  }
  console.log("반팔 칸", cnt, "평균 밝기", Lref.toFixed(1));

  // ── 회색 반팔 실제 사진에서 빨간 글씨 자리 (프린트 상자끼리 맞춰서 찾음) ──
  const t3 = await sharp(path.join(SRC, "tee03_front.png")).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const T = t3.data, TW = t3.info.width, TH = t3.info.height;
  const tRed = (x, y) => { const i = (y * TW + x) * 3; return T[i] - T[i + 1] > 45 && T[i] > 130; };
  // 실제 사진의 프린트 상자 = 위 (하늘색 사진 기준) / 빨간 글씨 평균 색
  const t1 = await sharp(path.join(SRC, "tee01_front.png")).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const U = t1.data, UW = t1.info.width, UH = t1.info.height;
  let a0 = TW, b0 = TH, a1 = 0, b1 = 0, redSum = [0, 0, 0], redN = 0;
  for (let y = Math.round(UH * 0.22); y < UH * 0.5; y++) for (let x = Math.round(UW * 0.25); x < UW * 0.75; x++) {
    const i = (y * UW + x) * 3; if (lum(U[i], U[i + 1], U[i + 2]) > 90) continue; // 하늘색 반팔 위 검은 프린트
    const X = Math.round((x * TW) / UW), Y = Math.round((y * TH) / UH);
    a0 = Math.min(a0, X); a1 = Math.max(a1, X); b0 = Math.min(b0, Y); b1 = Math.max(b1, Y);
  }
  for (let y = Math.round(TH * 0.22); y < TH * 0.5; y++) for (let x = Math.round(TW * 0.25); x < TW * 0.75; x++) {
    if (tRed(x, y)) { const i = (y * TW + x) * 3; redSum[0] += T[i]; redSum[1] += T[i + 1]; redSum[2] += T[i + 2]; redN++; }
  }
  const RED = redSum.map((v) => v / redN);
  // 모델 사진의 실제 프린트 상자 (진하기 0.5 넘는 칸)
  let m0 = W, n0 = H, m1 = 0, n1 = 0;
  for (let p = 0; p < N; p++) if (ink[p] > 0.5) { const x = p % W, y = (p / W) | 0; m0 = Math.min(m0, x); m1 = Math.max(m1, x); n0 = Math.min(n0, y); n1 = Math.max(n1, y); }
  console.log("회색 사진 프린트 상자", a0, b0, a1, b1, "모델 프린트 상자", m0, n0, m1, n1, "빨강", RED.map(Math.round));
  // 세로는 글씨 줄(맨 왼쪽 R 의 위·아래)끼리 맞춤 — 이 사진은 프린트가 실제보다 조금 아래쪽이라 상자끼리 맞추면 글씨가 어긋남
  const rRows = (has, x0, x1, y0, y1) => { let top = -1, bot = -1; for (let y = y0; y <= y1; y++) { let hit = false; for (let x = x0; x <= x1 && !hit; x++) hit = has(x, y); if (hit) { if (top < 0) top = y; bot = y; } } return [top, bot]; };
  const [mt, mb] = rRows((x, y) => ink[y * W + x] > 0.5, m0, Math.round(m0 + (m1 - m0) * 0.1), n0, n1);
  const [tt, tb] = rRows(tRed, a0, Math.round(a0 + (a1 - a0) * 0.1), b0, b1);
  console.log("R 글씨 위·아래: 모델", mt, mb, "회색 사진", tt, tb);
  const isRedAt = (x, y) => {
    const tx = Math.round(a0 + ((x - m0) / (m1 - m0)) * (a1 - a0)), ty = Math.round(tt + ((y - mt) / (mb - mt)) * (tb - tt));
    let red = 0, all = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = tx + dx, Y = ty + dy; if (X < 0 || Y < 0 || X >= TW || Y >= TH) continue; all++; if (tRed(X, Y)) red++; }
    return red * 10 >= all * 3; // 둘레 5×5 중 30% 넘게 빨강이면 빨간 글씨 (사진 결·자리 차이 감안)
  };

  // ── 색 3개 ──
  const VARIANTS = [
    { id: "tee01", shirt: null }, // 하늘색 = 원본 그대로
    { id: "tee02", shirt: [30, 30, 31], fold: 0.32, print: () => [238, 237, 233] },                       // 검정 + 흰 프린트
    { id: "tee03", shirt: [186, 182, 170], fold: 0.95, print: (x, y) => (isRedAt(x, y) ? RED : [236, 235, 231]) }, // 회색 + 빨간 글씨·흰 손
  ];
  for (const v of VARIANTS) {
    const out = Buffer.alloc(N * 4);
    for (let p = 0; p < N; p++) {
      let r = R(p), g = G(p), b = B(p);
      const x = p % W, y = (p / W) | 0;
      if (v.shirt && shirt[p]) {
        // 반팔: 주름 밝기 차이(L - 평균)를 새 색에 더함. 프린트 칸은 프린트 밑 반팔 색 = 평균 밝기로
        const k = ink[p], L = k > 0 ? Lref : lum(r, g, b), d = (L - Lref) * v.fold;
        let c = v.shirt.map((s) => clamp(s + d));
        if (k > 0) { const pc = v.print(x, y); c = c.map((s, i) => s * (1 - k) + pc[i] * k); }
        [r, g, b] = c.map(Math.round);
      }
      out[p * 4] = r; out[p * 4 + 1] = g; out[p * 4 + 2] = b; out[p * 4 + 3] = alpha[p];
    }
    const res = await sharp(out, { raw: { width: W, height: H, channels: 4 } })
      .webp({ quality: 88, alphaQuality: 90 }).toFile(path.join(OUT, `${v.id}_model.webp`));
    console.log(v.id, `${res.width}x${res.height}`, Math.round(res.size / 1024) + "KB");
  }
})();
