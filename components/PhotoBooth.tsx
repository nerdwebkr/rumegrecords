"use client";

import { useEffect, useRef, useState } from "react";
import { keep, kept } from "@/lib/keep";
import { push, usePop } from "@/lib/nav";
import NavButtons from "./NavButtons";
import PhotoAlbum, { readMine, writeMine } from "./PhotoAlbum";
import { uiFont, dateFont } from "./fonts";
import styles from "./PhotoBooth.module.css";

// ── 루멕 필터 사진 (소파 누르면 열림) ──
// 처음엔 루멕 도감(PhotoAlbum.tsx). 카메라 → 폴라로이드 필름 한 장 안에 카메라 화면 → 촬영 → 아래 여백에 손글씨 → 저장 또는 도감에 등록
// 저장만 하면 손님 폰에만 남고, "올리기"를 눌러야 서버(사진 벽)로 감
// 글꼴: 화면·폴라로이드 글씨 전부 나눔스퀘어라운드 Bold (components/fonts.ts)

// 필터 = 따뜻한 필름 느낌. 화면 미리보기(CSS)와 저장 사진(아래 applyFilm)이 같은 숫자를 씀
const FILM = { sepia: 0.25, saturate: 1.1, contrast: 0.92, brightness: 1.05 };
const FILM_CSS = `sepia(${FILM.sepia}) saturate(${FILM.saturate}) contrast(${FILM.contrast}) brightness(${FILM.brightness})`;

// 저장 사진 크기 = 인스탁스 미니 실제 비율(카드 54×86mm, 사진 46×62mm)을 20배
const CARD_W = 1080, CARD_H = 1720;
const PHOTO = { x: 80, y: 140, w: 920, h: 1240 };
const UPLOAD_SCALE = 0.5; // 벽에 올릴 땐 절반 크기(540×860)로 줄여서 보냄 (저장 공간 아끼기)

// 손글씨 칸 = 사진 아래 흰 여백 전체 (카드 기준 y 1380~1720)
const MARGIN = { y: PHOTO.y + PHOTO.h, h: CARD_H - (PHOTO.y + PHOTO.h) };
const PEN = { color: "#1a1410", width: 9 }; // 검정 네임펜 느낌 (굵기는 카드 원본 기준)

// 손글씨 한 획 = 점들의 목록. 좌표는 카드 원본(1080×1720) 기준이라 어떤 크기로 저장해도 선명하게 다시 그림
type Pt = { x: number; y: number };

// 획들을 그리기 (offsetY: 여백 칸만 따로 그리는 화면용 캔버스는 위쪽 1380을 빼고 그림)
function drawStrokes(ctx: CanvasRenderingContext2D, strokes: Pt[][], offsetY = 0) {
  ctx.strokeStyle = ctx.fillStyle = PEN.color;
  ctx.lineWidth = PEN.width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const s of strokes) {
    if (s.length === 1) { // 콕 찍은 점
      ctx.beginPath();
      ctx.arc(s[0].x, s[0].y - offsetY, PEN.width / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(s[0].x, s[0].y - offsetY);
    for (const p of s.slice(1)) ctx.lineTo(p.x, p.y - offsetY);
    ctx.stroke();
  }
}

// 오늘 날짜 "2026.10.27" (폴라로이드 아래 여백에 씀)
function today() {
  const d = new Date();
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

// 사진 픽셀에 CSS 필터와 똑같은 계산을 직접 적용 (사파리는 캔버스 필터를 지원 안 해서 직접 계산)
function applyFilm(img: ImageData) {
  const a = 1 - FILM.sepia, s = FILM.saturate;
  // 세피아·채도 = 색 섞는 표 (CSS 표준에 나온 숫자 그대로)
  const sep = [
    0.393 + 0.607 * a, 0.769 - 0.769 * a, 0.189 - 0.189 * a,
    0.349 - 0.349 * a, 0.686 + 0.314 * a, 0.168 - 0.168 * a,
    0.272 - 0.272 * a, 0.534 - 0.534 * a, 0.131 + 0.869 * a,
  ];
  const sat = [
    0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s,
  ];
  const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
  const mix = (m: number[], r: number, g: number, b: number) => [
    clamp(m[0] * r + m[1] * g + m[2] * b),
    clamp(m[3] * r + m[4] * g + m[5] * b),
    clamp(m[6] * r + m[7] * g + m[8] * b),
  ];
  const tone = (v: number) => clamp(clamp(v * FILM.contrast + 127.5 * (1 - FILM.contrast)) * FILM.brightness);

  const p = img.data; // [r,g,b,a, r,g,b,a, ...]
  for (let i = 0; i < p.length; i += 4) {
    let [r, g, b] = mix(sep, p[i], p[i + 1], p[i + 2]); // 1) 세피아
    [r, g, b] = mix(sat, r, g, b);                      // 2) 채도
    p[i] = tone(r); p[i + 1] = tone(g); p[i + 2] = tone(b); // 3) 대비·밝기
  }
}

// 필름색 입힌 사진 + 손글씨 → 폴라로이드 한 장 (scale 1 = 저장용 원본, 0.5 = 올리기용)
// strokes가 비었으면 손글씨 없이 사진 + 날짜만 (화면 미리보기 바탕도 이걸로)
function compose(photo: HTMLCanvasElement, strokes: Pt[][], scale: number) {
  const c = document.createElement("canvas");
  c.width = CARD_W * scale; c.height = CARD_H * scale;
  const ctx = c.getContext("2d")!;
  ctx.scale(scale, scale); // 아래 숫자는 전부 원본 크기 기준으로 쓰면 됨

  // 1) 폴라로이드 흰 틀 + 사진
  ctx.fillStyle = "#fbfaf6";
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.drawImage(photo, PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);

  // 2) 아래 여백: 손글씨 (안 썼으면 비워둠)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, MARGIN.y, CARD_W, MARGIN.h); // 여백 밖으로 삐져나간 선은 잘라냄
  ctx.clip();
  drawStrokes(ctx, strokes);
  ctx.restore();

  // 3) 날짜 (타자기 글씨, 오른쪽 아래 작게)
  ctx.fillStyle = "#9a8a70";
  ctx.textAlign = "right";
  ctx.font = `34px ${dateFont.style.fontFamily}`;
  ctx.fillText(today(), PHOTO.x + PHOTO.w, 1686);
  return c;
}

// 루멕 도감(처음 화면) ↔ 카메라 화면 전환
// overlay = 편지 벽 위에 덮어 열림 (도감 바탕을 반투명하게, 2026-11-28)
export default function PhotoBooth({ onClose, overlay = false }: { onClose: () => void; overlay?: boolean }) {
  const [view, setView] = useState<"camera" | "album">(() => (kept("boothCamera") ? "camera" : "album"));
  // 등록할 도감 번호 = 도감 빈 칸의 + 를 누른 번호 (뒤로가기 기록 boothCamera 에 같이 둠 → 새로고침해도 그대로, 2026-11-28)
  const [slot, setSlot] = useState<number | null>(() => { const n = kept<number>("boothCamera"); return typeof n === "number" ? n : null; });
  const [newSlot, setNewSlot] = useState<number | null>(null); // 방금 등록한 도감 번호 → 도감이 그 페이지로 펼쳐짐

  // 카메라 = 뒤로가기 기록 한 칸 (lib/nav.ts)
  usePop(() => { const n = history.state?.boothCamera; setView(n ? "camera" : "album"); setSlot(typeof n === "number" ? n : null); });

  return view === "camera" ? (
    <Camera
      slot={slot}
      onExit={onClose}
      onRegistered={(slot) => {
        if (!history.state?.boothCamera) return; // 등록되는 사이 뒤로 나갔으면 그대로 둠
        keep({ boothCamera: undefined, albumOpen: true, albumPage: undefined, albumZoom: undefined }); // 카메라 칸을 도감 칸으로 바꿈 (뒤로 가도 카메라로 안 돌아가게)
        setNewSlot(slot); setView("album");
      }}
    />
  ) : (
    <PhotoAlbum overlay={overlay} newSlot={newSlot} onCamera={(n) => { if (push({ boothCamera: n })) { setNewSlot(null); setSlot(n); setView("camera"); } }} onClose={onClose} />
  );
}

// slot = 등록할 도감 번호 (없으면 서버가 가장 앞의 빈 번호)
function Camera({ slot, onExit, onRegistered }: { slot: number | null; onExit: () => void; onRegistered: (slot: number) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const photoRef = useRef<HTMLCanvasElement | null>(null); // 필름색 입힌 사진 (틀·글씨 없이)
  const [taken, setTaken] = useState(false);              // 찍었는지
  const [shot, setShot] = useState<string | null>(null);  // 화면에 보여줄 폴라로이드 바탕 (사진 + 날짜, 이미지 주소)
  const [error, setError] = useState("");                 // 카메라 못 켰을 때 안내 문구
  const [registering, setRegistering] = useState(false);  // 도감에 등록 중 (두 번 눌림 방지)
  const padRef = useRef<HTMLCanvasElement>(null);         // 손글씨 칸 (여백 위에 겹친 투명 캔버스)
  const strokesRef = useRef<Pt[][]>([]);                  // 지금까지 쓴 획들
  const [strokeCount, setStrokeCount] = useState(0);      // 획 개수 (0이면 되돌리기·지우기 버튼 꺼짐)
  const writing = useRef(false);                          // 지금 쓰는 중인지

  // 열릴 때 카메라 켜고, 닫힐 때 끄기 (안 끄면 폰 카메라 불이 계속 켜져 있음)
  useEffect(() => {
    let stopped = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("이 브라우저에서는 카메라를 쓸 수 없어요.");
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false })
      .then((stream) => {
        if (stopped) return stream.getTracks().forEach((t) => t.stop()); // 그 사이 닫혔으면 바로 끔
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => setError("카메라를 켤 수 없어요. 브라우저 설정에서 카메라 권한을 허용해 주세요."));
    return () => {
      stopped = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // ── 손글씨 ──
  // 손글씨 칸 다시 그리기 (지우기·되돌리기 때 전부 새로)
  function redrawPad() {
    const pad = padRef.current;
    if (!pad) return;
    const ctx = pad.getContext("2d")!;
    ctx.clearRect(0, 0, pad.width, pad.height);
    drawStrokes(ctx, strokesRef.current, MARGIN.y);
  }
  // 화면에서 누른 위치 → 카드 원본 좌표
  function toPt(e: React.PointerEvent<HTMLCanvasElement>): Pt {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * CARD_W, y: MARGIN.y + ((e.clientY - r.top) / r.height) * MARGIN.h };
  }
  function penDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId); // 칸 밖으로 나가도 계속 그려지게 (밖은 저장할 때 잘림)
    writing.current = true;
    strokesRef.current.push([toPt(e)]);
    setStrokeCount(strokesRef.current.length);
    redrawPad();
  }
  function penMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!writing.current) return;
    strokesRef.current[strokesRef.current.length - 1].push(toPt(e));
    redrawPad();
  }
  function penUp() { writing.current = false; }
  function undo() {
    strokesRef.current.pop();
    setStrokeCount(strokesRef.current.length);
    redrawPad();
  }
  function clearPad() {
    strokesRef.current = [];
    setStrokeCount(0);
    redrawPad();
  }

  // 촬영: 카메라 화면 한 장 → 필름색 입힌 사진으로 보관
  async function capture() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;

    const c = document.createElement("canvas");
    c.width = PHOTO.w; c.height = PHOTO.h;
    const ctx = c.getContext("2d")!;

    // 카메라 화면을 사진 칸 비율에 맞게 가운데 잘라서, 거울처럼 좌우 뒤집어 그림 (화면에서 본 그대로)
    const scale = Math.max(PHOTO.w / v.videoWidth, PHOTO.h / v.videoHeight);
    const sw = PHOTO.w / scale, sh = PHOTO.h / scale;
    const sx = (v.videoWidth - sw) / 2, sy = (v.videoHeight - sh) / 2;
    ctx.translate(PHOTO.w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(v, sx, sy, sw, sh, 0, 0, PHOTO.w, PHOTO.h);

    const px = ctx.getImageData(0, 0, PHOTO.w, PHOTO.h);
    applyFilm(px);
    ctx.putImageData(px, 0, 0);

    photoRef.current = c;
    setTaken(true);
    clearPad();

    // 날짜 글꼴 받아진 뒤에 바탕 그리기 (안 받아진 채 그리면 기본 글꼴로 찍힘)
    await document.fonts.load(`34px ${dateFont.style.fontFamily}`, "0123456789.").catch(() => {});
    setShot(compose(c, [], 1).toDataURL("image/jpeg", 0.92));
  }

  function retake() {
    setTaken(false); setShot(null); clearPad();
  }

  // 저장: 손글씨까지 넣은 원본 크기 폴라로이드를 이미지 파일로 내려받기
  function save() {
    if (!photoRef.current) return;
    const a = document.createElement("a");
    a.href = compose(photoRef.current, strokesRef.current, 1).toDataURL("image/jpeg", 0.92);
    a.download = `rumeg-${today()}.jpg`;
    a.click();
  }

  // 도감에 등록: 작게 줄인 폴라로이드를 서버로 → 고른 번호(slot)에 넣음 → 도감이 그 페이지로 펼쳐짐
  async function register() {
    if (!photoRef.current || registering) return;
    setRegistering(true);
    try {
      const card = compose(photoRef.current, strokesRef.current, UPLOAD_SCALE);
      const blob = await new Promise<Blob | null>((ok) => card.toBlob(ok, "image/jpeg", 0.85));
      if (!blob) throw new Error();
      const form = new FormData();
      form.append("image", blob, "photo.jpg");
      if (slot) form.append("slot", String(slot));
      const res = await fetch("/api/photos", { method: "POST", body: form });
      const data = await res.json();
      if (!data.success) return alert(data.message || "등록 실패");
      writeMine({ ...readMine(), [data.id]: data.token }); // 내 사진 번호표 기억 (나중에 지울 때 씀)
      onRegistered(data.slot);
    } catch {
      alert("등록 실패. 잠시 후 다시 해주세요");
    } finally {
      setRegistering(false);
    }
  }

  return (
    <div className={`${styles.booth} ${styles.film} ${uiFont.className}`}>
      <NavButtons className={styles.back} onExit={onExit} />

      {/* 폴라로이드: 뒤에 빈 필름 두 장 겹쳐서 쌓인 느낌 */}
      <div className={styles.stack}>
        <div className={`${styles.card} ${styles.under2}`} />
        <div className={`${styles.card} ${styles.under1}`} />
        <div className={`${styles.card} ${styles.top}`}>
          <div className={styles.photo}>
            {error ? (
              <p className={styles.error}>{error}</p>
            ) : (
              <video ref={videoRef} className={styles.video} style={{ filter: FILM_CSS }} autoPlay playsInline muted />
            )}
          </div>
          <div className={styles.caption}>
            <small className={dateFont.className}>{today()}</small>
          </div>
          {/* 찍은 사진은 틀까지 포함된 한 장이라 카드 전체를 덮음 (카메라는 뒤에서 계속 켜져 있어 다시 찍기 바로 됨) */}
          {shot && (
            <>
              <img className={styles.result} src={shot} alt="루멕 필터 사진" />
              {/* 손글씨 칸: 아래 흰 여백 위에 겹친 투명 캔버스 */}
              <canvas ref={padRef} className={styles.pad} width={CARD_W} height={MARGIN.h}
                onPointerDown={penDown} onPointerMove={penMove} onPointerUp={penUp} onPointerCancel={penUp} />
            </>
          )}
        </div>
      </div>

      {taken && (
        <div className={styles.tools}>
          <span>아래 흰 칸에 손가락이나 마우스로 써보세요</span>
          <button type="button" onClick={undo} disabled={strokeCount === 0}>되돌리기</button>
          <button type="button" onClick={clearPad} disabled={strokeCount === 0}>지우기</button>
        </div>
      )}

      <div className={styles.actions}>
        {taken ? (
          <>
            <button type="button" onClick={retake}>다시 찍기</button>
            <button type="button" onClick={save} disabled={!shot}>저장</button>
            <button type="button" className={styles.main} onClick={register} disabled={!shot || registering}>
              {registering ? "등록 중…" : "도감에 등록"}
            </button>
          </>
        ) : (
          <button type="button" className={styles.main} onClick={capture} disabled={!!error}>촬영</button>
        )}
      </div>
    </div>
  );
}
