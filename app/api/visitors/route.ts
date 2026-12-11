import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";

// ── 사진첩 카메라 사진 → "사진 > visitors" 폴더 (2026-12-04 사장님 "카메라로 찍은 사진은 visitors 에 저장") ──
// 그림판 그림(app/api/drawings)과 같은 방식: 파일 = Storage 'visitors' 버킷(public), 표 = visitor_photos (supabase/schema.sql)
const BUCKET = "visitors";
const MAX_BYTES = 600 * 1024; // 사진 한 장 최대 600KB (브라우저에서 960×720 jpg 로 줄여 보내니 보통 100~200KB)

// ── GET /api/visitors : 찍은 사진들 (최근 200장, 찍은 순서대로) ──
export async function GET() {
  const db = supabaseServer();
  const { data, error } = await db
    .from("visitor_photos")
    .select("id, path, created_at") // ip 는 안 내려보냄
    .order("id", { ascending: false })
    .limit(200);
  if (error) return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });

  const photos = data.reverse().map((p) => ({
    id: p.id,
    created_at: p.created_at,
    url: db.storage.from(BUCKET).getPublicUrl(p.path).data.publicUrl,
  }));
  return NextResponse.json({ success: true, photos });
}

// ── POST /api/visitors : 사진 저장 (폼: image = jpg 파일) ──
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const image = form?.get("image");
  if (!(image instanceof File))
    return NextResponse.json({ success: false, message: "사진이 없어요" }, { status: 400 });
  if (image.size > MAX_BYTES)
    return NextResponse.json({ success: false, message: "사진이 너무 커요" }, { status: 400 });

  // 진짜 jpg인지 파일 맨 앞 3바이트로 확인
  const bytes = new Uint8Array(await image.arrayBuffer());
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff)
    return NextResponse.json({ success: false, message: "jpg 사진만 저장할 수 있어요" }, { status: 400 });

  // Cloudflare가 넣어주는 실제 방문자 IP (로컬에선 없으니 'local')
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const db = supabaseServer();

  // 도배 방지: 같은 IP가 30초 안에 저장한 사진이 있으면 거부
  const since = new Date(Date.now() - 30_000).toISOString();
  const { count } = await db
    .from("visitor_photos")
    .select("id", { count: "exact", head: true })
    .eq("ip", ip)
    .gte("created_at", since);
  if (count && count > 0)
    return NextResponse.json({ success: false, message: "잠시 후에 다시 저장해 주세요" }, { status: 429 });

  // 1) 사진 파일 저장 → 2) 표에 기록 (실패하면 파일도 지움)
  const path = `${Date.now()}-${crypto.randomUUID()}.jpg`;
  const up = await db.storage.from(BUCKET).upload(path, bytes, { contentType: "image/jpeg" });
  if (up.error) return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });
  // owner_token = 찍은 사람만 아는 비밀 번호표 (그 브라우저가 기억했다가 직접 지울 때 보냄, 사진 도감과 같은 방식)
  const token = crypto.randomUUID();
  const { data, error } = await db.from("visitor_photos").insert({ path, ip, owner_token: token }).select("id").single();
  if (error) {
    await db.storage.from(BUCKET).remove([path]);
    return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });
  }
  return NextResponse.json({ success: true, id: data.id, token });
}
