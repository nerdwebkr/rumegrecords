// ── 라운지 라디오 곡 목록 (useRadio.ts 가 씀, 2026-11-25) ── 위에서부터 차례로 나오고 끝나면 처음으로. 순서는 줄만 옮기면 됨
// src = 노래 파일: public/audio/ 에 넣고 "/audio/파일이름.mp3" (영문·띄어쓰기 없이)
// vol = 소리 크기(0~1): 곡마다 원래 크기가 달라서 비슷하게 들리게 맞춘 값 (전체를 키우고 줄이려면 다 같이 바꾸기. 아이폰은 이 값이 안 먹음)
// ⚠ 2026-11-28 사장님: 노래 8곡은 저작권 허락을 못 받아서 전부 뺌 → 나중에 루멕 음성 녹음 등으로 채울 예정 ("누군가의 숨겨진 음성메시지")
//   지금은 비어 있어서 라디오 버튼을 눌러도 소리가 안 남. 뺀 노래 파일 = art/audio_removed/ (배포 안 됨), 예전 목록:
//   Tell Me Why 0.60 · Dumbest Girl Alive 0.28 · Hit Stick 0.44 · If I Say I Love You 0.37 · 도둑 고양이 0.34 · 둘이서 (Two Of Us) 0.41 · 사랑한다는 흔한 말 0.86 · 일기 0.44
//   채울 때: 녹음 파일을 public/audio/ 에 넣고 아래에 { title: "제목", src: "/audio/파일.mp3", vol: 0.5 } 줄을 더하기
export const PLAYLIST: { title: string; src: string; vol: number }[] = [];
