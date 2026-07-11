import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Fallback hard logout via GET — clears cookies on the response directly.
// Primary logout path is logoutAction (server action) which uses next-auth's own signOut.
export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  const res = NextResponse.redirect(new URL("/register", origin));

  // Delete cookies directly on the response object — not via cookies() from next/headers,
  // which writes to an internal request store that doesn't propagate into NextResponse.redirect().
  for (const name of [
    "authjs.session-token",
    "authjs.csrf-token",
    "authjs.callback-url",
  ]) {
    res.cookies.delete(name);
  }
  // Secure-prefixed variants (HTTPS/prod)
  res.cookies.set("__Secure-authjs.session-token", "", { maxAge: 0, path: "/", secure: true, httpOnly: true, sameSite: "lax" });
  res.cookies.set("__Host-authjs.session-token",   "", { maxAge: 0, path: "/", secure: true, httpOnly: true, sameSite: "lax" });

  return res;
}
