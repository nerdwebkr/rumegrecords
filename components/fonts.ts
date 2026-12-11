import localFont from "next/font/local";

// 글꼴 파일은 전부 app/fonts/ 에 직접 넣어둠 (구글에서 받아오는 방식은 서버 켤 때 인터넷이 끊기면 기본 글꼴로 바뀌어서)
// 라이선스: Anton·나눔스퀘어라운드·나눔스퀘어 = OFL, Special Elite = Apache 2.0 → 전부 무료·상업용 OK

// 폴라로이드 날짜 글꼴: 타자기 글씨 (숫자·영문만)
// preload: false = 첫 화면에서 미리 받지 않음 (사진 찍을 때만 씀, 2026-11-20 속도 개선)
export const dateFont = localFont({ src: "../app/fonts/SpecialElite.woff2", weight: "400", preload: false });

// 굵고 각진 영문 (Anton) = titleFont.ts
export { titleFont } from "./titleFont";

// 사진 찍기·사진 벽 글꼴: 나눔스퀘어라운드 Bold (둥글지만 반듯한 고딕, 살짝 굵게)
// 한글이 커서 미리 안 받고 쓸 때 받음
export const uiFont = localFont({
  src: "../app/fonts/NanumSquareRoundB.woff2",
  weight: "700",
  preload: false,
});

// 루멕 신문 글꼴 (명조체). 본문(400) = 나눔명조 Regular, 굵은 글씨(800) = 함렛 Black (옛날 신문 중간 제목처럼 시커먼 명조). 둘 다 OFL
// (2026-11-03 굵은 쪽은 나눔명조 ExtraBold였는데 생각보다 얇아서, 사장님이 보여준 87년 동아일보 중간 제목에 가까운 함렛 Black으로)
// 원본은 너무 커서 자주 쓰는 한글 2350자 + KS 기호 + 영문만 남김 → 드문 글자(예: 똠, 햏)는 기본 글꼴로 보임
export const newsFont = localFont({
  src: [
    { path: "../app/fonts/NanumMyeongjoR.woff2", weight: "400" },
    { path: "../app/fonts/HahmletBlack.woff2", weight: "800" },
  ],
  variable: "--f-myeongjo", // 2026-12-05 이달의 술과 바이츠 잡지 기사에서 var(--f-myeongjo) 로 씀
  preload: false,
});

// 루멕 신문 큰 제목 글꼴: 검은고딕 Black Han Sans (옛날 신문 헤드라인 활자 '견출고딕'을 본뜬 글꼴 — 사장님이 보여준 1979년 동아일보 1면 제목처럼). OFL. 한글 2350자 + KS 기호 + 영문만 남김
// (2026-11-03 검은고딕 → Gothic A1 Black → 함렛 SemiBold 명조 → 도현체 → 사장님 "이 글씨체로"(79년 동아일보) → 다시 검은고딕)
// 2026-11-14 지금은 LP장 맨 위 "RUMEG LP"에만 씀 → 영문·숫자만 남긴 가벼운 파일로 (169KB → 7.6KB, LP장 열 때 빨라짐)
// 한글 제목에 다시 쓰려면 src 를 원래 파일 "../app/fonts/BlackHanSans.woff2" 로 되돌리기. 만드는 법 art/font_subset.js
export const headFont = localFont({
  src: "../app/fonts/BlackHanSansLatin.woff2",
  weight: "400",
  preload: false,
});

// 랜딩 마포갈비 창 글꼴 두 개(popFont · hintFont) = landingFont.ts (2026-12-10)

// 루멕 신문 글꼴 (2026-11-10 사장님이 보여준 잡지형 레이아웃 레퍼런스처럼 — 동그란 기하학 고딕, 얇은 선 격자)
// 영문·숫자 = Outfit (가변 굵기, OFL), 한글 = Pretendard Regular·SemiBold (OFL). 둘을 CSS 변수로 만들어 신문 CSS에서 "Outfit → Pretendard" 순서로 씀
// Pretendard 는 한글 2350자 + KS 기호 + 영문만 남김. 신문 열 때만 받음
export const editLatin = localFont({
  src: "../app/fonts/Outfit.woff2",
  weight: "100 900",
  variable: "--f-outfit",
  preload: false,
});
export const editKo = localFont({
  src: [
    { path: "../app/fonts/PretendardRegular.woff2", weight: "400" },
    { path: "../app/fonts/PretendardSemiBold.woff2", weight: "600" },
  ],
  variable: "--f-pretendard",
  preload: false,
});

// 손글씨 글꼴: 나눔손글씨 펜 (Nanum Pen Script, OFL). 직원 소개 능력치 그래프의 축 이름(Gentleman·luck 등)에 씀 (2026-11-20)
// 원본 3.2MB → 영문·숫자·기본 기호만 남김 10KB (art/font_subset.js). 축 이름을 한글로 바꾸면 그 글자도 남겨서 다시 만들어야 함
export const penFont = localFont({
  src: "../app/fonts/NanumPenScriptLatin.woff2",
  weight: "400",
  variable: "--f-pen",
  preload: false,
});

// 사진첩 바탕화면 아이콘 이름 글꼴: 갈무리11 (자글자글한 픽셀 글꼴, 옛 윈도우 바탕화면 글씨처럼 — 2026-12-04 사장님 "지금 너무 깔끔해서"). OFL
// 아이콘 이름 글자만 남긴 파일 (art/font_subset.js desk) — 바탕화면 아이콘 이름을 바꾸면 다시 만들기. 12px 에서 가장 또렷함
export const pixelFont = localFont({ src: "../app/fonts/GalmuriDesk.woff2", weight: "400", preload: false });
