import { afterEach, describe, expect, test } from "bun:test";
import { SETTLE_FALLBACK_MS, SettledCursor } from "./settledCursor.ts";

const gates: SettledCursor[] = [];
afterEach(() => { for (const gate of gates.splice(0)) gate.dispose(); });

function gate(state: { synchronizedOutput: boolean; cursorShown: boolean }) {
  let clock = 0;
  const made = new SettledCursor(state, () => {}, () => clock);
  gates.push(made);
  return { made, advance: (ms: number) => { clock += ms; } };
}

describe("SettledCursor", () => {
  test("follows a shown cursor outside a synchronized update", () => {
    expect(gate({ synchronizedOutput: false, cursorShown: true }).made.ready()).toBe(true);
  });

  test("never follows inside a synchronized update, even after the hidden-cursor wait", () => {
    const state = { synchronizedOutput: true, cursorShown: false };
    const { made, advance } = gate(state);
    expect(made.ready()).toBe(false);
    advance(SETTLE_FALLBACK_MS * 3);
    expect(made.ready()).toBe(false);
    state.synchronizedOutput = false;
    expect(made.ready()).toBe(true);
  });

  test("a cursor kept hidden is followed between redraws once the wait is over", () => {
    const state = { synchronizedOutput: false, cursorShown: false };
    const { made, advance } = gate(state);
    expect(made.ready()).toBe(false);
    advance(SETTLE_FALLBACK_MS);
    expect(made.ready()).toBe(true);
    state.synchronizedOutput = true;
    expect(made.ready()).toBe(false);
    state.synchronizedOutput = false;
    expect(made.ready()).toBe(true);
  });

  test("showing the cursor again restarts the wait for the next hide", () => {
    const state = { synchronizedOutput: false, cursorShown: false };
    const { made, advance } = gate(state);
    made.ready();
    advance(SETTLE_FALLBACK_MS);
    expect(made.ready()).toBe(true);
    state.cursorShown = true;
    expect(made.ready()).toBe(true);
    state.cursorShown = false;
    expect(made.ready()).toBe(false);
  });
});
