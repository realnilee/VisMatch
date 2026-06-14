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

  if (session?.user?.id) {
    isAdmin = (session.user as { role?: string }).role === "ADMIN";

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: {
        profile: { select: { avatarUrl: true, displayName: true } },
        subscription: { select: { plan: true, isActive: true, endDate: true } },
      },
    });

    if (user) {
      avatarUrl = user.profile?.avatarUrl ?? null;
      displayName = user.profile?.displayName ?? session.user.email ?? "";
      const resolved = resolvePlan(user.subscription);
      plan = resolved;
      hasActiveSub = resolved !== "FREE" && resolved !== "LITE";
    }
  }

  const isGuest = !session?.user?.id;

  return (
    <SiteHeaderClient
      isGuest={isGuest}
      isAdmin={isAdmin}
      avatarUrl={avatarUrl}
      displayName={displayName}
      plan={plan as "FREE" | "LITE" | "PLUS" | "VIP"}
      hasActiveSub={hasActiveSub}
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
