import type { Analysis, Story } from "../core/types";
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const safeCell = (value: string | number) =>
  `"${String(value)
    .replace(/^[=+@\-\t\r]/, "'$&")
    .replace(/"/g, '""')}"`;
export function exportStats(
  a: Analysis,
  format: "csv" | "json",
  anonymous: boolean,
) {
  const people = a.people.map((p, i) => ({
    nome: anonymous ? `Participante ${i + 1}` : p.name,
    mensagens: p.messages,
    palavras: p.words,
    caracteres: p.characters,
    emojis: p.emojis,
    links: p.links,
    diasAtivos: p.days,
  }));
  const content =
    format === "json"
      ? JSON.stringify(
          {
            periodo: { inicio: a.start, fim: a.end },
            total: a.total,
            participantes: people,
            atividade: a.daily,
            midias: a.kinds,
          },
          null,
          2,
        )
      : "\uFEFF" +
        [
          [
            "Participante",
            "Mensagens",
            "Palavras",
            "Caracteres",
            "Emojis",
            "Links",
            "Dias ativos",
          ],
          ...people.map((p) => Object.values(p)),
        ]
          .map((row) => row.map(safeCell).join(";"))
          .join("\r\n");
  download(
    new Blob([content], {
      type: format === "json" ? "application/json" : "text/csv;charset=utf-8",
    }),
    `reconta-estatisticas.${format}`,
  );
}
export function shareText(stories: Story[]) {
  return (
    "🏆 *RECONTA · RETROSPECTIVA DO GRUPO*\n\n" +
    stories
      .map(
        (s) =>
          `*${s.eyebrow}*\n${s.title}\n${s.value}\n${s.detail}${s.commentary ? "\n" + s.commentary : ""}`,
      )
      .join("\n\n━━━━━━━━━━━━\n\n")
  );
}
export async function exportCard(node: HTMLElement, name = "reconta-card.png") {
  const { toPng } = await import("html-to-image");
  const data = await toPng(node, {
    pixelRatio: 2,
    cacheBust: false,
    filter: (node) =>
      !(
        node instanceof Element &&
        node.classList.contains("memory-source-button")
      ),
  });
  const a = document.createElement("a");
  a.href = data;
  a.download = name;
  a.click();
}
export async function exportStories(
  stories: Story[],
  format: "pdf" | "zip",
  ratio: "square" | "story" | "wide",
) {
  const [{ jsPDF }, { default: JSZip }] = await Promise.all([
    import("jspdf"),
    import("jszip"),
  ]);
  const [width, height] =
    ratio === "square"
      ? [1080, 1080]
      : ratio === "wide"
        ? [1600, 900]
        : [1080, 1920];
  const zip = new JSZip(),
    pdf = new jsPDF({
      orientation: width > height ? "landscape" : "portrait",
      unit: "px",
      format: [width, height],
    });
  const colors: Record<string, string> = {
    lime: "#d4f969",
    purple: "#bfa5f7",
    orange: "#ffb175",
    pink: "#f8a8cf",
  };
  for (let i = 0; i < stories.length; i++) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas indisponível.");
    ctx.fillStyle = colors[stories[i].color] || colors.lime;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = "#18271d";
    if (stories[i].layout === "spotlight") {
      ctx.beginPath();
      ctx.arc(width * 0.85, height * 0.75, width * 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (stories[i].layout === "minimal") {
      ctx.fillRect(45, 65, 6, height - 130);
    } else {
      ctx.translate(width * 0.9, height * 0.85);
      for (let ray = 0; ray < 8; ray++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-8, -width * 0.25, 16, width * 0.5);
      }
    }
    ctx.restore();
    ctx.fillStyle = "#18271d";
    let y = height * 0.18,
      drawing = false;
    const text = (value: string, size: number) => {
      ctx.font = `700 ${size}px system-ui`;
      let line = "";
      for (const word of value.split(/\s+/)) {
        if (ctx.measureText(line + " " + word).width > width - 160) {
          if (drawing) ctx.fillText(line, 80, y);
          y += size * 1.3;
          line = word;
        } else line += (line ? " " : "") + word;
      }
      if (drawing) ctx.fillText(line, 80, y);
      y += size * 1.7;
    };
    const content = () => {
      text(stories[i].eyebrow, 26);
      text(stories[i].title, Math.min(width * 0.065, 85));
      if (stories[i].value)
        text(
          stories[i].value,
          stories[i].value.length > 100
            ? 40
            : stories[i].value.length > 40
              ? 60
              : Math.min(width * 0.09, 110),
        );
      text(stories[i].detail, 32);
      if (stories[i].commentary) text(stories[i].commentary!, 28);
    };
    content();
    const start = height * 0.18,
      scale = Math.min(1, (height - 140 - start) / Math.max(1, y - start));
    ctx.save();
    ctx.translate(80, start);
    ctx.scale(scale, scale);
    ctx.translate(-80, -start);
    y = start;
    drawing = true;
    content();
    ctx.restore();
    ctx.font = "24px system-ui";
    ctx.fillText(`RECONTA  /  ${i + 1}`, 80, height - 65);
    const data = canvas.toDataURL("image/png");
    zip.file(
      `${String(i + 1).padStart(2, "0")}-${stories[i].id}.png`,
      data.split(",")[1],
      { base64: true },
    );
    if (i)
      pdf.addPage([width, height], width > height ? "landscape" : "portrait");
    pdf.addImage(data, "PNG", 0, 0, width, height);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  if (format === "pdf") pdf.save("reconta-retrospectiva.pdf");
  else
    download(
      await zip.generateAsync({ type: "blob" }),
      "reconta-retrospectiva.zip",
    );
}
