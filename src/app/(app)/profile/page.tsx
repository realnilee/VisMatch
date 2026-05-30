import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { ProfileClient } from "./ProfileClient";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [profile, photos] = await Promise.all([
    db.profile.findUnique({ where: { userId: session.user.id } }),
    db.photo.findMany({ where: { userId: session.user.id }, orderBy: { order: "asc" } }),
  ]);
  if (!profile) redirect("/onboarding");

  const age = Math.floor((Date.now() - new Date(profile.birthDate).getTime()) / (1000 * 60 * 60 * 24 * 365.25));

  return (
    <ProfileClient
      profile={{
        displayName: profile.displayName,
        username: profile.username,
        age,
        city: profile.city,
        bio: profile.bio,
        avatarUrl: profile.avatarUrl,
        lookingFor: profile.lookingFor.split(",").filter(Boolean),
        interests: profile.interests.split(",").filter(Boolean),
        bodyType: profile.bodyType,
        hairColor: profile.hairColor,
        eyeColor: profile.eyeColor,
        height: profile.height,
        hasTattoos: profile.hasTattoos,
        hasPiercings: profile.hasPiercings,
        country: profile.country,
      }}
      photos={photos.map((p) => ({ id: p.id, url: p.url, isMain: p.isMain }))}
    />
  );
}
