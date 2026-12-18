import type { Count, Person } from "./types";
export interface Period {
  start: string;
  end: string;
}
export function comparePeriods(daily: Count[], first: Period, second: Period) {
  const total = (p: Period) =>
    daily.reduce(
      (sum, d) => sum + (d.name >= p.start && d.name <= p.end ? d.count : 0),
      0,
    );
  const days = (p: Period) =>
    p.start && p.end && p.start <= p.end
      ? Math.round((Date.parse(p.end) - Date.parse(p.start)) / 86400000) + 1
      : 0;
  const a = total(first),
    b = total(second),
    daysA = days(first),
    daysB = days(second);
  return {
    first: a,
    second: b,
    difference: b - a,
    percent: a ? ((b - a) / a) * 100 : null,
    averageFirst: daysA ? a / daysA : 0,
    averageSecond: daysB ? b / daysB : 0,
  };
}
export function participantGrowth(people: Person[], months: string[]) {
  if (months.length < 2) return [];
  const first = months[0],
    last = months[months.length - 1];
  return people
    .map((p) => {
      const before = p.months[first] || 0,
        after = p.months[last] || 0;
      return {
        name: p.name,
        before,
        after,
        difference: after - before,
        percent: before ? ((after - before) / before) * 100 : null,
      };
    })
    .sort(
      (a, b) => b.difference - a.difference || a.name.localeCompare(b.name),
    );
}
