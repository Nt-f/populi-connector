// The setup panel: school address, API key (with instructions for the
// Populi admin), connection test, which edits Claude may propose, and the
// optional shared folder for learnings.
import { BASE_CSS, call, connect, h } from "./common.ts";

const css = `
.step{display:grid;grid-template-columns:26px 1fr;gap:10px;margin-top:14px}
.num{width:24px;height:24px;border-radius:50%;background:var(--bg3);color:var(--fg2);display:grid;place-items:center;font-size:12px;font-weight:700}
.num.done{background:var(--okbg);color:var(--ok)}
.admin{background:var(--bg2);border:1px dashed var(--line2);border-radius:var(--r);padding:10px 12px;margin-top:8px;white-space:pre-wrap;font-size:12.5px}
.toggle{display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:start;padding:9px 0;border-top:1px solid var(--line)}
.toggle:first-of-type{border-top:0}
.toggle input{margin-top:3px;width:16px;height:16px;accent-color:var(--fg)}
.toggle b{font-weight:600}
.toggle.locked{opacity:.65}
.perm-summary{display:grid;gap:6px;margin:8px 0 12px;padding:10px 12px;border-radius:10px;background:var(--bg2);font-size:13px}
.perm-summary div{display:grid;grid-template-columns:110px 1fr;gap:8px}
.perm-summary b{font-weight:600}
.risk{font-size:11px;font-weight:600;padding:1px 7px;border-radius:999px;margin-left:6px;vertical-align:1px}
.risk.low{background:color-mix(in srgb,#2e7d32 16%,transparent);color:#2e7d32}
.risk.medium{background:color-mix(in srgb,#b26a00 16%,transparent);color:#b26a00}
.risk.high{background:color-mix(in srgb,#c62828 16%,transparent);color:#c62828}
.state{font-size:12px;margin-top:3px}
.state.on{color:var(--fg)}
.ex{margin:4px 0 0;padding-left:16px;font-size:12px}
.ex li{margin:1px 0}
`;

let app: ReturnType<typeof connect>;
let s: any = null;
let busy = false;
// What the person has typed but not saved yet survives re-drawing the panel.
const draft: { site?: string; name?: string; key?: string; folder?: string } = {};
let confirmRemove = false;
let flash: { kind: string; text: string } | null = null;
const root = document.getElementById("app")!;

function adminText(name: string) {
  const who = name.trim() || "<Your name>";
  return `Hi, could you create a Populi API key for me to use with Claude?

1. In Populi go to Account & Settings → (Account) API → Keys → Add a key.
2. Name it: ${who} - Claude
3. Give it only the roles I need. For looking things up, a read role such as Staff or Academic Auditor is enough. Only add a role that can change records (e.g. Registrar) if I'll be making changes through Claude.
4. Add me as a Log Viewer of the key, so I can see what it did.
5. Copy the key's token (it starts with sk_) and send it to me privately — not in a shared channel.

Thanks!`;
}

function render() {
  root.replaceChildren();
  if (!s) {
    root.append(h("div", { class: "wrap muted" }, "Loading Populi setup…"));
    return;
  }
  const connected = s.site && s.hasKey && s.test?.ok !== false;
  const status = !s.site
    ? h("span", { class: "pill" }, "Not set up")
    : !s.hasKey
      ? h("span", { class: "pill warn" }, "Needs API key")
      : s.test?.ok === false
        ? h("span", { class: "pill bad" }, "Can't connect")
        : s.sandbox
          ? h("span", { class: "pill info" }, "Connected · Sandbox")
          : s.sandbox === false
            ? h("span", { class: "pill ok" }, "Connected · Live")
            : h("span", { class: "pill" }, "Key saved");

  const siteIn = h("input", { type: "text", id: "site", placeholder: "yourschool.populiweb.com", value: draft.site ?? (s.site ? s.site.replace(/^https:\/\//, "") : ""), disabled: s.siteFromEnv, autocomplete: "off", spellcheck: "false", oninput: (e: any) => (draft.site = e.target.value) });
  const nameIn = h("input", { type: "text", id: "name", placeholder: "e.g. Sam Taylor", value: draft.name ?? s.userName ?? "", autocomplete: "name", oninput: (e: any) => (draft.name = e.target.value) });
  const keyIn = h("input", { type: "password", id: "key", placeholder: s.hasKey ? "Saved — paste a new key only to replace it" : "sk_…", value: draft.key ?? "", autocomplete: "off", spellcheck: "false", oninput: (e: any) => (draft.key = e.target.value) });
  const adminBox = h("div", { class: "admin" }, adminText(nameIn.value));
  nameIn.addEventListener("input", () => (adminBox.textContent = adminText(nameIn.value)));

  const copyBtn = h(
    "button",
    {
      onclick: async () => {
        try {
          await navigator.clipboard.writeText(adminBox.textContent ?? "");
          copyBtn.textContent = "Copied";
        } catch {
          const r = document.createRange();
          r.selectNodeContents(adminBox);
          getSelection()?.removeAllRanges();
          getSelection()?.addRange(r);
          copyBtn.textContent = "Selected — press Ctrl/⌘+C";
        }
        setTimeout(() => (copyBtn.textContent = "Copy message"), 2500);
      },
    },
    "Copy message",
  );

  const save = async (extra: Record<string, unknown>, okText?: string) => {
    if (busy) return;
    busy = true;
    flash = { kind: "info", text: "Saving…" };
    render();
    try {
      const r = await call(app, "setup_save", extra);
      s = r;
      for (const k of Object.keys(extra)) {
        if (k === "site") delete draft.site;
        if (k === "key") delete draft.key;
        if (k === "userName") delete draft.name;
        if (k === "sharedDir") delete draft.folder;
      }
      flash = r.test ? { kind: r.test.ok ? "ok" : "bad", text: r.test.message } : { kind: "ok", text: okText ?? "Saved." };
    } catch (e: any) {
      flash = { kind: "bad", text: e.message };
    } finally {
      busy = false;
      render();
    }
  };

  const connectBtn = h(
    "button",
    { class: "primary", disabled: busy, onclick: () => save({ site: siteIn.value, key: keyIn.value, userName: nameIn.value }) },
    s.hasKey ? "Save and test" : "Connect",
  );
  const testBtn = s.site && s.hasKey
    ? h("button", {
        disabled: busy,
        onclick: async () => {
          busy = true;
          flash = { kind: "info", text: "Testing…" };
          render();
          try {
            s = await call(app, "setup_test");
            flash = { kind: s.test.ok ? "ok" : "bad", text: s.test.message };
          } catch (e: any) {
            flash = { kind: "bad", text: e.message };
          }
          busy = false;
          render();
        },
      }, "Test connection")
    : null;

  const RISK: Record<string, string> = { low: "Low risk", medium: "Medium risk", high: "High risk" };
  const toggles = s.categories.map((c: any) => {
    const box = h("input", {
      type: "checkbox",
      checked: c.on,
      disabled: c.locked || busy,
      "aria-label": c.label,
      onchange: (e: any) =>
        save({ edits: { [c.id]: e.target.checked } }, e.target.checked ? `${c.label} is on: Claude may now suggest these changes. Each one still needs your Apply.` : `${c.label} is off: Claude will tell you it can't change these.`),
    });
    const state = c.locked
      ? "Never from Claude. Do these in Populi itself."
      : c.on
        ? "On: Claude may suggest these. Nothing changes until you press Apply."
        : "Off: Claude can look these up but won't suggest changing them.";
    return h(
      "label",
      { class: "toggle" + (c.locked ? " locked" : ""), style: "font-weight:400;margin:0" },
      box,
      h(
        "span",
        {},
        h("b", {}, c.label),
        h("span", { class: `risk ${c.risk}` }, c.locked ? "Not allowed" : RISK[c.risk] ?? ""),
        h("br"),
        h("span", { class: "small muted" }, c.hint),
        c.examples?.length ? h("ul", { class: "ex muted" }, ...c.examples.map((x: string) => h("li", {}, `\u201c${x}\u201d`))) : null,
        h("div", { class: "state" + (c.on ? " on" : " muted") }, state),
      ),
    );
  });
  const onNames = s.categories.filter((c: any) => c.on).map((c: any) => c.label);
  const permSummary = h(
    "div",
    { class: "perm-summary", role: "note" },
    h("div", {}, h("b", {}, "Always"), h("span", {}, "Look up anything your key\u2019s Populi roles can see. Nothing changes.")),
    h("div", {}, h("b", {}, "With your OK"), h("span", {}, onNames.length ? `Suggest changes in: ${onNames.join(", ")}${s.allowDeletes ? " (including deletes)" : ""}. Each shows you a card; nothing happens until you press Apply.` : "Nothing: Claude can only look things up.")),
    h("div", {}, h("b", {}, "Never"), h("span", {}, "User accounts, roles and backups, or anything your key\u2019s Populi roles don\u2019t allow.")),
  );
  const delBox = h("input", { type: "checkbox", checked: s.allowDeletes, disabled: busy, onchange: (e: any) => save({ allowDeletes: e.target.checked }, e.target.checked ? "Deleting is allowed (each delete still needs your approval)." : "Deleting is off.") });

  const folderIn = h("input", { type: "text", placeholder: "e.g. C:\\Users\\you\\OneDrive - School\\Populi Claude notes", value: draft.folder ?? s.sharedDir ?? "", spellcheck: "false", oninput: (e: any) => (draft.folder = e.target.value) });

  root.append(
    h(
      "div",
      { class: "wrap" },
      h("div", { class: "spread" }, h("h1", {}, "Connect Claude to Populi"), status),
      s.update
        ? h(
            "div",
            { class: "msg info" },
            `A newer version (${s.update.version}) is available. `,
            h("a", { href: s.update.url, onclick: (e: Event) => { e.preventDefault(); app.openLink({ url: s.update.url }).catch(() => {}); } }, "Download it"),
            ", then double-click the file to install it over this one. Your settings and key are kept.",
          )
        : null,
      h("p", { class: "muted small", style: "margin-top:4px" }, "Claude can look things up in Populi for you. It can also suggest changes, but a change happens only when you press Apply on the card Claude shows you."),

      h(
        "div",
        { class: "card" },
        h("div", { class: "step" }, h("div", { class: "num" + (s.site ? " done" : "") }, "1"), h("div", {}, h("h2", {}, "Your school's Populi address"), h("p", { class: "small muted" }, "The address in your browser when you're signed in to Populi."), siteIn, s.siteFromEnv ? h("p", { class: "tiny" }, "Set by the computer's environment.") : null)),
        h(
          "div",
          { class: "step" },
          h("div", { class: "num" + (s.hasKey ? " done" : "") }, "2"),
          h(
            "div",
            {},
            h("h2", {}, "Your own Populi API key"),
            h("p", { class: "small muted" }, "Each person uses their own key, made by your Populi administrator. Its Populi roles decide what Claude can see and change."),
            h("details", { open: !s.hasKey }, h("summary", {}, "How to get a key — a message you can send to your Populi admin"), adminBox, h("div", { class: "row", style: "margin-top:8px" }, copyBtn)),
            h("label", { for: "name" }, "Your name ", h("span", { class: "tiny" }, "(optional — shown in the message above and in this computer's change log)")),
            nameIn,
            h("label", { for: "key" }, "API key"),
            keyIn,
            h("p", { class: "tiny", style: "margin-top:4px" }, s.hasKey ? `Saved securely on this computer (${({ keychain: "macOS Keychain", dpapi: "Windows, encrypted for your account", "secret-service": "system keyring", file: "a file in your settings folder, NOT encrypted — keep this computer's account private", environment: "environment variable" } as any)[s.keyStorage] ?? "saved"}).` : "Stored in this computer's secure storage, never sent anywhere except your school's Populi."),
            h("div", { class: "row", style: "margin-top:10px" }, connectBtn, testBtn, s.hasKey
              ? h(
                  "button",
                  {
                    class: "link",
                    onclick: async () => {
                      if (!confirmRemove) {
                        confirmRemove = true;
                        render();
                        return;
                      }
                      confirmRemove = false;
                      try {
                        s = await call(app, "setup_remove_key");
                        flash = { kind: "ok", text: "Key removed from this computer." };
                      } catch (e: any) {
                        flash = { kind: "bad", text: e.message };
                      }
                      render();
                    },
                  },
                  confirmRemove ? "Click again to remove the key" : "Remove key",
                )
              : null),
          ),
        ),
        flash ? h("div", { class: "msg " + flash.kind, role: "status" }, flash.text) : null,
        s.sandbox ? h("div", { class: "msg info" }, "This is a sandbox copy of Populi: changes don't affect real records.") : s.sandbox === false && connected ? h("div", { class: "msg warn" }, "This is your live Populi. Every change you approve is real.") : null,
      ),

      h(
        "div",
        { class: "card" },
        h("div", { class: "step", style: "margin-top:0" }, h("div", { class: "num" }, "3"), h("div", {}, h("h2", {}, "What Claude may suggest changing"), h("p", { class: "small muted" }, "Two locks apply to every change: what you allow here, and what your key\u2019s Populi roles allow. Both must say yes, and you still approve each change."), permSummary, ...toggles, h("label", { class: "toggle", style: "font-weight:400;margin:0" }, delBox, h("span", {}, h("b", {}, "Deleting and removing records"), h("span", { class: "risk high" }, "High risk"), h("br"), h("span", { class: "small muted" }, "Applies to every kind switched on above: lets Claude suggest removing things (a phone number, an enrollment, a charge). Deleted records may not come back."), h("div", { class: "state" + (s.allowDeletes ? " on" : " muted") }, s.allowDeletes ? "On: removals can be suggested, each with a red Yes, remove it button." : "Off: Claude won't suggest removing anything, except taking a tag off someone."))))),
      ),

      h(
        "div",
        { class: "card" },
        h(
          "div",
          { class: "step", style: "margin-top:0" },
          h("div", { class: "num" }, "4"),
          h(
            "div",
            {},
            h("h2", {}, "Share what Claude learns (optional)"),
            h("p", { class: "small muted" }, "Claude keeps notes on how Populi's API behaves and on your school's terms (like which term is “the fall term”). Point this at a folder on a shared drive your colleagues also use, and everyone benefits. Personal preferences always stay on this computer. Leave it empty to keep everything here."),
            h("div", { class: "row" }, h("div", { style: "flex:1;min-width:220px" }, folderIn), h("button", { disabled: busy, onclick: () => save({ sharedDir: folderIn.value }, folderIn.value.trim() ? "Shared folder saved." : "Learnings stay on this computer.") }, "Save folder")),
            s.sharedDir && s.sharedDirOk === false ? h("div", { class: "msg warn" }, "That folder can't be found right now; notes are kept on this computer until it's back.") : null,
            h("p", { class: "tiny", style: "margin-top:6px" }, `Known so far: ${s.notes.quirks} API notes, ${s.notes.glossary} school terms, ${s.notes.preferences} preferences.`),
          ),
        ),
      ),

      h("p", { class: "tiny", style: "margin-top:12px" }, `Populi API v2 · ${s.routes} documented routes (docs ${s.docsUpdated ?? "?"}) · connector ${s.version} · settings in ${s.dataDir}`),
    ),
  );
}

document.head.append(h("style", {}, BASE_CSS + css));
render();
/** Asks the connector for the current state (an old or reopened panel stays accurate). */
async function refresh(): Promise<boolean> {
  try {
    const r = await call(app, "setup_state");
    const { _meta, _message, ...rest } = r;
    s = rest;
    return true;
  } catch {
    return false;
  }
}

app = connect("Populi setup", (r) => {
  if (r?.structuredContent) s = r.structuredContent;
  render();
});
// Don't rely only on the first result: an old or reopened panel fetches its own.
app.ready.then(async () => {
  if (await refresh()) render();
});
