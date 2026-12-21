import { useEffect } from "react";
export function useDialogAccessibility() {
  useEffect(() => {
    let dialog: HTMLElement | null = null,
      previous: HTMLElement | null = null;
    const focusable =
      'button:not([disabled]),a[href],input:not([disabled]),select,textarea,[tabindex="0"]';
    const observe = () => {
      const next =
        [...document.querySelectorAll<HTMLElement>('[role="dialog"]')].at(-1) ||
        null;
      if (next === dialog) return;
      if (next) {
        previous = document.activeElement as HTMLElement;
        dialog = next;
        requestAnimationFrame(() =>
          dialog?.querySelector<HTMLElement>(focusable)?.focus(),
        );
      } else {
        dialog = null;
        previous?.focus();
      }
    };
    const observer = new MutationObserver(observe);
    observer.observe(document.body, { subtree: true, childList: true });
    const key = (e: KeyboardEvent) => {
      if (!dialog) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        dialog
          .querySelector<HTMLButtonElement>('button[aria-label^="Fechar"]')
          ?.click();
        return;
      }
      if (e.key !== "Tab") return;
      const nodes = [...dialog.querySelectorAll<HTMLElement>(focusable)].filter(
        (n) => n.getClientRects().length,
      );
      if (!nodes.length) return;
      const first = nodes[0],
        last = nodes[nodes.length - 1];
      if (
        e.shiftKey &&
        (document.activeElement === first ||
          !dialog.contains(document.activeElement))
      ) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      observer.disconnect();
      document.removeEventListener("keydown", key);
    };
  }, []);
}
