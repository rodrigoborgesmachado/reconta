import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { metaFor, siteUrl, structuredData } from "../seo";
function setMeta(attr: "name" | "property", key: string, value: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`,
  );
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.content = value;
}
/**
 * Mantém título, descrição, canonical, robots e JSON-LD de acordo com a rota.
 * O HTML gerado no build (scripts/prerender.mjs) já sai com os mesmos valores.
 */
export default function Seo() {
  const { pathname } = useLocation();
  useEffect(() => {
    const meta = metaFor(pathname);
    const url = `${siteUrl}${meta.path === "/" ? "/" : meta.path}`;
    document.title = meta.title;
    setMeta("name", "description", meta.description);
    setMeta(
      "name",
      "robots",
      meta.noindex ? "noindex, nofollow" : "index, follow",
    );
    setMeta("property", "og:title", meta.title);
    setMeta("property", "og:description", meta.description);
    setMeta("property", "og:url", url);
    let canonical = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = meta.noindex ? `${siteUrl}/` : url;
    document.head
      .querySelectorAll('script[type="application/ld+json"]')
      .forEach((s) => s.remove());
    for (const data of structuredData(meta.path)) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(data);
      document.head.appendChild(script);
    }
  }, [pathname]);
  return null;
}
