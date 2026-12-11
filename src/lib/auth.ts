import { createNeonAuth, type NeonAuth } from "@neondatabase/auth/next/server";

let cachedAuth: NeonAuth | null = null;

export function isNeonAuthConfigured(): boolean {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  return Boolean(baseUrl && secret && secret.length >= 32);
}

export function getAuth(): NeonAuth | null {
  if (!isNeonAuthConfigured()) {
    return null;
  }
  if (!cachedAuth) {
    cachedAuth = createNeonAuth({
      baseUrl: process.env.NEON_AUTH_BASE_URL!,
      cookies: {
        secret: process.env.NEON_AUTH_COOKIE_SECRET!,
        sessionDataTtl: 300,
      },
    });
  }
  return cachedAuth;
}

export interface VerifiedSessionUser {
  id: string;
  email: string;
  name: string | null;
}

export async function getServerSessionUser(): Promise<VerifiedSessionUser | null> {
  const auth = getAuth();
  if (!auth) return null;
  try {
    const result = await auth.getSession();
    const user = result?.data?.user;
    if (!user || !user.id) return null;
    return {
      id: String(user.id),
      email: String(user.email ?? ""),
      name: user.name ? String(user.name) : null,
    };
  } catch {
    return null;
  }
}
