import type { NextAuthConfig } from "next-auth";

const PROTECTED = ["/feed", "/roulette", "/matches", "/messages", "/profile", "/premium"];

export const authConfig: NextAuthConfig = {
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = nextUrl;
      const isProtected = PROTECTED.some((p) => pathname.startsWith(p));
      if (isProtected && !isLoggedIn) return false;
      if ((pathname === "/login" || pathname === "/register") && isLoggedIn) {
        return Response.redirect(new URL("/feed", nextUrl));
      }
      return true;
    },
  },
  providers: [],
};
