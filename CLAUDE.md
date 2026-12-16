# RUMEG RECORDS 웹사이트 (Next.js)

서울역 근처 카페바 루멕(Rumeg Records)의 사이트. 손그림 일러스트 기반 "클릭형 가게" 컨셉.
처음엔 바닐라 JS + Express + MariaDB(GCP VM)로 만들었다가, 무료 배포를 위해 Next.js로 옮김.

## 사용자 (김사장)
- 비전공 개발 입문자. 어려운 용어는 바로 쉽게 풀어 설명, "왜 필요한지"부터, 핵심만 짧게, 반말.
- 코드는 항상 완성된 형태로, 한국어 주석으로 줄 설명.
- Karpathy 원칙: 애매하면 코딩 전에 먼저 물어보기. 요청 안 한 기능 추가 금지. 고칠 코드만 건드리기. 바꾼 것과 이유 명시.
- 검사는 고친 부분 + 그걸 같이 쓰는 화면만 (공용 파일 page.tsx·lib/nav.ts·lib/keep.ts·globals.css 를 고치면 연결된 화면까지). 전체 검사·코드 다듬기는 "최적화" 부탁받을 때만 (2026-11-25 사장님).

## 스택 · 환경변수
- Next.js 16 (App Router, TypeScript), CSS Modules + globals.css. Tailwind 안 씀.
- DB: Supabase (Postgres). 서버(Route Handler)에서만 service_role 키로 접근(`lib/supabase.ts` — 서버 전용 Supabase 클라이언트). 브라우저는 DB 직접 안 만짐.
- 환경변수: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_KEY`, `RESEND_API_KEY`(옷 주문 메일) (.env.example 참고). 로컬은 `.env.local`, 배포는 `wrangler secret put` 또는 Cloudflare 대시보드.
- 실행: `npm install` → `cp .env.example .env.local`(Supabase 값 + ADMIN_KEY 채우기) → `npm run dev` = http://localhost:3000 / `npm run preview` = Cloudflare Workers 환경으로 로컬 실행
- 폰 화면 보기 = 크롬 F12 → Ctrl+Shift+M / 진짜 휴대폰은 같은 와이파이에서 http://컴퓨터IP:3000/main (next.config.ts allowedDevOrigins)

## 배포 (사장님이 "배포해줘" 할 때만)
- Cloudflare Workers via @opennextjs/cloudflare, `npm run deploy`(wrangler login 먼저). 무료·상업용 OK·콜드스타트 없음. Vercel Hobby는 비상업용 약관이라 안 씀.
- 주소: https://rumegrecords.com (+ www, 2026-12-01 가비아 도메인 → 네임서버 Cloudflare, wrangler.jsonc `routes` custom_domain) · 예전 workers.dev 주소는 끔(`workers_dev: false`, 2026-12-01) (Worker 이름 `rumeg`)
- ⚠ 여기서 바로 하면 `.open-next/assets` 가 잠겨 EPERM → OneDrive 밖 임시 폴더에 robocopy(`/XD .open-next .next .git art .wrangler`)해서 거기서 `npm run deploy` (그 폴더 node_modules 가 윈도우 임시 정리로 깨지면 "Cannot find module" → 그 폴더에서만 node_modules 지우고 `npm ci`, 2026-12-05)
- 마지막 배포 = 2026-12-17 `f6fffee3-343f-4e49-9446-eea6d3836c4c` (속도 17차 = 지구본·화면 열기·랜딩) (예전 것 = docs/history.md)
- 배포는 꼭 `npm run deploy` 로 (빌드 + `scripts/static-home.mjs` = 첫 화면 글을 파일로 두기 + 올리기. wrangler 만 따로 쓰면 이게 빠져 첫 화면이 다시 느려짐)
- 사이트만 그때로 되돌리기: `npx wrangler rollback f6fffee3-343f-4e49-9446-eea6d3836c4c --name rumeg` (속도 17차 하기 전 = b65a1d4f-bf6b-4883-949a-8a1915b63d01)

## 꼭 지킬 규칙
- 새 전체 화면 = page.tsx `SCREEN_HASH` · `app/layout.tsx` 첫 스크립트 · `globals.css` `data-screen` 세 곳 맞추기. 안쪽 단계가 있으면 `lib/nav.ts`(뒤로가기)·`lib/keep.ts`(새로고침) 방식으로. 불러오기 = `lib/screen.tsx` `screen()`(next/dynamic 은 0.3초 늦게 뜸) + page.tsx `WARM_SCREENS`(미리 받기)
- `history.replaceState` 할 때 `history.state` 를 꼭 넘기기 (null 이면 ← 버튼이 고장)
- 자동 생성 파일(`components/xmasPieces.ts`·`public/data/drinkmap.json`·`components/posterSizes.ts`) 직접 고치지 말기 → `art/xmas.js`·`art/drinkmap/make.js`·`art/whisky/posters.js` 로 다시 만들기
- 그림 파일을 같은 이름으로 바꾸면 주소 뒤 `?v=` 올리기 (브라우저가 하루 기억). 장식 = Xmas.tsx, 로고 = BarMenu.tsx `LOGO`, 지구본 지도 = globeData.ts `MAP_V`. 랜딩 = LandingRide.tsx `V` + `art/landing_small.js`(폰용 작은 그림). 라운지·바 그림은 `art/to_webp.js` 로 webp
- 글꼴은 `app/fonts/` 파일로만 (next/font/google 안 씀). 그림 목록 이름·설명에 새 글자를 쓰면 `art/font_subset.js` 로 글꼴 다시 만들기. 술 메뉴·기사 글(Pretendard·나눔명조)은 사이트에서 쓰는 한글만 남김 → 새 한글을 쓰면 `art/font_subset.js` 맨 위 `used` 세 줄 다시. 편지·봉투 그림을 바꾸면 `art/letters/thumbs.js`(벽용 작은 그림)도
- 바 그림 자리를 바꾸면 Snow.tsx `WINDOW` 도 다시 재기. 그림 자리 = `app/main/objs.ts`
- 새 술 = 메뉴 데이터(whiskyData.ts·barMenusData.ts) + 질문지 WhiskyQuiz.tsx `KINDS` 의 그 종류 `taste` (+ 위스키는 지구본 `pins`). 새 달 = monthData.ts `MONTHS` 맨 앞 + LP 는 턴테이블 곡 `components/lpSides.ts` (+ lps.json pick 표시)
- 크리스마스 끝나면 `components/xmasOn.ts` `XMAS_ON = false` (장식 + 선물 상자 이스터에그)
- 화면을 고치면 그 화면 문서(docs/screens)도 고치고, 옛 방식은 docs/history.md 로 옮기기. 이 파일은 길게 늘리지 말기

## 화면별 문서 (고치기 전에 먼저 읽기)
- 라운지·랜턴·라디오·크리스마스 장식·눈·폰 세로·그림 목록 고칠 땐 docs/screens/lounge.md
- 바 그림·카운터·직원 그림·작은 안내창 고칠 땐 docs/screens/bar.md
- 술 메뉴·카페 메뉴(컵·케이크)·검색·결과·취향 질문지·이달의 기사 고칠 땐 docs/screens/drinks.md, 3D 지구본은 docs/screens/globe.md
- LP장 고칠 땐 docs/screens/lp.md, 도감·카메라(편지 벽에서 열림)는 docs/screens/photobook.md, 편지는 docs/screens/letters.md
- 사진첩(바탕화면 · 폴더 · 그림판 · Start 메뉴 게임 = 닷지 게임·지뢰 찾기·포커) 고칠 땐 docs/screens/photos.md, 옷 가게는 docs/screens/shop.md, 직원 소개는 docs/screens/staff.md
- 바 선물 상자 이스터에그(우주 유영) 고칠 땐 docs/screens/santa.md, 뒤로가기·홈·새로고침 유지·전체 화면 열기는 docs/screens/nav.md
- 첫 화면(랜딩, 비탈길 그려 썰매를 루멕 문으로) 고칠 땐 docs/screens/landing.md
- 지금 안 열리는 것: 신문 docs/screens/news.md, 원두 docs/screens/beans.md, 방명록 docs/screens/guestbook.md
- 예전 방식·백업 자리·예전 배포 버전·속도 기록 = docs/history.md / 옛 CLAUDE.md 전체 = docs/CLAUDE.backup.md
- 기능 명세: 전체 기능 목록·결정 사항은 `docs/기능명세.md` (2026-10 1차). 내용은 Supabase에 저장 (1단계 Supabase 대시보드 입력 → 2단계 폰용 관리자 페이지). 메뉴 원본 = docs/위스키메뉴.md·바메뉴.md·원두정보.md

## 공개 전 확인 (⚠)
- 저작권: LP장 선반·턴테이블 방 사진 `public/images/lp/room.webp`(사장님이 준 사진, 남의 집 사진으로 보임 — 출처 모름) · 도감 표지 `album_cover2.webp`(핀터레스트) · 도감 펼친 노트 `binder_open.webp`(출처 모름) · 편지 봉투 사진들(핀터레스트 등) · 편지 벽 14 바스키아 장면(영화)
- 랜딩 눈썰매 아이들 `kids.webp`(사장님이 준 사진을 오림 — 실제 아이들 = 초상권, 출처 모름) · 랜딩 은행나무 `ginkgo1·2.webp`(사장님이 준 사진을 오림, 출처 모름) · 랜딩 루멕·마포갈비 외관 사진 `shop_photo.webp`·`mapo_photo.webp`(사장님이 찍은 것, 옆 가게 간판이 나옴) · 랜딩 마포갈비 창 사진 `grandma.webp`(방송 화면 속 실제 배우, "마포갈비 아주머니"로 씀)
- 옷 가게 첫 창 팀 사진 `public/images/shop/team.webp`(실제 축구팀 단체 보도 사진 = 저작권·경기장·등번호·나이키 로고 그대로, 11명 얼굴은 사장님 셀카로 바꿈, 사장님이 만든 사진 오른쪽 아래 AI 도구 별 표시도 남아 있음)
- 사진첩 그림 폴더 = 손님이 그림판에서 저장한 그림이 모두에게 보임(이상한 그림 = Supabase `drawings` 표·버킷에서 지우거나 `DELETE /api/drawings/:id` + X-Admin-Key) · 사진첩 카메라 = 손님 셀카가 사진 > visitors 에 모두에게 보임(얼굴 = 초상권, 지우기 = `visitor_photos` 표·`visitors` 버킷 또는 `DELETE /api/visitors/:id`). ⚠ 처음 한 번 `supabase/schema.sql` 맨 아래 drawings · visitor_photos 부분을 SQL Editor 에서 Run · 지뢰 찾기 순위 = mines_scores · mines_best Run 끝 (2026-12-06, 이상한 기록 = Table Editor 에서 지우기)
- 사진첩 바탕화면 `public/images/photos/desktop_bg.webp`(사장님이 준 사진 = 윈도우 XP 기본 바탕화면 "Bliss"로 보임 = 마이크로소프트 저작권 + 사진첩 부팅 화면 네 색 깃발·"xp" 글자(PhotoFolders.tsx, 윈도우 XP 로고 따라 함 = 마이크로소프트 상표) + 바탕화면 폴더·카메라·그림판 아이콘 `public/images/photos/icons/`(사장님이 준 윈도우 아이콘 그림을 그대로 오림 = 마이크로소프트 저작권))
- 작업대 포커 호스트(폴라로이드 "양캐리") `public/images/poker/host.webp` + 닷지 게임 1~5호기 얼굴 `public/images/santa/staff1~5.webp` (2026-12-04 사장님이 준 실제 인물 사진 = 본인들 동의 확인, 1호기 사진 속 LP 표지 = 앨범 아트). 포커 카드는 직원 소개 사진(아래 ⚠ 배우 사진)을 씀
- 직원 소개 1~5호기 사진 `public/images/staff/1~5.webp`(5호기 = 2026-12-13 사장님이 준 실제 인물 사진 `art/staff/src/5.jpg`, 본인 동의 확인 · 나머지 1~4호기 = 사장님이 준 사진 = 실제 배우들의 드라마 홍보 사진으로 보임 = 저작권·초상권, 손님이 실제 직원으로 오해할 수 있음)
- (지금 안 씀, 2026-11-28 게임에서 지구 뺌) 산타 게임 지구 사진 `public/images/santa/earth.webp`(사장님이 준 사진, NASA 블루 마블로 보임 = 공공 저작물, 출처 확인)
- 저작권 + 실제 인물: 술 광고 포스터 20장 + 칵테일 밈·영화 장면 9장 + 맥주 3장(스텔라 = 베컴 광고, 아사히 = 옛 광고 모델) + 헤네시 V.S.O.P(병 옆 고양이 사진 2026-12-13, 출처 모름 · 헤네시 상표 라벨) + 와인 10장(단티 모스카토·뱅쇼 = 고양이 밈 2026-12-13, 출처 모름 · 단티 사진 오른쪽 아래 다른 앱 표시 남음 · 블랑코 = 배우 장동건 밈, 록 드 캉달 = 샤토 드 캉달 병 사진) + 하이볼 2장(가쿠 = 산토리 광고 배우, 유자 = 출처 모름) + 김명진·이수민 사진(본인 동의) + 이동준 사진(2026-12-13 기타 든 실제 인물 = 본인 동의 확인, 기타 스티커에 술·밴드 상표) (시그니처 3장 = 실제 인물, ⚠⚠ 보드카 콜린스 = 길에 쓰러진 실제 인물, 갓파더 = 영화 대부, 글렌그란트 = 30년 병, 맥캘란 = 레어 캐스크 병 사진, 발베니 = 다른 바 직원 사진)(몽키숄더 사진은 출처 모름) · 기사 사진 `quiz2.webp`(만화) · `map.webp`(방송)
- 내용 확인(Claude 초안): 이달의 기사 12월 술 이야기(monthData.ts `drinkStory`) · 위스키·칵테일·와인·맥주 설명(check·checkNote) · 질문지 질문·맛 점수 · 지구본 글 · 원두 맛 점수. 지구본 휴대폰 속도 확인

## 다음 할 일 (하나씩 같이)
1. 술 이미지(아직 그린 포스터인 술 → 그림 받으면 art/whisky/src) + 술 정보 창을 사장님 그림으로
2. 와인 메뉴 다듬기(barMenusData.ts) / 로고 큰 원본 받으면 교체
3. 1~5호기 사진 (StaffIntro.tsx, class·level·HP 는 2026-12-04 넣음, 능력치 그래프는 뺌 — 5호기 = 진짜 사진 2026-12-13, 1~4호기는 아직 임시 사진) + 선물 상자 게임 2~4호기 사진 (santaDraw.ts `STAFF_PHOTOS`)
4. 카페 메뉴(바 컵·케이크) 사진·가격 → cafeMenusData.ts (원두는 아직 안 넣음) / (DJ 부스는 2026-12-04 장식으로 뺌)
5. 12월 LP 감상평 7장 (lps.json review·reviewer)
6. 쇼핑몰: 옷 사진 3장·모델(주머니 손 하늘색 사진 + 색 바꾼 합성 2장, art/shop/model.js) 넣음 2026-12-02 → 이름·가격·설명, (사이즈 M·L·XL·XXL + 품절 = 2026-12-04 끝), 사이즈 상세표·안내사항, 주문자 이메일·계좌번호 메일 (자세히 = docs/screens/shop.md)
7. 사진첩 폴더에 사진 추가 (PhotoFolders.tsx `PHOTO_DIRS`)

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
