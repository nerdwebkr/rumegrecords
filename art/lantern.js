// LP장 위 미니 랜턴 그림 (2026-11-25 사장님 "LP장 위에 미니 랜턴 그려서 올려줘" — 사진은 참고만, Claude 가 새로 그림)
// 라운지 손그림처럼 보이게: 선을 동그라미 붓자국으로 이어 찍고, 살짝 흔들리고 굵기가 들쭉날쭉하게
// 실행: node art/lantern.js  →  public/images/page1/lantern.webp
const sharp = require("sharp"), path = require("path");
const OUT = path.join(__dirname, "../public/images/page1/lantern.webp");
const INK = "#1f1b18", W = 132, H = 200, K = 4; // 그림 칸 크기, 크게 그린 뒤 줄임
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// 점들을 부드럽게 이은 곡선 (Catmull-Rom)
function curve(pts, n = 22) {
  if (pts.length === 2) pts = [pts[0], [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], pts[1]];
  const o = [], P = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k <= n; k++) {
    const t = k / n, f = (j) => 0.5 * (2 * P(i)[j] + (P(i + 1)[j] - P(i - 1)[j]) * t + (2 * P(i - 1)[j] - 5 * P(i)[j] + 4 * P(i + 1)[j] - P(i + 2)[j]) * t * t + (3 * P(i)[j] - P(i - 1)[j] - 3 * P(i + 1)[j] + P(i + 2)[j]) * t ** 3);
    o.push([f(0), f(1)]);
  }
  return o;
}
let out = "";
// 붓으로 한 줄 긋기: w = 굵기
function stroke(pts, w = 5.4) {
  w *= 1.26; pts = pts.map(([x, y]) => [x + (rnd() - 0.5) * 2.6 + (y - 110) * -0.022, y + (rnd() - 0.5) * 2.2 + (x - 66) * 0.03]); // 손으로 그은 것처럼 점마다 조금씩 어긋나고 살짝 기울게
  const c = curve(pts), a = rnd() * 9, b = rnd() * 9, f = 0.05 + rnd() * 0.03; let s = 0;
  for (let i = 0; i < c.length; i++) {
    const [x, y] = c[i], q = c[i - 1] ?? c[i]; s += Math.hypot(x - q[0], y - q[1]);
    const m = Math.max(1, Math.ceil(Math.hypot(x - q[0], y - q[1]) / 0.5));
    for (let k = 1; k <= m; k++) {
      const X = q[0] + ((x - q[0]) * k) / m, Y = q[1] + ((y - q[1]) * k) / m;
      const r = (w / 2) * (0.94 + 0.13 * Math.sin(s * 0.16 + a) + 0.06 * Math.sin(s * 0.7 + b) + (rnd() - 0.5) * 0.06);
      out += `<circle cx="${(X + Math.sin(s * f + a) * 1.1).toFixed(2)}" cy="${(Y + Math.cos(s * f * 1.3 + b) * 0.9).toFixed(2)}" r="${r.toFixed(2)}"/>`;
    }
  }
}
// 칠하기: 왔다 갔다 여러 번 그음
const fill = (x1, y1, x2, y2, w = 4) => { for (let y = y1; y <= y2; y += w * 0.62) stroke([[x1 + rnd(), y], [x2 - rnd(), y + rnd()]], w); };

// 고리 + 꼭지
stroke([[67, 14], [78, 8], [96, 15], [104, 25], [95, 28], [80, 22], [69, 16]], 3.8);
fill(60, 9, 69, 16, 4.6);
// 지붕
stroke([[62, 19], [50, 27], [34, 38]], 5.6); stroke([[67, 19], [80, 27], [97, 38]], 5.6);
stroke([[29, 40], [64, 44], [102, 39]], 6);
stroke([[33, 43], [60, 46], [90, 43]], 3); // 한 번 더 그은 선
// 바람구멍 있는 목
stroke([[44, 45], [45, 64]], 5); stroke([[87, 44], [86, 64]], 5);
stroke([[54, 50], [54, 58]], 4.6); stroke([[66, 51], [66, 59]], 4.6); stroke([[78, 50], [78, 58]], 4.6);
stroke([[38, 65], [65, 68], [93, 64]], 5.6); stroke([[43, 73], [66, 76], [89, 72]], 4.8);
// 유리
stroke([[47, 76], [35, 92], [31, 112], [37, 133], [48, 147]], 4.6);
stroke([[85, 75], [97, 91], [101, 111], [95, 133], [84, 147]], 4.6);
stroke([[42, 100], [40, 112], [43, 122]], 3.2); // 유리 반짝임
// 촛불
stroke([[57, 146], [58, 116], [66, 113], [75, 116], [76, 146]], 4.4);
stroke([[66, 111], [60, 102], [63, 93], [67, 84], [71, 94], [73, 103], [67, 111]], 4);
// 양옆 손잡이
stroke([[43, 58], [28, 57], [22, 68], [20, 86], [11, 108], [11, 128], [21, 146], [37, 155]], 6.4);
stroke([[89, 58], [103, 56], [110, 68], [112, 86], [121, 107], [121, 128], [111, 146], [96, 155]], 6.4);
// 받침
stroke([[36, 151], [65, 155], [97, 150]], 5.6);
stroke([[39, 156], [35, 172], [32, 188]], 5.2); stroke([[94, 155], [98, 172], [101, 188]], 5.2);
stroke([[22, 190], [66, 193], [112, 189]], 6);
for (const x of [50, 63, 76, 88]) stroke([[x + 6, 163 + rnd() * 3], [x - 5, 181 + rnd() * 4]], 3.6); // 빗금

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * K}" height="${H * K}" viewBox="0 0 ${W} ${H}"><g fill="${INK}">${out}</g></svg>`;
sharp(Buffer.from(svg), { unlimited: true }).resize(W * 2, H * 2).webp({ lossless: true }).toFile(OUT).then((r) => console.log(r.width, r.height, r.size));
