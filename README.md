# Populi connector for Claude

A Claude Desktop extension that lets school staff work with Populi in plain
language: look things up, and make changes they approve one by one. It uses
Populi API v2 and each person's own API key. Everything runs on that
person's computer; there is no server.

**[Download](https://github.com/Nt-f/populi-connector/releases/latest/download/populi-connector.mcpb)** ·
**[Website and staff guide](https://populi.nt-wrks.xyz)** ·
[Report a problem](https://github.com/Nt-f/populi-connector/issues)

An independent connector; not made or endorsed by Populi or Anthropic.

## For staff

1. Install `populi-connector.mcpb` (double-click it, or Claude Desktop →
   Settings → Extensions → Install extension).
2. In a chat, say **"Open Populi setup"**. In the panel:
   - enter your school's Populi address (e.g. `yourschool.populiweb.com`);
   - copy the message under *How to get a key* and send it to your Populi
     admin; paste the key they send you and press **Connect**;
   - choose what Claude may suggest changing.
3. Ask things like *"Which students in the Fall term have a balance over
   $500?"* or *"Tag Jordan Smith with Scholarship 2027"*. For a change,
   Claude shows a card with what will change. Nothing happens until you
   press **Apply**.

## For the Populi admin: making a key

Populi API v2 has no "sign in with Populi" for apps; access is by API keys,
and each key has its own roles. Make **one key per person**, so Populi's API
log shows who did what:

1. Account & Settings → (Account) **API** → **Keys** → add a key.
2. Name it **`<Person's name> - Claude`**.
3. Give it the **fewest roles** they need. Read roles (e.g. *Staff*,
   *Academic Auditor*) are enough for looking things up. Add a role that can
   change records (e.g. *Registrar*) only if they'll make changes. The roles
   are the hard limit: the connector can never do more than the key allows.
4. Make the person a **Log Viewer** of the key.
5. Send them the token (`sk_…`) privately.

For testing, make the key on your **sandbox** site (`sk_sandbox_…`): sandbox
keys only work there and can't touch live records.

## How it keeps edits safe

- **Reads are open.** About 460 documented read routes run right away.
- **Edits are only proposed.** Claude calls `populi_propose_edit`; the person
  sees the before/after on an approval card and presses Apply. The card
  applies it with a one-time token that Claude never sees, bound to that
  exact change, valid 30 minutes. Two layers protect this: the apply tool is
  marked app-only, which the MCP Apps spec says hosts MUST keep out of the
  model's tool list; and the token travels in the result's `_meta`, which the
  spec describes as not intended for model context. Hosts without the card
  fall back to a yes/no question; with neither, edits are refused.
- **Allowlist.** Edits are grouped (notes/tags/to-dos, contact info, person
  records, admissions, academic, teaching, campus life, financial). Only
  *notes, tags and to-dos* are on by default. Deleting is off by default.
  User accounts, roles and backups can never be changed from Claude. Only
  the setup panel can change these settings; Claude can't.
- **Routes are classified from the docs**, not by HTTP verb: some Populi
  GET routes change data (`/people/(person)/tags/add`, `/users/(user)/hard_delete`,
  `/transactions/(t)/void`…). Anything not positively identified as a read
  is treated as an edit.
- **No blind retries.** A write that times out or gets a server error isn't
  retried; the person is told to check Populi first.
- **Audit log.** Every applied or attempted change is written to
  `audit-log.jsonl` in the settings folder.

## What it learns

| Kind | Example | Where it's kept |
| --- | --- | --- |
| API quirk | "people.index text filters need `{type: CONTAINS, text}`" | shared folder if set, else this computer |
| School glossary | "'the fall term' = academic term 812" | shared folder if set, else this computer |
| Preference | "show phone numbers with search results" | this computer only |

Quirks are also learned automatically: when a call fails and a corrected call
to the same route then works, the difference is saved (parameter names and
types only, never values). Automatic notes stay on this computer; notes Claude
saves on purpose are the ones shared. Notes are scrubbed of emails, phone numbers and
SSN-like numbers. The shared folder is any folder colleagues sync (OneDrive,
Google Drive, a network share); each computer writes its own file in it.

Settings live in `~/Library/Application Support/Populi Connector` (macOS),
`%APPDATA%\Populi Connector` (Windows) or `~/.config/populi-connector`
(Linux). The key is kept in the macOS Keychain, Windows DPAPI, or the Linux
Secret Service, falling back to a file only that user can read.

## Development

```sh
npm install
npm run catalog   # rebuild src/catalog/catalog.json from populi.co/api (optional)
npm run typecheck
npm test
npm run pack      # builds dist/ and populi-connector.mcpb
npm run site      # rebuilds the website's guide pages from docs/
```

`POPULI_SITE` and `POPULI_API_KEY` override the saved settings (testing).
