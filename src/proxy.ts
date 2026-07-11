import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";
import { NextResponse } from "next/server";
import type { NextAuthRequest } from "next-auth";

const PROTECTED_PREFIXES = [
  "/onboarding",
  "/feed",
  "/matches",
  "/profile",
  "/roulette",
  "/shop",
  "/wallet",
  "/coins",
  "/notifications",
];

const ADMIN_PREFIXES = ["/admin"];

export default NextAuth(authConfig).auth(function middleware(req: NextAuthRequest) {
  const { pathname } = req.nextUrl;
  const session = req.auth;
  const isLoggedIn = !!session?.user;

  // Admin routes — only check authentication here; role is verified from DB in admin/layout.tsx
  // (JWT role can be stale if role was changed after last login)
  if (ADMIN_PREFIXES.some((p) => pathname.startsWith(p))) {
    if (!isLoggedIn) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    return NextResponse.next();
  }

  // App routes — redirect guests to login
  if (PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
    if (!isLoggedIn) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|uploads|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
