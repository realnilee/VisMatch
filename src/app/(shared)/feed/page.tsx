import { auth } from "@/auth";
import { db, withRetry } from "@/lib/db";
import { FeedClient } from "@/components/feed/FeedClient";
import { buildFeedCards, buildGuestFeedCards } from "@/lib/feed";
import { resolvePlan } from "@/lib/profile-utils";

export default async function FeedPage() {
  const session = await auth();

  // Guest: show real profiles but mark as guest so like/superlike triggers modal
  if (!session?.user?.id) {
    const cards = await buildGuestFeedCards();
    return <FeedClient initialCards={cards} isGuest />;
  }

  const userId = session.user.id;

  const profile = await withRetry(() => db.profile.findUnique({
    where: { userId },
    select: {
      userId: true, interests: true,
      prefGender: true, prefBodyTypes: true, prefHairColors: true,
      prefAgeMin: true, prefAgeMax: true,
    },
  }));

  // No profile yet — redirect to onboarding
  if (!profile) {
    const { redirect } = await import("next/navigation");
    redirect("/onboarding");
  }

  const [cards, skipCount, sub] = await Promise.all([
    buildFeedCards(userId, profile!, {}),
    db.skip.count({ where: { fromUserId: userId } }),
    db.subscription.findUnique({ where: { userId }, select: { plan: true, isActive: true, endDate: true } }),
  ]);
  const plan = resolvePlan(sub ?? null);
  return <FeedClient initialCards={cards} isGuest={false} hasSkips={skipCount > 0} plan={plan} />;
}
