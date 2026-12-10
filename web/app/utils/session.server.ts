import { adminAuth } from "../config/firebase.server";

const SESSION_COOKIE_NAME = "__session";
const SESSION_EXPIRY_DAYS = 14;

export async function createSessionCookie(idToken: string): Promise<string> {
  const expiresIn = 60 * 60 * 24 * SESSION_EXPIRY_DAYS * 1000; // 14 days in ms

  // Add timeout to prevent hanging
  const timeoutMs = 10000; // 10 second timeout
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('Session cookie creation timed out')), timeoutMs);
  });

  const cookiePromise = adminAuth.createSessionCookie(idToken, { expiresIn });

  return Promise.race([cookiePromise, timeoutPromise]);
}

export async function verifySessionCookie(session: string) {
  try {
    return await adminAuth.verifySessionCookie(session, true);
  } catch {
    return null;
  }
}

export function getSessionFromCookie(request: Request): string | null {
  const cookie = request.headers.get("Cookie");
  console.log("[Session] Cookie header:", cookie ? "present" : "missing");
  if (!cookie) return null;

  const match = cookie.match(new RegExp(`${SESSION_COOKIE_NAME}=([^;]+)`));
  console.log("[Session] Session cookie:", match ? "found" : "not found");
  return match ? match[1] : null;
}

export function createSessionCookieHeader(sessionCookie: string): string {
  const expiresIn = 60 * 60 * 24 * SESSION_EXPIRY_DAYS; // 14 days in seconds
  const isProduction = process.env.NODE_ENV === 'production';
  const secureFlag = isProduction ? 'Secure;' : '';
  return `${SESSION_COOKIE_NAME}=${sessionCookie}; Path=/; HttpOnly; ${secureFlag} SameSite=Lax; Max-Age=${expiresIn}`;
}

export function createLogoutCookieHeader(): string {
  const isProduction = process.env.NODE_ENV === 'production';
  const secureFlag = isProduction ? 'Secure;' : '';
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; ${secureFlag} SameSite=Lax; Max-Age=0`;
}

export async function getUserFromSession(request: Request) {
  const session = getSessionFromCookie(request);
  if (!session) return null;

  const decodedClaims = await verifySessionCookie(session);
  if (!decodedClaims) return null;

  return {
    uid: decodedClaims.uid,
    email: decodedClaims.email,
  };
}
