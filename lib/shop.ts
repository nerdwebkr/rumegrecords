// ── 루멕 옷 가게 제품 목록 (화면 RumegShop.tsx 와 주문 서버 app/api/order/route.ts 가 같이 씀) ──
// 서버도 이 목록으로 가격을 다시 계산함 → 손님 브라우저에서 가격을 고쳐 보내도 메일엔 진짜 가격이 찍힘
//
// 사진 넣는 법: public/images/shop/ 에 배경 지운 사진(png·webp, 투명 배경)을 넣고 front / model 에 주소 적기
//   예) front: "/images/shop/tee1_front.webp", model: "/images/shop/tee1_model.webp"
//   비워 두면("") Claude가 그린 임시 그림 (color = 임시 그림 색 — 모델 사진이 아직 없어서 모델 그림 옷 색으로 씀)
//   옷 사진 3장 = 2026-12-02 사장님 (흰 바탕 지우기: node art/shop/cutout.js, 원본 art/shop/src/)
// ⚠ 가격은 아직 임시 (2026-11-18). 실제 값으로 바꿔 주기 (설명·사이즈·남은 개수는 2026-12-04 실제 값, 작은 정보 줄은 2026-12-04 뺌)
// 이름 = 2026-12-03 사장님 "Rumeg Tee (blue)" 식 (같은 날 잠깐 "25/26 rumeg tee blue" → "Rumeg Tee Blue" 식, 그 전 rumeg tee 01·02·03)

export type Product = {
  id: string;        // 주문 메일에 찍히는 제품 구분 이름 (바꾸지 않는 게 좋음, 카트에 이 이름으로 저장됨)
  name: string;
  price: number;     // 원
  desc: string;      // 상세 페이지 설명
  details: string[]; // 상세 페이지 작은 정보 줄 (소재·핏 등) — 비우면([]) 줄 자체가 안 보임
  sizes: string[];   // 사이즈 버튼 (적힌 순서대로)
  stock: Record<string, number>; // 사이즈별 남은 개수 — 0 이거나 안 적힌 사이즈 = 품절 (버튼에 줄 긋고 못 고름)
  front: string;     // 옷 사진
  model: string;     // 모델 사진
  color: string;     // 임시 그림 색
};

// 사이즈 = M · L · XL · XXL, 남은 개수 = 각 제품 stock (2026-12-04 사장님: 블루 M2·L1·XXL1 / 블랙 M2·L1 / 카키 XXL5, 그 전 = 임시 S·M·L·XL 전부 있음)
const SIZES = ["M", "L", "XL", "XXL"];

export const PRODUCTS: Product[] = [
  {
    id: "tee01", name: "Rumeg Tee (blue)", price: 39000,
    desc: "루멕 로고가 그려진 크롭 기장의 반팔. 소매와 밑단 데미지 디테일.", // 2026-12-04 사장님 (세 벌 같은 설명, 그 전 임시 "루멕 로고를 가슴에 작게 올린 기본 반팔. 매일 입기 좋은 도톰한 면.")
    details: [], // 2026-12-04 사장님 "통째로 빼기" (그 전 임시 = 면 100% · 세미 오버 핏 · 찬물 손세탁 권장 — 크롭 기장이라 핏이 안 맞고 소재도 확실치 않아서)
    sizes: SIZES, stock: { M: 2, L: 1, XXL: 1 }, front: "/images/shop/tee01_front.webp", model: "/images/shop/tee01_model.webp", color: "#cbd8ea", // 하늘색 (2026-12-02 사장님 사진, 그 전 임시 그림 색 #f2efe9)
  },
  {
    id: "tee02", name: "Rumeg Tee (black)", price: 39000,
    desc: "루멕 로고가 그려진 크롭 기장의 반팔. 소매와 밑단 데미지 디테일.", // 2026-12-04 사장님 (세 벌 같은 설명, 그 전 임시 "루멕의 밤을 닮은 검정 반팔. 바에서 입어도, 낮에 입어도 좋은 색.")
    details: [], // 2026-12-04 사장님 "통째로 빼기" (그 전 임시 = 면 100% · 세미 오버 핏 · 찬물 손세탁 권장 — 크롭 기장이라 핏이 안 맞고 소재도 확실치 않아서)
    sizes: SIZES, stock: { M: 2, L: 1 }, front: "/images/shop/tee02_front.webp", model: "/images/shop/tee02_model.webp", color: "#1c1c1c", // 검정 (2026-12-02 사장님 사진, 그 전 #2a2a2a)
  },
  {
    id: "tee03", name: "Rumeg Tee (khaki)", price: 39000,
    desc: "루멕 로고가 그려진 크롭 기장의 반팔. 소매와 밑단 데미지 디테일.", // 2026-12-04 사장님 (세 벌 같은 설명, 그 전 임시 "서울역 골목 화분 색을 닮은 올리브 반팔.")
    details: [], // 2026-12-04 사장님 "통째로 빼기" (그 전 임시 = 면 100% · 세미 오버 핏 · 찬물 손세탁 권장 — 크롭 기장이라 핏이 안 맞고 소재도 확실치 않아서)
    sizes: SIZES, stock: { XXL: 5 }, front: "/images/shop/tee03_front.webp", model: "/images/shop/tee03_model.webp", color: "#bcb8ab", // 회색 + 빨간 글씨 (2026-12-02 사장님 사진, 그 전 올리브 #8a9a7b)
  },
];

// 품절인지 (남은 개수 0 또는 안 적힘) — 화면 버튼·카트 불러오기·주문 서버가 같이 씀
export const soldOut = (p: Product, size: string) => !((p.stock[size] ?? 0) > 0);
// 한 사이즈를 카트에 담을 수 있는 최대 개수 = 남은 개수 (MAX_QTY 넘지 않게) — 2026-12-04 사장님 "남은 개수까지만 담기게"
export const maxQty = (p: Product, size: string) => Math.min(MAX_QTY, p.stock[size] ?? 0);

// 카트 한 줄 = 제품 + 사이즈 + 개수
export type CartLine = { id: string; size: string; qty: number };

export const MAX_QTY = 10; // 한 줄 최대 개수

// 39000 → "39,000원"
export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
