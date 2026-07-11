/**
 * Persona Identity Verification provider.
 *
 * Flow:
 *   POST /api/v1/inquiries  → create inquiry, get session token + inquiry ID
 *   Redirect user to Persona hosted flow
 *   Persona redirects to our callback with ?inquiry-id=&status=
 *   GET /api/v1/inquiries/{id} → confirm status server-side
 *
 * Required env vars:
 *   PERSONA_API_KEY        — Bearer token from Persona dashboard
 *   PERSONA_TEMPLATE_ID    — Inquiry template ID (itmpl_xxx)
 *
 * Docs: https://docs.withpersona.com/reference/create-an-inquiry
 */

const BASE         = "https://withpersona.com/api/v1";
const API_KEY      = process.env.PERSONA_API_KEY      ?? "";
const TEMPLATE_ID  = process.env.PERSONA_TEMPLATE_ID  ?? "";

// Persona requires a versioned header; pin to a stable release
const PERSONA_VERSION = "2023-01-05";

function headers(): Record<string, string> {
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    Authorization: `Bearer ${API_KEY}`,
    "Persona-Version": PERSONA_VERSION,
  };
}

// ── Types ─────────────────────────────────────────────────────────────────────

export type PersonaStatus =
  | "created"
  | "pending"
  | "completed"
  | "needs_review"
  | "approved"
  | "declined"
  | "expired";

interface CreateInquiryResponse {
  data: {
    id: string;
    attributes: {
      status: PersonaStatus;
    };
  };
  meta?: {
    "session-token"?: string;
  };
}

interface GetInquiryResponse {
  data: {
    id: string;
    attributes: {
      status: PersonaStatus;
      "reference-id": string | null;
    };
  };
}

// ── createPersonaInquiry ──────────────────────────────────────────────────────

export async function createPersonaInquiry(
  userId: string,
  redirectUri: string
): Promise<{ inquiryId: string; sessionToken: string; redirectUrl: string }> {
  const res = await fetch(`${BASE}/inquiries`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      data: {
        attributes: {
          "inquiry-template-id": TEMPLATE_ID,
          "reference-id": userId,
          "redirect-uri": redirectUri,
        },
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => res.status.toString());
    throw new Error(`Persona create inquiry ${res.status}: ${text}`);
  }

  const body = await res.json() as CreateInquiryResponse;
  const inquiryId   = body.data.id;
  const sessionToken = body.meta?.["session-token"] ?? "";

  const redirectUrl = `https://withpersona.com/verify?inquiry-id=${inquiryId}&session-token=${sessionToken}`;

  return { inquiryId, sessionToken, redirectUrl };
}

// ── getPersonaInquiry ─────────────────────────────────────────────────────────

export async function getPersonaInquiry(
  inquiryId: string
): Promise<{ status: PersonaStatus; passed: boolean }> {
  const res = await fetch(`${BASE}/inquiries/${inquiryId}`, {
    headers: headers(),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => res.status.toString());
    throw new Error(`Persona get inquiry ${res.status}: ${text}`);
  }

  const body = await res.json() as GetInquiryResponse;
  const status = body.data.attributes.status;

  // "approved" = standard identity inquiry passed
  // "completed" = Persona Relay / Age Verification flow passed
  const passed = status === "approved" || status === "completed";

  return { status, passed };
}
