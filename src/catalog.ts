// The Populi API v2 route catalog (built from the docs by
// scripts/build-catalog.mjs) and a small search over it.
import data from "./catalog/catalog.json" with { type: "json" };

export interface Param {
  name: string;
  required: boolean;
  type: string;
  desc?: string;
}

export interface Route {
  id: string;
  model: string;
  op: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
  kind: "read" | "edit";
  why?: string;
  description: string;
  params: Param[];
  actions?: Param[];
  example?: unknown;
  expand?: string[];
  filters?: string[];
  roles?: string[];
}

export interface Catalog {
  source: string;
  docs_updated: string | null;
  built: string;
  models: Record<string, { name: string; attributes: { name: string; required: boolean; type: string }[] }>;
  routes: Route[];
}

export const catalog = data as unknown as Catalog;
const byId = new Map(catalog.routes.map((r) => [r.id, r]));

export function getRoute(id: string): Route | undefined {
  return byId.get(id.trim().toLowerCase());
}

/** Finds the documented route for a concrete path, e.g. GET /people/12/tags. */
export function matchPath(method: string, path: string): Route | undefined {
  const m = method.toUpperCase();
  const segs = path.replace(/^\/?(api2\/)?/, "/").replace(/\?.*$/, "").replace(/\/+$/, "").split("/");
  // Literal segments win over placeholders, and placeholders only take
  // numbers: "/people/1/addresses/set" is addresses.set, never addresses.show.
  let best: Route | undefined;
  let bestLiteral = -1;
  for (const r of catalog.routes) {
    if (r.method !== m) continue;
    const rs = r.path.replace(/\/+$/, "").split("/");
    if (rs.length !== segs.length) continue;
    let literal = 0;
    const ok = rs.every((s, i) => {
      if (/^\(.+\)$/.test(s)) return /^\d{1,12}$/.test(segs[i]);
      if (s === segs[i]) {
        literal++;
        return true;
      }
      return false;
    });
    if (ok && literal > bestLiteral) {
      best = r;
      bestLiteral = literal;
    }
  }
  return best;
}

const ACTION_SEGMENT = /^(update\w*|set|add|remove|delete|hard_delete\w*|void|reverse|repost|post|finalize|complete|apply|submit|link\w*|unlink\w*|unverify|unsubscribe|resubscribe|restore|mark_deceased|block|unblock|deactivate|invoice|update_status|update_attendance|update_final_grade)$/;

/** The read route that shows the object an edit route changes, if any. */
export function showRouteFor(edit: Route): Route | undefined {
  let p = edit.path.replace(/\/+$/, "");
  if (edit.method === "PUT" || edit.method === "DELETE") {
    // PUT/DELETE /x/(id) -> GET /x/(id)
  } else {
    const last = p.split("/").pop() ?? "";
    if (/^\(.+\)$/.test(last)) return undefined;
    // POST /people/(person)/notes creates something new: there is no "before"
    // (the parent record is not what changes).
    if (!ACTION_SEGMENT.test(last)) return undefined;
    p = p.slice(0, p.lastIndexOf("/"));
    // POST /x/(id)/update -> GET /x/(id); GET /people/(person)/tags/add -> GET /people/(person)/tags
  }
  return catalog.routes.find((r) => r.kind === "read" && r.method === "GET" && r.path.replace(/\/+$/, "") === p);
}

const STOP = new Set("a an the of for to in on and or by with from my all get show list find me i want what who".split(" "));
const SYN: Record<string, string[]> = {
  student: ["students", "people", "person"],
  students: ["student", "people", "person"],
  person: ["people", "student"],
  phone: ["phonenumbers"],
  email: ["emailaddresses"],
  address: ["addresses"],
  grade: ["grades", "gradereport", "final_grade", "assignmentgrades"],
  grades: ["grade", "gradereport"],
  class: ["courseofferings", "course"],
  classes: ["courseofferings", "course"],
  course: ["courseofferings", "catalogcourses"],
  term: ["academicterms"],
  semester: ["academicterms"],
  balance: ["balances", "personbalances"],
  tag: ["tags"],
  note: ["notes"],
  todo: ["todos"],
  enrollment: ["enrollments", "coursestudents"],
  transcript: ["transcript", "export_transcript", "transfercredits"],
  hold: ["locks"],
  holds: ["locks"],
  advisor: ["advisors", "advisees", "studentadvisors"],
  applicant: ["applications"],
  aid: ["aidawards", "financialaid"],
};

function words(s: string): string[] {
  return s
    .toLowerCase()
    .split(/[^a-z0-9_]+/)
    .filter((w) => w && !STOP.has(w));
}

/**
 * Ranks routes for a plain-language query. boost(route) adds learned
 * weight (routes this person used before, routes with notes).
 */
export function searchRoutes(query: string, opts: { kind?: "read" | "edit"; limit?: number; boost?: (r: Route) => number } = {}): Route[] {
  const q = words(query);
  const terms = new Set(q.flatMap((w) => [w, ...(SYN[w] ?? [])]));
  const scored: [number, Route][] = [];
  for (const r of catalog.routes) {
    if (opts.kind && r.kind !== opts.kind) continue;
    const hay = {
      id: r.id,
      path: r.path.toLowerCase(),
      model: r.model,
      op: r.op.toLowerCase(),
      desc: r.description.toLowerCase(),
      params: r.params.map((p) => p.name).join(" "),
    };
    let s = 0;
    for (const t of terms) {
      const orig = q.includes(t) ? 1 : 0.6;
      if (hay.model === t || hay.model === t + "s") s += 6 * orig;
      if (hay.path.includes("/" + t)) s += 4 * orig;
      if (hay.op.includes(t)) s += 3 * orig;
      if (hay.params.includes(t)) s += 1 * orig;
      if (hay.desc.includes(t)) s += 1 * orig;
    }
    if (s === 0) continue;
    if (/^(index|show)$/.test(r.op)) s += 0.5;
    s += opts.boost?.(r) ?? 0;
    scored.push([s, r]);
  }
  scored.sort((a, b) => b[0] - a[0]);
  return scored.slice(0, opts.limit ?? 8).map(([, r]) => r);
}

/** Compact description of a route for the model. */
export function describeRoute(r: Route, full = false) {
  return {
    route: r.id,
    kind: r.kind === "read" ? "read (runs right away)" : "edit (needs the person's approval)",
    call: `${r.method} ${r.path}`,
    what: r.description || r.op,
    params: r.params.map((p) => `${p.name}${p.required ? " (required)" : ""}: ${p.type}${p.desc ? ` - ${p.desc}` : ""}`),
    ...(r.actions?.length ? { actions: r.actions.map((p) => `${p.name}: ${p.type}${p.desc ? ` - ${p.desc}` : ""}`) } : {}),
    ...(r.example !== undefined ? { example_params: r.example } : {}),
    ...(full && r.expand?.length ? { expand: r.expand } : r.expand?.length ? { expand: r.expand.slice(0, 12) } : {}),
    ...(full && r.filters?.length ? { filter_fields: r.filters } : r.filters?.length ? { filter_fields: `${r.filters.length} fields; ask for full details` } : {}),
    ...(full && r.roles?.length ? { roles: r.roles } : {}),
  };
}
