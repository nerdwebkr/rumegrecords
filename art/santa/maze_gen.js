// 산타 게임 코인 미로 만들기 (2026-11-27). 쓰는 법: node art/santa/maze_gen.js 모양번호 가로 세로 (예: 3 15 15) → 나온 줄들을 components/santaMaze.ts MAP 에 붙여 넣기 (모양번호를 바꾸면 다른 모양, 가로·세로는 홀수)
// 15×21 미로 만들기: 홀수 칸 = 방, 그 사이 = 벽. 먼저 길이 하나뿐인 미로 → 막다른 곳을 뚫어 고리로 → 벽 조금 더 뚫기
const seedArg = +process.argv[2] || 7, W = +process.argv[3] || 15, H = +process.argv[4] || 21;
let seed = seedArg; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const g = Array.from({ length: H }, () => Array(W).fill("#"));
const rooms = []; for (let r = 1; r < H; r += 2) for (let c = 1; c < W; c += 2) { g[r][c] = "."; rooms.push([r, c]); }
const D = [[0, 2], [0, -2], [2, 0], [-2, 0]];
const inside = (r, c) => r > 0 && r < H - 1 && c > 0 && c < W - 1;
// 1) 길이 하나뿐인 미로 (깊이 우선)
const seen = new Set(["1,1"]), stack = [[1, 1]];
while (stack.length) {
  const [r, c] = stack[stack.length - 1];
  const nb = D.map(([a, b]) => [r + a, c + b]).filter(([y, x]) => inside(y, x) && !seen.has(y + "," + x));
  if (!nb.length) { stack.pop(); continue; }
  const [y, x] = nb[Math.floor(rnd() * nb.length)];
  g[(r + y) / 2][(c + x) / 2] = "."; seen.add(y + "," + x); stack.push([y, x]);
}
// 2) 막다른 곳 없애기: 길이 하나뿐인 방은 다른 방 쪽 벽을 뚫음
const open = (r, c) => g[r] && g[r][c] && g[r][c] !== "#";
const deg = (r, c) => [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([a, b]) => open(r + a, c + b)).length;
for (const [r, c] of rooms) {
  if (deg(r, c) >= 2) continue;
  const walls = D.map(([a, b]) => [r + a / 2, c + b / 2, r + a, c + b]).filter(([wr, wc, y, x]) => inside(y, x) && g[wr][wc] === "#");
  walls.sort((p, q) => deg(q[2], q[3]) === 1 ? 1 : -1 + rnd() * 0); // 막다른 이웃 먼저
  const pick = walls.find(([, , y, x]) => deg(y, x) === 1) || walls[Math.floor(rnd() * walls.length)];
  if (pick) g[pick[0]][pick[1]] = ".";
}
// 3) 벽 몇 개 더 뚫어 갈림길 늘리기
for (let i = 0; i < 9; i++) {
  const r = 1 + Math.floor(rnd() * (H - 2)), c = 1 + Math.floor(rnd() * (W - 2));
  if (g[r][c] === "#" && ((r % 2 === 1 && c % 2 === 0) || (r % 2 === 0 && c % 2 === 1))) g[r][c] = ".";
}
// 자리: 직원 네 귀퉁이, 손님 아래 가운데, 출구 맨 아래 가운데, 터널 = 가운데 줄 양 끝
g[1][1] = "1"; g[1][W - 2] = "2"; g[H - 2][1] = "3"; g[H - 2][W - 2] = "4";
const mid = (n) => (Math.floor(n / 2) % 2 ? Math.floor(n / 2) : Math.floor(n / 2) - 1); // 가운데에 가까운 홀수 줄·칸
g[H - 4][mid(W)] = "P"; g[H - 1][mid(W)] = "E"; g[mid(H)][0] = "."; g[mid(H)][W - 1] = ".";
console.log(JSON.stringify(g.map((row) => row.join(""))));
