// Metadados de SEO das páginas públicas. Usados pelo app (componente Seo) e pelo
// build (scripts/prerender.mjs), que gera o HTML de cada página com eles.
export const siteUrl = "https://reconta.sunsalesystem.com.br";
export const siteName = "Reconta";
/** Preço da reconta-anual para os dados estruturados (atualizar se mudar no pedidos). */
export const keyPrice = "5.00";
export interface PageMeta {
  path: string;
  title: string;
  description: string;
  /** Prioridade no sitemap. */
  priority: number;
}
export const faq: [string, string][] = [
  [
    "A chave renova sozinha?",
    "Não. É um pagamento único que vale 365 dias. Depois disso, você decide se quer ativar de novo.",
  ],
  [
    "Quem recebe o link precisa pagar?",
    "Não. Ler um relatório pelo link é gratuito e não exige conta.",
  ],
  [
    "E quando a chave vence?",
    "Seus relatórios continuam abrindo pelo link e você ainda pode vê-los e excluí-los em Meus relatórios.",
  ],
  [
    "Posso desistir da compra?",
    "Sim, em até 7 dias depois do pagamento, com devolução do valor. É só pedir pelo email de contato.",
  ],
];
export const pages: PageMeta[] = [
  {
    path: "/",
    title: "Reconta — Estatísticas e retrospectiva das conversas do WhatsApp",
    description:
      "Transforme a conversa exportada do seu grupo do WhatsApp em estatísticas, rankings, premiações e uma retrospectiva para compartilhar. A análise acontece no seu navegador.",
    priority: 1,
  },
  {
    path: "/planos",
    title: "reconta-anual: analise as conversas do grupo por 1 ano · Reconta",
    description:
      "Pagamento único de R$ 5,00 por 365 dias, sem renovação automática. Analise conversas do WhatsApp, salve relatórios e gere a retrospectiva com IA.",
    priority: 0.8,
  },
  {
    path: "/sobre",
    title: "Sobre o Reconta · Como funciona a análise de conversas",
    description:
      "Como o Reconta transforma a conversa exportada do WhatsApp em relatórios e retrospectivas, com análise no navegador e leitura gratuita pelo link.",
    priority: 0.6,
  },
  {
    path: "/privacidade",
    title: "Política de privacidade · Reconta",
    description:
      "Quais dados o Reconta trata, onde ficam e como exercer seus direitos pela LGPD. A conversa exportada é analisada no seu navegador.",
    priority: 0.3,
  },
  {
    path: "/termos",
    title: "Termos de uso · Reconta",
    description:
      "Regras de uso do Reconta, da reconta-anual e do compartilhamento de relatórios de conversas do WhatsApp.",
    priority: 0.3,
  },
  {
    path: "/contatos",
    title: "Contato · Reconta",
    description:
      "Fale com o Reconta: sugestões, problemas com relatórios, pedidos sobre seus dados ou remoção de um link.",
    priority: 0.3,
  },
];
/** Áreas que nunca devem aparecer no Google (relatórios têm conversas de pessoas). */
export const isPrivatePath = (path: string) =>
  /^\/(app|relatorio|entrar|meus-relatorios)(\/|$)/.test(path);
export function metaFor(path: string): PageMeta & { noindex: boolean } {
  const clean = path !== "/" ? path.replace(/\/+$/, "") : path;
  const page = pages.find((p) => p.path === clean);
  return page
    ? { ...page, noindex: false }
    : { ...pages[0], path: clean, noindex: true };
}
/** Dados estruturados (JSON-LD) de cada página. */
export function structuredData(path: string): object[] {
  const organization = {
    "@type": "Organization",
    name: "SunSale System",
  };
  const app = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: siteName,
    url: `${siteUrl}/`,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Web",
    inLanguage: "pt-BR",
    description: pages[0].description,
    publisher: organization,
    offers: {
      "@type": "Offer",
      name: "reconta-anual",
      price: keyPrice,
      priceCurrency: "BRL",
      url: `${siteUrl}/planos`,
    },
  };
  if (path === "/")
    return [
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: siteName,
        url: `${siteUrl}/`,
        inLanguage: "pt-BR",
      },
      app,
    ];
  if (path === "/planos")
    return [
      app,
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faq.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ];
  return [];
}
