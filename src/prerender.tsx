// Entrada de servidor usada só no build: renderiza as páginas públicas em HTML
// para o Google (scripts/prerender.mjs). No navegador o app é montado de novo.
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { AppContent } from "./App";
export { metaFor, pages, siteUrl, structuredData } from "./seo";
export function render(path: string) {
  return renderToString(
    <StaticRouter location={path}>
      <AppContent />
    </StaticRouter>,
  );
}
