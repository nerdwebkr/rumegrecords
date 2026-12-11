import localFont from "next/font/local";

// 랜딩(첫 화면)이 쓰는 글꼴만 따로 (2026-12-10 최적화): fonts.ts 에서 가져오면 랜딩에 안 쓰는 Anton · 목록 글꼴(36KB)까지 첫 화면에서 미리 받아서 뗌
// 둘 다 마포갈비 창이 뜰 때만 받음. 창 글자를 바꾸면 art/font_subset.js 의 POP · SAY 를 고치고 다시 만들기

// 창 제목 "마포갈비 아주머니의 분노": 검은고딕 (사장님이 보낸 게임 "아이템 획득" 글씨처럼 시커먼 고딕, 2026-11-27). 제목 글자만 남긴 파일 (pop)
export const popFont = localFont({ src: "../app/fonts/BlackHanSansPop.woff2", weight: "400", preload: false });

// 창 가운데 "왔니?": 나눔스퀘어 Bold (OFL). 쓰는 글자만 남긴 파일 (say, 원본 = art/fonts/NanumSquareB.woff2)
export const hintFont = localFont({ src: "../app/fonts/NanumSquareSay.woff2", weight: "700", preload: false });
