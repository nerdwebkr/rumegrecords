import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// OpenNext = Next.js를 Cloudflare Workers에서 돌게 변환해주는 어댑터
export default defineCloudflareConfig({
  // 2026-11-14 속도 개선: 빌드 때 미리 만들어 둔 페이지(/main 등)를 그대로 꺼내 줌
  // 전엔 저장 칸이 없어서 손님이 올 때마다 서버가 페이지를 처음부터 다시 그렸음 (1~2초)
  // 루멕 페이지는 내용이 배포할 때만 바뀌니까 이걸로 충분 (사진·방명록 API는 원래대로 매번 DB에서 읽음)
  incrementalCache: staticAssetsIncrementalCache,
  // 저장된 페이지가 있으면 Next.js 를 깨우기 전에 바로 돌려줌 (더 빠름)
  enableCacheInterception: true,
});
