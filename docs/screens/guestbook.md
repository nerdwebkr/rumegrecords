# 방명록 (화면에서 뺌, 코드·API 는 유지)

- 화면 = `components/Guestbook.tsx`(방명록 UI)

- `app/api/guestbook/route.ts` (GET, POST), `app/api/guestbook/[id]/route.ts` (DELETE).
- `supabase/schema.sql` — guestbook 테이블 (id, name, message, ip, created_at) + RLS on.

- 회원가입 없음. 이름 20자 + 한마디 200자.
- 같은 IP 1분 1개 — DB에서 확인 (Workers는 메모리가 요청마다 초기화될 수 있어서 Map 안 씀). IP는 `cf-connecting-ip` 헤더.
- 삭제는 사장님만: 제목 3번 클릭 → 비번 prompt → localStorage(`rumegAdmin`) → 글마다 ✕ → DELETE 요청 헤더 `X-Admin-Key`.
- React가 텍스트 자동 이스케이프 → XSS 안전.

옛 방식·해 봤다가 뺀 것 = `docs/history.md`
