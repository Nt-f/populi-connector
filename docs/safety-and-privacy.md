# Safety and privacy

This page explains, in plain words, how the connector keeps your Populi
records safe, what it stores, and where. It's worth a read before you start,
and it's a good page to share with whoever looks after data protection at
your school.

> The Populi connector is independent, open-source software. It is not made,
> endorsed or supported by Populi or by Anthropic. Because it's open source,
> anyone can read its code to check what this page says.

---

## Contents

- [The big picture](#the-big-picture)
- [What it can't do](#what-it-cant-do)
- [How approvals work](#how-approvals-work)
- [Which kinds of changes are allowed](#which-kinds-of-changes-are-allowed)
- [The change log](#the-change-log)
- [Where your key is kept](#where-your-key-is-kept)
- [Where your data goes](#where-your-data-goes)
- [What it learns](#what-it-learns)
- [Sharing what it learns with colleagues](#sharing-what-it-learns-with-colleagues)
- [Removing it completely](#removing-it-completely)

---

## The big picture

- **It runs on your computer.** There's no company server in the middle.
  The connector talks straight to your school's Populi.
- **It uses your own key.** Your key's Populi roles decide what it can see
  and change, the same as your Populi account does.
- **Looking things up happens right away.** Changing things never does. You
  see every change first and press **Apply** yourself.
- **It has two locks on changes.** Your key's Populi roles are the first
  lock. The connector's own settings are the second. A change has to pass
  both.

---

## What it can't do

- **It can't make a change without you.** The AI can only *propose* a
  change. Only your press of **Apply** on the card makes it happen. (Details
  [below](#how-approvals-work).)
- **It can't do more than your key allows.** If your key's roles don't
  allow something, Populi says no, whatever the connector's settings are.
- **It can never change user accounts, roles or backups.** Creating,
  blocking or deleting Populi user accounts, changing anyone's roles, and
  requesting backups are always blocked. Do those in Populi itself.
- **It can't change its own settings.** Only the setup panel can switch
  kinds of changes on or off. The AI can't do it for you, even if you ask
  it in the chat.
- **It won't delete things unless you've allowed it.** Deleting and removing
  records is off from the start. (Removing a tag is the one exception: it's
  part of "Notes, tags and to-dos".)
- **It won't run a change disguised as a look-up.** Some Populi requests
  that look like reading actually change data (for example, adding a tag).
  The connector sorts every Populi request using Populi's own documentation,
  and anything it can't positively confirm as read-only is treated as a
  change. New, unfamiliar kinds of change are blocked until the connector
  is updated.
- **It won't send your key anywhere but Populi.** It only connects to
  Populi web addresses (ending in `populiweb.com` or `populi.co`).
- **It won't blindly retry a change.** If Populi doesn't answer clearly
  while making a change (for example, the connection drops), the connector
  doesn't try again, because the change might already have gone through.
  It tells you to check Populi first.

---

## How approvals work

When the AI wants to change something, an **approval card** appears in the
chat. It shows:

- what kind of change it is (for example *Proposed change · Notes, tags and
  to-dos*);
- one plain sentence saying what will happen;
- whose record it is, for example *Record: Jordan Smith (Populi id 12345)*;
- where: a **Sandbox** label or a **Live Populi** label, plus *"This changes
  your live Populi."* for live changes;
- each field, with what it is now and what it will be after;
- for deletions, a warning: *"This removes something from Populi. It may
  not be possible to undo."*, and the button says **Yes, remove it**;
- **Technical details**, if you or your admin want to see the exact request.

Press **Apply change** to make the change, or **Cancel** to drop it. The
card then shows the result.

Some protections work behind the scenes:

- **The AI never holds the "Apply" button.** The card gets a one-time
  approval code that is never shown to the AI. The code only works for the
  exact change on the card. If anything about the change were different,
  the code wouldn't work.
- **Proposals expire after 30 minutes**, so you never approve an old,
  out-of-date preview.
- **Settings are checked again when you press Apply.** If you switched that
  kind of change off in the meantime, it isn't made.
- **Each change is approved separately.** If you ask to tag 20 students, you
  get 20 cards.

In apps that can't show the card, the connector shows the same details as a
yes/no question instead, if the app supports that. If it can do neither,
changes are refused. See [Installing it](install.md#which-app-should-i-use).

---

### When the approval step is only a check, not a lock

The approval card is enforced by Claude Desktop: Claude can't see the
buttons' secret, and only you can press **Apply**. In apps where the AI can
also run commands or edit files on your computer (Claude Code, Cursor,
VS Code, Goose and similar), it could in principle read the key from the
app's settings file and go around the connector. In those apps, use a
**read-only** Populi key. See [Installing it](install.md).

## Which kinds of changes are allowed

In the setup panel, under **What Claude may suggest changing**, you choose
which kinds of changes the AI may propose:

| Kind of change | Covers | Starts |
| --- | --- | --- |
| **Notes, tags and to-dos** | Notes on people and organizations, tagging and untagging, creating and completing to-dos | **On** |
| Contact information | Addresses, phone numbers, email addresses, relationships, organization contacts | Off |
| Person records | Creating or updating people, custom fields, citizenship, race/ethnicity, communication plans, holds and discipline | Off |
| Admissions | Inquiries, leads, applications, form responses, test scores | Off |
| Academic records | Enrollments, final grades, transfer credits, programs, degrees, specializations, honors, advisors, campuses | Off |
| Courses and teaching | Assignments and their grades, attendance, course schedules, lessons, links, bulletin posts, calendar, library | Off |
| Campus life | Room plans and meal plans | Off |
| Financial and financial aid | Charges, payments, transactions, invoices, tuition schedules, payment plans, aid awards and disbursements, donations | Off |
| **Deleting and removing records** | Any deletion or removal, in the kinds you've switched on | Off |
| User accounts, roles and backups | Always blocked | Always off |

A good rule: **switch on only what you do every week.** You can switch
things on for a task and off again afterwards.

These settings are for your computer only. They don't affect colleagues.

---

## The change log

Every change made or attempted through the connector is written to a log
file on your computer, called `audit-log.jsonl`, in the connector's settings
folder:

| Computer | Settings folder |
| --- | --- |
| Mac | `~/Library/Application Support/Populi Connector` (in your home folder) |
| Windows | `%APPDATA%\Populi Connector` (paste that into File Explorer's address bar) |
| Linux | `~/.config/populi-connector` |

Each entry records the date and time, your name (if you gave one in setup),
the Populi address, sandbox or live, what was done, the result, and what the
record looked like before.

Changes waiting for your approval are kept for a short while in a
`pending` folder in the same place, so the approval card works even if
Claude Desktop runs more than one copy of the connector. They include the
preview you see on the card, and are deleted a day after they're handled.

That means **the log contains student information**. The connector keeps
it on your computer and doesn't upload it anywhere (though if you ask the AI
about recent changes, it sees the summaries). Treat it with the same care as any
other student records on your computer.

To see it without opening the file, ask: *"What changes have I made through
the connector recently?"*

Populi keeps its own API log too, which your admin (and you, if you're a
Log Viewer of your key) can see in Populi.

---

## Where your key is kept

When you paste your key into the setup panel, it's stored in your computer's
own secure storage:

- **Mac:** the Keychain
- **Windows:** encrypted for your Windows account
- **Linux:** the system keyring

If none of these is available, it's saved in a file in the settings folder
that only your user account can read. The setup panel tells you which one
was used.

The key is only ever sent to your school's Populi address.

**In apps without the setup panel**, you put the key in the app's own MCP
settings instead (see [Installing it](install.md)). There it's usually saved
in plain text in that app's configuration file. Keep that file private.

---

## Where your data goes

"Runs on your computer" is true, but it's worth being clear about one thing:

**When you ask a question, the Populi data needed to answer it is shown to
the AI app you're using**, so that it can read it and answer you. With
Claude Desktop, that means it's sent to Anthropic as part of your chat, the
same as anything else you type or paste into a chat. With another app, it
goes to that app's AI provider. With a model running on your own computer
(like in LM Studio), it stays on your computer.

So:

- **Follow your school's rules** on using AI tools with student records.
  If you're not sure what they are, ask before you start.
- **Ask for what you need.** "How many students have a balance over $500?"
  shares less than "Show me everyone's full financial history".
- Your AI app's own settings (for example, chat history and data retention)
  apply to these chats like any other.

**Update check.** Once a day the connector asks GitHub (where the
connector is published) what the newest version is. That request carries
nothing about you, your school or Populi; GitHub sees only that a computer
asked. To turn it off, set the environment variable
`POPULI_CONNECTOR_NO_UPDATE_CHECK=1`.

**Files** that Populi sends back, such as transcript PDFs and CSV reports,
are saved on your computer in **Downloads → Populi**. They contain student
information, so tidy them up when you're done.

---

## What it learns

To get better over time, the connector keeps short notes of three kinds:

| Kind | Example | Where it's kept |
| --- | --- | --- |
| **API tips** (how Populi's API behaves) | "To search people by name, use this kind of filter" | The shared folder if you set one, otherwise your computer |
| **School words** (glossary) | "'The fall term' means Fall 2027" | The shared folder if you set one, otherwise your computer |
| **Your preferences** | "Show phone numbers with search results" | Your computer only, never shared |

How it protects these notes:

- **Notes are not meant for student information.** The AI is told never to
  save students' personal details (names with grades, emails, phone
  numbers, ID numbers, birthdates) in notes.
- **An automatic filter** removes email addresses, phone numbers and
  numbers that look like Social Security numbers from every note before
  it's saved.
- **Automatic fixes save shapes, not values.** When a request fails and a
  corrected one works, the connector saves the parameter names and types
  only, never the names or numbers you searched for.

The filter can't catch everything. For example, it can't tell a student's
name from a program's name. So now and then, ask *"What do you remember?"*,
and ask it to forget anything that shouldn't be there: *"Forget that
note."*

The notes are kept in a `knowledge` folder inside the settings folder (or
in the shared folder).

---

## Sharing what it learns with colleagues

This is **optional**. In the setup panel, under **Share what Claude learns
(optional)**, you can enter a folder that your colleagues can also reach,
such as a folder in OneDrive, Google Drive, Dropbox, or on a network drive.

- Each computer writes its own file in that folder (named
  `notes-` followed by a code), so two people never write to the same file
  at once. Everyone reads everyone's notes.
- Only **API tips** and **school words** are shared. **Personal preferences
  always stay on your computer.**
- No keys, settings or change logs go into the shared folder.
- If the folder can't be reached (say, you're offline), notes are kept on
  your computer until it's back.

Choosing a folder:

- **Use a staff-only folder.** Anyone who can open the folder can read the
  notes.
- **Share it only with people you trust.** Notes from colleagues guide how
  the AI understands your school's words, so a wrong note affects everyone.
  If you spot one, ask the AI to forget it.
- Leave the box empty to keep everything on your own computer.

---

## Removing it completely

1. **Remove your key:** type **Open Populi setup** and click **Remove key**.
   This deletes the key from your computer's secure storage.
2. **Uninstall the extension:** in Claude Desktop, go to the
   **Extensions** settings, find **Populi**, and remove it. (In other apps,
   delete the `populi` entry from the app's MCP settings, including any key
   you put there.)
3. **Delete the settings folder** (paths [above](#the-change-log)). It
   holds your settings, the change log and the notes, and it's kept when you
   uninstall, so that updates don't lose anything.
4. **Delete downloaded files** in **Downloads → Populi** if you no longer
   need them.
5. **Shared folder:** if you used one, delete your own `notes-...` file
   from it, if your colleagues agree. (Ask before deleting other people's
   files.)
6. **Ask your Populi admin to delete your key** in Populi. This is the step
   that really switches off access, wherever the key might be.
