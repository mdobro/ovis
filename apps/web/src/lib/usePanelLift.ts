import { useLayoutEffect, type RefObject } from "react";
import type { GhosttyTerminal } from "./ghostty/terminal.ts";
import { SettledCursor } from "./ghostty/settledCursor.ts";
import { viewRows } from "./terminalScreen.ts";

/** While a key-bar panel floats over the grid's last rows (`panelTop`, its top edge), the grid moves up under it. */
export function usePanelLift({ panelTop, paneId, termRef, hostRef }: { panelTop: number | null; paneId: string | null; termRef: RefObject<GhosttyTerminal | null>; hostRef: RefObject<HTMLDivElement | null> }): void {
  useLayoutEffect(() => {
    const term = termRef.current;
    const element = term?.element;
    const host = hostRef.current;
    if (!term || !element || !host || panelTop === null) return;
    // a redraw parks the cursor at the top while it repaints: the grid keeps its lift until the frame settles
    const settled = new SettledCursor(term, () => place());
    const place = (): void => {
      if (!settled.ready()) return;
      element.style.transform = "";
      // not while history is read (the cursor is off the view) nor over a folded grid, drawn in rows of its own
      const rows = viewRows(term);
      if (rows.viewportY !== rows.baseY || host.querySelector(".terminal-fold") !== null) return;
      const screen = element.querySelector<HTMLElement>(".xterm-screen") ?? element;
      const box = screen.getBoundingClientRect();
      const row = box.height / term.rows;
      const cursorBottom = box.top + (rows.cursorY + 1) * row;
      // never past the host's top: the cursor's row stays inside the pane
      const shift = Math.min(Math.ceil(cursorBottom - panelTop), Math.floor(cursorBottom - row - host.getBoundingClientRect().top));
      if (shift > 0) element.style.transform = `translateY(${-shift}px)`;
    };
    place();
    const written = term.onWriteParsed(place);
    const resized = term.onResize(place);
    host.addEventListener("scroll", place, { passive: true });
    return () => { settled.dispose(); written.dispose(); resized.dispose(); host.removeEventListener("scroll", place); element.style.transform = ""; };
    // a terminal another pane brings while a panel is open is lifted, and the one it replaced let go
  }, [panelTop, paneId]);
}
