"use client";

// ── 오버레이 공용 틀 ──
// open이 false면 아무것도 안 그림. 어두운 배경 클릭하면 onClose 호출
export default function Overlay({
  open, onClose, children, maxWidth,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: number;
}) {
  if (!open) return null;

  return (
    <div
      className="overlay-bg"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} // 박스 안 클릭은 무시
    >
      <div className="overlay-box" style={maxWidth ? { maxWidth } : undefined}>
        <button className="close-btn" onClick={onClose}>✕</button>
        {children}
      </div>
    </div>
  );
}
