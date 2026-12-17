// Builds src/catalog/catalog.json from Populi's API v2 documentation
// (https://populi.co/api/). Run: node scripts/build-catalog.mjs [docsDir]
//
// docsDir holds index.html and models/*.html as downloaded from
// populi.co/api/. With no argument the pages are downloaded into
// .cache/populi-docs first (about 17 MB, one request every 0.2 s).
//
// Every route is classified. A route is an open "read" only when it is
// positively identified as one: GET, a description that retrieves or
// returns, and no action word in its path or name. Everything else is an
// "edit", which the connector only runs after a person confirms it.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "https://populi.co/api/";

async function download(dir) {
  mkdirSync(join(dir, "models"), { recursive: true });
  const get = async (p) => {
    const r = await fetch(BASE + p);
    if (!r.ok) throw new Error(`${p}: HTTP ${r.status}`);
    return r.text();
  };
  const index = await get("");
  writeFileSync(join(dir, "index.html"), index);
  const pages = [...new Set(index.match(/models\/[a-z_]+\.html/g))];
  for (const p of pages) {
    if (existsSync(join(dir, p))) continue;
    writeFileSync(join(dir, p), await get(p));
    await new Promise((r) => setTimeout(r, 200));
  }
}

const decode = (s) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

function tableRows(html) {
  const body = html.match(/<tbody>([\s\S]*?)<\/tbody>/);
  if (!body) return [];
  return [...body[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) =>
    [...m[1].matchAll(/<td>([\s\S]*?)<\/td>/g)].map((c) => decode(c[1])),
  );
}

// h3 subsections of one method section, by id prefix.
function subsections(sec) {
  const out = {};
  const parts = sec.split(/<h3 id='/);
  for (const p of parts.slice(1)) {
    const id = p.slice(0, p.indexOf("'")).replace(/-\d+$/, "");
    out[id] = p;
  }
  return out;
}

// Words that mean a route changes something, wherever they appear as the
// last path segment or the method name.
const ACTION_WORDS = new Set(
  (
    "add apply approve archive assign attach block cancel clear close complete copy create deactivate decline " +
    "delete deny detach disable drop enable enroll finalize generate hard_delete hide import link link_to_owner " +
    "link_to_person lock mark mark_deceased merge move pay post publish record refund reject remove remove_all " +
    "reorder repost request reset restore resubscribe reverse run schedule send set show_in submit sync toggle " +
    "unblock unenroll unlink unlink_donor unlink_person unlink_soft_credit unlock unpublish unsubscribe unverify " +
    "update update_image update_profile_picture upload upload_file verify void waive withdraw"
  ).split(" "),
);
const READ_DESCRIPTION = /^(retrieves?|returns?|gets?|lists?|looks? up|shows?|finds?|searches|fetch|downloads?|exports?|provides?|checks?|calculates?)\b/i;

// GET routes whose docs give no (or an unusual) description, checked by
// hand against their doc sections (name, path, parameters, example) and
// judged to only return data. Left out on purpose, so they need approval:
// users.enable_external_email_account (creates an account),
// students.get_online_payment_link (may create a link),
// people.portal_links and files.download_link (may hand out access links),
// customerbackups.download (the whole school's database).
const REVIEWED_READS = new Set(
  (
    "academicterms.courseofferings academicterms.enrollments academicterms.students academicterms.waitinglist " +
    "academicyears.current account.changelog account.logins aidawards.index_by_student aiddisbursements.index_by_award " +
    "applications.fields applications.show_online_reference assignmentsubmissions.comments courseassignments.rubric_scores " +
    "courseevaluations.answers courseofferings.calendar courseofferings.syllabus coursestudents.attendance " +
    "customerbackups.most_recent_completed dataslicerreports.results degreelevels.students degrees.students " +
    "donations.recurring files.download idcardtemplates.export_person libraryresources.library_fields " +
    "payments.recurring people.possible_duplicates populiinvoice.index populipayment.index " +
    "printlayouts.types programs.students programs.transfer_credit_grade_options roles.members specializations.students " +
    "students.balances_person students.degree_audit students.deposits_person students.enrollments students.export_transcript " +
    "students.financial_history students.export_grade_report students.show_schedule students.transcript " +
    "students.transcript_notes students.balances_index rooms.schedule"
  ).split(" "),
);

function classify(method, path, op, description, id) {
  if (method !== "GET") return { kind: "edit", why: `${method} request` };
  if (REVIEWED_READS.has(id)) return { kind: "read" };
  const last = path.split("/").filter(Boolean).pop() ?? "";
  if (ACTION_WORDS.has(last)) return { kind: "edit", why: `path ends in "${last}"` };
  if (ACTION_WORDS.has(op)) return { kind: "edit", why: `method "${op}"` };
  if (!READ_DESCRIPTION.test(description))
    return { kind: "edit", why: "description does not say it only retrieves data" };
  return { kind: "read" };
}

function parseModel(file) {
  const html = readFileSync(file, "utf8");
  const sections = html.split(/<h2 id='/).slice(1);
  let object = null;
  const routes = [];
  for (const s of sections) {
    const id = s.slice(0, s.indexOf("'"));
    const title = decode(s.slice(s.indexOf(">") + 1, s.indexOf("</h2>")));
    if (/^the-.*-object$/.test(id)) {
      object = {
        name: title.replace(/^The (.*) object$/, "$1"),
        attributes: tableRows(s).map(([name, required, type]) => ({ name, required: required === "Yes", type })),
      };
      continue;
    }
    const sub = subsections(s);
    const req = sub["http-request"]?.match(/<code>(GET|POST|PUT|DELETE|PATCH) ([^<]+)<\/code>/);
    if (!req) continue;
    const [, method, path] = req;
    const pre = s.slice(0, s.indexOf("<h3 id='http-request"));
    const paras = [...pre.matchAll(/<p>([\s\S]*?)<\/p>/g)]
      .map((m) => decode(m[1]))
      .filter((p) => p && !/^Example (code|response|request)/i.test(p));
    const description = paras.join(" ");
    // The curl example's -d body: the exact shape Populi expects.
    const curl = pre.match(/<pre class="highlight shell[^"]*"><code>([\s\S]*?)<\/code><\/pre>/);
    let example;
    if (curl) {
      const text = decode(curl[1].replace(/<br\s*\/?>/g, " "));
      const d = text.match(/-d '([\s\S]*)'/);
      if (d) {
        try {
          example = JSON.parse(d[1]);
        } catch {
          example = d[1].trim();
        }
      }
    }
    const params = sub.parameters
      ? tableRows(sub.parameters).map(([name, required, type, desc]) => ({
          name,
          required: required === "Yes",
          type,
          ...(desc ? { desc } : {}),
        }))
      : [];
    const actions = sub["action-parameters"]
      ? tableRows(sub["action-parameters"]).map(([name, required, type, desc]) => ({
          name,
          required: required === "Yes",
          type,
          ...(desc ? { desc } : {}),
        }))
      : [];
    const expand = sub["expandable-properties"]
      ? [...sub["expandable-properties"].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => decode(m[1]))
      : [];
    const filters = sub["filter-condition-parameters"]
      ? tableRows(sub["filter-condition-parameters"]).map(([name, type]) => `${name}:${type}`)
      : [];
    const roles = sub.permissions
      ? [...sub.permissions.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => decode(m[1]))
      : [];
    routes.push({
      id: "",
      _opid: id.replace(/-\d+$/, ""),
      op: title,
      method,
      path,
      description,
      params,
      ...(actions.length ? { actions } : {}),
      ...(example !== undefined ? { example } : {}),
      ...(expand.length ? { expand } : {}),
      ...(filters.length ? { filters } : {}),
      ...(roles.length ? { roles } : {}),
    });
  }
  return { object, routes };
}

async function main() {
  let dir = process.argv[2];
  if (!dir) {
    dir = join(root, ".cache", "populi-docs");
    await download(dir);
  }
  const index = readFileSync(join(dir, "index.html"), "utf8");
  const updated = index.match(/updated on ([0-9-]+ [0-9:]+ \w+)/)?.[1] ?? null;
  const files = readdirSync(join(dir, "models")).filter((f) => f.endsWith(".html")).sort();
  const models = {};
  const routes = [];
  const seen = new Set();
  for (const f of files) {
    const model = f.replace(/\.html$/, "");
    const { object, routes: rs } = parseModel(join(dir, "models", f));
    if (object) models[model] = object;
    for (const r of rs) {
      // Route ids are stable and readable: "people.show", "people.emailaddresses.update".
      let id = `${model}.${r.op.replace(/[^a-z0-9_]+/gi, "_").replace(/^_|_$/g, "")}`.toLowerCase();
      for (let n = 2; seen.has(id); n++) id = id.replace(/~\d+$/, "") + "~" + n;
      seen.add(id);
      r.id = id;
      r.model = model;
      const c = classify(r.method, r.path, r._opid, r.description, id);
      delete r._opid;
      r.kind = c.kind;
      if (c.why) r.why = c.why;
      routes.push(r);
    }
  }
  const out = { source: BASE, docs_updated: updated, built: new Date().toISOString().slice(0, 10), models, routes };
  const target = join(root, "src", "catalog", "catalog.json");
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify(out));
  const reads = routes.filter((r) => r.kind === "read").length;
  console.log(`${routes.length} routes (${reads} reads, ${routes.length - reads} edits), ${Object.keys(models).length} models → ${target}`);
  // Print GET routes that were not classified as reads, for review.
  for (const r of routes.filter((r) => r.method === "GET" && r.kind === "edit"))
    console.log(`  GET treated as edit: ${r.path}  (${r.why})`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
