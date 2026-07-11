import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { VerificationCenterClient } from "./VerificationCenterClient";

export default async function AdminVerificationPage() {
  const session = await auth();
  if ((session?.user as { role?: string })?.role !== "ADMIN") redirect("/feed");

  const sessions = await db.verificationSession.findMany({
    where: { status: { in: ["PENDING", "MANUAL_REVIEW"] } },
    orderBy: { createdAt: "asc" },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          profile: {
            select: {
              displayName: true,
              username: true,
              avatarUrl: true,
              birthDate: true,
              gender: true,
              city: true,
              country: true,
              verifyStatus: true,
              verificationReason: true,
              verifiedAt: true,
            },
          },
        },
      },
    },
  });

  return <VerificationCenterClient sessions={sessions} />;
}
