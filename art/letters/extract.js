// 편지 사진(art/letters/src/01~11.jpg)에서 편지만 오려내기 → public/images/letters/01~11.webp + art/letters/sizes.json
// 실행: 프로젝트 폴더에서 node art/letters/extract.js
//
// 종류 3가지
//   card  : 반듯한 엽서·카드. 네 모서리(직접 잼)로 비스듬한 걸 펴서 직사각형으로 (테두리 깔끔)
//   paper : 찢어진 흰 종이. 그 근처 네모로 자른 뒤, 가장자리에서 이어진 나무색(주황·누런) 부분만 지움 (찢긴 모양 그대로, 글씨·그림 선은 남음)
//   trace : 나무와 색이 같은 갈색 종이. 직접 따라 그린 테두리 + 살짝 들쭉날쭉하게 해서 찢긴 느낌
// 좌표는 전부 사진을 폭 1500으로 줄였을 때 기준 (확인할 때 본 크기)
// mm = 실제 크기 추정 (루멕 엽서 100×148mm 기준. 엽서 없는 사진은 같은 사진의 나사·엽서·글씨 크기로 비교)
const sharp = require("sharp");
const fs = require("fs");

const PX_PER_MM = 12; // 크게 보기용 해상도 (엽서 = 1200×1776px) → letters/big/. 벽에 붙이는 건 절반(6px/mm, 엽서 600×888)
const L = [
  { id: 1, kind: "card", mm: [100, 148], q: [[303, 305], [1227, 298], [1224, 1656], [316, 1652]] },   // 회색 엽서 "손님이 늘 많다" Silver
  { id: 2, kind: "card", mm: [148, 100], q: [[112, 627], [1452, 618], [1451, 1512], [127, 1528]] },   // 흰 엽서 To. Rumeg 25.12.21
  { id: 3, kind: "card", mm: [150, 94], q: [[132, 617], [1378, 617], [1359, 1399], [146, 1381]] },    // 천사 카드 (루마니아어)
  { id: 4, kind: "card", mm: [100, 148], q: [[272, 193], [1295, 180], [1315, 1750], [200, 1725]] },   // 보라 엽서 사장님께 (손님3)
  { id: 5, kind: "paper", box: [140, 500, 1215, 1640], wood: 70 },                                     // 스케치 (오른쪽은 다른 카드에 가려져서, 아래는 포스터와 겹쳐서 그 자리에서 곧게 자름)
  { id: 6, kind: "trace", box: [395, 765, 1350, 1560], pxmm: 12.3,                                       // 갈색 찢은 쪽지 (나사 머리 ≈7.7mm 로 크기 추정)
    poly: [[465, 798], [560, 792], [660, 788], [820, 784], [835, 774], [960, 768], [1100, 768], [1250, 774], [1320, 788], [1342, 798],
           [1342, 900], [1338, 1050], [1335, 1220], [1345, 1370], [1340, 1520], [1100, 1522], [800, 1524], [560, 1526], [410, 1518],
           [420, 1420], [435, 1330], [455, 1240], [445, 1150], [455, 1050], [470, 950], [460, 860]] },
  { id: 7, kind: "card", mm: [100, 148], q: [[194, 214], [1337, 205], [1329, 1824], [255, 1860]] },   // 갈색빛 엽서 "집 가까이 새로운 카페"
  { id: 8, kind: "paper", box: [355, 470, 1100, 1560], pxmm: 10.05, wood: 38 },                                   // 흰 찢은 종이 "오늘 연차를 내고"
  { id: 9, kind: "card", mm: [148, 100], q: [[194, 730], [1422, 720], [1414, 1553], [204, 1542]] },   // 흰 엽서 TO 주인님
  { id: 10, kind: "card", mm: [148, 100], q: [[220, 598], [1277, 600], [1291, 1306], [221, 1334]] },  // 흰 엽서 Dear Rumug (핀란드·이탈리아)
  { id: 11, kind: "card", mm: [142, 101], q: [[179, 490], [1338, 493], [1361, 1344], [155, 1342]] },  // 중국어 편지 두 장 (Mikan)
  // ── 2차 (2026-10-31): 카페 벽 사진 13장 중 12개 (Mikan 편지는 이미 있음). 영화 포스터·장면 3장은 임시(저작권, 공개 전 빼기)
  // 크기: 같은 사진 속 엽서·그림과 비교해 추정. 큰 것(영화·사진·초상화)은 편지들이 묻히지 않게 긴 쪽 200mm 안으로 줄임
  { id: 12, kind: "card", mm: [190, 144], q: [[0, 545], [1500, 566], [1500, 1716], [0, 1650]] },    // 영화 장면 (지하철 남녀) — 사진에서 양옆 잘림 ⚠임시
  { id: 13, kind: "card", mm: [165, 199], q: [[0, 112], [1500, 112], [1500, 1912], [0, 1912]] },   // 중경삼림 포스터 일부 (위는 편지에 가려 잘림) ⚠임시
  { id: 14, kind: "card", mm: [168, 172], q: [[122, 375], [1385, 380], [1400, 1665], [90, 1655]] }, // 바스키아 장면 Art is how we decorate space ⚠임시
  { id: 15, kind: "card", mm: [190, 181], q: [[78, 322], [1465, 320], [1449, 1640], [62, 1640]] },  // 백조 호수 사진 (아래 낭만 쪽지에 가려진 부분은 자름)
  { id: 16, kind: "card", mm: [94, 150], q: [[250, 243], [1288, 225], [1252, 1755], [303, 1762]] }, // 천사 카드 세로 — Haidee
  { id: 17, kind: "card", mm: [148, 100], q: [[72, 588], [1396, 603], [1405, 1478], [72, 1472]] },  // Dear Rumeg — 손님1
  { id: 18, kind: "paper", box: [40, 620, 1480, 1620], pxmm: 8, br: 0.68 },                            // Rumeg ON AIR 그림 (위 찢김, 아래 둥근 모서리)
  { id: 19, kind: "card", mm: [128, 178], q: [[205, 225], [1376, 225], [1262, 1745], [215, 1729]] }, // 일본어 편지
  { id: 20, kind: "card", mm: [162, 113], q: [[122, 625], [1446, 623], [1452, 1560], [131, 1557]] }, // 빨간 RUMEG RECORDS 그림
  { id: 21, kind: "card", mm: [115, 113], q: [[260, 555], [1398, 553], [1390, 1663], [264, 1690]] }, // To. 대표님 — 태경PD
  { id: 22, kind: "card", mm: [95, 135], q: [[360, 430], [1285, 384], [1282, 1626], [352, 1652]] },  // 꽃 펜 그림 @j_agatha_art
  { id: 23, kind: "card", mm: [172, 198], q: [[215, 360], [1350, 375], [1350, 1694], [190, 1690]] }, // 갈색 얼굴 초상화
  { id: 24, kind: "paper", box: [355, 490, 1265, 1745], pxmm: 6.13, br: 0.68 },                       // 연필 스케치 (스프링 노트, 위 구멍)
  { id: 25, kind: "card", mm: [146, 200], q: [[184, 174], [1442, 189], [1422, 1906], [182, 1913]] }, // 빨간 배경 남자 초상화 (사장님 손에 들고 찍음. 왼쪽 엄지 안 나오게 왼쪽 살짝 잘라냄)
  // 2026-12-14: 손님 연필 그림 (카운터 뒤 사장님 뒷모습, 2026 12 14). 사진이 종이에 꽉 차고 왼쪽 찢긴 가장자리에만 주황 바닥이 보임 → 그 주황만 지움
  // 크기: 종이 비율이 루멕 엽서(100×148)와 같아서 폭 100mm 로 봄 (1500px ÷ 15 = 100mm)
  { id: 26, kind: "paper", box: [0, 0, 1500, 2203], pxmm: 15, br: 0.5 },
  // 2026-12-14: 손님 펜 그림 가로 (루멕 바 안쪽 전체, 2026.12.14). 종이 네 모서리 = 주황 바닥 아닌 곳 중 가장 바깥 점(직접 확인)
  //   같은 날 사장님 "너무 어두운 것 같아" → 종이 전체가 나온 밝은 사진으로 다시 (그 전 = 어두운 사진, 330×247mm, q [[24,28],[1446,28],[1483,1105],[15,1109]]) + "사이즈 살짝 줄여도" 330 → 290mm (종이 비율 ≈ 1.33)
  { id: 27, kind: "card", mm: [290, 218], q: [[91, 89], [1402, 76], [1431, 1071], [97, 1073]] }, // 종이 위 끝이 가운데로 살짝 처져서(약 11px) 위 두 모서리는 처진 만큼 내려서 곧게 자름
];
L[4].pxmm = 10.05; // 스케치: 흰 종이 사진(8번)과 같은 거리에서 찍힘 (SATURDAY 글씨 크기가 같음)

// ── 직사각형(출력) 좌표 → 사진 좌표 로 보내는 변환(호모그래피) 계산 ──
function homography(src, dst) { // src 4점 → dst 4점
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  for (let c = 0; c < 8; c++) { // 가우스 소거
    let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = 0; r < 8; r++) if (r !== c) {
      const f = A[r][c] / A[c][c];
      for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  const h = b.map((v, i) => v / A[i][i]);
  return (x, y) => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };
}

// 사진에서 한 점 색 가져오기 (주변 4픽셀 섞음)
function sampler(data, W, H) {
  return (x, y, out, o) => {
    x = Math.min(W - 2, Math.max(0, x)); y = Math.min(H - 2, Math.max(0, y));
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0;
    for (let c = 0; c < 3; c++) {
      const p = (yy, xx) => data[(yy * W + xx) * 3 + c];
      const t = p(y0, x0) + (p(y0, x0 + 1) - p(y0, x0)) * fx, d = p(y0 + 1, x0) + (p(y0 + 1, x0 + 1) - p(y0 + 1, x0)) * fx;
      out[o + c] = t + (d - t) * fy;
    }
  };
}

// 가장자리에서부터 이어진 '배경'만 투명하게, 나머지(종이 + 그 안 글씨)는 남김
function keepInside(isPaper, W, H) {
  const bg = new Uint8Array(W * H), st = [];
  for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
  while (st.length) {
    const i = st.pop();
    if (bg[i] || isPaper[i]) continue;
    bg[i] = 1;
    const x = i % W;
    if (x > 0) st.push(i - 1); if (x < W - 1) st.push(i + 1);
    if (i >= W) st.push(i - W); if (i < W * (H - 1)) st.push(i + W);
  }
  return Buffer.from(bg.map((b) => (b ? 0 : 255)));
}

(async () => {
  fs.mkdirSync("public/images/letters/big", { recursive: true });
  const sizes = {};
  for (const it of L) {
    const n = String(it.id).padStart(2, "0");
    const { data, info } = await sharp(`art/letters/src/${n}.jpg`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const k = info.width / 1500, get = sampler(data, info.width, info.height);

    let quad, mm;
    if (it.kind === "card") {
      // 테두리에 나무가 한 줄이라도 안 남게 0.6% 안쪽으로
      const c = it.q.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
      quad = it.q.map(([x, y]) => [c[0] + (x - c[0]) * 0.994, c[1] + (y - c[1]) * 0.994]);
      mm = it.mm;
    } else {
      const [x0, y0, x1, y1] = it.box;
      quad = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
      mm = [(x1 - x0) / it.pxmm, (y1 - y0) / it.pxmm];
    }
    const W = Math.round(mm[0] * PX_PER_MM), H = Math.round(mm[1] * PX_PER_MM);
    const map = homography([[0, 0], [W, 0], [W, H], [0, H]], quad.map(([x, y]) => [x * k, y * k]));
    const out = Buffer.alloc(W * H * 3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [sx, sy] = map(x + 0.5, y + 0.5); get(sx, sy, out, (y * W + x) * 3); }

    let alpha = null;
    if (it.kind === "paper") {
      // 나무 = 빨강이 파랑보다 확실히 큰(누런·주황) 곳. 그 밖(흰 종이·검은 선)은 전부 종이로 봄
      const isPaper = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) {
        const r = out[i * 3], b = out[i * 3 + 2];
        isPaper[i] = it.br ? (b < r * it.br ? 0 : 1)    // br = 파랑÷빨강이 이보다 작으면 나무 (노란 조명 사진은 차이보다 비율이 잘 맞음)
                           : (r - b > it.wood && r > 110 ? 0 : 1); // wood = 나무로 볼 누런 정도 (스케치 종이는 노르스름해서 70)
      }
      alpha = keepInside(isPaper, W, H);
    } else if (it.kind === "trace") {
      // 따라 그린 테두리를 잘게 나눠서 1~2mm 정도 들쭉날쭉하게 (찢긴 느낌)
      const [x0, y0] = it.box, s = W / ((it.box[2] - x0));
      let seed = it.id * 97; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
      const pts = [];
      for (let i = 0; i < it.poly.length; i++) {
        const [ax, ay] = it.poly[i], [bx, by] = it.poly[(i + 1) % it.poly.length];
        const steps = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 6));
        for (let t = 0; t < steps; t++) {
          const f = t / steps;
          pts.push([((ax + (bx - ax) * f) - x0) * s + rnd() * 1.2 * PX_PER_MM, ((ay + (by - ay) * f) - y0) * s + rnd() * 1.2 * PX_PER_MM]); // ±0.6mm
        }
      }
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><polygon points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ")}" fill="#fff"/></svg>`;
      alpha = await sharp(Buffer.from(svg)).toColourspace("b-w").raw().toBuffer();
    }

    let img = sharp(out, { raw: { width: W, height: H, channels: 3 } });
    if (alpha) {
      const soft = await sharp(alpha, { raw: { width: W, height: H, channels: 1 } }).blur(0.7).toColourspace("b-w").raw().toBuffer();
      img = img.joinChannel(soft, { raw: { width: W, height: H, channels: 1 } });
    }
    const big = await img.webp({ quality: 82, alphaQuality: 90 }).toBuffer();
    fs.writeFileSync(`public/images/letters/big/${n}.webp`, big);                                              // 크게 보기용
    const res = await sharp(big).resize(Math.round(W / 2)).webp({ quality: 82, alphaQuality: 90 }).toFile(`public/images/letters/${n}.webp`); // 벽용
    sizes[n] = { mm: mm.map((v) => Math.round(v)), px: [W, H] };
    console.log(n, it.kind, `${Math.round(mm[0])}×${Math.round(mm[1])}mm`, `${W}×${H}`, Math.round(res.size / 1024) + "KB", "big", Math.round(big.length / 1024) + "KB");
  }
  fs.writeFileSync("art/letters/sizes.json", JSON.stringify(sizes, null, 1));
})();
