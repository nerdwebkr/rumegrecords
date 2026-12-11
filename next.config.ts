import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // 같은 와이파이의 휴대폰에서 개발 서버를 볼 수 있게 (2026-11-25 사장님 "폰으로 보려면 매번 배포해야 해서 불편"). 개발할 때만 쓰이고 배포엔 영향 없음
  // 폰 주소 = http://컴퓨터IP:3000/main (지금 IP 는 npm run dev 했을 때 나오는 Network 주소)
  allowedDevOrigins: ["192.168.*.*", "172.*.*.*", "10.*.*.*"], // 공유기가 나눠 주는 주소들 (와이파이가 바뀌어도 되게)
  experimental: {
    // CSS 나눠 받기 (2026-11-20 속도 개선): 기본값은 모든 화면 CSS를 한 파일로 합쳐서 라운지 열 때 신문·LP장·메뉴 CSS(64KB)까지 받았음
    // "graph" = 화면을 열 때 그 화면 CSS만 받게 (Turbopack 전용)
    cssChunking: "graph",
    // 첫 화면 CSS를 페이지 글(HTML)에 같이 넣어 보내기 (2026-12-11 "휴대폰 랜딩이 느려"): 전엔 HTML 받고 → CSS 파일을 또 받으러 다녀와야(미국 서버까지 왕복 0.15~0.3초) 화면이 그려졌음
    // 누를 때 열리는 화면들 CSS 는 그대로 따로 받음. npm run dev 에선 안 켜지고 배포판에서만
    inlineCss: true,
  },
};

// 로컬 `next dev` 에서도 Cloudflare 환경변수/바인딩을 흉내내줌
initOpenNextCloudflareForDev();

export default nextConfig;
