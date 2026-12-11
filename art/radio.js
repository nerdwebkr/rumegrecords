// 불 끄면 LP장 위에 나타나는 미니 라디오 (하얀 선, 2026-11-25 사장님 요청으로 Claude 가 그림)
// 몸통과 버튼을 따로 그려서 겹침 → 누르면 그 버튼만 쏙 들어감 (page.tsx · main.module.css 의 .key)
// 실행: node art/radio.js → public/images/page1/ radio_body.webp(몸통) · radio_key1.webp(▶) · radio_key2.webp(❚❚) · radio_key3.webp(▶▶)
// 네 장 모두 같은 크기(176×136)라 그대로 겹치면 자리가 맞음
const sharp = require("sharp"), path = require("path"), brush = require("./brush");
const W = 176, H = 136;

const LAYERS = {
  radio_body: ({ stroke, circle }) => {
    // 안테나 · 손잡이
    stroke([[128, 32], [146, 18], [160, 7]], 4.2); circle(162, 6, 2.2, 4);
    stroke([[40, 32], [41, 20], [52, 13], [80, 11], [105, 13], [114, 20], [115, 32]], 5.2);
    // 몸통 (선 끝이 모서리에서 조금씩 삐져나옴)
    stroke([[8, 34], [60, 32], [120, 33], [158, 32]], 5.6);
    stroke([[13, 30], [12, 66], [13, 98], [14, 125]], 5.4);
    stroke([[154, 29], [155, 68], [154, 98], [153, 126]], 5.4);
    stroke([[9, 122], [60, 124], [112, 123], [159, 122]], 5.6);
    // 스피커
    circle(44, 55, 15.5, 4.2); stroke([[36, 50], [53, 49]], 2.8); stroke([[35, 56], [54, 56]], 2.8); stroke([[37, 61], [52, 61]], 2.8);
    // 주파수 창 + 눈금 + 바늘
    stroke([[76, 43], [142, 42]], 4); stroke([[77, 42], [77, 66]], 4); stroke([[141, 41], [142, 66]], 4); stroke([[75, 66], [143, 66]], 4);
    for (const x of [88, 98, 121, 131]) stroke([[x, 48], [x, 54]], 2.6);
    stroke([[110, 45], [111, 63]], 3.6);
    // 버튼이 들어가는 자리 (버튼 아래 바닥 선)
    stroke([[24, 106], [24, 113], [52, 114], [78, 113], [78, 106]], 3.2);
    stroke([[90, 106], [90, 113], [118, 114], [144, 113], [144, 106]], 3.2);
    // 발
    stroke([[30, 125], [29, 131]], 4.8); stroke([[138, 125], [139, 131]], 4.8);
  },
  radio_key1: ({ key, tri }) => { key(24, 78); tri(43, 83.5, 99.5, 16); },
  radio_key2: ({ key, stroke }) => { key(24, 78); for (const x of [46, 57]) for (const d of [-1.1, 1.1]) stroke([[x + d, 85], [x + d + 0.3, 98]], 3.4, 0.1); },
  radio_key3: ({ key, tri }) => { key(90, 144); tri(102, 84, 99, 13); tri(117, 84, 99, 13); },
};
(async () => {
  let seed = 11;
  for (const name in LAYERS) {
    const b = brush({ ink: "#f7f2e6", jitter: 0.45, seed: (seed += 6) }), { stroke } = b;
    const circle = (cx, cy, r, w) => stroke(Array.from({ length: 11 }, (_, i) => { const a = -1.9 + (i / 9.6) * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }), w); // 끝이 살짝 겹치게
    const tri = (x, y1, y2, w) => { const h = y2 - y1; for (let k = 0; k <= 1.001; k += 0.05) stroke([[x + w * k, y1 + (h / 2) * k], [x + w * k + 0.2, y2 - (h / 2) * k]], 2.4, 0); stroke([[x, y1], [x + w, y1 + h / 2]], 2.6, 0.15); stroke([[x, y2], [x + w, y1 + h / 2]], 2.6, 0.15); }; // 꽉 찬 세모 (가장자리 매끈하게)
    const key = (x1, x2) => { stroke([[x1 - 2, 77], [(x1 + x2) / 2, 76], [x2 + 2, 77]], 4.2); stroke([[x1, 75], [x1, 90], [x1, 107]], 4.2); stroke([[x2, 75], [x2, 90], [x2, 107]], 4.2); stroke([[x1 - 2, 106], [(x1 + x2) / 2, 107], [x2 + 2, 106]], 4.2); }; // 버튼 네모
    LAYERS[name]({ stroke, circle, tri, key });
    const r = await sharp(b.svg(W, H, 4), { unlimited: true }).resize(W * 2, H * 2).webp({ lossless: true }).toFile(path.join(__dirname, `../public/images/page1/${name}.webp`));
    console.log(name, r.width, r.height, r.size);
  }
})();
