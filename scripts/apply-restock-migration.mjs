import "dotenv/config";
import { readFile } from "node:fs/promises";
import pg from "pg";

async function main() {
  // Preview builds must never mutate the production database. Vercel sets
  // VERCEL_ENV=production only for the deployment promoted to the live site.
  if (process.env.VERCEL !== "1" || process.env.VERCEL_ENV !== "production") return;

  const connectionString =
    process.env.POSTGRES_PRISMA_URL ??
    process.env.POSTGRES_URL_NON_POOLING ??
    process.env.POSTGRES_URL ??
    process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Production database connection is not configured");

  const connectionUrl = new URL(connectionString);
  connectionUrl.searchParams.delete("sslmode");
  connectionUrl.searchParams.delete("uselibpqcompat");
  const client = new pg.Client({ connectionString: connectionUrl.toString(), ssl: { rejectUnauthorized: false } });
  await client.connect();
  try {
    await client.query("SELECT pg_advisory_lock($1)", [817_202_609]);
    const existing = await client.query(
      `SELECT to_regclass('public."RestockSubscription"') IS NOT NULL AS exists`
    );
    if (!existing.rows[0]?.exists) {
      const sql = await readFile(
        new URL("../prisma/migrations/20260902010000_restock_notifications/migration.sql", import.meta.url),
        "utf8"
      );
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }

    const classroom = await client.query(
      `SELECT to_regclass('public."ClassroomDocument"') IS NOT NULL AS exists`
    );
    if (!classroom.rows[0]?.exists) {
      const sql = await readFile(
        new URL("../prisma/migrations/20260907010000_classroom_documents/migration.sql", import.meta.url),
        "utf8"
      );
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
    // Additive change: existing accounts remain unset until the affiliate saves
    // their preferred address. Never assume the login email is the payout email.
    const payoutEmailSql = await readFile(
      new URL("../prisma/migrations/20261009000500_affiliate_payout_email/migration.sql", import.meta.url),
      "utf8"
    );
    await client.query(payoutEmailSql);
    const payoutEmailColumn = await client.query(
      `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'AffiliateAccount' AND column_name = 'payoutEmail'`
    );
    if (payoutEmailColumn.rowCount !== 1) throw new Error("Affiliate payout email column verification failed");
    console.log("Affiliate payout email column verified");
    const bulkCheckoutSql = await readFile(new URL("../prisma/migrations/20261017150000_bulk_checkout_approval/migration.sql", import.meta.url), "utf8");
    await client.query(bulkCheckoutSql);
    console.log("Bulk checkout approval schema verified");
    // Checkout validates gift cards before affiliate codes. Keep the production
    // schema aligned with Prisma so that lookup can complete for every code.
    await client.query('ALTER TABLE "DiscountCode" ADD COLUMN IF NOT EXISTS "isGiftCard" BOOLEAN NOT NULL DEFAULT FALSE');
    const giftCardColumn = await client.query(
      `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'DiscountCode' AND column_name = 'isGiftCard'`
    );
    if (giftCardColumn.rowCount !== 1) throw new Error("Gift card column verification failed");
    console.log("Checkout gift card schema verified");
    // Repair the previously issued gift card only when no order has used it.
    // Record a successful check so later builds cannot recreate a retired card.
    async function repairOviBluesGiftCard() {
      const code = "OVIBLUES100";
      const marker = "gift_card_oviblues100_repair_20261216";
      await client.query("BEGIN");
      try {
        const done = await client.query('SELECT 1 FROM "SiteSetting" WHERE key = $1', [marker]);
        if (done.rowCount) {
          await client.query("COMMIT");
          return;
        }
        const orders = await client.query(
          'SELECT EXISTS (SELECT 1 FROM "Order" WHERE upper(trim("discountCode")) = $1) AS used',
          [code]
        );
        const card = await client.query(
          `SELECT type::text AS type, value, "maxUses", "usedCount", active,
            ("startsAt" IS NULL OR "startsAt" <= now()) AND
            ("expiresAt" IS NULL OR "expiresAt" >= now()) AS dates_valid
            FROM "DiscountCode" WHERE code = $1 FOR UPDATE`,
          [code]
        );
        const row = card.rows[0];
        if (orders.rows[0].used || (row && (
          row.type !== "FIXED" || row.value !== 100 || row.maxUses !== 1 ||
          row.usedCount !== 0 || !row.active || !row.dates_valid
        ))) {
          await client.query("ROLLBACK");
          console.log("OVIBLUES100 requires manual review; no redemption state changed");
          return;
        }
        if (row) {
          await client.query('UPDATE "DiscountCode" SET "isGiftCard" = true, "updatedAt" = now() WHERE code = $1', [code]);
        } else {
          await client.query(
            `INSERT INTO "DiscountCode" (id, code, type, value, "maxUses", "usedCount", active, "isGiftCard", "createdAt", "updatedAt")
              VALUES (md5(random()::text || clock_timestamp()::text), $1, 'FIXED', 100, 1, 0, true, true, now(), now())`,
            [code]
          );
        }
        await client.query(
          `INSERT INTO "SiteSetting" (id, key, value, "updatedAt")
            VALUES (md5(random()::text || clock_timestamp()::text), $1, 'completed', now())`,
          [marker]
        );
        await client.query("COMMIT");
        console.log("OVIBLUES100 verified unused and available as a gift card");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
    await repairOviBluesGiftCard();
    // Repair the previously issued gift card only when no order has used it.
    // Record a successful check so later builds cannot recreate a retired card.
    async function repairOviKbsGiftCard() {
      const code = "OVIKBS100";
      const marker = "gift_card_ovikbs100_repair_20261216";
      await client.query("BEGIN");
      try {
        const done = await client.query('SELECT 1 FROM "SiteSetting" WHERE key = $1', [marker]);
        if (done.rowCount) {
          await client.query("COMMIT");
          return;
        }
        const orders = await client.query(
          'SELECT EXISTS (SELECT 1 FROM "Order" WHERE upper(trim("discountCode")) = $1) AS used',
          [code]
        );
        const card = await client.query(
          `SELECT type::text AS type, value, "maxUses", "usedCount", active,
            ("startsAt" IS NULL OR "startsAt" <= now()) AND
            ("expiresAt" IS NULL OR "expiresAt" >= now()) AS dates_valid
            FROM "DiscountCode" WHERE code = $1 FOR UPDATE`,
          [code]
        );
        const row = card.rows[0];
        if (orders.rows[0].used || (row && (
          row.type !== "FIXED" || row.value !== 100 || row.maxUses !== 1 ||
          row.usedCount !== 0 || !row.active || !row.dates_valid
        ))) {
          await client.query("ROLLBACK");
          console.log("OVIKBS100 requires manual review; no redemption state changed");
          return;
        }
        if (row) {
          await client.query('UPDATE "DiscountCode" SET "isGiftCard" = true, "updatedAt" = now() WHERE code = $1', [code]);
        } else {
          await client.query(
            `INSERT INTO "DiscountCode" (id, code, type, value, "maxUses", "usedCount", active, "isGiftCard", "createdAt", "updatedAt")
              VALUES (md5(random()::text || clock_timestamp()::text), $1, 'FIXED', 100, 1, 0, true, true, now(), now())`,
            [code]
          );
        }
        await client.query(
          `INSERT INTO "SiteSetting" (id, key, value, "updatedAt")
            VALUES (md5(random()::text || clock_timestamp()::text), $1, 'completed', now())`,
          [marker]
        );
        await client.query("COMMIT");
        console.log("OVIKBS100 verified unused and available as a gift card");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
    await repairOviKbsGiftCard();
    await client.query('ALTER TABLE "ProductVariant" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3)');
    console.log("Inventory row deletion schema verified");
  } finally {
    await client.query("SELECT pg_advisory_unlock($1)", [817_202_609]).catch(() => undefined);
    await client.end();
  }
}

main().catch((error) => {
  console.error("Restock migration failed", error);
  process.exit(1);
});
