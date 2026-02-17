import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/login", "/signup", "/dashboard", "/candidates", "/jrs", "/outreach", "/analytics", "/admin"],
      },
    ],
    sitemap: "https://airful.work/sitemap.xml",
  };
}
