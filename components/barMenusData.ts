// ── 루멕 칵테일·하이볼 / 와인 / 맥주 메뉴 데이터 (BarMenu.tsx 가 씀, 2026-11-20) ──
// 메뉴 목록 = 사장님이 준 2026-11 메뉴 (docs/바메뉴.md). 모양(Menu·Category·Whisky)은 whiskyData.ts 와 같음
// ★ 2026-12-07 사장님 "메뉴판 설명대로만, 원래 적었던 건 지워 / INFO 재료 빼고 도수" → rows = 도수 줄 하나(점 5개 + 소주 몇 잔 = components/strength.ts dose, 술 양은 사장님 레시피), 병 와인은 점 없이 "14% · 750ml", 향·맛·여운 비움, 멤버 칵테일 소개 = 메뉴판 영문 재료 줄. 그 전 데이터 = art/backup_barMenusData.beforeDose.ts.txt
// (옛) rows = 정보 창 INFO 줄: 재료·토핑·특징은 사장님이 준 내용 그대로
// ⚠ intro(소개)는 받은 재료·특징을 문장으로만 옮긴 것, top(키워드)은 Claude가 재료 보고 붙인 초안 → check: true (화면엔 안 나옴)
//   와인 산지·품종·맛·이야기는 2026-11-27 사장님 부탁으로 Claude가 공개 자료(판매처·와인 안내 사이트)를 찾아 채움 → checkNote 확인. 맥주 나라·종류·도수는 Claude가 공개 정보로 채움 → 확인
// 영문 이름(en)은 포스터 큰 글씨용. 사람 이름 칵테일(김명진·이수민·이동준)은 메뉴판 영문 그대로 (2026-12-07)
// 포스터 = Claude가 그린 디자인 (whiskyData.ts 맨 위 설명 참고). 그림 주면 poster.img
// ★ 2026-12-07 사장님이 준 루멕 메뉴판 사진(12장)으로: intro = 메뉴판 설명 그대로(사장님 말투) · price/bottle = 메뉴판 가격
//   메뉴판에 있는데 사이트에 없던 것 새로 넣음 = 이동준(멤버스 시그니처) · 뱅쇼 · 단티 모스카토 스푸만테 · 헤네시 V.S.O.P(코냑) · 잠봉과 아미카 칩 · 빵과 베이컨 (빵과 베이컨 사진 = 2026-12-13)
import type { Menu, Poster, Whisky } from "./whiskyData";
import { dose } from "./strength"; // INFO 도수 줄 = 점 5개 + 소주 몇 잔 (2026-12-07)

// 사진 받기 전 회색 빈칸 (술 메뉴 = 3:4)
const GRAY: Poster = { v: "blank", bg: "#dcd7ce", fg: "#8f887d", accent: "" };


// 칵테일·와인 한 잔 (위스키 칸 중 지역·도수·숙성·향/맛/여운은 비워 둠)
function drink(d: Pick<Whisky, "id" | "name" | "en" | "type" | "intro" | "top" | "rows" | "poster"> & Partial<Pick<Whisky, "price" | "bottle">> & { checkNote?: string }): Whisky {
  return { region: "", abv: "", cask: "", check: true, ...d };
}

export const COCKTAIL_MENU: Menu = {
  key: "cocktail", slug: "cocktail", word: "COCKTAIL",
  // 2026-11-27 사장님 추천순 (김명진 / 이수민 / 에스프레소 마티니 / 헨드릭스 진토닉 / 외로운 사람들 / 도모다찌, 이후 랜덤)
  // 2026-12-07 사장님 "이동준을 이수민 옆으로" → 이수민 다음에 이동준
  rec: ["kim-myungjin", "lee-sumin", "lee-dongjun", "espresso-martini", "hendricks-tonic", "lonely-people", "tomodachi"],
  categories: [
    {
      key: "signature", label: "시그니처", en: "SIGNATURE",
      items: [
        drink({
          id: "lonely-people", price: 18000, name: "외로운 사람들", en: "LONELY PEOPLE", type: "시그니처 칵테일",
          intro: "루멕의 원래 이름은 외로운 사람들이었습니다. 다만 주변인들의 격렬한 반대에 부딪혀 이를 철회하게 되었는데요, 그래서 시그니처 칵테일 이름으로 넣게 되었습니다. 꼬냑과 디사론노가 들어가며 바에 오셔서 '바텐더, 여기 쓸쓸함 한잔 주시오' 라는 말과 잘 어울리는 칵테일 입니다. 물론 메뉴 이름 대신 제게 직접 쓸쓸함 한잔 달라고 말하셔도 됩니다.",
          top: ["아몬드", "코냑", "스모크"],
          rows: [["도수", dose([[45, 40], [15, 28]])]],
          // ⚠ 사장님이 준 밈 사진 (2026-11-27, 원본 art/whisky/src/lonely-people.png, 샤워기 아래 멍한 남자 — 실제 인물, 웃통 벗음, 320px 라 작아서 흐림). 초상권·저작권 → 공개 전 확인
          poster: { v: "label", bg: "#141210", fg: "#d2b073", accent: "#6b2a1c", img: "/images/whisky/lonely-people.webp" },
        }),
        drink({
          id: "tomodachi", price: 13000, name: "도모다찌", en: "TOMODACHI", type: "시그니처 칵테일",
          intro: "Anri의 Heaven beach 앨범을 들으며 만들게 된 칵테일 입니다. 친구(도모다찌)와 함께 대화하며 가볍게 하루를 보낼 수 있는 그런 칵테일을 만들고 싶었습니다. 만약 혼자 오셨다면 저희가 친구가 되어드릴 수 있으니 부담없이 편하게 주문해주세요.",
          top: ["유자", "진저", "청량함"],
          rows: [["도수", dose([[45, 37.5]])]],
          // ⚠ 사장님이 준 밈 사진 (2026-11-27, 원본 art/whisky/src/tomodachi.png, 손가락 모양 하는 여러 사람 — 실제 인물들, 배우 샤이아 라보프로 보임). 초상권·저작권 → 공개 전 확인
          poster: { v: "solid", bg: "#e2b33a", fg: "#1c160c", accent: "#1c160c", img: "/images/whisky/tomodachi.webp" },
        }),
        drink({
          id: "espresso-martini", price: 15000, name: "에스프레소 마티니", en: "ESPRESSO MARTINI", type: "시그니처 칵테일",
          intro: "영국의 바텐더 딕 브래드셀이 1980년대 말에 고안한 칵테일로, 그가 일하던 바에 한 젊은 모델 손님이 \"저를 깨워주고, 조져주는(Wake me up, Fuck me up) 음료 하나 주세요\" 라는 주문에 선보인 칵테일 이라고 합니다. 루멕 스타일로 변형시켰습니다. 참고로 드셔본 손님분들께서는 인생 최고의 에스프레소 마티니라고 하는데, 저는 그렇게까지 생각하진 않습니다.",
          top: ["에스프레소", "초콜릿", "커피"],
          rows: [["도수", dose([[45, 40]])]],
          // ⚠ 사장님이 준 밈 사진 (2026-11-27, 원본 art/whisky/src/espresso-martini.png, "can’t wait to dive in" 바다로 뛰어드는 남자). 저작권 → 공개 전 확인
          poster: { v: "classic", bg: "#efe4d0", fg: "#22160f", accent: "#5a3420", img: "/images/whisky/espresso-martini.webp" },
        }),
        drink({
          id: "kim-myungjin", price: 15000, name: "김명진", en: "KIM MYUNGJIN", type: "시그니처 칵테일",
          intro: "Baileys, Hoji Tea Cream, Milk", // 메뉴판 그대로 (2026-12-07 사장님 "사진 설명대로만")
          top: ["베일리스", "호지차", "크림"],
          rows: [["도수", dose([[45, 17]])]], // 2026-12-07 메뉴판 (그 전 "베일리스 밀크 · 호지 크림")
          // 사장님이 준 사진 (2026-11-27, 원본 art/whisky/src/kim-myungjin.png): 책장 앞에서 책 들고 브이 하는 사람 (이름의 주인공으로 보임 — 본인 동의 확인)
          poster: { v: "solid", bg: "#7a5a3e", fg: "#f4ead9", accent: "#f4ead9", img: "/images/whisky/kim-myungjin.webp?v=1" }, // 2026-12-14 위 책장 20% · 아래 7% 잘라서 이수민·이동준보다 조금 낮게 (art/whisky/posters.js CROP), 같은 이름이라 ?v=1
        }),
        drink({
          id: "lee-sumin", price: 15000, name: "이수민", en: "LEE SUMIN", type: "시그니처 칵테일",
          intro: "Maker's Mark, Peachtree, Sparkling Water",
          top: ["복숭아", "버번", "로즈마리"],
          rows: [["도수", dose([[20, 45], [30, 20]])]], // 2026-12-07 메뉴판에 탄산수 → 더함
          // 사장님이 준 사진 (2026-11-27, 원본 art/whisky/src/lee-sumin.png): 루멕 카운터 앞에서 LP 든 사람 (이름의 주인공으로 보임 — 본인 동의 확인)
          poster: { v: "classic", bg: "#f6e2d6", fg: "#2a1a14", accent: "#e07a5f", img: "/images/whisky/lee-sumin.webp" },
        }),
        drink({
          // 2026-12-07 메뉴판 멤버스 시그니처에서 새로 넣음 (사진 없음). 메뉴판의 이상욱(0원, "Waiting...")은 아직 없는 메뉴라 안 넣음
          id: "lee-dongjun", price: 15000, name: "이동준", en: "LEE DONGJUN", type: "시그니처 칵테일",
          intro: "Hennessy, Black Tea, Milk",
          top: ["코냑", "홍차", "밀크"],
          rows: [],
          poster: { v: "solid", bg: "#2a2420", fg: "#f1e6d2", accent: "#e0a23a", img: "/images/whisky/lee-dongjun.webp?v=1" }, // 사진 = 2026-12-13 사장님 (기타 든 사람 필름 사진, 원본 art/whisky/src/lee-dongjun.png)
        }),
      ],
    },
    {
      // 칸 이름 = 클래식 (2026-12-01 사장님, 그 전 = 칵테일 — 칵테일 메뉴 안에 "칵테일" 칸이 또 있어서 헷갈림). key 는 그대로 (주소·기록 칸이 씀)
      key: "cocktail", label: "클래식", en: "CLASSIC",
      items: [
        // 순서 = 격자 가로줄 순서 (2026-11-27 사장님 "칵테일 배치도"): 윗줄 = 럼콕 · 보드카 콜린스 · 갓파더 · 진토닉 · 헨드릭스, 둘째 줄 맨 왼쪽 = 캄파리 토닉 — 글씨 밈·사진 번갈아
        drink({
          id: "rum-coke", price: 9000, name: "럼콕", en: "RUM & COKE", type: "칵테일",
          intro: "바카디 카르타 블랑카와 콜라 그리고 레몬을 믹스했습니다. 루멕에 오셔서 혼자 다섯잔 드시는 분을 봤습니다. 계속 들어갑니다.", top: ["콜라", "럼"],
          rows: [["도수", dose([[45, 40]])]],
          // ⚠ 사장님이 준 밈 그림 (2026-11-27, 원본 art/whisky/src/rum-coke.png, "A la camita", 코카콜라·바카디 병 = 상표). 저작권 → 공개 전 확인
          poster: { v: "solid", bg: "#8e1b1b", fg: "#f6ead4", accent: "#f0c35a", img: "/images/whisky/rum-coke.webp" },
        }),
        drink({
          id: "vodka-collins", price: 9000, name: "보드카 콜린스", en: "VODKA COLLINS", type: "칵테일",
          intro: "보드카와 레이지 레몬주스 그리고 슈가 시럽을 셰이크합니다.", top: ["레몬", "청량함"],
          rows: [["도수", dose([[45, 40]])]],
          // ⚠⚠ 사장님이 준 밈 사진 (2026-11-27, 원본 art/whisky/src/vodka-collins.png, "YOGA / VODKA"). 아래 = 취해서 길에 쓰러진 실제 인물(얼굴 보임) → 초상권 위험이 가장 큼 + 지나친 음주 표현(주류 광고 기준) — Claude가 위험하다고 말했고 사장님이 그래도 쓰기로. 공개 전 꼭 다시 확인
          poster: { v: "solid", bg: "#2f5d7c", fg: "#f1efe8", accent: "#f2d66b", img: "/images/whisky/vodka-collins.webp" },
        }),
        drink({
          id: "godfather", price: 15000, name: "갓파더", en: "GODFATHER", type: "칵테일",
          intro: "강합니다. 오늘 술 좀 때리고싶다 할때 드시면 좋습니다.", top: ["아몬드", "위스키", "스모크"],
          rows: [["도수", dose([[45, 40], [15, 28]])]],
          // ⚠ 사장님이 준 영화 장면 (2026-11-27, 원본 art/whisky/src/godfather.png, 영화 대부 + 실제 배우). 영화 저작권 + 초상권 → 공개 전 확인
          poster: { v: "label", bg: "#17110d", fg: "#c9a85a", accent: "#5a2a18", img: "/images/whisky/godfather.webp" },
        }),
        drink({
          id: "gin-tonic", price: 11000, name: "진토닉", en: "GIN & TONIC", type: "칵테일",
          intro: "고든스 진과 토닉워터를 사용합니다. 일단 스타트로 가볍게 시작하고 싶으실때 추천드립니다.", top: ["주니퍼", "청량함"],
          rows: [["도수", dose([[45, 37.5]])]],
          // ⚠ 사장님이 준 밈 사진 (2026-11-27, 원본 art/whisky/src/gin-tonic.png, 오른쪽 아래 quickmeme.com 표시). 저작권 → 공개 전 확인
          poster: { v: "classic", bg: "#e8eee6", fg: "#16241c", accent: "#3d7a5a", img: "/images/whisky/gin-tonic.webp" },
        }),
        drink({
          id: "hendricks-tonic", price: 15000, name: "핸드릭스 진토닉", en: "HENDRICK'S GIN & TONIC", type: "칵테일",
          intro: "그 유명한 그것입니다.", top: ["오이", "장미", "청량함"],
          rows: [["도수", dose([[45, 41.4]])]],
          checkNote: "메뉴 이름 '핸드릭스' / 재료 '헨드릭스' 표기 통일할지 확인",
          // ⚠ 사장님이 준 밈 사진 (2026-11-27, 원본 art/whisky/src/hendricks-tonic.png, 슬픈 고양이, 220px 라 작아서 흐림). 저작권 → 공개 전 확인
          poster: { v: "label", bg: "#101418", fg: "#c9c3b2", accent: "#3a4a3a", img: "/images/whisky/hendricks-tonic.webp" },
        }),
        drink({
          id: "campari-tonic", price: 11000, name: "캄파리 토닉", en: "CAMPARI TONIC", type: "칵테일",
          intro: "60가지 허브와 향신료, 약초 뿌리, 과일 껍질등을 섞어서 숙성시킨 리큐르로 한국보다는 상대적으로 일본에서 인기가 많습니다. 개인적으로는 오미자 맛이 납니다.", top: ["쌉쌀함", "오렌지 껍질"],
          rows: [["도수", dose([[50, 25]])]],
          // ⚠ 사장님이 준 밈 사진 (2026-11-27, 원본 art/whisky/src/campari-tonic.png, 스톡 사진 밈 + 실제 인물·아기). 저작권·초상권 → 공개 전 확인
          poster: { v: "solid", bg: "#c41f2b", fg: "#fff4ea", accent: "#fff4ea", img: "/images/whisky/campari-tonic.webp" },
        }),
      ],
    },
    {
      key: "highball", label: "하이볼", en: "HIGHBALL", // 안내 "하이볼로 바꿀 수 있어요 (+2,000원)"는 위스키 메뉴로 옮김 (2026-11-27)
      items: [
        drink({
          id: "kaku-highball", price: 8000, name: "가쿠 하이볼", en: "KAKU HIGHBALL", type: "하이볼",
          intro: "산토리 가쿠빈을 기주로 사용합니다. 일본에서 드시던 맛을 느끼시려면 탄산수를, 한국에서 드시던 맛을 느끼시려면 진저 에일로 요청해주세요.", top: ["레몬", "청량함"],
          rows: [["도수", dose([[45, 40]])]],
          // ⚠ 사장님이 준 산토리 가쿠 하이볼 광고 (2026-11-27, 원본 art/whisky/src/kaku-highball.png, 실제 배우). 광고 저작권 + 초상권 → 공개 전 확인
          poster: { v: "vertical", bg: "#f2d64b", fg: "#1a1a1a", accent: "#1f4a8a", img: "/images/whisky/kaku-highball.webp" },
        }),
        drink({
          id: "yuzu-highball", price: 10000, name: "유자 하이볼", en: "YUZU HIGHBALL", type: "하이볼",
          intro: "국내산 유자(고흥, 거제)와 꿀로 만든 유자청을 베이스로 만듭니다. 이 또한 일본에서 드시던 맛을 느끼시려면 탄산수를, 한국에서 드시던 맛을 느끼시려면 진저 에일로 요청해주세요.", top: ["유자", "레몬", "청량함"],
          rows: [["도수", dose([[45, 40]])]],
          // ⚠ 사장님이 준 유자 열매 사진 (2026-11-27, 원본 art/whisky/src/yuzu-highball.png, 출처 모름). 저작권 → 공개 전 확인
          poster: { v: "vertical", bg: "#f4ecd6", fg: "#1a1a1a", accent: "#e8a317", img: "/images/whisky/yuzu-highball.webp" },
        }),
      ],
    },
  ],
};

export const WINE_MENU: Menu = {
  key: "wine", slug: "wine", word: "WINE",
  // 2026-11-27 사장님 추천순 (띤또 데 베라노 / 비노 블랑코 데 베라노 / 하우스 화이트 / 샤토 록 드 캉달, 이후 랜덤)
  rec: ["tinto-de-verano", "vino-blanco-de-verano", "baron-de-valls-blanco", "roc-de-candale"],
  categories: [
    {
      key: "house", label: "하우스 와인", en: "HOUSE WINE", note: "잔으로 마실 수 있어요", // 2026-11-27 사장님: 하우스 = 바롱 데 바이스(BARON DE VALLS) 레드·화이트
      items: [
        drink({
          id: "baron-de-valls", price: 7000, name: "바롱 데 바이스 틴토", en: "BARON DE VALLS TINTO", type: "레드 와인",
          // intro = 2026-12-07 메뉴판 하우스 와인 글 (그 전 Claude 가 찾은 긴 소개: "비센테 간디아가 만드는 … 스테인리스 통에서만 재워서 …")
          intro: "스페인 발렌시아 지역의 와인입니다. 낮술 때리기 좋습니다.",
          top: ["체리", "붉은 베리", "부드러움"],
          rows: [["도수", dose([[150, 11.5]], "11.5%")]],
          checkNote: "자료가 판매처 두 곳뿐 (생산자 비센테 간디아·가르나차·12.5%) → 병 라벨로 확인",
          // ⚠ 사장님이 준 사진 (2026-11-27, 원본 art/whisky/src/baron-de-valls.png, 와인 옆 고양이 밈). 저작권 → 공개 전 확인
          poster: { v: "label", bg: "#2a0f14", fg: "#d9b77a", accent: "#7a1f2b", img: "/images/whisky/baron-de-valls.webp" },
        }),
        drink({
          id: "baron-de-valls-blanco", price: 7000, name: "바롱 데 바이스 블랑코", en: "BARON DE VALLS BLANCO", type: "화이트 와인",
          intro: "스페인 발렌시아 지역의 와인입니다. 낮술 때리기 좋습니다.", // 2026-12-07 메뉴판 하우스 와인 글
          top: ["시트러스", "청사과", "흰 꽃"],
          rows: [["도수", dose([[150, 11.5]], "11.5%")]],
          checkNote: "산지 = 메뉴판 '발렌시아'(2026-12-07). 생산자·품종은 병 라벨로 확인. 맛은 영국 판매처 설명",
          // ⚠ 사장님이 준 사진 (2026-11-27, 원본 art/whisky/src/baron-de-valls-blanco.png, 화이트 와인 잔으로 건배하는 배우 밈 — 실제 인물, 배우 장동건으로 보임). 초상권·저작권 → 공개 전 확인
          poster: { v: "classic", bg: "#f3eedc", fg: "#1f2418", accent: "#a7b54a", img: "/images/whisky/baron-de-valls-blanco.webp" },
        }),
      ],
    },
    {
      key: "bottle", label: "바틀", en: "BOTTLE", note: "병으로 주문할 수 있어요", // 2026-11-27 사장님이 준 바틀 와인 4개
      items: [
        drink({
          // intro·가격·도수 = 2026-12-07 메뉴판 (바틀 4개 모두. 그 전 소개 = Claude 가 공개 자료로 쓴 것)
          id: "hawkes-drift", bottle: 45000, name: "호크스 드리프트", en: "HAWKSDRIFT SAUVIGNON BLANC", type: "화이트 와인",
          intro: "시트러스, 파인애플, 패션후르츠 등의 상큼한 과실향과 싱그러운 허브, 맑은 미네랄감이 느껴집니다. 적당한 바디감과 산도를 갖고 있으며, 무겁지 않고 시원하게 즐기기 좋은 화이트 와인입니다.",
          top: ["패션프루트", "구스베리", "상큼함"],
          rows: [["도수", "13% · 750ml"]],
          checkNote: "오크통 안 쓴 것(기본)/쓴 것(Oaked·Barrel Fermented) 중 어느 쪽인지 → 라벨 확인. 영문 = HAWKSDRIFT (붙여 씀)",
          // ⚠ 사장님이 준 사진 (2026-11-27, 원본 art/whisky/src/hawkes-drift.png, 드리프트하는 자동차 — 이름 말장난, 게임 화면으로 보임). 저작권 → 공개 전 확인
          poster: { v: "classic", bg: "#e6ecdc", fg: "#1f2418", accent: "#6f8a3a", img: "/images/whisky/hawkes-drift.webp" },
        }),
        drink({
          id: "faliero-appassimento", bottle: 48000, name: "팔리에로 아파시멘토", en: "FALIERO APPASSIMENTO", type: "레드 와인",
          intro: "포도를 말려 풍미를 한층 농축시키는 이탈리아의 아파시멘토 방식으로 만들었습니다. 잘 익은 건자두와 무화과, 은은한 초콜릿 향이 부드럽게 이어져 부담 없이 마시기 좋습니다. 첫 잔부터 어렵지 않고, 마지막 잔까지 편안한 와인입니다.",
          top: ["말린 자두", "체리 잼", "초콜릿"],
          rows: [["도수", "14% · 750ml"]],
          checkNote: "품종(바르베라·돌체토)은 자료 한 곳뿐 → 라벨 확인. 맛은 아파시멘토 와인 일반 설명",
          // ⚠ 사장님이 준 병 사진 (2026-11-27, 원본 art/whisky/src/faliero-appassimento.png, 라벨 = PIEMONTE ROSSO PASSITO). 상표·남의 사진 → 공개 전 확인
          poster: { v: "label", bg: "#2b0d12", fg: "#d9b77a", accent: "#8a2232", img: "/images/whisky/faliero-appassimento.webp" },
        }),
        drink({
          id: "clos-du-gaimont-vouvray", bottle: 76000, name: "끌로 뒤 가몽 부브레 섹", en: "CLOS DU GAIMONT VOUVRAY SEC", type: "화이트 와인",
          intro: "슈냉 블랑으로 만든 드라이한 부브레입니다. 복숭아와 하얀 꽃, 은은한 꿀 향이 먼저 피어나지만, 마시면 의외로 드라이하고 깔끔합니다. 슈냉 블랑 특유의 깔끔한 미네랄과 긴 여운 덕분에, 대화를 나누며 천천히 비우기 좋은 와인입니다.",
          top: ["청사과", "흰 꽃", "산미"],
          rows: [["도수", "14% · 750ml"]], // 도수 = 메뉴판 (그 전 판매처 2023 빈티지 12.5%)
          // ⚠ 사장님이 준 사진 (2026-11-27 바꿈, 원본 art/whisky/src/clos-du-gaimont-vouvray.png): 와인 세 병(샤블리·스파클링 등 — 부브레 병은 아님, 분위기용). 같은 이름으로 바꿔서 ?v=2. 상표·남의 사진 → 공개 전 확인
          poster: { v: "vertical", bg: "#f4efd9", fg: "#1a1a1a", accent: "#c9a227", img: "/images/whisky/clos-du-gaimont-vouvray.webp?v=2" },
        }),
        drink({
          id: "roc-de-candale", bottle: 87000, name: "샤토 록 드 캉달 생떼밀리옹", en: "CHATEAU ROC DE CANDALE SAINT-EMILION", type: "레드 와인",
          intro: "프랑스 보르도 생떼밀리옹의 그랑 크뤼(고급 등급) 와인입니다. 검은 과실과 오크, 가죽, 카카오 향이 차분하게 이어지고, 단단한 구조감과 깊은 여운이 오래 남습니다. 오늘은 조금 진하게 천천히 마시고 싶은 밤이라면 가장 잘 어울리는 한 병입니다.",
          top: ["블랙체리", "자두", "부드러운 타닌"],
          rows: [["도수", "14% · 750ml"]],
          checkNote: "품종 비율(메를로 중심)·맛은 생떼밀리옹 일반 설명 → 라벨 확인. '샤토 드 캉달의 세컨드 와인'이라는 자료와 '따로 포도밭이 있는 샤토'라는 자료가 엇갈려서 '자매 와인'으로 씀",
          // ⚠ 사장님이 준 사진 (2026-11-27, 원본 art/whisky/src/roc-de-candale.png). 사진 속 병은 형 와인 '샤토 드 캉달' — 글렌그란트처럼 분위기용. 상표·남의 사진 → 공개 전 확인
          poster: { v: "solid", bg: "#5a1420", fg: "#f4e6d2", accent: "#e0b46a", img: "/images/whisky/roc-de-candale.webp" },
        }),
        drink({
          // 2026-12-07 메뉴판 "Sparkling (Bottle)" 에서 새로 넣음 (사진 없음). 바틀 칸에 같이 둠
          id: "danti-moscato", bottle: 39000, name: "단티 모스카토 스푸만테", en: "DANTI MOSCATO SPUMANTE", type: "스파클링 와인",
          intro: "이탈리아 피에몬테 지역에서 만든 모스카토 와인입니다. 살구와 복숭아향으로 시작해서 꿀과 열대과일 맛으로 이어집니다. 술은 마시고 싶은데 무겁지는 않고 가볍게 드시고 싶다 하면 모스카토가 정답입니다.",
          top: ["살구", "복숭아", "꿀"],
          rows: [["도수", "6.5% · 750ml"]],
          poster: { v: "solid", bg: "#e9e2b8", fg: "#26301c", accent: "#c9a227", img: "/images/whisky/danti-moscato.webp?v=1" }, // 사진 = 2026-12-13 사장님 (선글라스 고양이 밈, 원본 art/whisky/src/danti-moscato.png)
        }),
      ],
    },
    {
      key: "mixer", label: "와인 믹서", en: "WINE MIXER",
      items: [
        drink({
          id: "tinto-de-verano", price: 9000, name: "띤또 데 베라노", en: "TINTO DE VERANO", type: "와인 믹서",
          intro: "스페인산 레드 와인과 스파클링 그리고 레몬 슬라이스를 믹스 했습니다. 스페인 사람들이 즐겨마신다고 하는데, 만리동 주민인 저도 즐겨마십니다.", top: ["레드 와인", "레몬", "청량함"],
          rows: [["도수", dose([[100, 11.5]])]],
          // ⚠ 사장님이 준 사진 (2026-11-27 바꿈, 원본 art/whisky/src/tinto-de-verano.png, 레드 와인 잔 앞 고양이 — 병은 산토 스테파노). 같은 이름으로 바꿔서 ?v=2. 저작권 → 공개 전 확인
          poster: { v: "solid", bg: "#8a1c2c", fg: "#fbe9d9", accent: "#f3c06b", img: "/images/whisky/tinto-de-verano.webp?v=2" },
        }),
        drink({
          id: "vino-blanco-de-verano", price: 9000, name: "비노 블랑코 데 베라노", en: "VINO BLANCO DE VERANO", type: "와인 믹서",
          intro: "띤또 데 베라노의 화이트 와인 버전입니다. 이 역시도 좋습니다.", top: ["화이트 와인", "레몬", "청량함"],
          rows: [["도수", dose([[100, 11.5]])]],
          // ⚠ 사장님이 준 밈 사진 (2026-11-27, 원본 art/whisky/src/vino-blanco-de-verano.png, "I SO DESERVE THIS TODAY" 큰 잔 — 드라마 장면, 실제 배우). 초상권·저작권 → 공개 전 확인
          poster: { v: "solid", bg: "#e9e2b8", fg: "#26301c", accent: "#5f7a2e", img: "/images/whisky/vino-blanco-de-verano.webp" },
        }),
        drink({
          // 2026-12-07 메뉴판에서 새로 넣음 (사진 없음)
          id: "vin-chaud", price: 9000, name: "뱅쇼", en: "VIN CHAUD", type: "와인 믹서",
          intro: "뱅쇼는 많이 마셔봤는데 철자는 이렇게 쓰는지 처음 알았습니다. 머그컵에 따뜻하게 나갑니다. 춥거나 감기 걸렸을때 드시면 뭔가 몸이 풀리는 기분이 듭니다.",
          top: ["따뜻함", "레드 와인", "향신료"],
          rows: [],
          poster: { v: "solid", bg: "#5a1420", fg: "#f4e6d2", accent: "#e0b46a", img: "/images/whisky/vin-chaud.webp?v=1" }, // 사진 = 2026-12-13 사장님 (와인잔 속 고양이 밈, 원본 art/whisky/src/vin-chaud.png)
        }),
      ],
    },
    // (헤네시 V.S.O.P 코냑 칸은 2026-12-07 사장님 "위스키 카테고리에" → whiskyData.ts 코냑 칸으로 옮김)
  ],
};

export const BEER_MENU: Menu = {
  key: "beer", slug: "beer", word: "BEER",
  // 2026-11-27 사장님 추천순 (코젤 다크 / 아사히 / 스텔라)
  rec: ["kozel-dark", "asahi-super-dry", "stella-artois"],
  categories: [
    {
      key: "beer", label: "맥주", en: "BEER",
      items: [
        drink({
          id: "stella-artois", price: 8000, name: "스텔라 아르투아", en: "STELLA ARTOIS", type: "라거",
          intro: "생각없이 마시다보면 생각없이 들어갑니다. 최상급 사츠홉을 사용하여 특유의 쌉쌀한 풍미와 청량한 끝 맛을 자랑합니다.", top: ["깔끔함", "몰트", "홉"],
          rows: [["도수", dose([[330, 5]], "5%")]],
          // ⚠ 사장님이 준 스텔라 아르투아 광고 장면 (2026-11-27, 원본 art/whisky/src/stella-artois.png, 실제 인물 — 데이비드 베컴으로 보임). 광고 저작권 + 초상권 → 공개 전 확인
          poster: { v: "label", bg: "#13161c", fg: "#d8c27a", accent: "#a3201d", img: "/images/whisky/stella-artois.webp" },
        }),
        drink({
          id: "kozel-dark", price: 9000, name: "코젤 다크", en: "KOZEL DARK", type: "다크 라거",
          intro: "그거 아시나요? 코젤은 체코의 맥주인데, 지금은 아사히 맥주 소유인거, 저도 이번에 처음 알았습니다.", top: ["캐러멜", "구운 몰트", "부드러움"],
          rows: [["도수", dose([[330, 3.8]], "3.8%")]],
          checkNote: "도수는 나라마다 다를 수 있어서 가게 병 확인",
          // ⚠ 사장님이 준 코젤 다크 잔 사진 (2026-11-27, 원본 art/whisky/src/kozel-dark.png, 시나몬 거품). 상표·남의 사진 → 공개 전 확인
          poster: { v: "classic", bg: "#efe2c8", fg: "#2a1a10", accent: "#4a2a16", img: "/images/whisky/kozel-dark.webp" },
        }),
        drink({
          id: "asahi-super-dry", price: 10000, name: "아사히 수퍼드라이", en: "ASAHI SUPER DRY", type: "라거",
          intro: "이름 그대로 드라이하고 깔끔한 맛의 라거 입니다. 맥주중에서 제일 좋아합니다.", top: ["드라이", "깔끔함"],
          rows: [["도수", dose([[330, 5]], "5%")]],
          // ⚠ 사장님이 준 아사히 슈퍼드라이 옛 광고 포스터 (2026-11-27, 원본 art/whisky/src/asahi-super-dry.png, 실제 모델). 광고 저작권 + 초상권 → 공개 전 확인
          poster: { v: "solid", bg: "#c9ccd1", fg: "#16191d", accent: "#b3121b", img: "/images/whisky/asahi-super-dry.webp" },
        }),
      ],
    },
  ],
};

// ── 안주 = 스몰 바이트 (2026-12-01 사장님 "플래터는 술 메뉴로" — 처음엔 카페 메뉴 디저트 탭에 있었음, 원본 docs/카페메뉴.md) ──
// 사진 없는 건 회색 "사진 준비중" 칸 (poster.v "blank", GRAY = 맨 위). rows = 사장님이 준 구성 그대로
// 가격·소개 = 2026-12-07 메뉴판 (잠봉과 아미카 칩 · 빵과 베이컨 새로). 메뉴판에 없는 감자 샐러드 머그는 같은 날 뺌 (사장님)
export const BITES_MENU: Menu = {
  key: "bites", slug: "bites", word: "BITES",
  categories: [
    {
      key: "small-bites", label: "스몰 바이트", en: "SMALL BITES",
      items: [
        drink({ id: "jambon-amica", price: 13000, name: "잠봉과 아미카 칩", en: "JAMBON & AMICA CHIPS", type: "스몰 바이트",
          intro: "바에와서 흔히하는 고민인 '간단히 먹을 수 있는거 뭐 없나'에서 그 대답을 담당하고 있습니다.", top: [],
          rows: [], poster: GRAY }),
        drink({ id: "olive-plate", price: 11000, name: "올리브 플래터", en: "OLIVE PLATTER", type: "스몰 바이트",
          intro: "드라이한것보다 좀 더 촉촉한걸 드시고 싶으실때 고르시면 됩니다. 그린 올리브는 이태리에서, 블랙 올리브는 스페인에서 왔습니다.", top: [],
          rows: [],
          poster: { ...GRAY, v: "classic", img: "/images/whisky/olive-plate.webp" } }), // 사진 = 2026-12-03 사장님 (원본 art/whisky/src/olive-plate.jpg)
        drink({ id: "sausage-plate", price: 15000, name: "소시지 플래터", en: "SAUSAGE PLATTER", type: "스몰 바이트",
          intro: "좀 더 배고프실때 드시면 좋습니다.", top: [],
          rows: [], poster: GRAY }), // 2026-12-07 메뉴판 (그 전 크라카우어 소시지)
        drink({ id: "bread-bacon", price: 9000, name: "빵과 베이컨", en: "BREAD & BACON", type: "스몰 바이트",
          intro: "처음 루멕을 오픈했을때 시작했다가 주문이 많이 들어와 만들기 힘들어서 없애버린 메뉴입니다. 말 그대로 빵과 베이컨 입니다. 샌드위치라 생각하시면 좋습니다. 단출합니다.", top: [],
          rows: [],
          poster: { ...GRAY, v: "classic", img: "/images/whisky/bread-bacon.webp?v=1" } }), // 사진 = 2026-12-13 사장님 (원본 art/whisky/src/bread-bacon.jpg)
      ],
    },
  ],
};
