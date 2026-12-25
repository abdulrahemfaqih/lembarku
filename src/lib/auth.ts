import { eq } from "drizzle-orm";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { getAppUrl, isEmailAllowed } from "@/lib/env";

const appUrl = getAppUrl();

export const auth = betterAuth({
  appName: "Lembar",
  baseURL: appUrl,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [appUrl],
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: false,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      prompt: "select_account",
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 hari
    updateAge: 60 * 60 * 24,
  },
  databaseHooks: {
    user: {
      create: {
        before: async (incomingUser) => {
          if (!isEmailAllowed(incomingUser.email)) {
            throw new APIError("FORBIDDEN", {
              message: "email_not_allowed",
            });
          }
          return { data: incomingUser };
        },
      },
    },
    session: {
      create: {
        before: async (incomingSession) => {
          // Periksa ulang allowlist setiap sesi baru dibuat jika daftar izin berubah.
          const [found] = await db
            .select({ email: schema.user.email })
            .from(schema.user)
            .where(eq(schema.user.id, incomingSession.userId))
            .limit(1);

          if (!found || !isEmailAllowed(found.email)) {
            throw new APIError("FORBIDDEN", {
              message: "email_not_allowed",
            });
          }
          return { data: incomingSession };
        },
      },
    },
  },
  plugins: [nextCookies()],
});
