/**
 * Yoti provider implementation.
 *
 * AVS (Age Verification Service) — session-based redirect flow:
 *   POST https://age.yoti.com/api/v1/sessions  → create session, get user redirect URL
 *   GET  https://age.yoti.com/api/v1/sessions/{id}/result → poll result after callback
 *
 * Legacy image-based yotiProvider is kept for face-match comparisons.
 *
 * Required env vars: YOTI_CLIENT_ID (SDK ID), YOTI_API_KEY
 */

import type { VerificationProvider, AgeAndLivenessResult, FaceMatchResult } from "./provider";

const AVS_BASE = "https://age.yoti.com/api/v1";
const AI_BASE  = "https://api.yoti.com/ai/v1";

const CLIENT_ID = process.env.YOTI_CLIENT_ID ?? "";
const API_KEY   = process.env.YOTI_API_KEY   ?? "";

function avsHeaders(): Record<string, string> {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${API_KEY}`,
    "Yoti-Sdk-Id": CLIENT_ID,
  };
}

// ── AVS — session-based age verification ─────────────────────────────────────

export async function createAVSSession(
  userId: string,
  callbackUrl: string
): Promise<{ sessionId: string; userUrl: string }> {
  const res = await fetch(`${AVS_BASE}/sessions`, {
    method: "POST",
    headers: avsHeaders(),
    body: JSON.stringify({
      type: "OVER",
      age_estimation: { allowed: true, threshold: 18, level: "PASSIVE" },
      callback: { url: callbackUrl, auto: true },
      reference_id: userId,
      ttl: 900,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => res.status.toString());
    throw new Error(`Yoti AVS create session ${res.status}: ${text}`);
  }

  const data = await res.json() as { id: string; [k: string]: unknown };
  return {
    sessionId: data.id,
    userUrl: `https://age.yoti.com/${data.id}`,
  };
}

export async function getAVSResult(
  sessionId: string
): Promise<{ status: string; passed: boolean }> {
  const res = await fetch(`${AVS_BASE}/sessions/${sessionId}/result`, {
    headers: avsHeaders(),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => res.status.toString());
    throw new Error(`Yoti AVS get result ${res.status}: ${text}`);
  }

  const data = await res.json() as {
    status: string;
    age_verification?: { passed?: boolean };
    [k: string]: unknown;
  };

  // COMPLETE = user passed the OVER-18 check
  const passed = data.status === "COMPLETE" && (data.age_verification?.passed !== false);

  return { status: data.status, passed };
}

// ── Legacy image-based provider (kept for face-match comparisons) ─────────────

function aiHeaders(): Record<string, string> {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${API_KEY}`,
    "X-Yoti-Auth-Id": CLIENT_ID,
  };
}

function toBase64(buf: Buffer): string {
  return buf.toString("base64");
}

async function matchFaces(
  referenceBuffer: Buffer,
  checkBuffer: Buffer
): Promise<{ confidence: number }> {
  const res = await fetch(`${AI_BASE}/face-match`, {
    method: "POST",
    headers: aiHeaders(),
    body: JSON.stringify({
      first_media:  { content: toBase64(referenceBuffer), content_type: "image/jpeg" },
      second_media: { content: toBase64(checkBuffer),     content_type: "image/jpeg" },
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => res.status.toString());
    throw new Error(`Yoti face-match error ${res.status}: ${text}`);
  }

  const data = await res.json() as { confidence?: number };
  return { confidence: data.confidence ?? 0 };
}

export const yotiProvider: VerificationProvider = {
  name: "yoti",

  async verifyAgeAndLiveness(): Promise<AgeAndLivenessResult> {
    throw new Error("yotiProvider.verifyAgeAndLiveness is not used — use the AVS session flow instead.");
  },

  async compareFace(
    referenceBuffer: Buffer,
    checkBuffer: Buffer
  ): Promise<FaceMatchResult> {
    const { confidence } = await matchFaces(referenceBuffer, checkBuffer);
    return { match: confidence >= 0.75, score: confidence };
  },
};
