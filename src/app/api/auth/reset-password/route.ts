import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { verifyPasswordResetToken } from "@/lib/password-reset";

export async function POST(request: Request) {
  const parsed = z.object({ token: z.string().min(20).max(2048), password: z.string().min(12).max(128) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Use a password of at least 12 characters" }, { status: 400 });
  const invalid = () => NextResponse.json({ error: "This reset link is invalid or expired" }, { status: 400 });
  let email: string | undefined;
  try {
    const payload = JSON.parse(Buffer.from(parsed.data.token.split(".")[0], "base64url").toString());
    if (typeof payload.email === "string") email = payload.email;
  } catch {}
  if (!email) return invalid();
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !verifyPasswordResetToken(parsed.data.token, user.passwordHash ?? "")) return invalid();
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const updated = await db.$transaction(async (tx) => {
    // Compare the old hash to prevent concurrent reuse of a reset link.
    const changed = await tx.user.updateMany({
      where: { id: user.id, passwordHash: user.passwordHash },
      data: { passwordHash, emailVerified: user.emailVerified ?? new Date() },
    });
    if (changed.count !== 1) return false;
    // A valid emailed token proves control of this address. Only attach unclaimed orders.
    await tx.order.updateMany({
      where: { userId: null, email: { equals: user.email, mode: "insensitive" } },
      data: { userId: user.id },
    });
    return true;
  });
  if (!updated) return invalid();
  return NextResponse.json({ success: true });
}
