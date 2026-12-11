"use client";

import { useEffect, useRef, useState } from "react";
import w from "./win95.module.css";
import styles from "./CameraWin.module.css";

// 바탕화면·작업표시줄·제목 줄 카메라 아이콘 = 사장님이 준 옛 윈도우 픽셀 카메라 아이콘을 그대로 오린 것 (art/photos/icons.js, 2026-12-04 "그림으로 그리지 말고 그대로")
//   같은 이름으로 바꾸면 v 올리기. 그 전 같은 날 = XP 캠코더(v=1) → 그 전 Claude 가 SVG 로 그린 캠코더
export const CAMERA_ICON = "/images/photos/icons/camera.webp?v=2";

// ── 카메라 (사진첩 바탕화면의 "카메라", 2026-12-04 사장님 "카메라로 찍은 사진은 visitors 에 저장, 찍고 나서 저장하시겠습니까? 저장 · 취소") ──
// 옛 윈도우 95 창 안에 셀카 화면(거울처럼 좌우 뒤집힘) → "찍기" → 찍힌 사진 위에 "저장하시겠습니까?" 창
//   저장 = 서버(app/api/visitors)에 올림 → 사진 > visitors 폴더에 모든 손님이 봄 / 취소 = 버리고 다시 찍기 화면
// 사진 = 4:3 가운데 잘라 960×720 jpg (도감 카메라 PhotoBooth.tsx 와 같은 방식, 필름색은 안 입힘) + 고른 움직이는 효과를 위에 얹음
const PW = 960, PH = 720;

// ── 움직이는 효과 (2026-12-04 사장님 "카메라에 애니메이션 필터 몇 개" → 고른 것 = 움직이는 효과) ──
// 카메라 화면 위 투명 캔버스(960×720 = 찍히는 사진과 같은 크기)에 알갱이들을 계속 그림 → 찍으면 그 순간 모습이 사진에 같이 들어감
//   눈 = 흰 눈송이가 하늘하늘 내림 / 하트 = 분홍 하트가 아래에서 떠오름 / 반짝 = 별빛이 여기저기 반짝 / 음표 = ♪ 가 흔들리며 떠오름 (루멕 = 레코드 바)
const EFFECTS = [
  { id: "none", name: "없음" },
  { id: "snow", name: "눈" },
  { id: "heart", name: "하트" },
  { id: "sparkle", name: "반짝" },
  { id: "note", name: "음표" },
] as const;
type Effect = (typeof EFFECTS)[number]["id"];
type Bit = { x: number; y: number; v: number; s: number; a: number; c: string; ch: string };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];
const HEART_C = ["#ff5c8a", "#ff8fb1", "#ff3b6b", "#ffc2d4"];
const NOTE_C = ["#fff", "#ffe27a", "#9fd8ff", "#ffb3d1"];
// 알갱이 하나 새로 만들기 (start = 처음 켤 때는 화면 곳곳에 흩어 놓기)
function newBit(fx: Effect, start: boolean): Bit {
  if (fx === "snow") return { x: rnd(0, PW), y: start ? rnd(0, PH) : rnd(-40, -10), v: rnd(1.2, 3), s: rnd(2.5, 7), a: rnd(0, 6.3), c: "#fff", ch: "" };
  if (fx === "sparkle") return { x: rnd(20, PW - 20), y: rnd(20, PH - 20), v: rnd(.03, .06), s: rnd(10, 26), a: start ? rnd(0, 3.1) : 0, c: Math.random() < .5 ? "#fff" : "#ffe680", ch: "" };
  const heart = fx === "heart";
  return { x: rnd(30, PW - 30), y: start ? rnd(0, PH) : PH + rnd(20, 80), v: rnd(1, 2.4), s: heart ? rnd(18, 40) : rnd(30, 56), a: rnd(0, 6.3), c: pick(heart ? HEART_C : NOTE_C), ch: pick(["♪", "♫", "♩", "♬"]) };
}
// 하트 모양 (가운데 위 x, y 부터 크기 s)
function heartPath(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.beginPath();
  g.moveTo(x, y + s * .3);
  g.bezierCurveTo(x, y, x - s * .5, y, x - s * .5, y + s * .3);
  g.bezierCurveTo(x - s * .5, y + s * .6, x, y + s * .78, x, y + s);
  g.bezierCurveTo(x, y + s * .78, x + s * .5, y + s * .6, x + s * .5, y + s * .3);
  g.bezierCurveTo(x + s * .5, y, x, y, x, y + s * .3);
  g.fill();
}
// 반짝이 = 네 갈래 별
function starPath(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.beginPath();
  g.moveTo(x, y - s);
  g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s);
  g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s);
  g.fill();
}

export default function CameraWin({ onClose, onSaved }: { onClose: () => void; onSaved: (id: number, token: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [shot, setShot] = useState<string | null>(null);     // 찍은 사진 (보여 주기용 주소)
  const blob = useRef<Blob | null>(null);                    // 찍은 사진 파일 (저장용)
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");                        // 저장 뒤 알림 (저장했어요 · 실패)
  const [effect, setEffect] = useState<Effect>("none");      // 고른 움직이는 효과
  const fxCv = useRef<HTMLCanvasElement>(null);              // 효과를 그리는 투명 캔버스 (카메라 화면 위)

  // 열릴 때 카메라 켜고, 닫힐 때 끄기 (안 끄면 폰 카메라 불이 계속 켜져 있음)
  useEffect(() => {
    let stopped = false;
    if (!navigator.mediaDevices?.getUserMedia) { setError("이 브라우저에서는 카메라를 쓸 수 없어요."); return; }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false })
      .then((s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop()); // 그 사이 닫혔으면 바로 끔
        stream.current = s;
        if (video.current) video.current.srcObject = s;
      })
      .catch(() => setError("카메라를 켤 수 없어요. 브라우저 설정에서 카메라 권한을 허용해 주세요."));
    return () => { stopped = true; stream.current?.getTracks().forEach((t) => t.stop()); };
  }, []);
  // 효과 그리기: 고른 효과가 있고 찍기 전일 때만 매 순간(requestAnimationFrame) 다시 그림
  useEffect(() => {
    const cv = fxCv.current;
    const g = cv?.getContext("2d");
    if (!cv || !g) return;
    g.clearRect(0, 0, PW, PH);
    if (effect === "none" || shot) return;
    const n = { snow: 80, heart: 18, sparkle: 26, note: 16 }[effect];
    const bits = Array.from({ length: n }, () => newBit(effect, true));
    let raf = 0, t = 0;
    const frame = () => {
      t++;
      g.clearRect(0, 0, PW, PH);
      for (let i = 0; i < bits.length; i++) {
        const b = bits[i];
        if (effect === "snow") {
          b.y += b.v; b.x += Math.sin(t * .02 + b.a) * .8;
          if (b.y > PH + 10) bits[i] = newBit(effect, false);
          g.globalAlpha = .9; g.fillStyle = b.c;
          g.beginPath(); g.arc(b.x, b.y, b.s, 0, Math.PI * 2); g.fill();
        } else if (effect === "sparkle") {
          b.a += b.v;
          const k = Math.sin(b.a);
          if (b.a > Math.PI) { bits[i] = newBit(effect, false); continue; } // 한 번 반짝이고 다른 자리로
          g.globalAlpha = k; g.fillStyle = b.c;
          starPath(g, b.x, b.y, b.s * k);
        } else {
          b.y -= b.v;
          const x = b.x + Math.sin(t * .03 + b.a) * 18;
          if (b.y < -60) bits[i] = newBit(effect, false);
          g.globalAlpha = Math.min(1, Math.max(0, b.y / 160)); // 위로 갈수록 흐려짐
          g.fillStyle = b.c;
          if (effect === "heart") heartPath(g, x, b.y, b.s);
          else { g.font = `700 ${b.s}px "Segoe UI Symbol", serif`; g.fillText(b.ch, x, b.y); }
        }
      }
      g.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    frame();
    return () => cancelAnimationFrame(raf);
  }, [effect, shot]);
  // 찍은 사진 주소는 다 쓰면 정리 (메모리)
  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot); }, [shot]);

  // 찍기: 화면 그대로(거울) 4:3 가운데 잘라 jpg 로
  async function take() {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = PW; c.height = PH;
    const x = c.getContext("2d")!;
    const scale = Math.max(PW / v.videoWidth, PH / v.videoHeight);
    const sw = PW / scale, sh = PH / scale;
    x.translate(PW, 0); x.scale(-1, 1);
    x.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, PW, PH);
    // 효과는 좌우 안 뒤집고 화면에 보이던 그대로 위에 얹기
    x.setTransform(1, 0, 0, 1, 0, 0);
    if (effect !== "none" && fxCv.current) x.drawImage(fxCv.current, 0, 0, PW, PH);
    const b = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
    if (!b) return;
    blob.current = b;
    setShot(URL.createObjectURL(b));
  }
  // 취소 = 찍은 사진 버리고 다시 찍기 화면
  function discard() { setShot(null); blob.current = null; }
  // 저장 = 서버로 → visitors 폴더
  async function save() {
    if (!blob.current) return;
    setSaving(true);
    try {
      const form = new FormData();
      form.append("image", blob.current, "photo.jpg");
      const res = await fetch("/api/visitors", { method: "POST", body: form });
      const data = await res.json().catch(() => null);
      if (data?.success) { onSaved(data.id, data.token); setMsg("저장했어요! 사진 > visitors 폴더에서 볼 수 있어요."); }
      else setMsg(data?.message ?? "저장하지 못했어요.");
    } catch {
      setMsg("저장하지 못했어요. 인터넷 연결을 확인해 주세요.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={`${w.win} ${styles.cam}`} role="dialog" aria-label="카메라" onClick={(e) => e.stopPropagation()}>
      <header className={w.title}>
        <img src={CAMERA_ICON} alt="" className={w.titleIcon} draggable={false} />
        <span className={w.titleText}>Camera</span>
        <span className={w.tBtn} aria-hidden="true"><svg viewBox="0 0 8 7"><path d="M1 6h5" /></svg></span>
        <span className={w.tBtn} aria-hidden="true"><svg viewBox="0 0 8 7"><path d="M.8.8h6.4v5.4H.8zM.8 1.6h6.4" /></svg></span>
        <button type="button" className={`${w.tBtn} ${w.tBtnGap}`} onClick={onClose} aria-label="카메라 닫기">
          <svg viewBox="0 0 8 7"><path d="M1 .5l6 6M7 .5l-6 6" /></svg>
        </button>
      </header>

      {/* 화면: 카메라(거울) 또는 찍은 사진 */}
      <div className={`${w.sunken} ${styles.view}`}>
        {error ? <p className={styles.error}>{error}</p> : (
          <>
            <video ref={video} className={styles.video} autoPlay playsInline muted onLoadedData={() => setReady(true)} style={shot ? { visibility: "hidden" } : undefined} />
            <canvas ref={fxCv} width={PW} height={PH} className={styles.fx} aria-hidden="true" />
            {shot && <img src={shot} alt="찍은 사진" className={styles.shot} />}
          </>
        )}
      </div>

      {/* 아래 줄: 효과 고르기(눌린 단추 = 지금 효과) + 찍기 */}
      <div className={styles.bar}>
        <div className={styles.fxBtns} role="radiogroup" aria-label="효과">
          {EFFECTS.map((f) => (
            <button key={f.id} type="button" role="radio" aria-checked={effect === f.id} disabled={!!shot || !!error}
              className={`${w.btn} ${styles.fxBtn} ${effect === f.id ? styles.fxOn : ""}`} onClick={() => setEffect(f.id)}>{f.name}</button>
          ))}
        </div>
        <button type="button" className={w.btn} onClick={take} disabled={!ready || !!shot || !!error}>📷 찍기</button>
      </div>
      <footer className={w.status}>
        <span className={w.statusCell} style={{ flex: 1 }}>{error ? "Camera not found" : ready ? "Ready" : "Starting camera..."}</span>
      </footer>

      {/* 찍은 뒤: "저장하시겠습니까?" (저장 · 취소) → 저장하면 알림 */}
      {shot && (
        <div className={styles.dlgBg}>
          <div className={`${w.win} ${styles.dlg}`} role="alertdialog" aria-label="저장하시겠습니까?">
            <header className={w.title}><span className={w.titleText}>Camera</span></header>
            <div className={styles.dlgBody}>
              {msg ? <p className={styles.dlgMsg}>{msg}</p> : <>
                <p className={styles.dlgMsg}>저장하시겠습니까?</p>
                <p className={styles.dlgNote}>사진 &gt; visitors 폴더에 저장돼요. 루멕에 오는 모든 손님이 볼 수 있어요.</p>
              </>}
              <div className={styles.dlgBtns}>
                {msg ? (
                  <button type="button" className={w.btn} autoFocus onClick={() => { setMsg(""); discard(); }}>OK</button>
                ) : <>
                  <button type="button" className={w.btn} autoFocus disabled={saving} onClick={save}>{saving ? "저장 중..." : "저장"}</button>
                  <button type="button" className={w.btn} disabled={saving} onClick={discard}>취소</button>
                </>}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
