// Keeps the Populi API key in the operating system's own secret store,
// using the tools every system already has (no native modules):
//   macOS   - the login Keychain, via `security`
//   Windows - DPAPI (encrypted for this Windows user), via PowerShell
//   Linux   - the Secret Service, via `secret-tool`
// If none is available, the key is kept in a file only this user can read.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SERVICE = "Populi Connector";

function run(cmd: string, args: string[], input?: string): Promise<{ code: number; out: string; err: string }> {
  return new Promise((resolve) => {
    let out = "";
    let err = "";
    let p;
    try {
      p = spawn(cmd, args, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    } catch (e: any) {
      return resolve({ code: -1, out: "", err: String(e?.message ?? e) });
    }
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", (e) => resolve({ code: -1, out, err: String(e.message) }));
    p.on("close", (code) => resolve({ code: code ?? -1, out, err }));
    p.stdin.end(input ?? "");
  });
}

const PS = ["-NoProfile", "-NonInteractive", "-Command"];
const PS_PROTECT =
  "Add-Type -AssemblyName System.Security; $s=[Console]::In.ReadToEnd();" +
  "[Convert]::ToBase64String([Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes($s),$null,'CurrentUser'))";
const PS_UNPROTECT =
  "Add-Type -AssemblyName System.Security; $s=[Console]::In.ReadToEnd().Trim();" +
  "[Text.Encoding]::UTF8.GetString([Security.Cryptography.ProtectedData]::Unprotect([Convert]::FromBase64String($s),$null,'CurrentUser'))";

export type KeyStorage = "keychain" | "dpapi" | "secret-service" | "file";

export class KeyStore {
  constructor(private dir: string) {}

  private file(name: string) {
    return join(this.dir, name);
  }

  /** Saves the key for a site; returns where it went. */
  /** POPULI_CONNECTOR_KEYSTORE=file skips the system store (tests, portable use). */
  private get fileOnly() {
    return process.env.POPULI_CONNECTOR_KEYSTORE === "file";
  }

  async save(site: string, key: string): Promise<KeyStorage> {
    await this.remove(site);
    if (this.fileOnly) {
      // fall through to the file
    } else if (process.platform === "darwin") {
      // -w as the last option makes `security` read the password from the terminal;
      // giving it in argv is the documented non-interactive form.
      // Sent on stdin to `security -i`, so the key never appears in the
      // process list. Site and key are restricted to safe characters.
      if (/^https:\/\/[a-z0-9.-]+$/.test(site) && /^sk_[A-Za-z0-9_]+$/.test(key)) {
        const r = await run("security", ["-i"], `add-generic-password -U -s "${SERVICE}" -a "${site}" -w "${key}"\n`);
        const check = await run("security", ["find-generic-password", "-s", SERVICE, "-a", site, "-w"]);
        if (r.code === 0 && check.out.trim() === key) return "keychain";
      }
    } else if (process.platform === "win32") {
      const r = await run("powershell.exe", [...PS, PS_PROTECT], key);
      if (r.code === 0 && r.out.trim()) {
        writeFileSync(this.file("key.dpapi"), JSON.stringify({ site, data: r.out.trim() }), { mode: 0o600 });
        return "dpapi";
      }
    } else {
      const r = await run("secret-tool", ["store", "--label", `${SERVICE} (${site})`, "service", SERVICE, "site", site], key);
      if (r.code === 0) return "secret-service";
    }
    writeFileSync(this.file("key.txt"), JSON.stringify({ site, key }), { mode: 0o600 });
    return "file";
  }

  async load(site: string): Promise<string | null> {
    if (this.fileOnly) {
      // file only
    } else if (process.platform === "darwin") {
      const r = await run("security", ["find-generic-password", "-s", SERVICE, "-a", site, "-w"]);
      if (r.code === 0 && r.out.trim()) return r.out.trim();
    } else if (process.platform === "win32") {
      const f = this.file("key.dpapi");
      if (existsSync(f)) {
        const { site: s, data } = JSON.parse(readFileSync(f, "utf8"));
        if (s === site) {
          const r = await run("powershell.exe", [...PS, PS_UNPROTECT], data);
          if (r.code === 0 && r.out.trim()) return r.out.trim();
        }
      }
    } else {
      const r = await run("secret-tool", ["lookup", "service", SERVICE, "site", site]);
      if (r.code === 0 && r.out.trim()) return r.out.trim();
    }
    const f = this.file("key.txt");
    if (existsSync(f)) {
      const { site: s, key } = JSON.parse(readFileSync(f, "utf8"));
      if (s === site) return key;
    }
    return null;
  }

  async remove(site: string): Promise<void> {
    if (this.fileOnly) {
      // file only
    } else if (process.platform === "darwin") await run("security", ["delete-generic-password", "-s", SERVICE, "-a", site]);
    else if (process.platform !== "win32") await run("secret-tool", ["clear", "service", SERVICE, "site", site]);
    for (const n of ["key.dpapi", "key.txt"]) rmSync(this.file(n), { force: true });
  }
}
