// Populi API v2 client: https://populi.co/api/
//
// - Every call goes to <site>/api2/<route> with "Authorization: Bearer <key>".
// - Parameters travel as JSON. Populi takes them in the body even for GET,
//   which fetch() cannot send, so GET parameters use the documented
//   alternative: ?parameters=<json>.
// - Calls are spaced to stay a little under the per-key limit (50 a minute
//   3 AM-7 PM Pacific, 100 otherwise; see paceFor). After HTTP 429 a read waits just over a minute, as
//   Populi asks, and tries again; a write stops and says so (Populi did not
//   process it), so the person can press Apply again.
// - A write that fails without a clear answer (timeout, connection lost,
//   5xx) is never retried: it may have gone through. The caller is told to
//   check Populi first.

import { createHash } from "node:crypto";

export type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

export class PopuliError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly type: string | undefined,
    /** The request may or may not have taken effect. */
    readonly uncertain = false,
  ) {
    super(message);
  }
}

export interface CallResult {
  status: number;
  /** Parsed JSON body, when the response was JSON. */
  json?: any;
  /** A file response (PDF, CSV, XLS...). */
  file?: { bytes: Uint8Array; contentType: string; filename?: string };
}

/** Turns "myschool", "myschool.populiweb.com" or a pasted address into "https://host". */
export function normalizeSite(input: string): string {
  let s = (input ?? "").trim();
  if (!s) return "";
  if (!/^https?:\/\//i.test(s)) s = s.includes(".") ? `https://${s}` : `https://${s}.populiweb.com`;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    throw new Error(`"${input}" doesn't look like a web address.`);
  }
  if (u.protocol !== "https:") u.protocol = "https:";
  let host = u.host.toLowerCase();
  // Sandbox sites live at <school>.sandbox.populi.co; the populiweb.com
  // spelling has no valid certificate, so fix it quietly.
  host = host.replace(/^([a-z0-9-]+)\.sandbox\.populiweb\.com$/, "$1.sandbox.populi.co");
  return `https://${host}`;
}

/** True for a sandbox site address (<school>.sandbox.populi.co). */
export const isSandboxSite = (site: string) => /\.sandbox\.populi(web)?\.co(m)?$/i.test(new URL(site).host);

/** The sandbox address for a live one, and the other way round. */
export function otherEnvironment(site: string): string | undefined {
  const host = new URL(site).host;
  let m = host.match(/^([a-z0-9-]+)\.sandbox\.populi\.co$/);
  if (m) return `https://${m[1]}.populiweb.com`;
  m = host.match(/^([a-z0-9-]+)\.populiweb\.com$/);
  if (m) return `https://${m[1]}.sandbox.populi.co`;
  return undefined;
}

/** Only Populi hosts are accepted, so a key is never sent anywhere else. */
export function isPopuliHost(site: string): boolean {
  try {
    const h = new URL(site).hostname;
    return /(^|\.)populiweb\.com$/.test(h) || /(^|\.)populi\.co$/.test(h);
  } catch {
    return false;
  }
}

/**
 * Spacing between calls, kept a little under Populi's per-key limits:
 * 50 a minute from 3 AM to 7 PM Pacific (we do ~46), 100 a minute the rest
 * of the time (we do ~92). From 2:58 AM the daytime pace starts early, so a
 * night-speed burst never spills into the daytime limit.
 */
export const DAY_INTERVAL = 1300;
export const NIGHT_INTERVAL = 650;
export function paceFor(now: Date = new Date()): number {
  let h: number, m: number;
  try {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(now);
    h = Number(parts.find((p) => p.type === "hour")?.value);
    m = Number(parts.find((p) => p.type === "minute")?.value);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return DAY_INTERVAL;
  } catch {
    return DAY_INTERVAL;
  }
  const minutes = h * 60 + m;
  const day = minutes >= 2 * 60 + 58 && minutes < 19 * 60;
  return day ? DAY_INTERVAL : NIGHT_INTERVAL;
}

export interface ClientOptions {
  site: string;
  key: string;
  /** Fixed spacing between calls in ms; leave out to follow Populi's hours (paceFor). */
  interval?: number;
  /** Wait after 429 in ms. */
  rateWait?: number;
  timeout?: number;
  fetch?: typeof fetch;
}

export class PopuliClient {
  readonly site: string;
  private key: string;
  private interval: number | undefined;
  private rateWait: number;
  private timeout: number;
  private fetchImpl: typeof fetch;
  private next = 0;

  constructor(o: ClientOptions) {
    this.site = normalizeSite(o.site);
    if (!isPopuliHost(this.site)) throw new Error(`${this.site} is not a Populi address (…populiweb.com or …populi.co).`);
    this.key = o.key.trim();
    this.interval = o.interval;
    this.rateWait = o.rateWait ?? 65_000;
    this.timeout = o.timeout ?? 60_000;
    this.fetchImpl = o.fetch ?? fetch;
  }

  /** A short, one-way fingerprint of the key (to tell keys apart, never to recover one). */
  get keyId(): string {
    return createHash("sha256").update(this.key).digest("hex").slice(0, 16);
  }

  get isSandboxKey() {
    return this.key.startsWith("sk_sandbox_");
  }

  private async pace() {
    const now = Date.now();
    const at = Math.max(now, this.next);
    this.next = at + (this.interval ?? paceFor());
    if (at > now) await new Promise((r) => setTimeout(r, at - now));
  }

  /**
   * Calls one route. path is the part after /api2, e.g. "/people/12".
   * write=true disables retry after 429 only when Populi has not processed
   * the call (429 means it did not), so retrying a 429 is safe for writes too.
   */
  async call(method: string, path: string, params?: Record<string, Json>, write = false): Promise<CallResult> {
    if (!this.key) throw new PopuliError("No Populi API key is set yet. Open the Populi setup.", 0, "no_key");
    const m = method.toUpperCase();
    let url = `${this.site}/api2${path.startsWith("/") ? path : "/" + path}`;
    let body: string | undefined;
    const hasParams = params && Object.keys(params).length > 0;
    if (hasParams) {
      if (m === "GET") url += `?parameters=${encodeURIComponent(JSON.stringify(params))}`;
      else body = JSON.stringify(params);
    }
    for (let attempt = 0; ; attempt++) {
      await this.pace();
      let res: Response;
      try {
        res = await this.fetchImpl(url, {
          method: m,
          headers: {
            Authorization: `Bearer ${this.key}`,
            Accept: "application/json",
            ...(body ? { "Content-Type": "application/json" } : {}),
          },
          body,
          // Reads may be redirected to a file; a write is never redirected.
          redirect: write ? "manual" : "follow",
          signal: AbortSignal.timeout(this.timeout),
        });
      } catch (e: any) {
        throw new PopuliError(
          write
            ? `No clear answer from Populi (${e?.message ?? e}). The change may or may not have been made: check Populi before trying again.`
            : `Couldn't reach Populi (${e?.message ?? e}).`,
          0,
          "network",
          write,
        );
      }
      if (res.status === 429 && write)
        throw new PopuliError("Populi is busy (too many requests in the last minute). Nothing was changed: wait a minute and press Apply again.", 429, "rate_limit");
      if (write && res.status >= 300 && res.status < 400)
        throw new PopuliError(`Populi answered with a redirect (HTTP ${res.status}). The change may or may not have been made: check Populi before trying again.`, res.status, "redirect", true);
      if (res.status === 429 && attempt < 3) {
        await new Promise((r) => setTimeout(r, this.rateWait));
        this.next = 0;
        continue;
      }
      const ct = res.headers.get("content-type") ?? "";
      let bytes: Uint8Array;
      try {
        bytes = new Uint8Array(await res.arrayBuffer());
      } catch (e: any) {
        throw new PopuliError(
          write
            ? `The connection dropped while Populi was answering (${e?.message ?? e}). The change may or may not have been made: check Populi before trying again.`
            : `The connection dropped while reading Populi's answer (${e?.message ?? e}). Try again.`,
          0,
          "network",
          write,
        );
      }
      if (res.status >= 500)
        throw new PopuliError(
          write
            ? `Populi had a server error (HTTP ${res.status}). The change may or may not have been made: check Populi before trying again.`
            : `Populi had a server error (HTTP ${res.status}). Try again in a minute.`,
          res.status,
          "server_error",
          write,
        );
      if (ct.includes("json") || (bytes[0] === 0x7b && res.status >= 400)) {
        let json: any;
        try {
          json = JSON.parse(new TextDecoder().decode(bytes));
        } catch {
          throw new PopuliError(`Populi sent an unreadable answer (HTTP ${res.status}).`, res.status, "unreadable", write);
        }
        if (res.status >= 400 || json?.object === "error") throw toError(res.status, json);
        return { status: res.status, json };
      }
      if (res.status >= 400) throw new PopuliError(`Populi refused the request (HTTP ${res.status}).`, res.status, undefined);
      const cd = res.headers.get("content-disposition") ?? "";
      const filename = cd.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i)?.[1];
      return { status: res.status, file: { bytes, contentType: ct || "application/octet-stream", filename } };
    }
  }
}

function toError(status: number, j: any): PopuliError {
  const msg: string = j?.message || `HTTP ${status}`;
  const type: string | undefined = j?.type;
  const code = j?.code ?? status;
  switch (code) {
    case 401:
      return new PopuliError(`Populi didn't accept the API key (${msg}). It may have been revoked or mistyped: open the Populi setup.`, 401, type);
    case 403:
      return new PopuliError(
        `Blocked by your Populi roles: your API key isn't allowed to do this (${msg}). The connector settings can't change that; ask your Populi admin to add a role to your key if you need it.`,
        403,
        type,
      );
    case 404:
      return new PopuliError(`Not found in Populi (${msg}).`, 404, type);
    case 429:
      return new PopuliError(`Populi is busy (too many requests). Wait a minute and try again.`, 429, type);
  }
  return new PopuliError(`Populi: ${msg}`, code, type);
}

/** Fills "(person)"-style placeholders of a documented path. */
export function fillPath(path: string, values: Record<string, string | number>): string {
  const missing: string[] = [];
  const single = placeholders(path).length === 1;
  const out = path.replace(/\(([a-z_]+)\)/gi, (_, name: string) => {
    const v = values[name] ?? values[`${name}_id`] ?? (single ? values.id : undefined);
    if (v === undefined || v === null || String(v).trim() === "") {
      missing.push(name);
      return `(${name})`;
    }
    const s = String(v).trim();
    // Populi ids are whole numbers. Anything else could turn a read route's
    // slot into an action word (e.g. /people/1/addresses/set is a write).
    if (!/^\d{1,12}$/.test(s)) throw new Error(`"${s}" isn't a valid ${name} id (Populi ids are numbers).`);
    return encodeURIComponent(s);
  });
  if (missing.length) throw new Error(`Missing ${missing.map((m) => `${m} id`).join(", ")} for ${path}.`);
  return out.replace(/\/+$/, "");
}

export function placeholders(path: string): string[] {
  return [...path.matchAll(/\(([a-z_]+)\)/gi)].map((m) => m[1]);
}
