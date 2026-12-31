import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { rateLimit } from "@/server/rate-limit";
import { recordActivity } from "@/server/activity";
import { getPlatformSettings } from "@/server/platform-settings";

const credentialsSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
const providers = [
  Credentials({
    credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
    async authorize(raw, request) {
      if (!(await getPlatformSettings()).loginEnabled) return null;
      if(rateLimit(request,"login",10,15*60*1000))return null;
      const parsed = credentialsSchema.safeParse(raw);
      if (!parsed.success) return null;
      const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
      if (!user?.passwordHash || user.bannedAt || user.suspendedAt || user.deactivatedAt) return null;
      if (!(await verifyPassword(parsed.data.password, user.passwordHash))) return null;
      await prisma.$transaction(async (tx) => {
        await tx.user.update({ where: { id: user.id }, data: { lastActiveAt: new Date() } });
        await recordActivity(tx, { userId: user.id, type: "USER_LOGIN" });
      });
      return { id: user.id, name: user.name, email: user.email, image: user.image, role: user.role, username: user.username, sessionVersion: user.sessionVersion };
    },
  }),
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? [Google({ clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET })]
    : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  pages: { signIn: "/login" },
  providers,
  callbacks: {
    async signIn({ user, account }) {
      if (!(await getPlatformSettings()).loginEnabled) return false;
      if (account?.provider !== "google" || !user.email) return true;
      const email = user.email.toLowerCase();
      const base = (user.name || email.split("@")[0]).toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 18) || "writer";
      const existing = await prisma.user.findUnique({ where: { email } });
      const dbUser = existing ?? await prisma.user.create({ data: { email, username: `${base}_${crypto.randomUUID().slice(0, 6)}`, name: user.name, image: user.image, emailVerified: new Date(), profile: { create: {} } } });
      if (dbUser.bannedAt || dbUser.suspendedAt || dbUser.deactivatedAt) return false;
      await prisma.$transaction(async (tx) => {
        await tx.user.update({ where: { id: dbUser.id }, data: { lastActiveAt: new Date() } });
        await recordActivity(tx, { userId: dbUser.id, type: existing ? "USER_LOGIN" : "USER_REGISTERED" });
      });
      user.id = dbUser.id;
      (user as typeof user & { role?: string; username?: string }).role = dbUser.role;
      (user as typeof user & { role?: string; username?: string }).username = dbUser.username;
      (user as typeof user & { sessionVersion?: number }).sessionVersion = dbUser.sessionVersion;
      await prisma.account.upsert({
        where: { provider_providerAccountId: { provider: account.provider, providerAccountId: account.providerAccountId } },
        update: { userId: dbUser.id, access_token: account.access_token, refresh_token: account.refresh_token, expires_at: account.expires_at, token_type: account.token_type?.toString(), scope: account.scope?.toString(), id_token: account.id_token, session_state: account.session_state?.toString() },
        create: { userId: dbUser.id, type: account.type, provider: account.provider, providerAccountId: account.providerAccountId, access_token: account.access_token, refresh_token: account.refresh_token, expires_at: account.expires_at, token_type: account.token_type?.toString(), scope: account.scope?.toString(), id_token: account.id_token, session_state: account.session_state?.toString() },
      });
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as typeof user & { role?: string }).role ?? "USER";
        token.username = (user as typeof user & { username?: string }).username;
        token.sessionVersion = (user as typeof user & { sessionVersion?: number }).sessionVersion ?? 0;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const userId = token.id as string | undefined;
        const current = userId ? await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true, username: true, bannedAt: true, suspendedAt: true, deactivatedAt: true, sessionVersion: true } }) : null;
        session.user.id = current && !current.bannedAt && !current.suspendedAt && !current.deactivatedAt && (token.sessionVersion ?? 0) === current.sessionVersion ? current.id : "";
        session.user.role = current?.role ?? "USER";
        session.user.username = current?.username;
      }
      return session;
    },
  },
});
