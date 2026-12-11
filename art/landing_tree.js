// 랜딩(첫 화면) 키 큰 은행나무 손그림 (2026-11-27 사장님 "가게 오른쪽에 사진처럼 은행나무 키 크게" — 사진은 참고만, Claude 가 같은 붓으로 그림)
// 노랗게 물든 길쭉한 잎 덩어리(위가 좁고 아래가 넓음, 가장자리 울퉁불퉁) + 안쪽 짙은 노랑·밝은 노랑 잎 점 + 살짝 보이는 가지 + 갈색 줄기
// 그림 칸 260×520 — 부딪히는 자리는 components/LandingRide.tsx 의 TREE (잎 덩어리 타원 · 줄기 네모, 이 칸 비율) 와 맞추기
// 실행: node art/landing_tree.js → public/images/landing/ginkgo.webp
const sharp = require("sharp"), path = require("path"), fs = require("fs"), brush = require("./brush");
const W = 260, H = 520, K = 3, INK = "#1f1b18";
const b = brush({ ink: INK, jitter: 0.7, seed: 23 }), { stroke, raw, rnd } = b;

// 잎 덩어리 테두리 점 (가운데 130,205 · 위로 갈수록 좁게 · 가장자리 물결)
const CX = 130, CY = 212, RX = 118, RY = 196;
const edge = Array.from({ length: 73 }, (_, i) => {
  const t = (i / 72) * Math.PI * 2, y0 = Math.sin(t), narrow = 0.62 + 0.38 * ((y0 + 1) / 2) ** 0.7; // 위(y0=-1) = 0.62배
  const bump = 1 + 0.06 * Math.sin(t * 11) + 0.03 * Math.sin(t * 23 + 1);
  return [CX + Math.cos(t) * RX * narrow * bump, CY + y0 * RY * bump];
});
// 줄기 (잎 아래로 땅까지, 아래가 살짝 넓음)
raw(`<path d="M121 330 L118 470 Q116 512 108 518 L152 518 Q144 512 142 470 L139 330 Z" fill="#6b4a2e"/>`);
stroke([[121, 340], [119, 430], [117, 490], [108, 518]], 3.6); stroke([[139, 340], [141, 430], [143, 490], [152, 518]], 3.6);
// 잎 덩어리 색 + 잎 점
raw(`<polygon points="${edge.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ")}" fill="#f4bd24"/>`);
raw(`<clipPath id="leaf"><polygon points="${edge.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ")}"/></clipPath>`);
let dabs = "";
for (let i = 0; i < 420; i++) {
  const x = CX + (rnd() - 0.5) * RX * 2.1, y = CY + (rnd() - 0.5) * RY * 2.05, r = 3 + rnd() * 6;
  const col = rnd() < 0.42 ? "#e89a17" : rnd() < 0.6 ? "#fbd45a" : "#f2ad1f"; // 짙은 노랑 · 밝은 노랑 · 중간
  dabs += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${r.toFixed(1)}" ry="${(r * 0.75).toFixed(1)}" transform="rotate(${(rnd() * 180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${col}" opacity=".85"/>`;
}
raw(`<g clip-path="url(#leaf)">${dabs}</g>`);
// 잎 사이로 보이는 가지 (몇 줄만)
stroke([[130, 330], [128, 280], [131, 230], [129, 170]], 3); stroke([[129, 285], [104, 255], [86, 238]], 2.2); stroke([[131, 250], [158, 222], [176, 210]], 2.2);
stroke([[130, 205], [112, 176], [102, 150]], 1.8); stroke([[130, 300], [160, 280], [182, 272]], 2);
// 잎 덩어리 테두리 (울퉁불퉁 먹선)
stroke(edge.slice(0, 37), 3.4); stroke(edge.slice(36), 3.4);

(async () => {
  const out = path.join(__dirname, "../public/images/landing/ginkgo.webp");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const r = await sharp(b.svg(W, H, 4), { unlimited: true }).resize(W * K, H * K).webp({ quality: 86, alphaQuality: 90 }).toFile(out);
  console.log("ginkgo.webp", r.width, r.height, Math.round(r.size / 1024) + "KB");
})();
