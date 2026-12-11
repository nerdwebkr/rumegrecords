// 편지 벽 봉투 = 사장님이 준 봉투 사진(art/envelopes/src/48~59.png)에서 봉투만 오려내기 → public/images/envelopes/*.webp
// ⚠ 전부 핀터레스트 등에서 받은 남의 사진 (임시). 사이트 공개(배포) 전에 직접 찍은 봉투 사진으로 바꿀 것
//    (pngtree 워터마크 사진은 안 씀)
// 실행: 프로젝트 폴더에서 node art/envelopes/extract.js
//
// 하는 방법
//   q    = 봉투 네 모서리 (사진 픽셀 좌표, 왼위→오위→오아래→왼아래). 비스듬히 찍힌 걸 반듯한 직사각형으로 폄
//   src  = 사진 번호, name = 저장 이름
const sharp = require("sharp");
const fs = require("fs");

const LONG = 900; // 저장 크기 (긴 쪽 px)
const E = [
  { name: "kraft_twine",   src: 48, q: [[102, 466], [550, 310], [667, 628], [197, 785]] },  // 크라프트 봉투 + 노끈
  { name: "floral_wax",    src: 49, q: [[2, 2], [492, 2], [492, 339], [2, 339]] },          // 꽃무늬 봉투 + 빨간 실링
  { name: "eucalyptus",    src: 50, q: [[2, 2], [734, 2], [734, 510], [2, 510]] },          // 유칼립투스 그림 봉투
  { name: "dragonfly",     src: 51, q: [[74, 269], [676, 273], [677, 689], [75, 690]] },    // 잠자리 + 분홍 실링 봉투
  { name: "rose_fold",     src: 52, q: [[123, 204], [624, 203], [625, 519], [121, 519]] },  // 접은 편지 + 말린 장미
  { name: "lace_parcel",   src: 54, q: [[301, 150], [851, 152], [851, 1371], [301, 1371]] }, // 레이스 끈 + 토끼 자수 꾸러미
  { name: "white_redtape", src: 55, q: [[156, 188], [809, 159], [867, 975], [193, 1020]] }, // 흰 종이 꾸러미 + 빨간 테이프
  { name: "white_tapes",   src: 56, q: [[221, 296], [859, 263], [934, 1244], [241, 1261]] }, // 흰 종이 꾸러미 + 색 테이프
  { name: "glassine_flower", src: 58, q: [[7, 12], [357, 10], [359, 383], [9, 385]] },     // 반투명 봉투 + 분홍 꽃
  { name: "glassine_clover", src: 59, q: [[153, 296], [455, 148], [585, 401], [251, 549]] }, // 반투명 봉투 + 클로버
  // 종이봉투 9개 사진(57)에서 4개. 구겨진 가장자리는 바닥색과 비슷해 깔끔히 안 오려져서 봉투 안쪽으로 반듯하게 자름
  { name: "bag_red",    src: 57, q: [[812, 782], [1084, 786], [1080, 1058], [800, 1056]] },
  { name: "bag_green",  src: 57, q: [[464, 130], [730, 136], [710, 396], [464, 396]] },
  { name: "bag_blue",   src: 57, q: [[146, 792], [440, 796], [444, 1078], [126, 1078]] },
  { name: "bag_peach",  src: 57, q: [[466, 786], [760, 782], [754, 1084], [478, 1088]] },
];

// 직사각형(출력) → 사진 좌표 변환 (호모그래피)
function homography(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  for (let c = 0; c < 8; c++) {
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

(async () => {
  fs.mkdirSync("public/images/envelopes", { recursive: true });
  const sizes = {};
  for (const e of E) {
    const { data, info } = await sharp(`art/envelopes/src/${e.src}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const SW = info.width, SH = info.height;
    // 출력 크기 = 네 변 길이 평균으로 비율 맞춤
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const ww = (d(e.q[0], e.q[1]) + d(e.q[3], e.q[2])) / 2, hh = (d(e.q[0], e.q[3]) + d(e.q[1], e.q[2])) / 2;
    const k = LONG / Math.max(ww, hh), W = Math.round(ww * k), H = Math.round(hh * k);
    const map = homography([[0, 0], [W, 0], [W, H], [0, H]], e.q);
    const out = Buffer.alloc(W * H * 3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let [sx, sy] = map(x + 0.5, y + 0.5);
      sx = Math.min(SW - 2, Math.max(0, sx)); sy = Math.min(SH - 2, Math.max(0, sy));
      const x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0;
      for (let c = 0; c < 3; c++) {
        const p = (yy, xx) => data[(yy * SW + xx) * 3 + c];
        const t = p(y0, x0) + (p(y0, x0 + 1) - p(y0, x0)) * fx, b = p(y0 + 1, x0) + (p(y0 + 1, x0 + 1) - p(y0 + 1, x0)) * fx;
        out[(y * W + x) * 3 + c] = t + (b - t) * fy;
      }
    }

    const res = await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 82, alphaQuality: 90 }).toFile(`public/images/envelopes/${e.name}.webp`);
    sizes[e.name] = [W, H];
    console.log(e.name, W, H, Math.round(res.size / 1024) + "KB");
  }
  fs.writeFileSync("art/envelopes/sizes.json", JSON.stringify(sizes));
})();
