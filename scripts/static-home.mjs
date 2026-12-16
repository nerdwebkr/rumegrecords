// 배포할 때 첫 화면(/) 글을 Cloudflare 파일 칸에도 넣기 (2026-12-17 최적화 "랜딩이 너무 느려")
// 왜: 그 전엔 / 로 들어올 때마다 서버 프로그램(Worker)을 깨워서 글을 꺼내 줬고, 자다 깨면 0.2~0.5초가 더 걸렸음
//   파일 칸에 index.html 이 있으면 Cloudflare 가 프로그램을 안 깨우고 바로 줌
// 랜딩 글은 배포할 때만 바뀌어서 괜찮음. 라운지(/main)는 랜딩에서 부드럽게 넘어갈 때 다른 모양의 글도 달라고 해서 그대로 프로그램이 줌
// package.json deploy · preview 가 빌드 바로 다음에 부름
import { copyFileSync } from "node:fs";
copyFileSync(".next/server/app/index.html", ".open-next/assets/index.html");
console.log("첫 화면 글 → .open-next/assets/index.html");
