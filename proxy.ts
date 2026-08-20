import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, readSessionToken } from "@/lib/session";

/** Pages a signed-out visitor is allowed to reach. */
const AUTH_PAGES = ["/login", "/register"];

function isPublicPath(pathname: string) {
  // The .ics feed authenticates with its own secret token in the URL: Apple
  // Calendar polls it as an anonymous client and never sends our cookie.
  if (pathname.startsWith("/api/feed/")) return true;
  if (pathname.startsWith("/api/auth/")) return true;
  return AUTH_PAGES.includes(pathname);
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const userId = await readSessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  if (!userId && !isPublicPath(pathname)) {
    const url = new URL("/login", request.url);
    if (pathname !== "/") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (userId && AUTH_PAGES.includes(pathname)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
