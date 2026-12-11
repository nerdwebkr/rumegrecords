"use client"; // 클릭·상태(useState)를 쓰니까 브라우저에서 실행되는 컴포넌트
// ⚠ 지금 안 씀 (보관용, 2026-10-31 사장님이 "첫 화면 없이 바로 라운지"로 결정). 다시 쓰려면 이 파일을 app/page.tsx, css 를 app/landing.module.css 로 옮기기

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./landing.module.css";

// ── 첫 화면: 가게 외관 밤 사진 (2026-10-31 사장님 사진으로 교체) ──
// 가운데 문(미닫이) 마우스 올리면 살짝 밀림 → 클릭하면 오른쪽으로 끝까지 밀리고 → 안으로 줌인 → /main
// 사진·문짝 만드는 법: art/exterior_night.js
export default function Landing() {
  const router = useRouter();              // 페이지 이동용
  const [open, setOpen] = useState(false); // 문 클릭했는지 (열림 + 줌인 연출 상태)
  const [fade, setFade] = useState(false); // 흰색 페이드 상태

  function enter() {
    if (open) return;                                // 두 번 눌러도 한 번만
    setOpen(true);
    setTimeout(() => setFade(true), 1200);           // 문 열림(.5초) + 줌 중반에 페이드 시작
    setTimeout(() => router.push("/main"), 1700);    // 연출 끝나면 이동
  }

  return (
    <div className={styles.body}>
      {/* open이면 .open 클래스 붙여서 CSS가 문 열기 + 줌인 처리 */}
      <div className={`${styles.stage} ${open ? styles.open : ""}`}>
        <img className={styles.bg} src="/images/exterior_night.webp" alt="Rumeg Records" />

        {/* 문 뒤 불빛 */}
        <div className={styles.glow} />

        {/* 미닫이 문짝 (사진에서 잘라낸 레이어) */}
        <div className={styles.door} onClick={enter}>
          <img src="/images/door_slide.webp" alt="" draggable={false} />
        </div>

        <div className={styles.hint}>ENTER</div>
      </div>

      <div className={`${styles.fade} ${fade ? styles.on : ""}`} />
    </div>
  );
}
