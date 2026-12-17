// The approval card: shows one proposed change and applies it only when
// the person presses Apply. The one-time token arrives in the tool
// result's _meta, which the model does not see.
import { BASE_CSS, call, connect, h } from "./common.ts";

const css = `
.head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
.title{font-size:15px;font-weight:600;line-height:1.35}
table{width:100%;border-collapse:collapse;margin-top:12px;font-size:13px}
th{text-align:left;font-weight:600;color:var(--fg2);font-size:12px;padding:6px 8px;border-bottom:1px solid var(--line)}
td{padding:7px 8px;border-bottom:1px solid var(--line);vertical-align:top;word-break:break-word}
td.now{color:var(--fg2);text-decoration:line-through;text-decoration-color:var(--fg3)}
td.after{font-weight:600}
td.field{color:var(--fg2);width:30%}
.actions{display:flex;gap:8px;margin-top:14px}
.actions button.primary{min-width:140px}
.status{margin-top:12px}
pre{white-space:pre-wrap;background:var(--bg2);border-radius:var(--r);padding:8px 10px;margin:6px 0 0;font:12px/1.45 var(--mono)}
`;

let app: ReturnType<typeof connect>;
let d: any = null;
let token = "";
let busy = false;
let result: { kind: string; text: string } | null = null;
const root = document.getElementById("app")!;

function render() {
  root.replaceChildren();
  if (!d) {
    root.append(h("div", { class: "wrap muted" }, "Preparing the change…"));
    return;
  }
  const where = d.sandbox ? h("span", { class: "pill info" }, "Sandbox") : d.sandbox === false ? h("span", { class: "pill warn" }, "Live Populi") : h("span", { class: "pill" }, "Populi");
  const done = d.status !== "pending";
  const canAct = !done && !!token && !busy && Date.now() < d.expiresAt;

  const apply = h(
    "button",
    {
      class: d.destructive || d.irreversible ? "danger" : "primary",
      disabled: !canAct,
      onclick: async () => {
        busy = true;
        result = { kind: "info", text: "Applying…" };
        render();
        try {
          await ensureCode();
          const r = await call(app, "edit_apply", { id: d.id, token });
          d = { ...d, ...r };
          result = { kind: "ok", text: r._message };
        } catch (e: any) {
          result = { kind: "bad", text: e.message };
          try {
            d = { ...d, ...(await call(app, "edit_status", { id: d.id })) };
          } catch {}
        }
        busy = false;
        render();
        tellClaude();
      },
    },
    d.destructive ? "Yes, remove it" : "Apply change",
  );
  const cancel = h(
    "button",
    {
      disabled: !canAct,
      onclick: async () => {
        busy = true;
        try {
          await ensureCode();
          const r = await call(app, "edit_cancel", { id: d.id, token });
          d = { ...d, ...r };
          result = { kind: "info", text: "Cancelled. Nothing was changed." };
        } catch (e: any) {
          result = { kind: "bad", text: e.message };
        }
        busy = false;
        render();
        tellClaude();
      },
    },
    "Cancel",
  );

  const statusMsg =
    result ??
    (d.status === "applied"
      ? { kind: "ok", text: d.outcome ?? "Applied." }
      : d.status === "cancelled"
        ? { kind: "info", text: "Cancelled. Nothing was changed." }
        : d.status === "failed"
          ? { kind: "bad", text: d.outcome ?? "Failed." }
          : d.status === "uncertain"
            ? { kind: "warn", text: d.outcome ?? "No clear answer from Populi — check Populi before trying again." }
            : d.status === "expired" || Date.now() > d.expiresAt
              ? { kind: "warn", text: "This proposal expired. Ask Claude to propose it again." }
              : !token
                ? { kind: "warn", text: "This card can't apply changes (it was reopened). Ask Claude to propose the change again." }
                : null);

  root.append(
    h(
      "div",
      { class: "wrap" },
      h(
        "div",
        { class: "card", style: "margin-top:0" + (d.destructive ? ";border-color:var(--bad)" : "") },
        h("div", { class: "head" }, h("div", {}, h("div", { class: "tiny" }, `Proposed change · ${d.category} · Claude's description:`), h("div", { class: "title" }, d.summary)), where),
        h("p", { class: "small", style: "margin:6px 0 0" }, h("span", { class: "muted" }, "What Populi will be asked to do: "), h("span", { class: "mono" }, d.action ?? d.call)),
        d.subject ? h("p", { class: "small muted", style: "margin:6px 0 0" }, `Record: ${d.subject}`) : null,
        d.destructive ? h("div", { class: "msg bad" }, "This removes something from Populi. It may not be possible to undo.") : d.irreversible ? h("div", { class: "msg bad" }, "This may not be possible to undo.") : null,
        d.sandbox === false && !d.destructive ? h("div", { class: "msg warn" }, "This changes your live Populi.") : null,
        ...(d.warnings ?? []).map((w: string) => h("div", { class: "msg warn" }, w)),
        d.changes?.length
          ? h(
              "table",
              {},
              h("thead", {}, h("tr", {}, h("th", {}, "What"), h("th", {}, "Now"), h("th", {}, "After"))),
              h(
                "tbody",
                {},
                ...d.changes.map((c: any) => h("tr", {}, h("td", { class: "field" }, c.field), h("td", { class: c.now !== undefined ? "now" : "muted" }, c.now ?? "—"), h("td", { class: "after" }, c.after ?? ""))),
              ),
            )
          : null,
        !done ? h("div", { class: "actions" }, apply, cancel) : null,
        statusMsg ? h("div", { class: "msg " + statusMsg.kind + " status", role: "status" }, statusMsg.text) : null,
        h("details", { style: "margin-top:10px" }, h("summary", {}, "Technical details"), h("pre", {}, `${d.call}\n${JSON.stringify(d.params, null, 2)}`), h("p", { class: "tiny" }, `${d.site} · route ${d.route} · change ${d.id}`)),
      ),
    ),
  );
}

/** Lets Claude know the outcome without the person having to type it. */
function tellClaude() {
  const text = `Populi change ${d.id} (${d.summary}): ${d.status}${d.outcome ? ` — ${d.outcome}` : ""}`;
  app.updateModelContext({ content: [{ type: "text", text }] }).catch(() => {});
}

/** Gets the approval code from the connector if the host didn't hand it to the card. */
async function ensureCode() {
  if (token || !d?.id) return;
  const r = await call(app, "edit_status", { id: d.id });
  token = r.approvalCode ?? r._meta?.["populi/token"] ?? "";
}

document.head.append(h("style", {}, BASE_CSS + css));
render();
app = connect("Populi change approval", async (r) => {
  token = (r?._meta?.["populi/token"] as string) ?? token;
  if (r?.structuredContent?.id) d = r.structuredContent;
  render();
  // When a conversation is reopened, show the change's real status.
  if (d?.id) {
    try {
      const st = await call(app, "edit_status", { id: d.id });
      if (!token) token = st.approvalCode ?? st._meta?.["populi/token"] ?? "";
      const { approvalCode, _meta, ...rest } = st;
      d = { ...d, ...rest };
    } catch {
      if (d.status === "pending") d = { ...d, status: "expired" };
    }
    render();
  }
});
