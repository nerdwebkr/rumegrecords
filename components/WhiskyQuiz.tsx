"use client";

import { useEffect, useState } from "react";
import { keep, kept } from "@/lib/keep";
import { depth, push, travel, usePop } from "@/lib/nav";
import { editLatin } from "./fonts";
import type { Whisky } from "./whiskyData";
import styles from "./WhiskyQuiz.module.css";

// ── 사장님 아무거나 추천 좀 해주세요 = 취향 질문지 (2026-11-23 사장님: "취향에 따라 위스키를 추천해드려요" 기사 → 질문지 → 추천 3개) ──
// 처음엔 "위스키 MBTI"(네 글자 유형)였는데 2026-11-24 사장님 "질문지로 술 유도는 좋은데 MBTI는 빼자" → 글자 없이 취향 설명 + 추천만
// 2026-11-27 사장님 "첫 질문으로 위스키·칵테일·와인·맥주를 고르고 그 다음 질문지를 더 만들어서" → 첫 질문 = 술 종류, 그다음 = 그 술의 질문 → 그 메뉴에서 추천
// (파일 이름은 그대로 WhiskyQuiz)
// 술 메뉴 첫 화면 기사 박스에서 열림. 결과 = 루멕 메뉴 중 맛 점수가 가장 가까운 것 + 취향 설명
// ⚠ 질문·취향 설명·맛 점수(TASTE)는 전부 Claude 초안 — 사장님이 보고 고치기. 새 술을 메뉴에 넣으면 그 종류의 TASTE 에도 점수를 넣어야 추천에 나옴
//
// mix = 비슷한 점수끼리 섞는 정도 (거리에 0~mix 사이 작은 값을 더함 → 점수가 거의 같은 술끼리 순서가 바뀜, 2026-11-30)
// 종류마다: axes = 맛 축(각 0~1, 앞쪽 hi 가 1) · questions = 질문(답 a = 그 축 1, 답 b = 0) · taste = 메뉴 id 별 점수 · count = 추천 몇 개 · heavy = 호불호가 커서 2배로 따지는 축
type Axis = { key: string; hiName: string; loName: string; hiText: string; loText: string };
type Kind = { key: string; label: string; menu: string; count: number; heavy?: string; mix?: number; axes: Axis[]; questions: { axis: string; q: string; a: string; b: string }[]; taste: Record<string, Record<string, number>> };

const KINDS: Kind[] = [
  {
    key: "whisky", label: "위스키", menu: "whisky", count: 3, heavy: "smoke",
    // mix 0.1 (2026-11-30 사장님 "우리 위스키 전부 추천 가능해?"): 답 조합 128가지를 다 돌려 보니 듀어스 12년이 한 번도 안 나옴(맛 점수가 글렌그란트·글렌리벳·히비키·몽키숄더와 거의 같음)
    //   → 비슷한 것끼리 섞어서 20개 전부 가끔은 나오게. 0.1 까지는 스모키 원하는 사람한테 안 스모키(또는 반대)가 끼는 일 없음
    mix: 0.1,
    // 맛 축 네 개: 스모키 ↔ 깔끔 / 달콤 ↔ 드라이 / 묵직 ↔ 가벼움 / 깊은 셰리·말린 과일 ↔ 상큼한 과일·바닐라
    axes: [
      { key: "smoke", hiName: "스모키", loName: "깔끔", hiText: "모닥불 같은 피트 향을 즐기는 편", loText: "연기 향 없이 깨끗한 맛을 좋아하는 편" },
      { key: "sweet", hiName: "달콤", loName: "드라이", hiText: "꿀·캐러멜 같은 단맛이 반가운 편", loText: "달지 않고 맵싸하거나 쌉쌀한 쪽" },
      { key: "body", hiName: "묵직", loName: "가벼움", hiText: "진하고 묵직하게 천천히 마시는 편", loText: "가볍고 부드럽게, 하이볼로도 좋은 편" },
      { key: "rich", hiName: "깊은 셰리", loName: "상큼한 과일", hiText: "건포도·초콜릿 같은 깊은 향", loText: "사과·시트러스·바닐라 같은 산뜻한 향" },
    ],
    questions: [
      { axis: "smoke", q: "캠핑장 모닥불 냄새, 어때요?", a: "좋아요. 옷에 배어도 좋아", b: "잠깐은 괜찮은데 오래는 별로" },
      { axis: "sweet", q: "카페에서 고르는 커피는?", a: "바닐라 라떼, 모카", b: "아메리카노, 에스프레소" }, // 2026-11-30 사장님 (그 전 a = 바닐라 라떼, 카라멜 마키아토 → 딥 초콜릿 → 모카)
      // (2026-11-30 "맥주를 고른다면?" 뺌 — 사장님 "위스키 질문에서 맥주 고르는 게 이상해")
      { axis: "rich", q: "과일을 고른다면?", a: "건포도·무화과 같은 말린 과일", b: "사과·배·귤 같은 싱싱한 과일" },
      { axis: "smoke", q: "처음 보는 술을 고를 때 나는?", a: "호불호 갈리는 개성파 도전", b: "누구나 좋아하는 무난한 맛" },
      { axis: "sweet", q: "술과 함께라면?", a: "초콜릿·케이크 같은 디저트", b: "잠봉·소시지 같은 짭짤한 안주" }, // 2026-11-30 사장님 (그 전 육포·견과류)
      { axis: "body", q: "위스키는 이렇게 마시고 싶어요", a: "그대로(니트) 천천히 음미", b: "하이볼이나 얼음 넣어 가볍게" },
      { axis: "rich", q: "어울리는 공간은?", a: "벽난로 있는 오래된 서재", b: "햇살 드는 테라스" },
    ],
    // 위스키별 맛 점수 (0~1) — 공개된 맛 설명을 보고 Claude가 매긴 초안
    // 2026-11-30 다시 매김 (사장님 "우리 위스키 전부 추천 가능해? → 최선으로"): 비슷한 술끼리 점수가 겹쳐서 1등을 한 번도 못 하는 술이 5개(글렌모렌지·글렌리벳·우드포드·야마자키·듀어스) →
    //   안 스모키 15개를 맛 설명 범위 안에서 서로 다른 자리로 벌림 (버번 = 바닐라 쪽 rich 낮게, 셰리 = rich 높게, 하이볼용 = body 낮게, 맵싸·드라이 = sweet 낮게). 이제 20개 전부 어떤 답에선 1등
    //   스모키 5개(킬호만·탈리스커·아드벡·라가불린·조니워커)는 그대로. 겹치는 술 우선순위는 사장님이 정해 주기로
    taste: {
      "glengrant-arboralis": { smoke: 0, sweet: .8, body: .1, rich: .1 },
      "tamnavulin-sherry": { smoke: 0, sweet: .9, body: .3, rich: .9 },
      "glenmorangie-12": { smoke: 0, sweet: .5, body: .3, rich: .1 },
      "macallan-12": { smoke: 0, sweet: .8, body: .9, rich: .9 },
      "glenlivet-12": { smoke: 0, sweet: .2, body: .2, rich: .1 },
      "balvenie-12": { smoke: 0, sweet: .9, body: .8, rich: .5 },
      "talisker-10": { smoke: .6, sweet: .3, body: .6, rich: .3 },
      "ardbeg-10": { smoke: 1, sweet: .4, body: .6, rich: .1 },
      "lagavulin-16": { smoke: .9, sweet: .6, body: .9, rich: .6 },
      "bunnahabhain-12": { smoke: .1, sweet: .4, body: .9, rich: .9 },
      "makers-mark": { smoke: 0, sweet: .9, body: .7, rich: .1 },
      "woodford-reserve": { smoke: 0, sweet: .5, body: .9, rich: .1 },
      "wildturkey-rarebreed": { smoke: 0, sweet: .2, body: 1, rich: .2 },
      "suntory-old": { smoke: 0, sweet: .5, body: .2, rich: .8 },
      "yamazaki": { smoke: 0, sweet: .5, body: .8, rich: .5 },
      "monkey-shoulder": { smoke: 0, sweet: .9, body: .3, rich: .4 },
      "johnniewalker-black": { smoke: .3, sweet: .5, body: .5, rich: .4 },
      "dewars-12": { smoke: 0, sweet: .3, body: .1, rich: .5 },
    },
  },
  {
    key: "cocktail", label: "칵테일", menu: "cocktail", count: 3,
    // 맛 축 네 개 (2026-11-27 Claude 초안): 달콤·크리미 ↔ 쌉쌀·상큼 / 톡 쏘는 탄산 ↔ 진하게 홀짝 / 술맛 진하게 ↔ 가볍게 / 루멕만의 특별한 잔 ↔ 익숙한 클래식
    axes: [
      { key: "sweet", hiName: "달콤", loName: "쌉쌀·상큼", hiText: "달달하고 부드러운 맛이 반가운 편", loText: "쌉쌀하거나 상큼하게 끝나는 맛이 좋은 편" },
      { key: "fizz", hiName: "청량", loName: "진한 한 잔", hiText: "탄산 톡 쏘게 시원하게 마시는 편", loText: "탄산 없이 진하게, 천천히 홀짝이는 편" },
      { key: "strong", hiName: "술맛 진하게", loName: "가볍게", hiText: "술맛이 확실히 느껴지는 게 좋은 편", loText: "술맛은 살짝, 가볍게 즐기는 편" },
      { key: "unique", hiName: "특별한 잔", loName: "익숙한 맛", hiText: "여기서만 마실 수 있는 특별한 한 잔을 찾는 편", loText: "어디서나 아는 익숙한 맛이 편한 편" },
    ],
    questions: [
      { axis: "sweet", q: "오늘 입이 원하는 맛은?", a: "달달하고 부드러운 맛", b: "쌉쌀하고 상큼한 맛" },
      { axis: "fizz", q: "더 당기는 건?", a: "톡 쏘는 탄산수", b: "부드러운 라떼" },
      { axis: "strong", q: "술은 얼마나 세게?", a: "술맛이 확 느껴지게", b: "가볍게, 술맛은 살짝만" },
      { axis: "unique", q: "나는 평소에", a: "새로운 메뉴를 시도하는 것을 좋아한다", b: "대중적인 메뉴가 좋다" },
      { axis: "sweet", q: "디저트 메뉴판을 펼쳤어요", a: "티라미수·초코 케이크", b: "레몬 셔벗·자몽 에이드" },
      { axis: "fizz", q: "첫 잔은 어떻게?", a: "시원하게 쭉 들이켜기", b: "천천히 향부터 음미하기" },
    ],
    // 칵테일·하이볼 맛 점수 — 사장님 메뉴의 재료를 보고 Claude가 매긴 초안
    taste: {
      "lonely-people": { sweet: .6, fizz: 0, strong: .9, unique: 1 },
      "tomodachi": { sweet: .4, fizz: 1, strong: .4, unique: .8 },
      "espresso-martini": { sweet: .7, fizz: 0, strong: .6, unique: .5 },
      "kim-myungjin": { sweet: .9, fizz: 0, strong: .2, unique: 1 },
      "lee-sumin": { sweet: .8, fizz: 0, strong: .6, unique: 1 },
      "lee-dongjun": { sweet: .7, fizz: 0, strong: .6, unique: 1 }, // 2026-12-07 새 메뉴 (헤네시·블랙티·우유) — Claude 초안
      "rum-coke": { sweet: .7, fizz: 1, strong: .4, unique: 0 },
      "vodka-collins": { sweet: .3, fizz: 1, strong: .3, unique: .1 },
      "godfather": { sweet: .5, fizz: 0, strong: 1, unique: .6 },
      "gin-tonic": { sweet: .2, fizz: 1, strong: .4, unique: 0 },
      "hendricks-tonic": { sweet: .2, fizz: 1, strong: .4, unique: .3 },
      "campari-tonic": { sweet: .1, fizz: 1, strong: .3, unique: .3 },
      "kaku-highball": { sweet: .1, fizz: 1, strong: .4, unique: 0 },
      "yuzu-highball": { sweet: .4, fizz: 1, strong: .4, unique: .2 },
    },
  },
  {
    key: "wine", label: "와인", menu: "wine", count: 3,
    // 맛 축 네 개 (2026-11-27 Claude 초안): 레드 ↔ 화이트 / 묵직 ↔ 가벼움 / 탄산 섞어 청량 ↔ 와인 그대로 / 병으로 함께 ↔ 잔으로 가볍게
    axes: [
      { key: "red", hiName: "레드", loName: "화이트", hiText: "체리·자두 같은 진한 과일 향의 레드 쪽", loText: "청사과·레몬 같은 상큼한 화이트 쪽" },
      { key: "body", hiName: "묵직", loName: "가벼움", hiText: "진하고 묵직하게, 오래 남는 맛", loText: "가볍고 산뜻하게 넘어가는 맛" },
      { key: "fizz", hiName: "청량", loName: "그대로", hiText: "탄산을 섞어 시원하게 마시는 편", loText: "와인 그대로 천천히 마시는 편" },
      { key: "share", hiName: "병으로 함께", loName: "잔으로 가볍게", hiText: "여럿이 병으로 나눠 마시는 편", loText: "혼자나 둘이서 잔으로 한두 잔" },
    ],
    questions: [
      { axis: "red", q: "오늘 안주는?", a: "잠봉과 아미카칩", b: "올리브 플래터" }, // 2026-11-30 사장님: 잠봉 = 무거운 느낌 → 레드 쪽, 올리브 = 가벼운 느낌 → 화이트 쪽 (그 전 스테이크·치즈 / 회·샐러드)
      { axis: "body", q: "와인은 어떤 느낌이 좋아요?", a: "진하고 묵직하게", b: "가볍고 산뜻하게" },
      { axis: "fizz", q: "오늘 끌리는 건?", a: "탄산 섞어 시원하게", b: "와인 그대로 천천히" },
      // (2026-11-30 "좋아하는 과일 향은?" 뺌 — 안주 질문과 같은 레드↔화이트 축이라 겹침, 사장님)
      { axis: "share", q: "오늘 몇 명이서 왔어요?", a: "여럿이서, 병으로 나눠 마실래요", b: "혼자 또는 둘, 잔으로 한두 잔" },
    ],
    // 와인 맛 점수 — 와인 정보(종류·맛 설명)를 보고 Claude가 매긴 초안
    taste: {
      "baron-de-valls": { red: 1, body: .4, fizz: 0, share: 0 },
      "baron-de-valls-blanco": { red: 0, body: .2, fizz: 0, share: 0 },
      "hawkes-drift": { red: 0, body: .4, fizz: 0, share: 1 },
      "faliero-appassimento": { red: 1, body: 1, fizz: 0, share: 1 },
      "clos-du-gaimont-vouvray": { red: 0, body: .3, fizz: 0, share: 1 },
      "roc-de-candale": { red: 1, body: .8, fizz: 0, share: 1 },
      "tinto-de-verano": { red: 1, body: .1, fizz: 1, share: 0 },
      "vino-blanco-de-verano": { red: 0, body: .1, fizz: 1, share: 0 },
      "danti-moscato": { red: 0, body: 0, fizz: 1, share: 1 }, // 2026-12-07 새 메뉴 (달콤한 스파클링, 병) — Claude 초안
      "vin-chaud": { red: 1, body: .5, fizz: 0, share: 0 },    // 2026-12-07 새 메뉴 (따뜻한 와인, 잔) — Claude 초안 (헤네시 코냑은 와인이 아니라 추천에서 뺌)
    },
  },
  {
    key: "beer", label: "맥주", menu: "beer", count: 1,
    // 맛 축 두 개 (2026-11-27 Claude 초안): 진한 흑맥주 ↔ 맑은 라거 / 쌉쌀·드라이 ↔ 부드럽고 고소
    axes: [
      { key: "dark", hiName: "진한 흑맥주", loName: "맑은 라거", hiText: "캐러멜·구운 몰트 향의 진한 색 맥주", loText: "맑은 황금색, 시원한 라거" },
      { key: "dry", hiName: "드라이", loName: "부드러움", hiText: "깔끔하고 쌉쌀하게 톡 끝나는 맛", loText: "부드럽고 고소하게 넘어가는 맛" },
    ],
    questions: [
      { axis: "dark", q: "맥주 색을 고른다면?", a: "진한 갈색 흑맥주", b: "맑은 황금색 라거" },
      { axis: "dry", q: "목 넘김은?", a: "깔끔하고 쌉쌀하게 톡", b: "부드럽고 고소하게" },
      { axis: "dark", q: "같이 먹고 싶은 건?", a: "달달한 디저트·견과류", b: "치킨·튀김" },
    ],
    // 맥주 맛 점수 — Claude 초안
    taste: {
      "stella-artois": { dark: 0, dry: .5 },
      "kozel-dark": { dark: 1, dry: 0 },
      "asahi-super-dry": { dark: 0, dry: 1 },
    },
  },
];

// drinks = 메뉴별 술 목록 (BarMenu 가 넘김, 키 = 메뉴 key)
// more = 결과 맨 아래 기사 박스 (술 메뉴 첫 화면의 "위스키 잘 모르는데요" · "이달의 술과 바이츠", 2026-12-01 사장님)
export default function WhiskyQuiz({ drinks, onPick, onClose, more = [] }:
  { drinks: Record<string, Whisky[]>; onPick: (w: Whisky) => void; onClose: () => void; more?: { img: string; title: string; go: () => void }[] }) {
  const [kindKey, setKindKey] = useState<string | null>(() => kept("quizKind") ?? null); // 첫 질문 답 = 술 종류
  const [answers, setAnswers] = useState<(0 | 1)[]>(() => kept("quizAnswers") ?? []);   // 그다음 답들 (1 = a, 0 = b)
  useEffect(() => { keep({ quizKind: kindKey, quizAnswers: answers }); }, [kindKey, answers]); // 새로고침해도 풀던 문제부터
  // 뒤로가기 (2026-11-30 사장님): ← · 폰 뒤로가기 = 첫 질문(술 종류 고르기)으로, 한 질문씩 되돌리기 = "← 이전 질문" 버튼
  //   술 종류 고르기 = 기록 한 칸(push), 그다음 답들은 그 칸 안에서만 바뀜(keep) → 질문·결과 어디서든 뒤로 = 첫 질문, 첫 질문에서 뒤로 = 질문지 밖
  //   (같은 날 잠깐 = 답 하나마다 한 칸 → "이전 질문 버튼이 있으니 뒤로가기는 첫 질문으로")
  const chooseKind = (k: string) => { if (push({ quizKind: k, quizAnswers: [] })) { setKindKey(k); setAnswers([]); } };
  usePop(() => { const st = history.state; if (!st?.drinkQuiz) return; setKindKey(st.quizKind ?? null); setAnswers(st.quizAnswers ?? []); });
  const kind = KINDS.find((k) => k.key === kindKey) ?? null;
  const total = kind ? kind.questions.length + 1 : 1; // 첫 질문(술 종류) 포함
  const step = kind ? answers.length + 1 : 0;
  const done = !!kind && answers.length >= kind.questions.length;

  // 축마다 평균 (답이 둘이면 0, 0.5, 1 · 하나면 0 또는 1)
  const me: Record<string, number> = {};
  if (kind) for (const a of kind.axes) {
    const vals = kind.questions.map((q, i) => (q.axis === a.key ? answers[i] : undefined)).filter((v): v is 0 | 1 => v !== undefined);
    me[a.key] = vals.length ? vals.reduce<number>((s, v) => s + v, 0) / vals.length : 0.5;
  }

  // 추천 = 그 메뉴에서 맛 점수가 가장 가까운 것 (heavy 축은 2배로 따짐)
  //   mix 가 있으면 거리에 작은 값을 더해 섞음. 같은 답이면 이번 방문 동안은 같은 결과(정보 창 열었다 닫아도 안 바뀜) — seed = 질문지 열 때 한 번 정함
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const jitter = (id: string) => { let h = seed ^ 2166136261; for (const ch of id + answers.join("")) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0) / 2 ** 32; };
  const picks = done && kind
    ? (drinks[kind.menu] ?? [])
        .filter((w) => kind.taste[w.id])
        .map((w) => ({ w, d: kind.axes.reduce((s, a) => s + (a.key === kind.heavy ? 2 : 1) * (kind.taste[w.id][a.key] - me[a.key]) ** 2, 0) + (kind.mix ? jitter(w.id) * kind.mix : 0) }))
        .sort((x, y) => x.d - y.d)
        .slice(0, kind.count)
    : [];
  const restart = () => { const at = history.state?.quizAt; if (typeof at === "number" && at < depth()) travel(at - depth()); else { setAnswers([]); setKindKey(null); } }; // 첫 질문 칸으로

  return (
    <div className={`${styles.wrap} ${editLatin.variable}`}>
      <button type="button" className={styles.close} onClick={onClose} aria-label="닫기">✕</button>
      <div className={styles.card}>
        <p className={styles.kicker}>취향에 따라 술을 추천해드려요</p>
        <h2 className={styles.title}>사장님 아무거나 추천 좀 해주세요..</h2>

        {!kind ? (
          <>
            {/* 첫 질문 = 술 종류 (2026-11-27 사장님) */}
            <div className={styles.progress}><span style={{ width: "0%" }} /></div>
            <p className={styles.count}>첫 질문</p>{/* 술 종류마다 질문 수가 달라서 전체 수는 고른 뒤에 */}
            <p className={styles.q}>오늘은 어떤 술이 당기세요?</p>
            <div className={`${styles.answers} ${styles.kinds}`}>
              {KINDS.map((k) => <button key={k.key} type="button" onClick={() => chooseKind(k.key)}>{k.label}</button>)}
            </div>
          </>
        ) : !done ? (
          <>
            {/* 진행 막대 + 질문 */}
            <div className={styles.progress}><span style={{ width: `${(step / total) * 100}%` }} /></div>
            <p className={styles.count}>{step + 1} / {total}</p>
            <p className={styles.q}>{kind.questions[answers.length].q}</p>
            <div className={styles.answers}>
              <button type="button" onClick={() => setAnswers([...answers, 1])}>{kind.questions[answers.length].a}</button>
              <button type="button" onClick={() => setAnswers([...answers, 0])}>{kind.questions[answers.length].b}</button>
            </div>
            <button type="button" className={styles.prev} onClick={() => (answers.length ? setAnswers(answers.slice(0, -1)) : restart())}>← 이전 질문</button>
          </>
        ) : (
          <>
            {/* 결과: 추천이 맨 위 (2026-11-24 사장님), 취향 설명은 그 아래 */}
            <p className={styles.recoHead}>루멕이 추천하는 {kind.label}</p>
            <ol className={styles.recos}>
              {picks.map(({ w }, i) => (
                <li key={w.id}>
                  <button type="button" onClick={() => onPick(w)}>
                    <span className={styles.rank}>{i + 1}</span>
                    <span className={styles.recoText}>
                      <strong>{w.name}</strong>
                      <span>{w.top.join(" · ")}</span>
                    </span>
                    <span className={styles.recoGo} aria-hidden="true">→</span>
                  </button>
                </li>
              ))}
            </ol>
            {/* "당신의 취향은" + 취향 한 줄·설명은 2026-12-01 뺌 (사장님). 축 이름·설명 글(hiName·hiText 등)은 데이터에 남겨 둠 */}
            <button type="button" className={`${styles.prev} ${styles.again}`} onClick={restart}>↺ 다시 하기</button>{/* 추천 바로 밑 · 오른쪽 (2026-12-01 사장님) */}
            {/* 그 밑 = "추가 컨텐츠" (맨 위 "취향에 따라 술을 추천해드려요" 와 같은 작은 회색 글씨) + 술 메뉴 첫 화면 기사 박스 두 개 (누르면 지구본 · 이달의 기사) */}
            {more.length > 0 && <p className={`${styles.kicker} ${styles.moreHead}`}>더 둘러보기</p>}{/* 2026-12-01 "추가 컨텐츠" → Contents → More... → "더 둘러보기", 조금 굵게 */}
            {more.length > 0 && (
              <div className={styles.more}>
                {more.map((m) => (
                  <button key={m.title} type="button" onClick={m.go}>
                    <span className={styles.moreImg}><img src={m.img} alt="" /></span>
                    <span className={styles.moreTitle}>{m.title}</span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
