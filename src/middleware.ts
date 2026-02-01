import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Routes that belong to the dashboard (app.airful.work)
const DASHBOARD_ROUTES = ["/candidates", "/jrs"];
// Routes that belong to the public site (airful.work)
const PUBLIC_ROUTES = ["/about", "/careers", "/case-studies"];

export function middleware(request: NextRequest) {
  const hostname = request.headers.get("host") || "";
  const pathname = request.nextUrl.pathname;

  // Skip for API routes, static files, Next.js internals
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const isAppSubdomain = hostname.startsWith("app.");
  const isLocalhost = hostname.includes("localhost") || hostname.includes("127.0.0.1");

  // On localhost, don't redirect — allow all routes for development
  if (isLocalhost) {
    return NextResponse.next();
  }

  // app.airful.work: redirect public routes to airful.work
  if (isAppSubdomain) {
    const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname === route || pathname.startsWith(route + "/"));
    if (isPublicRoute || pathname === "/") {
      // Root of app subdomain goes to /candidates
      if (pathname === "/") {
        return NextResponse.redirect(new URL("/candidates", request.url));
      }
      // Public routes redirect to main domain
      const mainDomain = hostname.replace("app.", "");
      return NextResponse.redirect(new URL(pathname, `https://${mainDomain}`));
    }
  }

  // airful.work (no app. prefix): redirect dashboard routes to app.airful.work
  if (!isAppSubdomain) {
    const isDashboardRoute = DASHBOARD_ROUTES.some((route) => pathname === route || pathname.startsWith(route + "/"));
    if (isDashboardRoute) {
      return NextResponse.redirect(new URL(pathname, `https://app.${hostname}`));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
