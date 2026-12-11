// 불 껐을 때 LP장 위 랜턴이 켜진 모습 (2026-11-25): 노란 불꽃 + 밝아진 초 + 따뜻해진 유리. 랜턴 먹선 그림(lantern.webp) 뒤에 깔림
// 좌표 = art/lantern.js 와 같은 132×200 칸.  실행: node art/lantern_lit.js → public/images/page1/lantern_lit.webp
const sharp = require("sharp"), path = require("path"), brush = require("./brush");
const W = 132, H = 200, { stroke, raw, svg } = brush({ ink: "#ffd98a", jitter: 0.3, seed: 9 });
// 유리 안 따뜻한 빛
raw(`<defs><radialGradient id="g"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".85"/><stop offset=".55" stop-color="#ffcf73" stop-opacity=".42"/><stop offset="1" stop-color="#ffc45c" stop-opacity=".16"/></radialGradient></defs><ellipse cx="66" cy="111" rx="32" ry="36" fill="url(#g)"/>`);
// 초 (크림색) → 불꽃 (노랑 + 하얀 심)
for (let y = 119; y <= 145; y += 4) stroke([[61, y], [72, y]], 5, 0.1, "#f7ead0");
for (const [y, w] of [[90, 1.2], [94, 2.6], [98, 3.8], [102, 4.4], [106, 3.8], [109, 2.4]]) stroke([[66.5 - w, y], [66.5 + w, y]], 5, 0.1, "#ffc64d");
stroke([[66.5, 99], [66.5, 106]], 4, 0, "#fff6dc");
sharp(svg(W, H, 4), { unlimited: true }).resize(W * 2, H * 2).webp({ quality: 90 }).toFile(path.join(__dirname, "../public/images/page1/lantern_lit.webp")).then((r) => console.log(r.width, r.height, r.size));
