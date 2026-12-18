import { expect, it } from "bun:test";
import { piFollowUpKey } from "./pi-keys.ts";

const none = () => undefined;
it("uses Alt+Enter on plain Linux and macOS", () => {
  expect(piFollowUpKey(false, { platform: "linux", env: {}, procVersion: () => "Linux version 6.1 gcc", keybindings: none })).toBe("alt+enter");
  expect(piFollowUpKey(false, { platform: "darwin", env: {}, keybindings: none })).toBe("alt+enter");
});
it("uses Ctrl+Q on Windows and WSL, as Pi does", () => {
  expect(piFollowUpKey(false, { platform: "win32", env: {}, keybindings: none })).toBe("ctrl+q");
  expect(piFollowUpKey(true, { platform: "linux", env: {}, procVersion: () => "Linux", keybindings: none })).toBe("ctrl+q");
  expect(piFollowUpKey(false, { platform: "linux", env: { WSL_DISTRO_NAME: "Ubuntu" }, keybindings: none })).toBe("ctrl+q");
  expect(piFollowUpKey(false, { platform: "linux", env: {}, procVersion: () => "Linux version 6.6-microsoft-standard-WSL2", keybindings: none })).toBe("ctrl+q");
});
it("follows a keybindings.json override in the agent directory", () => {
  const dirs: string[] = [];
  const facts = (json: string) => ({ platform: "linux", env: { PI_CODING_AGENT_DIR: "/agent" }, procVersion: () => "Linux", keybindings: (dir: string) => (dirs.push(dir), json) });
  expect(piFollowUpKey(false, facts('{"app.message.followUp":["ctrl+j","alt+enter"]}'))).toBe("ctrl+j");
  expect(piFollowUpKey(false, facts('{"app.message.followUp":"ctrl+k"}'))).toBe("ctrl+k");
  expect(piFollowUpKey(false, facts("not json"))).toBe("alt+enter");
  expect(dirs[0]).toBe("/agent");
});
