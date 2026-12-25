import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";
import { isEmailAllowed } from "@/lib/env";

export interface AuthenticatedSession {
  userId: string;
  email: string;
  name: string;
  image: string | null;
}

export const getCurrentSession = cache(async (): Promise<AuthenticatedSession | null> => {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user) return null;
    if (!isEmailAllowed(session.user.email)) return null;

    return {
      userId: session.user.id,
      email: session.user.email,
      name: session.user.name,
      image: session.user.image ?? null,
    };
  } catch {
    return null;
  }
});

export async function requireSession(): Promise<AuthenticatedSession> {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/");
  }
  return session;
}

export async function getApiSession(requestHeaders: Headers): Promise<AuthenticatedSession | null> {
  try {
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });
    if (!session?.user) return null;
    if (!isEmailAllowed(session.user.email)) return null;

    return {
      userId: session.user.id,
      email: session.user.email,
      name: session.user.name,
      image: session.user.image ?? null,
    };
  } catch {
    return null;
  }
}
