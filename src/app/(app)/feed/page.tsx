import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { FeedClient } from "@/components/feed/FeedClient";
import { buildFeedCards } from "@/lib/feed";

export default async function FeedPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userId = session.user.id;
  const profile = await db.profile.findUnique({ where: { userId } });
  if (!profile) redirect("/onboarding");

  const cards = await buildFeedCards(userId, profile, {});

  return <FeedClient initialCards={cards} />;
}
