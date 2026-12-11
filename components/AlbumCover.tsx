import { titleFont } from "./fonts";
import styles from "./PhotoAlbum.module.css";

// ── 루멕 도감 표지 = 낡은 가죽 트래블러스 노트 (사장님이 보여준 노트 사진처럼) ──
// 가죽은 진짜 가죽 사진(public/images/album_leather.webp, 만드는 법 art/leather.js)
// 그 위에 고무줄·단추·은색 별 장식·동그란 태그·클립·열쇠 장식을 그림(SVG)으로 얹음
// 그림 좌표는 표지 700×1000 기준

// 표지를 사진 한 장으로 쓸 때 경로 (빈 문자열 "" 이면 위의 가죽+장식 그림 표지로 돌아감)
// ⚠ 지금 사진은 핀터레스트에서 받은 남의 사진(임시, art/notebook.js). 사이트 공개 전에 루멕 노트 직접 찍은 사진으로 바꾸거나 "" 로
const PHOTO = "/images/album_cover2.webp"; // 낡은 가죽 수첩 (2026-11-02, art/notebook2.js). 그 전 표지 = album_cover.webp (art/notebook.js)

// 별 장식 안쪽 소용돌이 선 (가운데서 바깥으로 2바퀴 반 도는 점들)
const SPIRAL = Array.from({ length: 61 }, (_, i) => {
  const t = i / 60;
  const a = 0.6 + t * Math.PI * 4.4; // 2.2바퀴
  const r = 5 + t * 52;              // 반지름 5 → 57
  return `${(372 + r * Math.cos(a)).toFixed(1)},${(664 + r * Math.sin(a)).toFixed(1)}`;
}).join(" ");

// 손으로 구부린 철사처럼 삐뚤한 별: 뾰족한 끝 5개 + 안쪽 꺾임 5개를 잇되, 선마다 살짝 휘게(BOW)
const STAR_PTS = [[352, 524], [398, 604], [508, 594], [430, 668], [450, 772], [366, 718], [272, 760], [310, 664], [238, 610], [334, 598]];
const BOW = [9, -7, 11, -5, 8, -10, 6, -8, 10, -6]; // 선마다 바깥(+)·안쪽(-)으로 휘는 정도
const STAR = STAR_PTS.map(([x, y], i) => {
  const [nx, ny] = STAR_PTS[(i + 1) % STAR_PTS.length];
  const len = Math.hypot(nx - x, ny - y);
  const cx = (x + nx) / 2 + ((ny - y) / len) * BOW[i]; // 가운데 점을 선과 직각으로 밀어서 휘게
  const cy = (y + ny) / 2 - ((nx - x) / len) * BOW[i];
  return `${i === 0 ? `M${x},${y}` : ""} Q${cx.toFixed(1)},${cy.toFixed(1)} ${nx},${ny}`;
}).join(" ") + " Z";

export default function AlbumCover({ count, onOpen }: { count: number | null; onOpen: () => void }) {
  const label = `루멕 도감 펼치기${count === null ? "" : ` (${count}장)`}`;

  // 사진 표지: 배경 지운 노트 사진 한 장
  if (PHOTO) {
    return (
      <button type="button" className={`${styles.cover} ${styles.coverPhoto}`} onClick={onOpen} aria-label={label}>
        <img src={PHOTO} alt="" draggable={false} />
      </button>
    );
  }

  return (
    <button type="button" className={styles.cover} onClick={onOpen} aria-label={label}>
      <svg className={styles.coverArt} viewBox="0 0 700 1000" aria-hidden="true">
        <defs>
          {/* 은색: 비스듬한 줄무늬가 반복되며 금속처럼 반짝 */}
          <linearGradient id="albSilver" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="34" y2="46" spreadMethod="reflect">
            <stop offset="0" stopColor="#f4f3ef" />
            <stop offset=".45" stopColor="#a8a6a1" />
            <stop offset=".7" stopColor="#dedcd7" />
            <stop offset="1" stopColor="#77756f" />
          </linearGradient>
          {/* 단추: 뿔 단추 같은 회갈색 */}
          <radialGradient id="albButton" cx=".4" cy=".35" r=".7">
            <stop offset="0" stopColor="#a4978a" />
            <stop offset=".6" stopColor="#6e6257" />
            <stop offset="1" stopColor="#3f3730" />
          </radialGradient>
          {/* 가죽 위에 떠 있는 그림자 */}
          <filter id="albShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="3" dy="6" stdDeviation="4" floodColor="#000" floodOpacity=".55" />
          </filter>
        </defs>

        {/* 앞표지 가장자리의 밝은 선 (안쪽 종이 끝이 살짝 보이는 자리) */}
        <path d="M700,26 H118 Q84,26 84,60 V940 Q84,974 118,974 H700"
          fill="none" stroke="#d9cdb9" strokeOpacity=".55" strokeWidth="3" />

        {/* 고무줄: 아래 그림자 + 줄 + 왼쪽 쇠고리 */}
        <path d="M44,476 H700" stroke="#000" strokeOpacity=".35" strokeWidth="7" />
        <path d="M44,470 H700" stroke="#b9a38b" strokeWidth="6" strokeLinecap="round" />
        <path d="M44,468 H700" stroke="#e2d2bd" strokeOpacity=".5" strokeWidth="1.5" />
        <circle cx="44" cy="470" r="10" fill="#2b2622" stroke="url(#albSilver)" strokeWidth="5" />

        {/* 열쇠 장식 (왼쪽 위 책등) */}
        <g filter="url(#albShadow)" fill="none" stroke="url(#albSilver)" strokeLinecap="round">
          <circle cx="46" cy="96" r="15" strokeWidth="5" />
          <path d="M46,111 V128" strokeWidth="4" />
          <circle cx="46" cy="142" r="13" strokeWidth="6" />
          <path d="M46,155 V228 M46,206 H62 M46,222 H58" strokeWidth="7" />
        </g>

        {/* 클립 (오른쪽 위, 표지 위쪽 끝에 끼움) */}
        <path filter="url(#albShadow)" d="M640,190 V44 Q640,14 660,14 Q680,14 680,44 V172 Q680,188 668,188 Q656,188 656,172 V60"
          fill="none" stroke="url(#albSilver)" strokeWidth="6" strokeLinecap="round" />

        {/* 별 장식 + 매단 고리 */}
        <g filter="url(#albShadow)" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="356" cy="496" rx="11" ry="21" stroke="url(#albSilver)" strokeWidth="5" />
          <path d={STAR} stroke="#2e2b27" strokeWidth="22" strokeOpacity=".55" />
          <path d={STAR} stroke="url(#albSilver)" strokeWidth="15" />
          <polyline points={SPIRAL} stroke="#2e2b27" strokeWidth="20" strokeOpacity=".55" />
          <polyline points={SPIRAL} stroke="url(#albSilver)" strokeWidth="13" />
        </g>

        {/* 동그란 은색 태그 (단추 오른쪽에 매달림) */}
        <g filter="url(#albShadow)">
          <ellipse cx="514" cy="494" rx="9" ry="17" fill="none" stroke="url(#albSilver)" strokeWidth="4" />
          <circle cx="518" cy="540" r="30" fill="url(#albSilver)" stroke="#8e8c86" strokeWidth="2" />
          <text x="518" y="552" textAnchor="middle" fontSize="32" fill="#6f6d68" className={titleFont.className}>R</text>
        </g>

        {/* 단추 (고무줄을 거는 자리) */}
        <g filter="url(#albShadow)">
          <circle cx="440" cy="470" r="36" fill="url(#albButton)" />
          <circle cx="440" cy="470" r="28" fill="none" stroke="#2f2924" strokeOpacity=".45" strokeWidth="3" />
          <circle cx="440" cy="459" r="5" fill="#241f1b" />
          <circle cx="440" cy="481" r="5" fill="#241f1b" />
          <path d="M440,459 V481" stroke="#c9b9a6" strokeWidth="3" />
        </g>
      </svg>

      {/* 아래쪽에 눌러 찍은 글씨 (가죽 각인) */}
      <span className={`${styles.coverStamp} ${titleFont.className}`}>RUMEG RECORDS</span>
    </button>
  );
}
