import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveActiveGiftCard } from "@/lib/gift-cards";

const schema = z.object({ code: z.string().trim().min(1).max(100) });
const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ valid: false }, { status: 400, headers });
  }
  try {
    const giftCard = await resolveActiveGiftCard(parsed.data.code);
    if (!giftCard) {
      return NextResponse.json({ valid: false }, { status: 404, headers });
    }
    return NextResponse.json({ valid: true, amount: giftCard.value }, { headers });
  } catch (error) {
    console.error("Gift card validation failed", error);
    return NextResponse.json({ valid: false }, { status: 503, headers });
  }
}
