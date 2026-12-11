// ── LP 목록 받아오기 (2026-11-20 LpShelf.tsx 에서 떼어 냄) ──
// 왜 따로: 라운지(page.tsx)가 "LP 목록 미리 받기"(preloadLps)만 쓰는데, LpShelf.tsx 에서 가져오면 LP장 화면 코드 전체가
//   첫 화면에 같이 실려서 느려짐 → 이 작은 파일만 가져오게
// LP장 화면(components/LpShelf.tsx)도 여기서 가져다 씀

// LP 한 장 (lps.json 한 칸)
export type Lp = {
  id: string;
  title: string;
  artist: string;        // 화면에 나오는 가수 이름. 해외 가수는 본 이름 (예: "ABBA", "竹内まりや")
  artist_ko?: string;    // 해외 가수의 한글 이름 (예: "아바") — 화면엔 안 나오고 검색에만 씀 (2026-11-10)
  year: number | null;   // 모르면 null
  category: string;      // lps.json 의 분류 (아래 TABS 에서 묶음)
  cover: string;         // 표지 주소
  intro: string;         // 한 줄 소개
  check: boolean;        // 정보 확인 필요 표시 (화면엔 안 씀)
  pick: boolean;         // 이번 달 추천
  review: string;        // 직원 감상평 (없으면 "")
  reviewer: string;      // 감상평 쓴 직원 (예: "1호기")
  tracks: string[];      // 대표곡
  story: string;         // 앨범 비하인드
  yt?: string;           // 대표곡 유튜브 영상 id (있으면 LP장 분류 화면에서 판 누르면 이 곡 재생, 2026-11-29)
  ytTrack?: string;      // 그 대표곡 이름
};

// 작은 표지 주소 (public/images/lp/s/, 300px)
export const smallCover = (cover: string) => cover.replace(/\/([^/]+)$/, "/s/$1");

// LP 목록 받아오기를 한 번만 하고 결과를 기억해 둠 (2026-11-14)
// 라운지가 다 뜬 뒤 미리 받아 두면(page.tsx 의 preloadLps) LP장을 눌렀을 때 기다리지 않음
let lpsPromise: Promise<Lp[]> | null = null;
export function loadLps() {
  // cache: "no-cache" = 매번 서버에 "바뀌었어?" 물어봄 → lps.json 고치면 바로 반영 (안 바뀌었으면 다시 안 받아서 가벼움)
  // (배포 후 lps.json 만 고쳤을 때 손님 브라우저가 예전 목록을 계속 쓰지 않게)
  lpsPromise ??= fetch("/data/lps.json", { cache: "no-cache" })
    .then((r) => { if (!r.ok) throw new Error(); return r.json() as Promise<Lp[]>; })
    .catch((e) => { lpsPromise = null; throw e; }); // 실패하면 기억 지움 → 다음에 다시 시도
  return lpsPromise;
}
// 라운지에서 부르는 "미리 받아 두기". 이번 달 추천 판 표지(첫 화면에 보이는 것)도 같이 미리 받음
export function preloadLps() {
  loadLps().then((d) => {
    d.filter((lp) => lp.pick).forEach((lp, i) => {
      new Image().src = i === 0 ? lp.cover : smallCover(lp.cover); // 맨 앞 큰 칸만 큰 표지
    });
  }).catch(() => {}); // 미리 받기는 실패해도 그만 (LP장 열 때 다시 받음)
}
