import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";

// ── DELETE /api/visitors/:id : visitors 폴더에서 카메라 사진 지우기 (표 + 파일 같이) ──
// 사장님: 헤더 X-Admin-Key 가 ADMIN_KEY 와 같으면 아무 사진이나 (이상한 사진 = 이 주소 또는 Supabase 대시보드)
// 찍은 사람: 헤더 X-Owner-Token 이 저장할 때 받은 비밀 번호표와 같으면 그 사진만 (2026-12-04 사장님 "사진 도감처럼 직접 지울 수 있게")
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const isAdmin = !!process.env.ADMIN_KEY && req.headers.get("x-admin-key") === process.env.ADMIN_KEY;
  const token = req.headers.get("x-owner-token");
  if (!isAdmin && !token)
    return NextResponse.json({ success: false, message: "권한 없음" }, { status: 403 });
  const { id } = await params; // Next 15+ 부터 params는 Promise
  const db = supabaseServer();
  // 사장님이 아니면 번호표까지 맞아야 지워짐
  let q = db.from("visitor_photos").delete().eq("id", Number(id));
  if (!isAdmin) q = q.eq("owner_token", token!);
  const { data, error } = await q.select("path");
  if (error) return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });
  if (!isAdmin && data.length === 0) // 번호표가 안 맞음 (내 사진 아님) 또는 이미 지워짐
    return NextResponse.json({ success: false, message: "지울 수 없어요" }, { status: 403 });
  if (data.length) await db.storage.from("visitors").remove(data.map((d) => d.path));
  return NextResponse.json({ success: true });
}
