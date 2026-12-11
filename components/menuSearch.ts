// ── 메뉴 검색 점수 (BarMenu.tsx 검색창이 씀, 2026-12-01 사장님 "살짝 오타가 나거나 연관된 단어를 검색해도 근처 결과가") ──
// 1) 그대로 들어 있으면 (이름 > 종류·분류·키워드 > 소개·재료·맛 설명 순으로 점수)
// 2) 비슷한 말 (ALIAS: "차" → 티, "초콜릿" → 초코·쇼콜라 …) 도 같이 찾음
// 3) 그래도 오타면: 한글을 자음·모음으로 쪼개서 몇 글자 틀린 것까지 (몽키숄도 → 몽키숄더, 멕캘란 → 맥캘란). 이름·종류·분류·키워드에서만
// 점수가 높은 순으로 돌려줌. typo = 오타로만 찾은 결과 ("혹시 이걸 찾으셨나요?")

// 검색어 비교용: 띄어쓰기·대소문자·가운뎃점·작은따옴표 무시 ("맥캘란12" = "맥캘란 12년", "makers" = "MAKER'S")
export const squash = (t: string) => t.toLowerCase().replace(/[\s·.\-'’&]/g, "");

// 검색어 끝의 꼬리말 떼기 ("술 추천해줘" → 술, "아메리카노 주세요" → 아메리카노, "디저트 뭐 있어요?" → 디저트)
const TAIL = ["추천해주세요", "추천해줘", "추천좀", "추천", "뭐있어요", "뭐있나요", "뭐있어", "있어요", "있나요", "있어", "주세요", "줘", "메뉴", "종류", "좀", "요", "?", "!"];
const core = (k: string) => { let s = k, prev = ""; while (s !== prev) { prev = s; for (const w of TAIL) if (s.length > w.length && s.endsWith(w)) { s = s.slice(0, -w.length); break; } } return s; };

// 메뉴 묶음마다 붙는 큰 분류 말 (메뉴 key → 말). "음식" 치면 디저트·안주, "술" 치면 술 전부 (2026-12-01 사장님 "음식 치면 먹을 수 있는 게")
export const MENU_TAGS: Record<string, string[]> = {
  whisky: ["위스키", "술", "양주", "whisky", "whiskey"],
  cocktail: ["칵테일", "술", "cocktail"],
  wine: ["와인", "술", "포도주", "wine"],
  beer: ["맥주", "술", "beer"],
  bites: ["안주", "음식", "food"],
  coffee: ["커피", "음료", "무알콜", "coffee"],
  "drink-tea": ["음료", "무알콜", "drink"],
  dessert: ["디저트", "음식", "dessert", "food"],
};

// 비슷한 말: 왼쪽 말이 검색어 안에 있으면 오른쪽 말로도 찾음 (메뉴에 그 단어가 없을 때를 위해). 필요하면 줄을 더하면 됨
//   "디저트 추천해줘"처럼 문장으로 쳐도 안에 든 말로 찾음. 오른쪽 말 = 메뉴 이름·종류·분류·키워드·큰 분류(MENU_TAGS)·설명 글에서 찾음
const ALIAS: Record<string, string[]> = {
  // 큰 분류 (먹을 것 · 마실 것 · 술)
  음식: ["음식"], 먹을: ["음식"], 먹거리: ["음식"], 식사: ["음식"], 요리: ["음식"], 간식: ["음식"], 배고: ["음식"], 요기: ["음식"], 밥: ["음식"], 출출: ["음식"],
  마실: ["음료", "술"], 시킬: ["음료", "술", "음식"], 음료수: ["음료"], 드링크: ["음료"],
  술: ["술"], 알코올: ["술"], 알콜: ["술"], 주류: ["술"], 한잔: ["술"], 취하: ["술"], 양주: ["위스키"], 포도주: ["와인"], 비어: ["맥주"], 보리: ["맥주", "위스키"],
  무알콜: ["무알콜"], 논알콜: ["무알콜"], 무알코올: ["무알콜"], 술말고: ["무알콜"], 운전: ["무알콜"],
  안주: ["안주", "스몰바이트", "플래터"], 디저트: ["디저트"], 후식: ["디저트"], 단거: ["디저트", "단맛"], 단것: ["디저트", "단맛"],
  // 차 · 커피
  차: ["티"], 티: ["차"], 홍차: ["얼그레이", "블랙티", "밀크티"], 녹차: ["말차"], 허브: ["캐모마일", "루이보스", "허브"],
  커피: ["커피", "에스프레소", "라떼"], 우유: ["라떼", "우유", "밀크"], 라떼: ["라떼"], 아아: ["아메리카노"], 아메: ["아메리카노"],
  무카페인: ["카페인없음"], 디카페인: ["카페인없음"], 논카페인: ["카페인없음"], 잠: ["카페인없음"], 저녁: ["카페인없음"],
  // 먹을 것
  초콜릿: ["초코", "쇼콜라"], 초코: ["초콜릿", "쇼콜라"], 쇼콜라: ["초코", "초콜릿"],
  아이스크림: ["아이스크림", "아포가토"], 케이크: ["치즈케이크", "쇼콜라"], 빵: ["스콘", "프레첼"], 치즈: ["치즈", "크림치즈", "모짜렐라"],
  짭짤: ["소시지", "올리브", "감자", "프레첼"], 짠: ["소시지", "올리브", "감자"], 고기: ["소시지"], 소세지: ["소시지"],
  // 맛 · 느낌
  달달: ["디저트", "단맛", "꿀", "바닐라"], 달콤: ["디저트", "단맛", "꿀", "바닐라"], 단맛: ["단맛", "바닐라", "꿀"],
  상큼: ["시트러스", "레몬", "산미", "유자"], 새콤: ["시트러스", "레몬", "산미"], 과일: ["과일", "레몬", "복숭아", "피치", "유자", "베리", "사과", "포도"],
  시원: ["하이볼", "에이드", "토닉", "샤케라또", "아이스"], 청량: ["하이볼", "에이드", "토닉"], 탄산: ["하이볼", "에이드", "토닉", "탄산"],
  고소: ["고소", "아몬드", "견과", "너트", "호지"], 쌉쌀: ["쓴맛", "캄파리", "에스프레소"], 씁쓸: ["쓴맛", "캄파리", "에스프레소"],
  스모키: ["스모크", "피트", "훈연"], 피트: ["스모크", "훈연", "아일라"], 훈연: ["스모크", "피트"],
  독한: ["위스키"], 센술: ["위스키"], 가벼운술: ["맥주", "하이볼"], 약한술: ["맥주", "하이볼"], 데이트: ["와인", "칵테일"],
};

// 한글 한 글자 → 초성·중성·종성 (오타 거리 계산용). 한글이 아니면 그대로
const L0 = 0x1100, V0 = 0x1161, T0 = 0x11a7, S0 = 0xac00;
function jamo(s: string) {
  let out = "";
  for (const ch of s) {
    const c = ch.charCodeAt(0) - S0;
    if (c >= 0 && c < 11172) out += String.fromCharCode(L0 + Math.floor(c / 588), V0 + Math.floor((c % 588) / 28)) + (c % 28 ? String.fromCharCode(T0 + (c % 28)) : "");
    else out += ch;
  }
  return out;
}

// q 가 t 의 어딘가와 몇 글자 다른지 (앞뒤는 공짜 = 긴 이름 안의 일부와 비교). 작을수록 비슷함
function nearDist(q: string, t: string) {
  let prev = Array.from({ length: q.length + 1 }, (_, i) => i);
  let best = prev[q.length];
  for (let j = 1; j <= t.length; j++) {
    const cur = [0];
    for (let i = 1; i <= q.length; i++) cur[i] = Math.min(prev[i] + 1, cur[i - 1] + 1, prev[i - 1] + (q[i - 1] === t[j - 1] ? 0 : 1));
    best = Math.min(best, cur[q.length]);
    prev = cur;
  }
  return best;
}

export type Fields = { name: string[]; tag: string[]; text: string[] }; // 이름(한글·영문) / 종류·분류·키워드 / 소개·재료·맛 설명

// 한 메뉴의 점수 (0 = 안 맞음). typo = 오타로만 맞음
// 대주제 검색어(술·음식·음료·디저트·커피 …)면 그 메뉴 묶음들 (메뉴 key 목록, MENU_TAGS 순서) → 검색 결과 맨 위에 "○○ 전체 보기" 줄 (2026-12-01 사장님)
//   검색어가 큰 분류 말 그대로거나 그 말을 품고 있을 때("술 추천"), 또는 비슷한 말이 큰 분류 말로 이어질 때(배고파 → 음식)
// 전체 보기 줄에만 쓰는 대주제 말 (점수엔 안 씀 — "차"로 딥 초콜릿까지 걸리지 않게)
const TOPIC_ONLY: Record<string, string[]> = { "drink-tea": ["티", "차", "tea"] };
// 검색어 안에 든 말 고르기: 더 긴 말 안에 든 짧은 말은 뺌 ("무알콜" 안의 "알콜" → 술 아님)
function within(k: string, words: string[]) {
  const long = [...k].length >= 2;
  const got = words.map(squash).filter((s) => k === s || (long && [...s].length >= 2 && k.includes(s)));
  return got.filter((s) => !got.some((o) => o !== s && o.includes(s)));
}
export function topicMenus(query: string): string[] {
  const k = core(squash(query.trim()));
  if (!k) return [];
  const keys = new Set(within(k, Object.keys(ALIAS)));
  const words = new Set(Object.entries(ALIAS).filter(([a]) => keys.has(squash(a))).flatMap(([, b]) => b.map(squash)));
  const allTags = (m: string) => [...(MENU_TAGS[m] ?? []), ...(TOPIC_ONLY[m] ?? [])];
  const direct = new Set(within(k, Object.keys(MENU_TAGS).flatMap(allTags)));
  return Object.keys(MENU_TAGS).filter((m) => allTags(m).some((w) => direct.has(squash(w)) || words.has(squash(w))));
}

// ── 속도 (2026-12-01 최적화) ── 글자 하나 칠 때마다 메뉴 70여 개를 다 보니까, 매번 똑같은 계산은 한 번만 하고 기억
// 검색어 쪽 = 바로 전 검색어 하나만 기억 (메뉴마다 같은 검색어로 부르니까) / 메뉴 쪽 = 메뉴 글을 다듬은 결과를 메뉴마다 기억
let lastQ: { query: string; k: string; long: boolean; alias: string[]; qj: string } | null = null;
function prepQuery(query: string) {
  if (lastQ?.query === query) return lastQ;
  const k = core(squash(query.trim()));
  const keys = new Set(within(k, Object.keys(ALIAS))); // 더 긴 말 안의 짧은 말은 뺌 ("무알콜" ≠ "알콜")
  const alias = Object.entries(ALIAS).filter(([a]) => keys.has(squash(a))).flatMap(([, b]) => b.map(squash));
  // long: 한 글자("차")는 설명 글 속까지 찾으면 엉뚱한 게 너무 많이 걸려서 이름·종류까지만
  return (lastQ = { query, k, long: [...k].length >= 2, alias, qj: jamo(k) });
}
const prepped = new WeakMap<Fields, { name: string[]; tag: string[]; text: string[]; jamo: string[] }>();
function prepFields(f: Fields) {
  let p = prepped.get(f);
  if (!p) {
    const name = f.name.map(squash), tag = f.tag.map(squash);
    p = { name, tag, text: f.text.map(squash), jamo: [...name, ...tag].map(jamo) };
    prepped.set(f, p);
  }
  return p;
}

export function scoreOf(query: string, f: Fields): { score: number; typo: boolean } {
  const { k, long, alias, qj } = prepQuery(query);
  if (!k) return { score: 0, typo: false };
  const { name, tag, text, jamo: fj } = prepFields(f);
  // 1) 그대로 들어 있음 + 2) 비슷한 말 — 둘 중 높은 점수 ("차" = 이름에 차(말차라떼) 90, 비슷한 말 티(티 메뉴들) 60)
  let s = 0;
  if (name.some((t) => t.startsWith(k))) s = 100;
  else if (name.some((t) => t.includes(k))) s = 90;
  else if (tag.some((t) => t.includes(k))) s = 70;
  else if (long && text.some((t) => t.includes(k))) s = 50;
  // 한 글자 비슷한 말("티")은 종류가 딱 그 말일 때만 (안 그러면 "마티니"의 티까지 걸림)
  const has = (t: string, a: string) => ([...a].length >= 2 ? t.includes(a) : t === a);
  // 비슷한 말은 목록 앞쪽일수록 조금 더 높게 (달달 = 디저트 먼저, 그다음 바닐라 향 술)
  alias.forEach((a, i) => {
    if (name.some((t) => has(t, a)) || tag.some((t) => has(t, a))) s = Math.max(s, 60 - Math.min(i, 5) * 2);
    else if (text.some((t) => t.includes(a))) s = Math.max(s, 45 - Math.min(i, 5) * 2);
  });
  if (s) return { score: s, typo: false };
  // 3) 오타: 자음·모음 단위로 4개 이상 쳤을 때만 (한두 글자는 아무거나 다 비슷해져서). 틀린 수 = 길이의 1/4 까지
  if (qj.length < 4) return { score: 0, typo: false };
  const allow = Math.max(1, Math.floor(qj.length / 4));
  const d = Math.min(...fj.map((t) => nearDist(qj, t)));
  return d <= allow ? { score: 30 - d * 5, typo: true } : { score: 0, typo: false };
}

// 점수 높은 순 + 같은 점수끼리는 메뉴 종류를 번갈아 ("술" 치면 위스키만 8개가 아니라 위스키·칵테일·와인·맥주 골고루)
export function rank<T>(list: { item: T; score: number; group: string }[]) {
  const byScore = new Map<number, { item: T; group: string }[]>();
  for (const x of list) if (x.score > 0) byScore.set(x.score, [...(byScore.get(x.score) ?? []), x]);
  return [...byScore.keys()].sort((a, b) => b - a).flatMap((sc) => {
    const groups = new Map<string, T[]>();
    for (const x of byScore.get(sc)!) groups.set(x.group, [...(groups.get(x.group) ?? []), x.item]);
    const out: T[] = [], lists = [...groups.values()];
    for (let i = 0; out.length < byScore.get(sc)!.length; i++) for (const l of lists) if (l[i] !== undefined) out.push(l[i]);
    return out;
  });
}
