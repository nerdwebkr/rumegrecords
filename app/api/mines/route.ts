import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase";

// ── 작업대 지뢰 찾기 순위표 (2026-12-04 사장님 "닷지게임처럼 기록 경쟁, 초수 세우고 닉네임 적어서") ──
// 표 mines_scores = 판마다 기록이 다 쌓임 / 보기 mines_best = 단계·닉네임마다 가장 빠른 기록 한 줄 (supabase/schema.sql 맨 아래)
// 순위 = 단계(0 초급 · 1 중급 · 2 고급)마다 따로, 빠를수록 위, 10등까지 + 내 등수. 기록 = 깬 시간 (천분의 1초, ms)
// 닷지 게임 순위(app/api/santa)와 같은 방식 — 다른 점: 작을수록 좋은 기록, 단계별
const TOP = 10;
const MIN_MS = 1000;            // 1초보다 빠른 기록은 말이 안 되니 거부
const MAX_MS = 60 * 60 * 1000;  // 1시간 넘는 기록도 거부
const NAME_MAX = 10;            // 닉네임 글자 수
const LEVELS = 3;

const cleanName = (v: unknown) => String(v ?? "").replace(/\p{C}/gu, "").replace(/\s+/g, " ").trim();
const fail = (message: string, status = 400) => NextResponse.json({ success: false, message }, { status });

// 순위표 + (닉네임을 주면) 그 닉네임의 최고 기록·등수
async function board(level: number, name?: string) {
  const db = supabaseServer();
  const top = await db.from("mines_best").select("name, score_ms").eq("level", level)
    .order("score_ms", { ascending: true }).order("created_at", { ascending: true }).limit(TOP);
  if (top.error) throw top.error;
  let me: { name: string; score: number; rank: number } | null = null;
  if (name) {
    const mine = await db.from("mines_best").select("score_ms").eq("level", level).eq("name", name).maybeSingle();
    if (mine.data) {
      // 등수 = 나보다 빠른 닉네임 수 + 1 (같은 기록은 같은 등수)
      const { count } = await db.from("mines_best").select("name", { count: "exact", head: true }).eq("level", level).lt("score_ms", mine.data.score_ms);
      me = { name, score: mine.data.score_ms, rank: (count ?? 0) + 1 };
    }
  }
  return { success: true, top: (top.data ?? []).map((r) => ({ name: r.name, score: r.score_ms })), me };
}

const asLevel = (v: unknown) => { const n = Number(v); return Number.isInteger(n) && n >= 0 && n < LEVELS ? n : -1; };

// ── GET /api/mines?level=0&name=닉네임 : 그 단계 순위표 (+ 내 등수) ──
export async function GET(req: NextRequest) {
  const level = asLevel(req.nextUrl.searchParams.get("level") ?? 0);
  if (level < 0) return fail("단계가 이상해요");
  try {
    return NextResponse.json(await board(level, cleanName(req.nextUrl.searchParams.get("name")).slice(0, NAME_MAX) || undefined));
  } catch {
    return fail("순위표를 불러오지 못했어요", 500);
  }
}

// ── POST /api/mines : 기록 등록 { level, name, score(ms) } → 등록 후 그 단계 순위표 + 내 등수 ──
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const level = asLevel(body.level);
  const name = cleanName(body.name);
  const score = Number(body.score);

  if (level < 0) return fail("단계가 이상해요");
  if (!name) return fail("닉네임을 적어 주세요");
  if ([...name].length > NAME_MAX) return fail(`닉네임은 ${NAME_MAX}자까지예요`);
  if (!Number.isInteger(score) || score < MIN_MS || score > MAX_MS) return fail("기록이 이상해요");

  // Cloudflare가 넣어주는 실제 방문자 IP (로컬에선 없으니 'local') — 화면엔 안 나감
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";

  try {
    const db = supabaseServer();
    // 도배 방지: 같은 IP 가 3초 안에 또 등록하면 거부
    const since = new Date(Date.now() - 3_000).toISOString();
    const { count } = await db.from("mines_scores").select("id", { count: "exact", head: true }).eq("ip", ip).gte("created_at", since);
    if (count && count > 0) return fail("잠시 후에 다시 등록해 주세요", 429);

    const { error } = await db.from("mines_scores").insert({ level, name, score_ms: score, ip });
    if (error) throw error;
    return NextResponse.json(await board(level, name));
  } catch {
    return fail("등록하지 못했어요. 잠시 후 다시 해 주세요", 500);
  }
}
