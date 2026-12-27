import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: [
        "/",
        "/merchant/about",
        "/merchant/privacy",
        "/merchant/terms",
      ],
      disallow: [
        "/admin/",
        "/marchand/",
        "/merchant/",
      ],
    },
    sitemap: "https://marchivapp.com/sitemap.xml",
  };
}
