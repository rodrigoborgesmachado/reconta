// Gera o HTML de cada página pública depois do `vite build`:
// título, descrição, canonical, Open Graph, JSON-LD e o conteúdo já renderizado.
// Também gera o sitemap.xml a partir de src/seo.ts.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "build");
const ssr = await import(
  pathToFileURL(join(root, ".prerender", "prerender.js")).href
);
const template = await readFile(join(out, "index.html"), "utf8");
const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const start = "<!--seo:start-->";
const end = "<!--seo:end-->";
if (!template.includes('<div id="root"></div>'))
  throw new Error(
    "build/index.html já foi pré-renderizado: rode o vite build antes.",
  );
if (!template.includes(start) || !template.includes(end))
  throw new Error(
    "index.html sem os marcadores <!--seo:start--> / <!--seo:end-->.",
  );

function head(page) {
  const url = `${ssr.siteUrl}${page.path === "/" ? "/" : page.path}`;
  const jsonLd = ssr
    .structuredData(page.path)
    .map(
      (data) =>
        `<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>`,
    )
    .join("\n    ");
  return [
    `<title>${escape(page.title)}</title>`,
    `<meta name="description" content="${escape(page.description)}" />`,
    `<meta name="robots" content="index, follow" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Reconta" />`,
    `<meta property="og:locale" content="pt_BR" />`,
    `<meta property="og:title" content="${escape(page.title)}" />`,
    `<meta property="og:description" content="${escape(page.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${ssr.siteUrl}/og-image.png" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    jsonLd,
  ]
    .filter(Boolean)
    .join("\n    ");
}

for (const page of ssr.pages) {
  const body = ssr.render(page.path);
  const html = template
    .replace(
      new RegExp(`${start}[\\s\\S]*?${end}`),
      `${start}\n    ${head(page)}\n    ${end}`,
    )
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  const file =
    page.path === "/"
      ? join(out, "index.html")
      : join(out, page.path.slice(1), "index.html");
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
  // Netlify serve /planos direto de planos.html, sem redirecionar para /planos/.
  if (page.path !== "/")
    await writeFile(join(out, `${page.path.slice(1)}.html`), html);
  console.log(`prerender ${page.path} (${Math.round(body.length / 1024)} KB)`);
}

// Rotas privadas e desconhecidas caem no app vazio, marcado como noindex.
const shell = template.replace(
  new RegExp(`${start}[\\s\\S]*?${end}`),
  `${start}\n    <title>Reconta</title>\n    <meta name="robots" content="noindex, nofollow" />\n    ${end}`,
);
await writeFile(join(out, "app.html"), shell);

const today = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ssr.pages
  .map(
    (p) =>
      `  <url><loc>${ssr.siteUrl}${p.path === "/" ? "/" : p.path}</loc><lastmod>${today}</lastmod><priority>${p.priority.toFixed(1)}</priority></url>`,
  )
  .join("\n")}
</urlset>
`;
await writeFile(join(out, "sitemap.xml"), sitemap);
await rm(join(root, ".prerender"), { recursive: true, force: true });
console.log(`sitemap.xml com ${ssr.pages.length} páginas`);
