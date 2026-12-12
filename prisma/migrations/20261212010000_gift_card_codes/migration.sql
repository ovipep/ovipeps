ALTER TABLE "DiscountCode"
  ADD COLUMN IF NOT EXISTS "isGiftCard" BOOLEAN NOT NULL DEFAULT FALSE;

INSERT INTO "DiscountCode" (
  "id",
  "code",
  "type",
  "value",
  "minOrderAmount",
  "maxUses",
  "usedCount",
  "active",
  "startsAt",
  "expiresAt",
  "isGiftCard",
  "createdAt",
  "updatedAt"
)
VALUES
  (
    md5(random()::text || clock_timestamp()::text),
    'OVIBLUES100',
    'FIXED',
    100,
    NULL,
    1,
    0,
    TRUE,
    NULL,
    NULL,
    TRUE,
    NOW(),
    NOW()
  ),
  (
    md5(random()::text || clock_timestamp()::text),
    'OVIKBS100',
    'FIXED',
    100,
    NULL,
    1,
    0,
    TRUE,
    NULL,
    NULL,
    TRUE,
    NOW(),
    NOW()
  )
ON CONFLICT ("code") DO UPDATE
SET
  "type" = 'FIXED',
  "value" = 100,
  "minOrderAmount" = NULL,
  "maxUses" = 1,
  "active" = TRUE,
  "startsAt" = NULL,
  "expiresAt" = NULL,
  "isGiftCard" = TRUE,
  "updatedAt" = NOW()
WHERE "DiscountCode"."usedCount" = 0;

DO $$
BEGIN
  IF (
    SELECT COUNT(*)
    FROM "DiscountCode"
    WHERE "code" IN ('OVIBLUES100', 'OVIKBS100')
      AND "isGiftCard" = TRUE
      AND "type" = 'FIXED'
      AND "value" = 100
      AND "maxUses" = 1
      AND "usedCount" = 0
      AND "active" = TRUE
  ) <> 2 THEN
    RAISE EXCEPTION 'Gift card codes could not be activated safely; check for prior uses';
  END IF;
END;
$$;
