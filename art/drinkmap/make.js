// 술 세계지도(components/WorldMap.tsx) 지도 데이터 만들기 → public/data/drinkmap.json (2026-11-24)
// 원본 = Natural Earth 나라 지도(world-atlas) + 미국 주 지도(us-atlas, 켄터키만) — 둘 다 저작권 없는 공개 지도
// 도구가 프로젝트엔 없어서 쓸 때만 다른 빈 폴더에서:
//   npm i world-atlas us-atlas topojson-client topojson-simplify  →  node make.js 결과.json   (그 폴더에서 실행)
// 결과 = { land: 다각형들(나머지 땅), regions: { 지역id: 다각형들 } }, 다각형 = [바깥선, 구멍...], 점 = [경도, 위도] 소수 2자리
const topo = require("topojson-client"), simp = require("topojson-simplify"), fs = require("fs");
let w = require("world-atlas/countries-50m.json"), us = require("us-atlas/states-10m.json");
w = simp.simplify(simp.presimplify(w), 0.03);                       // 해안선 단순하게 (작을수록 자세함)
us = simp.simplify(simp.presimplify(us), 0.01);
// 영국·아일랜드는 가까이 볼 일이 많아서(스코틀랜드 지역) 더 자세한 지도로 (2026-11-24, 50m 지도는 아일라섬이 세모로 보였음)
let fine = require("world-atlas/countries-10m.json"); fine = simp.simplify(simp.presimplify(fine), 0.0012);
const fineOf = (n) => polysOf(topo.merge(fine, fine.objects.countries.geometries.filter((g) => g.properties.name === n)));
const G = w.objects.countries.geometries, id = (n) => G.filter((g) => g.properties.name === n);
const areaOf = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * y; }, 0) / 2);
// 소수 2자리 + 날짜변경선(180도)에서 반대편으로 튀는 선을 이어 줌(러시아 동쪽 끝 = 190도) + 겹친 점 지움 + 너무 작은 조각·구멍은 버림 (겹친 점이 있으면 3D 로 못 만듦)
const unwrap = (r) => { let add = 0, prev = r[0][0]; const o = r.map(([x, y]) => { if (x - prev > 180) add -= 360; else if (x - prev < -180) add += 360; prev = x; return [x + add, y]; }); const m = o.reduce((s, p) => s + p[0], 0) / o.length; const k = m < -169 ? 360 : m > 191 ? -360 : 0; return o.map(([x, y]) => [x + k, y]); };
const clean = (r0) => { const r = unwrap(r0), o = []; for (const [x, y] of r) { const q = [+x.toFixed(2), +y.toFixed(2)], l = o[o.length - 1]; if (!l || l[0] !== q[0] || l[1] !== q[1]) o.push(q); } while (o.length > 1 && o[0][0] === o[o.length - 1][0] && o[0][1] === o[o.length - 1][1]) o.pop(); return o; };
const good = (r) => r.length >= 3 && areaOf(r) > 0.01;
const round = (polys) => polys.map((p) => [clean(p[0]), ...p.slice(1).map(clean).filter(good)]).filter((p) => good(p[0]));
const polysOf = (geo) => (geo.type === "Polygon" ? [geo.coordinates] : geo.type === "MultiPolygon" ? geo.coordinates : []);
const merge = (gs) => polysOf(topo.merge(w, gs));
const box = (p) => { let a = 999, b = 999, c = -999, d = -999; for (const [x, y] of p[0]) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
const inBox = (p, [a, b, c, d]) => { const q = box(p); return q[0] >= a && q[1] >= b && q[2] <= c && q[3] <= d; };
// 다각형을 직선 하나로 자르기 (f(점) >= 0 쪽만 남김)
const clip = (ring, f) => { const out = []; for (let i = 0; i < ring.length; i++) { const A = ring[i], B = ring[(i + 1) % ring.length], fa = f(A), fb = f(B); if (fa >= 0) out.push(A); if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); } } return out; };
// 스코틀랜드·잉글랜드 국경 (그레트나 → 버릭, 대략): 영국 본섬 바닷가 선을 두 끝에서 갈라 국경선으로 이어 줌
// (2026-11-24 전엔 직선 하나로 잘라서 잉글랜드 컴브리아 바닷가가 스코틀랜드에 붙었음)
const BORDER = [[-3.06, 54.98], [-2.86, 55.12], [-2.69, 55.22], [-2.49, 55.35], [-2.23, 55.43], [-2.18, 55.47], [-2.33, 55.63], [-2.16, 55.71], [-2.03, 55.81]];
// 다각형을 선(line) 하나로 둘로 가름: 선의 두 끝에 가장 가까운 바닷가 점에서 나눔 → 두 조각이 빈틈·겹침 없이 맞붙음
const split = (ring, line) => {
  const n = ring.length, near2 = (q) => ring.reduce((b, p, k) => { const d = Math.hypot((p[0] - q[0]) * 0.57, p[1] - q[1]); return d < b[1] ? [k, d] : b; }, [0, 9])[0];
  const a = near2(line[0]), b = near2(line[line.length - 1]), arc = (f, t) => { const o = []; for (let k = f; ; k = (k + 1) % n) { o.push(ring[k]); if (k === t) return o; } };
  const mid = line.slice(1, -1); return [[...arc(a, b), ...[...mid].reverse()], [...arc(b, a), ...mid]];
};
const top = (r) => Math.max(...r.map((p) => p[1]));
const splitUk = (ring) => split(ring.slice(0, -1), BORDER).sort((x, y) => top(y) - top(x)); // [스코틀랜드, 잉글랜드·웨일스] (끝점 = 처음 점이라 뺌)
const uk = fineOf("United Kingdom");
const scot = [], eng = [];
for (const p of uk) { const b = box(p); if (b[0] < -5.4 && b[3] < 55.4 && b[1] > 53.9) { continue; } // 북아일랜드는 나머지 땅으로
  if (b[1] > 55.2) scot.push(p); else if (b[3] < 55) eng.push(p); else { const [sc, en] = splitUk(p[0]); scot.push([sc]); eng.push([en]); } }
const ni = uk.filter((p) => { const b = box(p); return b[0] < -5.4 && b[3] < 55.4 && b[1] > 53.9; });
const EU = [-12, 34, 30, 62];
const kent = us.objects.states.geometries.filter((g) => g.properties.name === "Kentucky");
const regions = {
  scotland: scot, england: eng, ireland: fineOf("Ireland"), belgium: merge(id("Belgium")), germany: merge(id("Germany")), czech: merge(id("Czechia")),
  france: merge(id("France")).filter((p) => inBox(p, [-6, 41, 10, 52])), italy: merge(id("Italy")), spain: merge(id("Spain")).filter((p) => inBox(p, [-10, 35, 5, 44.5])),
  georgia: merge(id("Georgia")), iraq: merge(id("Iraq")), japan: merge(id("Japan")),
  caribbean: merge([...id("Cuba"), ...id("Jamaica"), ...id("Puerto Rico"), ...id("Haiti"), ...id("Dominican Rep.")]),
  kentucky: polysOf(topo.merge(us, kent)),
};
const used = new Set(["United Kingdom", "Ireland", "Belgium", "Germany", "Czechia", "France", "Italy", "Spain", "Georgia", "Iraq", "Japan", "Cuba", "Jamaica", "Puerto Rico", "Haiti", "Dominican Rep."]);
const area = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * y; }, 0) / 2);
for (const k in regions) regions[k] = round(regions[k].filter((p) => area(p[0]) > (k === "japan" || k === "caribbean" ? 0.12 : 0.02)));

// ── 나라마다 색 (실제 지구본처럼, 2026-11-24) : 맞닿은 나라끼리 다른 색 0~4, 5 = 하양(남극·그린란드) ──
const name = (g) => g.properties.name, near = topo.neighbors(G), color = {}, usedCount = [0, 0, 0, 0, 0];
const ALIAS = { "N. Cyprus": "Cyprus", Somaliland: "Somalia" }; // 본 나라와 같은 색
[...G.keys()].sort((a, b) => near[b].length - near[a].length).forEach((i) => {
  const n = name(G[i]); if (n === "Greenland" || n === "Antarctica") { color[n] = 5; return; }
  const taken = new Set(near[i].map((j) => color[name(G[j])]));
  const c = [0, 1, 2, 3, 4].filter((x) => !taken.has(x)).sort((a, b) => usedCount[a] - usedCount[b])[0]; color[n] = c; usedCount[c]++;
});
for (const k in ALIAS) color[k] = color[ALIAS[k]];
const land = [[], [], [], [], [], []];
for (const g of G) {
  const n = name(g); let polys = n === "Isle of Man" ? fineOf(n) : merge([g]); // 맨섬도 자세한 지도로 (세모로 보여서)
  if (n === "France") polys = polys.filter((p) => !inBox(p, [-6, 41, 10, 52]));            // 본토는 술의 고향이라 따로
  else if (n === "Spain") polys = polys.filter((p) => !inBox(p, [-10, 35, 5, 44.5]));
  else if (n === "United Kingdom") polys = ni;                                             // 북아일랜드만
  else if (used.has(n)) continue;
  const big = Math.max(0, ...polys.map((p) => area(p[0])));
  polys = polys.filter((p) => area(p[0]) > 0.25 || (area(p[0]) === big && big > 0.02)).map((p) => [p[0], ...p.slice(1).filter((h) => area(h) > 0.8)]);
  // 남극 = 남극점을 빙 두른 선이라 아래(남극점)로 막아 줌 (지구본 바닥이 비어 보이지 않게)
  if (n === "Antarctica") { land[5].push(...round(polys.filter((p) => area(p[0]) > 30 || p[0].length > 60)).map((p) => { const r = p[0], a = r[0], b = r[r.length - 1]; return Math.abs(b[0] - a[0]) > 300 ? [[...r, [b[0], -90], [a[0], -90]]] : p; })); continue; }
  // 크림반도는 우크라이나 색 (원본 지도엔 러시아로 들어 있음)
  for (const p of round(polys)) land[n === "Russia" && inBox(p, [32, 44, 37, 46.6]) ? color.Ukraine : color[n]].push(p);
}
// ── 스코틀랜드 안 지역 (위스키 지역, 대략 — 2026-11-24) ──
// 하이랜드·로우랜드 경계 = 그리녹(-4.76, 55.95) → 던디(-2.97, 56.46) 직선 / 스페이사이드 = 하이랜드 북동쪽을 SPEY 선으로 잘라낸 조각 (2026-11-24 전엔 하이랜드 위에 덮어서, 하이랜드가 솟으면 묻혔음) / 아일라·스카이 = 섬 그대로
const mainland = scot.reduce((a, p) => (area(p[0]) > area(a[0]) ? p : a));
const hl = ([x, y]) => (y - 55.95) - ((56.46 - 55.95) / (4.76 - 2.97)) * (x + 4.76);
const SPEY = [[-3.84, 57.59], [-3.92, 57.28], [-3.6, 57.02], [-3.0, 57.12], [-2.76, 57.42], [-2.75, 57.7]]; // 서쪽 바닷가 → 안쪽 → 동쪽 바닷가
const [spey, high] = split(clip(mainland[0], hl), SPEY).sort((x, y) => area(x) - area(y));
const island = (b) => scot.filter((p) => inBox(p, b) && area(p[0]) > 0.02);
const areas = { scotland: {
  highland: round([[high]]), lowland: round([[clip(mainland[0], (q) => -hl(q))]]), speyside: round([[spey]]),
  islay: round(island([-6.6, 55.5, -5.95, 56.0])), skye: round(island([-6.9, 56.95, -5.6, 57.75])),
} };
const OWN = { scotland: "United Kingdom", england: "United Kingdom", ireland: "Ireland", belgium: "Belgium", germany: "Germany", czech: "Czechia", france: "France", italy: "Italy", spain: "Spain", georgia: "Georgia", iraq: "Iraq", japan: "Japan", caribbean: "Cuba", kentucky: "United States of America" };
const own = Object.fromEntries(Object.entries(OWN).map(([k, n]) => [k, color[n]])); // 술의 고향 나라 색
const out = { land, regions, own, areas };
fs.writeFileSync(process.argv[2], JSON.stringify(out));
for (const k in areas.scotland) console.log(k, areas.scotland[k].map((p) => p[0].length + "점 " + box(p).join(",")).join(" / "));
console.log("KB", (JSON.stringify(out).length / 1024).toFixed(0), "색마다", land.map((l) => l.length).join(","), "점", land.flat(3).length, JSON.stringify(own), "크림", land[color.Ukraine].some((p) => inBox(p, [32, 44, 37, 46.6])));
