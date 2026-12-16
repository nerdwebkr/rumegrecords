"use client";

import { useEffect, useState, type ComponentType } from "react";

// ── 누를 때 받아오는 화면 (2026-12-17 최적화, 그 전 = next/dynamic) ──
// 쓰는 법: const Letters = screen(() => import("@/components/Letters"));  →  <Letters … /> 는 똑같이, 미리 받기는 Letters.load()
// 왜 next/dynamic 이 아니고: dynamic 은 코드를 이미 받아 놨어도 처음 열 때 "기다리는 중" 화면을 한 번 거치는데,
//   React 가 그 다음 화면을 일부러 0.3초 늦게 보여 줌 (깜빡임 막기 규칙) → 모든 화면이 0.3초씩 늦게 열렸음. 이건 받아 놨으면 누르자마자 뜸
type Mod<P> = { default: ComponentType<P>; WARM?: string[] }; // WARM = 그 화면이 처음 보여 주는 큰 사진 주소 (미리 받기용)
export function screen<P extends object>(get: () => Promise<Mod<P>>) {
  let Got: ComponentType<P> | null = null; // 받아 둔 화면
  const load = () => get().then((m) => { Got = m.default; return m; });
  function Screen(props: P) {
    const [, redraw] = useState(0);
    useEffect(() => {
      if (Got) return;
      let on = true;
      load().then(() => { if (on) redraw(1); }, (e) => { if (on) redraw(() => { throw e; }); }); // 못 받으면 오류 화면 (dynamic 과 같게)
      return () => { on = false; };
    }, []);
    return Got ? <Got {...props} /> : null;
  }
  Screen.load = load;
  return Screen;
}
