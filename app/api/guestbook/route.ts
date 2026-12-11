import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";

// ── GET /api/guestbook : 최근 글 30개 (최신순) ──
export async function GET() {
  const db = supabaseServer();
  const { data, error } = await db
    .from("guestbook")
    .select("id, name, message, created_at") // ip는 안 내려보냄
    .order("id", { ascending: false })
    .limit(30);

  if (error) return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });
  return NextResponse.json({ success: true, entries: data });
}

// ── POST /api/guestbook : 글 남기기 ──
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();
  const message = String(body.message ?? "").trim();

  if (!name || !message)
    return NextResponse.json({ success: false, message: "이름과 한마디를 적어주세요" }, { status: 400 });
  if (name.length > 20 || message.length > 200)
    return NextResponse.json({ success: false, message: "이름 20자, 한마디 200자까지 가능해요" }, { status: 400 });

  // Cloudflare가 넣어주는 실제 방문자 IP (로컬에선 없으니 'local')
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";

  const db = supabaseServer();

  // 스팸 방지: 같은 IP가 1분 안에 쓴 글이 있으면 거부
  // (서버 메모리 대신 DB로 확인 — Cloudflare Workers는 요청마다 메모리가 초기화될 수 있어서)
  const since = new Date(Date.now() - 60_000).toISOString();
  const { count } = await db
    .from("guestbook")
    .select("id", { count: "exact", head: true })
    .eq("ip", ip)
    .gte("created_at", since);
  if (count && count > 0)
    return NextResponse.json({ success: false, message: "잠시 후에 다시 남겨주세요 ☕" }, { status: 429 });

  const { error } = await db.from("guestbook").insert({ name, message, ip });
  if (error) return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });
  return NextResponse.json({ success: true });
}
