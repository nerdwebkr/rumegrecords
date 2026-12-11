"use client";

import { titleFont, editKo } from "./fonts";
import NavButtons from "./NavButtons";
import styles from "./Beans.module.css";

// ── 루멕 원두 (바 그림의 그라인더 누르면 열림, 2026-11-19, hash #beans) ──
// 레퍼런스 = 사장님이 보여준 "COFFEE TYPES FLAVOR PROFILE MAP" 그림:
//   원두 이름 → 원두 그림 → 키워드 3개 → 맛 4가지 점 표(5칸) → FLAVOR NOTES → 설명
// 배경 = 라운지 베이지 #ebe7df (사장님 요청)
// 손님용 정보만 (사장님 결정 2026-11-19). 분쇄도·레시피·운영 메모는 docs/원두정보.md 에만
// 원두 그림 = Claude가 그린 SVG (photo 에 사진 주소 넣으면 사진으로 바뀜)
//   2026-11-19 퍼블릭 도메인 원두 사진(public/images/beans/, art/beans/extract.js)으로 바꿔 봤다가 사장님 "별로다"로 그림으로 되돌림

type Bean = {
  kind: string;        // 위 작은 글씨 (어디에 쓰는 원두인지)
  name: string;        // 큰 이름 (영문 대문자, Anton)
  sub: string;         // 이름 아래 작은 글씨
  photo: string;       // 원두 사진 주소 ("" = 그린 원두)
  roast: [string, string]; // 그린 원두 색 [밝은 쪽, 어두운 쪽] (로스팅 정도 느낌)
  keywords: string[];  // 키워드 3개
  scores: { label: string; value: number }[]; // 맛 4가지, 5점 만점
  notes: string[];     // FLAVOR NOTES
  desc: string;
  info: [string, string][]; // 아래 작은 정보 줄 [제목, 내용]
};

// ⚠ 점수(scores)는 받은 맛 설명을 보고 Claude가 임시로 매긴 것 — 사장님이 확인·수정
const BEANS: Bean[] = [
  {
    kind: "ESPRESSO · 에스프레소",
    name: "BARBER SHOP",
    sub: "Sixties Coffee Blend",
    photo: "",
    roast: ["#6b3f22", "#2a170c"],
    keywords: ["묵직한", "고소한", "긴 여운"],
    scores: [
      { label: "산미", value: 1 },
      { label: "단맛", value: 2 },
      { label: "쓴맛", value: 4 },
      { label: "바디", value: 5 },
    ],
    notes: ["카카오", "다크초콜릿", "구수함"],
    desc: "브라질 모지아나와 콜롬비아 수프리모를 섞은 다크 로스트 블렌드예요. 산미는 거의 없고, 묵직한 바디와 긴 여운이 남아요. 라떼처럼 우유가 들어간 음료와 특히 잘 어울려요.",
    info: [
      ["산지", "브라질 · 콜롬비아"],
      ["로스팅", "다크 로스트"],
      ["이런 메뉴에", "라떼 · 아몬드 크림 라떼 · 바닐라 라떼 · 모카"],
    ],
  },
  {
    kind: "POUR OVER · 드립",
    name: "KOKE HONEY",
    sub: "Ethiopia · G1 Specialty",
    photo: "",
    roast: ["#a3693c", "#5a3418"],
    keywords: ["화사한", "달콤한", "꽃향"],
    scores: [
      { label: "산미", value: 4 },
      { label: "단맛", value: 4 },
      { label: "쓴맛", value: 1 },
      { label: "바디", value: 2 },
    ],
    notes: ["꽃향", "복숭아", "꿀"],
    desc: "에티오피아 코케 지역의 스페셜티 원두를 허니 프로세스로 가공했어요. 꽃향과 복숭아 같은 과일 향, 밝은 산미 뒤에 꿀 같은 단맛이 남아요. 한 잔씩 손으로 내려 드려요.",
    info: [
      ["산지", "에티오피아 코케"],
      ["가공", "허니 프로세스"],
      ["메뉴", "푸어 오버 · 8,000원"],
    ],
  },
];

// 그린 원두 한 알 (타원 + 가운데 갈라진 홈 + 빛)
function BeanDrawing({ roast, id }: { roast: [string, string]; id: string }) {
  return (
    <svg viewBox="0 0 200 200" className={styles.beanArt} aria-hidden="true">
      <defs>
        <radialGradient id={`bean-${id}`} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor={roast[0]} />
          <stop offset="100%" stopColor={roast[1]} />
        </radialGradient>
      </defs>
      <g transform="rotate(-18 100 100)">
        <ellipse cx="100" cy="100" rx="62" ry="80" fill={`url(#bean-${id})`} />
        {/* 가운데 홈 (살짝 S자) */}
        <path d="M100 24 C 84 60, 116 140, 100 176" fill="none" stroke={roast[1]} strokeWidth="9" strokeLinecap="round" />
        <path d="M100 24 C 84 60, 116 140, 100 176" fill="none" stroke="#000" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
        {/* 윗면 빛 */}
        <ellipse cx="74" cy="70" rx="14" ry="26" fill="#fff" opacity=".12" />
      </g>
    </svg>
  );
}

// 점 5개 (value 개수만큼 채움)
function Dots({ value }: { value: number }) {
  return (
    <span className={styles.dots} aria-label={`5점 중 ${value}점`}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= value ? styles.dotOn : styles.dot} />)}
    </span>
  );
}

export default function Beans({ onClose }: { onClose: () => void }) {
  return (
    <div className={`${styles.screen} ${editKo.variable}`}>
      <NavButtons className={styles.back} onExit={onClose} />

      <header className={styles.top}>
        <h1 className={`${styles.title} ${titleFont.className}`}>RUMEG COFFEE BEANS</h1>
        <div className={styles.rule}><span className={styles.ruleBean} aria-hidden="true" /></div>
        <p className={styles.subtitle}>루멕에서 내리는 두 가지 원두</p>
      </header>

      <div className={styles.cols}>
        {BEANS.map((b, i) => (
          <section key={b.name} className={styles.col}>
            <p className={styles.kind}>{b.kind}</p>
            <h2 className={`${styles.name} ${titleFont.className}`}>{b.name}</h2>
            <p className={styles.sub}>{b.sub}</p>

            <div className={styles.bean}>
              {b.photo
                ? <img src={b.photo} alt={`${b.name} 원두`} className={styles.beanArt} draggable={false} />
                : <BeanDrawing roast={b.roast} id={String(i)} />}
            </div>

            <p className={styles.keywords}>{b.keywords.join("  •  ")}</p>

            {/* 맛 4가지 점 표 */}
            <div className={styles.table}>
              {b.scores.map((s) => (
                <div key={s.label} className={styles.row}>
                  <span className={styles.rowLabel}>{s.label}</span>
                  <Dots value={s.value} />
                </div>
              ))}
            </div>

            <p className={styles.section}><span>FLAVOR NOTES</span></p>
            <ul className={styles.notes}>
              {b.notes.map((n) => <li key={n}>{n}</li>)}
            </ul>

            <p className={styles.desc}>{b.desc}</p>

            <dl className={styles.info}>
              {b.info.map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}
