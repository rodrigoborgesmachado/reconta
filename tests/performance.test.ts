import { expect, it } from "vitest";
import { analyze } from "../src/core/analysis";
import { defaultOptions, parseChat } from "../src/core/parser";
it("parses and aggregates over 100 thousand synthetic messages without truncation", () => {
  const count = Number(process.env.WPP_PERF_COUNT) || 100_100,
    lines = Array.from({ length: count }, (_, i) => {
      const time = new Date(Date.UTC(2026, 0, 1) + i * 60000);
      return `${time.toISOString().slice(0, 10)} ${time.toISOString().slice(11, 16)} - Pessoa ${i % 10}: café projeto kkkkk 😂`;
    });
  const started = performance.now(),
    parsed = parseChat(lines.join("\n"), {
      ...defaultOptions,
      dateOrder: "YMD",
    }),
    a = analyze(parsed.messages);
  expect(a.total).toBe(count);
  expect(a.people).toHaveLength(10);
  expect(a.emojis).toBe(count);
  expect(a.people.reduce((n, p) => n + p.messages, 0)).toBe(count);
  console.info(
    `Synthetic ${count}: ${Math.round(performance.now() - started)}ms; heap ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`,
  );
}, 120_000);
