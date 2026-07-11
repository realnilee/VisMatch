import { auth, signOut } from "@/auth";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";
import { deleteUserFolder } from "@/lib/storage";

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  // 3/hr per user — extreme guard against accidental or scripted deletion loops
  const rl = await rateLimit(`account-delete:${userId}`, 3, 60 * 60_000);
  if (!rl.ok) return NextResponse.json({ error: "Слишком часто" }, { status: 429 });

  try {
    // Delete account (cascade handles all related records in DB)
    await db.user.delete({ where: { id: userId } });

    // Clean up Supabase storage folder (best-effort, non-blocking)
    deleteUserFolder(userId).catch(() => {});

    // Sign out
    await signOut({ redirect: false }).catch(() => {});

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[account/delete]", err);
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
