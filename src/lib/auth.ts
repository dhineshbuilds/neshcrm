import { cache } from "react";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  accounts,
  sessions,
  users,
  verificationTokens,
  workspaceMembers,
} from "@/db/schema";

const allowedEmails = (process.env.ALLOWED_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

async function activatePendingInvites(userId: string, email: string) {
  if (!db || !userId || !email) return;

  await db
    .update(workspaceMembers)
    .set({
      userId,
      status: "active",
    })
    .where(
      and(
        eq(workspaceMembers.email, email.toLowerCase()),
        eq(workspaceMembers.status, "pending")
      )
    );
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  adapter: db
    ? DrizzleAdapter(db, {
        usersTable: users,
        accountsTable: accounts,
        sessionsTable: sessions,
        verificationTokensTable: verificationTokens,
      })
    : undefined,
  session: {
    strategy: db ? "database" : "jwt",
  },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      authorization: {
        params: {
          scope:
            "openid email profile https://www.googleapis.com/auth/calendar.events",
          access_type: "offline",
          prompt: "consent",
        },
      },
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (allowedEmails.length > 0) {
        const email = user.email?.toLowerCase();
        if (!email || !allowedEmails.includes(email)) return false;
      }

      // Persist fresh OAuth tokens & scopes for existing Google accounts
      // (DrizzleAdapter does not update existing rows on subsequent sign-ins)
      if (db && account?.provider === "google" && account.providerAccountId) {
        const updateSet: Record<string, unknown> = {
          access_token: account.access_token ?? undefined,
          expires_at: account.expires_at ?? undefined,
          scope: account.scope ?? undefined,
          id_token: account.id_token ?? undefined,
        };
        if (account.refresh_token) {
          updateSet.refresh_token = account.refresh_token;
        }
        await db
          .update(accounts)
          .set(updateSet)
          .where(
            and(
              eq(accounts.provider, account.provider),
              eq(accounts.providerAccountId, account.providerAccountId)
            )
          );
      }

      return true;
    },
    session({ session, user, token }) {
      const userId =
        user?.id ?? (typeof token?.sub === "string" ? token.sub : "");
      if (session.user) {
        session.user.id = userId;
      }
      return session;
    },
  },
  events: {
    async signIn({ user }) {
      if (user.id && user.email) {
        await activatePendingInvites(user.id, user.email);
      }
    },
  },
});

// Per-request deduplicated session reader (avoids duplicate DB hits in layout + page)
export const getSession = cache(async () => auth());

export async function requireUserId(): Promise<string> {
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) {
    throw new Error("Unauthorized");
  }
  return userId;
}
