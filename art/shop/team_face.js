// 팀 사진(가게 첫 창) 11명 얼굴을 사장님 셀카 얼굴로 바꾸기 (2026-12-02 사장님 "너가 이 얼굴로 합성 한번 해볼래?") — 시험
// 실행: node art/shop/team_face.js → art/shop/src/team_face.png (시험 결과, 사이트엔 아직 안 넣음)
// 원본: src/team_src.png (사장님이 준 팀 사진, 옷은 루멕 티로 바뀐 것) · src/face_selfie2.png (셀카)
// 얼굴 자리 = src/team_landmarks.json (얼굴 68점 자동 찾기로 한 번 잼: 눈·입 가운데 + 턱·눈썹 윤곽)
// 방법 (얼굴마다): 눈 2개 + 입 3점을 맞춰 셀카를 옮겨 그림 → 그 사람 턱선·눈썹 윤곽 안쪽만 (가장자리 흐리게) 겹침
//   색 = 그 사람 얼굴 밝기·색에 맞춤 (경기장 조명·피부색이 달라서, 안 맞추면 얼굴만 떠 보임). 머리카락·귀·목은 원래 그대로
const sharp = require("sharp"), path = require("path"), fs = require("fs");
const SRC = path.join(__dirname, "src");
const LM = JSON.parse(fs.readFileSync(path.join(SRC, "team_landmarks.json"), "utf8"));
const FEATHER = 0.16;  // 가장자리 흐림 폭 (눈 사이 거리 대비)
const SHRINK = 0.06;   // 윤곽을 안쪽으로 조금 줄임 (턱선은 원래 사람 것이 남게)
const BROW_UP = 0.12;  // 눈썹 윤곽을 조금 위로 (이마 조금 포함)
const SELFIE_SHRINK = 0.14; // 셀카 얼굴 윤곽은 더 안쪽으로 (셀카는 볼 옆에 머리카락이 내려와 있음)

function affine(from, to) { // 3점 → 3점 (원래 사진 좌표 → 셀카 좌표)
  const [[x1, y1], [x2, y2], [x3, y3]] = from, det = x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2);
  const solve = (v1, v2, v3) => [(v1 * (y2 - y3) + v2 * (y3 - y1) + v3 * (y1 - y2)) / det, (v1 * (x3 - x2) + v2 * (x1 - x3) + v3 * (x2 - x1)) / det, (v1 * (x2 * y3 - x3 * y2) + v2 * (x3 * y1 - x1 * y3) + v3 * (x1 * y2 - x2 * y1)) / det];
  const a = solve(to[0][0], to[1][0], to[2][0]), b = solve(to[0][1], to[1][1], to[2][1]);
  return (x, y) => [a[0] * x + a[1] * y + a[2], b[0] * x + b[1] * y + b[2]];
}
// 점이 다각형 안인지 + 가장 가까운 변까지 거리
function inside(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; }
function edgeDist(poly, x, y) {
  let d = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j], [bx, by] = poly[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    d = Math.min(d, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return d;
}

(async () => {
  const t = await sharp(path.join(SRC, "team_src.png")).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const T = t.data, TW = t.info.width;
  const s = await sharp(path.join(SRC, "face_selfie2.png")).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const F = s.data, FW = s.info.width, FH = s.info.height;
  // 셀카는 크게(얼굴이 큼) → 작은 얼굴로 옮길 때 깨끗하게: 둘레 평균(상자 필터)으로 샘플
  const sampleBox = (x, y, r) => {
    const out = [0, 0, 0]; let n = 0;
    const R = Math.max(0, Math.floor(r));
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const X = Math.min(FW - 1, Math.max(0, Math.round(x + dx))), Y = Math.min(FH - 1, Math.max(0, Math.round(y + dy))), i = (Y * FW + X) * 3;
      out[0] += F[i]; out[1] += F[i + 1]; out[2] += F[i + 2]; n++;
    }
    return out.map((v) => v / n);
  };
  const out = Buffer.from(T);
  const sp = [LM.selfie.eyeL, LM.selfie.eyeR, LM.selfie.mouth];
  // 셀카 쪽 "쓸 수 있는 얼굴" 윤곽 (턱·눈썹 윤곽을 가운데로 줄임)
  const so = LM.selfie.outline, scx = so.reduce((a, q) => a + q[0], 0) / so.length, scy = so.reduce((a, q) => a + q[1], 0) / so.length;
  const sEye = Math.hypot(sp[1][0] - sp[0][0], sp[1][1] - sp[0][1]);
  const sPoly = so.map(([x, y], i) => [x + (scx - x) * SELFIE_SHRINK, y + (scy - y) * SELFIE_SHRINK - (i >= 17 ? sEye * BROW_UP : 0)]);
  for (const f of LM.team) {
    const tp = [f.eyeL, f.eyeR, f.mouth], eye = Math.hypot(f.eyeR[0] - f.eyeL[0], f.eyeR[1] - f.eyeL[1]);
    const toS = affine(tp, sp), scale = Math.hypot(sp[1][0] - sp[0][0], sp[1][1] - sp[0][1]) / eye; // 원래 1px = 셀카 scale px
    // 윤곽: 가운데 쪽으로 조금 줄이고, 눈썹(뒤 10점)은 조금 위로
    const cx = f.outline.reduce((a, p) => a + p[0], 0) / f.outline.length, cy = f.outline.reduce((a, p) => a + p[1], 0) / f.outline.length;
    const poly = f.outline.map(([x, y], i) => [x + (cx - x) * SHRINK, y + (cy - y) * SHRINK - (i >= 17 ? eye * BROW_UP : 0)]);
    const fe = eye * FEATHER, xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
    const cells = [];
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
      if (!inside(poly, x, y)) continue;
      const [sx, sy] = toS(x, y), i = (y * TW + x) * 3, fc = sampleBox(sx, sy, scale / 2);
      let w = Math.min(1, edgeDist(poly, x, y) / fe);
      // 셀카의 깨끗한 얼굴 칸(셀카 윤곽 안쪽) 밖이면 원래 그대로 — 셀카 볼 옆 머리카락·뒤 벽이 비치지 않게. 경계는 부드럽게
      if (!inside(sPoly, sx, sy)) continue;
      w = Math.min(w, edgeDist(sPoly, sx, sy) / scale / fe);
      cells.push({ i, w, f: fc, m: [T[i], T[i + 1], T[i + 2]] });
    }
    // 색 맞추기: 안쪽(흐림 없는 칸)끼리 채널마다 평균은 같게, 퍼짐은 0.7~1.3배 안에서
    const inner = cells.filter((c) => c.w >= 1), stat = (k, ch) => { const v = inner.map((c) => c[k][ch]), mu = v.reduce((a, b) => a + b, 0) / v.length; return [mu, Math.sqrt(v.reduce((a, b) => a + (b - mu) ** 2, 0) / v.length) || 1]; };
    const fix = [0, 1, 2].map((ch) => { const [fm, fs_] = stat("f", ch), [mm, ms] = stat("m", ch), k = Math.max(0.7, Math.min(1.3, ms / fs_)); return (v) => mm + (v - fm) * k; });
    for (const c of cells) for (let ch = 0; ch < 3; ch++) out[c.i + ch] = Math.max(0, Math.min(255, Math.round(fix[ch](c.f[ch]) * c.w + c.m[ch] * (1 - c.w))));
  }
  await sharp(out, { raw: { width: TW, height: t.info.height, channels: 3 } }).png().toFile(path.join(SRC, "team_face.png"));
  console.log("얼굴", LM.team.length, "개 바꿈 → src/team_face.png");
})();
