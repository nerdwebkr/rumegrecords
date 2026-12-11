// ── 산타 게임: 그림 (규칙은 santaDodge.ts) ── 2026-11-27 사장님
// 졸라맨(stick) = 큰 동그란 머리(얼굴 사진, 없으면 웃는 얼굴) · 만세 팔 · ㅅ자 다리, 가늘고 살짝 삐뚤한 손그림 선. 뛰면 다리를 번갈아 움직이고 팔을 살짝 흔듦
// 우주 유영 = 남색 밤하늘 + 깜빡이는 작은 별, 오른쪽 위 버틴 초, 날아오는 반짝이는 별, 떠다니는 1~5호기, 졸라맨 사장님 (drawDodge) — 2026-11-28
// (그 전 = 오른쪽 위 지구 + 내 UFO(돔 안 찍은 얼굴) + 무지개별 아이템 art/santa/santaDraw.ufo.ts.backup.txt)
// (그 전 = 졸라맨이 직원을 데려가 로켓에 태우기 santaDraw.rocket · 코인 미로·동전·캐릭터 생성 원판 .withmaze · 산타가 선물 상자를 열어 주는 장면 .twogame · 굵은 졸라맨 .stick1 · 블록 마을 .town · 판타지 던전 .dungeon · 레트로 픽셀 .retro …, art/santa/*.backup.txt)
import { PAGE2 } from "@/app/main/objs";
import { AH, AW, ME, U, type Dodge } from "./santaDodge";

const INK = "#1f1b18", CREAM = "#f3ead8";
type P = [number, number];

// ── 1~5호기 얼굴 사진 ── public/images/santa/staff1~5.webp (정사각형, 얼굴이 가운데 — 만드는 법 art/santa/faces.js, 2026-12-04 사장님이 준 사진)
// 칸이 비어 있으면 바 그림의 직원 얼굴을 대신 씀 (그 전 = 사진 없이 다 바 그림 얼굴)
const FACE_V = 1; // 사진을 같은 이름으로 바꾸면 올리기
export const STAFF_PHOTOS: string[] = [1, 2, 3, 4, 5].map((n) => `/images/santa/staff${n}.webp?v=${FACE_V}`);
const STAFF_ART = PAGE2.find((o) => o.id === "staff")!;
const STAFF_FACE = [778, 670, 200, 200];  // 바 그림(2016×1472)에서 직원 얼굴 자리

// 동그랗게 자른 얼굴 (머리에 들어감). into = 이미 있는 캔버스에 다시 그리기(카메라 미리 보기), mirror = 거울처럼(셀카)
export function circle(src: CanvasImageSource, sx: number, sy: number, sw: number, sh: number, into?: HTMLCanvasElement, mirror = false) {
  const cv = into ?? document.createElement("canvas");
  if (cv.width !== 192) { cv.width = cv.height = 192; }
  const c = cv.getContext("2d")!;
  c.save(); c.clearRect(0, 0, 192, 192);
  c.beginPath(); c.arc(96, 96, 96, 0, 7); c.clip();
  c.fillStyle = "#fffaf0"; c.fillRect(0, 0, 192, 192);
  if (mirror) { c.translate(192, 0); c.scale(-1, 1); }
  c.drawImage(src, sx, sy, sw, sh, 0, 0, 192, 192);
  c.restore();
  return cv;
}
// 1~5호기 얼굴: 사진(있으면) 또는 바 그림 직원 얼굴. 받는 대로 채워짐
export function staffFaces() {
  const out: (HTMLCanvasElement | null)[] = [null, null, null, null, null];
  if (STAFF_PHOTOS.filter(Boolean).length < out.length) { // 바 그림 직원 얼굴: 그림 좌표 → 파일 좌표
    const [x, y, w, h] = STAFF_ART.pos, box = [(x * 2016) / 100, (y * 1472) / 100, (w * 2016) / 100, (h * 1472) / 100];
    const im = new Image();
    im.onload = () => { const kx = im.naturalWidth / box[2], ky = im.naturalHeight / box[3]; const cv = circle(im, (STAFF_FACE[0] - box[0]) * kx, (STAFF_FACE[1] - box[1]) * ky, STAFF_FACE[2] * kx, STAFF_FACE[3] * ky); for (let k = 0; k < out.length; k++) if (!STAFF_PHOTOS[k]) out[k] = cv; };
    im.src = `/images/page2/${STAFF_ART.img}`;
  }
  STAFF_PHOTOS.forEach((src, i) => {
    if (!src) return;
    const im = new Image();
    im.onload = () => { const s = Math.min(im.naturalWidth, im.naturalHeight); out[i] = circle(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s); };
    im.src = src;
  });
  return out;
}

// ── 만세 졸라맨 ── 큰 동그란 머리 + 웃는 얼굴(사진이 있으면 사진), 몸 중간에서 팔을 V자로 번쩍, 다리는 ㅅ자, 가늘고 살짝 삐뚤한 손그림 선 (2026-11-26 사장님이 준 그림처럼)
// 캐릭터 생성(hello)과 게임 속(stick) 모두 이 모양 (2026-11-27 사장님 "게임 속 졸라맨도 캐릭터 생성 졸라맨처럼")
// (x, foot) = 발 가운데, u = 키. 머리 가운데 = 발에서 0.8u 위
// turn = 몸만 도는 각도(머리는 늘 앞) · walk/go = 뛰는 박자/뛰는 중 · dir = 보는 쪽 · flip/shake = 거꾸로 들림·흔들림(삥 뜯길 때) · num = 직원 번호 · ink = 선 색
type Pose = { ink?: string; num?: number; walk?: number; go?: boolean; dir?: number; turn?: number; flip?: number; shake?: number };
function stick(c: CanvasRenderingContext2D, x: number, foot: number, u: number, face: HTMLCanvasElement | null, p: Pose = {}) {
  const ink = p.ink ?? INK, k = Math.cos(p.turn ?? 0), K = (px: number) => x + (px - x) * k, run = p.go ? 1 : 0, ph = (p.walk ?? 0) * Math.PI * 1.6, dir = p.dir ?? 1;
  const hr = 0.2 * u, up = run * Math.abs(Math.sin(ph)) * 0.03 * u;
  const hy = foot - 0.8 * u - up, neck = hy + hr, joint = neck + 0.16 * u, hip = foot - 0.24 * u - up, lw = Math.max(1, 0.016 * u);
  let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
  const wob = (a: P, b: P, n = 5) => { c.beginPath(); for (let i = 0; i <= n; i++) { const f = i / n, j = i && i < n ? rnd() * u * 0.006 : 0; const px = a[0] + (b[0] - a[0]) * f + j, py = a[1] + (b[1] - a[1]) * f + j; if (i) c.lineTo(K(px), py); else c.moveTo(K(px), py); } c.stroke(); }; // 손그림 선 (매번 같은 모양)
  c.save();
  if (p.flip || p.shake) { const cy = foot - 0.5 * u; c.translate(x, cy); c.rotate(Math.PI * (p.flip ?? 0) + (p.shake ?? 0)); c.translate(-x, -cy); } // 거꾸로 들고 흔들기 · 우주에서 빙글빙글
  c.lineCap = c.lineJoin = "round"; c.lineWidth = lw; c.strokeStyle = ink;
  if (!p.flip) { c.fillStyle = ink === INK ? "rgba(0, 0, 0, .07)" : "rgba(255, 255, 255, .08)"; c.beginPath(); c.ellipse(x, foot + lw, 0.14 * u, 0.025 * u, 0, 0, 7); c.fill(); } // 그림자
  wob([x, neck], [x - 0.004 * u, hip], 7);                                                                    // 몸
  const sw = run ? Math.sin(ph) : 0;                                                                         // 뛸 때 다리 번갈아
  wob([x, hip], [x - 0.12 * u + dir * sw * 0.08 * u, foot - Math.max(0, sw) * 0.06 * u]);
  wob([x, hip], [x + 0.12 * u - dir * sw * 0.08 * u, foot - 0.01 * u - Math.max(0, -sw) * 0.06 * u]);
  const arm = run ? Math.cos(ph) * 0.03 * u : 0;                                                             // 뛸 때 팔 살짝 흔들
  wob([x, joint], [x - 0.2 * u, neck - 0.02 * u + arm]); wob([x, joint], [x + 0.23 * u, neck - 0.08 * u - arm]); // 팔 V자 (만세)
  // 머리: 살짝 찌그러진 손그림 동그라미, 몸이 돌아도 머리는 앞을 봄
  if (face) { c.save(); c.beginPath(); c.arc(x, hy, hr, 0, 7); c.clip(); c.drawImage(face, x - hr, hy - hr, hr * 2, hr * 2); c.restore(); }
  c.beginPath();
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * 6.283, r = hr * (1 + (i % 24 ? rnd() * 0.04 : 0) + Math.sin(a * 2 + 0.6) * 0.03); const px = x + Math.cos(a) * r * 1.03, py = hy + Math.sin(a) * r; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
  c.closePath(); c.stroke();
  if (!face) { // 웃는 얼굴
    c.fillStyle = ink;
    for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * hr * 0.33, hy - hr * 0.27, lw * 0.9, 0, 7); c.fill(); }
    c.beginPath(); c.moveTo(x - hr * 0.52, hy + hr * 0.12); c.quadraticCurveTo(x - hr * 0.05, hy + hr * 0.6, x + hr * 0.5, hy + hr * 0.08); c.lineTo(x + hr * 0.56, hy + hr * 0.02); c.stroke();
  }
  if (p.num) { // 직원 번호 (머리 오른쪽 위)
    const bx = x + hr * 1.05, by = hy - hr * 0.9, br = Math.max(5, 0.08 * u);
    c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = Math.max(1, lw * 0.8); c.beginPath(); c.arc(bx, by, br, 0, 7); c.fill(); c.stroke();
    c.fillStyle = INK; c.font = `800 ${Math.round(br * 1.35)}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(p.num), bx, by + br * 0.08);
  }
  c.restore();
}

// ── 레트로 숫자 (전광판처럼 7칸 막대) ── text = "00:00", (right, top) = 오른쪽 위 끝, h = 숫자 높이. 꺼진 칸은 흐리게 비침
const SEG: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg" };
function seg7(c: CanvasRenderingContext2D, text: string, right: number, top: number, h: number) {
  const w = h * 0.55, th = h * 0.13, gap = h * 0.22, colonW = h * 0.3;
  const width = [...text].reduce((s, ch) => s + (ch === ":" ? colonW : w) + gap, -gap);
  let x = right - width;
  const bar = (x1: number, y1: number, x2: number, y2: number) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  c.save(); c.lineCap = "round"; c.lineWidth = th;
  for (const ch of text) {
    if (ch === ":") { c.fillStyle = "#ffb347"; c.shadowColor = "rgba(255, 170, 60, .9)"; c.shadowBlur = h * 0.5; for (const yy of [0.32, 0.72]) { c.beginPath(); c.arc(x + colonW / 2, top + h * yy, th * 0.6, 0, 7); c.fill(); } x += colonW + gap; continue; }
    const on = SEG[ch] ?? "", m = h / 2, L = x + th / 2, Rr = x + w - th / 2, T = top + th / 2, B = top + h - th / 2, M = top + m;
    const segs: Record<string, [number, number, number, number]> = { a: [L + th, T, Rr - th, T], b: [Rr, T + th, Rr, M - th * 0.6], c: [Rr, M + th * 0.6, Rr, B - th], d: [L + th, B, Rr - th, B], e: [L, M + th * 0.6, L, B - th], f: [L, T + th, L, M - th * 0.6], g: [L + th, M, Rr - th, M] };
    for (const k of "abcdefg") {
      const lit = on.includes(k);
      c.strokeStyle = lit ? "#ffb347" : "rgba(255, 179, 71, .12)"; c.shadowColor = lit ? "rgba(255, 170, 60, .9)" : "transparent"; c.shadowBlur = lit ? h * 0.5 : 0;
      bar(...segs[k]);
    }
    x += w + gap;
  }
  c.restore();
}

// 네 갈래 반짝임
function sparkle(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  c.fillStyle = color; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
}

// 떠다니는 1~5호기가 머리 위에 하는 말 (2026-11-27 사장님, 2026-12-04 1호기 "살펴오세요" · 5호기 "아우 살려주십쇼")
const SAY = ["살펴오세요", "살려주십쇼", "좋은 밤 되세요", "아저씨!", "아우 살려주십쇼"];


export function makeDrawer(main: CanvasRenderingContext2D) {
  // ── 우주 유영 ── 남색 밤하늘 + 깜빡이는 작은 별 바탕, 오른쪽 위 버틴 초, 날아오는 반짝이는 별, 떠다니는 1~5호기, 졸라맨 사장님
  // 돌려주는 것 = 판이 화면(CSS px)에 놓인 자리·배율 (손가락으로 끈 거리를 판 단위로 바꿀 때 씀)
  const sky = Array.from({ length: 70 }, (_, i) => ({ x: ((i * 7919) % 1000) / 1000, y: ((i * 104729) % 997) / 997, r: 0.5 + ((i * 31) % 10) / 10, ph: i * 1.7 })); // 바탕 별 자리 (매번 같음)
  function drawDodge(g: Dodge, staff: (HTMLCanvasElement | null)[], t: number) {
    const c = main, W = c.canvas.width, H = c.canvas.height, dpr = W / (c.canvas.clientWidth || W);
    const s = Math.min(W / AW, H / AH), ox = (W - AW * s) / 2, oy = (H - AH * s) / 2;
    c.setTransform(1, 0, 0, 1, 0, 0);
    const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0b1026"); bg.addColorStop(1, "#1c1340"); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    for (const b of sky) { c.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.5 + b.ph); c.fillStyle = "#fff"; c.beginPath(); c.arc(b.x * W, b.y * H, b.r * dpr, 0, 7); c.fill(); } // 깜빡이는 바탕 별
    c.globalAlpha = 1;
    c.setTransform(s, 0, 0, s, ox, oy);
    c.save(); c.beginPath(); c.rect(0, 0, AW, AH); c.clip();
    // 오른쪽 위 = 버틴 시간 00:00 (지구 자리) — 레트로 전광판 숫자(7칸 막대, 주황 빛) (2026-11-28 사장님 "00:00 에서 올라가게, 레트로, 크기 줄여")
    const sec = Math.floor(g.t);
    seg7(c, `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`, AW - 14, 14, 15);
    // 1~5호기: 빙글빙글 떠다니며 머리 위에 저마다 한마디 (닿으면 끝)
    for (const f of g.floaters) {
      stick(c, f.x, f.y + U * 0.5, U, staff[f.i], { num: f.i + 1, flip: f.a / Math.PI, ink: CREAM });
      c.fillStyle = "rgba(255, 240, 184, .9)"; c.font = "700 11px sans-serif"; c.textAlign = "center"; c.fillText(SAY[f.i] ?? "", f.x, f.y - U * 0.55);
    }
    // 졸라맨 사장님: 둥실둥실 유영 (몸이 천천히 흔들리고 움직이는 쪽으로 기울어짐). 맞으면 깜빡
    if (!(g.mode === "hit" && Math.floor(g.modeT * 10) % 2)) {
      const sway = Math.sin(t * 1.4) * 0.16 + g.dir * 0.18, bob = Math.sin(t * 2.2) * 2;
      stick(c, g.x, g.y + bob + ME * 0.5, ME, null, { ink: CREAM, shake: sway });
    }
    // 날아오는 별: 빛 번짐 + 반짝이는 네 갈래 (하나하나 다른 박자로)
    g.dots.forEach((d, i) => {
      const tw = 0.75 + 0.25 * Math.sin(t * 9 + i * 1.3);
      const gl = c.createRadialGradient(d.x, d.y, 0, d.x, d.y, 11); gl.addColorStop(0, "rgba(255, 240, 180, .55)"); gl.addColorStop(1, "rgba(255, 240, 180, 0)");
      c.fillStyle = gl; c.fillRect(d.x - 11, d.y - 11, 22, 22);
      sparkle(c, d.x, d.y, 7 * tw, "#fff6d0");
      c.fillStyle = "#fff"; c.beginPath(); c.arc(d.x, d.y, 1.8, 0, 7); c.fill();
    });
    c.restore();
    c.lineWidth = 1.5; c.strokeStyle = "rgba(243, 234, 216, .5)"; c.strokeRect(0, 0, AW, AH);
    return { s: s / dpr, ox: ox / dpr, oy: oy / dpr };
  }

  return { drawDodge };
}
