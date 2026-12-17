// Settings live in a per-user folder outside the extension, so updating
// or reinstalling the extension keeps them:
//   macOS   ~/Library/Application Support/Populi Connector
//   Windows %APPDATA%\Populi Connector
//   Linux   $XDG_CONFIG_HOME/populi-connector (~/.config/populi-connector)
// POPULI_CONNECTOR_HOME overrides the folder (tests, portable use).
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { DEFAULT_ON, EDIT_CATEGORIES, type CategoryId } from "./categories.ts";

export function dataDir(): string {
  const env = process.env.POPULI_CONNECTOR_HOME;
  let d: string;
  if (env) d = env;
  else if (process.platform === "darwin") d = join(homedir(), "Library", "Application Support", "Populi Connector");
  else if (process.platform === "win32") d = join(process.env.APPDATA ?? join(homedir(), "AppData", "Roaming"), "Populi Connector");
  else d = join(process.env.XDG_CONFIG_HOME ?? join(homedir(), ".config"), "populi-connector");
  mkdirSync(d, { recursive: true });
  return d;
}

export interface Settings {
  /** https://<school>.populiweb.com, or a sandbox address. */
  site: string;
  /** Edit categories switched on. */
  edits: Record<CategoryId, boolean>;
  /** Whether deleting/removing anything may be proposed at all. */
  allowDeletes: boolean;
  /** Optional folder on a school shared drive for shared learnings. */
  sharedDir: string;
  /** Random id for this install, used only to name its file in the shared folder. */
  installId: string;
  /** What the person said their name is (shown in previews and the audit log). */
  userName: string;
  /** Where the key is stored, for display. */
  keyStorage?: string;
  /** Set by "test connection": the site answered as a sandbox. */
  sandbox?: boolean;
}

export function defaults(): Settings {
  const edits = Object.fromEntries(EDIT_CATEGORIES.map((c) => [c.id, DEFAULT_ON.includes(c.id)])) as Record<CategoryId, boolean>;
  return { site: "", edits, allowDeletes: false, sharedDir: "", installId: randomBytes(6).toString("hex"), userName: "", sandbox: undefined };
}

export function loadSettings(dir = dataDir()): Settings {
  const f = join(dir, "settings.json");
  const d = defaults();
  if (!existsSync(f)) {
    saveSettings(d, dir);
    return d;
  }
  try {
    const s = JSON.parse(readFileSync(f, "utf8"));
    return { ...d, ...s, edits: { ...d.edits, ...(s.edits ?? {}) } };
  } catch {
    return d;
  }
}

export function saveSettings(s: Settings, dir = dataDir()) {
  const f = join(dir, "settings.json");
  writeFileSync(f + ".tmp", JSON.stringify(s, null, 2));
  renameSync(f + ".tmp", f);
}
