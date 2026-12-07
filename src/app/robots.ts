import type { MetadataRoute } from "next";
import { isMockOnly } from "@/lib/site-mode";

export default function robots(): MetadataRoute.Robots {
  if (isMockOnly()) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin/",
        "/dev/",
        "/auth/",
        "/print/",
        "/k/",
        "/me",
        "/mistakes",
        "/favorites",
        "/stats",
        "/plan",
        "/quiz",
      ],
    },
    sitemap: "https://quiz.rnhighpass.com/sitemap.xml",
  };
}
