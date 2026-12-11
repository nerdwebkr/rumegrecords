"use client";

import { useEffect, useRef, useState } from "react";
import w from "./win95.module.css";
import styles from "./Paint.module.css";

// ── 그림판 (사진첩 바탕화면의 "그림판", 2026-12-04 사장님 "옛 윈도우 그림판처럼, 그린 그림 저장 → 그림 폴더") ──
// 모양 = 옛 윈도우 95 그림판: 왼쪽 도구 16개(2줄) + 아래 굵기 칸 · 가운데 흰 도화지 · 아래 색 28개 · 맨 아래 상태 줄
// 되는 도구 = 지우개 · 페인트 통 · 스포이트 · 연필 · 붓 · 스프레이 · 직선 · 네모 · 동그라미 · 둥근 네모
//   (자유 선택 · 선택 · 돋보기 · 글자 · 곡선 · 다각형 = 모양만, 눌러도 안 바뀜)
// 왼쪽 클릭 = 앞 색, 오른쪽 클릭 = 뒤 색 (진짜 그림판처럼). 휴대폰은 손가락 = 앞 색
// File > Save = 이름 적고 서버에 저장(app/api/drawings) → 바탕화면 "그림" 폴더에 모든 손님이 봄. Save to my computer = png 파일 받기
// Ctrl+Z = 되돌리기 (20번까지)
// 도화지 = 가운데 칸을 흰색으로 꽉 채움 (2026-12-04 사장님 "하얀 배경으로 가득") → 도화지 크기 = 그 칸 크기(픽셀), 창 크기가 바뀌면 그림은 남기고 따라 바뀜
//   그 전 = 480×360 흰 종이 + 남는 자리 회색

// 아래 색 28개 (옛 그림판 기본 색, 위 줄 14 · 아래 줄 14)
const PALETTE = [
  "#000000", "#808080", "#800000", "#808000", "#008000", "#008080", "#000080", "#800080", "#808040", "#004040", "#0080ff", "#004080", "#8000ff", "#804000",
  "#ffffff", "#c0c0c0", "#ff0000", "#ffff00", "#00ff00", "#00ffff", "#0000ff", "#ff00ff", "#ffff80", "#00ff80", "#80ffff", "#8080ff", "#ff0080", "#ff8040",
];

type Tool = "free" | "select" | "eraser" | "fill" | "pick" | "zoom" | "pencil" | "brush" | "air" | "text" | "line" | "curve" | "rect" | "poly" | "ellipse" | "round";
type Fill = "line" | "both" | "fill"; // 도형: 테두리만 · 테두리 + 안 채움(뒤 색) · 채움만(앞 색)

// 도구 16개 (위에서부터 두 개씩) — on = 실제로 되는 도구. 그림 = Claude 가 SVG 로 (16×16)
const TOOLS: { id: Tool; name: string; on: boolean; d: React.ReactNode }[] = [
  { id: "free", name: "Free-Form Select", on: false, d: <path d="M3 5l4-2 3 3 3-1-1 4 2 3-4 1-3 2-2-3-2-1z" strokeDasharray="1.5 1.5" /> },
  { id: "select", name: "Select", on: false, d: <rect x="2.5" y="3.5" width="11" height="9" strokeDasharray="1.5 1.5" /> },
  { id: "eraser", name: "Eraser", on: true, d: <><path d="M2 11l5-6h7l-5 6z" fill="#f4e6a6" /><path d="M2 11v2h7l5-6v-2" /></> },
  { id: "fill", name: "Fill With Color", on: true, d: <><path d="M3 8l5-5 5 5-5 5z" fill="#bfc6cf" /><path d="M12 8c2 2 2 4 1 5" stroke="#0000ff" strokeWidth="1.6" /><path d="M4 7c-2 1-2 4-1 6" stroke="#0000ff" strokeWidth="1.6" /></> },
  { id: "pick", name: "Pick Color", on: true, d: <><path d="M10 3l3 3-6 6-3 1 1-3z" fill="#fff" /><path d="M3 13l2-2" stroke="#008080" strokeWidth="2" /></> },
  { id: "zoom", name: "Magnifier", on: false, d: <><circle cx="7" cy="7" r="4" fill="#e6f0ff" /><path d="M10 10l4 4" strokeWidth="2" /></> },
  { id: "pencil", name: "Pencil", on: true, d: <><path d="M4 12l7-8 2 2-7 8-3 1z" fill="#f2d36b" /><path d="M11 4l2 2" stroke="#e04a4a" strokeWidth="2" /></> },
  { id: "brush", name: "Brush", on: true, d: <><path d="M7 2h2v7H7z" fill="#c9a96b" /><path d="M5 9h6v2H5z" fill="#888" /><path d="M5 11h6l-1 3H6z" fill="#333" /></> },
  { id: "air", name: "Airbrush", on: true, d: <><path d="M8 5l4-2 2 3-4 3z" fill="#2c2cc8" /><path d="M2 9h.1M4 11h.1M2 13h.1M5 13.5h.1M3.5 10.5h.1" strokeWidth="1.4" strokeLinecap="round" /></> },
  { id: "text", name: "Text", on: false, d: <text x="8" y="13" textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="Times New Roman, serif" fill="#000" stroke="none">A</text> },
  { id: "line", name: "Line", on: true, d: <path d="M3 3l10 10" strokeWidth="1.4" /> },
  { id: "curve", name: "Curve", on: false, d: <path d="M5 3c5 1 0 4 3 6s0 4 1 4" strokeWidth="1.3" /> },
  { id: "rect", name: "Rectangle", on: true, d: <rect x="2.5" y="4.5" width="11" height="7" /> },
  { id: "poly", name: "Polygon", on: false, d: <path d="M4 4h8l-3 4h4l-1 4H3z" /> },
  { id: "ellipse", name: "Ellipse", on: true, d: <ellipse cx="8" cy="8" rx="5.5" ry="3.8" /> },
  { id: "round", name: "Rounded Rectangle", on: true, d: <rect x="2.5" y="4.5" width="11" height="7" rx="2.5" /> },
];

// 도구마다 고를 수 있는 굵기 (아래 굵기 칸)
const SIZES: Partial<Record<Tool, number[]>> = {
  line: [1, 2, 3, 4, 5], rect: [1, 2, 3, 4, 5], ellipse: [1, 2, 3, 4, 5], round: [1, 2, 3, 4, 5],
  brush: [2, 5, 9], eraser: [4, 8, 12, 18], air: [8, 14, 22],
};
const SHAPES: Tool[] = ["rect", "ellipse", "round"];

// 작업표시줄·바탕화면·제목 줄 그림판 아이콘 = 사장님이 준 옛 윈도우 그림판 픽셀 아이콘(팔레트 + 붓)을 그대로 오린 것 (art/photos/icons.js, 2026-12-04)
//   그 전 같은 날 = 붓 꽂힌 노란 통 아이콘(v=1) → 그 전 Claude 가 SVG 로 그린 팔레트. ⚠ 마이크로소프트 아이콘 (CLAUDE.md 공개 전 확인)
export const PAINT_ICON = "/images/photos/icons/paint.webp?v=2"; // 같은 이름으로 바꾸면 v 올리기
export function PaintIcon({ className }: { className?: string }) {
  return <img src={PAINT_ICON} alt="" className={className} draggable={false} />;
}

// 페인트 통: (x,y) 와 비슷한 색(차이 합 60 이하)으로 이어진 칸을 전부 새 색으로 (줄 단위로 훑으며 채움)
function flood(img: ImageData, x: number, y: number, hex: string) {
  const { width: w0, height: h0, data } = img;
  const n = parseInt(hex.slice(1), 16);
  const nr = (n >> 16) & 255, ng = (n >> 8) & 255, nb = n & 255;
  const i0 = (y * w0 + x) * 4;
  const r0 = data[i0], g0 = data[i0 + 1], b0 = data[i0 + 2];
  if (Math.abs(r0 - nr) + Math.abs(g0 - ng) + Math.abs(b0 - nb) < 3) return; // 이미 같은 색
  const same = (i: number) => Math.abs(data[i] - r0) + Math.abs(data[i + 1] - g0) + Math.abs(data[i + 2] - b0) <= 60;
  const seen = new Uint8Array(w0 * h0);
  const stack = [x, y];
  while (stack.length) {
    const sy = stack.pop()!, sx0 = stack.pop()!;
    let sx = sx0;
    while (sx > 0 && !seen[sy * w0 + sx - 1] && same((sy * w0 + sx - 1) * 4)) sx--; // 왼쪽 끝 찾기
    let up = false, down = false;
    for (; sx < w0; sx++) {
      const p = sy * w0 + sx;
      if (seen[p] || !same(p * 4)) break;
      seen[p] = 1;
      data[p * 4] = nr; data[p * 4 + 1] = ng; data[p * 4 + 2] = nb; data[p * 4 + 3] = 255;
      // 위·아래 줄에 채울 칸이 새로 시작되면 그 자리를 기억
      if (sy > 0) { const q = p - w0; const ok = !seen[q] && same(q * 4); if (ok && !up) stack.push(sx, sy - 1); up = ok; }
      if (sy < h0 - 1) { const q = p + w0; const ok = !seen[q] && same(q * 4); if (ok && !down) stack.push(sx, sy + 1); down = ok; }
    }
  }
}

export default function Paint({ onClose, onSaved }: { onClose: () => void; onSaved: (id: number, token: string) => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);                  // 도화지를 담는 칸 (이 크기 = 도화지 크기)
  const dim = useRef({ w: 0, h: 0 });                        // 지금 도화지 크기 (픽셀)
  const [tool, setTool] = useState<Tool>("pencil");
  const lastTool = useRef<Tool>("pencil");                 // 스포이트로 색을 뽑은 뒤 돌아갈 도구
  const [fg, setFg] = useState("#000000");                 // 앞 색 (왼쪽 클릭)
  const [bg, setBg] = useState("#ffffff");                 // 뒤 색 (오른쪽 클릭 · 지우개)
  const [size, setSize] = useState<Partial<Record<Tool, number>>>({ line: 1, rect: 1, ellipse: 1, round: 1, brush: 5, eraser: 8, air: 14 });
  const [fill, setFill] = useState<Fill>("line");
  const [menu, setMenu] = useState<string | null>(null);   // 펼친 메뉴 (File · Edit · Image)
  const [dialog, setDialog] = useState<"save" | "msg" | null>(null);
  const [msg, setMsg] = useState("");
  const [name, setName] = useState("");                    // 저장한 그림 이름 (제목 줄에 나옴)
  const [draft, setDraft] = useState("untitled");          // 저장 창 입력 칸
  const [saving, setSaving] = useState(false);
  const [pos, setPos] = useState("");                      // 상태 줄 오른쪽 = 지금 마우스 자리 (x,y)
  const undo = useRef<ImageData[]>([]);
  // 지금 긋는 중인 것: 시작점 · 마지막 점 · 색 · 도형 그리기 전 도화지(미리보기용) · 스프레이 타이머
  const drag = useRef<{ x0: number; y0: number; x: number; y: number; color: string; other: string; base?: ImageData; timer?: ReturnType<typeof setInterval> } | null>(null);

  const ctx = () => cv.current!.getContext("2d", { willReadFrequently: true })!;
  // 도화지 크기 = 담는 칸 크기. 처음 = 흰색, 칸 크기가 바뀌면(폰 돌리기 등) 그리던 그림은 왼쪽 위 기준으로 그대로 옮김
  useEffect(() => {
    const el = box.current!, c = cv.current!;
    const fit = () => {
      const nw = Math.max(1, Math.floor(el.clientWidth)), nh = Math.max(1, Math.floor(el.clientHeight));
      if (nw === dim.current.w && nh === dim.current.h) return;
      const old = dim.current.w ? ctx().getImageData(0, 0, dim.current.w, dim.current.h) : null;
      c.width = nw; c.height = nh; dim.current = { w: nw, h: nh };
      const x = ctx(); x.fillStyle = "#fff"; x.fillRect(0, 0, nw, nh);
      if (old) x.putImageData(old, 0, 0);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const full = () => ctx().getImageData(0, 0, dim.current.w, dim.current.h); // 도화지 전체

  // 되돌리기 칸 하나 쌓기 (그리기 직전 도화지, 20칸까지)
  function snap() {
    undo.current.push(full());
    if (undo.current.length > 20) undo.current.shift();
  }
  function doUndo() { const u = undo.current.pop(); if (u) ctx().putImageData(u, 0, 0); }
  function clearAll() { snap(); const c = ctx(); c.fillStyle = bg; c.fillRect(0, 0, dim.current.w, dim.current.h); }

  // Ctrl+Z = 되돌리기
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !dialog) { e.preventDefault(); doUndo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog]);

  // 메뉴가 펼쳐져 있으면, 메뉴 바깥을 누를 때 접힘
  useEffect(() => {
    if (!menu) return;
    const off = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest("[data-menu]")) setMenu(null); };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [menu]);

  // 화면 위 손가락·마우스 자리 → 도화지 픽셀 자리
  function xy(e: React.PointerEvent) {
    const r = cv.current!.getBoundingClientRect(), { w: W, h: H } = dim.current;
    return [Math.max(0, Math.min(W - 1, Math.floor((e.clientX - r.left) * W / r.width))), Math.max(0, Math.min(H - 1, Math.floor((e.clientY - r.top) * H / r.height)))];
  }
  // 선 긋기 (연필·붓·지우개)
  function stroke(x0: number, y0: number, x1: number, y1: number, color: string, width: number, cap: CanvasLineCap) {
    const c = ctx();
    c.strokeStyle = color; c.lineWidth = width; c.lineCap = cap; c.lineJoin = "round";
    c.beginPath(); c.moveTo(x0 + .5, y0 + .5); c.lineTo(x1 + .5, y1 + .5); c.stroke();
  }
  // 스프레이: 동그라미 안 아무 데나 점 찍기
  function spray(x: number, y: number, color: string) {
    const c = ctx(); const r = size.air ?? 14;
    c.fillStyle = color;
    for (let i = 0; i < r * 1.5; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.random() * r;
      c.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 1, 1);
    }
  }
  // 직선·네모·동그라미·둥근 네모 (미리보기 때마다 그리기 전 도화지로 되돌린 뒤 다시 그림)
  function shape(d: NonNullable<typeof drag.current>) {
    const c = ctx();
    if (d.base) c.putImageData(d.base, 0, 0);
    const lw = size[tool] ?? 1;
    c.lineWidth = lw; c.strokeStyle = d.color; c.lineCap = "round"; c.lineJoin = "miter";
    if (tool === "line") { c.beginPath(); c.moveTo(d.x0 + .5, d.y0 + .5); c.lineTo(d.x + .5, d.y + .5); c.stroke(); return; }
    const x = Math.min(d.x0, d.x) + .5, y = Math.min(d.y0, d.y) + .5, ww = Math.abs(d.x - d.x0), hh = Math.abs(d.y - d.y0);
    c.beginPath();
    if (tool === "rect") c.rect(x, y, ww, hh);
    else if (tool === "ellipse") c.ellipse(x + ww / 2, y + hh / 2, ww / 2, hh / 2, 0, 0, Math.PI * 2);
    else c.roundRect(x, y, ww, hh, Math.min(10, ww / 2, hh / 2));
    if (fill === "both") { c.fillStyle = d.other; c.fill(); }   // 안 = 뒤 색
    if (fill === "fill") { c.fillStyle = d.color; c.fill(); }   // 채움만 = 앞 색
    else c.stroke();
  }

  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    if (e.button === 1 || dialog) return;
    e.preventDefault();
    setMenu(null);
    up(); // 아직 안 끝난 긋기(두 번째 손가락 등)가 있으면 먼저 끝냄 → 스프레이 타이머가 남아 다른 도구 끝에 뿌려지던 버그 (2026-12-08)
    const right = e.button === 2;
    const color = right ? bg : fg, other = right ? fg : bg;
    const [x, y] = xy(e);
    if (tool === "pick") { // 스포이트: 그 자리 색을 앞(오른쪽 클릭이면 뒤) 색으로, 그리고 전 도구로 돌아감
      const p = ctx().getImageData(x, y, 1, 1).data;
      const hex = "#" + [p[0], p[1], p[2]].map((v) => v.toString(16).padStart(2, "0")).join("");
      if (right) setBg(hex); else setFg(hex);
      setTool(lastTool.current);
      return;
    }
    snap();
    if (tool === "fill") { const img = full(); flood(img, x, y, color); ctx().putImageData(img, 0, 0); return; }
    e.currentTarget.setPointerCapture(e.pointerId);
    const d: NonNullable<typeof drag.current> = { x0: x, y0: y, x, y, color, other };
    if (tool === "pencil") stroke(x, y, x, y, color, 1, "square");
    else if (tool === "brush") stroke(x, y, x, y, color, size.brush ?? 5, "round");
    else if (tool === "eraser") stroke(x, y, x, y, bg, size.eraser ?? 8, "square"); // 지우개 = 뒤 색으로 칠함
    // 스프레이 = 누르고 있는 동안 계속 뿌림. 타이머는 자기 긋기(d)일 때만 뿌리고, 끝났으면 스스로 멈춤
    // (예전엔 "지금 긋는 것 아무거나"에 뿌려서, 타이머가 하나 남으면 직선·연필 끝에 뿌옇게 번졌음, 2026-12-08 사장님)
    else if (tool === "air") { spray(x, y, color); d.timer = setInterval(() => { if (drag.current === d) spray(d.x, d.y, d.color); else clearInterval(d.timer); }, 30); }
    else d.base = full(); // 직선·도형
    drag.current = d;
  }
  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    const [x, y] = xy(e);
    setPos(`${x},${y}`);
    const d = drag.current;
    if (!d) return;
    if (tool === "pencil") stroke(d.x, d.y, x, y, d.color, 1, "square");
    else if (tool === "brush") stroke(d.x, d.y, x, y, d.color, size.brush ?? 5, "round");
    else if (tool === "eraser") stroke(d.x, d.y, x, y, bg, size.eraser ?? 8, "square");
    d.x = x; d.y = y;
    if (d.base) shape(d);
  }
  function up() {
    const d = drag.current;
    if (d?.timer) clearInterval(d.timer);
    drag.current = null;
  }
  useEffect(() => () => { if (drag.current?.timer) clearInterval(drag.current.timer); }, []);

  function pickTool(t: Tool) {
    if (!TOOLS.find((x) => x.id === t)?.on) return; // 모양만인 도구는 안 바뀜
    if (t === "pick" && tool !== "pick") lastTool.current = tool;
    setTool(t);
  }

  // 저장: 도화지 → png → 서버 (그림 폴더)
  async function save() {
    const nm = draft.trim();
    if (!nm) return;
    setSaving(true);
    try {
      const blob = await new Promise<Blob | null>((r) => cv.current!.toBlob(r, "image/png"));
      if (!blob) throw new Error();
      const form = new FormData();
      form.append("image", blob, "drawing.png");
      form.append("name", nm);
      const res = await fetch("/api/drawings", { method: "POST", body: form });
      const data = await res.json().catch(() => null);
      if (!data?.success) { setMsg(data?.message ?? "저장하지 못했어요"); setDialog("msg"); return; }
      setName(nm);
      setMsg("저장했어요! 바탕화면 '그림' 폴더에서 볼 수 있어요.");
      setDialog("msg");
      onSaved(data.id, data.token); // 번호표 = 나중에 내가 직접 지울 때 씀
    } catch {
      setMsg("저장하지 못했어요. 인터넷 연결을 확인해 주세요.");
      setDialog("msg");
    } finally {
      setSaving(false);
    }
  }
  // 내 컴퓨터로 받기 (png 파일)
  function download() {
    const a = document.createElement("a");
    a.href = cv.current!.toDataURL("image/png");
    a.download = `${name || "untitled"}.png`;
    a.click();
  }

  const menus: Record<string, { label: string; key?: string; act: () => void }[] | null> = {
    File: [
      { label: "New", act: clearAll },
      { label: "Save...", act: () => { setDraft(name || "untitled"); setDialog("save"); } },
      { label: "Save to my computer", act: download },
      { label: "Exit", act: onClose },
    ],
    Edit: [{ label: "Undo", key: "Ctrl+Z", act: doUndo }],
    View: null,
    Image: [{ label: "Clear Image", act: clearAll }],
    Options: null,
    Help: null,
  };
  const sizes = SIZES[tool];

  return (
    <section className={`${w.win} ${styles.paint}`} role="dialog" aria-label="그림판" onClick={(e) => e.stopPropagation()}>
      <header className={w.title}>
        <PaintIcon className={w.titleIcon} />
        <span className={w.titleText}>{name || "untitled"} - Paint</span>
        <span className={w.tBtn} aria-hidden="true"><svg viewBox="0 0 8 7"><path d="M1 6h5" /></svg></span>
        <span className={w.tBtn} aria-hidden="true"><svg viewBox="0 0 8 7"><path d="M.8.8h6.4v5.4H.8zM.8 1.6h6.4" /></svg></span>
        <button type="button" className={`${w.tBtn} ${w.tBtnGap}`} onClick={onClose} aria-label="그림판 닫기">
          <svg viewBox="0 0 8 7"><path d="M1 .5l6 6M7 .5l-6 6" /></svg>
        </button>
      </header>

      {/* 메뉴 줄: File · Edit · Image 는 펼쳐짐, 나머지는 모양만 */}
      <nav className={w.menu} data-menu>
        {Object.entries(menus).map(([m, items]) => (
          <span key={m} style={{ position: "relative" }}>
            {items ? (
              <button type="button" className={`${w.menuItem} ${menu === m ? w.on : ""}`} onClick={() => setMenu(menu === m ? null : m)}>{m}</button>
            ) : <span className={w.menuItem}>{m}</span>}
            {menu === m && items && (
              <div className={w.drop} role="menu">
                {items.map((it) => (
                  <button key={it.label} type="button" role="menuitem" className={w.dropItem} onClick={() => { setMenu(null); it.act(); }}>
                    <span>{it.label}</span>{it.key && <span>{it.key}</span>}
                  </button>
                ))}
              </div>
            )}
          </span>
        ))}
      </nav>

      <div className={styles.body}>
        {/* 왼쪽 도구 상자 + 아래 굵기·채우기 칸 */}
        <div className={styles.side}>
          <div className={styles.tools}>
            {TOOLS.map((t) => (
              <button key={t.id} type="button" title={t.name} aria-label={t.name} aria-pressed={tool === t.id}
                className={`${styles.tool} ${tool === t.id ? styles.toolOn : ""}`} onClick={() => pickTool(t.id)} aria-disabled={!t.on}>
                <svg viewBox="0 0 16 16" fill="none" stroke="#000" strokeWidth="1">{t.d}</svg>
              </button>
            ))}
          </div>
          <div className={`${w.sunken} ${styles.opts}`}>
            {SHAPES.includes(tool) && (["line", "both", "fill"] as Fill[]).map((f) => (
              <button key={f} type="button" className={`${styles.opt} ${fill === f ? styles.optOn : ""}`} onClick={() => setFill(f)}
                aria-label={f === "line" ? "테두리만" : f === "both" ? "테두리 + 채우기" : "채우기만"}>
                <i className={styles.optFill} style={{ borderColor: f === "fill" ? "transparent" : undefined, background: f === "line" ? "transparent" : "#808080" }} />
              </button>
            ))}
            {!SHAPES.includes(tool) && sizes?.map((s) => (
              <button key={s} type="button" className={`${styles.opt} ${size[tool] === s ? styles.optOn : ""}`} onClick={() => setSize({ ...size, [tool]: s })} aria-label={`굵기 ${s}`}>
                {tool === "line"
                  ? <i className={styles.optLine} style={{ height: s }} />
                  : <i className={styles.optDot} style={{ width: Math.min(18, s), height: Math.min(18, s), borderRadius: tool === "eraser" ? 0 : "50%" }} />}
              </button>
            ))}
          </div>
        </div>

        {/* 가운데 도화지 (오목한 칸을 흰 종이가 꽉 채움) */}
        <div className={`${w.sunken} ${styles.work}`}>
          <div ref={box} className={styles.canvasBox}>
          <canvas ref={cv} className={styles.canvas}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
            onPointerLeave={() => setPos("")} onContextMenu={(e) => e.preventDefault()} />
          </div>
        </div>
      </div>

      {/* 아래 색 상자: 앞·뒤 색 + 28색 */}
      <div className={styles.colors}>
        <div className={`${w.sunken} ${styles.current}`} aria-label={`앞 색 ${fg}, 뒤 색 ${bg}`}>
          <i style={{ background: bg }} className={styles.curBg} /><i style={{ background: fg }} className={styles.curFg} />
        </div>
        <div className={styles.palette}>
          {PALETTE.map((c) => (
            <button key={c} type="button" className={`${w.sunken} ${styles.swatch}`} style={{ background: c }} aria-label={c}
              onClick={() => setFg(c)} onContextMenu={(e) => { e.preventDefault(); setBg(c); }} />
          ))}
        </div>
      </div>

      <footer className={w.status}>
        <span className={w.statusCell} style={{ flex: 1 }}>For Help, click Help Topics on the Help Menu.</span>
        <span className={w.statusCell} style={{ width: 70 }}>{pos}</span>
      </footer>

      {/* 저장 창 (Save As): 이름 적고 Save → 그림 폴더 */}
      {dialog === "save" && (
        <div className={styles.dlgBg}>
          <form className={`${w.win} ${styles.dlg}`} onSubmit={(e) => { e.preventDefault(); save(); }}>
            <header className={w.title}><span className={w.titleText}>Save As</span>
              <button type="button" className={w.tBtn} onClick={() => setDialog(null)} aria-label="닫기"><svg viewBox="0 0 8 7"><path d="M1 .5l6 6M7 .5l-6 6" /></svg></button>
            </header>
            <div className={styles.dlgBody}>
              <label className={styles.dlgRow}>File name:
                <input className={`${w.sunken} ${styles.input}`} value={draft} maxLength={20} autoFocus onChange={(e) => setDraft(e.target.value)} />
              </label>
              <p className={styles.dlgNote}>&apos;그림&apos; 폴더에 저장돼요. 루멕에 오는 모든 손님이 볼 수 있어요.</p>
              <div className={styles.dlgBtns}>
                <button type="submit" className={w.btn} disabled={saving || !draft.trim()}>{saving ? "Saving..." : "Save"}</button>
                <button type="button" className={w.btn} onClick={() => setDialog(null)}>Cancel</button>
              </div>
            </div>
          </form>
        </div>
      )}
      {/* 알림 창 (저장됨 · 실패) */}
      {dialog === "msg" && (
        <div className={styles.dlgBg}>
          <div className={`${w.win} ${styles.dlg}`} role="alertdialog" aria-label="Paint">
            <header className={w.title}><span className={w.titleText}>Paint</span></header>
            <div className={styles.dlgBody}>
              <p className={styles.dlgMsg}>{msg}</p>
              <div className={styles.dlgBtns}><button type="button" className={w.btn} autoFocus onClick={() => setDialog(null)}>OK</button></div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
