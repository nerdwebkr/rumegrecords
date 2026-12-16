"use client";

// 바 선반 4개 = 술 메뉴 한 창 (2026-11-23 사장님 "하나로 묶고 검색창 컨셉으로")
// 어느 선반을 눌러도 같은 창: 처음 = 검색 첫 화면 → 연관 검색어(위스키·칵테일·하이볼·맥주·와인)·검색 결과로 각 술 페이지
// 왜 따로 파일: 라운지(page.tsx)가 메뉴 데이터를 직접 가져오면 첫 화면에 같이 실림 → 선반 누를 때만 받아오게 (page.tsx 의 dynamic)
import BarMenu from "./BarMenu";
import { WHISKY_MENU } from "./whiskyData";
import { COCKTAIL_MENU, WINE_MENU, BEER_MENU, BITES_MENU } from "./barMenusData";
import { COFFEE_MENU, DRINK_TEA_MENU, DESSERT_MENU } from "./cafeMenusData";

// 안주 = 2026-12-01 / 커피·음료·티·디저트 = 같은 날 "Search 에서 커피·디저트도" (카페 메뉴 창 cafeMenus.tsx 와 같은 데이터)
const MENUS = [WHISKY_MENU, COCKTAIL_MENU, BEER_MENU, WINE_MENU, BITES_MENU, COFFEE_MENU, DRINK_TEA_MENU, DESSERT_MENU];

export { WARM, warmFonts } from "./BarMenu"; // 라운지에서 미리 받을 것 (page.tsx warmScreen)

// panel·slideIn·leaving·onPanelClose = 라운지·바 오른쪽 위 "Search" 로 열었을 때 = 오른쪽 반쪽 창 (BarMenu 참고, 2026-12-01)
export default function Drinks({ onClose, panel, slideIn, leaving, onPanelClose }: { onClose: () => void; panel?: boolean; slideIn?: boolean; leaving?: boolean; onPanelClose?: () => void }) {
  return <BarMenu menus={MENUS} onClose={onClose} panel={panel} slideIn={slideIn} leaving={leaving} onPanelClose={onPanelClose} />;
}
