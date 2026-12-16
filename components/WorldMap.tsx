"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { keep, kept } from "@/lib/keep";
import { AREAS, PINS, REGIONS, TYPES, type Area, type DrinkType } from "./drinkMapData";
import type { SceneApi } from "./worldScene";
import { loadGlobe } from "./globeData";
import styles from "./WorldMap.module.css";

// ── 술 세계지도 (2026-11-24 사장님: "초보자도 쉽게 공부, 3D 애니메이션 세계지도, 고향 나라에 커서 올리면 술 공장, 게임 애니메이션 식") ──
// 술 메뉴 첫 화면(Ruumeg) 두 번째 기사에서 열림. 이 파일 = 글·버튼(제목, 종류 고르기, 이름표, 설명 카드), 3D 는 worldScene.ts
// three.js 와 지도 데이터 받기 = globeData.ts (술 메뉴 첫 화면에 잠깐 머물면 미리, 아니면 이 화면을 열 때). 3D 가 안 되는 기기면 나라 목록 + 설명 카드만 나옴
// 설명 글 = drinkMapData.ts

const color = (t: DrinkType) => TYPES.find((x) => x.key === t)!.color;
const label = (t: DrinkType) => TYPES.find((x) => x.key === t)!.label;

export default function WorldMap({ regionId, areaId, onRegion, onArea, drinks, onPick }: {
  regionId: string | null;                               // 설명 카드가 열린 나라
  areaId: string | null;                                 // 그 나라 안에서 고른 지역 (스코틀랜드 → 스페이사이드 …)
  onRegion: (id: string | null) => void;
  onArea: (id: string | null) => void;
  drinks: Record<string, { name: string; sub: string }>; // 루멕 술 id → 이름
  onPick: (drinkId: string) => void;                     // 루멕 술 누르면 정보 창
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLElement>(null), zoomRef = useRef<HTMLDivElement>(null); // 폰: 위 제목 칸·아래 버튼 줄 높이를 재서 지구본을 남은 자리 가운데에 (2026-12-03)
  const api = useRef<SceneApi | null>(null);
  const labels = useRef(new Map<string, HTMLElement>());
  const pins = useRef(new Map<string, HTMLElement>());      // 지역 이름표 (스코틀랜드 "area:지역") — 위스키 번호 이름표는 2026-12-04 지도에서 뺌(카드 목록으로만)
  const lines = useRef(new Map<string, SVGPolylineElement>());  // 지역 이름표 ↔ 진짜 자리 꺾인 선
  const [state, setState] = useState<"load" | "ok" | "fail">("load");
  const [hover, setHover] = useState<string | null>(null);
  const [near, setNear] = useState(false);
  const [filter, setFilter] = useState<DrinkType | null>(() => kept("mapType") ?? null);
  const region = REGIONS.find((r) => r.id === regionId) ?? null;
  const steps = (region?.areas?.length ?? 0) > 1;                                    // 두 단계 나라인지
  const area = steps ? region!.areas!.find((a) => a.id === areaId) ?? null : null;   // 고른 지역
  const type = TYPES.find((t) => t.key === filter);

  // 3D 장면은 한 번만 만들고, 누르기 처리는 늘 최신 것을 부르게 ref 로
  const pick = useRef<(id: string) => void>(() => {});
  useEffect(() => {
    pick.current = (id) => { if (id === "europe") api.current?.europe(); else if (id.startsWith("area:")) onArea(id.slice(5)); else onRegion(id); };
  });

  useEffect(() => {
    let alive = true, made: SceneApi | null = null;
    (async () => {
      try {
        const [m, data] = await loadGlobe();
        if (!alive || !canvasRef.current) return;
        made = await m.createScene(canvasRef.current, data, {
          calm: matchMedia("(prefers-reduced-motion: reduce)").matches,
          labels: labels.current, pins: pins.current, lines: lines.current,
          // 설명 카드가 가리는 크기 → 고른 나라가 남은 자리 가운데에 오게
          inset: () => {
            const c = cardRef.current;
            // 폰 = 제목 칸 높이(top) · 아래 확대 버튼 줄부터 끝까지(bottom)를 실제로 잼 (2026-12-03 사장님 "폰 비율이 안 좋아" — 그 전 126·64 고정값)
            const head = headRef.current?.offsetHeight ?? 126, z = zoomRef.current, wrapH = z?.offsetParent instanceof HTMLElement ? z.offsetParent.clientHeight : 0;
            const below = z && wrapH ? wrapH - z.offsetTop + 6 : 56; // 56 = 버튼이 아직 안 그려졌을 때(처음) 어림값: 아래 여백 16 + 버튼 34 + 6
            // 컴퓨터 = 제목 상자 아래 끝까지를 위 자리로 → 지구본이 제목 상자 밑 남은 자리에 (2026-12-03 사장님 "헤더가 지구본을 가려", 그 전 top 0 = 제목 상자가 지구본 위를 덮음)
            const hd = headRef.current, headB = hd?.offsetHeight ? hd.offsetTop + hd.offsetHeight - 10 : 0; // 카드가 열려 제목 상자가 숨으면(높이 0) 위 자리 0 = 지구본이 화면 전체 높이를 씀 (2026-12-04) · -10 = 지구본을 살짝 더 위로 (같은 날 사장님 "살짝 올려줘", 고리 끝만 상자 밑에 살짝 걸침 — 그 전 +8)
            if (!c) return innerWidth <= 700 ? { right: 0, bottom: below, top: head } : { right: 0, bottom: 16, top: headB }; // 컴퓨터 bottom 60 → 16 (아래 나라 목록 없앰)
            return innerWidth <= 700 ? { right: 0, bottom: c.offsetHeight, top: head } : { right: c.offsetWidth + 24, bottom: 0, top: headB };
          },
          onHover: setHover, onNear: setNear, onPick: (id) => pick.current(id),
          onReady: () => { if (alive) setState("ok"); },
        });
        if (alive) api.current = made; else made.dispose(); // 만드는 사이에 창을 닫았으면 바로 치움
      } catch (e) { console.error("술 세계지도:", e); if (alive) setState("fail"); }
    })();
    return () => { alive = false; made?.dispose(); api.current = null; };
  }, []);

  useEffect(() => { if (state === "ok") api.current?.refit(); }, [state]); // 확대 버튼이 놓인 뒤 지구본 자리 다시 맞춤
  useEffect(() => { if (state === "ok") api.current?.setFilter(filter); }, [filter, state]);
  useEffect(() => { if (state === "ok") api.current?.select(regionId, area?.id ?? null); cardRef.current?.scrollTo({ top: 0 }); }, [regionId, area?.id, state]);

  // 종류를 바꿨는데 지금 카드 나라가 그 종류가 아니면 카드 닫기
  const pickType = (t: DrinkType | null) => { setFilter(t); keep({ mapType: t }); if (region && t && !region.types.includes(t)) onRegion(null); };
  const shown = REGIONS.filter((r) => !filter || r.types.includes(filter));
  const dot = (types: DrinkType[]) => ({ background: color(filter && types.includes(filter) ? filter : types[0]) });
  const bind = (id: string) => (el: HTMLElement | null) => { if (el) labels.current.set(id, el); else labels.current.delete(id); };
  // 누르는 사이 이름표가 움직여도(공장이 솟으면 위로 올라감) 누름이 빗나가지 않게 붙잡음
  const grab = (e: PointerEvent<HTMLElement>) => e.currentTarget.setPointerCapture(e.pointerId);
  const hov = (id: string | null) => () => { setHover(id); api.current?.setHover(id); };

  // 카드 안 위스키 목록 (번호 = 그 지역 안 순서)
  const pinRows = (a: Area) => (
    <div className={styles.cardDrinks}>
      {PINS.filter((x) => x.area === a.id).map((x) => (
        <button key={x.id} type="button" className={styles.numbered} onClick={() => onPick(x.id)}>
          <i>{x.no}</i><strong>{drinks[x.id]?.name}</strong><span>{x.place}</span>
        </button>
      ))}
    </div>
  );
  // 카드 안 "알고 마시면 더 맛있는 이야기" 3개 (2026-12-04 사장님 "흥미를 끄는 이야기")
  const factList = (facts: string[]) => (
    <>
      <h4>알고 마시면 더 맛있는 이야기</h4>
      <ul className={styles.facts}>{facts.map((f) => <li key={f}>{f}</li>)}</ul>
    </>
  );

  return (
    <div className={`${styles.wrap} ${region ? styles.hasCard : ""}`}>
      <div className={styles.stage}>
        <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
        {state === "ok" && (
          <div className={styles.labels}>
            <span ref={bind("home")} className={styles.home} aria-hidden="true">루멕</span>
            <button ref={bind("europe")} type="button" className={`${styles.label} ${styles.big} ${hover === "europe" ? styles.on : ""}`}
              onPointerDown={grab} onClick={() => pick.current("europe")} onMouseEnter={hov("europe")} onMouseLeave={hov(null)}>
              유럽 <em>{shown.filter((r) => r.europe).length}곳</em>
            </button>
            {REGIONS.map((r) => (
              <button key={r.id} ref={bind(r.id)} type="button" aria-label={`${r.name} 이야기 열기`}
                className={`${styles.label} ${hover === r.id || regionId === r.id ? styles.on : ""} ${r.europe && near ? styles.tight : ""}`}
                onPointerDown={grab} onClick={() => onRegion(r.id)} onMouseEnter={hov(r.id)} onMouseLeave={hov(null)} onFocus={hov(r.id)} onBlur={hov(null)}>
                <i style={dot(r.types)} />
                <b>{r.name}</b>
              </button>
            ))}
          </div>
        )}
        {/* 위스키 이름표(번호 + 이름): 나라를 고르면 땅 양옆에 나옴 → 누르면 정보 창 */}
        {state === "ok" && (
          <div className={styles.labels}>
            <svg className={styles.lines} aria-hidden="true">
              {AREAS.map((a) => "area:" + a.id).map((id) => <polyline key={id} ref={(el) => { if (el) lines.current.set(id, el); else lines.current.delete(id); }} className={hover === id ? styles.lineOn : ""} />)}
            </svg>
            {/* 지역 이름표 (스코틀랜드를 눌렀을 때): 지역 이름 글씨만 + 꺾인 선 (2026-12-04 사장님 "겹쳐, 지역명만 텍스트로 꺾인 선으로" — 그 전 = 상자 안에 이름·개수·맛 한 줄, art/globe/*.areabox.*)
                맛·설명은 지역을 누르면 나오는 카드에 */}
            {AREAS.map((a) => {
              const id = "area:" + a.id;
              return (
                <button key={id} type="button" ref={(el) => { if (el) pins.current.set(id, el); else pins.current.delete(id); }} aria-label={`${a.name} 위스키 보기`}
                  aria-pressed={area?.id === a.id} className={`${styles.areaPin} ${hover === id ? styles.areaPinOn : ""} ${area?.id === a.id ? styles.areaPinSel : ""}`} onPointerDown={grab} onClick={() => onArea(a.id)} onMouseEnter={hov(id)} onMouseLeave={hov(null)}>
                  <i style={{ background: a.color }} />{a.name}{/* 앞 점 = 지역 땅 색 (2026-12-04 사장님 "카테고리 앞에 점, 가시성") */}
                </button>
              );
            })}
          </div>
        )}
        {state === "load" && <p className={styles.loading}>지구본을 꺼내는 중…</p>}
      </div>

      {/* 제목 + 종류 고르기 + 한 줄 공부 */}
      <header ref={headRef} className={styles.head}>
        <h2 className={styles.title}>위스키 잘 모르는데요</h2>{/* 2026-12-01 사장님 (그 전 "루멕 술 정보") — 첫 화면 기사 박스 제목과 같게 */}
        <div className={styles.types}>
          <button type="button" aria-pressed={!filter} className={!filter ? styles.typeOn : ""} onClick={() => pickType(null)}>전체</button>
          {TYPES.map((t) => (
            <button key={t.key} type="button" aria-pressed={filter === t.key} className={filter === t.key ? styles.typeOn : ""} onClick={() => pickType(t.key)}>
              <i style={{ background: t.color }} />{t.label}
            </button>
          ))}
        </div>
        <p className={styles.easy}>
          {type ? <><b>{type.label}</b> {type.easy}</>
            : state === "fail" ? "이 기기에서는 3D 지도가 안 나와서 목록으로 보여 드려요"
            : matchMedia("(hover: none)").matches ? "지구본을 돌려서 나라를 누르면 술 이야기가 나와요" // 손가락으로 쓰는 기기
            : "지구본을 돌려 보세요. 지역을 클릭하면 술의 정보와 이야기가 나와요"}
        </p>
      </header>

      {/* 아래 나라 목록 = 2026-12-03 사장님 "아래 나라 클릭하는 거 없애줘" → 3D 지도가 안 나오는 기기(fail)에서만 보임 (안내 글 "목록으로 보여 드려요"). 그 전 = 늘 보임 (art/globe/WorldMap.strip.*) */}
      {state === "fail" && <nav className={styles.strip} aria-label="나라 고르기">
        {shown.map((r) => (
          <button key={r.id} type="button" className={regionId === r.id ? styles.stripOn : ""} onClick={() => onRegion(r.id)}>
            <i style={dot(r.types)} />{r.name}
          </button>
        ))}
      </nav>}

      {state === "ok" && (
        <div ref={zoomRef} className={styles.zoom}>
          <button type="button" onClick={() => api.current?.zoom(0.72)} aria-label="확대">+</button>
          <button type="button" onClick={() => api.current?.zoom(1.38)} aria-label="축소">−</button>
          <button type="button" className={styles.worldBtn} onClick={() => { if (region) onRegion(null); api.current?.world(); }}>세계 전체</button>
        </div>
      )}

      {/* 설명 카드 (컴퓨터 = 오른쪽, 폰 = 아래). ✕ = 지역이면 나라 전체로, 나라면 지구본으로 */}
      {region && (
        <aside ref={cardRef} key={region.id + (area?.id ?? "")} className={styles.card} aria-label={`${region.name} 술 이야기`}>
          <button type="button" className={styles.cardClose} onClick={() => (area ? onArea(null) : onRegion(null))} aria-label={area ? `${region.name} 전체로` : "이야기 닫기"}>✕</button>
          {area ? (
            /* 2단계: 고른 지역의 위스키만 */
            <>
              <p className={styles.cardPlace}>{region.name}</p>
              <h3 className={styles.cardTitle}><i className={styles.areaDot} style={{ background: area.color }} />{area.name}</h3>
              <p className={styles.cardStory}>{area.note}</p>
              {/* 지역 이야기 + 재밌는 사실 3개 (2026-12-04) */}
              {area.story && <p className={styles.cardStory}>{area.story}</p>}
              {area.facts && factList(area.facts)}
              <h4>루멕에 있는 위스키 {area.pins.length}가지</h4>
              {pinRows(area)}
            </>
          ) : (
            <>
              <p className={styles.cardTypes}>{region.types.map((t) => <span key={t} style={{ background: color(t) }}>{label(t)}</span>)}</p>
              <p className={styles.cardPlace}>{region.name}</p>
              <h3 className={styles.cardTitle}>{region.title}</h3>
              <p className={styles.cardStory}>{region.story}</p>
              {factList(region.facts)}
              {/* 나라 카드 = 이야기 + 루멕 술 목록만, 모든 나라 같게 (2026-12-04 사장님: 처음 "스코틀랜드 눌렀을 때 이 정도만" → 같은 날 "통일되지 않아 이상해" → 다른 나라도)
                  스코틀랜드는 지역을 지구본 이름표에서 고름. 만드는 법·맛·알아두면 쉬워요(make·taste·tip)는 drinkMapData 에 남겨 둠
                  그 전 = 만드는 법·맛·알아두면 쉬워요까지 (art/globe/WorldMap.cards.tsx.backup.txt) */}
              {/* 위스키 목록 (일본·켄터키 — 지역이 하나인 나라) */}
              {region.areas && !steps && (
                <>
                  <h4>루멕에 있는 위스키 {region.areas[0].pins.length}가지</h4>
                  <p className={styles.areaName}><b>{region.areas[0].name}</b>{region.areas[0].note}</p>
                  {pinRows(region.areas[0])}
                </>
              )}
              {region.drinks.some((d) => drinks[d]) && (
                <>
                  <h4>{region.areas ? "이것도 있어요" : "루멕에서 마셔 보기"}</h4>
                  <div className={styles.cardDrinks}>
                    {region.drinks.filter((d) => drinks[d]).map((d) => (
                      <button key={d} type="button" onClick={() => onPick(d)}><strong>{drinks[d].name}</strong><span>{drinks[d].sub}</span></button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </aside>
      )}
    </div>
  );
}
