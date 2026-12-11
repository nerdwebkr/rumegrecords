import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";

// ── PATCH /api/photos/:id : 사진을 다른 도감 번호로 옮기기 (사장님만, 2026-11-29) ──
// 몸통 { slot: 옮길 번호 }. 그 번호에 다른 사진이 있으면 서로 자리를 바꿈
// 번호는 겹칠 수 없어서(unique) 옮기는 사진을 잠깐 번호 없음(null = 도감에 안 보임)으로 뺐다가 넣음
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!process.env.ADMIN_KEY || req.headers.get("x-admin-key") !== process.env.ADMIN_KEY)
    return NextResponse.json({ success: false, message: "권한 없음" }, { status: 403 });
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const to = Number(body?.slot);
  if (!(Number.isInteger(to) && to >= 1 && to <= 9999))
    return NextResponse.json({ success: false, message: "도감 번호가 잘못됐어요" }, { status: 400 });

  const db = supabaseServer();
  const { data: me } = await db.from("photos").select("id, slot").eq("id", Number(id)).single();
  if (!me) return NextResponse.json({ success: false, message: "없는 사진이에요" }, { status: 404 });
  if (me.slot === to) return NextResponse.json({ success: true, slot: to });
  const { data: other } = await db.from("photos").select("id").eq("slot", to).maybeSingle(); // 그 번호에 이미 있는 사진

  const set = (pid: number, slot: number | null) => db.from("photos").update({ slot }).eq("id", pid);
  if ((await set(me.id, null)).error) return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });
  if (other && (await set(other.id, me.slot)).error) { await set(me.id, me.slot); return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 }); }
  if ((await set(me.id, to)).error) { // 실패하면 원래대로
    if (other) await set(other.id, to);
    await set(me.id, me.slot);
    return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });
  }
  return NextResponse.json({ success: true, slot: to, swapped: other ? me.slot : null });
}

// ── DELETE /api/photos/:id : 벽에서 사진 떼기 ──
// 사장님: 요청 헤더 X-Admin-Key 가 환경변수 ADMIN_KEY 와 같으면 아무 사진이나
// 찍은 사람: 요청 헤더 X-Owner-Token 이 올릴 때 받은 비밀 번호표와 같으면 그 사진만
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const isAdmin = !!process.env.ADMIN_KEY && req.headers.get("x-admin-key") === process.env.ADMIN_KEY;
  const token = req.headers.get("x-owner-token");
  if (!isAdmin && !token)
    return NextResponse.json({ success: false, message: "권한 없음" }, { status: 403 });

  const { id } = await params; // Next 15+ 부터 params는 Promise
  const db = supabaseServer();

  // 표에서 지우면서 파일 이름을 받아옴. 사장님이 아니면 번호표까지 맞아야 지워짐
  let q = db.from("photos").delete().eq("id", Number(id));
  if (!isAdmin) q = q.eq("owner_token", token!);
  const { data, error } = await q.select("path");
  if (error) return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });
  if (!isAdmin && data.length === 0) // 번호표가 안 맞음 (내 사진 아님)
    return NextResponse.json({ success: false, message: "권한 없음" }, { status: 403 });

  // 저장소의 사진 파일도 같이 지움
  if (data.length) await db.storage.from("photos").remove(data.map((p) => p.path));
  return NextResponse.json({ success: true });
}
