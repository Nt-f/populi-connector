// What the connector learns, kept as small notes in JSON-lines files.
//
//   quirk       how the Populi API really behaves ("people.index: text
//               filters need {type: CONTAINS, text}"). Learned automatically
//               when a call fails and a corrected call then works (kept on
//               this computer), or saved by Claude (shared).
//   glossary    the school's own words mapped to Populi ("'the fall term' =
//               academic term 1234", "'the honors track' = program 77"). Shared.
//   preference  how this person likes to work ("show phone numbers too",
//               "'my students' = my advisees"). Never shared.
//
// Shared notes go to the shared folder when one is set in setup (a school
// drive everyone syncs), else stay on this computer. Each install writes
// only its own file (notes-<installId>.jsonl) so synced drives never see
// two computers writing one file; everyone reads all of them. Notes that
// ship with the extension (seed) are read too.
//
// Notes must not hold student data: emails, phone numbers and SSN-like
// numbers are removed, and automatic notes keep only parameter names and
// types, never values.
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import seed from "./seed-knowledge.json" with { type: "json" };

export type NoteKind = "quirk" | "glossary" | "preference";

export interface Note {
  id: string;
  kind: NoteKind;
  /** Route id ("people.index"), model, or a term ("fall term"). */
  topic: string;
  text: string;
  source: "auto" | "claude" | "seed";
  at: string;
  /** Marks an earlier note (by id) as forgotten. */
  forget?: string;
  /** How many times an automatic note was confirmed. */
  hits?: number;
}

const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const SSN = /\b\d{3}-\d{2}-\d{4}\b/g;
const PHONE = /(\+?\d[\d\s().-]{8,}\d)/g;

export function scrub(s: string): string {
  return s.replace(EMAIL, "[email]").replace(SSN, "[number]").replace(PHONE, (m) => (m.replace(/\D/g, "").length >= 9 ? "[phone]" : m)).slice(0, 600);
}

/** The shape of a parameter object: names and value types, no values. */
export function shape(v: unknown, depth = 0): string {
  if (v === null || v === undefined) return "null";
  if (Array.isArray(v)) return v.length ? `[${shape(v[0], depth + 1)}]` : "[]";
  if (typeof v === "object") {
    if (depth > 8) return "{…}";
    const keys = Object.keys(v as object).sort();
    return `{${keys.map((k) => `${/^\d+$/.test(k) ? "0" : k}:${shape((v as any)[k], depth + 1)}`).join(",")}}`;
  }
  return typeof v;
}

export class Knowledge {
  private localDir: string;
  private failures = new Map<string, { shape: string; error: string; at: number }>();
  private usage: Record<string, number>;

  constructor(
    dataDir: string,
    private installId: string,
    private sharedDir: string,
  ) {
    this.localDir = join(dataDir, "knowledge");
    mkdirSync(this.localDir, { recursive: true });
    const u = join(this.localDir, "usage.json");
    this.usage = existsSync(u) ? safeJson(readFileSync(u, "utf8"), {}) : {};
  }

  setSharedDir(d: string) {
    this.sharedDir = d;
  }

  /** Where shared notes are written. */
  get sharedTarget(): string {
    return this.sharedDir && existsSync(this.sharedDir) ? this.sharedDir : this.localDir;
  }

  private read(file: string): Note[] {
    if (!existsSync(file)) return [];
    return readFileSync(file, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => safeJson<Note | null>(l, null))
      .filter((n): n is Note => !!n && typeof n.text === "string")
      .map((n) => Object.assign(n, { file }));
  }

  /** Every note in force: seed + shared + local, minus forgotten ones. */
  all(): Note[] {
    const files = new Set<string>([join(this.localDir, "preferences.jsonl")]);
    for (const dir of new Set([this.localDir, this.sharedTarget]))
      if (existsSync(dir)) for (const f of readdirSync(dir)) if (/^notes-[\w-]+\.jsonl$/.test(f)) files.add(join(dir, f));
    const notes: Note[] = [...(seed as Note[])];
    for (const f of files) notes.push(...this.read(f));
    const forgotten = new Set(notes.filter((n) => n.forget).map((n) => n.forget));
    // Newest wins among duplicates of the same text.
    const seen = new Map<string, Note>();
    for (const n of notes) {
      if (n.forget || forgotten.has(n.id)) continue;
      seen.set(`${n.kind}|${n.topic}|${n.text}`, n);
    }
    return [...seen.values()];
  }

  add(kind: NoteKind, topic: string, text: string, source: Note["source"] = "claude"): Note {
    const n: Note = { id: randomBytes(5).toString("hex"), kind, topic: scrub(topic.trim()).slice(0, 120), text: scrub(text.trim()), source, at: new Date().toISOString() };
    if (!n.text) throw new Error("Empty note.");
    const existing = this.all().find((x) => x.kind === kind && x.topic === n.topic && x.text === n.text);
    if (existing) return existing;
    // Preferences and automatic notes stay on this computer: automatic ones
    // come from this person's key and data, which colleagues don't share.
    const file =
      kind === "preference" ? join(this.localDir, "preferences.jsonl") : source === "auto" ? join(this.localDir, `notes-${this.installId}.jsonl`) : join(this.sharedTarget, `notes-${this.installId}.jsonl`);
    appendFileSync(file, JSON.stringify(n) + "\n");
    return n;
  }

  /**
   * Forgets a note. A note this install wrote is forgotten where it lives
   * (for colleagues too, if it was shared); anyone else's note, or a note
   * that ships with the extension, is only hidden on this computer.
   */
  forget(id: string): boolean {
    const n = this.all().find((x) => x.id === id) as (Note & { file?: string }) | undefined;
    if (!n) return false;
    const mine = !!n.file && (n.file.endsWith(`notes-${this.installId}.jsonl`) || n.file.endsWith("preferences.jsonl"));
    const file = mine ? n.file! : join(this.localDir, `notes-${this.installId}.jsonl`);
    appendFileSync(file, JSON.stringify({ id: randomBytes(5).toString("hex"), kind: n.kind, topic: n.topic, text: "", source: "claude", at: new Date().toISOString(), forget: id }) + "\n");
    return true;
  }

  /** Notes for some routes/models, plus any whose topic or text matches the query words. */
  recall(query: string, routeIds: string[] = [], limit = 20): Note[] {
    const ids = new Set(routeIds.flatMap((r) => [r, r.split(".")[0]]));
    const qw = query
      .toLowerCase()
      .split(/[^a-z0-9_.]+/)
      .filter((w) => w.length > 2);
    const scored: [number, Note][] = [];
    for (const n of this.all()) {
      let s = 0;
      if (ids.has(n.topic) || ids.has(n.topic.split(".")[0])) s += 5;
      const hay = `${n.topic} ${n.text}`.toLowerCase();
      for (const w of qw) if (hay.includes(w)) s += 1;
      if (s > 0) scored.push([s + (n.kind === "preference" ? 0.5 : 0), n]);
    }
    return scored
      .sort((a, b) => b[0] - a[0])
      .slice(0, limit)
      .map(([, n]) => n);
  }

  // ---- automatic learning -------------------------------------------------

  /** A call to a route failed: remember the attempt for a while. */
  failed(routeId: string, params: unknown, error: string) {
    this.failures.set(routeId, { shape: shape(params ?? {}), error: scrub(error).slice(0, 140), at: Date.now() });
  }

  /**
   * A call to a route worked. If the same route failed shortly before with
   * differently shaped parameters, the difference is the lesson: save it.
   */
  succeeded(routeId: string, params: unknown): Note | null {
    this.usage[routeId] = (this.usage[routeId] ?? 0) + 1;
    try {
      writeFileSync(join(this.localDir, "usage.json"), JSON.stringify(this.usage));
    } catch {}
    const f = this.failures.get(routeId);
    this.failures.delete(routeId);
    if (!f || Date.now() - f.at > 15 * 60_000) return null;
    const now = shape(params ?? {});
    if (now === f.shape) return null;
    return this.add("quirk", routeId, `Failed with "${f.error}" when the parameters looked like ${f.shape}; worked with ${now}.`, "auto");
  }

  /** How much this person has used a route (for ranking search results). */
  used(routeId: string): number {
    return this.usage[routeId] ?? 0;
  }

  /** A short digest for the server instructions: preferences and glossary first. */
  digest(max = 30): string {
    const notes = this.all().filter((n) => n.source !== "seed" || n.kind !== "quirk");
    const order: NoteKind[] = ["preference", "glossary", "quirk"];
    notes.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
    return notes
      .slice(0, max)
      .map((n) => `- [${n.kind}] ${n.topic}: ${n.text}`)
      .join("\n");
  }
}

function safeJson<T>(s: string, fallback: T): T {
  try {
    return JSON.parse(s);
  } catch {
    return fallback;
  }
}
