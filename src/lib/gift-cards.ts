import { db } from "@/lib/db";

export async function resolveActiveGiftCard(
  code: string | null | undefined,
  now = new Date()
) {
  const normalizedCode = code?.trim().toUpperCase();
  if (!normalizedCode) return null;

  const giftCard = await db.discountCode.findUnique({
    where: { code: normalizedCode },
  });
  if (
    !giftCard ||
    !giftCard.isGiftCard ||
    !giftCard.active ||
    giftCard.type !== "FIXED" ||
    giftCard.value <= 0 ||
    giftCard.maxUses !== 1 ||
    giftCard.usedCount >= 1 ||
    (giftCard.startsAt && giftCard.startsAt > now) ||
    (giftCard.expiresAt && giftCard.expiresAt < now)
  ) {
    return null;
  }

  return giftCard;
}
