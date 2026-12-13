// ── 루멕 카페 메뉴 데이터 = 커피 · 음료·티 · 디저트 (BarMenu.tsx 가 씀, 2026-12-01) ──
// 메뉴 목록 = 사장님이 준 2026-12 메뉴 (docs/카페메뉴.md). 모양(Menu·Category·Whisky)은 whiskyData.ts 와 같음 → 술 메뉴와 같은 화면
// 바 그림: 컵 → 커피 탭 먼저 / 케이크 → 디저트 탭 먼저 (app/main/page.tsx). 원두(커피 그라인더)는 아직 안 넣음 (사장님 2026-12-01 "이번엔 빼기")
// rows = 2026-12-07 사장님 "도수만 남기고 다 지우기" → 다 비움(INFO = 가격만), 술이 든 루멕 커피만 도수 줄. 그 전 재료·토핑·잔·카페인 줄 = art/backup_cafeMenusData.beforeDose.ts.txt
// intro·price = 2026-12-07 사장님이 준 루멕 메뉴판 사진(12장) 그대로 (설명 문장은 사장님 말투 그대로 옮김, 티는 메뉴판 맛 키워드를 rows "노트" 에)
//   메뉴판에 새로 있던 베이글과 크림치즈도 같은 날 넣음 (사진 없음 → 회색 칸)
// 사진 = 가또 쇼콜라 · 뉴욕 치즈케이크 · 샤케라또 · 말차라떼 · 루멕 밀크티 · 피치우롱, 2026-12-03 + 루멕 라떼 · 아메리카노 · 크림치즈 스콘, 2026-12-06 + 레몬 에이드, 2026-12-07 + 루멕 커피, 2026-12-11 + 코코넛 커피 · 베이글과 크림치즈, 2026-12-12 + 모카 · 딥 초콜릿 · 허니 유자 · 로얄 캐모마일 · 바닐라 라떼 · 세레니티 · 더치커피, 2026-12-13 — 12-03 사장님 "정사각형으로 통일" → 정사각형으로 잘라 ?v=2, 세로 3:4 원본 = art/whisky/src_tall/ → 사진은 poster.img (그 전엔 회색 "사진 준비중" 칸)
// 영문 이름(en)은 메뉴판 영문 (메뉴판에 없던 건 Claude 가 붙임) → check: true (화면엔 안 나옴)
import type { Menu, Poster, Whisky } from "./whiskyData";
import { dose } from "./strength"; // 루멕 커피(제임슨) 도수 줄

// 사진 받기 전 회색 빈칸 (사장님 2026-12-01 "회색 빈칸") — 정사각형(sq, 2026-12-03)
// ⚠ 카페 사진 = 정사각형으로 잘라 넣기 (2026-12-03 사장님 "다 정사각형, 사람 나오는 사진이나 내가 부탁한 사진만 직사각형")
const GRAY: Poster = { v: "blank", bg: "#dcd7ce", fg: "#8f887d", accent: "", sq: true };

// 메뉴 한 개 (위스키 칸 중 지역·도수·숙성·향/맛/여운은 비워 둠)
function item(d: Pick<Whisky, "id" | "name" | "en" | "type"> & Partial<Pick<Whisky, "intro" | "top" | "rows" | "price" | "poster">>): Whisky {
  return { region: "", abv: "", cask: "", intro: "", top: [], check: true, poster: GRAY, rows: [], ...d }; // rows 기본 = 빈 칸 → INFO 엔 가격만 (2026-12-07 사장님 "도수만 남기고 다 지우기")
}

// ── 커피 (컵 그림 → 처음 뜨는 탭) ──
export const COFFEE_MENU: Menu = {
  key: "coffee", slug: "coffee", word: "COFFEE",
  categories: [
    {
      key: "signature-coffee", label: "시그니처 커피", en: "SIGNATURE COFFEE",
      items: [
        item({ id: "rumeg-coffee", price: 9000, name: "루멕 커피", en: "RUMEG COFFEE", type: "시그니처 커피",
          intro: "아이리시 위스키가 들어간 시그니처 커피 입니다. 블랙 커피는 루멕의 블렌디드 원두에서 추출된 커피가 사용되며 위스키는 아이리시 위스키인 부쉬밀, 제임슨을 사용합니다.",
          rows: [["도수", dose([[15, 40]])]],
          poster: { ...GRAY, v: "classic", img: "/images/whisky/rumeg-coffee.webp?v=1" } }), // 사진 = 2026-12-11 사장님 (원본 art/whisky/src/rumeg-coffee.jpg 정사각형, 세로 원본 src_tall)
        item({ id: "pour-over", price: 8000, name: "푸어 오버", en: "POUR OVER", type: "시그니처 커피",
          intro: "에티오피아 예가체프 고지대에서 자란 최고 등급(G1) 스페셜티 원두입니다. 달콤한 복숭아와 은은한 자스민 향, 그리고 입안에 감도는 깔끔한 산미와 꿀 같은 단맛이 특징입니다." }),
        item({ id: "rumeg-latte", price: 7000, name: "루멕 라떼", en: "RUMEG LATTE", type: "시그니처 커피",
          intro: "진한 아몬드 크림과 아몬드 우유 그리고 루멕의 에스프레소를 블렌딩하였습니다. 저는 견과류를 먹는건 좋아하지 않고 향을 좋아하는데, 물 마시듯 이것만 마셔요.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/rumeg-latte.webp?v=1" } }), // 사진 = 2026-12-06 사장님 (원본 art/whisky/src/rumeg-latte.jpg, 세로 원본 src_tall)
        item({ id: "coconut-coffee", price: 7000, name: "코코넛 커피", en: "COCONUT COFFEE", type: "시그니처 커피",
          intro: "코코넛 가루와 연유 그리고 루멕의 에스프레소를 블렌딩 하였습니다. 마시는 순간 중림동이 베트남으로 변합니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/coconut-coffee.webp?v=1" } }), // 사진 = 2026-12-12 사장님 (원본 art/whisky/src/coconut-coffee.jpg 정사각형, 세로 원본 src_tall)
        // 이름 = 메뉴판 "호지 라떼" (2026-12-07 사장님, 그 전 "호지 크림 라떼" — id 는 그대로)
        item({ id: "hoji-cream-latte", price: 7000, name: "호지 라떼", en: "HOJI LATTE", type: "시그니처 커피",
          intro: "호지는 일본의 녹차를 200도 안팎의 고온에서 덖어서(로스팅) 만든 차입니다. 찻잎을 볶는 과정에서 구수하고 달콤한 로스팅 향이 생성되며 목 넘김이 매우 부드럽고 깔끔합니다. 그걸로 라떼를 만들었으니 맛있습니다." }),
      ],
    },
    {
      key: "coffee", label: "커피", en: "COFFEE",
      items: [
        item({ id: "americano", price: 5000, name: "아메리카노", en: "AMERICANO", type: "커피",
          intro: "묵직한 바디감과 너티함, 다크 초콜릿의 향미가 느껴집니다. 브라질과 콜롬비아의 원두를 블렌딩했으며 중강배전으로 로스팅 했습니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/americano.webp?v=1" } }), // 사진 = 2026-12-06 사장님 (원본 art/whisky/src/americano.jpg, 세로 원본 src_tall)
        item({ id: "latte", price: 6000, name: "라떼", en: "CAFFE LATTE", type: "커피",
          intro: "고소한 향미의 원두에 고소한 우유가 더해지니 더 고소합니다." }),
        item({ id: "vanilla-latte", price: 6500, name: "바닐라 라떼", en: "VANILLA LATTE", type: "커피",
          intro: "커피는 먹고 싶은데, 아아는 아침에 드셨을때 드세요. 맛있게 달아요.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/vanilla-latte.webp?v=1" } }), // 사진 = 2026-12-13 사장님 (원본 art/whisky/src/vanilla-latte.jpg 정사각형, 세로 원본 src_tall)
        item({ id: "mocha", price: 6500, name: "모카", en: "MOCHA", type: "커피",
          intro: "커피랑 초콜릿을 먹고 싶다. 근데 한번에. 그럴때 드세요. 실제로 밀크 초콜릿과 모카 파우더를 에스프레소 샷에 녹여서 만듭니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/mocha.webp?v=1" } }), // 사진 = 2026-12-13 사장님 (원본 art/whisky/src/mocha.jpg 정사각형, 세로 원본 src_tall)
        item({ id: "shakerato", price: 6500, name: "샤케라또", en: "SHAKERATO", type: "커피",
          intro: "루멕의 에스프레소와 헤이즐넛 시럽, 그리고 얼음이 들어가며 쉐이커로 제조합니다. 커피 메뉴중 만드는데 제일 체력 소모가 큰 메뉴입니다. 편하게 시키세요.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/shakerato.webp?v=2" } }), // 사진 = 2026-12-03 사장님 (원본 art/whisky/src/shakerato.jpg)
        item({ id: "dutch-coffee", price: 6000, name: "더치커피 (디카페인)", en: "DUTCH COFFEE (DECAF)", type: "커피",
          intro: "카페인이 없습니다. 원두는 과테말라에서 왔습니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/dutch-coffee.webp?v=1" } }),
      ],
    },
  ],
};

// ── 음료 · 티 ──
export const DRINK_TEA_MENU: Menu = {
  key: "drink-tea", slug: "drink-tea", word: "DRINK & TEA",
  categories: [
    {
      key: "drink", label: "음료", en: "DRINK",
      items: [
        item({ id: "matcha-latte", price: 6500, name: "말차라떼", en: "MATCHA LATTE", type: "음료",
          intro: "시그니처로 밀고 있는건 아닌데, 시그니처 처럼 판매되고 있는 메뉴입니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/matcha-latte.webp?v=2" } }), // 사진 = 2026-12-03 사장님 (원본 art/whisky/src/matcha-latte.jpg)
        item({ id: "deep-chocolate", price: 6500, name: "딥 초콜릿", en: "DEEP CHOCOLATE", type: "음료",
          intro: "모카에서 에스프레소를 빼고 밀크 초콜릿과 우유를 더 넣었습니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/deep-chocolate.webp?v=1" } }), // 사진 = 2026-12-13 사장님 (원본 art/whisky/src/deep-chocolate.jpg 정사각형, 세로 원본 src_tall)
        item({ id: "lemonade", price: 6500, name: "레몬 에이드", en: "LEMONADE", type: "음료",
          intro: "속이 답답하거나 단게 땡길때 드세요. 물론 안그럴때 드시는게 제일 좋긴 합니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/lemonade.webp?v=1" } }), // 사진 = 2026-12-07 사장님 (원본 art/whisky/src/lemonade.jpg 정사각형, 세로 원본 src_tall)
      ],
    },
    {
      key: "tea", label: "티", en: "TEA",
      items: [
        item({ id: "rumeg-milk-tea", price: 7000, name: "루멕 밀크티", en: "RUMEG MILK TEA", type: "티",
          intro: "이것저것 무언가가 꽤 많이 들어갑니다. 맛있습니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/rumeg-milk-tea.webp?v=2" } }), // 사진 = 2026-12-03 사장님 (원본 art/whisky/src/rumeg-milk-tea.jpg)
        item({ id: "honey-yuja", price: 6500, name: "허니 유자", en: "HONEY YUJA", type: "티",
          intro: "국내산 유자(고흥, 거제)와 꿀로 만든 유자차입니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/honey-yuja.webp?v=1" } }), // 사진 = 2026-12-13 사장님 (원본 art/whisky/src/honey-yuja.jpg 정사각형, 세로 원본 src_tall)
        item({ id: "serenity", price: 6000, name: "세레니티", en: "SERENITY", type: "티",
          intro: "캐모마일, 페퍼민트, 레몬그라스, 루이보스, 바닐라를 블렌딩하여 독특한 맛과 향이 특징인 허브차입니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/serenity.webp?v=1" } }), // 사진 = 2026-12-13 사장님 (원본 art/whisky/src/serenity.jpg 정사각형, 세로 원본 src_tall)
        item({ id: "rooibos-bilberry", price: 6000, name: "루이보스 빌베리", en: "ROOIBOS BILBERRY", type: "티",
          intro: "루이보스에 블랙베리와 빌베리원두가 블렌딩되어 달콤한 베리와 루이보스의 조화를 느낄 수 있는 허브차입니다." }),
        item({ id: "royal-chamomile", price: 6500, name: "로얄 캐모마일", en: "ROYAL CHAMOMILE", type: "티",
          intro: "신선한 프리미엄 캐모마일 꽃과 마음을 편안하게 해주는 향긋한 사과향이 특징인 허브차입니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/royal-chamomile.webp?v=1" } }), // 사진 = 2026-12-13 사장님 (원본 art/whisky/src/royal-chamomile.jpg 정사각형, 세로 원본 src_tall)
        item({ id: "peach-oolong", price: 6500, name: "피치우롱", en: "PEACH OOLONG", type: "티",
          intro: "천연 복숭아 오일에 최고급 포모사 우롱 찻잎과 마리골드 꽃잎을 블렌딩한 우롱차입니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/peach-oolong.webp?v=2" } }), // 사진 = 2026-12-03 사장님 (원본 art/whisky/src/peach-oolong.jpg)
        item({ id: "earl-grey-reserve", price: 6500, name: "얼그레이 리저브", en: "EARL GREY RESERVE", type: "티",
          intro: "가장 대표적인 가향홍차로 천연 베르가못 오일을 블렌딩하여 은은하면서도 진한 여운을 남기는 베르가못향이 특징인 홍차입니다." }),
      ],
    },
  ],
};

// ── 디저트 (케이크 그림 → 처음 뜨는 탭) ── 스몰 바이트(올리브·소시지 플래터·감자 샐러드 머그)는 술 메뉴 "안주" 탭으로 옮김 (2026-12-01 사장님, barMenusData.ts BITES_MENU)
export const DESSERT_MENU: Menu = {
  key: "dessert", slug: "dessert", word: "DESSERT",
  categories: [
    {
      key: "dessert", label: "디저트", en: "DESSERT",
      items: [
        // 이름 = 메뉴판 "시가 프레첼 · 바닐라 아이스크림" (2026-12-07, 그 전 "시가 프레첼 + 스코티시 아이스크림")
        item({ id: "cigar-pretzel", price: 9000, name: "시가 프레첼 · 바닐라 아이스크림", en: "CIGAR PRETZEL & VANILLA ICE CREAM", type: "디저트",
          intro: "부드러운 크림치즈가 들어간 시가 모양의 프레첼 크림치즈 스틱과(오븐에서 구워드립니다) 우유 함량이 높은 바닐라 아이스크림입니다. 맛없을 수가 없겠죠." }),
        item({ id: "cream-cheese-scone", price: 5500, name: "크림치즈 스콘과 생크림", en: "CREAM CHEESE SCONE & WHIPPED CREAM", type: "디저트",
          intro: "달콤한 갈릭 크림 치즈가 올라간 스콘과 진한 생크림이 함께 나갑니다. 따뜻하게 내어드립니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/cream-cheese-scone.webp?v=1" } }), // 사진 = 2026-12-06 사장님 (원본 art/whisky/src/cream-cheese-scone.jpg, 세로 원본 src_tall)
        item({ id: "ny-cheesecake", price: 10000, name: "뉴욕 치즈케이크", en: "NEW YORK CHEESECAKE", type: "디저트",
          intro: "진한 치즈 케이크입니다. 드시고나면 3일 정도는 치즈 생각이 안납니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/ny-cheesecake.webp?v=2" } }), // 사진 = 2026-12-03 사장님 (원본 art/whisky/src/ny-cheesecake.jpg)
        item({ id: "gateau-chocolat", price: 7000, name: "가또 쇼콜라", en: "GATEAU CHOCOLAT", type: "디저트",
          intro: "진한 초콜릿 케이크 입니다. 당 떨어졌을때 드시면 좋습니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/gateau-chocolat.webp?v=2" } }), // 사진 = 2026-12-03 사장님 (원본 art/whisky/src/gateau-chocolat.jpg → node art/whisky/posters.js)
        item({ id: "affogato", price: 7000, name: "아포가토", en: "AFFOGATO", type: "디저트",
          intro: "루멕의 블렌디드 에스프레소와 바닐라 아이스크림을 베이스로 사용합니다." }),
        // 2026-12-07 메뉴판에 있어서 새로 넣음 (사진 없음 → 회색 칸)
        item({ id: "bagel-cream-cheese", price: 5000, name: "베이글과 크림치즈", en: "BAGEL & CREAM CHEESE", type: "디저트",
          intro: "베이글과 크림치즈 입니다. 혼자 드시기 좋습니다. 이 또한 따뜻하게 내어드립니다.",
          poster: { ...GRAY, v: "classic", img: "/images/whisky/bagel-cream-cheese.webp?v=1" } }), // 사진 = 2026-12-12 사장님 (원본 art/whisky/src/bagel-cream-cheese.jpg 정사각형, 세로 원본 src_tall)
      ],
    },
  ],
};
