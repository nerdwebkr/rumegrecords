import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";

// ── 바 선물 상자 게임(우주 유영) 순위표 (2026-12-01 사장님 "기록 세우기 + 닉네임 + 다른 사람도 순위") ──
// 표 santa_scores = 판마다 기록이 다 쌓임 / 보기 santa_best = 닉네임마다 가장 좋은 기록 한 줄 (supabase/schema.sql)
// 순위 = 전체 누적, 10등까지 + 내 등수 (사장님 고름). 기록 = 버틴 시간 (천분의 1초, ms)
const TOP = 10;
const MAX_MS = 60 * 60 * 1000; // 1시간 넘는 기록은 말이 안 되니 거부
const NAME_MAX = 10;           // 닉네임 글자 수

// 닉네임 다듬기: 앞뒤 빈칸·줄바꿈 같은 보이지 않는 글자 빼고, 빈칸 여러 개는 하나로
const cleanName = (v: unknown) => String(v ?? "").replace(/\p{C}/gu, "").replace(/\s+/g, " ").trim();

// 순위표 + (닉네임을 주면) 그 닉네임의 최고 기록·등수
async function board(name?: string) {
  const db = supabaseServer();
  const top = await db.from("santa_best").select("name, score_ms").order("score_ms", { ascending: false }).order("created_at", { ascending: true }).limit(TOP);
  if (top.error) throw top.error;
  let me: { name: string; score: number; rank: number } | null = null;
  if (name) {
    const mine = await db.from("santa_best").select("score_ms").eq("name", name).maybeSingle();
    if (mine.data) {
      // 등수 = 나보다 기록이 좋은 닉네임 수 + 1 (같은 기록은 같은 등수)
      const { count } = await db.from("santa_best").select("name", { count: "exact", head: true }).gt("score_ms", mine.data.score_ms);
      me = { name, score: mine.data.score_ms, rank: (count ?? 0) + 1 };
    }
  }
  return { success: true, top: (top.data ?? []).map((r) => ({ name: r.name, score: r.score_ms })), me };
}

// ── GET /api/santa?name=닉네임 : 순위표 (+ 내 등수) ──
export async function GET(req: NextRequest) {
  try {
    return NextResponse.json(await board(cleanName(req.nextUrl.searchParams.get("name")).slice(0, NAME_MAX) || undefined));
  } catch {
    return NextResponse.json({ success: false, message: "순위표를 불러오지 못했어요" }, { status: 500 });
  }
}

// ── POST /api/santa : 기록 등록 { name, score(ms) } → 등록 후 순위표 + 내 등수 ──
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const name = cleanName(body.name);
  const score = Number(body.score);

  if (!name) return NextResponse.json({ success: false, message: "닉네임을 적어 주세요" }, { status: 400 });
  if ([...name].length > NAME_MAX) return NextResponse.json({ success: false, message: `닉네임은 ${NAME_MAX}자까지예요` }, { status: 400 });
  if (!Number.isInteger(score) || score <= 0 || score > MAX_MS) return NextResponse.json({ success: false, message: "기록이 이상해요" }, { status: 400 });

  // Cloudflare가 넣어주는 실제 방문자 IP (로컬에선 없으니 'local') — 화면엔 안 나감
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";

  try {
    const db = supabaseServer();
    // 도배 방지: 같은 IP 가 3초 안에 또 등록하면 거부 (한 판은 아무리 짧아도 몇 초는 걸림)
    const since = new Date(Date.now() - 3_000).toISOString();
    const { count } = await db.from("santa_scores").select("id", { count: "exact", head: true }).eq("ip", ip).gte("created_at", since);
    if (count && count > 0) return NextResponse.json({ success: false, message: "잠시 후에 다시 등록해 주세요" }, { status: 429 });

    const { error } = await db.from("santa_scores").insert({ name, score_ms: score, ip });
    if (error) throw error;
    return NextResponse.json(await board(name));
  } catch {
    return NextResponse.json({ success: false, message: "등록하지 못했어요. 잠시 후 다시 해 주세요" }, { status: 500 });
  }
}
