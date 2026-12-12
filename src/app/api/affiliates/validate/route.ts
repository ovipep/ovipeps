import { NextResponse } from "next/server";
import { resolveActiveAffiliate } from "@/lib/affiliate";
import { resolveActiveGiftCard } from "@/lib/gift-cards";
import { AFFILIATE_CUSTOMER_DISCOUNT_RATE } from "@/lib/affiliate-program";

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  const giftCard = await resolveActiveGiftCard(code);
  if (giftCard) {
    return NextResponse.json({
      valid: true,
      kind: "GIFT_CARD",
      code: giftCard.code,
      amount: giftCard.value,
    });
  }

  const affiliate = await resolveActiveAffiliate(code);

  if (!affiliate) {
    return NextResponse.json(
      { valid: false, error: "Affiliate code not found or inactive." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    valid: true,
    valid: true,
    kind: "AFFILIATE",
    code: affiliate.code,
    discountRate: AFFILIATE_CUSTOMER_DISCOUNT_RATE,
  });
}
