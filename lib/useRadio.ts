// 라운지 라디오 음악 (2026-11-25): 재생/멈춤 · 다음 곡 · 한 곡 끝나면 자동으로 다음 곡
// 곡 목록 = lib/playlist.ts. 노래는 파일을 통째로 받아서 틂
//   (배포 서버 Cloudflare 가 조각 전송(Range)을 안 해 줘서 아이폰은 주소로 바로 틀면 안 나올 수 있음)
import { useEffect, useRef, useState } from "react";
import { PLAYLIST } from "./playlist";

// 아주 짧은 무음 (아이폰은 누른 순간 바로 소리를 틀어야 허락해 줌 → 노래를 받는 동안 이걸 먼저 틀어 둠)
const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
const SONGS = PLAYLIST;

// on = 라디오가 보이는 동안(불 꺼짐). 불을 켜면 멈춤
export function useRadio(on: boolean) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const files = useRef(new Map<string, Promise<string>>()); // 받아 둔 노래 (주소 → 브라우저 안 임시 주소)
  const ask = useRef(0);                                    // 가장 최근에 누른 것만 트는 번호표
  const [cur, setCur] = useState(0);                        // 지금 곡 (SONGS 순서)
  const [playing, setPlaying] = useState(false);

  function load(src: string) {
    let p = files.current.get(src);
    if (!p) {
      p = fetch(src).then((r) => { if (!r.ok) throw new Error(src); return r.blob(); }).then((b) => URL.createObjectURL(b));
      p.catch(() => files.current.delete(src)); // 실패하면 다음에 다시 받게
      files.current.set(src, p);
    }
    return p;
  }
  function stop() { ask.current++; setPlaying(false); audio.current?.pause(); }
  // i 번 곡 틀기 (멈췄던 같은 곡이면 이어서, restart = 처음부터)
  async function play(i: number, restart = false) {
    const t = SONGS[i];
    if (!t) return;
    if (!audio.current) {
      const a = (audio.current = new Audio());
      a.onended = () => { if (a.src.startsWith("blob:")) nextRef.current(); }; // 끝나면 다음 곡
      a.src = SILENT; a.play().catch(() => {});                                // 아이폰 허락 받아 두기
    }
    const a = audio.current, my = ++ask.current;
    setCur(i); setPlaying(true);
    if (restart) a.pause(); // 다음 곡을 받는 동안 앞 곡이 계속 나오지 않게
    try {
      const url = await load(t.src);
      if (my !== ask.current) return; // 그사이 다른 걸 눌렀음
      a.volume = t.vol; // 곡마다 소리 크기 맞춤
      if (a.src !== url) a.src = url; else if (restart) a.currentTime = 0;
      await a.play();
    } catch { if (my === ask.current) stop(); } // 못 받았거나 브라우저가 막으면 꺼진 상태로
  }
  const toggle = () => (playing ? stop() : play(cur));
  const next = () => { if (SONGS.length) play((cur + 1) % SONGS.length, true); }; // 한 곡뿐이면 처음부터
  const nextRef = useRef(next);
  useEffect(() => { nextRef.current = next; });

  // 불을 켜면 멈춤 / 불을 끄면 지금 곡 미리 받기 (라디오가 나타난 다음)
  useEffect(() => {
    if (!on) return stop();
    const t = setTimeout(() => { if (SONGS[cur]) load(SONGS[cur].src).catch(() => {}); }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
  // 나오는 동안 다음 곡도 미리 받아 둠 (누르거나 끝났을 때 바로 이어지게)
  useEffect(() => {
    if (!playing || SONGS.length < 2) return;
    const t = setTimeout(() => { load(SONGS[(cur + 1) % SONGS.length].src).catch(() => {}); }, 3000);
    return () => clearTimeout(t);
  }, [playing, cur]);
  useEffect(() => () => audio.current?.pause(), []); // 페이지를 나가면 멈춤

  return { playing, song: SONGS[cur], toggle, next };
}
