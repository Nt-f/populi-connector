// Edit categories: every edit route in the catalog belongs to one, by its
// documentation page (model). Staff switch categories on and off in the
// setup panel; the Populi roles on their key remain the hard limit.

export type CategoryId = "notes" | "contact" | "people" | "admissions" | "academic" | "teaching" | "campus" | "financial" | "system";

export interface Category {
  id: CategoryId;
  label: string;
  hint: string;
  /** Requests a person might make, to show what switching this on means. */
  examples: string[];
  /** How much harm a wrong change could do, in plain terms. */
  risk: "low" | "medium" | "high";
  models: string[];
  /** Never switchable from the panel: too risky for chat. */
  locked?: boolean;
}

export const EDIT_CATEGORIES: Category[] = [
  {
    id: "notes",
    label: "Notes, tags and to-dos",
    hint: "Add notes to people and organizations, tag or untag them, create and complete to-dos.",
    examples: ["Add a note to Jordan Smith: called about housing", "Tag these 12 students “Scholarship 2027”", "Make me a to-do to follow up on Friday"],
    risk: "low",
    models: ["notes", "tags", "todos"],
  },
  {
    id: "contact",
    label: "Contact information",
    hint: "Addresses, phone numbers, email addresses, relationships and organization contacts.",
    examples: ["Update Jordan’s phone number to 555-0199", "Add a mailing address for Sam Taylor"],
    risk: "medium",
    models: ["addresses", "phonenumbers", "emailaddresses", "personrelationships", "contactorganizations", "contactorganizationmembers"],
  },
  {
    id: "people",
    label: "Person records",
    hint: "Create or update people, custom fields, citizenship, race/ethnicity, communication plans, holds and discipline; portal and file access links.",
    examples: ["Correct the spelling of Jordan’s last name", "Put a registration hold on this student", "Fill in the custom field “Housing” for these students"],
    risk: "medium",
    models: ["people", "custominfodata", "personcitizenships", "personraces", "communicationplaninstances", "locks", "discipline", "files"],
  },
  {
    id: "admissions",
    label: "Admissions",
    hint: "Inquiries, leads, applications, form responses and test scores.",
    examples: ["Move this application to Accepted", "Record SAT scores for this applicant"],
    risk: "medium",
    models: ["inquiries", "leads", "applications", "formresponses", "standardizedtestscores", "standardizedtestsectionscores"],
  },
  {
    id: "academic",
    label: "Academic records",
    hint: "Enrollments, final grades, transfer credits, programs, degrees, specializations, honors, advisors, campuses.",
    examples: ["Enroll Jordan in BIO 101 for Fall", "Enter a final grade", "Add a transfer credit", "Assign an advisor"],
    risk: "high",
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
    examples: ["Mark these students present for today", "Enter assignment grades", "Post to the course bulletin"],
    risk: "medium",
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
    examples: ["Assign Jordan to a meal plan", "Change a student’s room plan"],
    risk: "medium",
    models: ["roomplanstudents", "mealplanstudents"],
  },
  {
    id: "financial",
    label: "Financial and financial aid",
    hint: "Charges, payments, transactions, invoices, tuition schedules, payment plans, aid awards and disbursements, donations.",
    examples: ["Add a $50 late fee to this account", "Record a payment", "Award a scholarship"],
    risk: "high",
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
    examples: ["Create a Populi user", "Change someone’s roles"],
    risk: "high",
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
