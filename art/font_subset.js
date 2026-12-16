// 글꼴에서 영문·숫자만 남겨 가볍게 만들기 (2026-11-14, LP장 "RUMEG LP" 글꼴 BlackHanSans 169KB → 7.6KB)
// 프로젝트엔 필요한 도구(subset-font)가 없어서, 쓸 때만 다른 빈 폴더에서:
//   npm i subset-font@2  →  node font_subset.js 원본.woff2 결과.woff2
// 남길 글자를 바꾸려면 아래 text 를 고치기
// 번호 목록 글꼴(프리텐다드): node font_subset.js app/fonts/PretendardSemiBold.woff2 app/fonts/PretendardList.woff2 list
// 랜딩 마포갈비 창 제목(검은고딕, 2026-11-27): node font_subset.js app/fonts/BlackHanSans.woff2 app/fonts/BlackHanSansPop.woff2 pop
// 랜딩 마포갈비 창 가운데 "왔니?"(나눔스퀘어 Bold, 2026-12-10): node font_subset.js art/fonts/NanumSquareB.woff2 app/fonts/NanumSquareSay.woff2 say
// 술 메뉴·이달의 기사 글꼴(프리텐다드, 2026-11-29 최적화): 사이트에서 실제로 쓰는 한글만 남김 (components 의 .ts·.tsx·.json + public/data 를 읽어서 자동으로 모음)
//   node font_subset.js art/fonts/PretendardRegular_2350.woff2 app/fonts/PretendardRegular.woff2 used
//   node font_subset.js art/fonts/PretendardSemiBold_2350.woff2 app/fonts/PretendardSemiBold.woff2 used
//   node font_subset.js art/fonts/NanumMyeongjoR_2350.woff2 app/fonts/NanumMyeongjoR.woff2 used   (나눔명조, 2026-12-17 370 → 175KB)
//   ⚠ 술 메뉴·기사 글(whiskyData·barMenusData·monthData 등)에 새 한글을 쓰면 이 세 줄 다시 (안 하면 그 글자만 기본 글꼴로 보임)
// 사진첩 바탕화면 아이콘 이름 글꼴(갈무리11 = 자글자글한 픽셀 글꼴, OFL 무료·상업용 OK, 원본 + 라이선스 = art/fonts/Galmuri*, 2026-12-04):
//   node font_subset.js art/fonts/Galmuri11.woff2 app/fonts/GalmuriDesk.woff2 desk   (PhotoFolders.tsx DESK 이름을 바꾸면 아래 DESK 글자도 고치고 다시)
const subsetFont = require("subset-font"); const fs = require("fs");
(async () => {
  const src = fs.readFileSync(process.argv[2]);
  // 영문 대문자·소문자·숫자·기본 기호만 남김 (지금은 "RUMEG LP"만 쓰지만 나중에 영문 몇 자 바꿔도 되게)
  const text = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,-·&'!?";
  const LIST = "소파편지액자옷LP장랜턴술선반직원메뉴DJ부스선물상자 0123456789.,·&필름사진모음첩음식커피가게게임의문수첩손님들폴더쇼핑몰RumegShop준비중루멕에는어떤있을까?라디오를재생해보세요누군가숨겨플레이리스트될지도정보이트판매유튜브벤그고조명성시테블료와저과바츠호기엔한링크작업대공간터곳습니다"; // + 라운지 "이스터에그" · "곳곳의 사물에 숨어있습니다."(2026-12-05) + 번호 목록(objs.ts ITEMS)에 쓰는 글자 + 직원 창 사진 아래 "1호기"(2026-12-04) + 조명 설명 "숨겨진 라디오엔 수상한 링크가.."(2026-12-04) + "작업대" · "수상한 작업공간"(2026-12-04, 원본 = art/fonts/PretendardSemiBold_2350.woff2)
  const POP = "마포갈비아주머니의분노 !?"; // 랜딩 마포갈비 창 제목 글자 (LandingRide.tsx) — 2026-12-01 최적화: 바 선물 상자 쿠폰이 없어져서 "직원특별선물쿠폰" 뺌
  const SAY = "왔니?"; // 랜딩 마포갈비 창 가운데 글자 (LandingRide.tsx)
  // used = 프로젝트에서 쓰는 한글 전부 + 영문·숫자·기호 (이 파일 위치 기준으로 프로젝트 폴더를 찾음)
  const used = () => { const path = require("path"), root = path.join(__dirname, ".."), set = new Set(text + "~…·“”‘’「」『』()[]%+=/:;※★☆♪→←↑↓○●□■△▲▽▼◆◇—–₩");
    const add = (p) => { if (!fs.statSync(p).isFile()) return; for (const ch of fs.readFileSync(p, "utf8")) if (/[가-힣ㄱ-ㆎ]/.test(ch)) set.add(ch); };
    for (const d of ["components", "public/data", "app"]) for (const f of fs.readdirSync(path.join(root, d), { recursive: true })) if (/.(tsx?|json)$/.test(f)) add(path.join(root, d, f));
    return [...set].join(""); };
  const DESK = "사진그림판카메라"; // 사진첩 바탕화면 아이콘 이름 (PhotoFolders.tsx DESK) — 영문·숫자는 text 로 같이 들어감
  const mode = process.argv[4];
  const out = await subsetFont(src, mode === "list" ? LIST : mode === "pop" ? POP : mode === "say" ? SAY : mode === "desk" ? DESK + text : mode === "used" ? used() : text, { targetFormat: "woff2" });
  fs.writeFileSync(process.argv[3], out); console.log(src.length, "->", out.length);
})();
