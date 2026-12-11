import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";

const BUCKET = "photos";       // Supabase Storage 버킷 이름
const MAX_BYTES = 500 * 1024;  // 사진 한 장 최대 500KB (브라우저에서 작게 줄여서 보내니 보통 100KB 안팎)

// ── GET /api/photos : 도감에 등록된 사진 전부 (도감 번호순) ──
export async function GET() {
  const db = supabaseServer();
  const { data, error } = await db
    .from("photos")
    .select("id, path, message, slot, created_at") // ip·번호표는 안 내려보냄
    .not("slot", "is", null)
    .order("slot", { ascending: true });

  if (error) return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });

  // 파일 이름 → 누구나 볼 수 있는 사진 주소로 바꿔서 보냄
  const photos = data.map((p) => ({
    id: p.id,
    message: p.message,
    slot: p.slot,
    created_at: p.created_at,
    url: db.storage.from(BUCKET).getPublicUrl(p.path).data.publicUrl,
  }));
  return NextResponse.json({ success: true, photos });
}

// ── POST /api/photos : 도감에 등록 (폼: image = jpg 파일) ──
// slot 을 같이 보내면 그 번호에 (도감 빈 칸의 + , 2026-11-28), 없으면 서버가 "가장 앞의 빈 번호"를 골라 넣음. 들어간 번호(slot)를 돌려줌
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const image = form?.get("image");
  const message = String(form?.get("message") ?? "").trim();
  const want = form?.get("slot") ? Number(form.get("slot")) : null; // 고른 도감 번호
  if (want !== null && !(Number.isInteger(want) && want >= 1 && want <= 9999))
    return NextResponse.json({ success: false, message: "도감 번호가 잘못됐어요" }, { status: 400 });

  if (!(image instanceof File))
    return NextResponse.json({ success: false, message: "사진이 없어요" }, { status: 400 });
  if (message.length > 20)
    return NextResponse.json({ success: false, message: "한마디는 20자까지 가능해요" }, { status: 400 });
  if (image.size > MAX_BYTES)
    return NextResponse.json({ success: false, message: "사진이 너무 커요" }, { status: 400 });

  // 진짜 jpg인지 파일 맨 앞 3바이트로 확인 (이름·종류만 바꾼 다른 파일 막기)
  const bytes = new Uint8Array(await image.arrayBuffer());
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff)
    return NextResponse.json({ success: false, message: "jpg 사진만 올릴 수 있어요" }, { status: 400 });

  // Cloudflare가 넣어주는 실제 방문자 IP (로컬에선 없으니 'local')
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";

  const db = supabaseServer();

  // 스팸 방지: 같은 IP가 1분 안에 올린 사진이 있으면 거부 (방명록과 같은 방식)
  const since = new Date(Date.now() - 60_000).toISOString();
  const { count } = await db
    .from("photos")
    .select("id", { count: "exact", head: true })
    .eq("ip", ip)
    .gte("created_at", since);
  if (count && count > 0)
    return NextResponse.json({ success: false, message: "잠시 후에 다시 올려주세요 ☕" }, { status: 429 });

  // 1) 사진 파일 저장 (이름 겹치지 않게 시간 + 랜덤)
  const path = `${Date.now()}-${crypto.randomUUID()}.jpg`;
  const up = await db.storage.from(BUCKET).upload(path, bytes, { contentType: "image/jpeg" });
  if (up.error) return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });

  // 2) 표에 기록 (가장 앞의 빈 도감 번호로). 찍은 사람만 지울 수 있게 비밀 번호표도 같이 저장
  //    두 사람이 동시에 같은 번호를 잡으면 DB가 막아줌(unique) → 번호 다시 골라서 최대 3번 시도
  const token = crypto.randomUUID();
  for (let attempt = 0; attempt < 3; attempt++) {
    const slot = want ?? (await firstEmptySlot(db));
    if (slot === null) break;
    const { data, error } = await db
      .from("photos")
      .insert({ path, message: message || null, ip, owner_token: token, slot })
      .select("id")
      .single();
    if (!error) return NextResponse.json({ success: true, id: data.id, token, slot });
    if (error.code === "23505" && want !== null) { // 고른 번호에 그 사이 다른 사진이 들어감
      await db.storage.from(BUCKET).remove([path]);
      return NextResponse.json({ success: false, message: "방금 다른 분이 이 번호에 등록했어요. 다른 빈 칸을 골라 주세요" }, { status: 409 });
    }
    if (error.code !== "23505") break; // 23505 = 번호 겹침. 그 외 오류면 그만
  }

  // 실패하면 방금 올린 파일도 지움 (주인 없는 파일 안 남게)
  await db.storage.from(BUCKET).remove([path]);
  return NextResponse.json({ success: false, message: "서버 오류" }, { status: 500 });
}

// 가장 앞의 빈 도감 번호 찾기 (1, 2, 3… 중 아직 아무도 안 쓴 첫 번호)
async function firstEmptySlot(db: ReturnType<typeof supabaseServer>): Promise<number | null> {
  const { data, error } = await db.from("photos").select("slot").not("slot", "is", null).order("slot");
  if (error) return null;
  let n = 1;
  for (const { slot } of data) {
    if (slot > n) break;   // n번이 비어 있음
    if (slot === n) n++;
  }
  return n;
}
