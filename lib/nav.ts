// 화면 안 이동 + 뒤로가기 기록 (2026-11-24 사장님 "← 는 진짜 뒤로가기, 옆에 홈 버튼")
// 화면 안에서 어디로 들어갈 때마다 push 로 기록을 한 칸 쌓음. depth = 그 화면 처음에서 몇 칸 들어왔는지
//   ← (goBack)  = 바로 전에 보던 것으로 한 칸 (휴대폰·브라우저 뒤로가기와 똑같음)
//   홈 (goHome) = 그 화면 처음으로 한 번에 (depth 칸만큼 뒤로). 이미 처음이면 라운지·바로 나감
// 뒤로 가면 popstate 신호가 오고, 화면은 usePop 에서 기록 메모(history.state)를 읽어 맞춤
import { useEffect, useRef } from "react";
import { keep } from "./keep";

// 뒤로가기가 끝나길 기다리는 중 — 그동안 또 눌러도 무시 (두 번 되면 라운지나 사이트 밖으로 나가 버림)
// 끝났다는 신호(popstate)가 안 와도 0.6초 뒤엔 풀림
let busy = false;
let timer: ReturnType<typeof setTimeout> | undefined;
if (typeof window !== "undefined") window.addEventListener("popstate", () => { busy = false; clearTimeout(timer); });

export const depth = () => (history.state?.depth as number | undefined) ?? 0;

// 몇 칸 뒤로 (n = -1 이면 한 칸)
export function travel(n: number) {
  if (busy || !n) return;
  busy = true;
  clearTimeout(timer);
  timer = setTimeout(() => { busy = false; }, 600);
  history.go(n);
}

// 들어가기: 기록 한 칸 쌓기. scroller 를 주면 지금 내린 자리를 적어 둠 (뒤로 오면 그 자리로). 뒤로가기 처리 중이면 false
export function push(patch: Record<string, unknown>, scroller?: HTMLElement | null, url = location.href) {
  if (busy) return false;
  if (scroller) keep({ scroll: scroller.scrollTop });
  history.pushState({ ...history.state, ...patch, depth: depth() + 1 }, "", url);
  return true;
}

// 지금 칸을 바꾸기만 (새 칸 안 쌓음 → ← 누르면 들어오기 전으로). 뒤로가기 처리 중이면 false
export function swap(patch: Record<string, unknown>) {
  if (busy) return false;
  keep(patch);
  return true;
}
// 홈 = 라운지·바로 한 번에 (술 메뉴, 2026-11-25 사장님 "홈 누르면 무조건 Bar로")
export const goOut = (exit: () => void) => { if (history.state?.rumegScreen) travel(-(depth() + 1)); else exit(); };

// ← : 진짜 뒤로가기
export const goBack = (exit: () => void) => { if (history.state?.rumegScreen) travel(-1); else exit(); };
// 홈 : 그 화면 처음으로, 이미 처음이면 나가기
export const goHome = (exit: () => void) => { const d = depth(); if (d > 0) travel(-d); else goBack(exit); };

// 뒤로·앞으로 갔을 때 할 일
export function usePop(fn: () => void) {
  const ref = useRef(fn);
  useEffect(() => { ref.current = fn; });
  useEffect(() => {
    const on = () => ref.current();
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
}

// 뒤로 왔을 때 보던 자리로 내려 줌 (내용이 다시 그려진 다음)
export function restoreScroll(el: HTMLElement | null) {
  const y = history.state?.scroll;
  if (el && typeof y === "number") requestAnimationFrame(() => el.scrollTo({ top: y, behavior: "instant" }));
}
