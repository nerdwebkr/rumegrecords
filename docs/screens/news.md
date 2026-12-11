# 루멕 신문 (보관용, 지금 라운지에서 안 열림)

- `components/RumegNews.tsx` + `.module.css` — **(2026-11-25 라운지에서 뺌 — 손님 기사 기능은 나중에 생각해 보고 다시 넣기로. 코드·내용은 남김, 격자 CSS 는 이달의 술과 바이츠가 같이 씀)** 편지 그림(`letters`) = **루멕 신문** 전체 화면 (2026-11-03 시작, hash `#news`). 루멕 소식·손님 소개 등을 담는 주간 신문.
- **지금 스타일 (2026-11-10 사장님이 보여준 잡지형 레이아웃 레퍼런스 — 흰 종이 + 얇은 검은 선 격자)**: 라운지 베이지(#ebe7df, 2026-11-10 쿨톤으로) 위 흰 종이, 종이 안은 1.5px 검은 선 격자(`.row`마다 위 선, 칸끼리 왼쪽 선), 네 귀퉁이 작은 기울인 글씨(RUMEG.RECORDS ON INSTAGRAM · 면 번호 01/02 · LAST PAGE/NEXT PAGE = 면 넘기기), 아주 큰 얇은 숫자 01·02, 영문 대문자 큰 제목, 기울인 작은 글씨, 동그라미 화살표(`ArrowCircle`)·위치 핀 SVG.
  - 글꼴 = Outfit(영문·숫자, 가변, `editLatin` → CSS 변수 --f-outfit) + Pretendard Regular·SemiBold(한글, `editKo` → --f-pretendard), 둘 다 OFL, `app/fonts/Outfit.woff2`(26KB)·`PretendardRegular/SemiBold.woff2`(각 약 225KB, 한글 2350자+KS 기호+영문). 신문 열 때만 받음.
  - 1면(01): 메뉴 줄(≡ · NO.01 · 날짜 · GUEST · 가운데 로고 logo.webp · PLAYLIST · SEOUL STATION · CAFE & BAR · ↗인스타) → 빈 띠 → 첫 손님 큰 사진 | 이름·한마디·위치 + 아래 두 칸(소개 | 바로가기 목록+화살표 → 2면) → "MEET THE GUESTS · 01" → 빈 칸·사진·묻고 답하기 2×2 → ✱ 띠 → 둘째 손님부터 "ABOUT OUR GUEST"(글 · 흑백 사진+이름 · 세로 반복 글씨 RUMEG GUEST).
  - 2면(02): 메뉴 줄 → "02 · RUMEG PLAYLIST" → ✱ 띠 → 한마디 + "THIS WEEK ON THE TABLE" → 추천곡 목록(01. 곡 BY 가수) | LISTEN AT RUMEG → 광고 칸 2×2(`ads`, dark = 검은 칸).
  - 폰(≤759px): 칸들 위아래로 쌓기, 메뉴 줄은 ≡·호수·로고·↗만, 세로 글씨·빈 칸 숨김.
- 한 호 = 1면 + 2면. 신문 아래 "01 | 02" 네모 버튼(또는 귀퉁이 LAST/NEXT PAGE)으로 넘김 = 애니메이션 없이 바로 바뀜 + 맨 위로 (`turnTo`, 2026-11-04 사장님 "애니메이션 빼줘"). 호 바꾸면 1면부터. 신문지 크기 고정: `.paper` aspect-ratio 1200/1594 + 1면·2면을 같은 칸에 겹쳐 두고 안 보는 면은 숨김(`.faces`·`.face`·`.faceHidden`).
- 내용 = `ISSUES` 배열(호마다 `no`·`date`·songs·guests(name·tag·photo·quote·qa)·ads(title·big·lines·dark)). 지금은 1호 하나(`LATEST`, 글·사진은 예시 album/01·05). (사장님 이미지 + Supabase 계획은 2026-11-26 에 안 하기로, 원문은 docs/history.md "옛 할 일 목록")
- 지난 호 목록: 컴퓨터(1000px↑) = 왼쪽 사이드바 "ISSUES"(달마다 묶음, NO.01 + 날짜 + 손님 이름, 지금 호는 검은 칸, sticky) / 1000px 아래 = 오른쪽 위 "NO.01 ▾" → 왼쪽 서랍. 신문 아래 "‹ NO.00 · NO.02 ›".
- 주소 = `#news-호수` (링크 공유·새로고침해도 그 호). page.tsx `isScreenHash`·layout.tsx 첫 스크립트는 "-" 앞만 봄. ⚠ 지금은 SCREEN_HASH 와 layout.tsx 에 news 가 없어서 `#news` 로 들어가도 안 열림 — 다시 넣을 때 세 곳(SCREEN_HASH·layout·globals.css) 맞추기. RumegNews.tsx `startHash`가 처음 주소를 미리 기억해 둠.

옛 방식·해 봤다가 뺀 것 = `docs/history.md`
