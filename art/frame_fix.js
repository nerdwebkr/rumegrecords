// 라운지 액자 두 개 + 스탠드 갓 윗선의 잘린 선 이어 그리기 (2026-11-25 사장님 "잘려있는 거 고쳐줘")
// 원본 사진이 없어서, 잘린 그림(art/page1_src/*.png) 둘레를 10px 넓히고 끊긴 선만 같은 굵기로 이어 그림
// 실행: node art/frame_fix.js → public/images/page1/frame_main·frame_sub·lamp (.png + .webp). 자리 %는 page.tsx PAGE1
const sharp = require("sharp"), path = require("path"), brush = require("./brush"), inkWebp = require("./to_webp");
const SRC = (n) => path.join(__dirname, "page1_src", n + ".png"), OUT = (n) => path.join(__dirname, "../public/images/page1", n);
const PADS = { lamp: [10, 8, 0] }; // [위, 아래, 양옆] 넓히기 (없으면 다 10)
const INK = "#1f1b18";
const JOBS = {
  // 점 좌표 = 원래 그림 기준 (잘린 바깥은 음수·그림 크기보다 큰 수)
  frame_main: (s) => {
    s([[33.6, 161], [34.6, 166], [36.4, 171.5]], [4.6, 3.4]);      // 왼쪽 아래 기둥 끝
    s([[84, 2.4], [104, 1.9], [128, 1.7], [152, 1.9], [172, 2.4]], 4.3); // 윗선 (위가 살짝 깎임)
    s([[221, 4], [221.2, 0], [221.6, -2.5]], [3.6, 2.6]);          // 오른쪽 위 기둥 끝
  },
  frame_sub: (s) => {
    s([[13, 158], [14, 163], [14.6, 168.6]], [4.6, 3.6]);            // 왼쪽 기둥 끝
    s([[141, 158], [142.4, 163], [144, 168.4]], [3.6, 3]);         // 오른쪽 기둥 끝
    s([[46, 160.4], [34, 162.6], [20, 166], [7, 169.6]], [3.4, 3]); // 아랫선 왼쪽 끝까지
    s([[126, 4], [124, 1], [122.4, -2]], [3.6, 2.8]);              // 오른쪽 위 모서리
    s([[4, 14.2], [0, 14.6], [-3, 15]], [3.4, 2.8]);               // 왼쪽 위 모서리
  },
  lamp: (s) => {
    s([[36, 4], [43, -0.5], [50, -1.6], [56, 0], [61, 4]], 4.6);   // 갓 왼쪽 위 겹친 선
    s([[203, 6], [202, 0], [201.4, -4]], [7, 5]);                  // 오른쪽 기둥 선 끝
    s([[226, 3.4], [234, 0.6], [242, -2.4]], [5, 3]);              // 윗선 오른쪽 끝
    s([[127.4, 257], [127.8, 265]], 10); s([[141.6, 257], [142, 265]], 10.4); // 기둥 아래 끝을 조금 더 내려 소파 그림과 겹치게 (얇은 이음새 줄 없앰)
  },
};
(async () => {
  for (const n in JOBS) {
    const [pt, pb, px] = PADS[n] ?? [10, 10, 10], m = await sharp(SRC(n)).metadata(), W = m.width + px * 2, H = m.height + pt + pb, b = brush({ ink: INK });
    JOBS[n]((pts, w) => b.stroke(pts.map(([x, y]) => [x + px, y + pt]), w));
    const add = await sharp(b.svg(W, H, 4), { unlimited: true }).resize(W, H).png().toBuffer();
    const png = await sharp({ create: { width: W, height: H, channels: 4, background: { r: 31, g: 27, b: 24, alpha: 0 } } }).composite([{ input: SRC(n), left: px, top: pt }, { input: add }]).png().toBuffer();
    await sharp(png).toFile(OUT(n + ".png")); await inkWebp(png, OUT(n + ".webp"));
    console.log(n, W, H);
  }
})();
