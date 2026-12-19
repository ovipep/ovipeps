import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { createPasswordResetToken } from "@/lib/password-reset";
import { buildEmailTemplate, sendEmail } from "@/lib/emails";
import { getOrMigrateOwnerAdmin, OWNER_EMAIL } from "@/lib/owner-account";

export async function POST(request: Request) {
  const parsed = z.object({ email: z.string().trim().email().max(254) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  const email = parsed.data.email.toLowerCase();
  try {
    const matches = email === OWNER_EMAIL
      ? []
      : await db.user.findMany({ where: { email: { equals: email, mode: "insensitive" } }, take: 2 });
    const user = email === OWNER_EMAIL
      ? await getOrMigrateOwnerAdmin()
      : matches.length === 1 ? matches[0] : null;
    if (!user) {
      console.info("Password reset: account unavailable", { ambiguous: matches.length > 1 });
      return NextResponse.json({ success: true });
    }
    // Preserve the stored email in the signed token so the reset lookup uses the exact key.
    const token = createPasswordResetToken(user.email, user.passwordHash ?? "");
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.ovipeps.ca";
    const result = await sendEmail(
      email,
      await buildEmailTemplate("password_reset", {
        name: user.firstName ?? "there",
        resetUrl: `${baseUrl}/account/reset-password?token=${encodeURIComponent(token)}`,
      })
    );
    if (!result.success) {
      console.error("Password reset: email provider rejected request");
      return NextResponse.json({ error: "Unable to send the reset email. Please try again." }, { status: 503 });
    }
    console.info("Password reset: email accepted", { emailId: result.id });
    return NextResponse.json({ success: true });
  } catch {
    console.error("Password reset: request failed");
    return NextResponse.json({ error: "Unable to send the reset email. Please try again." }, { status: 503 });
  }
}
