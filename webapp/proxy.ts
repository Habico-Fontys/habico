import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, getSessionSecret, readSessionToken } from "@/app/api/auth/_lib/session";

export function proxy(request: NextRequest) {
  let session = null;
  try {
    session = readSessionToken(request.cookies.get(SESSION_COOKIE)?.value, getSessionSecret());
  } catch {
    session = null;
  }

  // Hidden page: other accounts get a 404 instead of a hint that it exists.
  if (session && session.kind !== "admin" && request.nextUrl.pathname === "/control-panel") {
    return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
  }

  if (session) return NextResponse.next();

  const response = NextResponse.redirect(new URL("/login", request.url));
  response.cookies.delete(SESSION_COOKIE);
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/control-panel"],
};
