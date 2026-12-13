// ── 루멕 위스키 메뉴 데이터 (BarMenu.tsx 가 씀, 2026-11-20) ──
import { dose } from "./strength"; // INFO 도수 줄 = 점 5개 + 소주 몇 잔 (2026-12-07)
// 메뉴 공통 모양(Poster·Whisky·Category·Menu)도 여기 있음 → 칵테일·와인·맥주(barMenusData.ts)도 같은 모양을 씀
// 메뉴 목록 = 사장님이 준 2026-11 메뉴 (docs/위스키메뉴.md)
// ★ 2026-12-07 사장님이 준 루멕 메뉴판 사진: intro(소개) = 메뉴판 설명 그대로(사장님 말투), price = 메뉴판 가격 (메뉴판에 없는 킬호만 사닉·히비키 하모니는 같은 날 뺌, 사장님 — 사진 원본은 art/whisky/src 에 그대로)
// ★ 같은 날 사장님 "메뉴판 설명대로만, 원래 적었던 건 지워" → 향·맛·여운(TASTE) 비움, 정보 창 INFO = rows 의 도수 줄 하나(점 5개 + 소주 몇 잔, components/strength.ts). 그 전 데이터 = art/backup_whiskyData.beforeDose.ts.txt
//   region·type·abv·cask 는 화면엔 안 나오고 검색에만 씀
// ⚠ (옛) 정보·맛·탑노트는 전부 Claude가 공개된 정보로 쓴 초안 (사장님 선택 "Claude 초안 + 확인 표시")
//   check: true = 사장님 확인 필요 (화면엔 안 나옴). 확인하면 false 로
//   checkNote = 특히 확인할 것 (같은 이름으로 여러 제품이 있는 경우 등)
// 비워 둔 칸("")은 화면에 안 나옴
//
// poster = 포스터 디자인 (Claude가 그린 빈티지 광고 느낌, 브랜드 로고·사진 없음)
//   v: "classic" 크림 종이 + 큰 글씨 / "solid" 단색 바탕 / "label" 검정 + 금테 / "vertical" 세로 글씨 (일본 광고 느낌)
//   img 에 그림 주소를 넣으면 디자인 대신 그 그림이 나옴 (그림 비율 그대로. 만드는 법 art/whisky/posters.js)
//   포스터는 전부 같은 높이(컴퓨터 400px, 폰 340px)로 나란히 → 폭은 포스터 비율 따라 제각각 (그린 포스터 = 3:4)
//   w = 그린 포스터만 폭을 따로 정하고 싶을 때(px)

// v: "blank" = 사진 받기 전 회색 "사진 준비중" 칸 (카페 메뉴, 2026-12-01) · sq = 그 회색 칸을 정사각형으로 (카페 메뉴, 2026-12-03 — 카페 사진이 정사각형이라 줄 맞춤)
export type Poster = { v: "classic" | "solid" | "label" | "vertical" | "blank"; bg: string; fg: string; accent: string; img?: string; w?: number; sq?: boolean };

export type Whisky = {
  id: string;
  name: string;        // 한글 이름 (메뉴 그대로)
  en: string;          // 영문 이름 (포스터 큰 글씨)
  month?: boolean;     // 이달의 위스키
  region: string;      // 지역
  type: string;        // 종류
  abv: string;         // 도수
  cask: string;        // 숙성
  intro: string;       // 한 줄 소개
  top: string[];       // 탑노트 (키워드)
  rows?: [string, string][]; // 정보 창 INFO 줄을 직접 정할 때 (칵테일 재료 등). 없으면 지역·종류·도수·숙성
  price?: number;      // 가격 (원, 숫자만 예: 12000) = 잔 가격. 넣으면 사진 아래·정보 창에 나오고 가격순 정렬에 씀 — 없으면 가격순에서 맨 뒤
  bottle?: number;     // 병 가격 (원). 잔·병 둘 다 있으면 "잔 … · 병 …", 병만 있으면 "병 …" (가격순은 잔 가격, 없으면 병 가격) — 2026-11-27 메뉴판 그대로
  check: boolean;
  checkNote?: string;
  poster: Poster;
};

// note = 탭 안 맨 위에 작게 나오는 안내 (예: 하이볼 "싱글몰트로 변경 +2,000원")
export type Category = { key: string; label: string; en: string; note?: string; items: Whisky[] };

// 메뉴 하나 = 선반 하나 (위스키·칵테일·와인·맥주). slug = 주소 줄 "rumeg.records/slug/…", word = 검정 금테 포스터 맨 위 글씨 ("— WHISKY —")
// note = 그 메뉴 사진들 위 안내 (어느 칩이든) / rec = 전체 칸 "추천순" 맨 앞에 올 술 id 순서 (나머지는 열 때마다 랜덤, 없으면 데이터 순서 그대로)
// unit = 가격 뒤에 붙는 잔 양 (위스키 "45ml" → "18,000원 (45ml)")
export type Menu = { key: string; slug: string; word: string; categories: Category[]; note?: string; rec?: string[]; unit?: string };

// 카테고리 5개 = 서랍 칸막이 (사장님 2026-11-20: 싱글몰트·아일라·버번·재패니즈 + 블렌디드)
export const CATEGORIES: Category[] = [
  {
    key: "single", label: "싱글몰트", en: "SINGLE MALT",
    items: [
      // 순서 = 격자 가로줄 순서 (2026-11-27 사장님 "섞어주고, 아래로 쌓이면 왼쪽"): 윗줄 = 맥캘란 · 글렌그란트 · 발베니 · 탐나불린 · 글렌모렌지, 둘째 줄 맨 왼쪽 = 글렌리벳 — 사람 사진·병 사진 번갈아
      {
        id: "macallan-12", price: 19000, name: "맥캘란 12년", en: "THE MACALLAN 12",
        region: "스코틀랜드 스페이사이드", type: "싱글몰트 스카치", abv: "40%", cask: "셰리 캐스크",
        intro: "한때 발베니 12년과 함께 구하기가 힘들었습니다. 지금은 괜찮아요.",
        top: ["건과일", "생강", "바닐라"],
        rows: [["도수", dose([[50, 40]], "40%")]], check: true, checkNote: "셰리 오크 / 더블 캐스크 중 어느 쪽인지 확인 (숙성 설명이 달라짐)",
        // ⚠ 사장님이 준 맥캘란 사진 (2026-11-27, 원본 art/whisky/src/macallan-12.png, 실제 인물 나옴). 사진 속 병은 레어 캐스크(12년 아님) — 글렌그란트처럼 분위기용. 저작권 + 초상권 → 공개 전 확인
        poster: { v: "label", bg: "#141210", fg: "#c9a85a", accent: "#7a1f1f", img: "/images/whisky/macallan-12.webp" },
      },
      {
        id: "glengrant-arboralis", price: 12000, name: "글렌그란트 아보랄리스", en: "GLEN GRANT ARBORALIS",
        region: "스코틀랜드 스페이사이드", type: "싱글몰트 스카치", abv: "40%", cask: "버번 캐스크 · 셰리 캐스크",
        intro: "금빛 술 이라는 별명을 갖고 있는 싱글몰트입니다. 버터 스카치와 말린 과일 맛이 납니다.",
        top: ["꿀", "청사과", "시트러스"],
        rows: [["도수", dose([[50, 40]], "40%")]], check: true,
        // ⚠ 사장님이 준 글렌그란트 사진 (2026-11-27, 원본 art/whisky/src/glengrant-arboralis.png). 사진 속 병은 30년(AGED 30 YEARS) — 사장님이 알고 분위기용으로 쓰기로. 상표·남의 사진 → 공개 전 확인
        poster: { v: "classic", bg: "#efe6d2", fg: "#1d1a16", accent: "#3d6b4f", img: "/images/whisky/glengrant-arboralis.webp" },
      },
      {
        id: "balvenie-12", price: 22000, name: "발베니 12년", en: "THE BALVENIE 12",
        region: "스코틀랜드 스페이사이드", type: "싱글몰트 스카치", abv: "40%", cask: "버번 캐스크 숙성 후 셰리 캐스크 마무리 (더블우드)",
        intro: "아시다시피 유명합니다. 부드러운 꿀을 마시는것 같아요.",
        top: ["꿀", "바닐라", "시나몬"],
        rows: [["도수", dose([[50, 40]], "40%")]], check: true, checkNote: "더블우드(DoubleWood) 12년이 맞는지 확인",
        // ⚠ 사장님이 준 발베니 사진 (2026-11-27, 원본 art/whisky/src/balvenie-12.png). 병 = 12년 더블우드. 광고 모델이 아닌 다른 바 직원으로 보이는 실제 인물 → 초상권·저작권 공개 전 확인
        poster: { v: "classic", bg: "#ece3cf", fg: "#1d1a16", accent: "#2f4a7a", img: "/images/whisky/balvenie-12.webp" },
      },
      {
        id: "tamnavulin-sherry", price: 15000, name: "탐나불린 셰리 캐스크", en: "TAMNAVULIN SHERRY CASK",
        region: "스코틀랜드 스페이사이드", type: "싱글몰트 스카치", abv: "40%", cask: "아메리칸 오크 숙성 후 올로로소 셰리 캐스크 마무리",
        intro: "셰리 입문용으로 아주 좋습니다. 과일 케이크를 떠올리면 이해하시기 쉬울 거예요.",
        top: ["셰리", "토피", "건포도"],
        rows: [["도수", dose([[50, 40]], "40%")]], check: true,
        // ⚠ 사장님이 준 탐나불린 셰리 캐스크 병 사진 (2026-11-21, 원본 art/whisky/src/tamnavulin-sherry.png). 상표·남의 사진 → 공개 전 확인
        poster: { v: "solid", bg: "#5b1a22", fg: "#f1e4cf", accent: "#d9a85b", img: "/images/whisky/tamnavulin-sherry.webp" },
      },
      {
        id: "glenmorangie-12", price: 17000, name: "글렌모렌지 12년", en: "GLENMORANGIE 12",
        region: "스코틀랜드 하이랜드", type: "싱글몰트 스카치", abv: "", cask: "",
        intro: "잘 익은 복숭아와 시트러스로 시작해서 바닐라로 마무리됩니다.",
        top: ["오렌지 껍질", "바닐라", "꿀"],
        rows: [["도수", dose([[50, 40]], "40%")]], check: true, checkNote: "글렌모렌지 12년은 제품이 여러 가지(라산타 등)라 가게 병 이름 확인 → 도수·숙성 채우기",
        // ⚠ 사장님이 준 실제 글렌모렌지 광고 사진 (2026-11-21, 원본 art/whisky/src/glenmorangie-12.png, 작은 사진). 광고 저작권 + 실제 인물 초상권 → 공개 전 확인
        poster: { v: "classic", bg: "#f2e9d6", fg: "#1d1a16", accent: "#d06a1f", img: "/images/whisky/glenmorangie-12.webp" },
      },
      {
        id: "glenlivet-12", price: 19000, name: "글렌리벳 12년", en: "THE GLENLIVET 12",
        region: "스코틀랜드 스페이사이드", type: "싱글몰트 스카치", abv: "40%", cask: "아메리칸 오크 · 유러피안 오크",
        intro: "잔잔한 파인애플향이 나기로 유명합니다. 적당한 프루티함과 달콤함을 보여줍니다.",
        top: ["열대과일", "꿀", "꽃"],
        rows: [["도수", dose([[50, 40]], "40%")]], check: true,
        // ⚠ 사장님이 준 글렌리벳 12년 광고 사진 (2026-11-27, 원본 art/whisky/src/glenlivet-12.png, 실제 인물 나옴). 광고 저작권 + 초상권 → 공개 전 확인
        poster: { v: "solid", bg: "#1f4a3a", fg: "#f1ead8", accent: "#d8c27a", img: "/images/whisky/glenlivet-12.webp" },
      },
    ],
  },
  {
    key: "islay", label: "아일라 · 섬", en: "ISLAY & ISLANDS",
    items: [
      {
        id: "talisker-10", price: 17000, name: "탈리스커 10년", en: "TALISKER 10",
        region: "스코틀랜드 스카이섬", type: "싱글몰트 스카치", abv: "45.8%", cask: "",
        intro: "이름부터 강렬하고 야만적입니다. 탄산수와 함께 하이볼로 마시면 최고의 조합을 보여줍니다.",
        top: ["후추", "바다 소금", "스모크"],
        rows: [["도수", dose([[50, 45.8]], "45.8%")]], check: true,
        // 사장님이 준 탈리스커 증류소 건물 사진 (2026-11-21, 원본 art/whisky/src/talisker-10.png). 사람 없음, 찍은 사람(출처) 모름 → 공개 전 확인
        poster: { v: "solid", bg: "#1d2b3a", fg: "#e9e4d6", accent: "#c8a25a", img: "/images/whisky/talisker-10.webp" },
      },
      {
        id: "ardbeg-10", price: 20000, name: "아드벡 10년", en: "ARDBEG TEN",
        region: "스코틀랜드 아일라", type: "싱글몰트 스카치", abv: "46%", cask: "버번 캐스크",
        intro: "라프로익과 아드벡중 고민했습니다. 강렬한 피트에 달콤한 과일과 플로럴한 풍미가 숨겨져 있습니다.",
        top: ["피트 스모크", "라임", "바닐라"],
        rows: [["도수", dose([[50, 46]], "46%")]], check: true,
        // ⚠ 사장님이 준 아드벡 사진 (2026-11-21, 원본 art/whisky/src/ardbeg-10.png, 아주 작은 사진 236×354). 상표 + 실제 인물 초상권 → 공개 전 확인
        poster: { v: "solid", bg: "#20362b", fg: "#e6efe3", accent: "#9fbf6a", img: "/images/whisky/ardbeg-10.webp" },
      },
      {
        id: "lagavulin-16", price: 30000, name: "라가불린 16년", en: "LAGAVULIN 16",
        region: "스코틀랜드 아일라", type: "싱글몰트 스카치", abv: "43%", cask: "",
        intro: "제가 첫 위스키를 이걸로 배우고는 다른게 시시해졌습니다. 저는 생일때마다 이걸 마셔요.",
        top: ["피트", "셰리", "요오드"],
        rows: [["도수", dose([[50, 43]], "43%")]], check: true,
        // ⚠ 사장님이 준 실제 라가불린 광고 사진 (2026-11-21, 원본 art/whisky/src/lagavulin-16.png). 광고 저작권 + 실제 인물 초상권 → 공개 전 확인
        poster: { v: "label", bg: "#1a1512", fg: "#d2b073", accent: "#5a2a18", img: "/images/whisky/lagavulin-16.webp" },
      },
      {
        // 2026-12-07 메뉴판 = 부나하벤 스튜라더 (그 전 12년). id·사진 파일 이름은 그대로 bunnahabhain-12
        id: "bunnahabhain-12", price: 19000, name: "부나하벤 스튜라더", en: "BUNNAHABHAIN STIUIREADAIR",
        region: "스코틀랜드 아일라", type: "싱글몰트 스카치", abv: "46.3%", cask: "퍼스트 필 셰리 캐스크 · 리필 캐스크",
        intro: "바다에서 일하는 조타수라는 별칭답게 바다 내음과 말린 과일향이 조화를 이루는 제품입니다. 무슨 조화인지 이해하기 어렵다면 바닷가에서 과일 마시는거라 생각하시면 좋습니다.",
        top: ["견과", "캐러멜", "바다 소금"],
        rows: [["도수", dose([[50, 46.3]], "46.3%")]], check: true,
        // ⚠ 사장님이 준 부나하벤 라벨 그림 (2026-11-27, 원본 art/whisky/src/bunnahabhain-12.png, 아래 흰 여백 잘라냄). 옛 라벨이라 12년 표시 없음. 상표 → 공개 전 확인
        poster: { v: "classic", bg: "#e9e3d3", fg: "#14202a", accent: "#2d6a73", img: "/images/whisky/bunnahabhain-12.webp" },
      },
    ],
  },
  {
    key: "bourbon", label: "버번", en: "BOURBON",
    items: [
      {
        id: "makers-mark", price: 11000, name: "메이커스 마크", en: "MAKER'S MARK",
        region: "미국 켄터키", type: "켄터키 스트레이트 버번", abv: "45%", cask: "새 아메리칸 오크 통 (속을 태운 통)",
        intro: "아시죠 그 뚜껑 빨간거.",
        top: ["캐러멜", "바닐라", "밀"],
        rows: [["도수", dose([[50, 45]], "45%")]], check: true,
        // ⚠ 사장님이 준 실제 메이커스 마크 광고 사진 (2026-11-21, 원본 art/whisky/src/makers-mark.png, 가로로 긴 그림). 광고 저작권 + 실제 인물 초상권 → 공개 전 확인
        poster: { v: "solid", bg: "#8e1b1b", fg: "#f6ead4", accent: "#f0c35a", img: "/images/whisky/makers-mark.webp" },
      },
      {
        id: "woodford-reserve", price: 17000, name: "우드포드 리저브", en: "WOODFORD RESERVE",
        region: "미국 켄터키", type: "켄터키 스트레이트 버번", abv: "", cask: "새 아메리칸 오크 통 (속을 태운 통)",
        intro: "줄여서 우포리에서는 200가지 이상의 풍미가 난다고 합니다. 드시면서 한번 세어보세요.",
        top: ["건과일", "바닐라", "토피"],
        rows: [["도수", dose([[50, 43.2]], "43.2%")]], check: true, checkNote: "도수가 나라마다 43.2% / 45.2% 로 달라서 가게 병 확인",
        // ⚠ 사장님이 준 우드포드 리저브 행사 배너 사진 (2026-11-21, 원본 art/whisky/src/woodford-reserve.png, 작은 사진). 광고 저작권 + 실제 인물 초상권 → 공개 전 확인
        poster: { v: "classic", bg: "#efe2c8", fg: "#2a1a10", accent: "#7a3b16", img: "/images/whisky/woodford-reserve.webp" },
      },
      {
        id: "wildturkey-rarebreed", price: 20000, name: "와일드터키 레어브리드", en: "WILD TURKEY RARE BREED",
        region: "미국 켄터키", type: "켄터키 스트레이트 버번 (배럴 프루프)", abv: "약 58% (배치마다 다름)", cask: "",
        intro: "그냥 와일드터키가 아닌 와일드터키 레어브리드입니다. 벤츠 amg 같은거라고 생각하시면 됩니다.",
        top: ["바닐라", "캐러멜", "호밀 스파이스"],
        rows: [["도수", dose([[50, 58.4]], "약 58%")]], check: true,
        // 사장님이 준 야생 칠면조 사진 (2026-11-21, 원본 art/whisky/src/wildturkey-rarebreed.png). 사람·상표 없음, 출처(찍은 사람) 모름 → 공개 전 확인
        poster: { v: "solid", bg: "#b8862f", fg: "#1c140b", accent: "#5a1e12", img: "/images/whisky/wildturkey-rarebreed.webp" },
      },
    ],
  },
  {
    key: "japanese", label: "재패니즈", en: "JAPANESE",
    items: [
      {
        id: "suntory-old", price: 17000, name: "산토리 올드", en: "SUNTORY OLD", month: true, // 2026-12-05 이달의 위스키 (그 전 = 킬호만 사닉)
        region: "일본", type: "블렌디드 재패니즈 위스키", abv: "43%", cask: "",
        intro: "일본에서 오랫동안 사랑받아온 위스키로 흔히 하이볼로 마시는 산토리 가쿠 위스키의 한 단계 윗버전입니다. 가쿠보다 조금 더 부드럽고 달큰해서 잔으로 천천히 마시기 좋습니다.",
        top: ["건과일", "꿀", "부드러움"],
        rows: [["도수", dose([[50, 43]], "43%")]], check: true,
        // ⚠ 사장님이 준 실제 산토리 올드 광고 포스터 (2026-11-20, 원본 art/whisky/src/suntory-old.png).
        //   광고 저작권 + 포스터 속 실제 인물 초상권 → 공개 전 사용해도 되는지 확인. 빼려면 img 줄만 지우면 그린 포스터로 돌아감
        poster: { v: "vertical", bg: "#c8102e", fg: "#fff7ee", accent: "#1a1a1a", img: "/images/whisky/suntory-old.webp" },
      },
      {
        id: "yamazaki", price: 32000, name: "야마자키", en: "YAMAZAKI DISTILLER'S RESERVE", // 2026-12-07 메뉴판 = 디스틸러스 리저브
        region: "일본 오사카", type: "싱글몰트 재패니즈 위스키", abv: "43%", cask: "",
        intro: "일본 최초의 싱글몰트 증류소인 야마자키의 위스키입니다. 붉은 과일 같은 달콤한 향과 은은한 오크 향이 좋습니다. 구하기 힘들었습니다.",
        top: ["붉은 과일", "미즈나라", "꿀"],
        rows: [["도수", dose([[50, 43]], "43%")]], check: true,
        // ⚠ 사장님이 준 실제 야마자키 12년 광고 (2026-11-20, 원본 art/whisky/src/yamazaki.png). 광고 저작권 + 실제 인물 초상권 → 공개 전 확인
        // (그린 포스터 동그라미는 빨강이면 일장기처럼 보여서 호박색)
        poster: { v: "vertical", bg: "#f1ebe0", fg: "#1a1a1a", accent: "#c27a2c", img: "/images/whisky/yamazaki.webp" },
      },
    ],
  },
  {
    key: "blended", label: "블렌디드", en: "BLENDED", // 순서: 몽키숄더 맨 앞 (2026-11-21 사장님)
    items: [
      {
        id: "monkey-shoulder", price: 13000, name: "몽키숄더", en: "MONKEY SHOULDER",
        region: "스코틀랜드 스페이사이드", type: "블렌디드 몰트 스카치", abv: "40%", cask: "",
        intro: "증류소의 몰트를 뒤집는 사람을 몰트맨이라 하는데, 오랜 노동으로 어깨가 처지는걸(제가 그렇습니다) 몽키 숄더라고 한다고 합니다. 어원과는 다르게 달달합니다.",
        top: ["바닐라", "꿀", "오렌지"],
        rows: [["도수", dose([[50, 40]], "40%")]], check: true,
        // ⚠ 사장님이 준 원숭이 안은 사람 사진 (2026-11-21, 원본 art/whisky/src/monkey-shoulder.png). 출처 모름 + 실제 인물 초상권 → 공개 전 확인
        poster: { v: "solid", bg: "#c4621d", fg: "#1a1410", accent: "#f3e3c3", img: "/images/whisky/monkey-shoulder.webp" },
      },
      {
        id: "johnniewalker-black", price: 12000, name: "조니워커 블랙", en: "JOHNNIE WALKER BLACK",
        region: "스코틀랜드", type: "블렌디드 스카치 (12년)", abv: "40%", cask: "",
        intro: "사실 위스키에서 이만한게 있을까요?",
        top: ["스모크", "건과일", "바닐라"],
        rows: [["도수", dose([[50, 40]], "40%")]], check: true,
        // ⚠ 사장님이 준 실제 조니워커 블랙 광고 사진 = 흑백 사진 (2026-11-21, 다른 사진으로 바꿨다가 사장님 요청으로 다시 이걸로. 원본 art/whisky/src/johnniewalker-black.png, 컬러 사진은 art/whisky/old/johnniewalker-black_v2.png). 광고 저작권 + 실제 인물 초상권 → 공개 전 확인
        poster: { v: "label", bg: "#0f0f0f", fg: "#d4b26a", accent: "#2a2a2a", img: "/images/whisky/johnniewalker-black.webp" },
      },
      {
        id: "dewars-12", price: 12000, name: "듀어스 12년", en: "DEWAR'S 12",
        region: "스코틀랜드", type: "블렌디드 스카치", abv: "40%", cask: "섞은 뒤 다시 통에서 숙성 (더블 에이지드)",
        intro: "조니워커 블랙에서 피트를 빼고 달콤함을 더했습니다. 좀 더 부드럽습니다.",
        top: ["꿀", "토피", "바닐라"],
        rows: [["도수", dose([[50, 40]], "40%")]], check: true,
        // ⚠ 사장님이 준 실제 듀어스 12년 광고 사진 (2026-11-21, 원본 art/whisky/src/dewars-12.png, 작은 그림이라 폰에선 살짝 흐릴 수 있음). 광고 저작권 + 실제 인물 초상권 → 공개 전 확인
        poster: { v: "classic", bg: "#f0e6d0", fg: "#1d1a16", accent: "#a3201d", img: "/images/whisky/dewars-12.webp" },
      },
    ],
  },
  {
    // 2026-12-07 메뉴판 "Cognac (Glass)" → 처음엔 와인 메뉴에 넣었다가 같은 날 사장님 "위스키 카테고리에 넣어줘" → 위스키 메뉴 맨 끝 칸
    //   사진 없음 → 회색 "사진 준비중" 칸. 맛 질문지(위스키) 추천엔 안 나옴(taste 없음), 지구본에도 없음
    key: "cognac", label: "코냑", en: "COGNAC",
    items: [
      {
        id: "hennessy-vsop", price: 18000, name: "헤네시 V.S.O.P", en: "HENNESSY V.S.O.P",
        region: "프랑스 코냑", type: "코냑 (브랜디)", abv: "", cask: "오크통",
        intro: "포도주를 증류해 오크통에 오랜 시간 숙성시킨 프랑스 코냑입니다. 바닐라와 오크, 은은한 카라멜 향이 부드럽게 이어지고, 목 넘김은 생각보다 편안합니다. 급하게 마시면 술이고, 천천히 마시면 헤네시입니다.",
        top: ["바닐라", "오크", "카라멜"],
        rows: [["도수", dose([[50, 40]], "40%")]], check: true,
        poster: { v: "label", bg: "#17110d", fg: "#c9a85a", accent: "#5a2a18", img: "/images/whisky/hennessy-vsop.webp?v=1" }, // 사진 = 2026-12-13 사장님 (병 옆 고양이 사진, 원본 art/whisky/src/hennessy-vsop.png)
      },
    ],
  },
];

// note: 2026-11-27 사장님 — 하이볼 칸에 있던 "싱글몰트 위스키도 하이볼로…" 안내를 위스키 메뉴로 옮김
// rec: 2026-11-27 사장님 추천순 → 2026-12-02 사장님 "아드벡과 몽키숄더 위치 바꿔줘" (몽키숄더 / 우드포드 리저브 / 조니워커 블랙 / 아드벡 / 탈리스커 / 발베니 / 와일드 터키, 이후 랜덤)
export const WHISKY_MENU: Menu = {
  key: "whisky", slug: "whisky", word: "WHISKY", categories: CATEGORIES, note: "*하이볼로 바꿀 수 있어요 (+2,000원)",
  unit: "50ml", // 2026-11-27 사장님: 위스키는 병 가격 빼고 잔 가격 + 잔 양 → 2026-12-07 메뉴판 "50ml 정도" (그 전 45ml)
  rec: ["monkey-shoulder", "woodford-reserve", "johnniewalker-black", "ardbeg-10", "talisker-10", "balvenie-12", "wildturkey-rarebreed"],
};
