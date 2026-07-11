import { auth } from "@/auth";
import Link from "next/link";
import { LogoIcon } from "@/components/landing/LogoIcon";
import { resolvePlan } from "@/lib/profile-utils";
import { db } from "@/lib/db";
import { SiteHeaderClient } from "./SiteHeaderClient";

/** Server component — reads session + profile, passes minimal data to client */
export async function SiteHeader() {
  const session = await auth();

  let avatarUrl: string | null = null;
  let displayName = "";
  let plan = "FREE";
  let isAdmin = false;
  let hasActiveSub = false;
  let userId: string | null = null;
  let initialUnreadCount = 0;
  let coinBalance = 0;

  if (session?.user?.id) {
    userId = session.user.id;

    try {
      const [user, unreadCount, balanceRecord] = await Promise.all([
        db.user.findUnique({
          where: { id: session.user.id },
          select: {
            role: true,
            profile: { select: { avatarUrl: true, displayName: true } },
            subscription: { select: { plan: true, isActive: true, endDate: true } },
          },
        }),
        db.notification.count({ where: { userId: session.user.id, isRead: false } }),
        db.coinBalance.findUnique({ where: { userId: session.user.id }, select: { balance: true } }),
      ]);

      if (user) {
        isAdmin = user.role === "ADMIN";
        avatarUrl = user.profile?.avatarUrl ?? null;
        displayName = user.profile?.displayName ?? session.user.email ?? "";
        const resolved = resolvePlan(user.subscription);
        plan = resolved;
        hasActiveSub = resolved !== "FREE";
      }
      initialUnreadCount = unreadCount;
      coinBalance = balanceRecord?.balance ?? 0;
    } catch (err) {
      // DB cold start (Neon) — render header with defaults, page stays functional
      console.error("[SiteHeader] DB error:", err);
    }
  }

  const isGuest = !session?.user?.id;

  return (
    <SiteHeaderClient
      isGuest={isGuest}
      isAdmin={isAdmin}
      avatarUrl={avatarUrl}
      displayName={displayName}
      plan={plan as "FREE" | "PLUS" | "VIP"}
      hasActiveSub={hasActiveSub}
      userId={userId}
      initialUnreadCount={initialUnreadCount}
      coinBalance={coinBalance}
    />
  );
}

/** Lightweight logo used in auth/admin layouts where we don't need the full header */
export function LogoOnly({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 shrink-0">
      <LogoIcon size={28} />
      <span className="text-[17px] font-bold tracking-tight select-none">
        <span className="text-white">Vis</span>
        <span className="vm-gradient-text">Match</span>
      </span>
    </Link>
  );
}
