// ── 이달의 술과 바이츠 — 달마다 기사 하나씩 (MonthArticle.tsx 가 씀) ── 최신 달이 맨 위
// 새 달: 맨 위에 한 덩어리 추가하면 끝 → 왼쪽 카테고리와 전체보기 목록에 저절로 쌓이고, 지난달 기사도 계속 볼 수 있음
// 술 이름·종류·도수는 whiskyData.ts·barMenusData.ts 의 그 술 내용을 그대로 씀 (TASTING NOTE 만 여기 notes). 바이츠 빈 칸("")은 화면에 안 나옴
export type MonthIssue = {
  month: string;        // 연-월
  drink: string;        // 이달의 술 id (whiskyData.ts · barMenusData.ts)
  drinkPhoto: string;   // 술 사진 = 배경을 지운 병 사진 (public/images/month/, 만드는 법 art/month/cutout.js)
  notes: [string, string][]; // TASTING NOTE 줄 (향·맛·여운 …) — 2026-12-08 메뉴 데이터에서 향·맛·여운을 지워서(사장님 "메뉴판 설명대로만") 기사에 따로 둠
  drinkStory: string;   // 술 이야기 — 지금 기사엔 안 나옴 (2026-12-05 사장님 "산토리 설명 박스 없애고" 로 상자를 뺌, 글은 다시 쓸 때를 위해 남김)
  bite: {
    name: string;       // 예) "○○ 샌드위치" (기사 02 이름 아래 작은 줄 · 전체보기 목록 제목)
    price: string;      // 예) "6,000원"
    desc: string;       // 기사 글
    writer: string;     // 글 쓴 직원, 예) "3호기" (빈칸이면 안 나옴)
    photo: string;      // 전체보기 목록 작은 사진 (네모로 잘려 보임)
    photo2: string;     // 기사 02 사진 = 둥글게 오린 사진 (투명 배경, 만드는 법 art/month/cutout.js)
  };
};

export const MONTHS: MonthIssue[] = [
  {
    month: "2026-12",
    drink: "suntory-old", // 2026-12-05 사장님 "이달의 술 = 산토리 올드" (그 전 = 킬호만 사닉)
    drinkPhoto: "/images/month/drink_cut.webp?v=1", // 사장님이 찍은 산토리 올드 병 (원본 art/month/src/suntory-old.png)
    // ⚠ Claude 초안 (2026-12-05) — 사장님 확인·고치기. 맛 설명은 아래 TASTING NOTE 에 있으니 빼기로 (같은 날 사장님 "설명이 너무 길어")
    notes: [["향", "말린 과일과 꿀"], ["맛", "부드럽고 달콤하게"], ["여운", "깔끔하게"]], // 2026-12-05 기사 그대로 (그 전엔 whiskyData 산토리 올드 nose·palate·finish 에서 가져옴)
    drinkStory: "1950년에 처음 나온 산토리 올드는 둥글고 묵직한 병 모양 덕분에 일본에서 '다루마(오뚝이)'라는 별명으로 불려요. 70~80년대 일본 술집에서 내 이름표를 걸어 두고 마시던 '보틀 킵'의 상징 같은 위스키였죠. 하이볼로도, 얼음 하나 띄운 온더록으로도 편하게 즐기기 좋은 한 잔이에요.",
    bite: {
      name: "팥 토스트",
      price: "", // 가격은 안 적기로 (2026-11-25 사장님)
      desc: "평소에 고독한 미식가를 즐겨봅니다. 최근에 본 에피소드에서는 고로상이 나고야의 팥 토스트 집을 방문하게 되는데, 저도 한번 만들어 먹어보고 싶었달까요. 이 팥 토스트의 주제는 \"내가 만들어먹으면 감흥이 없지만, 남이 만들어주면 그렇게 맛있는\" 입니다. 집에서 직접 만들어 먹을 일 없는 이 소소한 토스트. 루멕에서 한번 즐겨보세요.",
      writer: "", // 2026-12-05 사장님 "- 3호기 지워줘" (그 전 = "3호기")
      photo: "/images/month/bites.webp", photo2: "/images/month/bites_cut.webp?v=1",
    },
  },
];
