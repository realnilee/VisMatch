import { auth } from "@/auth";
import { db } from "@/lib/db";
import { SiteHeader } from "@/components/shared/SiteHeader";
import { SiteFooter } from "@/components/shared/SiteFooter";
import { DbKeepAlive } from "@/components/shared/DbKeepAlive";
import { PresenceTracker } from "@/components/shared/PresenceTracker";
import { AppShell } from "./AppShell";
import { EmailVerifyBanner } from "@/components/shared/EmailVerifyBanner";
import { OfflineBanner } from "@/components/shared/OfflineBanner";

async function maybeDeactivateExpiredSub(userId: string) {
  const sub = await db.subscription.findUnique({
    where: { userId },
    select: { id: true, plan: true, endDate: true, isActive: true },
  });
  if (!sub || !sub.isActive || !sub.endDate) return;
  if (sub.endDate > new Date()) return; // not expired yet

  await db.subscription.update({ where: { userId }, data: { isActive: false, status: "EXPIRED" } });

  // Send expiry notification at most once per 24h
  const since = new Date(Date.now() - 24 * 3600_000);
  const exists = await db.notification.findFirst({
    where: { userId, type: "SYSTEM", title: "Подписка истекла", createdAt: { gte: since } },
    select: { id: true },
  });
  if (!exists) {
    await db.notification.create({
      data: {
        userId,
        type: "SYSTEM",
        title: "Подписка истекла",
        body: `Ваша подписка ${sub.plan} завершена. Оформите новую, чтобы продолжить пользоваться премиум-функциями.`,
        link: "/premium",
      },
    });
  }
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const userId = session?.user?.id ?? null;

  // Fetch avatar for MatchCelebrationModal (shows current user's photo on match)
  const [profile, userRecord] = await Promise.all([
    userId ? db.profile.findUnique({ where: { userId }, select: { avatarUrl: true } }) : null,
    userId ? db.user.findUnique({ where: { id: userId }, select: { emailVerified: true } }).catch(() => null) : null,
    userId ? maybeDeactivateExpiredSub(userId).catch(() => {}) : null,
  ]);

  // Read emailVerified from DB so the banner clears immediately after verification
  // without waiting for the JWT cookie to be refreshed client-side.
  const emailVerified = userRecord?.emailVerified ?? null;

  return (
    <AppShell myAvatarUrl={profile?.avatarUrl ?? null} userId={userId}>
      <div className="flex flex-col relative" style={{ backgroundColor: "#0A0A14", height: "100dvh", overflow: "hidden" }}>
        {/* Ambient glow */}
        <div className="pointer-events-none fixed inset-0 z-0">
          <div style={{
            position: "absolute", top: "30%", left: "50%",
            transform: "translate(-50%, -50%)",
            width: "600px", height: "500px",
            background: "radial-gradient(ellipse, rgba(217,70,239,0.08) 0%, rgba(139,92,246,0.05) 45%, transparent 70%)",
            filter: "blur(40px)",
          }} />
          <div style={{
            position: "absolute", bottom: "10%", right: "-5%",
            width: "300px", height: "300px",
            background: "radial-gradient(ellipse, rgba(139,92,246,0.07) 0%, transparent 65%)",
            filter: "blur(50px)",
          }} />
        </div>

        <OfflineBanner />
        <SiteHeader />
        {userId && !emailVerified && (
          <EmailVerifyBanner email={session?.user?.email ?? ""} />
        )}

        {userId && <PresenceTracker userId={userId} />}
        <DbKeepAlive />

        <main className="flex-1 min-h-0 relative z-10 flex flex-col">{children}</main>

        <div className="relative z-10 sm:block hidden">
          <SiteFooter />
        </div>
      </div>
    </AppShell>
  );
}
