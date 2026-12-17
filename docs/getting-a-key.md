# Getting your Populi API key

To use the connector, you need your own **API key**. An API key is a long
password made for an app instead of a person. It starts with `sk_`.

Only a Populi administrator at your school can make one. This page has a
section for you and a section for your admin.

---

## For you

### What to ask for

The setup panel writes the message for you:

1. In Claude Desktop, type **Open Populi setup**.
2. Open **How to get a key — a message you can send to your Populi admin**.
3. Type your name in **Your name**. The message updates.
4. Press **Copy message**, and send it to your Populi admin.

The message says:

> Hi, could you create a Populi API key for me to use with Claude?
>
> 1. In Populi go to Account & Settings → (Account) API → Keys → Add a key.
> 2. Name it: *Your name* - Claude
> 3. Give it only the roles I need. For looking things up, a read role such
>    as Staff or Academic Auditor is enough. Only add a role that can change
>    records (e.g. Registrar) if I'll be making changes through Claude.
> 4. Add me as a Log Viewer of the key, so I can see what it did.
> 5. Copy the key's token (it starts with sk_) and send it to me privately —
>    not in a shared channel.
>
> Thanks!

It helps to add a line about what you'll use it for, e.g. *"I'd like to look
up enrollments and balances, and add notes and tags."* Your admin can then
pick the right roles.

### When the key arrives

1. Type **Open Populi setup**.
2. Paste the key into **API key** and press **Connect** (called **Save and
   test** if a key was saved before).
3. The key goes into your computer's secure storage. After that you don't
   need it again. Delete the message or email it came in.

### Keep your key private

Your key works like your password, so treat it the same way.

- **Don't** paste it into a chat with the AI. Only paste it into the setup
  panel (or, in apps without the panel, into the app's MCP settings).
- **Don't** put it in a shared document, a shared drive, a ticket, or a team
  chat.
- **Don't** share your key with a colleague. They should get their own. One
  key per person means Populi's records show who did what.
- **If you think someone else has seen it**, tell your Populi admin. They can
  delete it and make you a new one in a minute.

---

## For your Populi admin

Thank you for helping! Here is everything you need.

### Why one key per person?

Populi API v2 doesn't offer a "Sign in with Populi" button for apps. Apps
get access with API keys, and each key has its own Populi roles. Giving each
person their own key means:

- Populi's API log shows exactly which person did what;
- you can switch off one person's access without affecting anyone else;
- each person gets only the access they need.

### Making the key

1. In Populi, go to **Account & Settings → (Account) API → Keys**, and add
   a key.
2. Name it **`<Person's name> - Claude`**, for example "Jordan Smith -
   Claude". This makes it easy to find later.
3. Give it the **fewest roles** the person needs (see below).
4. Make the person a **Log Viewer** of the key. They can then see in Populi
   what their key has done.
5. Send them the key's token (it starts with `sk_`) **privately**, for
   example by a direct message, never in a shared channel.

### Choosing roles: the fewest that do the job

The key's roles are the hard limit. The connector can never see or do more
than the key allows, whatever its own settings say. So start small. You can
always add a role later.

Each Populi API route lists which roles may use it. Here are some common
ones, taken from Populi's API documentation:

| To let them... | Roles that allow it (any one of these) |
| --- | --- |
| Find people, see contact details, tags, holds | Staff |
| Add or remove tags, create and complete to-dos | Staff (to-dos: Staff or Faculty) |
| See terms, course sections, enrollments, transcripts, degree audits, advisees | Academic Auditor, Academic Admin, or Registrar |
| See attendance details | Academic Auditor, Academic Admin, or Registrar |
| Run saved Data Slicer reports | Academic Auditor or Academic Admin |
| See applications, inquiries and leads | Admissions Auditor, Admissions, Admissions Admin, Academic Admin, or Registrar |
| See student balances and aid awards | Financial Aid, Financial Auditor, Student Billing, or Financial Admin |

Some suggestions:

- **Most staff who mainly look things up:** Staff, plus an *Auditor* role
  for their area (Academic Auditor, Admissions Auditor or Financial
  Auditor). Auditor roles can see but not change records.
- **Someone who will also make changes through the connector:** add the role
  they already use for those changes in Populi (for example Registrar), and
  only if they really need to do it from the AI.
- **Never** give an API key a broad admin role (such as Account Admin) just
  to make things easier.

The connector adds its own second layer of limits too. By default it will
only suggest notes, tags and to-dos, and nothing happens without the
person pressing **Apply**. See [Safety and privacy](safety-and-privacy.md).
Changes to user accounts, roles and backups are always blocked by the
connector, whatever the key allows.

### Keeping an eye on it

- **Populi's API log** shows every call each key makes. The person you made
  a Log Viewer can see their own key's log as well.
- Each person's computer also keeps its own log of changes made through the
  connector. See [Safety and privacy](safety-and-privacy.md#the-change-log).
- **When someone leaves or changes jobs**, delete or adjust their key in the
  same place you made it.

---

## Practice first with a sandbox key

Many schools have a **sandbox**: a separate practice copy of Populi with its
own web address. It's a safe place to try the connector, especially making
changes.

- A sandbox key starts with **`sk_sandbox_`**.
- **Sandbox keys only work on the sandbox site, and live keys only work on
  your live site.** The address and the key must match. If they don't,
  Populi refuses the key (see [Troubleshooting](troubleshooting.md#populi-didnt-accept-the-api-key)).
- To get one, your admin makes the key while signed in to the **sandbox**
  site, using the same steps as above.
- In the setup panel, enter the **sandbox** address (copy it from your
  browser when you're signed in to the sandbox) and the sandbox key.

You always know where you are:

- the setup panel says *"This is a sandbox copy of Populi: changes don't
  affect real records."* or *"This is your live Populi. Every change you
  approve is real."*;
- every approval card shows **Sandbox** or **Live Populi** at the top.

The sandbox may have older or less data than your live site, so reports
there won't match real numbers. Use it to learn how changes work, then
switch to your live key.

To switch, open the setup panel, change the address, paste the other key,
and press **Save and test** (or **Connect**).
