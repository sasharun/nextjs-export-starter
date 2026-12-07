import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { blueprint, content, productHref, site } from "@/lib/site-data";

// 每个语言版本都作为独立 <loc> 输出，并带完整 hreflang 组（含 x-default），
// 与页面 <head> 中 buildMetadata() 输出的 alternates 保持一致。
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    ...blueprint.pages.map((p) => (p.id === "home" ? "" : `/${p.id}`)),
    ...content.products.map((p) => productHref(p.id)),
  ];

  return paths.flatMap((path) => {
    const languages = {
      en: `${site.base_url}/en${path}`,
      zh: `${site.base_url}/zh${path}`,
      "x-default": `${site.base_url}/en${path}`,
    };
    return routing.locales.map((locale) => ({
      url: `${site.base_url}/${locale}${path}`,
      changeFrequency: "monthly" as const,
      priority: path === "" ? 1 : 0.7,
      alternates: { languages },
    }));
  });
}
