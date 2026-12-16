import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySession } from "./lib/auth/session";

// This function can be marked `async` if using `await` inside

export async function proxy(request: NextRequest) {
  // cookies check
  const cookieToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySession(cookieToken);

  // if not loggedin or unauthenticated 404 - null
  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // check on roles - for shop-owner
  if (
    request.nextUrl.pathname.startsWith("/superadmin") &&
    session.role !== "SUPERADMIN" // we already checking them in verifySession strictly
  ) {
    return NextResponse.redirect(new URL("/admin/dashboard", request.url));
  }

  // finally pass checks - can go
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/superadmin/:path*"],
};
