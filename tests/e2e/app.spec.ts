import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import JSZip from "jszip";
import AxeBuilder from "@axe-core/playwright";
test.beforeEach(async ({ page }) => {
  const reports = new Map<string, unknown>();
  let sequence = 0;
  await page.route("**/Wpp/recap", async (route) => {
    const body = route.request().postDataJSON(),
      window = body.windows[0];
    await route.fulfill({
      json: {
        openingTitle: "O grupo marcou presença",
        openingText: "Alguns registros merecem uma segunda visita.",
        closingTitle: "A conversa continua",
        closingText: "Novas histórias ainda vêm por aí.",
        memories: [
          {
            windowId: window.id,
            date: window.date,
            title: "Uma conversa para revisitar",
            summary: "Um dos trechos que ficaram registrados ao longo do ano.",
            quotes: window.messages
              .slice(0, 2)
              .map((m: { id: number; author: string; text: string }) => ({
                messageId: m.id,
                author: m.author,
                text: m.text,
              })),
          },
        ],
      },
    });
  });
  await page.route("**/Wpp/snapshot", async (route) => {
    const body = route.request().postDataJSON();
    expect(body.version).toBe(2);
    expect(body).not.toHaveProperty("messages");
    expect(
      body.analysis.people.every((p: { longest: string }) => p.longest === ""),
    ).toBe(true);
    const id = `00000000-0000-4000-8000-${String(++sequence).padStart(12, "0")}`;
    reports.set(id, body);
    await route.fulfill({ json: { success: true, object: { id } } });
  });
  await page.route("**/Wpp?*", async (route) => {
    const params = new URL(route.request().url()).searchParams;
    if (params.get("type") !== "3") {
      await route.fallback();
      return;
    }
    const report = reports.get(params.get("id") || "");
    await route.fulfill({
      json: { success: !!report, object: report || null },
    });
  });
});
test("import, filter, inspect, wrapped and anonymous export remain local", async ({
  page,
}, info) => {
  const errors: string[] = [],
    external: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (
      !request.url().startsWith("http://127.0.0.1:5173") &&
      !request.url().startsWith("data:")
    )
      external.push(request.url());
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Descubra a história/ }),
  ).toBeVisible();
  await page
    .getByLabel("Selecionar arquivo de conversa")
    .setInputFiles("tests/fixtures/android.txt");
  await expect(
    page.getByRole("heading", { name: /O papo rendeu/ }),
  ).toBeVisible();
  await expect(page.locator(".stat-card").first()).toContainText("8");
  await page.screenshot({
    path: `test-results/${info.project.name}-dashboard.png`,
    fullPage: true,
  });
  const navigate = async (name: string) => {
    if (info.project.name === "mobile")
      await page.getByRole("button", { name: "Abrir navegação" }).click();
    await page.getByRole("link", { name, exact: true }).click();
  };
  await navigate("Participantes");
  await expect(
    page.getByRole("heading", { name: "As pessoas por trás do papo" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Ana 2 dias ativos" }).click();
  await expect(
    page.getByRole("heading", { name: "Palavras favoritas" }),
  ).toBeVisible();
  await page.getByLabel("Data inicial").fill("2026-01-02");
  await page.getByLabel("Data final").fill("2026-01-02");
  await expect(page.getByText("2026-01-01")).toHaveCount(0);
  await page.getByRole("button", { name: "Limpar", exact: true }).click();
  await navigate("Visão geral");
  await expect(page.locator(".stat-card").first()).toContainText("8");
  await navigate("Palavras e emojis");
  await page.getByLabel("Pesquisar palavra ou expressão").fill("café");
  await expect(page.getByText("2 ocorrências em 2 mensagens.")).toBeVisible();
  await page
    .getByRole("button", { name: "Ver mensagens", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Fechar mensagens" }).click();
  await navigate("Retrospectiva NOVO");
  await page.getByRole("button", { name: "Começar retrospectiva" }).click();
  await expect(
    page.getByRole("dialog", { name: "Retrospectiva do grupo" }),
  ).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("heading", { name: "Cada mensagem conta." }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await navigate("Exportar e compartilhar");
  await expect(page.getByText("Meu grupo", { exact: true })).toBeVisible();
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Estatísticas JSON", exact: true })
    .click();
  const saved = await download;
  const body = readFileSync((await saved.path())!, "utf8");
  expect(body).toContain("Participante");
  expect(body).not.toContain("Bruno");
  expect(body).not.toContain("Ana");
  expect(
    external.filter(
      (url) => !url.includes("/Wpp/snapshot") && !url.includes("/Wpp/recap"),
    ),
  ).toEqual([]);
  expect(errors).toEqual([]);
});
test("demo is labelled and ZIP import is supported", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Explorar demonstração", exact: true })
    .click();
  await expect(page.getByText(/Dados inteiramente fictícios/)).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /O papo rendeu/ }),
  ).toBeVisible();
  await page.goto("/");
  const zip = new JSZip();
  zip.file("_chat.txt", readFileSync("tests/fixtures/ios.txt", "utf8"));
  await page.getByLabel("Selecionar arquivo de conversa").setInputFiles({
    name: "chat.zip",
    mimeType: "application/zip",
    buffer: await zip.generateAsync({ type: "nodebuffer" }),
  });
  await expect(
    page.getByRole("heading", { name: /O papo rendeu/ }),
  ).toBeVisible();
});

test("exports selected stories, PNG, PDF, CSV and persists only on request", async ({
  page,
}, info) => {
  await page.goto("/");
  await page
    .getByLabel("Selecionar arquivo de conversa")
    .setInputFiles("tests/fixtures/android.txt");
  await expect(
    page.getByRole("heading", { name: /O papo rendeu/ }),
  ).toBeVisible();
  const go = async (name: string) => {
    if (info.project.name === "mobile")
      await page.getByRole("button", { name: "Abrir navegação" }).click();
    await page.getByRole("link", { name, exact: true }).click();
  };
  await go("Retrospectiva NOVO");
  await expect(page.locator(".story-options input").first()).toBeVisible();
  for (const checkbox of await page.locator(".story-options input").all())
    await checkbox.uncheck();
  await page.locator(".story-options input").first().check();
  await go("Exportar e compartilhar");
  await expect(page.getByText("Meu grupo", { exact: true })).toBeVisible();
  for (const [name, extension] of [
    ["Baixar card PNG", "png"],
    ["Stories em PNG (ZIP)", "zip"],
    ["Retrospectiva PDF", "pdf"],
    ["Estatísticas CSV", "csv"],
  ]) {
    const pending = page.waitForEvent("download");
    await page.getByRole("button", { name, exact: true }).click();
    const download = await pending;
    expect(download.suggestedFilename()).toContain("." + extension);
    const data = readFileSync((await download.path())!);
    expect(data.length).toBeGreaterThan(50);
    if (extension === "zip") {
      const zip = await JSZip.loadAsync(new Uint8Array(data));
      expect(
        Object.keys(zip.files).filter((n) => n.endsWith(".png")),
      ).toHaveLength(1);
    }
    if (extension === "pdf") expect(data.toString("utf8", 0, 4)).toBe("%PDF");
    if (extension === "png") expect(data[0]).toBe(137);
  }
  if (info.project.name === "mobile")
    await page.getByRole("button", { name: "Abrir navegação" }).click();
  await page.getByRole("button", { name: "Preferências", exact: true }).click();
  await page
    .getByRole("button", { name: "Salvar conversa neste navegador" })
    .click();
  await expect(
    page.getByRole("button", { name: "Cópia local salva" }),
  ).toBeVisible();
  await page.goto("/");
  await page
    .getByRole("button", { name: "Abrir conversa salva neste navegador" })
    .click();
  await expect(
    page.getByRole("heading", { name: /O papo rendeu/ }),
  ).toBeVisible();
  if (info.project.name === "mobile")
    await page.getByRole("button", { name: "Abrir navegação" }).click();
  await page.getByRole("button", { name: "Preferências", exact: true }).click();
  await page
    .getByRole("button", { name: "Limpar todos os dados locais" })
    .click();
  await expect(
    page.getByRole("heading", { name: /Descubra a história/ }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Abrir conversa salva neste navegador" })
    .click();
  await expect(page.getByRole("alert")).toContainText("Nenhuma conversa salva");
});

test("accessible dashboard, theme, errors and legacy API contract", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.getByLabel("Selecionar arquivo de conversa").setInputFiles({
    name: "invalid.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("invalid chat"),
  });
  await expect(page.getByRole("alert")).toContainText(
    "Nenhuma mensagem reconhecida",
  );
  await page.getByRole("button", { name: "Fechar erro" }).click();
  await page
    .getByRole("button", { name: "Explorar demonstração", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: /O papo rendeu/ }),
  ).toBeVisible();
  if (info.project.name === "desktop") {
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(
      result.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
    await page.getByRole("button", { name: "Alternar tema" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const dark = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(
      dark.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
  }
  await page.route("**/api/Wpp?*", (route) =>
    route.fulfill({
      json: {
        success: true,
        object: { id: "test-token", topMensagens: "Ana", dados: [] },
      },
    }),
  );
  await page.goto("/relatorio/test-token");
  await expect(
    page.getByRole("heading", { name: "Relatório da versão anterior" }),
  ).toBeVisible();
  await expect(page.locator("pre")).toContainText("Ana");
});

test("compares periods, plays stories and automatically prepares and restores AI cards", async ({
  page,
}, info) => {
  let calls = 0;
  await page.route("**/api/Wpp/recap", async (route) => {
    calls++;
    const body = route.request().postDataJSON();
    expect(body.consent).toBe(true);
    expect(route.request().headers()["x-project-token"]).toBe(
      "e2e-project-token",
    );
    expect(body.messages).toBeUndefined();
    expect(body.year).toBe("2026");
    expect(JSON.stringify(body.windows)).toContain("lava-louças");
    expect(JSON.stringify(body.windows)).not.toMatch(/Ana|Bruno/);
    const window = body.windows.at(-1);
    await route.fulfill({
      json: {
        openingTitle: "O grupo marcou presença",
        openingText: "Algumas histórias merecem ser revisitadas.",
        closingTitle: "A conversa continua",
        closingText: "Ainda há assunto pela frente.",
        memories: [
          {
            windowId: window.id,
            date: window.date,
            title: "A lava-louças voltou ao papo",
            summary: "Entre planos e novidades, a compra voltou à conversa.",
            quotes: window.messages
              .slice(0, 2)
              .map((m: { id: number; author: string; text: string }) => ({
                messageId: m.id,
                author: m.author,
                text: m.text,
              })),
          },
        ],
      },
    });
  });
  await page.goto("/");
  await page.getByLabel("Selecionar arquivo de conversa").setInputFiles({
    name: "synthetic.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "01/01/2026 10:00 - Ana: Bora comprar uma lava-louças?\n01/01/2026 10:01 - Bruno: Mas qual modelo?\n18/02/2026 10:00 - Ana: Comprei a lava-louças!\n18/02/2026 10:01 - Ana: Agora ficou mais fácil.\n18/02/2026 10:02 - Ana: Bora tomar café?",
    ),
  });
  await expect(
    page.getByRole("heading", { name: /O papo rendeu/ }),
  ).toBeVisible();
  const go = async (name: string) => {
    if (info.project.name === "mobile")
      await page.getByRole("button", { name: "Abrir navegação" }).click();
    await page.getByRole("link", { name, exact: true }).click();
  };
  await go("Atividade");
  await page.getByLabel("Período A início").fill("2026-01-01");
  await page.getByLabel("Período A fim").fill("2026-01-01");
  await page.getByLabel("Período B início").fill("2026-02-18");
  await page.getByLabel("Período B fim").fill("2026-02-18");
  await expect(page.getByText("50%", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Evolução mensal dos participantes" }),
  ).toBeVisible();
  await go("Momentos");
  await expect(
    page.getByRole("button", { name: "Criar narrativa com IA" }),
  ).toHaveCount(0);
  await go("Retrospectiva NOVO");
  await expect(page.getByLabel("Endereço da API")).toHaveCount(0);
  await expect(
    page.getByLabel("Token do projeto", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Personalizar cards com IA" }),
  ).toHaveCount(0);
  expect(calls).toBe(0);
  await page.getByRole("button", { name: "Começar retrospectiva" }).click();
  await expect(
    page.getByRole("heading", { name: "O grupo marcou presença" }),
  ).toBeVisible();
  expect(calls).toBe(1);
  await page
    .getByRole("button", { name: "Ir para tela 3", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "A lava-louças voltou ao papo" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Rever o trecho da conversa" })
    .click();
  await expect(
    page.getByRole("dialog", { name: "A lava-louças voltou ao papo" }),
  ).toContainText("Comprei a lava-louças!");
  await page.keyboard.press("Escape");
  await page.screenshot({
    path: `test-results/${info.project.name}-recalled-memory.png`,
  });
  await expect(
    page.getByRole("dialog", { name: "Retrospectiva do grupo" }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Fechar retrospectiva", exact: true })
    .click();
  await page.getByRole("button", { name: "Salvar nova versão" }).click();
  await expect(
    page.getByText("Relatório salvo na SunSaleAPI", { exact: true }),
  ).toBeVisible();
  const report = new URL(page.url()).searchParams.get("report")!;
  await page.goto(`/relatorio/${report}/v2?view=wrapped`);
  await page.getByRole("button", { name: "Começar retrospectiva" }).click();
  await expect(
    page.getByRole("heading", { name: "O grupo marcou presença" }),
  ).toBeVisible();
  expect(calls).toBe(1);
  await page
    .getByRole("button", { name: "Fechar retrospectiva", exact: true })
    .click();
  await page.getByLabel("Quem é você no grupo?").selectOption("Ana");
  await page.getByRole("button", { name: "Começar retrospectiva" }).click();
  await expect(
    page.getByRole("dialog", { name: "Retrospectiva do grupo" }),
  ).toBeVisible();
  expect(calls).toBe(1);

  await page.screenshot({
    path: `test-results/${info.project.name}-wrapped-ai.png`,
  });

  await page
    .getByRole("button", { name: "Reproduzir automaticamente" })
    .click();
  await expect(
    page.getByRole("button", { name: "Pausar reprodução" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Pausar reprodução" }).click();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("heading", { name: "Cada mensagem conta." }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await go("Exportar e compartilhar");
  let pending = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Baixar retrospectiva em texto" })
    .click();
  let content = readFileSync((await (await pending).path())!, "utf8");
  expect(content).not.toContain("A lava-louças voltou ao papo");
  await page.getByLabel("Anonimizar participantes e nome do grupo").uncheck();
  await page.getByLabel("Ocultar momentos e textos personalizados").uncheck();
  pending = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Baixar retrospectiva em texto" })
    .click();
  content = readFileSync((await (await pending).path())!, "utf8");
  expect(content).toContain("A lava-louças voltou ao papo");
});

test("saves automatically, restores report and wrapped by token, and keeps stories inside the viewport", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  if (info.project.name === "desktop")
    await page.setViewportSize({ width: 872, height: 670 });
  const failures: string[] = [];
  page.on("pageerror", (e) => failures.push(e.message));
  await page.goto("/");
  await page.getByLabel("Selecionar arquivo de conversa").setInputFiles({
    name: "Conversa do WhatsApp com Confraria.txt",
    mimeType: "text/plain",
    buffer: readFileSync("tests/fixtures/android.txt"),
  });
  await expect(
    page.getByText("Relatório salvo na SunSaleAPI", { exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(/report=/);
  const token = new URL(page.url()).searchParams.get("report")!;
  await page.goto(`/relatorio/${token}/v2?view=wrapped`);
  await expect(
    page.getByRole("button", { name: "Começar retrospectiva" }),
  ).toBeVisible();
  await expect(page.getByText(/Visualizando um relatório salvo/)).toBeVisible();
  await page.getByRole("button", { name: "Começar retrospectiva" }).click();
  await page
    .getByRole("button", { name: "Ver versão com estatísticas" })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Retrospectiva do grupo" }),
  ).toBeVisible();
  const screens = await page.locator(".story-progress button").count();
  for (let i = 0; i < screens; i++) {
    const bounds = await page.locator(".story-card").evaluate((card) => {
      const content = card.querySelector(".story-content")!,
        a = card.getBoundingClientRect(),
        b = content.getBoundingClientRect();
      return {
        overflow: getComputedStyle(card).overflow,
        inside:
          b.left >= a.left - 1 &&
          b.right <= a.right + 1 &&
          b.top >= a.top - 1 &&
          b.bottom <= a.bottom + 1,
        dialogScroll:
          document.querySelector(".story-overlay")!.scrollWidth > innerWidth,
      };
    });
    expect(bounds.overflow).toBe("hidden");
    expect(bounds.inside).toBe(true);
    expect(bounds.dialogScroll).toBe(false);
    if (i === 0)
      await page.screenshot({
        path: `test-results/${info.project.name}-wrapped-fit.png`,
      });
    if (i < screens - 1)
      await page
        .getByRole("button", { name: "Próxima tela", exact: true })
        .click();
  }
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Começar retrospectiva" }),
  ).toBeVisible();
  if (info.project.name === "mobile")
    await page.getByRole("button", { name: "Abrir navegação" }).click();
  await page
    .getByRole("link", { name: "Exportar e compartilhar", exact: true })
    .click();
  await expect(page.getByText("Meu grupo", { exact: true })).toBeVisible();
  expect(failures).toEqual([]);
});

test("selects an annual personal view, restores all years and lets each viewer choose their name", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByLabel("Selecionar arquivo de conversa").setInputFiles({
    name: "Anos.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "31/12/2025 23:58 - Ana: astronomia viagem\n31/12/2025 23:59 - Bruno: astronomia viagem\n01/01/2026 08:00 - Ana: futebol futebol 😂\n02/01/2026 08:00 - Ana: futebol futebol 😂\n02/01/2026 08:01 - Bruno: cinema cinema\n31/12/2026 23:59 - Carla: cinema cinema",
    ),
  });
  await expect(
    page.getByText("Relatório salvo na SunSaleAPI", { exact: true }),
  ).toBeVisible();
  const go = async (name: string) => {
    if (info.project.name === "mobile")
      await page.getByRole("button", { name: "Abrir navegação" }).click();
    await page.getByRole("link", { name, exact: true }).click();
  };
  await go("Retrospectiva NOVO");
  await expect(page.getByLabel("Ano da retrospectiva")).toHaveValue("2026");
  await page.getByLabel("Quem é você no grupo?").selectOption("Ana");
  await page.getByRole("button", { name: "Começar retrospectiva" }).click();
  await page
    .getByRole("button", { name: "Ir para tela 2", exact: true })
    .click();
  await expect(page.locator(".story-content strong")).toHaveText("4");
  await page
    .getByRole("button", { name: "Ir para tela 4", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "O papo também foi seu." }),
  ).toBeVisible();
  await expect(page.locator(".story-content strong")).toHaveText("2");
  await expect(page.locator(".story-content")).toContainText("50%");
  await page.screenshot({
    path: `test-results/${info.project.name}-personal-wrapped.png`,
  });
  await page
    .getByRole("button", { name: "Fechar retrospectiva", exact: true })
    .click();
  await page.getByLabel("Ano da retrospectiva").selectOption("2025");
  await page.getByLabel("Quem é você no grupo?").selectOption("Carla");
  await page.getByRole("button", { name: "Começar retrospectiva" }).click();
  await page
    .getByRole("button", { name: "Ir para tela 4", exact: true })
    .click();
  await expect(page.locator(".story-content strong")).toHaveText("0");
  await expect(page.locator(".story-content")).toContainText(
    "nenhuma mensagem registrada",
  );
  await page
    .getByRole("button", { name: "Fechar retrospectiva", exact: true })
    .click();
  await page.getByRole("button", { name: "Salvar nova versão" }).click();
  await expect(
    page.getByText("Relatório salvo na SunSaleAPI", { exact: true }),
  ).toBeVisible();
  const token = new URL(page.url()).searchParams.get("report")!;
  await page.goto(`/relatorio/${token}/v2?view=wrapped`);
  await expect(page.getByLabel("Ano da retrospectiva")).toHaveValue("2025");
  await expect(page.getByLabel("Quem é você no grupo?")).toHaveValue("");
  await page.getByLabel("Ano da retrospectiva").selectOption("2026");
  await page.getByLabel("Quem é você no grupo?").selectOption("Bruno");
  await go("Exportar e compartilhar");
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Baixar retrospectiva em texto" })
    .click();
  const body = readFileSync((await (await download).path())!, "utf8");
  expect(body).toContain("2026");
  expect(body).toContain("25%");
  expect(body).not.toMatch(/Ana|Bruno|Carla|astronomia/);
  expect(errors).toEqual([]);
});

test("shows generation failure without connection controls and offers a statistics fallback", async ({
  page,
}, info) => {
  let calls = 0;
  await page.route("**/Wpp/recap", async (route) => {
    calls++;
    await route.fulfill({ status: 503, json: { title: "Indisponível" } });
  });
  await page.goto("/");
  await page
    .getByLabel("Selecionar arquivo de conversa")
    .setInputFiles("tests/fixtures/android.txt");
  await expect(
    page.getByRole("heading", { name: /O papo rendeu/ }),
  ).toBeVisible();
  if (info.project.name === "mobile")
    await page.getByRole("button", { name: "Abrir navegação" }).click();
  await page
    .getByRole("link", { name: "Retrospectiva NOVO", exact: true })
    .click();
  await page.getByRole("button", { name: "Começar retrospectiva" }).click();
  await expect(page.getByRole("alert")).toContainText("indisponíveis");
  expect(calls).toBe(1);
  await expect(
    page.getByLabel("Token do projeto", { exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Ver versão com estatísticas" })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Retrospectiva do grupo" }),
  ).toBeVisible();
});

test("shows persistence failure and retries without losing the analysis", async ({
  page,
}) => {
  let fail = true;
  await page.route("**/Wpp/snapshot", async (route) => {
    if (fail) {
      fail = false;
      await route.fulfill({ status: 503, json: { success: false } });
    } else await route.fallback();
  });
  await page.goto("/");
  await page
    .getByLabel("Selecionar arquivo de conversa")
    .setInputFiles("tests/fixtures/android.txt");
  await expect(
    page.getByRole("heading", { name: /O papo rendeu/ }),
  ).toBeVisible();
  await expect(
    page.getByText("O relatório ainda não foi salvo", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Tentar salvar novamente" }).click();
  await expect(
    page.getByText("Relatório salvo na SunSaleAPI", { exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(/report=/);
});
