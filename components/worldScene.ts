// ── 술 세계지도 3D 장면 = 지구본 (three.js, 2026-11-24. 처음 평면 버전은 art/drinkmap/worldScene.flat.ts.backup.txt) ──
// 화면(WorldMap.tsx)은 글·버튼만 맡고, 여기서는 3D 만 맡음: 돌리는 지구본 + 받침대 + 튀어나온 땅 + 술 공장 + 구름·배·종이비행기 + 카메라
// 지도 = public/data/drinkmap.json (만드는 법 art/drinkmap/make.js). 공장은 전부 상자·원통으로 직접 쌓아 만든 것 (모델 파일 없음)
import * as THREE from "three";
import { AREAS, PINS, REGIONS, TYPES, type DrinkType, type Region } from "./drinkMapData";

type Poly = [number, number][][];
export type MapData = { land: Poly[][]; regions: Record<string, Poly[]>; own: Record<string, number>; areas: Record<string, Record<string, Poly[]>> }; // land = 색 번호마다 땅, own = 술의 고향 나라 색 번호, areas = 나라 안 지역 모양

// 지도 색 = 빈티지 지구본 (2026-11-24 사장님): 바랜 청록 바다 + 이웃끼리 다른 바랜 나라 색 5가지(겨자·장미·쑥·구운 흙·자두) + 누런 종이색 남극·그린란드
// 쨍한 책상 지구본 색이었을 때: LANDS f5d95f ef9fa8 93c973 f3ac5c bd9fd4 f6f6f2 / SEA 4d9fd6 / 절벽 d8c9a2 / 물결 8ac6ec
const LANDS = ["#d8b765", "#c9958a", "#a2a878", "#c98f5f", "#a38c94", "#e6dcc4"];
const INK = "#1c1a17", SEA = "#7fa5a6", PALE = "#ece2cb", LAND_SIDE = "#b89f72", HOME = { lon: 127, lat: 37.5 }; // HOME = 루멕(서울)
const FOV = 32, R = 8, D2R = Math.PI / 180; // R = 지구본 반지름

// 경도·위도 → 지구본 위 자리 (r = 가운데에서 거리)
const at = (lon: number, lat: number, r: number, out = new THREE.Vector3()) => { const c = Math.cos(lat * D2R) * r; return out.set(c * Math.sin(lon * D2R), Math.sin(lat * D2R) * r, c * Math.cos(lon * D2R)); };
// 물건을 지구본 표면에 세움 (위 = 바깥쪽, 앞 = 남쪽, 오른쪽 = 동쪽)
const stand = (o: THREE.Object3D, lon: number, lat: number, r: number, turn = 0) => { const u = at(lon, lat, 1), e = new THREE.Vector3(Math.cos(lon * D2R), 0, -Math.sin(lon * D2R)); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(e, u, new THREE.Vector3().crossVectors(e, u))); o.position.copy(u).multiplyScalar(r); if (turn) o.rotateY(turn); };
const EUROPE = { lon: 4, lat: 49 };

const colorOf = (t: DrinkType) => TYPES.find((x) => x.key === t)!.color;

// ── 공장 조각 만들기 ──
const mats = new Map<string, THREE.MeshLambertMaterial>();
const mat = (c: string) => { let m = mats.get(c); if (!m) { m = new THREE.MeshLambertMaterial({ color: c, flatShading: true }); mats.set(c, m); } return m; };
function put(g: THREE.Group, geo: THREE.BufferGeometry, c: string, x: number, y: number, z: number, ry = 0) {
  const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
}
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (r1: number, r2: number, h: number, n = 10) => new THREE.CylinderGeometry(r1, r2, h, n);
function roof(w: number, h: number, d: number) { // 세모 지붕
  const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
  return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2);
}
const tree = (g: THREE.Group, x: number, z: number, s = 1, c = "#6f8f5c") => { put(g, cyl(0.02 * s, 0.03 * s, 0.1 * s, 5), "#7b5a3a", x, 0.05 * s, z); put(g, new THREE.ConeGeometry(0.1 * s, 0.28 * s, 6), c, x, 0.22 * s, z); };
const barrel = (g: THREE.Group, x: number, z: number, y = 0.07) => { const b = put(g, cyl(0.07, 0.07, 0.15, 10), "#9a6a3c", x, y, z); b.rotation.z = Math.PI / 2; const r = put(g, cyl(0.074, 0.074, 0.02, 10), "#3b322a", x, y, z); r.rotation.z = Math.PI / 2; };

type Factory = { group: THREE.Group; made: boolean; smoke: THREE.Mesh[]; smokeAt: THREE.Vector3 | null; pop: number; vel: number; delay: number };

// 안 움직이는 물건은 자리를 한 번만 계산 (2026-12-17 최적화: 그 전엔 600개 넘는 조각의 자리를 매 장면 다시 계산함)
const still = (o: THREE.Object3D) => o.traverse((x) => { x.updateMatrix(); x.matrixAutoUpdate = false; });

// 공장 조각을 f.group 에 쌓음 — 나라를 처음 가리키거나 골라서 공장이 솟을 때 한 번만 (2026-12-17 최적화: 그 전엔 지구본을 열 때 17개를 전부 만들어서 늦게 떴음)
function buildFactory(f: Factory, t: DrinkType, r: Region) {
  const g = f.group;
  let smokeAt: THREE.Vector3 | null = null;
  if (t === "whisky") { // 증류소: 흰 건물 + 탑(킬른) + 굴뚝 + 구리 증류기 + 오크통
    put(g, box(1.1, 0.42, 0.5), "#f7f1e2", 0, 0.21, 0); put(g, roof(1.16, 0.24, 0.6), "#4b4a4c", 0, 0.42, 0);
    put(g, box(0.36, 0.62, 0.36), "#f0e7d2", 0.42, 0.31, 0.2); const p = put(g, new THREE.ConeGeometry(0.34, 0.3, 4), "#4b4a4c", 0.42, 0.77, 0.2); p.rotation.y = Math.PI / 4;
    put(g, box(0.1, 0.1, 0.1), "#f0e7d2", 0.42, 0.93, 0.2); const q = put(g, new THREE.ConeGeometry(0.12, 0.12, 4), "#4b4a4c", 0.42, 1.03, 0.2); q.rotation.y = Math.PI / 4;
    put(g, cyl(0.055, 0.075, 0.9, 8), "#b4573c", -0.38, 0.45, -0.1); smokeAt = new THREE.Vector3(-0.38, 0.95, -0.1);
    put(g, new THREE.SphereGeometry(0.13, 10, 8), "#c9763a", -0.2, 0.13, 0.42); put(g, new THREE.ConeGeometry(0.07, 0.3, 8), "#c9763a", -0.2, 0.36, 0.42);
    barrel(g, 0.1, 0.46); barrel(g, 0.28, 0.46); barrel(g, 0.19, 0.46, 0.2);
    for (const x of [-0.35, -0.1, 0.14]) put(g, box(0.09, 0.13, 0.02), "#54402c", x, 0.2, 0.255);
    if (r.id === "kentucky") { put(g, box(0.8, 0.5, 0.34), "#6b4a31", -0.1, 0.25, -0.52); put(g, roof(0.86, 0.14, 0.4), "#8d8a82", -0.1, 0.5, -0.52); for (let i = 0; i < 4; i++) put(g, box(0.07, 0.07, 0.36), "#2e241b", -0.38 + i * 0.19, 0.3, -0.52); }
    tree(g, -0.62, 0.3); tree(g, 0.74, -0.2, 1.2);
  } else if (t === "wine") { // 포도밭 + 돌집 + 탑
    if (r.id === "georgia") { // 땅에 묻은 흙항아리 크베브리
      for (const [x, z] of [[-0.3, 0.3], [0, 0.38], [0.3, 0.3]] as const) { put(g, new THREE.SphereGeometry(0.15, 10, 8), "#b4683f", x, 0.05, z); put(g, cyl(0.07, 0.1, 0.1, 10), "#a2552f", x, 0.2, z); put(g, new THREE.TorusGeometry(0.075, 0.018, 6, 12).rotateX(Math.PI / 2), "#8f4826", x, 0.25, z); }
    } else for (let a = 0; a < 3; a++) for (let b = 0; b < 6; b++) { put(g, new THREE.IcosahedronGeometry(0.055, 0), b % 2 ? "#6d8a4e" : "#7f9a58", -0.55 + b * 0.22, 0.09, 0.34 + a * 0.16); if (b % 2) put(g, new THREE.IcosahedronGeometry(0.028, 0), "#7a2a4a", -0.55 + b * 0.22, 0.06, 0.38 + a * 0.16); }
    put(g, box(0.8, 0.36, 0.42), "#e9d9b8", 0, 0.18, -0.1); put(g, roof(0.88, 0.2, 0.52), "#b65f3f", 0, 0.36, -0.1);
    put(g, cyl(0.17, 0.17, 0.66, 10), "#e2cfa8", -0.46, 0.33, -0.1); put(g, new THREE.ConeGeometry(0.22, 0.3, 10), "#a8533a", -0.46, 0.81, -0.1);
    put(g, box(0.12, 0.2, 0.02), "#6b4a31", 0.1, 0.1, 0.115); barrel(g, 0.5, 0.12); barrel(g, 0.5, -0.06);
    tree(g, 0.64, -0.35, 1.2, "#5f7f52");
  } else if (t === "beer") { // 벽돌 양조장 + 긴 굴뚝 + 은색 탱크 + 홉 기둥
    const mud = r.id === "iraq"; // 메소포타미아는 흙벽돌 + 계단탑
    if (mud) { put(g, box(0.9, 0.16, 0.7), "#d6b47c", 0, 0.08, -0.1); put(g, box(0.66, 0.16, 0.5), "#cfa96d", 0, 0.24, -0.1); put(g, box(0.4, 0.18, 0.3), "#c79d5f", 0, 0.41, -0.1);
      for (const x of [-0.34, -0.12, 0.1, 0.32]) { put(g, new THREE.SphereGeometry(0.09, 8, 7), "#b4683f", x, 0.09, 0.42); put(g, cyl(0.04, 0.06, 0.08, 8), "#9a5430", x, 0.19, 0.42); }
      put(g, cyl(0.02, 0.03, 0.4, 5), "#7b5a3a", 0.62, 0.2, 0.1); for (let i = 0; i < 6; i++) { const l = put(g, box(0.26, 0.015, 0.06), "#6f8f5c", 0.62, 0.41, 0.1, (i * Math.PI) / 3); l.rotation.z = -0.35; } smokeAt = new THREE.Vector3(0, 0.55, -0.1);
    } else { put(g, box(0.8, 0.5, 0.46), "#b2583f", -0.05, 0.25, 0); put(g, roof(0.86, 0.18, 0.54), "#6d3a2b", -0.05, 0.5, 0);
      put(g, cyl(0.06, 0.09, 1.15, 8), "#9c4a35", -0.36, 0.57, -0.16); put(g, cyl(0.075, 0.075, 0.06, 8), "#f3ead6", -0.36, 1.08, -0.16); smokeAt = new THREE.Vector3(-0.36, 1.2, -0.16);
      for (const x of [0.5, 0.74]) { put(g, cyl(0.11, 0.11, 0.5, 12), "#d9dcd8", x, 0.33, 0.05); put(g, new THREE.ConeGeometry(0.11, 0.12, 12), "#c3c8c4", x, 0.64, 0.05); }
      for (const x of [-0.4, -0.2, 0, 0.2]) { put(g, cyl(0.012, 0.012, 0.46, 4), "#7b5a3a", x, 0.23, 0.45); put(g, new THREE.ConeGeometry(0.07, 0.4, 6), "#86a352", x, 0.25, 0.45); }
      for (const x of [-0.25, 0.0, 0.2]) put(g, box(0.1, 0.14, 0.02), "#f6e3b0", x, 0.3, 0.235); }
  } else { // 그 외: 작은 증류장 + 구리 증류기 + 풍차 날개 대신 도는 향초 바구니
    put(g, box(0.66, 0.36, 0.44), "#e6dcc3", 0, 0.18, 0); put(g, roof(0.74, 0.22, 0.54), "#5d7a63", 0, 0.36, 0);
    put(g, cyl(0.05, 0.06, 0.6, 8), "#8f5a3f", 0.24, 0.5, -0.1); smokeAt = new THREE.Vector3(0.24, 0.85, -0.1);
    put(g, new THREE.SphereGeometry(0.15, 10, 8), "#c9763a", -0.5, 0.15, 0.22); put(g, new THREE.ConeGeometry(0.08, 0.34, 8), "#c9763a", -0.5, 0.42, 0.22);
    if (r.id === "caribbean") for (const [x, z] of [[0.55, 0.25], [-0.5, -0.3]] as const) { put(g, cyl(0.02, 0.035, 0.55, 5), "#8a6a44", x, 0.27, z); for (let i = 0; i < 6; i++) { const l = put(g, box(0.34, 0.015, 0.07), "#5f8f4a", x, 0.55, z, (i * Math.PI) / 3); l.rotation.z = -0.3; } }
    else for (const [x, z] of [[0.5, 0.2], [0.4, 0.4], [0.2, 0.46]] as const) { put(g, new THREE.IcosahedronGeometry(0.1, 0), "#5f7f52", x, 0.09, z); put(g, new THREE.IcosahedronGeometry(0.025, 0), "#3d4a7a", x + 0.06, 0.15, z + 0.05); }
    for (let i = 0; i < 3; i++) { put(g, cyl(0.045, 0.045, 0.16, 8), ["#b5453c", "#d9a04a", "#6f9a86"][i], -0.16 + i * 0.16, 0.08, 0.4); put(g, cyl(0.018, 0.018, 0.08, 6), INK, -0.16 + i * 0.16, 0.2, 0.4); }
  }
  // 연기 (굴뚝이 있으면)
  const smoke: THREE.Mesh[] = [];
  if (smokeAt) for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 1), new THREE.MeshLambertMaterial({ color: "#fffaf0", transparent: true, opacity: 0 })); s.position.copy(smokeAt); g.add(s); smoke.push(s); }
  still(g); g.matrixAutoUpdate = true; for (const s of smoke) s.matrixAutoUpdate = true; // 커졌다 작아지는 묶음과 연기만 매 장면 자리 계산
  g.traverse((o) => { o.userData.id = r.id; });
  f.smoke = smoke; f.smokeAt = smokeAt; f.made = true;
}

export type SceneApi = {
  setFilter(t: DrinkType | null): void;
  setHover(id: string | null): void;          // 이름표에 커서를 올렸을 때
  select(id: string | null, area: string | null): void; // 설명 카드가 열린 나라 · 그 안의 지역
  zoom(f: number): void;
  world(): void;                              // 세계 전체로
  europe(): void;                             // 유럽 가까이
  refit(): void;                              // 제목 칸·버튼이 화면에 놓인 뒤 남은 자리를 다시 재기
  dispose(): void;
};

// 만드는 중간중간 잠깐 쉼 → 창이 열리는 움직임·버튼이 안 멈춤 (2026-12-17 최적화: 그 전엔 한 번에 다 만들어서 화면이 통째로 멈췄음)
const breathe = () => new Promise<void>((ok) => setTimeout(ok));

export async function createScene(canvas: HTMLCanvasElement, data: MapData, opt: {
  calm: boolean;                                                  // 움직임 줄이기 설정
  labels: Map<string, HTMLElement>;                               // 이름표 (나라 id + "europe" + "home")
  pins: Map<string, HTMLElement>;                                 // 양옆 이름표 (술 id · "area:지역")
  lines: Map<string, SVGPolylineElement>;                         // 이름표 ↔ 진짜 자리 잇는 선 (위스키 = 곧은 선, 지역 = 꺾인 선)
  inset: () => { right: number; bottom: number; top: number };    // 설명 카드·위아래 칸이 가리는 크기(px)
  onHover: (id: string | null) => void;
  onPick: (id: string) => void;
  onNear: (near: boolean) => void;                                // 유럽이 보일 만큼 가까운지
  onReady: () => void;                                            // 그릴 준비가 끝나 첫 장면이 나온 때 (그 전엔 "지구본을 꺼내는 중…")
}): Promise<SceneApi> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const phone = matchMedia("(max-width: 700px)").matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.6 : 2));
  renderer.shadowMap.enabled = true;
  renderer.debug.checkShaderErrors = false; // 그래픽 프로그램 검사 글 안 읽음 (2026-12-17 최적화: 읽는 동안 화면이 0.3초 멈췄음)
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.6, 220);
  const sky = new THREE.HemisphereLight("#fffdf6", "#d3cab6", 2.3); scene.add(sky);
  const sun = new THREE.DirectionalLight("#fff1d6", 1.6);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 1024 : 2048) /* 폰은 그림자 그림 1/4 (2026-12-17 최적화) */; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  // ── 지구본 (바다 공 + 먹색 테두리) — 이 묶음이 통째로 돌아감 ──
  const globe = new THREE.Group(); scene.add(globe);
  const sea = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 80), new THREE.MeshLambertMaterial({ color: SEA })); sea.receiveShadow = true; globe.add(sea);
  const rim = new THREE.Mesh(sea.geometry, new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })), RIM = (R + 0.035) / R; scene.add(rim); // 뒤집은 조금 큰 공 = 테두리 선 (바다 공 모양을 RIM 배로 키워 같이 씀)

  // ── 받침대 (놋쇠 고리 + 나무 받침) — 안 돌아감, 가까이 가면 지구에 가려짐 ──
  const base = new THREE.Group(); scene.add(base);
  {
    const brass = "#c79f55", wood = "#6b4a31";
    put(base, new THREE.TorusGeometry(R + 0.72, 0.15, 10, 120), brass, 0, 0, 0);
    put(base, new THREE.SphereGeometry(0.3, 16, 12), brass, 0, R + 0.78, 0); put(base, cyl(0.1, 0.1, 0.8, 10), brass, 0, R + 0.35, 0); put(base, cyl(0.1, 0.1, 0.8, 10), brass, 0, -R - 0.35, 0);
    put(base, cyl(0.32, 0.6, 0.9, 20), wood, 0, -R - 1.25, 0); put(base, cyl(0.75, 0.75, 0.16, 24), brass, 0, -R - 1.72, 0);
    put(base, cyl(2.2, 3.1, 0.5, 40), wood, 0, -R - 2.02, 0); put(base, cyl(3.3, 3.3, 0.28, 40), "#57391f", 0, -R - 2.4, 0);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(5, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#8d8373", transparent: true, opacity: 0.28 })); sh.position.set(0.5, -R - 2.55, 0); base.add(sh);
  }

  // ── 물결 무늬 (한 덩어리) ──
  const waves = new THREE.Group(); globe.add(waves);
  {
    const v: number[] = [], o = new THREE.Object3D(), a = new THREE.Vector3();
    for (let i = 0; i < 170; i++) { // 공 위에 고르게 흩뿌림
      const lat = Math.asin(1 - (2 * (i + 0.5)) / 170) / D2R, lon = (i * 137.508) % 360; if (Math.abs(lat) > 72) continue;
      stand(o, lon, lat, R + 0.012); o.updateMatrix();
      for (let k = 0; k < 12; k++) for (const j of [k, k + 1]) { a.set(j * 0.05 - 0.3, 0, Math.sin(j * 1.05) * 0.04).applyMatrix4(o.matrix); v.push(a.x, a.y, a.z); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); waves.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: "#a5c2c0" })));
  }

  await breathe();
  // ── 땅 : 평평한 조각을 잘게 나눠서 공 모양으로 감쌈 ──
  type P = [number, number];
  const deg = (a: P, b: P) => Math.hypot(a[1] - b[1], (a[0] - b[0]) * Math.cos(Math.min(Math.abs(a[1]), Math.abs(b[1])) * D2R)); // 두 점 사이 각도
  const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const MAX = 4.5; // 이 각도보다 긴 변은 반으로 나눔
  // 긴 변인지: 가로 + 세로가 이미 짧으면 바로 아님 (2026-12-17 최적화, 결과는 같음)
  const long = (a: P, b: P) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > MAX && deg(a, b) > MAX;
  const cutEdge = (a: P, b: P, out: P[]) => { if (long(a, b)) { const m = mid(a, b); cutEdge(a, m, out); cutEdge(m, b, out); } else out.push(b); };
  // 점 자리를 모으는 칸 (꽉 차면 두 배로 늘림, 2026-12-17 최적화: 보통 배열에 모아 합치고 다시 옮겨 담는 것보다 빠름)
  class Dots {
    a = new Float32Array(6144); n = 0;
    add(x: number, y: number, z: number) {
      if (this.n + 3 > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; }
      this.a[this.n++] = x; this.a[this.n++] = y; this.a[this.n++] = z;
    }
    get used() { return this.a.subarray(0, this.n); }
  }
  const attr = (...parts: Dots[]) => { const all = new Float32Array(parts.reduce((m, d) => m + d.n, 0)); let k = 0; for (const d of parts) { all.set(d.used, k); k += d.n; } return new THREE.BufferAttribute(all, 3); };
  // 땅 테두리 변 종류 (고리마다 변 순서대로): 1 = 바닷가(한 나라만 씀), 2 = 국경(색이 다른 두 나라가 같이 씀), 0 = 안 그림. 술의 고향 나라·지역 고리는 여기 없음 = 전부 그림
  const kinds = new Map<Poly[number], Uint8Array>();
  const shapeGeo = (polys: Poly[], h: number) => { // 바닷가 변만 절벽을 세움
    const top = new Dots(), nor = new Dots(), sd = new Dots(), snor = new Dots(), p3 = new THREE.Vector3(), q3 = new THREE.Vector3(), n3 = new THREE.Vector3();
    const L = R - 0.04, H = R + h;
    const add = (p: P) => { at(p[0], p[1], 1, p3); top.add(p3.x * H, p3.y * H, p3.z * H); nor.add(p3.x, p3.y, p3.z); };
    const tri = (a: P, b: P, c: P) => { // 긴 변마다 반으로 (이웃 조각도 같은 변을 똑같이 나누니까 틈이 안 생김)
      const ab = long(a, b), bc = long(b, c), ca = long(c, a), n = +ab + +bc + +ca;
      if (!n) { add(a); add(b); add(c); return; }
      if (n === 3) { const x = mid(a, b), y = mid(b, c), z = mid(c, a); tri(a, x, z); tri(x, b, y); tri(z, y, c); tri(x, y, z); return; }
      if (ab && !bc && !ca) { const x = mid(a, b); tri(a, x, c); tri(x, b, c); return; }
      if (ab && bc) { const x = mid(a, b), y = mid(b, c); tri(x, b, y); tri(a, x, y); tri(a, y, c); return; }
      tri(b, c, a); // 나머지는 한 칸 돌려서 같은 규칙으로
    };
    for (const p of polys) {
      const rings = p.map((r) => r.map(([x, y]) => new THREE.Vector2(x, y))), flat: P[] = p.flat() as P[];
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1))) {
        const a = flat[i], b = flat[j], c = flat[k];
        if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) tri(a, b, c); else tri(a, c, b); // 겉이 바깥을 보게
      }
      for (const r of p) { const kind = kinds.get(r); r.forEach((A, i) => { // 옆면(절벽)
        const B = r[(i + 1) % r.length]; if (A[1] < -89 || B[1] < -89 || (kind && kind[i] !== 1)) return; // 남극 이음새·나라 사이는 절벽 없음
        const pts: P[] = [A]; cutEdge(A, B, pts);
        for (let k = 1; k < pts.length; k++) {
          const a = pts[k - 1], b = pts[k]; at(a[0], a[1], 1, p3); at(b[0], b[1], 1, q3); n3.crossVectors(q3, p3).normalize();
          sd.add(p3.x * L, p3.y * L, p3.z * L); sd.add(q3.x * L, q3.y * L, q3.z * L); sd.add(q3.x * H, q3.y * H, q3.z * H);
          sd.add(p3.x * L, p3.y * L, p3.z * L); sd.add(q3.x * H, q3.y * H, q3.z * H); sd.add(p3.x * H, p3.y * H, p3.z * H);
          for (let m = 0; m < 6; m++) snor.add(n3.x, n3.y, n3.z);
        }
      }); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", attr(top, sd)); g.setAttribute("normal", attr(nor, snor));
    g.addGroup(0, top.n / 3, 0); g.addGroup(top.n / 3, sd.n / 3, 1); return g; // 0 = 윗면 색, 1 = 옆면 색
  };
  const outline = (polys: Poly[], h: number, c: string, o: number, want?: 1 | 2) => { // want = 이 종류 변만 (1 바닷가 · 2 국경), 없으면 전부
    const v = new Dots(), a = new THREE.Vector3();
    for (const p of polys) for (const r of p) { const kind = kinds.get(r); r.forEach((A, i) => {
      const B = r[(i + 1) % r.length]; if (A[1] < -89 || B[1] < -89 || (want && kind![i] !== want)) return;
      const pts: P[] = [A]; cutEdge(A, B, pts);
      for (let k = 1; k < pts.length; k++) for (const q of [pts[k - 1], pts[k]]) { at(q[0], q[1], R + h, a); v.add(a.x, a.y, a.z); }
    }); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", attr(v));
    return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o }));
  };
  const side = new THREE.MeshLambertMaterial({ color: LAND_SIDE, side: THREE.DoubleSide });
  // 같은 변을 두 나라가 쓰면 = 국경, 한 나라만 쓰면 = 바닷가 → kinds 에 적어 둠
  // (2026-12-17 최적화: 점·변에 숫자 번호를 매겨 한 번만 셈. 그 전엔 변마다 "경도,위도|경도,위도" 글자를 만들어 세 번씩 찾아서, 땅 만드는 시간 대부분이 이것이었음)
  {
    type Edge = { n: number; c: number; same: boolean };
    const ids = new Map<number, number>(), edges = new Map<number, Edge>(), rings: [Poly[number], Edge[]][] = [];
    const idOf = (p: P) => { const k = Math.round((((p[0] % 360) + 360) % 360) * 100) * 20000 + Math.round(p[1] * 100) + 9000; let v = ids.get(k); if (v === undefined) ids.set(k, (v = ids.size)); return v; }; // 지도 점은 소수 둘째 자리까지
    data.land.forEach((polys, c) => { for (const p of polys) for (const r of p) {
      const id = r.map(idOf);
      rings.push([r, id.map((a, i) => { const b = id[(i + 1) % id.length], k = Math.min(a, b) * 1e6 + Math.max(a, b); let e = edges.get(k); if (e) { e.n++; e.same = e.c === c; } else edges.set(k, (e = { n: 1, c, same: false })); return e; })]);
    } });
    for (const [r, es] of rings) kinds.set(r, Uint8Array.from(es, (e) => (e.n === 1 ? 1 : e.same ? 0 : 2)));
  }
  const pale = new THREE.Color(PALE), landMats = LANDS.map((c) => new THREE.MeshLambertMaterial({ color: c })), landCols = LANDS.map((c) => new THREE.Color(c));
  for (const [c, polys] of data.land.entries()) {
    await breathe();
    const land = new THREE.Mesh(shapeGeo(polys, 0.09), [landMats[c], side]); land.receiveShadow = true; land.castShadow = true; globe.add(land);
    globe.add(outline(polys, 0.096, INK, 0.5, 1), outline(polys, 0.095, INK, 0.16, 2)); // 바닷가 진하게, 국경 옅게
  }
  await breathe();

  const twoStep = (id: string | null) => AREAS.some((a) => a.region === id); // 지역 → 위스키 두 단계로 보여 주는 나라

  // ── 술의 고향 나라들 ──
  type Node = { r: Region; group: THREE.Group; spot: THREE.Group; top: THREE.MeshLambertMaterial; base: THREE.Color; mesh: THREE.Mesh; fs: Factory[]; lift: number; small: number; h: number; up: THREE.Vector3; pos: THREE.Vector3; on: boolean };
  const nodes: Node[] = REGIONS.map((r) => {
    const group = new THREE.Group(); globe.add(group);
    const col = new THREE.Color(LANDS[data.own[r.id]]); // 평소엔 진짜 나라 색, 커서를 올리거나 종류를 고르면 술 색
    const top = new THREE.MeshLambertMaterial({ color: col });
    const h = r.id === "kentucky" ? 0.12 : 0.1; // 켄터키는 미국 땅 위에 얹혀 있어서 조금 더 높게
    const mesh = new THREE.Mesh(shapeGeo(data.regions[r.id], h), [top, side]); mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.id = r.id; group.add(mesh);
    group.add(outline(data.regions[r.id], h + 0.006, INK, 0.9));
    const spot = new THREE.Group(); stand(spot, r.at[0], r.at[1], R + h); group.add(spot); // 공장 자리 (위 = 지구 바깥쪽, 앞 = 남쪽)
    const fs = r.types.map((_, i) => {
      const f: Factory = { group: new THREE.Group(), made: false, smoke: [], smokeAt: null, pop: 0, vel: 0, delay: i * 0.14 }, two = r.types.length > 1; f.group.visible = false; // 조각은 처음 솟을 때 (buildFactory)
      // 공장이 둘이면 동서로 나란히. 일본은 북쪽으로 길어서 둘째 공장을 위로
      f.group.position.set(two ? (i ? 0.75 : -0.6) * r.size : 0, twoStep(r.id) ? 0.007 : 0, /* 지역 색 조각 두께만큼 위로 */ two && i ? (r.id === "japan" ? -0.55 : 0.25) * r.size : 0);
      return f;
    });
    const up = at(r.at[0], r.at[1], 1);
    return { r, group, spot, top, base: col, mesh, fs, lift: 0, small: 1, h, up, pos: up.clone().multiplyScalar(R + h), on: true };
  });
  const byId = new Map(nodes.map((n) => [n.r.id, n]));

  // ── 위스키 핀 (루멕 위스키가 만들어진 자리마다 압정 하나, 가까이 가면 보임) ──
  // 이름표 하나 = 위스키(압정) 또는 지역(area)
  type Call = { id: string; region: string; area: string; n: Node; g?: THREE.Group; lon: number; up: THREE.Vector3; r: number; x: number; y: number; w: number; h: number; dx: number; dy: number }; // dx·dy = 처음 줄 세운 뒤 진짜 자리에서 떨어진 만큼(고정)
  const calls: Call[] = PINS.map((p) => {
    const n = byId.get(p.region)!, g = new THREE.Group();
    put(g, cyl(0.005, 0.005, 0.09, 6), "#2b2622", 0, 0.045, 0); put(g, new THREE.SphereGeometry(0.024, 12, 10), "#b5453c", 0, 0.1, 0);
    stand(g, p.at[0], p.at[1], R + n.h + (twoStep(p.region) ? 0.012 : 0)); g.visible = false; n.group.add(g);
    return { id: p.id, region: p.region, area: p.area, n, g, lon: p.at[0], up: at(p.at[0], p.at[1], 1), r: R + n.h + (twoStep(p.region) ? 0.012 : 0), x: NaN, y: NaN, w: 24, h: 24, dx: 0, dy: 0 };
  });
  for (const a of AREAS) calls.push({ id: "area:" + a.id, region: a.region, area: a.id, n: byId.get(a.region)!, lon: a.at![0], up: at(a.at![0], a.at![1], 1), r: R + 0.11, x: NaN, y: NaN, w: 24, h: 24, dx: 0, dy: 0 });
  // 지금 보여 줄 이름표: 두 단계 나라는 지역들 → 지역을 고르면 그 지역 위스키
  // 지도에 띄우는 이름표 = 두 단계 나라(스코틀랜드)의 지역 이름표만. 지역을 골라도 그대로 · 위스키 이름표는 어느 나라든 지도에 안 띄움 — 술은 카드 목록으로
  // (2026-12-04 사장님 "지역명 그대로 유지, 술은 설명만으로 충분" → 같은 날 "통일" 로 일본·켄터키도. 빨간 압정(3D)은 그대로)
  // 그 전 = 위스키 "번호 + 이름" 이름표 (art/globe/worldScene.areabox.ts.backup.txt · worldScene.cards.ts.backup.txt)
  const callsOf = (id: string | null) => calls.filter((q) => q.region === id && twoStep(id) && !q.g);
  // 지역 색 조각 (나라 땅 위에 얇게 덮음. 지역끼리는 안 겹치고 맞붙음)
  const areaNodes = AREAS.map((a) => {
    const n = byId.get(a.region)!, polys = data.areas[a.region][a.id], hh = n.h + 0.007, mat2 = new THREE.MeshLambertMaterial({ color: a.color });
    const mesh = new THREE.Mesh(shapeGeo(polys, hh), [mat2, side]); mesh.userData.id = "area:" + a.id; mesh.receiveShadow = true; mesh.visible = false; n.group.add(mesh);
    const line = outline(polys, hh + 0.002, INK, 0.75); line.visible = false; n.group.add(line);
    return { id: a.id, region: a.region, n, mesh, line, mat: mat2, color: a.color!, on: false };
  });

  await breathe();
  // 루멕(서울) 작은 집
  const home = new THREE.Group(); put(home, box(0.26, 0.16, 0.2), "#f7f1e2", 0, 0.08, 0); put(home, roof(0.3, 0.12, 0.26), "#1c1a17", 0, 0.16, 0); stand(home, HOME.lon, HOME.lat, R + 0.095); globe.add(home);
  const homeUp = at(HOME.lon, HOME.lat, 1), euUp = at(EUROPE.lon, EUROPE.lat, 1);

  // ── 구름 · 배 · 종이비행기 ──
  const sky2 = new THREE.Group(); globe.add(sky2); // 구름은 지구와 같이 돌면서 조금씩 더 흘러감
  const cloudMat = new THREE.MeshLambertMaterial({ color: "#fffdf7", transparent: true, opacity: 0.92 });
  { // 구름 9개(덩어리 4개씩)를 한 물건으로 합침 (2026-12-17 최적화: 그 전 = 36개를 그림자까지 매 장면 72번 따로 그림)
    const pos = new Dots(), nor = new Dots(), c = new THREE.Object3D(), b = new THREE.Object3D(); c.add(b);
    for (let i = 0; i < 9; i++) { stand(c, i * 41 - 160, [-18, 8, -34, 62, -8, 18, -40, 12, -26][i], R + 1); for (let k = 0; k < 4; k++) {
      b.position.set((k - 1.5) * 0.32, Math.sin(k * 2) * 0.05, (k % 2) * 0.12); b.scale.y = 0.6; c.updateMatrixWorld(true);
      const g = new THREE.IcosahedronGeometry(0.3 - Math.abs(k - 1.5) * 0.07, 1).applyMatrix4(b.matrixWorld), p = g.getAttribute("position"), n = g.getAttribute("normal");
      for (let m = 0; m < p.count; m++) { pos.add(p.getX(m), p.getY(m), p.getZ(m)); nor.add(n.getX(m), n.getY(m), n.getZ(m)); }
    } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", attr(pos)); g.setAttribute("normal", attr(nor));
    const clouds = new THREE.Mesh(g, cloudMat); clouds.castShadow = true; clouds.renderOrder = 1; sky2.add(clouds); // renderOrder 1 = 땅 테두리 선보다 나중에 (구름 아래로 선이 비치게)
  }
  const boats: THREE.Group[] = [], boatAt: P[] = [[-42, 22], [78, -22], [-125, 8], [165, 12]]; // 대서양·인도양·태평양
  for (let i = 0; i < boatAt.length; i++) { const b = new THREE.Group(), in_ = new THREE.Group(); put(in_, box(0.34, 0.08, 0.14), "#8a5a3c", 0, 0.05, 0); const s = put(in_, new THREE.ConeGeometry(0.16, 0.34, 3), "#fffaf0", 0, 0.27, 0); s.scale.z = 0.25; b.add(in_); b.scale.setScalar(1.4); boats.push(b); globe.add(b); }
  const sail = (t: number) => boats.forEach((b, i) => { const a = t * 0.06 + i * 2.1; stand(b, boatAt[i][0] + Math.cos(a) * 7, boatAt[i][1] + Math.sin(a) * 6, R + 0.01 + Math.sin(t * 1.6 + i) * 0.015, a + Math.PI / 2); b.children[0].rotation.x = Math.sin(t * 1.4 + i) * 0.08; });
  sail(0);
  const plane = new THREE.Group();
  { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0.3, 0, 0, -0.2, 0.05, 0.17, -0.12, 0, 0, 0.3, 0, 0, -0.12, 0, 0, -0.2, 0.05, -0.17, 0.3, 0, 0, -0.12, 0, 0, -0.14, -0.09, 0], 3)); g.computeVertexNormals();
    plane.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: "#fffdf7", side: THREE.DoubleSide, flatShading: true }))); plane.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 1), new THREE.LineBasicMaterial({ color: INK }))); plane.visible = false; globe.add(plane); }
  const trail = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: INK, dashSize: 0.14, gapSize: 0.1, transparent: true, opacity: 0.65 })); trail.visible = false; globe.add(trail);
  let flight: { curve: THREE.CatmullRomCurve3; t: number } | null = null;
  // 루멕 → 그 나라까지 지구를 감싸며 나는 길
  const fly = (n: Node) => {
    const ang = homeUp.angleTo(n.up), axis = new THREE.Vector3().crossVectors(homeUp, n.up).normalize();
    const pts = Array.from({ length: 48 }, (_, i) => { const s = i / 47; return homeUp.clone().applyAxisAngle(axis, ang * s).multiplyScalar(R + 0.3 + Math.sin(Math.PI * s) * (0.25 + ang * 0.75)); });
    flight = { curve: new THREE.CatmullRomCurve3(pts), t: 0 };
    trail.geometry.dispose(); trail.geometry = new THREE.BufferGeometry().setFromPoints(flight.curve.getPoints(140)); trail.computeLineDistances(); trail.geometry.setDrawRange(0, 0); trail.visible = plane.visible = true;
  };

  // ── 카메라 : 지구본을 돌려서 (lon, lat) 이 정면에 오게 + 땅에서 h 만큼 떨어짐 ──
  const TAN = Math.tan((FOV * Math.PI) / 360);
  let W = 1, H = 1, near = false, filter: DrinkType | null = null, hover: string | null = null, sel: string | null = null, selArea: string | null = null, labelHover: string | null = null;
  const view = { lon: HOME.lon, lat: 30, h: 30, ox: 0, oy: 0 }, want = { ...view };
  const spinV = { lon: 0, lat: 0 }; // 놓았을 때 조금 더 도는 힘
  let lastAct = performance.now();  // 마지막으로 만진 때 (가만히 두면 천천히 혼자 돎)
  const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
  // 두 단계 나라(스코틀랜드)는 왼쪽에 지역 이름 한 줄이 서니까, 그 줄 폭의 절반만큼 땅을 오른쪽으로 → 이름 + 땅이 같이 남은 자리 가운데에
  // (2026-12-04 사장님 "스코틀랜드 눌렀을 때 너무 왼쪽, 사진처럼" — 그 전 = 땅만 가운데라 좁은 창에서 이름이 땅을 덮음)
  const colShift = () => {
    if (!sel || !twoStep(sel)) return 0;
    const w = Math.max(0, ...AREAS.filter((a) => a.region === sel).map((a) => opt.pins.get("area:" + a.id)?.offsetWidth ?? 0));
    return (w + (W <= 700 ? 18 : 46)) / 2; // 18·46 = 이름표 ↔ 땅 사이 (아래 이름표 세우기 gapX 와 같게)
  };
  const inset = () => { const { right, bottom, top } = opt.inset(); want.ox = right / 2 - colShift(); want.oy = (bottom - top) / 2; };
  // 지구본 + 받침대가 다 보이는 거리 (가로·세로 중 빠듯한 쪽)
  const homeH = () => { const { bottom, top } = opt.inset(), free = Math.max(0.5, (H - (sel ? 0 : bottom + top)) / H); return Math.max(10.9 / (TAN * free), 9.6 / (TAN * (W / H))) - R; };
  const homeView = () => { spinV.lon = spinV.lat = 0; want.h = homeH(); want.lon = view.lon + wrap(12 - view.lon); want.lat = 26; };
  const clampWant = () => { want.h = Math.max(1.4, Math.min(homeH() * 1.06, want.h)); want.lat = Math.max(-38, Math.min(66, want.lat)); };
  const goTo = (lon: number, lat: number, h: number) => { spinV.lon = spinV.lat = 0; want.lon = view.lon + wrap(lon - view.lon); want.lat = lat; want.h = h; clampWant(); };

  // ── 커서·손가락 ──
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hitP = new THREE.Vector3();
  const pickAt = (cx: number, cy: number): string | null => {
    const b = canvas.getBoundingClientRect(); ndc.set(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1); ray.setFromCamera(ndc, cam);
    const objs: THREE.Object3D[] = [sea, ...areaNodes.filter((a) => a.on).map((a) => a.mesh as THREE.Object3D), ...nodes.filter((n) => n.on).flatMap((n) => [n.mesh as THREE.Object3D, ...n.fs.filter((f) => f.group.visible).map((f) => f.group)])];
    const hit = ray.intersectObjects(objs, true)[0]; if (!hit) return null;
    let id = (hit.object.userData.id as string) ?? null;
    if (!id) { // 바다·다른 땅이면 가까운 나라를 찾아 줌
      globe.worldToLocal(hitP.copy(hit.point)); let best = Math.max(0.28, Math.min(0.9, view.h * 0.022));
      for (const n of nodes) if (n.on) { const d = hitP.distanceTo(n.pos); if (d < best) { best = d; id = n.r.id; } }
    }
    return id && !near && byId.get(id)?.r.europe ? "europe" : id;
  };
  const setHov = (id: string | null) => { if (id === hover) return; hover = id; canvas.style.cursor = id ? "pointer" : "grab"; opt.onHover(id); };
  const ptr = new Map<number, { x: number; y: number }>(); let moved = 0, pinch = 0, lastMove = 0;
  const down = (e: PointerEvent) => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.size === 1) moved = 0; pinch = 0; spinV.lon = spinV.lat = 0; lastAct = performance.now(); };
  const move = (e: PointerEvent) => {
    lastAct = performance.now();
    const p = ptr.get(e.pointerId);
    if (!p) { if (e.pointerType === "mouse") setHov(pickAt(e.clientX, e.clientY)); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) { want.h *= pinch / d; clampWant(); view.h = want.h; } pinch = d; moved = 99; return; }
    if (moved > 6) { // 손가락 밑의 땅이 따라오게 돌림
      const u = (2 * view.h * TAN) / H / R / D2R, dl = -(dx * u) / Math.max(0.5, Math.cos(view.lat * D2R)), da = dy * u;
      want.lon = view.lon + dl; want.lat = view.lat + da; clampWant(); view.lon = want.lon; view.lat = want.lat;
      const dt = Math.max(0.008, (lastAct - lastMove) / 1000); spinV.lon += (dl / dt - spinV.lon) * 0.4; spinV.lat += (da / dt - spinV.lat) * 0.4; lastMove = lastAct;
      canvas.style.cursor = "grabbing";
    }
  };
  const up = (e: PointerEvent) => {
    const had = ptr.delete(e.pointerId); pinch = 0; canvas.style.cursor = hover ? "pointer" : "grab"; lastAct = performance.now();
    if (opt.calm || moved <= 6 || moved === 99 || lastAct - lastMove > 70) spinV.lon = spinV.lat = 0; // 멈췄다 놓으면 안 돎
    if (had && moved <= 6 && e.type === "pointerup") { const id = pickAt(e.clientX, e.clientY); if (id) opt.onPick(id); }
  };
  const leave = () => setHov(null);
  const wheel = (e: WheelEvent) => { e.preventDefault(); lastAct = performance.now(); want.h *= Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004); if (e.deltaY < 0 && hover) { const n = byId.get(hover); const lo = n ? n.r.at[0] : EUROPE.lon, la = n ? n.r.at[1] : EUROPE.lat; want.lon += wrap(lo - want.lon) * 0.25; want.lat += (la - want.lat) * 0.25; } clampWant(); };
  canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up); canvas.addEventListener("pointerleave", leave); canvas.addEventListener("wheel", wheel, { passive: false });

  const size = () => {
    const b = canvas.parentElement!.getBoundingClientRect(); if (!b.width || !b.height) return;
    const first = W === 1; W = b.width; H = b.height; renderer.setSize(W, H, false); cam.aspect = W / H; inset();
    if (first) { homeView(); view.h = want.h * (opt.calm ? 1 : 1.5); view.ox = want.ox; view.oy = want.oy; if (opt.calm) { view.lon = want.lon; view.lat = want.lat; } } // 처음엔 서울(루멕)이 보이다가 유럽 쪽으로 돌아감
    else if (!sel) clampWant();
  };
  const ro = new ResizeObserver(size); ro.observe(canvas.parentElement!); size();

  // ── 매 장면 ──
  const v3 = new THREE.Vector3(), u3 = new THREE.Vector3(), f3 = new THREE.Vector3(), s3 = new THREE.Vector3(), m4 = new THREE.Matrix4(), tint = new THREE.Color();
  let raf = 0, dead = false, now0 = performance.now(), last = now0;
  let pinBox = { right: 0, bottom: 0, top: 0 }; // 번호 핀이 들어갈 자리 (카드가 가리는 곳 빼고)
  const grow = (n: Node) => n.r.size * Math.max(0.8, Math.min(n.r.europe ? 1.35 : 1.8, view.h / 16)); // 멀리서 볼 땐 공장을 크게 (유럽은 나라가 붙어 있어서 조금만)
  const ease = (a: number, k: number, dt: number) => (opt.calm ? 1 : 1 - Math.exp(-dt * k) * a);
  const frame = () => {
    if (dead) return; raf = requestAnimationFrame(frame);
    const now = performance.now(), gap = Math.min(0.3, (now - last) / 1000), dt = Math.min(0.05, gap), // gap = 느린 기기에서도 제시간에 도착하게, dt = 통통 튀는 것(너무 크면 튐)
      t = (now - now0) / 1000; last = now;
    // 놓은 뒤 관성 → 가만히 두면 천천히 혼자 돌기
    if (!ptr.size && (Math.abs(spinV.lon) > 0.4 || Math.abs(spinV.lat) > 0.4)) { want.lon += spinV.lon * dt; want.lat += spinV.lat * dt; const la = want.lat; clampWant(); if (la !== want.lat) spinV.lat = 0; view.lon = want.lon; view.lat = want.lat; spinV.lon *= Math.exp(-dt * 2.4); spinV.lat *= Math.exp(-dt * 3.2); }
    else if (!opt.calm && !ptr.size && !sel && !hover && !labelHover && want.h > 18 && now - lastAct > 4500) want.lon += dt * 5;
    const intro = t < 0.9 && !opt.calm ? 0 : 1, kr = ease(1, 2.7, gap) * intro, k = ease(1, 3.6, gap);
    view.lon += (want.lon - view.lon) * kr; view.lat += (want.lat - view.lat) * kr; view.h += (want.h - view.h) * k; view.ox += (want.ox - view.ox) * k; view.oy += (want.oy - view.oy) * k;
    // 멀리 돌아갈 땐 살짝 물러났다가 다가감
    const rest = Math.hypot((want.lon - view.lon) * Math.cos(view.lat * D2R), want.lat - view.lat) * D2R, h = view.h + (view.h < 18 ? Math.min(7, Math.max(0, rest - 0.2) * 6) : 0);
    const n01 = THREE.MathUtils.smoothstep(22 - h, 0, 16), tilt = 0.7 * n01; // 가까울수록 비스듬히 (공장이 서 보이게)
    globe.rotation.set(view.lat * D2R, -view.lon * D2R, 0);
    cam.position.set(0, (1 - n01) * 1.6 - Math.sin(tilt) * h, R + Math.cos(tilt) * h); cam.lookAt(0, -1.15 * (1 - n01), R * n01);
    // 가까이 볼 땐 정면 땅이 늘 화면(카드 빼고) 한가운데 오게 맞춤
    cam.clearViewOffset(); cam.updateMatrixWorld(); const fix = -v3.set(0, 0, R).project(cam).y * (H / 2) * THREE.MathUtils.smoothstep(22 - h, 0, 7);
    cam.setViewOffset(W, H, view.ox, view.oy + fix, W, H); cam.updateMatrixWorld();
    rim.scale.setScalar(RIM * (1 - 0.006 * n01)); // 가까이 가면 테두리 선은 숨김 (굵어 보여서)
    sky.position.set(0, 1 - 0.9 * n01, 0.5 + 0.5 * n01);
    const sh = Math.max(4, Math.min(13, h * 0.8)); sun.target.position.set(0, -1 * (1 - n01), R * n01); sun.position.set(-11, 13 - 22 * n01, 20).add(sun.target.position); const sc = sun.shadow.camera; if (Math.abs(sc.right - sh) > 0.3) { sc.left = -sh; sc.right = sh; sc.top = sh; sc.bottom = -sh; sc.near = 1; sc.far = 60; sc.updateProjectionMatrix(); }
    const isNear = h < 11.5; if (isNear !== near) { near = isNear; opt.onNear(near); if (near && (hover === "europe" || labelHover === "europe")) { labelHover = null; hover = ""; setHov(null); } }

    // 술 종류를 고르면 나머지 땅은 옅게 → 그 술의 고향만 눈에 띔
    landMats.forEach((m, i) => m.color.lerp(tint.copy(landCols[i]).lerp(pale, filter ? 0.72 : 0), ease(1, 6, dt)));
    const act = labelHover ?? hover;
    for (const n of nodes) {
      const active = n.on && (n.r.id === act || n.r.id === sel || (act === "europe" && !!n.r.europe));
      n.lift += ((active ? (n.r.europe ? 0.1 : 0.2) : 0) - n.lift) * ease(1, 9, dt); n.group.position.copy(n.up).multiplyScalar(n.lift);
      tint.copy(n.base); if (filter) { if (n.on) tint.set(colorOf(filter)); else tint.lerp(pale, 0.72); } if (active) tint.set(colorOf(filter && n.r.types.includes(filter) ? filter : n.r.types[0])).lerp(new THREE.Color("#fff3d8"), 0.25);
      n.top.color.lerp(tint, ease(1, 8, dt));
      n.small += ((n.r.areas && n.r.id === sel ? (selArea ? 0 : twoStep(n.r.id) ? 0.24 : 0.42) : 1) - n.small) * ease(1, 6, dt); // 위스키 핀이 있는 나라를 고르면 공장은 작게 (핀을 안 가리게)
      n.fs.forEach((f, i) => { // 통통 튀어나오는 공장 (용수철)
        const show = active && (!filter || n.r.types[i] === filter || !n.r.types.includes(filter));
        if (show) f.delay = Math.max(0, f.delay - dt); else f.delay = i * 0.14;
        const goal = show && f.delay <= 0 ? 1 : 0;
        if (goal && !f.made) buildFactory(f, n.r.types[i], n.r);
        if (opt.calm) f.pop = goal; else { f.vel += (goal - f.pop) * 150 * dt; f.vel *= Math.exp(-dt * (goal ? 9.5 : 17)); f.pop = Math.max(0, f.pop + f.vel * dt); }
        const vis = f.pop > 0.01 && n.small > 0.03; if (vis !== f.group.visible) { f.group.visible = vis; if (vis) n.spot.add(f.group); else n.spot.remove(f.group); } // 안 보이는 공장은 지구본에서 떼어 둠 (2026-12-17 최적화)
        if (!vis) return;
        const s = Math.max(0.0001, f.pop * grow(n) * n.small), w = 2 - Math.min(1.25, Math.max(0.75, f.pop)); f.group.scale.set(s * w, s, s * w);
        f.smoke.forEach((m, j) => { const q = (t * 0.35 + j / 4) % 1; m.position.set(f.smokeAt!.x + Math.sin(q * 5 + j) * 0.06, f.smokeAt!.y + q * 0.8, f.smokeAt!.z); m.scale.setScalar(0.5 + q * 1.3); (m.material as THREE.MeshLambertMaterial).opacity = opt.calm ? 0.5 * (1 - j / 4) : f.pop > 0.6 ? Math.sin(q * Math.PI) * 0.8 : 0; });
      });
    }
    if (!opt.calm) { waves.rotation.y = Math.sin(t * 0.6) * 0.012; sky2.rotation.y = t * 0.012; sail(t); }
    boats.forEach((b) => b.scale.setScalar(Math.max(0.5, Math.min(1.4, h / 18)))); // 가까이서 배가 너무 커 보이지 않게
    sky2.visible = h > 9; // 가까이 가면 구름이 가리지 않게
    if (flight) {
      flight.t = Math.min(1, flight.t + gap / 1.9); const e = flight.t < 0.5 ? 2 * flight.t * flight.t : 1 - (2 - 2 * flight.t) ** 2 / 2;
      flight.curve.getPoint(e, plane.position); flight.curve.getTangent(Math.min(0.999, e), f3).normalize(); u3.copy(plane.position).normalize(); s3.crossVectors(f3, u3).normalize(); u3.crossVectors(s3, f3); // 코 = 나는 쪽, 등 = 지구 바깥쪽
      plane.quaternion.setFromRotationMatrix(m4.makeBasis(f3, u3, s3)); plane.scale.setScalar(Math.max(0.6, Math.min(2.4, h / 14)) * Math.min(1, (1 - e) * 5 + 0.1)); // 도착할 땐 작아짐 (공장을 안 가리게)
      trail.geometry.setDrawRange(0, Math.floor(e * 141)); if (flight.t >= 1) { plane.visible = false; flight = null; }
    }

    for (const q of calls) if (q.g) { q.g.visible = h < 14 && q.n.on && (!filter || filter === "whisky") && (q.region !== sel || !twoStep(sel) || selArea === q.area); q.g.scale.setScalar(Math.max(0.2, Math.min(2, h / 9))); }
    // 지역 색 (나라를 고른 동안만): 커서 올린 지역은 진하게 그대로·나머지는 옅게, 고른 지역이 있으면 다른 지역은 많이 옅게
    // (2026-11-24 전엔 솟게 했는데, 솟은 하이랜드에 스페이사이드·공장이 묻혀서 높이는 안 바꿈)
    const hotArea = act?.startsWith("area:") ? act.slice(5) : null;
    for (const a of areaNodes) {
      a.on = a.region === sel && a.n.on && (!filter || filter === "whisky"); a.mesh.visible = a.line.visible = a.on;
      const dim = selArea ? (selArea === a.id || hotArea === a.id ? 0 : 0.6) : hotArea && hotArea !== a.id ? 0.5 : 0;
      a.mat.color.lerp(tint.set(a.color).lerp(pale, dim), ease(1, 9, dt));
    }

    renderer.render(scene, cam);
    // 이름표 자리 맞추기 (지구 뒤쪽으로 넘어간 나라는 숨김)
    for (const [id, elm] of opt.labels) {
      const n = byId.get(id), upv = n ? n.up : id === "europe" ? euUp : id === "home" ? homeUp : null; if (!upv) continue;
      const r = n ? R + n.h + n.lift + (n.fs[0].pop > 0.1 ? n.fs.reduce((m, f) => Math.max(m, f.pop), 0) * grow(n) * 1.3 : 0.1) : R + (id === "home" ? 0.3 : 0.25);
      globe.localToWorld(v3.copy(upv).multiplyScalar(r)); u3.copy(upv).applyQuaternion(globe.quaternion); const facing = u3.dot(f3.copy(cam.position).sub(v3).normalize());
      v3.project(cam);
      const out = facing < 0.12 || v3.z > 1 || Math.abs(v3.x) > 1.1 || Math.abs(v3.y) > 1.15;
      // 스코틀랜드(두 단계 나라) 카드가 열린 동안만 다른 나라 이름표·점 숨김 → 지역 이름표만 보이게, 카드 ✕ 로 닫으면 다시. 루멕(home)은 그대로
      // (2026-12-04 사장님: 스코틀랜드만 → "다른 나라도" → 같은 날 "독일을 눌러도 점은 남게" = 다른 나라 카드에선 점 그대로)
      // 고른 나라 자기 이름표는 보임 — 스코틀랜드만 지역 이름표가 대신 (2026-12-04, 그 전 = 위스키 핀 있는 나라(일본·켄터키)도 숨김)
      const hide = out || (id === sel && twoStep(sel)) || (twoStep(sel) && id !== "home") || (id === "europe" ? near || !nodes.some((m) => m.r.europe && m.on) : id === "home" ? false : !n!.on || (!!n!.r.europe && !near));
      elm.style.visibility = hide ? "hidden" : "visible";
      elm.style.transform = `translate(${id === "home" ? "-115%, -50%" : "-50%, -100%"}) translate(${((v3.x + 1) / 2) * W}px, ${((1 - v3.y) / 2) * H}px)`;
    }

    // 지역 이름표(스코틀랜드): 땅 왼쪽에 한 줄로 세우고 진짜 자리까지 꺾인 선으로 이음
    const show = callsOf(sel).filter((q) => q.n.on && (!filter || filter === "whisky")), ready = Math.abs(view.h - want.h) < Math.max(0.25, want.h * 0.12) && rest < 0.25;
    for (const q of calls) if (!ready || !show.includes(q)) { const e = opt.pins.get(q.id), l = opt.lines.get(q.id); if (e) e.style.visibility = "hidden"; if (l) l.style.visibility = "hidden"; q.x = NaN; }
    if (ready && show.length) {
      const pts = show.map((q) => {
        globe.localToWorld(v3.copy(q.up).multiplyScalar(q.r + q.n.lift + (q.g ? 0.1 * q.g.scale.x : 0))).project(cam);
        const e = opt.pins.get(q.id); if (e && isNaN(q.x)) { q.w = e.offsetWidth; q.h = e.offsetHeight; }
        const ax = ((v3.x + 1) / 2) * W, ay = ((1 - v3.y) / 2) * H; return { q, e, ax, ay, x: ax, y: ay };
      }).sort((a, b) => a.q.lon - b.q.lon);
      // 줄 세우기는 나라·지역을 고르고 처음 보일 때 한 번만 → 그 뒤엔 진짜 자리에서 같은 만큼(dx·dy) 떨어진 채 땅을 따라다님
      // (2026-12-04 사장님 "맵을 당기면 겹쳐, 선과 텍스트를 고정" — 그 전 = 매 장면 화면 끝·카드 기준으로 다시 세워서, 끌면 오른쪽 줄이 카드에 밀려 왼쪽으로 넘어오고 선이 글씨를 뚫음)
      if (pts.some((a) => isNaN(a.q.x))) {
      if (Math.abs(view.h - want.h) > want.h * 0.01 || rest > 0.004) { // 카메라가 아직 날아가는 중이면 거의 멈출 때까지 숨겨 둠 (날아가는 중 자리로 세우면 멈춘 뒤 화면 밖·카드 밑으로 갈 수 있음)
        for (const a of pts) { if (a.e) a.e.style.visibility = "hidden"; const l = opt.lines.get(a.q.id); if (l) l.style.visibility = "hidden"; }
        return;
      }
      // 지역 이름표 = 늘 땅 왼쪽 한 줄, 오른쪽 끝을 맞춤 (2026-12-04 사장님. 그 전 = 양옆 두 줄 → 좁으면 넓은 쪽 한 줄)
      // 위 = 제목 상자 아래 (컴퓨터도 pinBox.top — 카드가 열리면 제목 상자가 숨어서 0, 2026-12-04. 그 전 컴퓨터 = 170 고정)
      const narrow = W <= 700, L = 8, T = pinBox.top + 8, BB = H - pinBox.bottom - (narrow ? 8 : 76);
      const minX = Math.min(...pts.map((a) => a.ax)), gapX = narrow ? 18 : 46; // gapX = 이름표 ↔ 땅 사이 (위 colShift 와 같게)
      const list = pts, wide = Math.max(...list.map((a) => a.q.w)), edge = Math.max(L + wide, minX - gapX);
      list.sort((a, b) => a.ay - b.ay);
      for (let t = 0; t < 120; t++) { // 위아래로 안 겹치게 밀어냄 (원래 높이 가까이)
        for (const a of list) a.y += (a.ay - a.y) * 0.04;
        for (let m = 1; m < list.length; m++) { const a = list[m - 1], b = list[m], o = (a.q.h + b.q.h) / 2 + 4 - (b.y - a.y); if (o > 0) { a.y -= o / 2; b.y += o / 2; } }
        list[0].y = Math.max(T + list[0].q.h / 2, list[0].y); const z = list[list.length - 1]; z.y = Math.min(BB - z.q.h / 2, z.y);
      }
      // 마무리: 위에서부터 한 번 더 벌려서 절대 안 겹치게, 아래로 넘치면 통째로 올림
      for (let m = 1; m < list.length; m++) list[m].y = Math.max(list[m].y, list[m - 1].y + (list[m - 1].q.h + list[m].q.h) / 2 + 3);
      const over = list[list.length - 1].y + list[list.length - 1].q.h / 2 - BB; if (over > 0) for (const a of list) a.y -= over;
      for (const a of list) { a.q.dx = edge - a.ax; a.q.dy = a.y - a.ay; } // 진짜 자리에서 떨어진 만큼 기억 (dx = 이름표 오른쪽 끝까지)
      }
      for (const a of pts) {
        const q = a.q, ex = a.ax + q.dx; q.y = a.ay + q.dy; // 땅이 움직인 만큼 이름표·선도 같이 (ex = 이름표 오른쪽 끝)
        // 선: 이름표 끝(ex) ↔ 진짜 자리 = 이름 높이로 짧게 가로로 나왔다가 비스듬히 꺾여 땅으로 (2026-12-04 사장님 "꺾인 선")
        const bx = ex + Math.min(22, Math.abs(a.ax - ex) / 2);
        // 이름표는 선이 닿는 오른쪽 끝(ex)에 붙여 둠 → 고른 지역 이름이 굵어져 폭이 바뀌어도 선과 딱 맞음
        q.x = ex; if (a.e) { a.e.style.visibility = "visible"; a.e.style.transform = `translate(-100%, -50%) translate(${ex}px, ${q.y}px)`; }
        const l = opt.lines.get(q.id); if (l) { l.style.visibility = "visible"; l.setAttribute("points", `${a.ax},${a.ay} ${bx},${q.y} ${ex},${q.y}`); }
      }
    }
  };
  // 안 움직이는 것은 자리를 굳히고, 움직이는 것만 매 장면 자리 계산
  still(base); still(globe);
  for (const o of [globe, waves, sky2, plane, ...boats, ...boats.map((b) => b.children[0]), ...nodes.map((n) => n.group), ...calls.flatMap((q) => (q.g ? [q.g] : []))]) o.matrixAutoUpdate = true;

  // 그래픽 프로그램(셰이더)을 뒤에서 준비한 다음 첫 장면 (2026-12-17 최적화: 그 전엔 첫 장면을 그리며 준비해서 그동안 화면이 멈췄음)
  let compiled = false;
  const begin = () => { compiled = true; if (dead) return; now0 = last = lastAct = performance.now(); frame(); opt.onReady(); };
  const compiling = renderer.compileAsync(scene, cam).then(begin, begin);
  // 다 쓴 것 치우기 (떼어 둔 공장까지)
  const free = () => {
    for (const root of [scene, ...nodes.flatMap((n) => n.fs.map((f) => f.group))]) root.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const mm = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(mm) ? mm : mm ? [mm] : []).forEach((x) => x.dispose()); });
    mats.clear(); renderer.dispose();
  };

  return {
    setFilter(f) { filter = f; for (const n of nodes) n.on = !f || n.r.types.includes(f); },
    setHover(id) { labelHover = id; lastAct = performance.now(); },
    select(id, area) {
      if (id === sel && area === selArea) return;
      // 같은 나라(스코틀랜드) 안에서 지역만 고르거나 풀면 = 지도·이름표 자리 그대로, 고른 땅 색과 이름표 굵기만 바뀜
      // (2026-12-04 사장님 "지역명은 왼쪽에 선과 함께 그대로, 누르면 그 이름만 굵게" — 그 전 = 지역 view·zoom 으로 더 가까이 가고 이름표 다시 세움. 지역 view·zoom 값은 drinkMapData 에 남겨 둠)
      if (id && id === sel && twoStep(id)) { selArea = area; labelHover = null; inset(); lastAct = performance.now(); return; }
      const same = id === sel; sel = id; selArea = area; labelHover = null; inset(); calls.forEach((q) => { q.x = NaN; }); pinBox = opt.inset(); lastAct = performance.now(); const n = id ? byId.get(id) : null;
      if (n) { goTo((n.r.view ?? n.r.at)[0], n.r.view ? n.r.view[1] : n.r.at[1] + n.r.size * (W / H < 1 ? 3 : 2), n.r.zoom ? n.r.zoom[W / H < 1 ? 1 : 0] : W / H < 1 ? (n.r.europe ? 8 : 10.8) : n.r.europe ? 5.2 : 7); if (opt.calm || same) trail.visible = false; else fly(n); }
      else { trail.visible = plane.visible = false; flight = null; }
    },
    zoom(f) { lastAct = performance.now(); want.h *= f; clampWant(); },
    world() { lastAct = performance.now(); homeView(); },
    refit() { inset(); if (!sel) clampWant(); },
    europe() { lastAct = performance.now(); goTo(5, 48, W / H < 1 ? 11.2 : 7.4); },
    dispose() {
      dead = true; cancelAnimationFrame(raf); ro.disconnect();
      canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", up); canvas.removeEventListener("pointerleave", leave); canvas.removeEventListener("wheel", wheel);
      if (compiled) free(); else compiling.then(free); // 준비하는 중에 닫으면 준비가 끝난 뒤 치움 (도중에 치우면 오류)
    },
  };
}
