// 루멕 신문 제호(신문 이름 자리) = 사장님 옷 라벨의 천사 로고 + "Rumeg records" 글씨 → public/images/news/logo.webp
// 원본 art/news/label_src.png (3024×4032, 라벨이 세로로 붙어 있음)
// 하는 일: 라벨 부분만 자르기 → 왼쪽으로 90도 돌려 가로로 → 흰 라벨 바탕은 투명, 검은 실 부분만 신문 잉크색으로 → 빈 여백 잘라 저장
// 실행: 프로젝트 폴더에서 node art/news/logo.js
const sharp = require("sharp");

const SRC = "art/news/label_src.png";
const LABEL = { left: 1240, top: 760, width: 660, height: 2500 }; // 원본에서 라벨 자리 (세로)
const INNER = { left: 78, top: 133, width: 2250, height: 527 };   // 돌린 뒤 글씨·천사만 있는 안쪽 (라벨 밖 초록 천 빼기)
const DARK = 60, LIGHT = 130; // 밝기 DARK 이하 = 완전 잉크, LIGHT 이상 = 투명, 사이는 반투명 (실 가장자리 부드럽게)
const INK = [29, 23, 18];     // 신문 글씨색 #1d1712 (RumegNews.module.css 의 --ink)
const OUT_W = 1600;
// 라벨 사진이 살짝 비스듬해서 글씨가 오른쪽으로 갈수록 내려감 (글자 밑선 재보니 약 2.8도) → 반대로(시계 반대 방향) 돌려 수평으로
// (2026-11-03 사장님 "글씨 기울어져 있어". 더 돌려야 하면 이 숫자만 조절, 음수 = 시계 반대 방향)
const TILT = -2.8;
const SMOOTH = 9; // 자수 결 다듬는 정도 (아래 2번 설명)
const SPECK = 150; // 이 넓이(px)보다 작은 점만 정리 (아래 3-1번)

// 5번 글자 맞추기용: 완성 그림(가로 1600) 기준 글자마다 가로 범위 [시작, 끝) — 글자 사이 잉크가 제일 적은 세로줄에서 나눔
const RUMEG = [[664, 746], [746, 879], [879, 953]];                                      // u m e (R·g는 위아래로 튀어나와서 뺌) → 기준선
const RECORDS = [[1060, 1141], [1141, 1221], [1221, 1293], [1293, 1371], [1371, 1443], [1443, 1537], [1537, 1600]]; // r e c o r d s
const XTOP_ONLY = { 5: [1443, 1495] }; // d는 위로 솟은 막대 빼고 동그란 몸통 부분만으로 윗선 잼

// 글자 세로줄마다 맨 위·맨 아래 잉크 위치 → 윗선 = 위에서 25% 지점, 밑선 = 아래에서 25% 지점
// (r 팔·s 꼬리처럼 튀는 부분에 안 끌려가게 가운데쯤 값 사용)
function lines(alphaAt, H, x0, x1) {
  const tops = [], bots = [];
  for (let x = x0; x < x1; x++) {
    let t = -1, b = -1;
    for (let y = 0; y < H; y++) if (alphaAt(x, y) > 128) { if (t < 0) t = y; b = y; }
    if (t >= 0) { tops.push(t); bots.push(b); }
  }
  tops.sort((a, b) => a - b); bots.sort((a, b) => a - b);
  return { top: tops[Math.floor(tops.length * 0.25)], bot: bots[Math.floor(bots.length * 0.75)] };
}
const median = (a) => a.slice().sort((p, q) => p - q)[a.length >> 1];

// records 글자를 하나씩 떼어서(글자 범위 세로줄 단위)
// 밑선은 Rumeg 밑선에, 윗선(소문자 키)은 Rumeg 윗선에 맞게 위아래로 옮기고 살짝 늘림
function alignLetters(rgba, W, H) {
  const A = (x, y) => rgba[(y * W + x) * 4 + 3];
  const ref = RUMEG.map(([a, b]) => lines(A, H, a, b));
  const T = median(ref.map((r) => r.top)), B = median(ref.map((r) => r.bot)); // 맞출 윗선·밑선

  // 1) 글자 범위(세로줄)대로 글자별 층으로 나눔 (글자끼리 살짝 붙어 있어서 덩어리로는 못 나눔. 나누는 줄은 잉크가 제일 적은 곳)
  const layers = RECORDS.map(([a, b]) => {
    const L = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = a; x < Math.min(b, W); x++) {
      const i = y * W + x;
      L[i] = rgba[i * 4 + 3]; rgba[i * 4 + 3] = 0; // 원래 자리는 지움
    }
    return L;
  });

  // 2) 글자마다 윗선·밑선 재서 → 새 자리에 다시 그림 (세로로 늘린 만큼 사이 값은 위아래 두 칸을 섞어 부드럽게)
  const log = [];
  layers.forEach((L, k) => {
    const [a, b] = XTOP_ONLY[k] || RECORDS[k];
    const LA = (x, y) => L[y * W + x];
    const t0 = lines(LA, H, a, b).top, b0 = lines(LA, H, ...RECORDS[k]).bot;
    const scale = (b0 - t0) / (B - T); // 새 1칸 = 원래 몇 칸
    log.push(`${"records"[k]} ${t0}~${b0}`);
    for (let x = RECORDS[k][0] - 20; x < Math.min(RECORDS[k][1] + 20, W); x++) {
      for (let y = 0; y < H; y++) {
        const sy = b0 - (B - y) * scale; // 새 자리 y → 원래 자리 y
        const y0 = Math.floor(sy), f = sy - y0;
        if (y0 < 0 || y0 + 1 >= H) continue;
        const v = LA(x, y0) * (1 - f) + LA(x, y0 + 1) * f;
        if (v > 0) rgba[(y * W + x) * 4 + 3] = Math.max(rgba[(y * W + x) * 4 + 3], Math.round(v));
      }
    }
  });
  console.log(`기준 윗선 ${T} 밑선 ${B} / records 글자별 원래 윗선~밑선:`, log.join(", "));
}

// 같은 쪽(잉크 or 바탕)끼리 이어진 덩어리를 찾아서, SPECK보다 작으면 반대쪽으로 바꿈
// holes=true: 바탕(투명) 덩어리 → 잉크로 메움 / false: 잉크 덩어리 → 투명으로 지움
function cleanSpecks(rgba, W, H, holes) {
  const isSide = (i) => (rgba[i * 4 + 3] >= 128) !== holes; // 지금 찾는 쪽인지
  const seen = new Uint8Array(W * H);
  const stack = [];
  for (let s = 0; s < W * H; s++) {
    if (seen[s] || !isSide(s)) continue;
    const blob = []; // 한 덩어리 칸 목록
    let edge = false; // 그림 테두리에 닿으면 바깥 바탕이라 건드리지 않음
    seen[s] = 1; stack.push(s);
    while (stack.length) {
      const i = stack.pop(); blob.push(i);
      const x = i % W, y = (i - x) / W;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) edge = true;
      for (const j of [i - 1, i + 1, i - W, i + W]) {
        if (j < 0 || j >= W * H || seen[j] || Math.abs((j % W) - x) > 1) continue;
        if (isSide(j)) { seen[j] = 1; stack.push(j); }
      }
    }
    if (blob.length >= SPECK || edge) continue;
    // 덩어리 + 둘레 2px까지 칠함 (둘레의 반투명 가장자리가 옅은 동그라미 자국으로 남지 않게. 둘레는 원래 반대쪽이라 안전)
    for (const i of blob) {
      const x = i % W, y = (i - x) / W;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < W && yy < H) rgba[(yy * W + xx) * 4 + 3] = holes ? 255 : 0;
      }
    }
  }
}

(async () => {
  // 1) 라벨만 잘라서 → 돌리기 (sharp는 자르기·돌리기를 한 번에 하면 순서가 꼬여서 두 번에 나눔)
  const label = await sharp(SRC).extract(LABEL).toBuffer();
  const inner = await sharp(await sharp(label).rotate(270).toBuffer()).extract(INNER).toBuffer();

  // 2) 흑백으로 → 기울기 바로잡기(빈 곳은 흰색) → 자수 결 다듬기
  //    median = 주변 SMOOTH×SMOOTH 칸의 가운데 밝기로 바꿈 → 글자 안 하얀 점(실 사이 구멍)·오톨도톨한 가장자리가 메워지고 모서리는 살아 있음
  //    (2026-11-03 사장님 "글자가 좀 깨져") 더 매끈하게 = 숫자 키우기(홀수), 원래 실 느낌 = 줄이기
  const { data, info } = await sharp(inner)
    .removeAlpha().greyscale()
    .rotate(TILT, { background: "#ffffff" })
    .median(SMOOTH)
    .raw().toBuffer({ resolveWithObject: true });

  // 3) 어두운 실 = 잉크색 + 진하게, 흰 바탕 = 투명
  const out = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < info.width * info.height; i++) {
    const lum = data[i * info.channels];
    const a = Math.max(0, Math.min(1, (LIGHT - lum) / (LIGHT - DARK)));
    out[i * 4] = INK[0]; out[i * 4 + 1] = INK[1]; out[i * 4 + 2] = INK[2];
    out[i * 4 + 3] = Math.round(a * 255);
  }

  // 3-1) 작은 점 정리: 잉크 속 작은 하얀 구멍 → 메우기, 잉크 밖 작은 검은 잡티 → 지우기
  //      (글자 'e'·'o' 속 빈 곳, 천사 눈처럼 큰 건 SPECK px보다 커서 그대로 둠)
  cleanSpecks(out, info.width, info.height, true);  // 하얀 구멍
  cleanSpecks(out, info.width, info.height, false); // 검은 잡티

  // 4) 투명 여백 잘라내고 줄이기 (줄이면 가장자리가 한 번 더 부드러워짐)
  //    + 위에 20px 여유 (5번에서 글자를 늘릴 때 d 위 막대가 그림 밖으로 잘리지 않게)
  const trimmed = await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
    .trim({ threshold: 1 }).resize(OUT_W).png().toBuffer();
  const small = await sharp(trimmed)
    .extend({ top: 20, background: { r: INK[0], g: INK[1], b: INK[2], alpha: 0 } })
    .raw().toBuffer({ resolveWithObject: true });

  // 5) "records" 글자마다 위아래 맞추기 (2026-11-03 사장님 "records 글자들 정렬이 삐뚤어")
  //    자수라 글자마다 높이·위치가 조금씩 들쭉날쭉 → 글자마다 밑선·윗선을 "Rumeg" 밑선·윗선에 맞춤
  alignLetters(small.data, small.info.width, small.info.height);

  // 6) 다시 투명 여백 잘라내고 저장
  const res = await sharp(small.data, { raw: { width: small.info.width, height: small.info.height, channels: 4 } })
    .trim({ threshold: 1 })
    .webp({ quality: 90, alphaQuality: 95 })
    .toFile("public/images/news/logo.webp");
  console.log("ok", res.width, res.height, (res.width / res.height).toFixed(3), Math.round(res.size / 1024) + "KB");})();
