import type { Metadata } from "next";
import "./globals.css"; // 공용 스타일 (모든 페이지에 적용)

// 브라우저 탭 제목 등
export const metadata: Metadata = {
  title: "RUMEG RECORDS",
  description: "서울역 근처 카페바 루멕",
};

// 새로고침 때 라운지가 잠깐 보이는 것 막기:
// 화면 코드(React)가 준비되기 전에 주소 끝 표시(#wall 등)를 먼저 읽어서 <html data-screen="wall"> 처럼 표시
// → globals.css 가 그 화면 배경으로 라운지를 바로 덮음 (배경 그림도 이때부터 받기 시작)
// 표시 목록은 app/main/page.tsx 의 SCREEN_HASH 와 같아야 함
const EARLY_SCREEN = `(function(){
  if (location.pathname !== "/main") return;
  var h = location.hash.split("-")[0]; // "#news-3"(신문 3호) → "#news"
  if (h === "#wall" || h === "#letters" || h === "#photos" || h === "#lp" || h === "#shop" || h === "#drinks" || h === "#cafe" || h === "#staff" || h === "#santa") document.documentElement.setAttribute("data-screen", h.slice(1));
})();`;

// 모든 페이지를 감싸는 뼈대. children 자리에 각 페이지가 들어감
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: 위 코드가 html에 표시를 먼저 붙여도 React가 "다르다"고 경고하지 않게
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY_SCREEN }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
