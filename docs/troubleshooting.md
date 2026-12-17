# When something goes wrong

Most problems have a simple fix. Find the message you saw below.

The AI often passes these messages on in its own words, so what you see may
not match word for word. Look for the closest one. If you want the exact
message, ask: *"What exactly did Populi say?"*

---

## Contents

**Setting up**
- [Nothing happens when I say "Open Populi setup"](#nothing-happens-when-i-say-open-populi-setup)
- [Populi isn't set up yet / No API key is saved](#populi-isnt-set-up-yet--no-api-key-is-saved)
- [That doesn't look like a Populi API key](#that-doesnt-look-like-a-populi-api-key)
- [That isn't a Populi address](#that-isnt-a-populi-address)
- [Populi didn't accept the API key](#populi-didnt-accept-the-api-key)
- [Sandbox and live mixed up](#sandbox-and-live-mixed-up)
- [The shared folder can't be found](#the-shared-folder-cant-be-found)

**Looking things up**
- [This API key isn't allowed to do that](#this-api-key-isnt-allowed-to-do-that)
- [Not found in Populi](#not-found-in-populi)
- [Populi is busy (too many requests)](#populi-is-busy-too-many-requests)
- [It's slow](#its-slow)
- [Showing only some of the records](#showing-only-some-of-the-records)
- [Couldn't reach Populi / server error](#couldnt-reach-populi--server-error)
- [The answer looks wrong](#the-answer-looks-wrong)
- [Where did my file go?](#where-did-my-file-go)

**Making changes**
- [Edits are switched off](#edits-are-switched-off)
- [Deleting is switched off](#deleting-is-switched-off)
- [Can't be made from Claude](#cant-be-made-from-claude)
- [This app can't show the approval card](#this-app-cant-show-the-approval-card)
- [The proposal expired / is no longer available](#the-proposal-expired--is-no-longer-available)
- [No clear answer from Populi: the change may or may not have been made](#no-clear-answer-from-populi-the-change-may-or-may-not-have-been-made)
- [The AI says it made a change, but I didn't press Apply](#the-ai-says-it-made-a-change-but-i-didnt-press-apply)

**Still stuck?** [Getting more help](#getting-more-help)

---

## Setting up

### Nothing happens when I say "Open Populi setup"

- **Check the extension is installed and switched on.** In Claude Desktop,
  open the **Extensions** settings and look for **Populi**. See
  [Installing it](install.md#claude-desktop-mac-and-windows-recommended).
- **Start a new chat.** Extensions are picked up in new chats.
- **Quit and reopen Claude Desktop** (fully quit, not just close the window).
- **Are you in a browser?** Claude on the web can't run the connector. Use
  the Claude Desktop app.
- **Using another app?** It may not support the setup panel. Set up with
  `POPULI_SITE` and `POPULI_API_KEY` instead. See
  [Installing it](install.md#which-app-should-i-use).

### Populi isn't set up yet / No API key is saved

> *Populi isn't set up yet. Ask Claude to open the Populi setup.*
>
> *No API key is saved for Populi yet. Ask Claude to open the Populi setup.*

The connector doesn't know your school's address or your key yet. Type
**Open Populi setup**, fill in both, and press **Connect**. No key
yet? See [Getting your API key](getting-a-key.md).

### That doesn't look like a Populi API key

> *That doesn't look like a Populi API key. Keys start with sk_ (sandbox
> keys with sk_sandbox_).*

- Copy the key again. Make sure you got the whole thing, with no spaces or
  line breaks in the middle.
- Make sure it's the key's **token** (starts with `sk_`), not the key's name
  or ID number.

If the panel says *"Enter your school's Populi address first."*, fill in
the address box and then paste the key.

### That isn't a Populi address

> *… isn't a Populi address. It usually looks like yourschool.populiweb.com.*

Sign in to Populi in your web browser and copy the address from the address
bar. Only Populi addresses (ending in `populiweb.com` or `populi.co`) are
accepted. This is a safety feature: your key is never sent anywhere else.

### Populi didn't accept the API key

> *Populi didn't accept the API key (…). It may have been revoked or
> mistyped: open the Populi setup.*

Populi doesn't recognise the key. Common reasons:

1. **The key was mistyped or cut short.** Paste it again in the setup
   panel.
2. **The key and the address don't match.** A sandbox key (`sk_sandbox_…`)
   only works on your sandbox site, and a live key only works on your live
   site. See [Sandbox and live mixed up](#sandbox-and-live-mixed-up).
3. **The key was deleted or changed in Populi.** Ask your Populi admin to
   check it, or make you a new one.

### Sandbox and live mixed up

There isn't a special message for this. It shows up as
[Populi didn't accept the API key](#populi-didnt-accept-the-api-key).

- **Sandbox key** (starts with `sk_sandbox_`) → use your **sandbox** address.
- **Live key** (starts with `sk_` but not `sk_sandbox_`) → use your **live**
  address.

Open the setup panel, check the address matches your key, paste the key
again, and press **Save and test** (or **Connect**). When it works, the panel tells you which one you're connected
to: *"Connected to a SANDBOX copy of Populi…"* or *"Connected to your LIVE
Populi."*

Not sure which address is your sandbox? Sign in to the sandbox in your
browser and copy the address from there, or ask your Populi admin.

### The shared folder can't be found

> *Can't find the folder "…". Check the path, or leave it empty to keep
> learnings on this computer only.*
>
> *That folder can't be found right now; notes are kept on this computer
> until it's back.*

- Check the folder exists, and that your shared drive (OneDrive, Google
  Drive, network drive…) is connected and synced on this computer.
- Copy the folder's full path from your file manager rather than typing it.
- If the drive is only temporarily offline, you don't need to do anything.
  Notes are kept on your computer until it's back.

---

## Looking things up

### This API key isn't allowed to do that

> *This API key isn't allowed to do that (…). Its Populi roles don't cover
> this; ask your Populi admin if you need it.*

Your key doesn't have a Populi role that allows this. This is Populi's own
protection working as it should.

- If you need it for your job, ask your Populi admin to add the right role
  to your key. The AI can tell you which roles allow it: ask *"Which Populi
  roles would let me do that?"* (also see the
  [roles table](getting-a-key.md#choosing-roles-the-fewest-that-do-the-job)).
- The connector remembers that your key was refused, so it won't keep
  trying the same thing.

### Not found in Populi

> *Not found in Populi (…).*

The record doesn't exist, or the AI used the wrong ID. Try again with more
detail: the person's full name, their student ID, or the exact course code
and term.

### Populi is busy (too many requests)

> *Populi is busy (too many requests). Wait a minute and try again.*

Populi allows each key 50 requests a minute from 3 AM to 7 PM Pacific
time (100 a minute the rest of the time), shared by every chat and app using
that key. The connector already
spaces out its requests and, when Populi says "slow down", waits just over
a minute and tries again on its own, up to three times. If you still see
this message:

- wait a minute or two and ask again;
- ask for a smaller report (one program, one course, fewer details);
- remember that your key's limit is shared with anything else using the
  same key.

### It's slow

That's normal for big reports. To stay within Populi's limit, the connector
makes a little under one request a second. A report that needs many
pages of data, or details for many people, can take a few minutes.

To speed things up:

- narrow it down (a term, a program, a date range);
- ask only for the details you need;
- for big school-wide reports, use a saved
  [Data Slicer report](examples.md#saved-data-slicer-reports), which Populi
  prepares in one go.

### Showing only some of the records

> *[Showing 120 of 800 records here; narrow with a filter, or use fewer
> expands.]*
>
> *[Cut off: the answer was very long. Ask for less (fewer expands, a
> filter).]*

The answer was too long to pass to the AI in one go, so it got only part of
it. One request also fetches at most 10 pages (2,000 records). Ask for
less: a smaller group, fewer details per person, or a count instead of a
full list. For full exports, ask for a Data Slicer report as a CSV file.

**Always check totals in important reports.** If a count seems low, ask
*"Did you get all the records, or only some?"*

### Couldn't reach Populi / server error

> *Couldn't reach Populi (…).*
>
> *Populi had a server error (HTTP 500). Try again in a minute.*

- Check your internet connection.
- Check that you can open Populi in your browser.
- If Populi itself is having trouble, wait a few minutes and try again.

### The answer looks wrong

The AI can misunderstand a question or misread data. When something looks
off:

- Ask it to show where the number came from: *"Which Populi data did you
  use for that?"*
- Be more specific about the term, program or course.
- Check whether it used one of your school words wrongly: *"What do you
  remember about 'the fall term'?"* Then fix or forget the note.
- For anything important, check in Populi itself.

### Where did my file go?

> *Populi returned a file. Saved to: …*

Transcript PDFs, reports and other files are saved in your **Downloads**
folder, in a folder called **Populi**. The message gives the exact file
name.

---

## Making changes

### Edits are switched off

> *"Contact information" edits are switched off in this connector's setup.
> The person can switch them on in the Populi setup panel (ask Claude to
> "open Populi setup") if their role allows it.*

(The kind of change in quotes will vary.) Only **Notes, tags and to-dos**
is on from the start. To allow another kind:

1. Type **Open Populi setup**.
2. Under **What Claude may suggest changing**, switch on the kind you need.
3. Ask again.

Your key still needs a Populi role that allows the change. If the app you
use has no setup panel, the allowed kinds can't be changed there. Use Claude
Desktop for those changes, or make them in Populi.

### Deleting is switched off

> *Deleting or removing records is switched off in this connector's setup.
> It can be switched on in the Populi setup panel.*

Deleting is off by default, to be safe. If you really need it, switch on
**Deleting and removing records** in the setup panel, and consider
switching it off again when you're done. Removing a tag doesn't need this.

### Can't be made from Claude

> *"User accounts, roles and backups" changes can't be made from Claude. Do
> them in Populi itself.*

These can never be done through the connector, on purpose. Use Populi
directly.

### This app can't show the approval card

> *This Claude app can't show the approval card, so edits can't be made
> here. Use Claude Desktop, or make the change in Populi.*

The app you're using can't show the approval card or ask you a yes/no
question, so the connector won't make changes there. Looking things up
still works. Use Claude Desktop for changes, or make them in Populi.

### The proposal expired / is no longer available

> *This proposal expired (30 minutes). Ask Claude to propose it again so the
> preview is current.*
>
> *This change is no longer available (Claude was restarted or it was
> already handled). Ask Claude to propose it again.*
>
> *This card can't apply changes (it was reopened). Ask Claude to propose
> the change again.*

Approval cards only work for 30 minutes, and only in the chat where they
were made, while Claude stays open. That way you never approve an old
preview. Just ask: *"Please propose that change again."*

### No clear answer from Populi: the change may or may not have been made

> *No clear answer from Populi (…). The change may or may not have been
> made: check Populi before trying again.*
>
> *Populi had a server error (HTTP 500). The change may or may not have been
> made: check Populi before trying again.*

The connection dropped or Populi had a problem while making the change. The
change might have gone through, or it might not. The connector doesn't
retry on its own, so you don't end up with the same note twice or a
doubled charge.

1. **Check Populi first.** Open the record in Populi and see whether the
   change is there.
2. If it's there, you're done.
3. If it isn't, ask the AI to propose the change again.

The change log records these as "uncertain".

### The AI says it made a change, but I didn't press Apply

The AI isn't supposed to say this. Only the card can confirm a change. To
check:

- look at the card in the chat: it shows the result;
- ask *"Did that change get applied?"* or *"What changes have I made
  recently?"*;
- or check the record in Populi.

Without your **Apply** (or your "yes" in apps without the card), the
connector doesn't make the change. If you ever see a change you didn't
approve, tell your Populi admin, who can check Populi's API log for your
key.

---

## Getting more help

When you ask for help (from your IT person, your Populi admin, or the
project), it helps to share:

- which app you use (for example Claude Desktop on Windows) and its version;
- the exact message you saw;
- what you asked for.

**Never share your API key**, not even with someone helping you. If someone
needs to test, your admin can make them their own key.

People who help with technical problems may also want:

- Claude Desktop's logs: `~/Library/Logs/Claude` on Mac,
  `%LOCALAPPDATA%\Claude\logs` on Windows;
- the change log, `audit-log.jsonl`, in the
  [settings folder](safety-and-privacy.md#the-change-log). It contains
  student information, so only share it with someone at your school who is
  allowed to see it.
