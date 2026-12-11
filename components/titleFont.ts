import localFont from "next/font/local";

// 굵고 각진 영문 글꼴 Anton (OFL): Lounge·Bar 글자, 도감 번호, 술 포스터 등
// 첫 화면(라운지)이 쓰는 건 이것뿐이라 따로 뗌 → 첫 화면 CSS 에 다른 글꼴 설정이 안 실림 (2026-11-25 속도)
export const titleFont = localFont({ src: "../app/fonts/Anton.woff2", weight: "400" });

// 그림 목록(소파 · 편지 …) 글꼴: 프리텐다드 SemiBold (OFL) — 모던하게 (2026-11-25 사장님. 그 전 = 감자꽃 손글씨 "너무 귀여워", 그 전 = 기기 기본 고딕)
// 230KB → 목록·설명에 쓰는 글자만 남김. objs.ts ITEMS 에 새 글자를 쓰면 그 글자는 기본 글꼴로 보임 → art/font_subset.js 의 LIST 에 글자를 더해 다시 만들기
export const listFont = localFont({ src: "../app/fonts/PretendardList.woff2", weight: "600", variable: "--f-list" });
