import type { NextAuthConfig } from "next-auth";

// Routes that require authentication — guests are redirected to /login
// feed, roulette, /matches (list), /profile have inline guest CTAs
// /matches/[id] (chat) and /onboarding require auth
const PROTECTED = ["/onboarding"];

export const authConfig: NextAuthConfig = {
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = nextUrl;
      const isProtected = PROTECTED.some((p) => pathname.startsWith(p));
      if (isProtected && !isLoggedIn) return false;
      return true;
    },
  },
  providers: [],
};
