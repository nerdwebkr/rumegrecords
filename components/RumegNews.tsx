"use client";

import { useEffect, useRef, useState } from "react";
import { kept } from "@/lib/keep";
import { push, restoreScroll, usePop } from "@/lib/nav";
import NavButtons from "./NavButtons";
import { editLatin, editKo } from "./fonts";
import shared from "./PhotoBooth.module.css";
import styles from "./RumegNews.module.css";

// ── 루멕 신문 (라운지 편지 그림 누르면 열림) ──
// 2026-11-10 사장님이 보여준 잡지형 레이아웃 레퍼런스처럼 다시 짬:
//   흰 종이 + 얇은 검은 선 격자, 동그란 기하학 고딕(Outfit + Pretendard), 아주 큰 숫자(01·02), 기울인 작은 글씨, 동그라미 화살표
//   (그 전 = 낡은 회색 종이 + 잉크 번짐 + 옛날 신문 활자. 종이 그림·글꼴 파일은 지우지 않고 남겨 둠)
// 한 호 = 1면(01, 이번 주 손님) + 2면(02, 이번 주 추천곡 + 광고 칸)
// 지금 글·사진은 전부 틀 보여주기용 예시. 내용 바뀌면 아래 LATEST 만 고치면 됨
// ⚠ 신문은 나중에 사장님이 피그마로 만든 이미지로 바꿀 예정 (CLAUDE.md "다음 할 일" 2번)

const INSTAGRAM_URL = "https://www.instagram.com/rumeg.records/";

type Song = { title: string; artist: string };
type QA = { q: string; a: string };
// 손님 한 명. 사진·소개·한마디·묻고 답하기는 없으면 빼도 됨 (그 칸만 안 나옴)
type Guest = { name: string; tag?: string; photo?: string; quote?: string; qa?: QA[] };
// 2면 광고 칸 하나: 작은 머리말 · 크게 쓸 한 줄 · 작은 설명 줄들 (dark = 검은 칸)
type Ad = { title: string; big: string; lines: string[]; dark?: boolean };

// ── 신문 호별 내용 ──
// 매주 1호씩. 고정 칸 = 이번 주 추천곡(4~5곡) + 이번 주 손님(호마다 1명~여러 명)
const LATEST = {
  no: 1,                            // 몇 호
  date: "2026-11-03",               // 펴낸 날 (연-월-일)

  // 이번 주 추천곡: 곡 제목 + 가수 (4~5곡)
  songs: [
    { title: "첫 번째 추천곡 (예시)", artist: "가수 이름" },
    { title: "두 번째 추천곡 (예시)", artist: "가수 이름" },
    { title: "세 번째 추천곡 (예시)", artist: "가수 이름" },
    { title: "네 번째 추천곡 (예시)", artist: "가수 이름" },
    { title: "다섯 번째 추천곡 (예시)", artist: "가수 이름" },
  ] as Song[],

  // 이번 주 손님: 첫 손님 = 1면 맨 위 큰 사진, 둘째부터 = 1면 아래 "ABOUT OUR GUEST" 칸
  guests: [
    {
      name: "○○○ 님",
      tag: "루멕 단골 · 첫 방문 2025년 봄 (예시)",
      photo: "/images/album/01.webp",
      quote: "여기 오면 노래가 먼저 반겨줘요.",
      qa: [
        { q: "루멕을 처음 알게 된 건?", a: "손님과 나눈 이야기를 짧게 옮겨 적는 자리. (예시)" },
        { q: "늘 시키는 메뉴는?", a: "답이 들어갈 자리. (예시)" },
        { q: "루멕에서 듣고 싶은 노래 한 곡", a: "답이 들어갈 자리. (예시)" },
        { q: "루멕에게 한마디", a: "답이 들어갈 자리. (예시)" },
      ],
    },
    {
      name: "△△△ 님",
      tag: "처음 온 손님 (예시)",
      photo: "/images/album/05.webp",
      quote: "LP 소리가 이렇게 따뜻한 줄 몰랐어요.",
      qa: [
        { q: "오늘 들은 곡 중 기억에 남는 건?", a: "답이 들어갈 자리. (예시)" },
      ],
    },
  ] as Guest[],

  // 2면 광고 칸들: 루멕 소개 (내용은 차차 바꿀 예정, 지금은 예시)
  ads: [
    { title: "INSTAGRAM", big: "@rumeg.records", lines: ["새 소식은 인스타에 먼저 올라와요"] },
    { title: "RUMEG TEE", big: "루멕 옷", lines: ["천사 라벨 티셔츠 (예시)", "가게에서 직접 구경하세요"], dark: true },
    { title: "TODAY'S MENU", big: "커피 · 위스키 · 하이볼", lines: ["메뉴는 바 선반을 눌러 보세요 (예시)"] },
    { title: "DJ SESSION", big: "금요일 밤", lines: ["바이닐 부스에서 LP를 틀어요 (예시)"] },
  ] as Ad[],
};
type Issue = typeof LATEST;

// 모든 호 목록 (새 호는 여기에 추가)
const ISSUES: Issue[] = [LATEST];

// "2026-11-03" → { y, m, d, dot: "2026.11.03" }
function dateParts(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const p = (n: number) => String(n).padStart(2, "0");
  return { y, m, d, dot: `${y}.${p(m)}.${p(d)}` };
}
const no2 = (n: number) => String(n).padStart(2, "0"); // 1 → "01"

// 사이트를 처음 열 때의 주소 끝 (라운지 페이지가 화면 열기 전에 주소를 한 번 정리해서, 그 전에 미리 기억해 둠)
let startHash = typeof window !== "undefined" ? window.location.hash : "";

// 처음 열 때 주소 끝이 "#news-2" → 2 (없거나 없는 호면 null). 한 번 쓰고 나면 비움 (나중에 다시 열면 최신 호)
function hashNo() {
  const m = /^#news-(\d+)$/.exec(startHash);
  startHash = "";
  const no = m ? Number(m[1]) : NaN;
  return ISSUES.some((x) => x.no === no) ? no : null;
}

// ── 작은 그림들 (레퍼런스의 동그라미 화살표·위치 핀·메뉴 줄) ──
function ArrowCircle({ filled }: { filled?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className={styles.arrowIcon} aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" />
      <path d="M12 20h15M21 13.5l6.5 6.5-6.5 6.5" fill="none" stroke={filled ? "#fff" : "currentColor"} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function Pin() {
  return (
    <svg viewBox="0 0 24 24" className={styles.pin} aria-hidden="true">
      <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" fill="currentColor" />
    </svg>
  );
}

// 지난 호 목록: 최신 호가 위, 달마다 묶음
function IssueList({ current, onPick }: { current: number; onPick: (no: number) => void }) {
  const sorted = [...ISSUES].sort((a, b) => b.no - a.no);
  const groups: { label: string; items: Issue[] }[] = [];
  for (const it of sorted) {
    const { y, m } = dateParts(it.date);
    const label = `${y}.${no2(m)}`;
    if (groups.at(-1)?.label !== label) groups.push({ label, items: [] });
    groups.at(-1)!.items.push(it);
  }
  return (
    <nav className={styles.issues} aria-label="지난 호">
      <h2 className={styles.issuesHead}>ISSUES</h2>
      {groups.map((g) => (
        <section key={g.label}>
          <h3 className={styles.month}>{g.label}</h3>
          <ul>
            {g.items.map((it) => (
              <li key={it.no}>
                <button type="button" onClick={() => onPick(it.no)}
                  className={`${styles.issueItem} ${it.no === current ? styles.issueOn : ""}`}
                  aria-current={it.no === current ? "page" : undefined}>
                  <span className={styles.issueNo}>NO.{no2(it.no)} <small>{dateParts(it.date).dot}</small></span>
                  <span className={styles.issueTitle}>{it.guests.map((g) => g.name).join(" · ")}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  );
}

export default function RumegNews({ onClose }: { onClose: () => void }) {
  // 지금 보는 호: 주소에 "#news-2"가 있으면 그 호, 아니면 최신 호
  const [no, setNo] = useState(() => hashNo() ?? Math.max(...ISSUES.map((x) => x.no)));
  const [side, setSide] = useState<1 | 2>(() => kept("newsSide") ?? 1);      // 지금 보는 면 (1면 · 2면)
  const [listOpen, setListOpen] = useState(false); // 폰: 지난 호 목록 열림
  const ISSUE = ISSUES.find((x) => x.no === no)!;
  const { guests, songs, ads } = ISSUE;
  const [lead, ...others] = guests;   // 첫 손님 = 1면 맨 위, 둘째부터 = 1면 아래
  const date = dateParts(ISSUE.date);
  const prev = ISSUES.find((x) => x.no === no - 1); // 지난 호 (없으면 undefined)
  const next = ISSUES.find((x) => x.no === no + 1); // 다음 호
  const roomRef = useRef<HTMLDivElement>(null);


  // 주소 끝에 호수가 없으면 붙임 ("#news" → "#news-1", 새로고침·링크 공유해도 그 호)
  useEffect(() => {
    if (!/^#news-\d+$/.test(location.hash)) history.replaceState(history.state, "", location.pathname + location.search + `#news-${no}`); // history.state 그대로 = 뒤로가기 기록 표시 유지
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 호·면 바꾸기 = 뒤로가기 기록 한 칸씩 (lib/nav.ts). 바뀌면 맨 위로 (애니메이션 없음 — 2026-11-04 사장님 결정)
  function pickIssue(n: number) {
    setListOpen(false);
    if (n === no || !push({ newsSide: 1, scroll: 0 }, roomRef.current, location.pathname + location.search + `#news-${n}`)) return;
    setNo(n); setSide(1);
    roomRef.current?.scrollTo({ top: 0 });
  }
  function turnTo(p: 1 | 2) {
    if (p === side || !push({ newsSide: p, scroll: 0 }, roomRef.current)) return;
    setSide(p);
    roomRef.current?.scrollTo({ top: 0 });
  }
  usePop(() => {
    const n = Number(/^#news-(\d+)$/.exec(location.hash)?.[1]);
    if (!ISSUES.some((x) => x.no === n)) return; // 라운지로 나가는 중
    setNo(n); setSide(history.state?.newsSide ?? 1);
    restoreScroll(roomRef.current);
  });

  // 맨 위 메뉴 줄 (레퍼런스의 ≡ · 작은 칸들 · 가운데 로고 · 사람 아이콘 자리)
  const navBar = (
    <div className={`${styles.row} ${styles.navRow}`}>
      <span className={styles.navIcon} aria-hidden="true"><i /><i /><i /></span>
      <span className={styles.navCell}>NO.{no2(ISSUE.no)}</span>
      <span className={`${styles.navCell} ${styles.navWide}`}>{date.dot}</span>
      <button type="button" className={styles.navCell} onClick={() => turnTo(1)}>GUEST</button>
      {/* 가운데 = 루멕 옷 라벨 로고 (art/news/logo.js) */}
      <span className={`${styles.navCell} ${styles.navLogo}`}>
        <img src="/images/news/logo.webp?v=3" alt="Rumeg records" />
      </span>
      <button type="button" className={styles.navCell} onClick={() => turnTo(2)}>PLAYLIST</button>
      <span className={`${styles.navCell} ${styles.navWide}`}>SEOUL STATION</span>
      <span className={styles.navCell}>CAFE &amp; BAR</span>
      <a className={styles.navIcon} href={INSTAGRAM_URL} target="_blank" rel="noopener" aria-label="루멕 인스타그램">↗</a>
    </div>
  );

  // 띠 (레퍼런스의 "✱ LIA TESSIER AS JEAN GREY  MARVEL STUDIOS 2023" 줄)
  const strip = (
    <div className={`${styles.row} ${styles.strip}`}>
      {[0, 1].map((k) => (
        <p key={k}>
          <span className={styles.star} aria-hidden="true">✱</span>
          <b>RUMEG RECORDS<br />NO.{no2(ISSUE.no)}</b>
          <i>{date.dot}</i>
        </p>
      ))}
    </div>
  );

  // ── 1면 (01): 이번 주 손님 ──
  const face1 = (
    <>
      {navBar}
      <div className={`${styles.row} ${styles.spacer}`} />

      {lead && (
        <>
          {/* 맨 위 큰 칸: 왼쪽 큰 사진 | 오른쪽 = 이름·한마디 → 아래 두 칸 (소개 | 바로가기 목록 + 화살표) */}
          <div className={`${styles.row} ${styles.hero}`}>
            {lead.photo
              ? <img className={styles.heroPhoto} src={lead.photo} alt={lead.name} />
              : <div className={styles.heroPhoto} />}
            <div className={styles.heroSide}>
              <div className={styles.heroMain}>
                <p className={styles.kicker}>THIS WEEK&apos;S GUEST</p>
                <h1 className={styles.heroTitle}>{lead.name}</h1>
                {lead.quote && <p className={styles.heroQuote}>“{lead.quote}”</p>}
                <p className={styles.place}><Pin /> RUMEG RECORDS, SEOUL STATION</p>
              </div>
              <div className={styles.heroCells}>
                <p className={styles.small}>
                  {lead.tag && <>{lead.tag}<br /></>}
                  서울역 근처 카페바 루멕에서 매주 펴내는 작은 신문. 이번 주엔 루멕을 찾아 준 손님의 이야기를 담았어요.
                </p>
                <button type="button" className={styles.linkCell} onClick={() => turnTo(2)}>
                  <span>
                    THIS WEEK&apos;S PLAYLIST<br />
                    ABOUT OUR GUESTS<br />
                    ABOUT RUMEG
                  </span>
                  <ArrowCircle />
                </button>
              </div>
            </div>
          </div>

          {/* 섹션 머리: 큰 제목 · 기울인 작은 글씨 · 아주 큰 01 */}
          <div className={`${styles.row} ${styles.sectionHead}`}>
            <h2 className={styles.bigTitle}>MEET THE<br />GUESTS</h2>
            <p className={styles.italic}>루멕에 온 사람들,<br />이번 주의 이야기</p>
            <p className={styles.giantNo} aria-hidden="true">01</p>
          </div>

          {/* 묻고 답하기: 왼쪽 빈 칸 · 사진 · 오른쪽에 질문 칸들 (2×2) */}
          {lead.qa && lead.qa.length > 0 && (
            <div className={`${styles.row} ${styles.qaRow}`}>
              <div className={styles.blank} />
              {lead.photo ? <img className={styles.qaPhoto} src={lead.photo} alt="" /> : <div />}
              <div className={styles.qaGrid}>
                {lead.qa.map((x) => (
                  <div key={x.q} className={styles.qaCell}>
                    <p className={styles.qaQ}>{x.q}</p>
                    <p className={styles.small}>{x.a}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {strip}

      {/* 둘째 손님부터: "ABOUT OUR GUEST" 머리 → 글 칸 · 사진 · 세로로 반복되는 글씨 */}
      {others.map((g) => (
        <section key={g.name} className={styles.guestBlock}>
          <div className={`${styles.row} ${styles.aboutHead}`}>
            <h2 className={styles.bigTitle}>ABOUT OUR<br />GUEST</h2>
            <p className={styles.italic}>{g.name}</p>
          </div>
          <div className={`${styles.row} ${styles.aboutRow}`}>
            <div className={styles.aboutText}>
              {g.quote && <p className={styles.aboutQuote}>“{g.quote}”</p>}
              {g.tag && <p className={styles.small}>{g.tag}</p>}
              {g.qa?.map((x) => (
                <p key={x.q} className={styles.small}><b>{x.q}</b><br />{x.a}</p>
              ))}
            </div>
            {g.photo ? (
              <figure className={styles.aboutFig}>
                <img src={g.photo} alt={g.name} />
                <figcaption><span>{g.name} ({date.y})</span><ArrowCircle filled /></figcaption>
              </figure>
            ) : <div />}
            <p className={styles.vertical} aria-hidden="true">{"RUMEG GUEST ".repeat(6)}</p>
          </div>
        </section>
      ))}
    </>
  );

  // ── 2면 (02): 이번 주 추천곡 + 광고 칸 ──
  const face2 = (
    <>
      {navBar}
      <div className={`${styles.row} ${styles.spacer}`} />

      {/* 섹션 머리: 아주 큰 02 · 기울인 작은 글씨 · 큰 제목 (레퍼런스 "02 MUTANT AND PROUD") */}
      <div className={`${styles.row} ${styles.sectionHead} ${styles.sectionHead2}`}>
        <p className={styles.giantNo} aria-hidden="true">02</p>
        <p className={styles.italic}>이번 주 루멕 턴테이블</p>
        <h2 className={styles.bigTitle}>RUMEG<br />PLAYLIST</h2>
      </div>

      {strip}

      {/* 한마디 + 큰 제목 (레퍼런스 "JEAN GREY PLAYLIST") */}
      <div className={`${styles.row} ${styles.playHead}`}>
        <p className={styles.italic}>“이번 주 루멕 스피커에서<br />가장 많이 흘러나온 노래들”</p>
        <h2 className={styles.bigTitle}>THIS WEEK<br />ON THE TABLE</h2>
      </div>

      {/* 추천곡 목록 | 가게에서 듣기 + 화살표 */}
      <div className={`${styles.row} ${styles.playRow}`}>
        <ol className={styles.songList}>
          {songs.map((s, i) => (
            <li key={i}>{no2(i + 1)}. {s.title} <span>BY</span> {s.artist}</li>
          ))}
        </ol>
        <div className={styles.listen}>
          <p className={styles.italic}>LISTEN AT RUMEG</p>
          <ArrowCircle filled />
        </div>
      </div>

      {/* 광고 칸들 (2×2): 작은 머리말 · 크게 한 줄 · 설명 */}
      <div className={`${styles.row} ${styles.adGrid}`}>
        {ads.map((ad) => (
          <section key={ad.title} className={`${styles.ad} ${ad.dark ? styles.adDark : ""}`}>
            <p className={styles.kicker}>{ad.title}</p>
            <p className={styles.adBig}>{ad.big}</p>
            {ad.lines.map((l, i) => <p key={i} className={styles.small}>{l}</p>)}
          </section>
        ))}
      </div>
    </>
  );

  return (
    <div ref={roomRef} className={`${styles.room} ${editLatin.variable} ${editKo.variable}`}>
      <NavButtons className={shared.back} onExit={onClose} />
      {/* 폰에서만 보임: 오른쪽 위 "NO.03 ▾" → 지난 호 목록이 왼쪽에서 밀려 나옴 */}
      <button type="button" className={styles.listBtn} onClick={() => setListOpen(true)}>
        NO.{no2(no)} ▾
      </button>
      {listOpen && <div className={styles.scrim} onClick={() => setListOpen(false)} />}

      <div className={styles.layout}>
        {/* 컴퓨터 = 신문 왼쪽 사이드바 / 폰 = 숨어 있다가 버튼 누르면 나오는 서랍 */}
        <aside className={`${styles.side} ${listOpen ? styles.sideOpen : ""}`}>
          <IssueList current={no} onPick={pickIssue} />
        </aside>

        <div className={styles.stage}>
          <article className={styles.paper}>
            {/* 종이 네 귀퉁이 작은 글씨 (레퍼런스처럼): 위 = 인스타 · 면 번호, 아래 = 이전 면 · 다음 면 */}
            <a className={`${styles.corner} ${styles.cTL}`} href={INSTAGRAM_URL} target="_blank" rel="noopener">RUMEG.RECORDS<br />ON INSTAGRAM</a>
            <span className={`${styles.corner} ${styles.cTR}`}>{no2(side)}</span>
            {/* 1면·2면을 같은 자리에 겹쳐 두고 안 보는 면은 숨김 → 넘겨도 종이 크기가 안 변함 */}
            <div className={styles.faces}>
              <div className={`${styles.face} ${side === 1 ? "" : styles.faceHidden}`} aria-hidden={side !== 1}>{face1}</div>
              <div className={`${styles.face} ${side === 2 ? "" : styles.faceHidden}`} aria-hidden={side !== 2}>{face2}</div>
            </div>
            <button type="button" className={`${styles.corner} ${styles.cBL}`} onClick={() => turnTo(1)} disabled={side === 1}>LAST PAGE</button>
            <button type="button" className={`${styles.corner} ${styles.cBR}`} onClick={() => turnTo(2)} disabled={side === 2}>NEXT PAGE</button>
          </article>

          {/* 신문 아래: 지난 호 · (01 / 02 넘기기) · 다음 호 */}
          <nav className={styles.pager} aria-label="넘기기">
            {prev ? <button type="button" onClick={() => pickIssue(prev.no)}>‹ NO.{no2(prev.no)}</button> : <span />}
            <span className={styles.sides}>
              <button type="button" className={side === 1 ? styles.sideOn : ""} aria-pressed={side === 1} onClick={() => turnTo(1)}>01</button>
              <button type="button" className={side === 2 ? styles.sideOn : ""} aria-pressed={side === 2} onClick={() => turnTo(2)}>02</button>
            </span>
            {next ? <button type="button" onClick={() => pickIssue(next.no)}>NO.{no2(next.no)} ›</button> : <span />}
          </nav>
        </div>
      </div>
    </div>
  );
}
