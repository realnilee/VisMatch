/**
 * Public API for the Verification Service.
 * Application code uses this module — never calls provider SDKs directly.
 */

import { db } from "@/lib/db";
import { yotiProvider } from "./yoti";
import { createPersonaInquiry, getPersonaInquiry } from "./persona";
import { VERIFICATION_CONFIG } from "./config";
import type { VerificationProvider } from "./provider";
import type { VerificationStatus } from "@prisma/client";

export { VERIFICATION_CONFIG } from "./config";
export type { AgeAndLivenessResult, FaceMatchResult } from "./provider";

const activeProvider: VerificationProvider = yotiProvider;

export const VERIFICATION_ENABLED =
  !!(process.env.PERSONA_API_KEY && process.env.PERSONA_TEMPLATE_ID);

// ── startAVSVerification ──────────────────────────────────────────────────────
/**
 * Creates a Yoti AVS session and stores a PENDING VerificationSession in the DB.
 * Returns the URL the user must visit to complete verification.
 *
 * In dev when VERIFICATION_ENABLED=false: auto-approves immediately and returns
 * a local redirect URL so the redirect flow still works end-to-end.
 */
export async function startAVSVerification(
  userId: string,
  callbackUrl: string
): Promise<{ url: string; inquiryId?: string; sessionToken?: string }> {
  if (!VERIFICATION_ENABLED) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Verification service not configured. Set PERSONA_API_KEY and PERSONA_TEMPLATE_ID."
      );
    }

    // Dev bypass: approve immediately, skip the Yoti redirect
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

  const { inquiryId, sessionToken, redirectUrl } = await createPersonaInquiry(userId, callbackUrl);

  await db.verificationSession.create({
    data: {
      userId,
      externalId: inquiryId,
      provider: "persona",
      status: "PENDING",
    },
  });

  await db.profile.updateMany({
    where: { userId },
    data: { verifyStatus: "PENDING" },
  });

  return { url: redirectUrl, inquiryId, sessionToken };
}

// ── completeVerification ──────────────────────────────────────────────────────
/**
 * Called from the callback route after Persona redirects the user back.
 * Re-fetches the inquiry server-side (never trust client-supplied status)
 * and updates the DB.
 */
export async function completeVerification(
  inquiryId: string,
  fallbackUserId?: string,
): Promise<{ passed: boolean; userId: string | null }> {
  let internal = await db.verificationSession.findFirst({
    where: { externalId: inquiryId },
    select: { id: true, userId: true },
  });

  // Template-based SDK flow: inquiry was created client-side, no DB record yet
  if (!internal && fallbackUserId) {
    const created = await db.verificationSession.create({
      data: {
        userId:     fallbackUserId,
        externalId: inquiryId,
        provider:   "persona",
        status:     "PENDING",
      },
    });
    await db.profile.updateMany({
      where: { userId: fallbackUserId },
      data: { verifyStatus: "PENDING" },
    });
    internal = { id: created.id, userId: fallbackUserId };
  }

  if (!internal) return { passed: false, userId: null };

  const { status, passed } = await getPersonaInquiry(inquiryId);

  const dbStatus: VerificationStatus =
    passed
      ? "APPROVED"
      : status === "declined" || status === "expired"
      ? "REJECTED"
      : status === "needs_review"
      ? "MANUAL_REVIEW"
      : "PENDING";

  await db.verificationSession.update({
    where: { id: internal.id },
    data: {
      status: dbStatus,
      livenessPassed: passed,
      estimatedAge: passed ? 18 : null,
      failureReason: passed ? null : `Persona status: ${status}`,
    },
  });

  if (passed) {
    await db.profile.updateMany({
      where: { userId: internal.userId },
      data: {
        verifyStatus: "APPROVED",
        verifiedAt: new Date(),
        verificationProvider: "persona",
        verificationReason: null,
      },
    });
  } else if (dbStatus === "REJECTED") {
    await db.profile.updateMany({
      where: { userId: internal.userId },
      data: {
        isVerified: false,
        verifyStatus: "REJECTED",
        verificationReason: `Persona status: ${status}`,
      },
    });
  } else if (dbStatus === "MANUAL_REVIEW") {
    await db.profile.updateMany({
      where: { userId: internal.userId },
      data: {
        verifyStatus: "MANUAL_REVIEW",
        verificationReason: "Требуется ручная проверка документов",
      },
    });
  }

  return { passed, userId: internal.userId };
}

// ── compareFace ───────────────────────────────────────────────────────────────
/**
 * Compare a new profile photo against the user's verified selfie.
 * Only used when user uploads new profile photos after AVS verification.
 */
export async function compareFace(
  userId: string,
  newPhotoBuffer: Buffer
): Promise<{ autoApprove: boolean; score: number; needsReview: boolean }> {
  if (!VERIFICATION_ENABLED) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Verification service not configured.");
    }
    return { autoApprove: true, score: 1, needsReview: false };
  }

  const session = await db.verificationSession.findFirst({
    where: { userId, status: "APPROVED" },
    orderBy: { createdAt: "desc" },
    select: { id: true, selfieUrl: true },
  });

  if (!session?.selfieUrl) {
    return { autoApprove: false, score: 0, needsReview: true };
  }

  const refRes = await fetch(session.selfieUrl).catch(() => null);
  if (!refRes?.ok) {
    return { autoApprove: false, score: 0, needsReview: true };
  }
  const refBuffer = Buffer.from(await refRes.arrayBuffer());

  const result = await activeProvider.compareFace(refBuffer, newPhotoBuffer);

  await db.verificationSession.update({
    where: { id: session.id },
    data: { faceMatchScore: result.score },
  });

  const autoApprove = result.score >= VERIFICATION_CONFIG.FACE_MATCH_AUTO_APPROVE;
  const needsReview  = !autoApprove && result.score >= VERIFICATION_CONFIG.FACE_MATCH_REJECT;

  if (!autoApprove && result.score < VERIFICATION_CONFIG.FACE_MATCH_REJECT) {
    await db.profile.update({
      where: { userId },
      data: {
        isVerified: false,
        verifyStatus: "MANUAL_REVIEW",
        verificationReason: `Face match score ${(result.score * 100).toFixed(0)}% — ниже порога`,
      },
    }).catch(() => {});
  }

  return { autoApprove, score: result.score, needsReview };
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

  // If no profile yet (new user pre-onboarding), fall back to the
  // VerificationSession status so polling can detect APPROVED.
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
