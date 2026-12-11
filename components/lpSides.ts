// ── LP장 턴테이블 = 이달에 루멕 직원들이 추천하는 곡 (앞면 A · 뒷면 B) ── 2026-11-29 사장님
// 턴테이블을 누르면 A면 첫 곡부터 차례로 재생 (한 면이 끝나면 멈춤, 판 아래 "A면 ⇄ B면" 으로 뒤집기)
// lp = 그 곡이 실린 LP (public/data/lps.json 의 id) → 재생 중에 오른쪽 위 창에 그 LP 정보
// yt = 유튜브 영상 주소의 v= 뒤 11글자 (https://www.youtube.com/watch?v=여기). 공식 채널·음원 영상으로
// ⚠ 지금은 임시 = 12월 추천 LP 7장의 대표곡 (사장님이 곡 목록을 주면 바꾸기). 팻 분 영상은 공식인지 확인 필요
// 몇 월 플레이리스트인지 (재생 창 목록 위 "루멕의 12월 플레이리스트", 2026-11-29). 곡을 바꿀 때 같이 바꾸기
export const SIDES_MONTH = 12;

export type SideTrack = { lp: string; track: string; yt: string };

export const SIDES: Record<"A" | "B", SideTrack[]> = {
  A: [
    { lp: "yoojaeha-saranghagi", track: "사랑하기 때문에", yt: "6O8oM-vPRtY" },
    { lp: "elvis-blue-hawaii", track: "Can't Help Falling in Love", yt: "vGJTaP6anOU" },
    { lp: "fugees-the-score", track: "Killing Me Softly With His Song", yt: "oKOtzIo-uYw" },
    { lp: "leesunhee-saranggi", track: "나 항상 그대를", yt: "UgIVYrCFcSM" },
  ],
  B: [
    { lp: "pat-boone-white-christmas", track: "White Christmas", yt: "XRWKg9kwP5o" },
    { lp: "trainspotting-ost", track: "Lust for Life - Iggy Pop", yt: "vYZ-n8L0AaI" },
    { lp: "daniel-caesar-son-of-spergy", track: "Who Knows", yt: "Wzn4BLtE73o" },
  ],
};
