import { useEffect, useState } from "react";
import { number } from "../core/stories";
export default function AnimatedValue({ value }: { value: string }) {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    if (
      !/^[\d.,]+$/.test(value) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setDisplay(value);
      return;
    }
    const end = Number(value.replace(/\./g, "").replace(",", "."));
    if (!Number.isFinite(end)) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 850);
      setDisplay(
        t === 1 ? value : number(Math.round(end * (1 - (1 - t) ** 3))),
      );
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span aria-label={value}>{display}</span>;
}
