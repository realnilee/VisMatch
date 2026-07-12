/**
 * Public API for the Verification Service.
 * Verification is handled via Didit (/api/verify + /api/webhooks/didit).
 * These helpers remain for admin/status queries and legacy upload flow.
 */

import { db } from "@/lib/db";
import { VERIFICATION_CONFIG } from "./config";
import type { VerificationStatus } from "@prisma/client";

export { VERIFICATION_CONFIG } from "./config";
export type { AgeAndLivenessResult, FaceMatchResult } from "./provider";

export const VERIFICATION_ENABLED = false;

// ── startAVSVerification ──────────────────────────────────────────────────────
export async function startAVSVerification(
  userId: string,
  _callbackUrl: string
): Promise<{ url: string; inquiryId?: string; sessionToken?: string }> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Legacy AVS verification is disabled. Use /api/verify (Didit).");
  }

  await db.verificationSession.create({
    data: {
      userId,
      provider: "dev-bypass",
      status: "APPROVED",
      estimatedAge: 25,
      livenessPassed: true,
    },
  });
  await db.profile.updateMany({
    where: { userId },
    data: {
      verifyStatus: "APPROVED",
      verifiedAt: new Date(),
      verificationProvider: "dev-bypass",
    },
  });

  return { url: "/profile?verified=true" };
}

// ── completeVerification ──────────────────────────────────────────────────────
export async function completeVerification(
  inquiryId: string,
  _fallbackUserId?: string,
): Promise<{ passed: boolean; userId: string | null }> {
  const session = await db.verificationSession.findFirst({
    where: { externalId: inquiryId },
    select: { id: true, userId: true, status: true },
  });

  if (!session) return { passed: false, userId: null };

  return {
    passed: session.status === "APPROVED",
    userId: session.userId,
  };
}

// ── compareFace ───────────────────────────────────────────────────────────────
/**
 * No face-comparison provider is configured — auto-approve all photos.
 * Photos are moderated manually via the admin panel.
 */
export async function compareFace(
  _userId: string,
  _newPhotoBuffer: Buffer
): Promise<{ autoApprove: boolean; score: number; needsReview: boolean }> {
  return { autoApprove: true, score: 1, needsReview: false };
}

// ── getVerificationStatus ─────────────────────────────────────────────────────
export async function getVerificationStatus(userId: string) {
  const profile = await db.profile.findUnique({
    where: { userId },
    select: {
      isVerified: true,
      verifyStatus: true,
      verifiedAt: true,
      verificationProvider: true,
      verificationReason: true,
    },
  });

  const latestSession = await db.verificationSession.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { estimatedAge: true, status: true, createdAt: true },
  });

  const effectiveStatus = profile?.verifyStatus ?? latestSession?.status ?? "NONE";

  return {
    status: effectiveStatus as string,
    isVerified: profile?.isVerified ?? false,
    verifiedAt: profile?.verifiedAt ?? null,
    provider: profile?.verificationProvider ?? null,
    reason: profile?.verificationReason ?? null,
    estimatedAge: latestSession?.estimatedAge ?? null,
  };
}
