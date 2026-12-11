import { createClient } from "@supabase/supabase-js";

// ── 서버 전용 Supabase 클라이언트 ──
// SERVICE_ROLE 키는 DB를 전부 만질 수 있는 "마스터 키"라 절대 브라우저로 나가면 안 됨.
// 이 파일은 app/api/ 안(서버)에서만 import 할 것.
export function supabaseServer() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 환경변수가 없습니다");
  return createClient(url, key, { auth: { persistSession: false } }); // 로그인 세션 안 씀
}
