"use client";

import { useRef, useState } from "react";
import { MONTHS, type MonthIssue } from "./monthData";
import type { Whisky } from "./whiskyData";
import { newsFont } from "./fonts";
import styles from "./MonthArticle.module.css";

// ── 이달의 술과 바이츠 (2026-11-25 사장님, 2026-12-05 잡지 펼친 면 모양으로 바꿈 — 그 전 = 루멕 신문 1면) ──
// 술 메뉴 첫 화면(Ruumeg) 세 번째 기사에서 열림
// 왼쪽 = 네이버 블로그처럼 카테고리 (전체보기 · 해마다 · 달마다), 좁은 화면은 오른쪽 위 "카테고리 ▾" → 펼침 (2026-11-25)
// 달마다 쌓이는 내용 = monthData.ts

const EN_MONTH = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

const part = (it: MonthIssue) => { const [y, m] = it.month.split("-").map(Number); return { y, m, dot: `${y}.${String(m).padStart(2, "0")}` }; };

export default function MonthArticle({ view, onView, find, onPick }: {
  view: string;                                   // 보고 있는 달 "2026-11" ("all" = 전체보기)
  onView: (key: string) => void;
  find: (id: string) => Whisky | undefined;       // 술 id → 술
  onPick: (w: Whisky) => void;                    // 술 정보 창 열기
}) {
  const [listOpen, setListOpen] = useState(false); // 좁은 화면: 카테고리 펼침
  const scrollRef = useRef<HTMLDivElement>(null);
  const issue = MONTHS.find((x) => x.month === view) ?? MONTHS[0];
  const years = [...new Set(MONTHS.map((x) => part(x).y))];
  const go = (key: string) => { onView(key); setListOpen(false); scrollRef.current?.scrollTo({ top: 0 }); };
  return (
    <div className={styles.wrap}>
      {/* 좁은 화면 오른쪽 위 */}
      <button type="button" className={styles.listBtn} aria-expanded={listOpen} onClick={() => setListOpen(!listOpen)}>카테고리 {listOpen ? "▴" : "▾"}</button>
      <div ref={scrollRef} className={styles.scroll}>
        <div className={styles.layout}>
          {/* 카테고리 (네이버 블로그처럼) */}
          <nav className={`${styles.side} ${listOpen ? styles.sideOpen : ""}`} aria-label="카테고리">
            <h2>카테고리</h2>
            <button type="button" className={`${styles.all} ${view === "all" ? styles.now : ""}`} onClick={() => go("all")}>전체보기 <em>({MONTHS.length})</em></button>
            <p className={styles.cat}>이달의 술과 바이츠 <em>({MONTHS.length})</em></p>
            {years.map((yy) => {
              const list = MONTHS.filter((x) => part(x).y === yy);
              return (
                <div key={yy}>
                  <p className={styles.year}><i aria-hidden="true">└</i>{yy}년 <em>({list.length})</em></p>
                  <ul>
                    {list.map((x) => (
                      <li key={x.month}>
                        <button type="button" className={view === x.month ? styles.now : ""} aria-current={view === x.month ? "page" : undefined} onClick={() => go(x.month)}>
                          <i aria-hidden="true">└</i>{part(x).m}월 · {find(x.drink)?.name}{x === MONTHS[0] && <b className={styles.fresh}>N</b>}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </nav>

          {view === "all" ? (
            /* 전체보기 = 글 목록 */
            <section className={styles.posts}>
              <h1>전체보기 <em>{MONTHS.length}개의 글</em></h1>
              <ul>
                {MONTHS.map((x) => (
                  <li key={x.month}>
                    <button type="button" onClick={() => go(x.month)}>
                      <img src={x.bite.photo} alt="" loading="lazy" />
                      <span><strong>[속보] {part(x).m}월의 술과 바이츠</strong><span>{find(x.drink)?.name}{x.bite.name && ` · ${x.bite.name}`}</span><em>{part(x).dot}</em></span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : <Article key={issue.month} issue={issue} drink={find(issue.drink)} onPick={onPick} />}
        </div>
      </div>
    </div>
  );
}

// 기사 한 편 = 잡지 한 면 (2026-12-05 사장님 "차라리 이런 식으로 엎어버리자" — 일본 음식 잡지 "JAPAN EATS" 참고)
//   오른쪽 위 제목 "12월 이달의 술과 바이츠" = 크기가 다른 글자를 뭉침 → 01 술(왼쪽 병 | 오른쪽 01 · 이름 · 맛 · 메뉴에서 보기)
//   → 맛 아래 오른쪽 칸에 02 바이츠(번호 · 이름 · 둥근 사진), 병 아래 왼쪽에 바이츠 글 상자가 사진 왼쪽에 걸침
//   (같은 날 "정렬이 너무 깔끔해, 자유롭게" → 술 이야기 상자를 빼고 그 자리에 02, 컴퓨터도 두 면 → 한 면. 두 면 모양 = art/backup_MonthArticle.spread.*.txt)
//   글자 = 영문 Georgia · 한글 나눔명조(newsFont, 자주 쓰는 한글 2350자 파일 — 아주 드문 글자는 기본 글꼴로 보임)
//   그 전 = 루멕 신문 1면 모양 (art/backup_MonthArticle.newspaper.*.txt)
function Article({ issue, drink, onPick }: { issue: MonthIssue; drink?: Whisky; onPick: (w: Whisky) => void }) {
  const { y, m } = part(issue);
  const { bite } = issue;
  if (!drink) return null;
  // 맛 상자 줄 = monthData 의 notes (빈 칸은 안 보임, 2026-12-08 — 그 전엔 메뉴 데이터의 향·맛·여운·숙성)
  const notes = issue.notes.filter(([, v]) => v);

  return (
    <article className={`${styles.spread} ${newsFont.variable}`}>
      <section className={styles.page}>
        <p className={styles.folio}>{EN_MONTH[m - 1]} {y} · VOL.{String(m).padStart(2, "0")}</p>
        <header className={styles.title}>
          {/* 글자 크기를 달리해 뭉친 제목 (사장님이 보낸 "g e me oeng" 글자 로고처럼): 큰 숫자 | 오른쪽 위 "월" · 그 아래 "이달의" / 맨 아래 "술과" · "바이츠" (높이 살짝 엇갈림) */}
          <h1 aria-label={`${m}월 이달의 술과 바이츠`}>
            <span className={styles.tNum} aria-hidden="true">{m}</span>
            <span className={styles.tMon} aria-hidden="true">월</span>
            <span className={styles.tA} aria-hidden="true">이달의</span>
            <span className={styles.tLow} aria-hidden="true"><span className={styles.tB}>술과</span><span className={styles.tC}>바이츠</span></span>
          </h1>
          {/* 제목 아래 작은 영문 줄 (2026-12-05 사장님 "제목 아래로 내려줘", 그 전 = 맨 위 오른쪽) */}
          <p className={`${styles.folio} ${styles.titleSub}`}>THIS MONTH&apos;S DRINK &amp; BITES</p>
        </header>
        {/* 01 술 + 02 바이츠를 한 판에 (칸 자리 = CSS .drink 의 grid-template-areas) */}
        <div className={styles.drink}>
          <img className={styles.bottle} src={issue.drinkPhoto} alt={drink.name} />
          <div className={styles.drinkHead}>
            <p className={styles.no}>01</p>
            <div>
              <h2 className={styles.drinkName}>{drink.en}</h2>
              <p className={styles.drinkSub}>{drink.name}{drink.type && ` · ${drink.type}`}{drink.abv && ` · ${drink.abv}`}</p>
            </div>
          </div>
          {/* 맛 = 상자 없이 (2026-12-05 사장님 "박스 없이 자연스레") + 그 아래 "메뉴에서 보기 →" (술 이야기 상자를 빼면서 이리로) */}
          <div className={styles.notes}>
            {notes.length > 0 && (<>
              <p className={styles.notesHead}>TASTING NOTE</p>
              <dl>{notes.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </>)}
            <button type="button" className={styles.more} onClick={() => onPick(drink)}>메뉴에서 보기 →</button>
          </div>
          {/* 02 바이츠: 둥근 사진 | 그 오른쪽에 번호 · 이름 (오른쪽 칸, 2026-12-05 "02 팥토스트는 사진 오른쪽으로") */}
          <div className={styles.biteR}>
            <img className={styles.plate} src={bite.photo2} alt={bite.name || "이달의 바이츠"} />
            <div className={styles.drinkHead}>
              <p className={styles.no}>02</p>
              {bite.name && <h2 className={`${styles.drinkName} ${styles.biteName}`}>{bite.name}</h2>}
            </div>
          </div>
          {/* 바이츠 글 상자 = 사진 왼쪽에 걸침 (같은 날 "설명 박스는 사진 왼쪽으로") */}
          <div className={`${styles.box} ${styles.biteBox}`}>
            {bite.price && <p className={styles.boxSub}>{bite.price}</p>}
            {bite.desc && <p>{bite.desc}</p>}
            {bite.writer && <p className={styles.writer}>- {bite.writer}</p>}
          </div>
        </div>
        <div className={styles.pageNoRow}>
          <p className={styles.pageNo}>RUMEG RECORDS · SEOUL STATION</p>
          <p className={styles.pageNo}>CAFE &amp; BAR · {y}.{String(m).padStart(2, "0")}</p>
        </div>
      </section>
    </article>
  );
}
