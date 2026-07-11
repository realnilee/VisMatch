const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export async function validateTurnstile(token: string | undefined | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  // Dev-bypass token — always accepted outside production
  if (token === "__dev_bypass__" && process.env.NODE_ENV !== "production") return true;

  // If Turnstile is not configured, skip validation (dev/test environments)
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      console.error("[Turnstile] TURNSTILE_SECRET_KEY is not set in production");
      return false;
    }
    return true;
  }

  if (!token) return false;

  try {
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: token }),
    });
    const data = await res.json() as { success: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
