"use client";

import { useEffect, useState } from "react";
import { kept } from "@/lib/keep";
import { goOut, push, travel, usePop } from "@/lib/nav";
import { listFont } from "./titleFont"; // 사진 아래 "1호기" = 바 그림 목록("직원")과 같은 글꼴 (2026-12-04)
import styles from "./StaffIntro.module.css";

// ── 루멕 직원 소개 1~4호기 (바 그림의 직원 누르면 열림, 2026-11-20, hash #staff) ──
// 지금(2026-12-02 사장님 "직원 정보도 비동기 창으로"): 바 위에 뜨는 작은 창(뒤 바가 살짝 어둡게 보임)에 증명사진 4장 → 누르면 그 창 자리에 설명 + 능력치 창
//   닫기 = ✕ · 바깥 · Esc (설명 창이면 사진 창으로 한 단계, 사진 창이면 바로)
//   그 전 (2026-11-20 ~ 12-02) = 전체 화면 왼쪽 위에 증명사진 4장 + 홈·← (코드 = art/StaffIntro.fullscreen.*.backup.txt)
//   창 = 사진 | no/class/level/HP (고정폭 글씨, 사진 오른쪽 위, 2026-12-04 사장님 — 그 전 name/age/feature)
//   손그림 육각형 능력치 그래프는 2026-12-04 사장님 "그래프 빼기로 했잖아" → 뺌 (코드 = art/StaffIntro.radar.*.backup.txt, 능력치 이름 Gentleman·size·strength·speed·Int·luck)
//   (그 전엔 4명을 큰 사진 + 글씨 + 그래프로 위아래로 쭉 나열)
//
// 사진 = 2026-12-04 사장님이 준 단체 사진에서 3:4 로 잘라냄 (원본 art/staff/src/team.png, 바꾸기 = node art/staff/photos.js + ?v= 올리기). ⚠ 실제 배우 사진 = 저작권·초상권, 공개 전 확인
//   photo = 사진 주소 (public/images/staff/ 에 넣고 "/images/staff/1.webp" 처럼). "" = 회색 빈 칸

// no = 사진 아래 이름("1호기"), 설명 창 no 줄엔 숫자만. job = class(직급), level, hp = HP ("1/100" 처럼)
// about = HP 아래 소개 줄들 (2026-12-07 사장님이 준 루멕 메뉴판 "Members" 장 그대로)
type Staff = { no: string; photo: string; job: string; level: string; hp: string; about: string[] };

const STAFF: Staff[] = [
  { no: "1호기", photo: "/images/staff/1.webp?v=8", job: "디자이너", level: "34", hp: "1/20000",
    about: ["본업은 의류 노동자", "일 중독", "카라멜 메이플콘과 짱구(과자) 중독"] },
  { no: "2호기", photo: "/images/staff/2.webp?v=8", job: "연예인", level: "27", hp: "9303/20000",
    about: ["제자리 멀리뛰기 3m (기분 좋으면 직접 보여드립니다)", "심폐 소생술 자격증(BLS) 보유", "의정부에서 출퇴근"] },
  { no: "3호기", photo: "/images/staff/3.webp?v=8", job: "웹 개발자", level: "29", hp: "5842/20000",
    about: ["루멕 멤버중 유일하게 짝이 있음", "자동차 제조 가능 (실제로 기아에서 자동차를 만들었습니다)", "손님으로 왔다가 일하게 됨"] },
  { no: "4호기", photo: "/images/staff/4.webp?v=8", job: "과일장사꾼", level: "24", hp: "14303/20000",
    about: ["루멕의 홍일점", "그리고 유일한 F", "빈티지 의류 애호가"] },
  { no: "5호기", photo: "/images/staff/5.webp?v=8", job: "미성년자", level: "19", hp: "19999/20000", // 2026-12-04 사장님 "5호기까지"
    about: ["막내", "튜토리얼 중", "파키스탄 출신, 겨울 방학부터는 청주에서 출퇴근"] },
];

export const WARM = STAFF.map((s) => s.photo); // 라운지에서 미리 받을 그림 (page.tsx warmScreen)

// 사진 칸 (사진 없으면 회색 칸에 "1호기")
function Photo({ s }: { s: Staff }) {
  return s.photo
    ? <img src={s.photo} alt={s.no} draggable={false} />
    : <span className={styles.noPhoto}>{s.no}</span>;
}

export default function StaffIntro({ onClose }: { onClose: () => void }) {
  const [open, setOpen] = useState<number | null>(() => kept("staffOpen") ?? null); // 창으로 보고 있는 직원 번호(0~3)

  // 창 열기 = 뒤로가기 기록 한 칸 (lib/nav.ts)
  function openStaff(i: number) {
    if (push({ staffOpen: i })) setOpen(i);
  }
  // 창 닫기 (✕ · 바깥 · Esc)
  function closeStaff() {
    setOpen(null);
    if (history.state?.staffOpen !== undefined) travel(-1);
  }
  usePop(() => { const i = history.state?.staffOpen; setOpen(typeof i === "number" ? i : null); });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { if (open === null) goOut(onClose); else closeStaff(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const cur = open === null ? null : STAFF[open];

  // 바깥(어두운 곳) 누르면: 설명 창이면 사진 창으로, 사진 창이면 바로
  const outside = () => (open === null ? goOut(onClose) : closeStaff());
  return (
    <div className={`${styles.room} ${listFont.variable}`} onClick={outside}>
      {!cur ? (
        /* 사진 창: 증명사진 5장 나란히, 사진 아래 "1호기" 이름 (2026-12-04 사장님 "사진 아래에 1~5호기") */
        <div className={styles.win} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="루멕 직원">
          <button type="button" className={styles.modalClose} onClick={() => goOut(onClose)} aria-label="닫기">✕</button>
          <div className={styles.ids}>
            {STAFF.map((s, i) => (
              <button key={s.no} type="button" className={styles.idPhoto} onClick={() => openStaff(i)} aria-label={`${s.no} 소개 보기`}>
                {/* 사진 칸 (사진 없으면 빈 회색 칸 — 이름은 아래에 있으니 칸 안엔 안 씀) */}
                <span className={styles.idImg}>{s.photo && <img src={s.photo} alt="" draggable={false} />}</span>
                <span className={styles.idName}>{s.no}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* 설명 창: 사진 + 오른쪽 위 no/class/level/HP */
        <article className={styles.modal} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={cur.no}>
          <button type="button" className={styles.modalClose} onClick={closeStaff} aria-label="닫기">✕</button>
          <div className={styles.photo}><Photo s={cur} /></div>
          {/* 오른쪽 칸 = no/class/level/HP + 그 아래 소개 줄들 (2026-12-07) */}
          <div>
            <dl className={styles.info}>
              <div><dt>no</dt><dd>{open! + 1}</dd></div>
              <div><dt>class</dt><dd>{cur.job}</dd></div>
              <div><dt>level</dt><dd>{cur.level}</dd></div>
              <div><dt>HP</dt><dd>{cur.hp}</dd></div>
            </dl>
            <ul className={styles.about}>
              {cur.about.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </div>
        </article>
      )}
    </div>
  );
}
