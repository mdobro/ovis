import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export interface PiKeyFacts {
  /** the host's `process.platform`, or "win32" for a pane on a Windows host */
  platform?: string;
  env?: Record<string, string | undefined>;
  /** the text of /proc/version, read only on Linux to tell WSL */
  procVersion?: () => string;
  /** Pi's keybindings.json text; undefined when there is none */
  keybindings?: (agentDir: string) => string | undefined;
}

/**
 * Pi binds "queue a follow-up message" to Alt+Enter, but to Ctrl+Q on Windows and WSL (Windows Terminal takes Alt+Enter),
 * and `keybindings.json` in its agent directory overrides either. Alt+Enter on WSL is not a Pi key at all: the text typed
 * stays in the box unsent.
 */
export function piFollowUpKey(windowsHost = false, facts: PiKeyFacts = {}): string {
  const platform = facts.platform ?? process.platform, env = facts.env ?? process.env;
  const agentDir = env.PI_CODING_AGENT_DIR || join(env.HOME || homedir(), ".pi", "agent");
  try {
    const raw = (facts.keybindings ?? ((dir: string) => { try { return readFileSync(join(dir, "keybindings.json"), "utf8"); } catch { return undefined; } }))(agentDir);
    const bound = raw === undefined ? undefined : (JSON.parse(raw) as Record<string, unknown>)["app.message.followUp"];
    const key = Array.isArray(bound) ? bound.find((item): item is string => typeof item === "string") : bound;
    if (typeof key === "string" && key) return key;
  } catch { /* unreadable settings: Pi's defaults */ }
  return windowsHost || platform === "win32" || isWsl(platform, env, facts.procVersion) ? "ctrl+q" : "alt+enter";
}

function isWsl(platform: string, env: Record<string, string | undefined>, procVersion?: () => string): boolean {
  if (platform !== "linux") return false;
  if (env.WSL_DISTRO_NAME || env.WSL_INTEROP || env.WSLENV) return true;
  try { return /microsoft|wsl/iu.test((procVersion ?? (() => readFileSync("/proc/version", "utf8")))()); } catch { return false; }
}
