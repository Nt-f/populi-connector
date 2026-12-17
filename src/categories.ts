// Edit categories: every edit route in the catalog belongs to one, by its
// documentation page (model). Staff switch categories on and off in the
// setup panel; the Populi roles on their key remain the hard limit.

export type CategoryId = "notes" | "contact" | "people" | "admissions" | "academic" | "teaching" | "campus" | "financial" | "system";

export interface Category {
  id: CategoryId;
  label: string;
  hint: string;
  models: string[];
  /** Never switchable from the panel: too risky for chat. */
  locked?: boolean;
}

export const EDIT_CATEGORIES: Category[] = [
  {
    id: "notes",
    label: "Notes, tags and to-dos",
    hint: "Add notes to people and organizations, tag or untag them, create and complete to-dos.",
    models: ["notes", "tags", "todos"],
  },
  {
    id: "contact",
    label: "Contact information",
    hint: "Addresses, phone numbers, email addresses, relationships and organization contacts.",
    models: ["addresses", "phonenumbers", "emailaddresses", "personrelationships", "contactorganizations", "contactorganizationmembers"],
  },
  {
    id: "people",
    label: "Person records",
    hint: "Create or update people, custom fields, citizenship, race/ethnicity, communication plans, holds and discipline; portal and file access links.",
    models: ["people", "custominfodata", "personcitizenships", "personraces", "communicationplaninstances", "locks", "discipline", "files"],
  },
  {
    id: "admissions",
    label: "Admissions",
    hint: "Inquiries, leads, applications, form responses and test scores.",
    models: ["inquiries", "leads", "applications", "formresponses", "standardizedtestscores", "standardizedtestsectionscores"],
  },
  {
    id: "academic",
    label: "Academic records",
    hint: "Enrollments, final grades, transfer credits, programs, degrees, specializations, honors, advisors, campuses.",
    models: [
      "coursestudents",
      "transfercredits",
      "transfercreditprograms",
      "transferinstitutions",
      "studentprograms",
      "studentdegrees",
      "studentspecializations",
      "studenthonors",
      "studentadvisors",
      "studentcampuses",
      "students",
      "courseofferings",
    ],
  },
  {
    id: "teaching",
    label: "Courses and teaching",
    hint: "Assignments, grades on assignments, attendance, course schedules, lessons, links, bulletin posts, calendar, library.",
    models: [
      "assignmentgrades",
      "assignmentgroups",
      "assignmentsubmissions",
      "courseassignments",
      "coursemeetings",
      "courseschedules",
      "bulletinboardposts",
      "links",
      "digitalresources",
      "calendarevents",
      "libraryresources",
      "libraryresourcecopies",
    ],
  },
  {
    id: "campus",
    label: "Campus life",
    hint: "Room plans and meal plans.",
    models: ["roomplanstudents", "mealplanstudents"],
  },
  {
    id: "financial",
    label: "Financial and financial aid",
    hint: "Charges, payments, transactions, invoices, tuition schedules, payment plans, aid awards and disbursements, donations.",
    models: [
      "aidapplications",
      "aidawards",
      "aiddisbursementbatches",
      "aiddisbursements",
      "donations",
      "financialtransactions",
      "payments",
      "pendingcharges",
      "paymentplanstudents",
      "tuitionschedulestudents",
      "studentdefaulttuitionschedules",
    ],
  },
  {
    id: "system",
    label: "User accounts, roles and backups",
    hint: "Always off: create/block/delete users, change roles, request backups. Do these in Populi itself.",
    models: ["users", "roles", "customerbackups"],
    locked: true,
  },
];

export const DEFAULT_ON: CategoryId[] = ["notes"];

const byModel = new Map<string, CategoryId>();
for (const c of EDIT_CATEGORIES) for (const m of c.models) byModel.set(m, c.id);

/** Category of an edit route; unknown models (new in the docs) fall into "system", i.e. off. */
export function categoryOf(model: string): Category {
  const id = byModel.get(model) ?? "system";
  return EDIT_CATEGORIES.find((c) => c.id === id)!;
}

/** Edits that remove or destroy something. */
export function isDelete(r: { method: string; op: string; path: string }): boolean {
  if (r.method === "DELETE") return true;
  const last = r.path.split("/").filter(Boolean).pop() ?? "";
  return /^(delete|remove|hard_delete|void|reverse|unlink|deactivate|block)/.test(last) || /^(delete|remove|hard_delete|void|reverse|deactivate|block)/i.test(r.op);
}
