import type { MapData } from "./worldScene";

// ── 술 지구본에 필요한 것 받기 (2026-12-17 최적화, 그 전 = WorldMap.tsx 안에서 지구본을 연 다음에야 받기 시작) ──
// 3D 장면 코드(three.js) + 지도 파일을 같이 받고 기억해 둠 → 술 메뉴 첫 화면(BarMenu.tsx)이 미리 부르고, 지구본(WorldMap.tsx)은 받은 걸 그대로 씀
// 왜 따로 파일: 술 메뉴가 WorldMap.tsx 나 worldScene.ts 를 바로 가져오면 무거운 3D 코드가 메뉴에 같이 실려서
const MAP_V = 5; // 지도 파일(drinkmap.json)을 새로 만들 때마다 1 올리기 → 열어 둔 화면이 예전 지도를 안 씀

const get = () => Promise.all([
  import("./worldScene"),
  fetch(`/data/drinkmap.json?v=${MAP_V}`).then((r) => { if (!r.ok) throw new Error("map"); return r.json() as Promise<MapData>; }),
]);
let got: ReturnType<typeof get> | null = null;
export const loadGlobe = () => (got ??= get().catch((e) => { got = null; throw e; })); // 못 받으면 잊어버림 → 다음에 다시 시도
