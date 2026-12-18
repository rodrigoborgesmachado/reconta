import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { classify, defaultOptions, parseChat } from "../src/core/parser";
import {
  analyze,
  canonicalName,
  comparePeople,
  defaultFilters,
  filterMessages,
} from "../src/core/analysis";
import { buildAwards, rankPeople } from "../src/core/awards";
import {
  emojis,
  laughPattern,
  longestStreak,
  meaningful,
  tokens,
} from "../src/core/text";
import { buildStories } from "../src/core/stories";
import { exportAnalysis } from "../src/core/privacy";
const fixture = (name: string) =>
  readFileSync(new URL(`./fixtures/${name}.txt`, import.meta.url), "utf8");
const android = parseChat(fixture("android"), {
  ...defaultOptions,
  dateOrder: "DMY",
});
describe("parser", () => {
  it("preserves Android system messages, unsaved phones and multiline text", () => {
    expect(android.messages).toHaveLength(9);
    expect(android.messages[0].kind).toBe("system");
    expect(android.messages[1].text).toContain(
      "\nsegunda linha: com dois pontos",
    );
    expect(android.participants).toContain("+55 34 99999-0000");
  });
  it("parses iOS, 12h, seconds and a year boundary", () => {
    const chat = parseChat(fixture("ios"), {
      ...defaultOptions,
      language: "en",
    });
    expect(chat.messages).toHaveLength(3);
    expect(new Date(chat.messages[0].timestamp).toISOString()).toBe(
      "2025-12-31T23:59:30.000Z",
    );
    expect(chat.messages[1].hour).toBe(0);
    expect(chat.messages[1].text).toBe("Happy new year!\ncontinued text");
    expect(chat.messages[2].kind).toBe("image");
  });
  it.each([
    "2026-12-18 10:00 - Ana: oi",
    "18.12.2026, 10:00 - Ana: oi",
    "18/12/26, 10:00 PM - Ana: oi",
  ])("parses date variants: %s", (line) => {
    const chat = parseChat(line);
    expect(chat.messages[0].day).toBe("2026-12-18");
  });
  it("reports ambiguous dates", () =>
    expect(parseChat("01/02/2026 10:00 - Ana: oi").warnings[0]).toContain(
      "ambíguas",
    ));
  it("preserves LRM and narrow spaces in headers correctly", () => {
    const chat = parseChat("\u200e[12/31/25, 11:59:30\u202fPM] Alice: hello", {
      ...defaultOptions,
      language: "en",
    });
    expect(chat.messages[0].hour).toBe(23);
  });
  it("skips impossible dates without appending their body to an earlier message", () => {
    const chat = parseChat(
      "18/12/2026 10:00 - Ana: oi\n31/02/2026 10:00 - Ana: inválida\ncontinuação inválida",
    );
    expect(chat.messages).toHaveLength(1);
    expect(chat.messages[0].text).toBe("oi");
    expect(chat.warnings.join()).toContain("ignorada");
  });
  it("recognizes editing and preserves original text", () =>
    expect(android.messages.find((m) => m.edited)?.text).toContain(
      "<mensagem editada>",
    ));
  it.each([
    ["<imagem omitida>", "image"],
    ["<vídeo omitido>", "video"],
    ["<áudio oculto>", "audio"],
    ["<figurinha omitida>", "sticker"],
    ["<GIF omitido>", "gif"],
    ["<documento omitido>", "document"],
    ["<Mídia oculta>", "media"],
    ["ENQUETE: bora?", "poll"],
    ["This message was deleted", "deleted"],
    ["vamos ver uma imagem depois", "text"],
  ])("classifies %s conservatively", (text, kind) =>
    expect(classify(text)).toBe(kind),
  );
});
describe("text", () => {
  it("counts words and removes URLs without modifying original text", () =>
    expect(tokens("Olá mundo! https://exemplo.com/a")).toEqual([
      "ola",
      "mundo",
    ]));
  it("removes language-specific stopwords", () => {
    expect(meaningful(tokens("the coffee and friends"), "en")).toEqual([
      "coffee",
      "friends",
    ]);
    expect(meaningful(tokens("o café com amigos"), "pt")).toEqual([
      "cafe",
      "amigos",
    ]);
  });
  it("counts composed emoji as one and separates adjacent emoji", () =>
    expect(emojis("👨‍👩‍👧‍👦😂😂👋🏽🇧🇷1️⃣")).toEqual([
      "👨‍👩‍👧‍👦",
      "😂",
      "😂",
      "👋🏽",
      "🇧🇷",
      "1️⃣",
    ]));
  it("counts laughter runs rather than letters", () =>
    expect("kkkkkkkk hahaha rsrsrs".match(laughPattern)).toHaveLength(3));
});
describe("statistics and rankings", () => {
  const a = analyze(android.messages);
  it("excludes system events from participant totals and separates unknown media", () => {
    expect(a.total).toBe(8);
    expect(a.kinds.media).toBe(1);
    expect(a.people).toHaveLength(3);
    expect(a.kinds.image).toBe(1);
    expect(a.kinds.poll).toBe(1);
    expect(a.kinds.deleted).toBe(1);
  });
  it("filters dates inclusively and selected participants", () => {
    expect(
      filterMessages(android.messages, {
        ...defaultFilters,
        start: "2026-01-02",
        end: "2026-01-02",
      }),
    ).toHaveLength(2);
    expect(
      analyze(android.messages, { ...defaultFilters, participants: ["Ana"] })
        .total,
    ).toBe(4);
  });
  it("counts system separately when requested", () =>
    expect(
      analyze(android.messages, { ...defaultFilters, excludeSystem: false })
        .system,
    ).toBe(1));
  it("normalizes aliases including chains", () => {
    expect(canonicalName("A", { A: "B", B: "C" })).toBe("C");
    expect(
      analyze(android.messages, {
        ...defaultFilters,
        aliases: { Bruno: "Ana" },
      }).people.find((p) => p.name === "Ana")?.messages,
    ).toBe(7);
  });
  it("does not loop on alias cycles", () =>
    expect(["A", "B"]).toContain(canonicalName("A", { A: "B", B: "A" })));
  it("preserves ties with competition ranks and zero gap", () => {
    const rows = rankPeople(a.people, () => 2);
    expect(rows.map((r) => r.rank)).toEqual([1, 1, 1]);
    expect(rows.map((r) => r.gap)).toEqual([0, 0, 0]);
  });
  it("requires minimum participation for averages", () =>
    expect(
      buildAwards(a.people).find((aw) => aw.id === "writer")?.ranking,
    ).toEqual([]));
  it("defines every requested award including the trophy collector", () =>
    expect(buildAwards(a.people)).toHaveLength(23));
  it("builds sessions and a meaningful top peak", () => {
    expect(a.sessions.length).toBe(4);
    expect([...a.daily].sort((x, y) => y.count - x.count)[0]).toEqual({
      name: "2026-01-01",
      count: 5,
    });
    expect(a.sessions[0].score).toBeGreaterThan(0);
  });
  it("finds explicit mentions and labels temporal proximity separately", () => {
    expect(a.edges).toContainEqual({
      source: "Bruno",
      target: "Ana",
      count: 1,
      type: "mention",
    });
    expect(a.edges.some((e) => e.type === "proximity")).toBe(true);
  });
  it("computes streaks and absolute/relative differences", () => {
    expect(longestStreak(["2026-01-01", "2026-01-02", "2026-01-04"])).toBe(2);
    const ana = a.people.find((p) => p.name === "Ana")!,
      bruno = a.people.find((p) => p.name === "Bruno")!;
    expect(comparePeople(ana, bruno).absolute).toBe(1);
    expect(comparePeople(ana, bruno).percent).toBeCloseTo(100 / 3);
  });
  it("generates stories only from current data and omits excluded moments", () => {
    const stories = buildStories(a, "Teste", "Neutro", {
      [a.sessions[0].id]: { excluded: true },
    });
    expect(stories.find((s) => s.id === "numbers")?.value).toBe("8");
    expect(
      stories.find((s) => s.id === `moment-${a.sessions[0].id}`),
    ).toBeUndefined();
  });
  it("handles an empty period without NaN or fabricated winners", () => {
    const empty = analyze(android.messages, {
      ...defaultFilters,
      start: "2030-01-01",
    });
    expect(empty.total).toBe(0);
    expect(empty.days).toBe(0);
    expect(empty.awards.every((a) => a.ranking.length === 0)).toBe(true);
  });
  it("anonymizes exported names, removes excluded participants and suppresses original quotes", () => {
    const safe = exportAnalysis(android.messages, defaultFilters, true, [
      "Bruno",
    ]);
    expect(safe.total).toBe(5);
    expect(safe.people.every((p) => p.name.startsWith("Participante "))).toBe(
      true,
    );
    expect(safe.people.every((p) => p.longest === "")).toBe(true);
    expect(
      JSON.stringify(buildStories(safe, "Meu grupo", "Neutro")),
    ).not.toContain("Bruno");
  });
  it("handles special dictionary keys as words and participants", () => {
    const parsed = parseChat(
      "18/12/2026 10:00 - constructor: constructor constructor\n18/12/2026 10:01 - __proto__: oi",
    );
    expect(analyze(parsed.messages).total).toBe(2);
    expect(analyze(parsed.messages).wordCounts).toContainEqual({
      name: "constructor",
      count: 2,
    });
  });
});
