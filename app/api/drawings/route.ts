import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";

// ── 사진첩 그림판 그림 (2026-12-04 사장님 "그림 저장 → 그림 폴더, 모두 공유") ──
// 사진 도감(app/api/photos)과 같은 방식: 파일 = Storage 'drawings' 버킷(public), 표 = drawings (supabase/schema.sql)
const BUCKET = "drawings";
const MAX_BYTES = 800 * 1024; // 그림 한 장 최대 800KB (도화지 = 그림판 창 크기, 보통 10~100KB · 스프레이 많이 쓰면 더 큼)

// ── GET /api/drawings : 그림 폴더에 보일 그림들 (새로 그린 것부터, 최대 200장) ──
export async function GET() {
  const db = supabaseServer();
  const { data, error } = await db
    .from("drawings")
    .select("id, path, name, created_at") // ip 는 안 내려보냄
    .order("id", { ascending: false })
    .limit(200);
  if (error) return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });

  // 파일 이름 → 누구나 볼 수 있는 그림 주소로 바꿔서 보냄
  const drawings = data.map((d) => ({
    id: d.id,
    name: d.name,
    created_at: d.created_at,
    url: db.storage.from(BUCKET).getPublicUrl(d.path).data.publicUrl,
  }));
  return NextResponse.json({ success: true, drawings });
}

// ── POST /api/drawings : 그림 저장 (폼: image = png 파일, name = 그림 이름) ──
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const image = form?.get("image");
  const name = String(form?.get("name") ?? "").trim();

  if (!(image instanceof File))
    return NextResponse.json({ success: false, message: "그림이 없어요" }, { status: 400 });
  if (!name || name.length > 20)
    return NextResponse.json({ success: false, message: "이름은 1~20자로 적어 주세요" }, { status: 400 });
  if (image.size > MAX_BYTES)
    return NextResponse.json({ success: false, message: "그림이 너무 커요" }, { status: 400 });

  // 진짜 png 인지 파일 맨 앞 4바이트로 확인 (이름·종류만 바꾼 다른 파일 막기)
  const bytes = new Uint8Array(await image.arrayBuffer());
  if (bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47)
    return NextResponse.json({ success: false, message: "png 그림만 저장할 수 있어요" }, { status: 400 });

  // Cloudflare가 넣어주는 실제 방문자 IP (로컬에선 없으니 'local')
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const db = supabaseServer();

  // 도배 방지: 같은 IP가 30초 안에 저장한 그림이 있으면 거부
  const since = new Date(Date.now() - 30_000).toISOString();
  const { count } = await db
    .from("drawings")
    .select("id", { count: "exact", head: true })
    .eq("ip", ip)
    .gte("created_at", since);
  if (count && count > 0)
    return NextResponse.json({ success: false, message: "잠시 후에 다시 저장해 주세요" }, { status: 429 });

  // 1) 그림 파일 저장 (이름 겹치지 않게 시간 + 랜덤)
  const path = `${Date.now()}-${crypto.randomUUID()}.png`;
  const up = await db.storage.from(BUCKET).upload(path, bytes, { contentType: "image/png" });
  if (up.error) return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });

  // 2) 표에 기록. 실패하면 방금 올린 파일도 지움 (주인 없는 파일 안 남게)
  // owner_token = 저장한 사람만 아는 비밀 번호표 (그 브라우저가 기억했다가 직접 지울 때 보냄, 사진 도감과 같은 방식)
  const token = crypto.randomUUID();
  const { data, error } = await db.from("drawings").insert({ path, name, ip, owner_token: token }).select("id").single();
  if (error) {
    await db.storage.from(BUCKET).remove([path]);
    return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });
  }
  return NextResponse.json({ success: true, id: data.id, token });
}
