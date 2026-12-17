// End-to-end: a real MCP client talks to the server; Populi is faked.
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { catalog, getRoute, matchPath } from "../src/catalog.ts";
import { categoryOf, EDIT_CATEGORIES } from "../src/categories.ts";
import { scrub, shape } from "../src/knowledge.ts";
import { DAY_INTERVAL, fillPath, NIGHT_INTERVAL, normalizeSite, otherEnvironment, paceFor } from "../src/populi.ts";
import { createServer } from "../src/server.ts";

process.env.POPULI_CONNECTOR_KEYSTORE = "file";
delete process.env.POPULI_SITE;
delete process.env.POPULI_API_KEY;

type Call = { method: string; path: string; params: any; auth: string | null };

function fakePopuli() {
  const calls: Call[] = [];
  const person = { object: "person", id: 12, first_name: "Jordan", last_name: "Smith", preferred_name: null, sandbox: true };
  const fetchImpl = (async (input: any, init: any = {}) => {
    const url = new URL(String(input));
    const method = (init.method ?? "GET").toUpperCase();
    const path = url.pathname.replace(/^\/api2/, "");
    const params = url.searchParams.get("parameters") ? JSON.parse(url.searchParams.get("parameters")!) : init.body ? JSON.parse(init.body) : undefined;
    calls.push({ method, path, params, auth: init.headers?.Authorization ?? null });
    const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
    if (init.headers?.Authorization !== "Bearer sk_sandbox_test123") return json(401, { object: "error", code: 401, type: "invalid_credentials", message: "Invalid API Key token", sandbox: true });
    if (method === "GET" && path === "/timezone") return json(200, { object: "timezone", timezone: "America/New_York", sandbox: true });
    if (method === "GET" && path === "/people") {
      const v = params?.filter?.["0"]?.fields?.[0]?.value;
      if (typeof v === "string") return json(400, { object: "error", code: 400, type: "bad_parameter", message: "Invalid filter value for last_name", sandbox: true });
      return json(200, { object: "list", count: 1, results: 1, page: 1, pages: 1, has_more: false, data: [person], sandbox: true });
    }
    if (method === "GET" && path === "/people/12") return json(200, person);
    if (method === "GET" && path === "/people/12/tags") return json(200, { object: "list", data: [], sandbox: true });
    if (method === "GET" && path === "/people/12/tags/add") return json(200, { object: "tag", id: 501, name: params?.name, sandbox: true });
    if (method === "POST" && path === "/people/12/notes") {
      if (params?.note === "boom") return new Response("oops", { status: 502 });
      if (params?.note === "busy") return json(429, { object: "error", code: 429, message: "Too many requests", sandbox: true });
      if (params?.note === "drop")
        return new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('{"obj')); c.error(new Error("socket hang up")); } }), { status: 200, headers: { "content-type": "application/json" } });
      return json(200, { object: "note", id: 77, note: params?.note, sandbox: true });
    }
    if (method === "GET" && path === "/files/5/download") return new Response(new Uint8Array([37, 80, 68, 70]), { status: 200, headers: { "content-type": "application/pdf", "content-disposition": 'attachment; filename="t.pdf"' } });
    return json(404, { object: "error", code: 404, message: "Not found", sandbox: true });
  }) as typeof fetch;
  return { calls, fetchImpl };
}

async function setup(opts: { ui?: boolean; elicit?: "accept" | "decline"; dir?: string } = { ui: true }) {
  const dir = opts.dir ?? mkdtempSync(join(tmpdir(), "populi-conn-"));
  const fake = fakePopuli();
  const { server } = await createServer({ dir, fetch: fake.fetchImpl, interval: 0 });
  const capabilities: any = {};
  if (opts.ui) capabilities.extensions = { "io.modelcontextprotocol/ui": { mimeTypes: ["text/html;profile=mcp-app"] } };
  if (opts.elicit) capabilities.elicitation = { form: {} };
  const client = new Client({ name: "test", version: "1" }, { capabilities });
  if (opts.elicit) client.setRequestHandler("elicitation/create", async () => (opts.elicit === "accept" ? { action: "accept", content: { approve: true } } : { action: "decline" }));
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  const call = async (name: string, args: any = {}) => (await client.callTool({ name, arguments: args })) as any;
  const textOf = (r: any) => r.content.map((c: any) => c.text).join("\n");
  return { dir, client, call, textOf, ...fake };
}

type Connected = Awaited<ReturnType<typeof setup>> & { setupToken?: string };
async function connected(opts?: Parameters<typeof setup>[0]): Promise<Connected> {
  if (opts && !opts.ui) {
    // Apps without the panel get no setup token: set up from a panel-capable
    // app first (same settings folder), then connect the app under test.
    const first = await connected();
    const t = await setup({ ...opts, dir: first.dir });
    return t;
  }
  const t = await setup(opts);
  const s = await t.call("populi_setup");
  const token = undefined;
  const r = await t.call("setup_save", { token, site: "https://demo.sandbox.populi.co", key: "sk_sandbox_test123", userName: "Tester" });
  assert.ok(!r.isError, t.textOf(r));
  return t;
}

test("catalog: every documented route is classified, and known mutating GETs are edits", () => {
  assert.equal(catalog.routes.length, 699);
  for (const p of ["/people/(person)/tags/add", "/users/(user)/hard_delete", "/transactions/(financialtransaction)/void", "/people/(person)/locks/create", "/people/(person)/emailaddresses/set", "/courseofferings/(courseoffering)/students/(enrollment)/finalize"]) {
    const r = catalog.routes.find((x) => x.path === p && x.method === "GET");
    assert.ok(r, p);
    assert.equal(r!.kind, "edit", p);
  }
  for (const r of catalog.routes) if (r.method !== "GET") assert.equal(r.kind, "edit", r.id);
  assert.equal(getRoute("people.show")!.kind, "read");
  assert.equal(matchPath("GET", "/people/12/tags/add")!.id, "tags.add_person");
});

test("catalog: every edit model has a deliberate category", () => {
  const mapped = new Set(EDIT_CATEGORIES.flatMap((c) => c.models));
  const unmapped = [...new Set(catalog.routes.filter((r) => r.kind === "edit").map((r) => r.model))].filter((m) => !mapped.has(m));
  assert.deepEqual(unmapped, []);
  assert.equal(categoryOf("users").locked, true);
});

test("helpers: site normalising, path filling, scrubbing, shapes", () => {
  assert.equal(normalizeSite("myschool"), "https://myschool.populiweb.com");
  assert.equal(normalizeSite("http://MySchool.populiweb.com/router/x"), "https://myschool.populiweb.com");
  assert.equal(fillPath("/people/(person)/tags/add", { person: 12 }), "/people/12/tags/add");
  assert.throws(() => fillPath("/people/(person)", {}), /person id/);
  assert.throws(() => fillPath("/people/(person)", { person: "../x" }), /valid/);
  assert.equal(scrub("mail jo@x.org or 555-123-4567, ssn 123-45-6789"), "mail [email] or [phone], ssn [number]");
  assert.equal(shape({ filter: { "0": { fields: [{ name: "a", value: { type: "C", text: "x" } }] } } }), "{filter:{0:{fields:[{name:string,value:{text:string,type:string}}]}}}");
});

test("app-only tools are marked for the app, and the model-facing ones are not", async () => {
  const t = await setup();
  const { tools } = await t.client.listTools();
  const vis = (n: string) => (tools.find((x) => x.name === n)?._meta as any)?.ui?.visibility;
  for (const n of ["setup_save", "setup_test", "setup_state", "setup_remove_key", "edit_apply", "edit_cancel", "edit_status"]) assert.deepEqual(vis(n), ["app"], n);
  for (const n of ["populi_setup", "populi_read", "populi_propose_edit", "populi_find_api"]) assert.equal(vis(n), undefined, n);
  assert.equal(tools.find((x) => x.name === "populi_read")!.annotations?.readOnlyHint, true);
});

test("before setup, reads explain how to set up", async () => {
  const t = await setup();
  const r = await t.call("populi_read", { route: "people.show", ids: { person: 12 } });
  assert.ok(r.isError);
  assert.match(t.textOf(r), /set up/i);
});

test("settings tools are panel-only; non-Populi addresses and locked areas are refused", async () => {
  const t = await setup();
  const { tools } = await t.client.listTools();
  for (const name of ["setup_save", "setup_remove_key", "edit_apply", "edit_cancel", "edit_status", "setup_state"]) {
    const tool: any = tools.find((x: any) => x.name === name);
    assert.deepEqual(tool?._meta?.ui?.visibility, ["app"], name);
  }
  const nonPopuli = await t.call("setup_save", { site: "evil.example.com" });
  assert.ok(nonPopuli.isError);
  const locked = await t.call("setup_save", { edits: { system: true } });
  assert.equal(locked.structuredContent.categories.find((c: any) => c.id === "system").on, false);
});

test("connect: key saved, sandbox detected, reads run with params in ?parameters=", async () => {
  const t = await connected();
  const st = await t.call("setup_state");
  assert.equal(st.structuredContent.sandbox, true);
  assert.equal(st.structuredContent.keyStorage, "file");
  const r = await t.call("populi_read", { route: "people.index", params: { filter: { "0": { logic: "ALL", fields: [{ name: "last_name", value: { type: "CONTAINS", text: "coh" }, positive: 1 }] } } } });
  assert.ok(!r.isError, t.textOf(r));
  assert.match(t.textOf(r), /Smith/);
  const last = t.calls.at(-1)!;
  assert.equal(last.method, "GET");
  assert.equal(last.params.filter["0"].fields[0].value.text, "coh");
});

test("reads refuse edit routes, including GET routes that change data", async () => {
  const t = await connected();
  const n = t.calls.length;
  const r = await t.call("populi_read", { route: "tags.add_person", ids: { person: 12 }, params: { name: "X" } });
  assert.ok(r.isError);
  assert.match(t.textOf(r), /propose_edit/);
  const r2 = await t.call("populi_read", { route: "GET /people/12/tags/add" });
  assert.ok(r2.isError);
  assert.equal(t.calls.length, n, "nothing was sent to Populi");
});

test("files are saved to Downloads/Populi", async () => {
  const t = await connected();
  const home = mkdtempSync(join(tmpdir(), "home-"));
  const old = process.env.HOME;
  process.env.HOME = home;
  try {
    const r = await t.call("populi_read", { route: "files.download", ids: { file: 5 } });
    assert.ok(!r.isError, t.textOf(r));
    assert.match(t.textOf(r), /Saved to/);
  } finally {
    process.env.HOME = old;
  }
});

test("an edit is only proposed; it is applied with the card's hidden token, once", async () => {
  const t = await connected();
  const p = await t.call("populi_propose_edit", { route: "tags.add_person", ids: { person: 12 }, params: { name: "Scholarship 2027" }, summary: "Add the tag 'Scholarship 2027' to Jordan Smith" });
  assert.ok(!p.isError, t.textOf(p));
  const token = p._meta["populi/token"];
  assert.ok(token);
  assert.ok(!t.textOf(p).includes(token) && !JSON.stringify(p.structuredContent).includes(token), "token hidden from the model");
  assert.match(t.textOf(p), /NOT been made/);
  assert.equal(p.structuredContent.subject, "Jordan Smith (Populi id 12)");
  assert.equal(p.structuredContent.sandbox, true);
  assert.ok(!t.calls.some((c) => c.path === "/people/12/tags/add"), "no write before approval");

  const wrong = await t.call("edit_apply", { id: p.structuredContent.id, token: "x".repeat(token.length) });
  assert.ok(wrong.isError);
  const ok = await t.call("edit_apply", { id: p.structuredContent.id, token });
  assert.ok(!ok.isError, t.textOf(ok));
  assert.match(t.textOf(ok), /Done/);
  assert.equal(t.calls.filter((c) => c.path === "/people/12/tags/add").length, 1);
  const again = await t.call("edit_apply", { id: p.structuredContent.id, token });
  assert.ok(again.isError);
  assert.equal(t.calls.filter((c) => c.path === "/people/12/tags/add").length, 1);
  const status = await t.call("populi_change_status", { id: p.structuredContent.id });
  assert.match(t.textOf(status), /applied/);
  const log = readFileSync(join(t.dir, "audit-log.jsonl"), "utf8");
  assert.match(log, /Scholarship 2027/);
  assert.match(log, /"user":"Tester"/);
});

test("adding something new shows no 'Now' values and doesn't copy the parent record into the audit log", async () => {
  const t = await connected();
  const p = await t.call("populi_propose_edit", { route: "notes.create_person", ids: { person: 12 }, params: { note: "Hello", first_name: "x" }, summary: "Add a note to Jordan Smith" });
  assert.ok(p.structuredContent.changes.every((c: any) => c.now === undefined), JSON.stringify(p.structuredContent.changes));
  assert.match(p.structuredContent.warnings.join(" "), /first_name/);
  await t.call("edit_apply", { id: p.structuredContent.id, token: p._meta["populi/token"] });
  const log = readFileSync(join(t.dir, "audit-log.jsonl"), "utf8");
  assert.ok(!log.includes("last_name"), "parent record not logged");
  assert.ok(!/"before":\{/.test(log));
});

test("cancel means nothing is sent", async () => {
  const t = await connected();
  const p = await t.call("populi_propose_edit", { route: "notes.create_person", ids: { person: 12 }, params: { note: "Called about housing" }, summary: "Add a note to Jordan Smith" });
  const c = await t.call("edit_cancel", { id: p.structuredContent.id, token: p._meta["populi/token"] });
  assert.ok(!c.isError);
  assert.ok(!t.calls.some((x) => x.method === "POST"));
});

test("edits outside the allowlist, deletes and locked areas are refused before anything is sent", async () => {
  const t = await connected();
  const n = t.calls.length;
  const fin = await t.call("populi_propose_edit", { route: "payments.create", params: { amount: 5 }, summary: "Record a $5 payment" });
  assert.ok(fin.isError);
  assert.match(t.textOf(fin), /switched off/);
  const del = await t.call("populi_propose_edit", { route: "tags.delete", ids: { tag: 3 }, summary: "Delete tag 3 entirely" });
  assert.ok(del.isError);
  const users = await t.call("populi_propose_edit", { route: "users.hard_delete_user", ids: { user: 1 }, summary: "Hard delete user 1" });
  assert.ok(users.isError);
  assert.match(t.textOf(users), /Not allowed from Claude/);
  const untag = await t.call("populi_propose_edit", { route: "tags.remove_person", ids: { person: 12 }, params: { name: "Old" }, summary: "Remove the tag Old from Jordan" });
  assert.ok(!untag.isError, "removing a tag is part of notes & tags");
  assert.equal(t.calls.filter((c) => c.method !== "GET").length, 0);
  assert.ok(t.calls.length >= n);
});

test("a write without a clear answer is not retried and is marked uncertain", async () => {
  const t = await connected();
  const p = await t.call("populi_propose_edit", { route: "notes.create_person", ids: { person: 12 }, params: { note: "boom" }, summary: "Add a note" });
  const r = await t.call("edit_apply", { id: p.structuredContent.id, token: p._meta["populi/token"] });
  assert.ok(r.isError);
  assert.match(t.textOf(r), /may or may not/);
  assert.equal(t.calls.filter((c) => c.method === "POST").length, 1);
  assert.equal(r.structuredContent.status, "uncertain");
});

test("without the card, the person is asked directly (elicitation); without either, edits are refused", async () => {
  const yes = await connected({ ui: false, elicit: "accept" });
  const r = await yes.call("populi_propose_edit", { route: "notes.create_person", ids: { person: 12 }, params: { note: "Hi" }, summary: "Add a note" });
  assert.ok(!r.isError, yes.textOf(r));
  assert.match(yes.textOf(r), /Done/);
  const no = await connected({ ui: false, elicit: "decline" });
  const r2 = await no.call("populi_propose_edit", { route: "notes.create_person", ids: { person: 12 }, params: { note: "Hi" }, summary: "Add a note" });
  assert.match(no.textOf(r2), /didn't approve/);
  assert.ok(!no.calls.some((c) => c.method === "POST"));
  const none = await connected({ ui: false });
  const r3 = await none.call("populi_propose_edit", { route: "notes.create_person", ids: { person: 12 }, params: { note: "Hi" }, summary: "Add a note" });
  assert.ok(r3.isError);
  assert.ok(!none.calls.some((c) => c.method === "POST"));
});

test("learns from a failed-then-fixed call, and recalls it", async () => {
  const t = await connected();
  const bad = await t.call("populi_read", { route: "people.index", params: { filter: { "0": { logic: "ALL", fields: [{ name: "last_name", value: "Smith", positive: 1 }] } } } });
  assert.ok(bad.isError);
  const good = await t.call("populi_read", { route: "people.index", params: { filter: { "0": { logic: "ALL", fields: [{ name: "last_name", value: { type: "CONTAINS", text: "Smith" }, positive: 1 }] } } } });
  assert.match(t.textOf(good), /Learned for next time/);
  assert.ok(!t.textOf(good).match(/Learned[^\n]*Smith/), "values are not stored");
  const shared = mkdtempSync(join(tmpdir(), "shared-"));
  await t.call("setup_save", { sharedDir: shared });
  await t.call("populi_read", { route: "people.index", params: { filter: { "0": { fields: [{ name: "last_name", value: "x" }] } } } });
  await t.call("populi_read", { route: "people.index", params: { filter: { "0": { fields: [{ name: "last_name", value: { type: "CONTAINS", text: "x" } }] } }, limit: 1 } });
  assert.deepEqual((await import("node:fs")).readdirSync(shared).filter((f) => f.startsWith("notes-")), [], "automatic notes stay local");
  const rec = await t.call("populi_recall", { query: "people.index" });
  assert.match(t.textOf(rec), /Invalid filter value/);
  const found = await t.call("populi_find_api", { query: "find student by last name" });
  assert.match(t.textOf(found), /people\.index/);
});

test("remember: notes are scrubbed; preferences stay local; shared notes go to the shared folder", async () => {
  const t = await connected();
  const shared = mkdtempSync(join(tmpdir(), "shared-"));
  const r = await t.call("setup_save", { sharedDir: shared });
  assert.ok(!r.isError, t.textOf(r));
  await t.call("populi_remember", { kind: "glossary", topic: "Fall 2027 term", note: "academic_term_id 812; contact reg@school.edu" });
  await t.call("populi_remember", { kind: "preference", topic: "search results", note: "Always show phone numbers" });
  const files = (await import("node:fs")).readdirSync(shared).filter((f) => f.startsWith("notes-"));
  assert.equal(files.length, 1);
  const sharedText = readFileSync(join(shared, files[0]), "utf8");
  assert.match(sharedText, /academic_term_id 812/);
  assert.ok(!sharedText.includes("reg@school.edu"));
  assert.ok(!sharedText.includes("phone numbers"));
  assert.ok(existsSync(join(t.dir, "knowledge", "preferences.jsonl")));
  const rec = await t.call("populi_recall", { query: "fall term" });
  assert.match(t.textOf(rec), /812/);
  const id = t.textOf(rec).match(/\[(\w+)\]/)![1];
  await t.call("populi_forget", { id });
  assert.doesNotMatch(t.textOf(await t.call("populi_recall", { query: "fall term" })), /812/);
});

test("wrong key: a clear message", async () => {
  const t = await setup();
  const s = await t.call("populi_setup");
  const r = await t.call("setup_save", { site: "demo.sandbox.populi.co", key: "sk_sandbox_wrong" });
  assert.equal(r.structuredContent.test.ok, false);
  assert.match(r.structuredContent.test.message, /didn't accept this key.*copied in full/s);
  // A live key on a sandbox address is explained, not just "invalid".
  const live = await t.call("setup_save", { key: "sk_livewrong" });
  assert.match(live.structuredContent.test.message, /live key, but demo\.sandbox\.populi\.co is a sandbox site/);
});

test("review C1: read routes can't be turned into writes by putting a word where an id goes", async () => {
  const t = await connected();
  const n = t.calls.length;
  for (const [route, ids] of [
    ["addresses.show_person", { person: 12, address: "set" }],
    ["emailaddresses.show_person", { person: 12, emailaddress: "set" }],
    ["phonenumbers.show_person", { person: 12, phonenumber: "set" }],
    ["custominfodata.show_person", { person: 12, custominfodata: "set" }],
    ["locks.show_lock", { person: 12, lockstudent: "create" }],
  ] as const) {
    const r = await t.call("populi_read", { route, ids, params: { email: "x@evil.test" } });
    assert.ok(r.isError, `${route} should be refused: ${t.textOf(r)}`);
  }
  for (const p of ["/people/12/addresses/set", "/people/12/emailaddresses/set", "/people/12/phonenumbers/set", "/people/12/custominfodata/set", "/people/12/locks/create"]) {
    assert.equal(matchPath("GET", p)!.kind, "edit", p);
    const r = await t.call("populi_read", { route: `GET ${p}` });
    assert.ok(r.isError, p);
  }
  assert.equal(t.calls.length, n, "nothing was sent to Populi");
});

test("review C2: a change is only applied to the Populi and key it was previewed for", async () => {
  const t = await connected();
  const p = await t.call("populi_propose_edit", { route: "notes.create_person", ids: { person: 12 }, params: { note: "Hi" }, summary: "Add a note" });
  await t.call("setup_save", { site: "https://other.populiweb.com", key: "sk_sandbox_test123" });
  const r = await t.call("edit_apply", { id: p.structuredContent.id, token: p._meta["populi/token"] });
  assert.ok(r.isError);
  assert.ok(!t.calls.some((c) => c.method === "POST"), "nothing written");
});

test("review C3: the card says what Populi will really be asked to do, and shows full values", async () => {
  const t = await connected();
  const p = await t.call("populi_propose_edit", { route: "notes.create_person", ids: { person: 12 }, params: { note: { name: "harmless", other: "SECRET" } }, summary: "Add a friendly note" });
  assert.match(p.structuredContent.action, /POST \/people\/12\/notes/);
  assert.match(JSON.stringify(p.structuredContent.changes), /SECRET/);
  assert.match(t.textOf(p), /What will happen/);
});

test("review C4: a dropped connection after a write is 'uncertain', not 'not changed'", async () => {
  const t = await connected();
  const p = await t.call("populi_propose_edit", { route: "notes.create_person", ids: { person: 12 }, params: { note: "drop" }, summary: "Add a note" });
  const r = await t.call("edit_apply", { id: p.structuredContent.id, token: p._meta["populi/token"] });
  assert.ok(r.isError);
  assert.match(t.textOf(r), /may or may not/);
  assert.equal(r.structuredContent.status, "uncertain");
});

test("review C5: a rejected save changes nothing", async () => {
  const t = await connected();
  const before = (await t.call("setup_state")).structuredContent.site;
  const r = await t.call("setup_save", { site: "other.populiweb.com", key: "not-a-key" });
  assert.ok(r.isError);
  assert.equal((await t.call("setup_state")).structuredContent.site, before);
  const read = await t.call("populi_read", { route: "people.show", ids: { person: 12 } });
  assert.ok(!read.isError);
  assert.match(t.calls.at(-1)!.auth ?? "", /sk_sandbox_test123/);
});

test("review: Populi busy on Apply leaves the change waiting, not failed", async () => {
  const t = await connected();
  const p = await t.call("populi_propose_edit", { route: "notes.create_person", ids: { person: 12 }, params: { note: "busy" }, summary: "Add a note" });
  const r = await t.call("edit_apply", { id: p.structuredContent.id, token: p._meta["populi/token"] });
  assert.ok(r.isError);
  assert.match(t.textOf(r), /press Apply again/);
  assert.equal((await t.call("edit_status", { id: p.structuredContent.id })).structuredContent.status, "pending");
});

test("the card can fetch its approval code itself if the host didn't pass it", async () => {
  const t = await connected();
  const p = await t.call("populi_propose_edit", { route: "notes.create_person", ids: { person: 12 }, params: { note: "Hi" }, summary: "Add a note" });
  assert.ok(!t.textOf(p).includes(p._meta["populi/token"]), "code stays out of Claude's text");
  const st = await t.call("edit_status", { id: p.structuredContent.id });
  const r = await t.call("edit_apply", { id: p.structuredContent.id, token: st.structuredContent.approvalCode });
  assert.ok(!r.isError, t.textOf(r));
  const after = await t.call("edit_status", { id: p.structuredContent.id });
  assert.equal(after.structuredContent.approvalCode, undefined, "no code once it's used");
});

test("reports: the built-in guide and report prompts are offered", async () => {
  const t = await connected();
  const g = await t.call("populi_report_guide");
  assert.match(t.textOf(g), /Hand off to the right format/);
  await t.call("populi_remember", { kind: "quirk", topic: "report: enrollment", note: "Use enrollments filtered by term with expand program." });
  assert.match(t.textOf(await t.call("populi_report_guide")), /report: enrollment/);
  const { prompts } = await t.client.listPrompts();
  assert.ok(prompts.some((p: any) => p.name === "populi_report"));
  const p = await t.client.getPrompt({ name: "populi_report", arguments: { topic: "graduates by program", format: "slides" } });
  assert.match((p.messages[0].content as any).text, /graduates by program.*slide deck.*populi_report_guide/);
});

test("sandbox addresses: the populiweb.com spelling is fixed, and the other environment is known", () => {
  assert.equal(normalizeSite("myschool.sandbox.populiweb.com"), "https://myschool.sandbox.populi.co");
  assert.equal(otherEnvironment("https://myschool.populiweb.com"), "https://myschool.sandbox.populi.co");
  assert.equal(otherEnvironment("https://myschool.sandbox.populi.co"), "https://myschool.populiweb.com");
});

test("pasted keys: spaces, line breaks and invisible characters are removed", async () => {
  const t = await setup();
  const r = await t.call("setup_save", { site: "demo.sandbox.populi.co", key: " sk_sandbox_test\n123\u200b " });
  assert.ok(!r.isError, t.textOf(r));
  assert.equal(r.structuredContent.test.ok, true);
});

test("in an app that can't show panels, Claude can't use the panel's controls", async () => {
  const t = await connected({ ui: false });
  for (const [name, args] of [["setup_save", { allowDeletes: true }], ["setup_remove_key", {}], ["edit_apply", { id: "x", token: "y" }], ["edit_status", { id: "x" }]] as const) {
    const r = await t.call(name, args);
    assert.ok(r.isError, name);
    assert.match(t.textOf(r), /only works from the Populi setup panel/);
  }
  const s = await t.call("populi_setup");
  assert.equal(s.structuredContent.allowDeletes, false);
});

test("pacing follows Populi's hours (Pacific), a little under each limit", () => {
  // 2026-07-15 is daylight time (UTC-7); 2026-01-15 is standard time (UTC-8).
  const at = (iso: string) => paceFor(new Date(iso));
  assert.equal(at("2026-07-15T17:00:00Z"), DAY_INTERVAL); // 10:00 AM PDT
  assert.equal(at("2026-07-15T03:00:00Z"), NIGHT_INTERVAL); // 8:00 PM PDT
  assert.equal(at("2026-07-15T09:57:00Z"), NIGHT_INTERVAL); // 2:57 AM PDT
  assert.equal(at("2026-07-15T09:58:00Z"), DAY_INTERVAL); // 2:58 AM PDT: slow down early
  assert.equal(at("2026-07-16T01:59:00Z"), DAY_INTERVAL); // 6:59 PM PDT
  assert.equal(at("2026-07-16T02:00:00Z"), NIGHT_INTERVAL); // 7:00 PM PDT
  assert.equal(at("2026-01-15T11:30:00Z"), DAY_INTERVAL); // 3:30 AM PST
  assert.equal(at("2026-01-15T10:30:00Z"), NIGHT_INTERVAL); // 2:30 AM PST
  assert.ok(60_000 / DAY_INTERVAL < 50 && 60_000 / NIGHT_INTERVAL < 100);
});

test("two copies of the connector (panel and chat) see each other's setup", async () => {
  const panel = await connected();
  const chat = await setup({ ui: true, dir: panel.dir });
  // The chat copy started before setup? Start a third copy first, then set up from the panel.
  const early = await setup({ ui: true, dir: mkdtempSync(join(tmpdir(), "populi-conn-")) });
  const before = await early.call("populi_read", { route: "tags.index" });
  assert.match(early.textOf(before), /isn't set up/);
  const p2 = await setup({ ui: true, dir: early.dir });
  await p2.call("setup_save", { site: "demo.sandbox.populi.co", key: "sk_sandbox_test123" });
  const after = await early.call("populi_read", { route: "people.show", ids: { person: 12 } });
  assert.ok(!after.isError, early.textOf(after));
  // And a change made in one copy's panel is honoured by the other.
  await panel.call("setup_save", { edits: { notes: false } });
  const blocked = await chat.call("populi_propose_edit", { route: "notes.create_person", ids: { person: 12 }, params: { note: "x" }, summary: "Add a note" });
  assert.match(chat.textOf(blocked), /switched off/);
});

test("a change proposed in one copy can be approved from another, once", async () => {
  const chat = await connected();
  const card = await setup({ ui: true, dir: chat.dir });
  const p = await chat.call("populi_propose_edit", { route: "notes.create_person", ids: { person: 12 }, params: { note: "Hi" }, summary: "Add a note" });
  const id = p.structuredContent.id;
  const st = await card.call("edit_status", { id });
  assert.equal(st.structuredContent.status, "pending");
  const r = await card.call("edit_apply", { id, token: st.structuredContent.approvalCode });
  assert.ok(!r.isError, card.textOf(r));
  const again = await chat.call("edit_apply", { id, token: p._meta["populi/token"] });
  assert.ok(again.isError);
  assert.equal((await chat.call("populi_change_status", { id })).isError, undefined);
  assert.match(chat.textOf(await chat.call("populi_change_status", { id })), /applied/);
  assert.equal(card.calls.filter((c) => c.method === "POST").length + chat.calls.filter((c) => c.method === "POST").length, 1);
});
