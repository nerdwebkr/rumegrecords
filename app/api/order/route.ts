import { NextRequest, NextResponse } from "next/server";
import { PRODUCTS, MAX_QTY, won, soldOut, maxQty } from "@/lib/shop";

// ── POST /api/order : 옷 주문서 → 사장님 이메일로 보내기 (2026-11-18) ──
// 결제는 없음. 손님이 주문서를 쓰면 주문 내용이 메일로 오고, 사장님이 손님에게 연락해서 입금·받는 날을 정함
// 메일 보내기 = Resend (resend.com, 무료 하루 100통). 환경변수 RESEND_API_KEY 필요
//   ⚠ 도메인 연결 전엔 Resend 가입한 이메일로만 보낼 수 있음 → 아래 받는 주소로 Resend 가입하기

const ORDER_EMAIL = "audwls3904@naver.com"; // 주문 메일 받는 주소 (사장님 요청 2026-11-18, 바꾸려면 여기만)
const FROM = "RUMEG 주문 <onboarding@resend.dev>"; // 보내는 주소 (도메인 연결하면 order@도메인 으로 바꿀 수 있음)

type Body = {
  items?: { id?: unknown; size?: unknown; qty?: unknown }[];
  name?: unknown; phone?: unknown; method?: unknown; address?: unknown; memo?: unknown;
  website?: unknown; // 스팸 로봇 걸러내기용 숨은 칸 (사람은 안 보여서 비워 둠)
};

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const fail = (message: string, status = 400) => NextResponse.json({ success: false, message }, { status });

export async function POST(req: NextRequest) {
  const body: Body | null = await req.json().catch(() => null);
  if (!body) return fail("주문 내용을 읽지 못했어요");

  // 숨은 칸이 채워져 있으면 로봇 → 성공한 척만 하고 메일은 안 보냄
  if (str(body.website)) return NextResponse.json({ success: true });

  // 1) 손님 정보 확인
  const name = str(body.name), phone = str(body.phone), address = str(body.address), memo = str(body.memo);
  const method = body.method === "delivery" ? "delivery" : body.method === "pickup" ? "pickup" : "";
  if (!name || name.length > 20) return fail("이름을 20자 안으로 적어 주세요");
  const digits = phone.replace(/[^0-9]/g, "");
  if (digits.length < 9 || digits.length > 12 || !/^[0-9\-\s]+$/.test(phone)) return fail("연락처를 확인해 주세요");
  if (!method) return fail("받는 방법을 골라 주세요");
  if (method === "delivery" && !address) return fail("택배 받을 주소를 적어 주세요");
  if (address.length > 200) return fail("주소가 너무 길어요");
  if (memo.length > 300) return fail("요청사항은 300자까지 가능해요");

  // 2) 카트 확인 + 가격은 서버 목록으로 다시 계산
  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0 || items.length > 20) return fail("카트가 비어 있어요");
  const lines: string[] = [];
  let total = 0;
  const asked: Record<string, number> = {}; // 제품·사이즈별 주문 개수 합 (남은 개수 넘는지 보기)
  for (const it of items) {
    const p = PRODUCTS.find((x) => x.id === it.id);
    const qty = Number(it.qty);
    if (!p || typeof it.size !== "string" || !p.sizes.includes(it.size) || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY)
      return fail("카트에 잘못된 제품이 있어요. 카트를 다시 확인해 주세요");
    if (soldOut(p, it.size)) return fail(`${p.name} ${it.size} 사이즈는 품절이에요. 카트에서 빼 주세요`); // 품절 (2026-12-04)
    const key = `${p.id}/${it.size}`; asked[key] = (asked[key] ?? 0) + qty;
    if (asked[key] > maxQty(p, it.size)) return fail(`${p.name} ${it.size} 사이즈는 ${maxQty(p, it.size)}개 남았어요. 개수를 줄여 주세요`); // 남은 개수까지만 (2026-12-04)
    total += p.price * qty;
    lines.push(`- ${p.name} / ${it.size} / ${qty}개 / ${won(p.price * qty)}`);
  }

  // 3) 메일 내용 (그냥 글자로 보냄 — 손님이 쓴 글이 메일 모양을 바꾸지 못하게)
  const when = new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });
  const text = [
    `루멕 옷 주문이 들어왔어요. (${when})`,
    "",
    "[주문 제품]",
    ...lines,
    `합계: ${won(total)}`,
    "",
    "[손님]",
    `이름: ${name}`,
    `연락처: ${phone}`,
    `받는 방법: ${method === "pickup" ? "매장에서 받기" : "택배"}`,
    ...(method === "delivery" ? [`주소: ${address}`] : []),
    `요청사항: ${memo || "없음"}`,
  ].join("\n");

  // 4) Resend 로 메일 보내기
  const key = process.env.RESEND_API_KEY;
  if (!key) return fail("주문 메일 설정이 아직 안 됐어요. 매장에 직접 문의해 주세요", 500);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM,
      to: [ORDER_EMAIL],
      subject: `[루멕 주문] ${name} · ${won(total)}`,
      text,
    }),
  }).catch(() => null);
  if (!res || !res.ok) return fail("주문을 보내지 못했어요. 잠시 후 다시 해 주세요", 502);

  return NextResponse.json({ success: true });
}
