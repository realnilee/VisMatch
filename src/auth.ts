import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { authConfig } from "./auth.config";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { validateTurnstile } from "@/lib/turnstile";
import { consumePostRegBypass } from "@/lib/post-reg-bypass";

export const { auth, handlers, signIn, signOut } = NextAuth({
  ...authConfig,
  trustHost: true,
  providers: [
    Credentials({
      credentials: {
        email:          { type: "email"    },
        password:       { type: "password" },
        turnstileToken: { type: "text"     },
      },
      authorize: async (credentials) => {
        const email          = credentials?.email          as string;
        const password       = credentials?.password       as string;
        const turnstileToken = credentials?.turnstileToken as string | undefined;
        if (!email || !password) return null;

        // Allow immediate auto-login right after registration (bypass used once, expires in 60s)
        const isBypass = consumePostRegBypass(email);
        if (!isBypass) {
          // Validate CAPTCHA (skipped silently in dev if key not configured)
          const captchaOk = await validateTurnstile(turnstileToken);
          if (!captchaOk) return null;
        }

        const rl = await rateLimit(`auth:${email.toLowerCase()}`, 5, 15 * 60_000);
        if (!rl.ok) return null;

        const user = await db.user.findUnique({
          where: { email },
          include: { profile: true },
        });
        if (!user?.password) return null;
        if (user.isBlocked) return null;

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return null;

        return {
          id:            user.id,
          email:         user.email,
          name:          user.profile?.displayName ?? null,
          role:          user.role,
          emailVerified: user.emailVerified,
        };
      },
    }),
  ],
  session: { strategy: "jwt" },
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger }) {
      if (user?.id) {
        token.id = user.id;
        token.role = (user as { role?: string }).role;
        token.emailVerified = (user as { emailVerified?: Date | null }).emailVerified ?? null;
      }
      // token.sub is the standard JWT user-ID claim set automatically by next-auth.
      // token.id is our custom alias — may be absent in JWTs issued before this field was added.
      // Always use whichever is available; prefer token.id so it stays consistent.
      const userId = (token.id ?? token.sub) as string | undefined;
      if (userId) {
        if (!token.id) token.id = userId; // back-fill for future requests
        try {
          const dbUser = await db.user.findUnique({
            where: { id: userId },
            select: { role: true, emailVerified: true },
          });
          if (dbUser) {
            token.role = dbUser.role;
            if (trigger === "update") token.emailVerified = dbUser.emailVerified;
          }
        } catch (e) {
          console.error("[auth jwt] db fetch failed:", e);
          // keep existing token values on DB error (Neon cold-start, etc.)
        }
      }
      return token;
    },
    session({ session, token }) {
      // token.sub is always present (standard JWT); token.id is our alias
      const userId = (token.id ?? token.sub) as string | undefined;
      if (userId) session.user.id = userId;
      if (token.role) session.user.role = token.role as string;
      session.user.emailVerified = (token.emailVerified as Date | null | undefined) ?? null;
      return session;
    },
  },
});
