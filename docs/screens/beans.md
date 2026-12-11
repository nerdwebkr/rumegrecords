# 루멕 원두 (보관용, 지금 안 열림)

- `components/Beans.tsx` + `.module.css` — **(2026-11-25 사장님 요청으로 바에서 뺌 — 커피 그림은 장식으로만 남음. 코드·내용은 남김)** 바 그라인더(`coffee`) = **루멕 원두** 전체 화면 (2026-11-19, hash `#beans`). 레퍼런스 = 사장님이 준 "COFFEE TYPES FLAVOR PROFILE MAP" 그림(원두 이름 → 원두 그림 → 키워드 → 맛 점 표 → FLAVOR NOTES → 설명). 배경 라운지 베이지 #ebe7df.
- 원두 2개(에스프레소 BARBER SHOP / 드립 KOKE HONEY) = 맨 위 `BEANS`. 손님용 정보만 (사장님 결정). 원본 전체(레시피·분쇄도·운영 메모 포함)는 `docs/원두정보.md`.
- 맛 점 표 = 산미·단맛·쓴맛·바디 5점 만점. ⚠ 점수는 Claude가 맛 설명 보고 임시로 매김. 원두 그림 = Claude가 그린 SVG (진한/밝은 갈색, 168px). 2026-11-19 Wikimedia 퍼블릭 도메인 원두 사진으로 바꿔 봤다가(누운 원두 → 정면 원두) 사장님 "별로다"로 그림으로 되돌림 — 사진 파일 `public/images/beans/`·만드는 법 `art/beans/extract.js`는 남김(안 씀). FLAVOR NOTES는 레퍼런스의 사진 아이콘 대신 글자 동그라미.

옛 방식·해 봤다가 뺀 것 = `docs/history.md`
