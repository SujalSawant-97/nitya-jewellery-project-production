export const instant = false;

//* session helper individual function
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

// types
export type StaffRole = "SHOP_ADMIN" | "SUPERADMIN" | "DEMO_ADMIN";
export type SessionPayload = {
  sub: string;
  role: StaffRole;
  name: string;
};

export const SESSION_COOKIE_NAME = "token";

// get jwt secret func
export function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET env var is not set");
  }
  return new TextEncoder().encode(secret);
}

// setSessionCookie func
export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
  });
}

// signSession func
export function signSession(payload: SessionPayload): Promise<string> {
  const secret = getJwtSecret();

  const token = new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);

  return token;
}

// verify session
export async function verifySession(
  token: string | undefined, // so it work for middlewares too
): Promise<SessionPayload | null> {
  if (!token) {
    return null;
  }
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    });

    if (
      typeof payload.sub !== "string" ||
      typeof payload.name !== "string" ||
      (payload.role !== "SHOP_ADMIN" &&
        payload.role !== "SUPERADMIN" &&
        payload.role !== "DEMO_ADMIN")
    ) {
      return null;
    }

    return {
      sub: payload.sub,
      role: payload.role,
      name: payload.name,
    };
  } catch {
    return null;
  }
}

// clear cookies for logout
// these we keep seperate ( moduler) we have to use in login, logout actions too
export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

// get current session - just to save getting cookie code
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySession(token);
}
