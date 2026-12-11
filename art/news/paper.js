// 루멕 신문 종이 배경 = 진짜 낡은 종이 사진을 회색 신문지 색으로 바꾼 것 → public/images/news/paper.webp
// 원본 art/news/old_paper7_src.jpg (2732×3500) = 위키미디어 공용 "Old paper7.jpg" (Public domain, 출처 The Digital Yard Sale) → 상업용 OK
// (2026-11-03 사장님 "Claude가 그린 종이는 AI 티 나고 너무 깨끗해" → 진짜 종이 사진으로.
//  이어서 "회색 배경이 더 어울린다"(The Derry News 소품 사진) → 그 사진은 글씨에 덮여 종이를 못 뽑아서, 그 사진 여백 색을 재서 이 종이를 그 색으로 바꿈)
// 하는 일: 밝기 얼룩·접힌 자국은 그대로 두고 → 색만 연한 회색(TARGET)으로 → 원래 누런 얼룩은 아주 살짝만 남김(WARM) → 줄여 webp 저장
// 실행: 프로젝트 폴더에서 node art/news/paper.js
const sharp = require("sharp");

const TARGET = [217, 216, 212]; // Derry News 사진 여백 종이 색(205,204,200)보다 조금 밝게 (2026-11-03 사장님 "조금만 더 밝게")
const CONTRAST = 1.0;           // 얼룩 진하기 (1 = 원래 사진 그대로, 크면 얼룩이 더 진해짐)
const WARM = 0.18;              // 원래 누런 얼룩을 얼마나 남길지 (0 = 완전 회색)
// 회색으로 바꿀지: true = 위 TARGET 회색 (지금. 2026-11-03 갈색으로 돌렸다가 "다시 회색으로"), false = 원래 사진의 갈색 톤 그대로
const GREY = true;

(async () => {
  if (!GREY) { // 원래 색 그대로 줄여서 저장
    const res = await sharp("art/news/old_paper7_src.jpg").resize(1400).webp({ quality: 80 }).toFile("public/images/news/paper.webp");
    return console.log("ok (갈색 그대로)", res.width, res.height, Math.round(res.size / 1024) + "KB");
  }
  const { data, info } = await sharp("art/news/old_paper7_src.jpg")
    .resize(1400).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const N = info.width * info.height;

  // 원래 사진 평균 밝기·평균 누런 정도 (빨강-파랑 차이)
  let mL = 0, mW = 0;
  for (let i = 0; i < N; i++) {
    const [r, g, b] = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
    mL += 0.3 * r + 0.59 * g + 0.11 * b; mW += r - b;
  }
  mL /= N; mW /= N;

  const out = Buffer.alloc(N * 3);
  for (let i = 0; i < N; i++) {
    const [r, g, b] = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
    const d = (0.3 * r + 0.59 * g + 0.11 * b - mL) * CONTRAST; // 이 칸이 평균보다 얼마나 밝은지/어두운지
    const w = (r - b - mW) * WARM;                                // 평균보다 더 누런 곳(얼룩)만 살짝 따뜻하게
    out[i * 3] = clamp(TARGET[0] + d + w / 2);
    out[i * 3 + 1] = clamp(TARGET[1] + d);
    out[i * 3 + 2] = clamp(TARGET[2] + d - w / 2);
  }

  const res = await sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } })
    .webp({ quality: 80 })
    .toFile("public/images/news/paper.webp");
  console.log("ok", res.width, res.height, Math.round(res.size / 1024) + "KB");
})();

function clamp(v) { return Math.max(0, Math.min(255, Math.round(v))); }
