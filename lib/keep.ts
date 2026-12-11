// 새로고침해도 보던 자리 그대로 (2026-11-24 버그: 지구본에서 새로고침하면 전 화면으로 돌아갔음)
// 브라우저는 뒤로가기 기록 칸마다 작은 메모(history.state)를 새로고침해도 기억해 줌 → 거기에 "지금 보던 것"을 적어 둠
// keep = 지금 칸에 적기 (새 칸은 안 쌓임 → 뒤로가기 횟수는 그대로), kept = 읽기
export function keep(patch: Record<string, unknown>) {
  try { history.replaceState({ ...history.state, ...patch }, ""); } catch {} // 너무 자주 적으면 막는 브라우저(사파리)가 있어서 try
}
export function kept<T>(key: string): T | undefined {
  return typeof window === "undefined" ? undefined : (history.state?.[key] ?? undefined);
}
