import LandingRide from "@/components/LandingRide";

// 첫 주소(/) = 랜딩: 선을 그려 썰매 탄 아이들을 루멕 문으로 보내면 라운지(/main)가 켜짐 (2026-11-27 사장님)
// 사이트 주소로 들어올 때마다 이 화면부터, /main 으로 바로 오면 건너뜀
// (그 전 2026-10-31 ~ = 바로 /main 으로 보냄 art/landing/page.redirect.backup.txt / 외관 밤 사진 + 미닫이 문 첫 화면은 app/_landing/ 에 보관)
// 첫 화면 그림은 LandingRide 가 처음 보내는 글(HTML)에 바로 들어 있어서 화면 코드가 뜨기 전부터 받음 (2026-12-11, 그 전 = 여기서 preload 로 미리 받기 목록을 따로 적음 — 폰·컴퓨터 그림이 나뉘면서 뺌)
export default function Home() {
  return <LandingRide />;
}
