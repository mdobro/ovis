import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createElement, type RefObject } from "react";
import { openPage, type Page } from "./page.fixture.ts";
import type { GhosttyTerminal } from "./ghostty/terminal.ts";
import { SETTLE_FALLBACK_MS } from "./ghostty/settledCursor.ts";
import { usePanelLift } from "./usePanelLift.ts";

describe("usePanelLift", () => {
  let page: Page;
  beforeEach(() => { page = openPage(); });
  afterEach(async () => { await page.render(null); await page.close(); });

  it("keeps the grid's lift while a redraw's cursor sits at the top, and follows the settled row", async () => {
    const element = document.createElement("div");
    const host = document.createElement("div");
    const listeners: (() => void)[] = [];
    const state = { cursorY: 28, sync: false, shown: true };
    element.getBoundingClientRect = () => ({ top: 0, height: 300 }) as DOMRect;
    host.getBoundingClientRect = () => ({ top: 0 }) as DOMRect;
    const term = {
      element, rows: 30,
      get synchronizedOutput() { return state.sync; },
      get cursorShown() { return state.shown; },
      get buffer() { return { active: { viewportY: 0, baseY: 0, get cursorY() { return state.cursorY; } } }; },
      onWriteParsed: (listener: () => void) => { listeners.push(listener); return { dispose() {} }; },
      onResize: () => ({ dispose() {} }),
    } as unknown as GhosttyTerminal;
    const write = (): void => { for (const listener of listeners) listener(); };
    const refs = { termRef: { current: term } as RefObject<GhosttyTerminal | null>, hostRef: { current: host } as RefObject<HTMLDivElement | null> };
    await page.render(createElement(() => { usePanelLift({ panelTop: 100, paneId: "p", ...refs }); return null; }));
    const lifted = element.style.transform;
    expect(lifted).toBe("translateY(-190px)");

    // a redraw: synchronized update open, cursor hidden and homed at row 0
    state.sync = true; state.shown = false; state.cursorY = 0;
    write();
    expect(element.style.transform).toBe(lifted);

    // it settles on the input row
    state.sync = false; state.shown = true; state.cursorY = 28;
    write();
    expect(element.style.transform).toBe(lifted);

    // a program that keeps its cursor hidden is followed after the wait
    state.shown = false; state.cursorY = 5;
    write();
    expect(element.style.transform).toBe(lifted);
    const deadline = Date.now() + SETTLE_FALLBACK_MS * 5;
    while (element.style.transform === lifted && Date.now() < deadline) await Bun.sleep(25);
    expect(element.style.transform).not.toBe(lifted);
  });
});
