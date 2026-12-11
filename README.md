# RUMEG RECORDS

Next.js + Supabase + Cloudflare Workers. 자세한 구조는 `CLAUDE.md`.

## 배포 순서 (처음 한 번)
1. **Supabase**: supabase.com → New project → SQL Editor에 `supabase/schema.sql` 붙여넣고 Run
   → Project Settings → API 에서 `Project URL`, `service_role` 키 복사
2. **로컬 확인**: `cp .env.example .env.local` 후 값 채우기 → `npm install` → `npm run dev`
3. **Cloudflare**: `npx wrangler login` → 아래 3개 등록
   ```
   npx wrangler secret put SUPABASE_URL
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   npx wrangler secret put ADMIN_KEY
   ```
   → `npm run deploy` → `rumeg.<계정>.workers.dev` 주소 나옴
4. **도메인**: Cloudflare 대시보드 → Workers & Pages → rumeg → Settings → Domains & Routes → Add custom domain

## 이후 수정 반영
`git push` 후 `npm run deploy` (또는 Cloudflare에서 GitHub 연동하면 push만으로 자동 배포)
