// 라운지 손그림 붓 (frame_fix.js · radio.js 가 같이 씀, 2026-11-25)
// 선을 동그라미 붓자국으로 이어 찍음. jitter = 손떨림(점마다 어긋나는 크기), 0 이면 원래 선에 딱 이어짐
module.exports = function brush({ ink, jitter = 0, seed = 5 }) {
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let out = "";
  const curve = (pts, n = 22) => { // 점들을 부드럽게 이은 곡선
    if (pts.length === 2) pts = [pts[0], [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], pts[1]];
    const o = [], P = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k <= n; k++) {
      const t = k / n, f = (j) => 0.5 * (2 * P(i)[j] + (P(i + 1)[j] - P(i - 1)[j]) * t + (2 * P(i - 1)[j] - 5 * P(i)[j] + 4 * P(i + 1)[j] - P(i + 2)[j]) * t * t + (3 * P(i)[j] - P(i - 1)[j] - 3 * P(i + 1)[j] + P(i + 2)[j]) * t ** 3);
      o.push([f(0), f(1)]);
    }
    return o;
  };
  // w = 굵기 [처음, 끝] 또는 숫자
  // j = 이 선만 손떨림 다르게 (0 = 반듯)
  // color = 이 선만 다른 색
  const stroke = (pts, w = 5, j = jitter, color = "") => {
    if (color) out += `<g fill="${color}">`;
    const [w0, w1] = Array.isArray(w) ? w : [w, w];
    const c = curve(pts.map(([x, y]) => [x + (rnd() - 0.5) * 2 * j, y + (rnd() - 0.5) * 2 * j])), a = rnd() * 9, b = rnd() * 9; let s = 0;
    c.forEach(([x, y], i) => {
      const q = c[i - 1] ?? c[i], d = Math.hypot(x - q[0], y - q[1]), m = Math.max(1, Math.ceil(d / 0.4)); s += d;
      for (let k = 1; k <= m; k++) {
        const t = i / (c.length - 1), r = ((w0 + (w1 - w0) * t) / 2) * (1 + j * (0.11 * Math.sin(s * 0.16 + a) + 0.05 * Math.sin(s * 0.7 + b)));
        out += `<circle cx="${(q[0] + ((x - q[0]) * k) / m + Math.sin(s * 0.06 + a) * 0.9 * j).toFixed(2)}" cy="${(q[1] + ((y - q[1]) * k) / m + Math.cos(s * 0.08 + b) * 0.8 * j).toFixed(2)}" r="${r.toFixed(2)}"/>`;
      }
    });
    if (color) out += "</g>";
  };
  const raw = (svgText) => { out += svgText; }; // 붓 말고 다른 그림 (빛 번짐 등)
  // x0, y0 = 그림의 왼쪽 위 자리
  const svg = (W, H, K, x0 = 0, y0 = 0) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * K}" height="${H * K}" viewBox="${x0} ${y0} ${W} ${H}"><g fill="${ink}">${out}</g></svg>`);
  return { stroke, raw, rnd, svg };
};
