import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";

// ── DELETE /api/guestbook/:id : 글 삭제 (사장님만) ──
// 요청 헤더 X-Admin-Key 가 환경변수 ADMIN_KEY 와 같아야 함
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (req.headers.get("x-admin-key") !== process.env.ADMIN_KEY)
    return NextResponse.json({ success: false, message: "권한 없음" }, { status: 403 });

  const { id } = await params; // Next 15+ 부터 params는 Promise
  const db = supabaseServer();
  const { error } = await db.from("guestbook").delete().eq("id", Number(id));

  if (error) return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });
  return NextResponse.json({ success: true });
}
