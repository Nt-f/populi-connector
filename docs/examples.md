# What you can ask

You talk to the connector in everyday language, the way you'd ask a
colleague who knows Populi well. This page has lots of examples to get you
started, grouped by the kind of work you do.

## How to read this page

Each example says:

- **Look-up** or **Approval card**.
  - A **look-up** runs right away. Nothing in Populi changes.
  - An **approval card** means the AI proposes a change and shows it to you
    first. Nothing changes until you press **Apply**.
- **Needs:** for changes, which kind of change must be switched on in the
  setup panel (**What Claude may suggest changing**).
  - **Notes, tags and to-dos** is on from the start.
  - Every other kind is **off** until you switch it on. Type **Open Populi
    setup** to do that.
- **Uses:** the Populi data it reads or changes. The names in `code` are
  Populi API routes. You don't need to know them. They're there so your
  Populi admin can see exactly what's used, and which roles your key needs
  (see [Getting your API key](getting-a-key.md#choosing-roles-the-fewest-that-do-the-job)).

**Your key's Populi roles always apply.** If an example uses data your key
can't see, you'll get a polite "not allowed" message instead. That's
normal, and it's how it should be.

### Tips for good results

- **Be specific about the term, program or course.** "Fall 2027" is better
  than "this fall", until you've [taught it your school's words](#teaching-it-your-schools-words).
- **Big reports take a little time.** Populi allows each key 50 requests a
  minute from 3 AM to 7 PM Pacific time, and 100 a minute the rest of the
  time, so the connector paces itself just under that. A long list may take
  a minute or two; big reports run about twice as fast in the evening.
- **Very long lists are trimmed.** One request fetches at most 10 pages of
  200 records each, and very large answers are shortened. If the answer
  says it's showing only some of the records, narrow it down (one program,
  one course, a date range), or use a saved [Data Slicer report](#saved-data-slicer-reports).
- **Ask for the format you want**: "as a table", "just the count", "sorted
  by last name", "with email addresses".
- **Double-check anything important** in Populi itself before you act on
  it. The AI can misread data or make mistakes, like any assistant.

---

## Contents

- [Everyday look-ups](#everyday-look-ups)
- [Polished reports: dashboards, slides and spreadsheets](#polished-reports-dashboards-slides-and-spreadsheets)
- [Registrar reports](#registrar-reports)
- [Transcripts and degree audits](#transcripts-and-degree-audits)
- [Advising](#advising)
- [Attendance](#attendance)
- [Admissions](#admissions)
- [Business office and financial aid](#business-office-and-financial-aid)
- [Saved Data Slicer reports](#saved-data-slicer-reports)
- [Notes, tags and to-dos (on by default)](#notes-tags-and-to-dos-on-by-default)
- [Other changes (switch on first)](#other-changes-switch-on-first)
- [Teaching it your school's words](#teaching-it-your-schools-words)
- [Checking what's been done](#checking-whats-been-done)

---

## Everyday look-ups

**"Find the student with ID 20231187."**
Look-up. Uses: `people.by_student_id`.

**"Look up Jordan Smith. Show her email, phone and tags."**
Look-up. Uses: `people.index` (search by name), `people.show` with
contact details and tags included.
If several people match, the AI shows you the list and asks which one.

**"Are there any duplicate records for Michael Brown?"**
Look-up. Uses: `people.possible_duplicates`.

**"What's the current term?" / "List all terms for this academic year."**
Look-up. Uses: `academicterms.current`, `academicterms.index`.

**"Does James Lee have any holds on his account?"**
Look-up. Uses: `locks.index_person`.

**"What notes are on Maria Garcia's record?"**
Look-up. Uses: `notes.index_person`.

**"What is Daniel Kim's class schedule this term?"**
Look-up. Uses: `students.show_schedule`.

**"Which programs is Priya Patel in?"**
Look-up. Uses: `studentprograms.index`.

**"Show the to-dos assigned to me."**
Look-up. Uses: `todos.index` with an "assigned to" filter.
The AI needs to know who "me" is in Populi. Tell it once: *"Remember that
I'm Jordan Smith in Populi."* (see [Teaching it your school's words](#teaching-it-your-schools-words)).

**"What tags do we use?"**
Look-up. Uses: `tags.index`.

---

## Polished reports: dashboards, slides and spreadsheets

The connector has a built-in report method: Claude gets **all** the data
(every page, filtered in Populi itself), checks that the totals add up,
keeps personal details out unless you ask for them, and then turns the
results into something finished:

- **"Make an enrollment dashboard for this term."** You get an interactive
  page with headline numbers, charts and a table.
- **"Turn this term's admissions numbers into slides for Thursday's
  committee."** You get a slide deck, one clear point per slide.
- **"Give me a spreadsheet of students with balances over $500, by
  program."** You get an Excel file with a summary sheet and notes.

In Claude Desktop you can also start one from the **+** menu in the chat
box: look for **Populi** and pick **Make a Populi report**, **Enrollment
dashboard**, **Admissions pipeline**, **Student balances** or **End-of-term
review slides**.

Slides and spreadsheets need Claude's file features to be turned on in
Claude's settings (look for the setting about creating and editing files).

## Registrar reports

**"How many students are enrolled in each course this term? Show it as a
table, biggest first."**
Look-up. Uses: `academicterms.current`, then `courseofferings.index` for
that term (each section's enrolled, waiting and withdrawn counts).

**"Which course sections this term have fewer than 5 students?"**
Look-up. Uses: `courseofferings.index` with a filter on the number
enrolled.

**"List every student enrolled in ENG 101 this term."**
Look-up. Uses: `courseofferings.index` (to find the section), then
`coursestudents.index_courseoffering`.

**"Who is on a waitlist this term, and for which course?"**
Look-up. Uses: `academicterms.waitinglist`.

**"Which course sections have anyone waiting?"**
Look-up. Uses: `courseofferings.index` with a filter on the waiting count.

**"List all students in the Spring 2027 term with their program and
full-time status."**
Look-up. Uses: `academicterms.students`.

**"Which students had a term GPA under 2.0 last term?"**
Look-up. Uses: `academicterms.students` with a filter on term GPA.

**"Show all enrollments in Fall 2027 that haven't been finalized."**
Look-up. Uses: `coursestudents.index` (enrollments) with filters for the
term and finalized status.

**"Who was enrolled last term but hasn't registered for any courses this
term?"**
Look-up, in a few steps. There's no single "not registered" list in
Populi's API, so the AI gets the students in last term
(`academicterms.students`) and the students in this term, then compares the
two lists for you. For a large school this can take a few minutes. Ask it to
narrow by program to make it quicker. If your school already has a saved
Data Slicer report for this, [run that instead](#saved-data-slicer-reports).

**"How many students are in each degree program?"**
Look-up. Uses: `programs.index`, `degrees.students`.

---

## Transcripts and degree audits

**"Download Jordan Smith's transcript as a PDF."**
Look-up. Uses: `studentprograms.index` (to find her program), then
`students.export_transcript`.
The PDF is saved on your computer in **Downloads → Populi**, and the AI
tells you the exact file name.

**"Summarize Daniel Kim's unofficial transcript: credits earned, GPA, and
any incompletes."**
Look-up. Uses: `students.transcript`.

**"Give me a plain-English summary of Priya Patel's degree audit. What does
she still need to graduate?"**
Look-up. Uses: `studentprograms.index` or `people.show` (to find her degree
and year), then `students.degree_audit`.

**"Are there any transcript notes on James Lee's record?"**
Look-up. Uses: `students.transcript_notes`.

---

## Advising

**"Show the advisees in the MA program with their GPA."**
Look-up. Uses: `advisees.index` with a program filter.

**"Which advisees have a registration hold?"**
Look-up. Uses: `advisees.index` with the registration hold filter.

**"Which advisees haven't attended any class in the last two weeks?"**
Look-up. Uses: `advisees.index` with the last-attendance filter.

**"Who is Maria Garcia's advisor?"**
Look-up. Uses: `studentadvisors.index`.

---

## Attendance

**"Show attendance for ENG 101 this term: each student's absences and
tardies."**
Look-up. Uses: `attendancereports.index` (attendance details) filtered by
course and term.

**"Which students missed more than three classes in any course this
term?"**
Look-up. Uses: `attendancereports.index`. The AI adds it up for you.

**"Show Daniel Kim's attendance in Biology I."**
Look-up. Uses: `coursestudents.attendance`.

---

## Admissions

**"How many applications do we have for Fall 2027, by status?"**
Look-up. Uses: `applications.index` with a filter for the term. The AI
counts by status (in progress, submitted, pending decision, accepted,
declined, withdrawn, deferred, waitlisted).

**"Show the application pipeline for each program: started, submitted,
accepted."**
Look-up. Uses: `applications.index`, grouped by program.

**"Which applications were submitted in the last 7 days?"**
Look-up. Uses: `applications.index` with a submitted-date filter.

**"Which applications are waiting on a decision?"**
Look-up. Uses: `applications.index` with a status filter.

**"How many inquiries did we get this month, and from which sources?"**
Look-up. Uses: `inquiries.index`.

**"List our open leads for the MA program."**
Look-up. Uses: `leads.index`.

**"Download Jordan Smith's application as a PDF."**
Look-up. Uses: `applications.export_pdf`. Saved in **Downloads → Populi**.

---

## Business office and financial aid

**"Which students have a balance over $500? Sort by largest balance."**
Look-up. Uses: `students.balances_index` (student balances) with a balance
filter.

**"Which students with a balance over $1,000 are not on a payment plan?"**
Look-up. Uses: `students.balances_index` with balance and payment plan
filters.

**"What were student balances as of June 30?"**
Look-up. Uses: `students.balances_index` with an "as of" date.

**"Show James Lee's balance and financial history."**
Look-up. Uses: `students.balances_person`, `students.financial_history`.

**"List all aid awards for the 2027-2028 aid year, with totals by award
type."**
Look-up. Uses: `aidawards.index` with an aid year filter.

**"Which aid awards haven't been accepted by the student yet?"**
Look-up. Uses: `aidawards.index` with the "accepted by student" filter.

**"Show Maria Garcia's aid awards."**
Look-up. Uses: `aidawards.index_by_student`.

**"List the invoices from last month."**
Look-up. Uses: `invoices.index`.

---

## Saved Data Slicer reports

If your school already has reports saved in Populi's **Data Slicer**, the
connector can run them. This is often the best way to get a big or
complicated report.

**"What Data Slicer reports do we have?"**
Look-up. Uses: `dataslicerreports.index`.

**"Run the 'Enrolled students by program' Data Slicer report and summarize
it."**
Look-up. Uses: `dataslicerreports.results`.

**"Run the 'Graduation candidates' report as a CSV file."**
Look-up. Uses: `dataslicerreports.results`. The file is saved in
**Downloads → Populi**.

Good to know: Populi only lets a school run one Data Slicer report at a
time, so these can be slow if someone else is running one.

**Tip for complicated filters:** build the filter in one of Populi's own
report screens, save it, choose to edit the saved filter, and click **Show
JSON for API**. Paste that into the chat and ask the AI to use it.

---

## Notes, tags and to-dos (on by default)

These changes work as soon as you're set up. Each one shows you an
**approval card** first.

**"Add a note to Jordan Smith's record: Called about her fall schedule; she
will register by Friday."**
Approval card. Needs: Notes, tags and to-dos. Uses: `notes.create_person`.
Notes can be private or visible only to certain roles. If that matters, say
so ("make it private"), and the AI may ask you.

**"Tag Daniel Kim with 'Scholarship 2027'."**
Approval card. Needs: Notes, tags and to-dos. Uses: `tags.add_person`.

**"Remove the 'Prospective' tag from Maria Garcia."**
Approval card. Needs: Notes, tags and to-dos. Uses: `tags.remove_person`.
Removing a tag is allowed even when deleting is switched off.

**"Tag every Spring 2027 student with a term GPA of 3.5 or higher with
'Honors Spring 2027'."**
One approval card **per person**. Needs: Notes, tags and to-dos. Uses:
`academicterms.students` to find the students, then `tags.add_person` for
each one.
The AI proposes the changes one at a time. You check and press **Apply** on
each card. For a big group, ask it to show you the list first, so you can
check it before any cards appear.

**"Create a to-do assigned to me: call back Jordan Smith about the transcript
request, due next Monday."**
Approval card. Needs: Notes, tags and to-dos. Uses: `todos.create`.

**"Mark the to-do 'Send fall promo postcards' as done."**
Approval card. Needs: Notes, tags and to-dos. Uses: `todos.index` (to find
it), then `todos.complete`.

**"Delete that to-do."**
Approval card, **only if deleting is switched on**. Needs: Notes, tags and
to-dos **and** Deleting and removing records. Uses: `todos.delete`.

---

## Other changes (switch on first)

These kinds of changes are **off** until you switch them on in the setup
panel. Only switch on what you actually use. Your key also needs a Populi
role that allows the change.

**"Update James Lee's phone number to 555-0142."**
Approval card. Needs: **Contact information**. Uses:
`phonenumbers.update_person`.
The card shows the old number and the new number side by side.

**"Change Maria Garcia's mailing address to 12 Oak Street, Springfield."**
Approval card. Needs: **Contact information**. Uses:
`addresses.update_person`.

**"Put a registration hold on Daniel Kim: missing immunization form."**
Approval card. Needs: **Person records**. Uses: `locks.create_lock`.

**"Set Jordan Smith's final grade in ENG 101 to A-."**
Approval card. Needs: **Academic records**. Uses:
`coursestudents.update_final_grade`.

**"Make Dr. Rivera the advisor for Jordan Smith."**
Approval card. Needs: **Academic records**. Uses: `studentadvisors.create`.

**"Mark Priya Patel present for Tuesday's Biology I class."**
Approval card. Needs: **Courses and teaching**. Uses:
`coursemeetings.update_attendance`.

**"Move Jordan Smith's application to 'Accepted'."**
Approval card. Needs: **Admissions**. Uses: `applications.update`.

**"Record a new inquiry from Alex Morgan, interested in the MA program."**
Approval card. Needs: **Admissions**. Uses: `inquiries.create`.

**"Change Maria Garcia's institutional grant to $2,000."**
Approval card. Needs: **Financial and financial aid**. Uses:
`aidawards.update`.

**Never possible from the AI:** creating, blocking or deleting user
accounts, changing user roles, and requesting backups. Do those in Populi
itself. See [Safety and privacy](safety-and-privacy.md#what-it-cant-do).

---

## Teaching it your school's words

Every school has its own way of talking. The connector can remember yours,
so you don't have to explain it every time. It also learns how you like
things shown. Just tell it in plain words.

**"Remember that 'the fall term' means Fall 2027."**
Saved as a school word (glossary). From then on, "the fall term" means
Fall 2027. The AI saves the matching Populi term, so it doesn't have to look
it up again.

**"Remember that 'MBA' means our Master of Business Administration
program."**
Saved as a school word.

**"Remember that 'online students' means students at our Online campus."**
Saved as a school word.

**"Remember that I'm Jordan Smith in Populi."**
Saved as **your** preference, so "me" and "my" work in requests like
"to-dos assigned to me".

**"Always show phone numbers when you list students."**
Saved as **your** preference. Preferences stay on your computer only.

**"I like results as a table sorted by last name."**
Saved as your preference.

**"What do you remember about our terms?"**
Shows the saved notes that match.

**"Forget the note about 'the fall term'. It's spring now."**
Removes that note. Then teach it the new meaning.

When the new school year starts, update the words that change, like "the
fall term".

The connector also learns quietly on its own. When a Populi request fails
and a corrected one then works, it saves the fix (the *shape* of the
request, never the names or values in it). Next time it gets it right first
try.

If your team uses a [shared folder](safety-and-privacy.md#sharing-what-it-learns-with-colleagues),
the school words and fixes are shared with colleagues. Your personal
preferences never are.

**Please don't ask it to remember personal details about students** (grades
with names, emails, phone numbers, birthdates, ID numbers). Those belong in
Populi, not in the connector's notes. See
[Safety and privacy](safety-and-privacy.md#what-it-learns).

---

## Checking what's been done

**"What changes have I made through the connector recently?"**
Shows the latest changes made (or tried) on this computer, from the local
change log.

**"Did that tag get added?"**
Checks the status of a change it proposed in this chat: waiting for you,
applied, cancelled, failed, or uncertain.

**"Open Populi setup."**
Shows your current setup: which school, sandbox or live, and which kinds of
changes are switched on.
