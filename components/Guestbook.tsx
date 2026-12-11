"use client";

import { useEffect, useState } from "react";

type Entry = { id: number; name: string; message: string; created_at: string };

const ADMIN_STORAGE = "rumegAdmin"; // 관리자 비번을 저장하는 localStorage 키

// ── 방명록 오버레이 내용 ──
export default function Guestbook() {
  const [entries, setEntries] = useState<Entry[]>([]); // 글 목록
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [admin, setAdmin] = useState(false);            // 관리자 모드 여부
  const [clicks, setClicks] = useState(0);              // 제목 클릭 횟수

  // 처음 열릴 때: 목록 불러오기 + 저장된 관리자 비번 있으면 관리자 모드
  useEffect(() => {
    load();
    setAdmin(!!localStorage.getItem(ADMIN_STORAGE));
  }, []);

  async function load() {
    const res = await fetch("/api/guestbook");
    const data = await res.json();
    setEntries(data.success ? data.entries : []);
  }

  async function post() {
    if (!name.trim() || !msg.trim()) return alert("이름과 한마디를 적어주세요");
    const res = await fetch("/api/guestbook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, message: msg }),
    });
    const data = await res.json();
    if (data.success) { setMsg(""); load(); } // 이름은 남기고 한마디만 비움
    else alert(data.message || "저장 실패");
  }

  // "방명록" 제목 3번 연속 클릭 → 관리자 비번 입력 (손님은 모르는 숨은 입구)
  function titleClick() {
    const n = clicks + 1;
    if (n < 3) return setClicks(n);
    setClicks(0);
    if (admin) { // 이미 관리자면 해제
      localStorage.removeItem(ADMIN_STORAGE); setAdmin(false); alert("관리자 모드 해제"); return;
    }
    const key = prompt("관리자 비밀번호");
    if (key) { localStorage.setItem(ADMIN_STORAGE, key); setAdmin(true); }
  }

  async function remove(id: number) {
    if (!confirm("이 글을 지울까요?")) return;
    const res = await fetch(`/api/guestbook/${id}`, {
      method: "DELETE",
      headers: { "X-Admin-Key": localStorage.getItem(ADMIN_STORAGE) || "" },
    });
    const data = await res.json();
    if (data.success) load();
    else {
      alert(data.message || "삭제 실패");
      if (res.status === 403) { localStorage.removeItem(ADMIN_STORAGE); setAdmin(false); } // 비번 틀리면 해제
    }
  }

  return (
    <>
      <div className="overlay-text">
        <strong onClick={titleClick}>방명록</strong>소파에 앉아 한마디 남겨주세요
      </div>

      <div className="gb-list">
        {entries.length === 0 ? (
          <div className="gb-empty">아직 아무도 안 앉았어요. 첫 손님이 되어주세요 🛋️</div>
        ) : (
          entries.map((e) => (
            // React는 {e.name}처럼 넣으면 자동으로 글자 취급 → 손님이 <태그> 써도 실행 안 됨 (XSS 방지)
            <div className="gb-item" key={e.id}>
              {admin && <button className="gb-del" title="삭제" onClick={() => remove(e.id)}>✕</button>}
              <b>{e.name}</b>{e.message}<small>{e.created_at.slice(0, 10)}</small>
            </div>
          ))
        )}
      </div>

      <div className="gb-form">
        <input maxLength={20} placeholder="이름" value={name} onChange={(e) => setName(e.target.value)} />
        <textarea maxLength={200} placeholder="한마디 (200자까지)" value={msg} onChange={(e) => setMsg(e.target.value)} />
        <button className="gb-btn" onClick={post}>남기기</button>
      </div>
    </>
  );
}
