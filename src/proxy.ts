import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// Routes that belong to the dashboard (app.airful.work)
const DASHBOARD_ROUTES = ["/dashboard", "/candidates", "/jrs", "/analytics", "/outreach", "/admin"];
// Routes that belong to the public site (airful.work)
const PUBLIC_ROUTES = ["/about", "/careers", "/case-studies", "/privacy", "/terms"];
// Routes for the candidate portal (hub.airful.work)
const CANDIDATE_PORTAL_ROUTES = ["/portal"];
// Routes that should never require auth
const AUTH_ROUTES = ["/login", "/signup", "/auth/callback"];

export async function proxy(request: NextRequest) {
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

  // Refresh the Supabase auth session on every request
  const { supabaseResponse, user } = await updateSession(request);

  const hostname = request.headers.get("host") || "";

  const isAppSubdomain = hostname.startsWith("app.");
  const isLocalhost = hostname.includes("localhost") || hostname.includes("127.0.0.1");
  const isHubSubdomain = hostname.startsWith("hub.");

  // Copy Supabase auth cookies onto a redirect response
  const redirectWithCookies = (url: URL) => {
    const response = NextResponse.redirect(url);
    supabaseResponse.headers.forEach((value, key) => {
      if (key === "set-cookie") {
        response.headers.append(key, value);
      }
    });
    return response;
  };

  const isAuthRoute = AUTH_ROUTES.some((r) => pathname === r || pathname.startsWith(r + "/"));
  const isPublicRoute = PUBLIC_ROUTES.some((r) => pathname === r || pathname.startsWith(r + "/"));
  const isDashboardRoute = DASHBOARD_ROUTES.some((r) => pathname === r || pathname.startsWith(r + "/"));
  const isPortalRoute = CANDIDATE_PORTAL_ROUTES.some((r) => pathname === r || pathname.startsWith(r + "/"));

  // On localhost, only enforce auth — no hostname redirects
  if (isLocalhost) {
    // Redirect "/" to "/dashboard" on localhost
    if (pathname === "/") {
      return redirectWithCookies(new URL("/dashboard", request.url));
    }
    // Candidate portal routes on localhost
    if (isPortalRoute) {
      if (!user) {
        return redirectWithCookies(
          new URL(`/login?redirect=${encodeURIComponent(pathname)}`, request.url)
        );
      }
    }
    if (isDashboardRoute) {
      if (!user) {
        return redirectWithCookies(
          new URL(`/login?redirect=${encodeURIComponent(pathname)}`, request.url)
        );
      }
    }
    if (pathname === "/login") {
      if (user) {
        return redirectWithCookies(new URL("/dashboard", request.url));
      }
    }
    return supabaseResponse;
  }

  // app.airful.work: redirect public routes to airful.work, "/" to /dashboard
  if (isAppSubdomain) {
    if (isPublicRoute) {
      const mainDomain = hostname.replace("app.", "");
      return redirectWithCookies(new URL(pathname, `https://${mainDomain}`));
    }
    if (pathname === "/") {
      return redirectWithCookies(new URL("/dashboard", request.url));
    }
  }

  // hub.airful.work: candidate portal
  if (isHubSubdomain) {
    if (pathname === "/") {
      return redirectWithCookies(new URL("/portal", request.url));
    }
    // Redirect recruiter dashboard routes to app.airful.work
    if (isDashboardRoute) {
      const appDomain = hostname.replace("hub.", "app.");
      return redirectWithCookies(new URL(pathname, `https://${appDomain}`));
    }
    // Auth protection for portal routes
    if (isPortalRoute) {
      if (!user) {
        return redirectWithCookies(
          new URL(`/login?redirect=${encodeURIComponent(pathname)}`, request.url)
        );
      }
    }
    return supabaseResponse;
  }

  // airful.work (no app. prefix): redirect dashboard routes to app.airful.work
  if (!isAppSubdomain) {
    if (isDashboardRoute) {
      return redirectWithCookies(new URL(pathname, `https://app.${hostname}`));
    }
  }

  // Auth protection for dashboard routes
  if (isDashboardRoute) {
    if (!user) {
      return redirectWithCookies(
        new URL(`/login?redirect=${encodeURIComponent(pathname)}`, request.url)
      );
    }
  }

  // Auth protection for candidate portal routes
  if (isPortalRoute) {
    if (!user) {
      return redirectWithCookies(
        new URL(`/login?redirect=${encodeURIComponent(pathname)}`, request.url)
      );
    }
  }

  // Redirect away from login if already authenticated
  if (pathname === "/login") {
    if (user) {
      return redirectWithCookies(new URL("/dashboard", request.url));
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logoairful.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
