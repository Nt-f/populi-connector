// Guarded edits. Claude can only *propose* an edit. The edit is applied
// when the person presses Apply on the approval card (an MCP App), which
// calls an app-only tool with a one-time token that the model never sees
// (it travels in the tool result's _meta, which hosts give only to the
// card). The token is bound to the exact route, path and parameters that
// were previewed, so nothing else can be applied with it.
//
// Where the host cannot show the card but can ask the person directly
// (MCP elicitation), the same preview is shown as a yes/no question.
import { randomBytes, timingSafeEqual } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { categoryOf, isDelete, type Category } from "./categories.ts";
import { describeRoute, showRouteFor, type Route } from "./catalog.ts";
import type { Json } from "./populi.ts";
import type { Settings } from "./settings.ts";

export interface Change {
  field: string;
  now?: string;
  after?: string;
}

/** Actions that are hard to take back even when they don't delete anything. */
export function isIrreversible(r: { path: string; op: string }): boolean {
  const last = r.path.split("/").filter(Boolean).pop() ?? "";
  return /^(finalize|submit|post|repost|void|reverse|apply|invoice|hard_delete|mark_deceased|request)/.test(last) || /^(finalize|submit|invoice)/i.test(r.op);
}

/** What the change does, in words taken from the API documentation, not from Claude. */
export function actionText(route: Route, path: string, modelName?: string): string {
  const what = route.description && route.description.length < 120 ? route.description.replace(/\.$/, "") : `${modelName ?? route.model}: ${route.op}`;
  return `${what} (${route.method} ${path})`;
}

export interface PendingEdit {
  id: string;
  /** Server-written description of the call; Claude's summary is shown under it. */
  action: string;
  irreversible: boolean;
  token: string;
  route: Route;
  path: string;
  params: Record<string, Json>;
  summary: string;
  category: Category;
  destructive: boolean;
  sandbox: boolean | undefined;
  site: string;
  /** Fingerprint of the key the change was previewed with. */
  keyId: string;
  /** The person or record the edit is about, for the card's heading. */
  subject?: string;
  changes: Change[];
  before?: unknown;
  createdAt: number;
  expiresAt: number;
  status: "pending" | "applying" | "applied" | "cancelled" | "failed" | "uncertain" | "expired";
  outcome?: string;
}

const TTL = 30 * 60_000;

/** Why an edit route may not be proposed under the current settings, or null. */
export function blockedReason(route: Route, s: Settings): string | null {
  if (route.kind !== "edit") return null;
  const cat = categoryOf(route.model);
  if (cat.locked) return `Not allowed from Claude: "${cat.label}" changes are never made through this connector. Do them in Populi itself.`;
  if (!s.edits[cat.id])
    return `Blocked by your connector settings: "${cat.label}" changes are switched off. You can switch them on in the Populi setup panel (say "open Populi setup"). Your Populi roles must also allow it.`;
  const tagUntag = route.model === "tags" && /remove/.test(route.path);
  if (isDelete(route) && !tagUntag && !s.allowDeletes)
    return `Blocked by your connector settings: deleting and removing records is switched off. You can switch it on in the Populi setup panel (say "open Populi setup").`;
  return null;
}

// Values are shown in full: a label could hide what is really being sent.
const show = (v: unknown): string => {
  if (v === undefined) return "";
  if (v === null) return "(empty)";
  if (typeof v === "object") {
    const s = JSON.stringify(v);
    return s.length > 400 ? s.slice(0, 397) + "…" : s;
  }
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return String(v);
};

// Bookkeeping fields nobody needs to see on a "remove" card.
const NOISE = new Set(["object", "sandbox", "api_version", "id", "owner_type", "most_recent_by_type", "system", "synced_from", "import_id", "report_data"]);

const human = (k: string) => k.replace(/_id$/, "").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

/** Field-by-field before/after for the card. */
export function diff(route: Route, params: Record<string, Json>, before: unknown, destructive: boolean): Change[] {
  const b = (before && typeof before === "object" && !Array.isArray(before) ? before : {}) as Record<string, unknown>;
  const changes: Change[] = [];
  if (destructive && before) {
    for (const [k, v] of Object.entries(b)) {
      if (NOISE.has(k) || /(_id|_at|_by)$/.test(k) || v === null || v === "" || typeof v === "object") continue;
      changes.push({ field: human(k), now: show(v), after: "(removed)" });
      if (changes.length >= 6) break;
    }
  }
  for (const [k, v] of Object.entries(params)) {
    if (k === "actions" && v && typeof v === "object") {
      for (const [ak, av] of Object.entries(v)) changes.push({ field: `Also: ${human(ak)}`, after: show(av) });
      continue;
    }
    changes.push({ field: human(k), ...(k in b ? { now: show(b[k]) } : {}), after: show(v) });
  }
  return changes;
}

export class EditDesk {
  // Proposed changes are kept as files, not only in memory: Claude Desktop
  // may run more than one copy of the connector (one for the approval card,
  // one for Claude), and both must see the same change. Files are private
  // to this user and removed a day after the change is handled.
  private edits = new Map<string, PendingEdit>();
  private folder: string;

  constructor(private dataDir: string) {
    this.folder = join(dataDir, "pending");
    try {
      mkdirSync(this.folder, { recursive: true, mode: 0o700 });
    } catch {}
  }

  private file(id: string) {
    return join(this.folder, `${id}.json`);
  }

  private save(e: PendingEdit) {
    this.edits.set(e.id, e);
    try {
      const tmp = `${this.file(e.id)}.${process.pid}.tmp`;
      writeFileSync(tmp, JSON.stringify(e), { mode: 0o600 });
      renameSync(tmp, this.file(e.id));
    } catch {}
  }

  private sweep() {
    try {
      for (const n of readdirSync(this.folder)) {
        const f = join(this.folder, n);
        if (Date.now() - statSync(f).mtimeMs > 24 * 3600_000) rmSync(f, { force: true });
      }
    } catch {}
  }

  create(e: Omit<PendingEdit, "id" | "token" | "createdAt" | "expiresAt" | "status">): PendingEdit {
    this.sweep();
    const p: PendingEdit = {
      ...e,
      id: "e" + randomBytes(4).toString("hex"),
      token: randomBytes(24).toString("base64url"),
      createdAt: Date.now(),
      expiresAt: Date.now() + TTL,
      status: "pending",
    };
    this.save(p);
    return p;
  }

  /** The change as it stands now, from whichever copy last touched it. */
  get(id: string): PendingEdit | undefined {
    if (!/^e[0-9a-f]{8}$/.test(id)) return undefined;
    try {
      if (existsSync(`${this.file(id)}.lock`)) {
        const e = this.edits.get(id) ?? (JSON.parse(readFileSync(`${this.file(id)}.lock`, "utf8")) as PendingEdit);
        return { ...e, status: e.status === "pending" ? "applying" : e.status };
      }
      if (existsSync(this.file(id))) {
        const e = JSON.parse(readFileSync(this.file(id), "utf8")) as PendingEdit;
        this.edits.set(id, e);
        return e;
      }
    } catch {}
    return this.edits.get(id);
  }

  /** Checks the one-time token and marks the edit as being applied (once, across all copies). */
  claim(id: string, token: string): PendingEdit {
    const e = this.get(id);
    if (!e) throw new Error("This change is no longer available (it was already handled, or it's over a day old). Ask Claude to propose it again.");
    const a = Buffer.from(token ?? "");
    const b = Buffer.from(e.token);
    if (a.length !== b.length || !timingSafeEqual(a, b)) throw new Error("This approval doesn't match the proposed change.");
    if (e.status !== "pending") throw new Error(`This change was already ${e.status}.`);
    if (Date.now() > e.expiresAt) {
      e.status = "expired";
      this.save(e);
      throw new Error("This proposal expired (30 minutes). Ask Claude to propose it again so the preview is current.");
    }
    // Renaming is atomic: only one copy (and one click) can win.
    try {
      if (existsSync(this.file(id))) renameSync(this.file(id), `${this.file(id)}.lock`);
      else if (this.edits.get(id)?.status !== "pending") throw new Error();
    } catch {
      throw new Error("This change is already being handled.");
    }
    e.status = "applying";
    this.edits.set(id, e);
    return e;
  }

  private settle(e: PendingEdit) {
    this.save(e);
    rmSync(`${this.file(e.id)}.lock`, { force: true });
  }

  finish(e: PendingEdit, status: PendingEdit["status"], outcome: string, result?: unknown, user?: string) {
    e.status = status;
    e.outcome = outcome;
    this.settle(e);
    this.audit({
      at: new Date().toISOString(),
      user: user || undefined,
      site: e.site,
      sandbox: e.sandbox,
      status,
      route: e.route.id,
      call: `${e.route.method} ${e.path}`,
      summary: e.summary,
      params: e.params,
      // Only the fields this change touches, never the whole record.
      before: pick(e.before, Object.keys(e.params)),
      result: summarizeResult(result),
      outcome,
    });
  }

  /** Cancels every change still waiting for approval. */
  cancelAll(reason: string) {
    const ids = new Set(this.edits.keys());
    try {
      for (const n of readdirSync(this.folder)) if (n.endsWith(".json")) ids.add(n.slice(0, -5));
    } catch {}
    for (const id of ids) {
      const e = this.get(id);
      if (e?.status === "pending") {
        e.status = "cancelled";
        e.outcome = reason;
        this.save(e);
      }
    }
  }

  cancel(id: string, token: string) {
    const e = this.claim(id, token);
    e.status = "cancelled";
    e.outcome = "Cancelled by the person.";
    this.settle(e);
    return e;
  }

  /** Puts a change back to waiting (e.g. Populi was busy and nothing was sent). */
  release(e: PendingEdit) {
    e.status = "pending";
    e.outcome = undefined;
    this.settle(e);
  }

  /** Every applied or attempted edit is written to a local audit log. */
  private audit(entry: Record<string, unknown>) {
    try {
      appendFileSync(join(this.dataDir, "audit-log.jsonl"), JSON.stringify(entry) + "\n");
    } catch {}
  }

  /** What the person (or anyone at this computer) changed recently. */
  recent(n = 20): string[] {
    return [...this.edits.values()]
      .filter((e) => e.status !== "pending")
      .slice(-n)
      .map((e) => `${new Date(e.createdAt).toLocaleString()}: ${e.summary} — ${e.status}${e.outcome ? ` (${e.outcome})` : ""}`);
  }
}

function pick(o: unknown, keys: string[]) {
  if (!o || typeof o !== "object" || !keys.length) return undefined;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in (o as any)) out[k] = (o as any)[k];
  return Object.keys(out).length ? out : undefined;
}

function summarizeResult(r: unknown) {
  if (!r || typeof r !== "object") return r;
  const o = r as any;
  return { object: o.object, id: o.id };
}

/** Plain-text preview, used for the model's copy and for the yes/no fallback. */
export function previewText(e: PendingEdit): string {
  const lines = [
    `What will happen: ${e.action}`,
    `Claude's description: ${e.summary}`,
    e.subject ? `Record: ${e.subject}` : "",
    `Where: ${e.site}${e.sandbox ? " (SANDBOX)" : e.sandbox === false ? " (LIVE)" : ""}`,
    ...e.changes.map((c) => `  • ${c.field}: ${c.now !== undefined ? `${c.now} → ` : ""}${c.after ?? ""}`),
    e.destructive ? "This removes something from Populi." : e.irreversible ? "This may not be possible to undo." : "",
  ];
  return lines.filter(Boolean).join("\n");
}

export { describeRoute, showRouteFor };
