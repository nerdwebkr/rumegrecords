"use client";

// 바 컵·케이크 그림 = 카페 메뉴 창 (2026-12-01 사장님 "술 페이지처럼 똑같은 구조로 음료·디저트 페이지")
// 술 메뉴와 같은 화면(BarMenu.tsx)을 cafe 설정으로 씀: 탭 = 커피 · 음료·티 · 디저트, 검색은 카페 메뉴 안에서만
// 왜 따로 파일: 라운지(page.tsx)가 메뉴 데이터를 직접 가져오면 첫 화면에 같이 실림 → 컵·케이크 누를 때만 받아오게 (page.tsx 의 dynamic)
import BarMenu from "./BarMenu";
import { COFFEE_MENU, DRINK_TEA_MENU, DESSERT_MENU } from "./cafeMenusData";

const MENUS = [COFFEE_MENU, DRINK_TEA_MENU, DESSERT_MENU];

export default function Cafe({ onClose }: { onClose: () => void }) {
  return <BarMenu menus={MENUS} onClose={onClose} cafe />;
}
