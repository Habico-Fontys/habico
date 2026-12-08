import { NextResponse, type NextRequest } from "next/server";
import { isBeheerder } from "@/app/api/auth/_lib/beheerder";
import { SESSION_COOKIE, getSessionSecret, readSessionToken, type Session } from "@/app/api/auth/_lib/session";

const BEHEERDER_PADEN = ["/controlepaneel"];

export async function proxy(request: NextRequest) {
  let session = null;
  try {
    session = readSessionToken(request.cookies.get(SESSION_COOKIE)?.value, getSessionSecret());
  } catch {
    session = null;
  }

  if (!session) {
    const response = NextResponse.redirect(new URL("/login", request.url));
    response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  // Checked here as well as in the page: a streamed page can no longer change its status to 404.
  if (BEHEERDER_PADEN.includes(request.nextUrl.pathname) && !(await magBeheren(session))) {
    return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
  }

  return NextResponse.next();
}

async function magBeheren(session: Session) {
  try {
    return await isBeheerder(session);
  } catch (error) {
    console.error("Admin check failed; denying access.", (error as { code?: string }).code ?? (error as Error).message);
    return false;
  }
}

export const config = {
  matcher: ["/dashboard/:path*", "/controlepaneel"],
};
