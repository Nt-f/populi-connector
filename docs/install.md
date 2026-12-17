# Installing the Populi connector

This page walks you through installing the connector, one app at a time.
If you're not sure which to pick, use **Claude Desktop**. It's the easiest
and the app every feature was designed for.

> **Independent project.** The Populi connector is not made, endorsed or
> supported by Populi or by Anthropic.

**Before you start**, ask your Populi admin for your own API key. It takes
them a few minutes. See [Getting your API key](getting-a-key.md). You can
install the connector while you wait.

Menu names below were checked against each app's official help pages in
**December 2026**. Apps change their menus often. If something doesn't
match what you see, look for the app's "MCP" or "Extensions" settings, and
use the linked help page.

---

## Contents

- [Which app should I use?](#which-app-should-i-use)
- [Claude Desktop (Mac and Windows), recommended](#claude-desktop-mac-and-windows-recommended)
- [Before using any other app: Node.js and the server file](#before-using-any-other-app-nodejs-and-the-server-file)
- [Claude Code](#claude-code)
- [VS Code with GitHub Copilot](#vs-code-with-github-copilot)
- [Cursor](#cursor)
- [Goose](#goose)
- [LM Studio](#lm-studio)
- [Any other MCP app](#any-other-mcp-app)
- [Apps that can't run it: ChatGPT and other web-only apps](#apps-that-cant-run-it-chatgpt-and-other-web-only-apps)

---

## Which app should I use?

The connector has two small windows that appear inside your chat:

- the **setup panel**, where you enter your school's address and key and
  choose what kinds of changes are allowed;
- the **approval card**, which shows a change before it happens, with
  **Apply** and **Cancel** buttons.

These windows use a newer part of MCP called **MCP Apps** (a way for tools
to show small interactive screens inside a chat). Not every app supports
it yet. Here is what that means for you:

| App | Setup panel and approval card | Looking things up | Making changes |
| --- | --- | --- | --- |
| **Claude Desktop** | Yes | Yes | Yes, on the approval card |
| Claude Code | No | Yes | Yes, with a yes/no question in the terminal |
| VS Code (GitHub Copilot) | Listed as supported (marked "experimental" by VS Code) | Yes | Should work on the card; if no card appears, nothing changes |
| Cursor | Listed as supported | Yes | Should work on the card; if no card appears, nothing changes |
| Goose | Listed as supported | Yes | Should work on the card; if no card appears, nothing changes |
| LM Studio | Not documented | Yes | Probably refused (see below) |
| ChatGPT, Claude on the web, other web-only apps | n/a | Can't run it at all | Can't run it at all |

"Listed as supported" means the official MCP website lists the app as
supporting MCP Apps
([MCP Apps overview](https://modelcontextprotocol.io/extensions/apps/overview),
[client support matrix](https://modelcontextprotocol.io/extensions/client-matrix)).
That list is kept by the community, and support can vary by app version.
The connector has been designed for Claude Desktop.

**What happens in an app without the card?** The connector checks what your
app can do:

1. If the app can show the card, you get the card.
2. If not, but the app can ask you a simple yes/no question (an MCP feature
   called **elicitation**), you see the change described in words and a
   "Yes, make this change" box.
3. If the app can do neither, the change is refused. You'll see: *"This
   Claude app can't show the approval card, so edits can't be made here.
   Use Claude Desktop, or make the change in Populi."* Looking things up
   still works.

**Without the setup panel**, you set things up with two settings in the
app's MCP configuration instead (shown in each section below):

- `POPULI_SITE`: your school's Populi address, e.g. `yourschool.populiweb.com`
- `POPULI_API_KEY`: your API key (`sk_...`)

Two things to know about that:

- The key then sits in that app's configuration file in plain text, rather
  than in your computer's secure storage. Keep that file private, and don't
  share or sync it.
- Which kinds of changes are allowed can only be changed in the setup
  panel. Without it, the default stays: only **notes, tags and to-dos**.

---

## Claude Desktop (Mac and Windows), recommended

Claude Desktop includes everything the connector needs. You don't need to
install anything else.

Official help page:
[Getting started with local MCP servers on Claude Desktop](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop)
(checked December 2026).

### Step 1: Get Claude Desktop

If you don't have it yet, download it from
[claude.ai/download](https://claude.ai/download), install it, and sign in.
Claude on the web (in a browser) can't run this connector. You need the
desktop app.

### Step 2: Download the connector

Download the file `populi-connector.mcpb` ([direct download](https://github.com/Nt-f/populi-connector/releases/latest/download/populi-connector.mcpb)) from the project's **Releases**
page (linked from the project's website). Save it somewhere you can find it,
such as your Downloads folder.

### Step 3: Install it

**The quick way:** double-click `populi-connector.mcpb`. On most computers
this opens Claude Desktop and asks if you want to install the extension.
Follow the prompts.

**If double-clicking doesn't work**, install it from Claude's settings:

1. Open Claude Desktop's **Settings**.
2. Go to **Desktop app**, and select **Manage** next to **Extensions**.
   (On older versions of the app it's simply **Settings → Extensions**.)
3. Click **Advanced settings**, and find the **Extension Developer**
   section.
4. Click **Install Extension…** and choose `populi-connector.mcpb`.
5. Follow the prompts.

These steps are the same on Mac and Windows.

**On a Mac**, if you see a security warning, check **System Settings →
Privacy & Security** (on older Macs: System Preferences → Security &
Privacy).

**At work?** If your school uses Claude for Teams or Enterprise, an
administrator may control which extensions are allowed. If you can't install
it, ask them.

### Step 4: Set it up

1. Start a new chat in Claude Desktop.
2. Type **Open Populi setup** and send it.
3. The **Populi setup** panel appears in the chat. Fill it in:
   - **Your school's Populi address**: the address in your browser when you're
     signed in to Populi, for example `yourschool.populiweb.com`. You can
     paste the whole address; the connector tidies it up.
   - **How to get a key**: if you don't have a key yet, open this, type your
     name, press **Copy message**, and send that message to your Populi
     admin. ([More about keys](getting-a-key.md))
   - **Your name** (optional): shown in that message and in this computer's
     change log.
   - **API key**: paste the key your admin sent you.
4. Press **Connect**. (Once a key is saved, this button is called **Save
   and test**.) You should see one of these:
   - *"Connected to your LIVE Populi."* You're connected to your real
     Populi.
   - *"Connected to a SANDBOX copy of Populi. Changes here don't touch real
     records."* You're connected to a practice copy.
5. Under **What Claude may suggest changing**, leave the defaults for now.
   Only **Notes, tags and to-dos** is on. You can switch other kinds on
   later, and your key's Populi roles still apply.
6. Optional: under **Share what Claude learns**, enter a shared-drive folder
   your colleagues also use. ([What this is](safety-and-privacy.md#sharing-what-it-learns-with-colleagues))

That's it. Try asking: *"What's the current term in Populi?"*

You can reopen the panel any time by typing **Open Populi setup**.

### Updating or removing it

**Updates don't install themselves.** Once a day the connector checks
whether a newer version exists. If one does, the setup panel shows a
**newer version is available** message with a download link (you can also
ask Claude "Is there a Populi connector update?"). To update, download the
newer `.mcpb` file and double-click it, the same way you installed it. Your
settings and key are kept in a separate folder, so they survive updates.

To remove it, find **Populi** in the same **Extensions** settings and remove
it there. See [Removing it completely](safety-and-privacy.md#removing-it-completely)
for the other steps.

### If it doesn't show up

Claude Desktop writes logs that help someone technical see what's wrong:

- Mac: `~/Library/Logs/Claude`
- Windows: `%LOCALAPPDATA%\Claude\logs`

Also see [When something goes wrong](troubleshooting.md).

---

## Before using any other app: Node.js and the server file

> **Important: in apps other than Claude Desktop, approvals are weaker.**
> Outside Claude Desktop your key sits in the app's settings file as plain
> text, and settings are changed in that file instead of the setup panel.
> Apps such as **Claude Code**, **Cursor**, **VS Code** and **Goose** can also
> let the AI run commands and edit files on your computer. If it can do that,
> it could read your key or your settings and get around the approval step.
> In those apps, **ask your Populi admin for a read-only key** (a key whose
> Populi roles can only view), and treat the approval card as a helpful
> check rather than a lock.


Every app other than Claude Desktop needs two things first. If this section
sounds too technical, that's a good sign Claude Desktop is the right choice
for you, or you can ask your IT person to help with these two steps.

### 1. Install Node.js (version 20 or newer)

**Node.js** is a free program that runs the connector. Claude Desktop has
its own copy built in; other apps don't.

1. Go to [nodejs.org](https://nodejs.org) and download the **LTS** version
   for your computer.
2. Open the downloaded file and click through the installer.
3. To check it worked, open **Terminal** (Mac) or **PowerShell** (Windows)
   and type `node --version`, then press Enter. You should see `v20` or a
   higher number.

### 2. Get the server file

The connector is a single file called `index.mjs`.

1. Download `populi-connector.mcpb` from the project's [Releases page](https://github.com/Nt-f/populi-connector/releases/latest).
2. A `.mcpb` file is really a zip file. Make a copy of it, rename the copy to
   `populi-connector.zip`, and open it (double-click on Mac; right-click →
   **Extract All** on Windows).
3. Move the extracted folder somewhere permanent, for example:
   - Mac: your home folder, so the file is at
     `/Users/yourname/populi-connector/server/index.mjs`
   - Windows: `C:\populi-connector\server\index.mjs`
4. Write down the full path to `index.mjs`. The examples below call it
   `/path/to/server/index.mjs`. Replace that with your real path.

**Windows tip:** inside the JSON settings files below, each backslash must
be written twice, like `C:\\populi-connector\\server\\index.mjs`.

The connector is always started the same way:

```
node /path/to/server/index.mjs
```

---

## Claude Code

**Claude Code** is Anthropic's tool for working in a terminal (a text
window where you type commands). It's mostly used by programmers.

Official help page: [Connect Claude Code to tools via MCP](https://code.claude.com/docs/en/mcp)
(checked December 2026).

**What works:** looking things up, and changes approved with a yes/no
question in the terminal. Claude Code doesn't show the setup panel or
approval card, so you set things up with the two settings below.

1. Install Node.js and get the server file (see
   [above](#before-using-any-other-app-nodejs-and-the-server-file)).
2. Open a terminal and run this command, all on one line, with your own
   address, key and path:

   ```sh
   claude mcp add --env POPULI_SITE=yourschool.populiweb.com --env POPULI_API_KEY=sk_your_key_here --scope user --transport stdio populi -- node /path/to/server/index.mjs
   ```

   - `--scope user` makes it available in all your projects. Without it, it
     only works in the folder you're in.
   - Everything after `--` is the command that starts the connector.
   - Keep the order as shown: the name `populi` must not come straight
     after an `--env` setting, or Claude Code reads it as another setting.
3. Start Claude Code and type `/mcp` to check that **populi** is connected.
   (Or run `claude mcp list` in the terminal.)
4. When Claude proposes a change, Claude Code shows the details and asks you
   to approve. Choose **Yes** only if it's what you want.

The key is saved in Claude Code's settings file (`~/.claude.json`) in plain
text. Keep that file private.

---

## VS Code with GitHub Copilot

**VS Code** is a free code editor from Microsoft. **GitHub Copilot** is its
AI assistant. You need Copilot set up and signed in.

Official help pages:
[Add and manage MCP servers in VS Code](https://code.visualstudio.com/docs/copilot/customization/mcp-servers)
and the
[MCP configuration reference](https://code.visualstudio.com/docs/agents/reference/mcp-configuration)
(checked December 2026).

**What works:** looking things up. VS Code lists MCP Apps (the approval
card and setup panel) as an **experimental** feature. If the card appears,
use it as normal. If it doesn't, nothing is changed.

### The guided way

1. Install Node.js and get the server file (see
   [above](#before-using-any-other-app-nodejs-and-the-server-file)).
2. In VS Code, open the **Command Palette** (`Ctrl+Shift+P` on Windows,
   `Cmd+Shift+P` on Mac).
3. Type **MCP: Add Server** and press Enter.
4. Choose **Command (stdio)**.
5. Enter the command: `node /path/to/server/index.mjs`
6. Give it the name `populi`.
7. Choose to add it for your user (all workspaces), not just this folder.

VS Code's guide advises against typing passwords or API keys into server
input forms. Instead, either use the setup panel (type **Open Populi setup**
in Copilot Chat; if the panel appears, the key goes into your computer's
secure storage), or add the settings to the configuration file as shown
next.

### The configuration file way

1. Open the Command Palette and run **MCP: Open User Configuration**.
2. Add the connector like this:

   ```json
   {
     "inputs": [
       {
         "type": "promptString",
         "id": "populi-key",
         "description": "Populi API key",
         "password": true
       }
     ],
     "servers": {
       "populi": {
         "type": "stdio",
         "command": "node",
         "args": ["/path/to/server/index.mjs"],
         "env": {
           "POPULI_SITE": "yourschool.populiweb.com",
           "POPULI_API_KEY": "${input:populi-key}"
         }
       }
     }
   }
   ```

   The `inputs` part makes VS Code ask you for the key the first time,
   hide it as you type, and store it securely, so the key isn't written in
   the file.
3. Save the file. Open Copilot Chat (VS Code's guide says to select
   **Copilot** in the **Session Target** dropdown), and ask a question such
   as *"What's the current term in Populi?"*.

VS Code's reference notes that it is moving to a newer configuration format
for Copilot, and that the `inputs` prompts aren't carried over to it. If your
version of VS Code works differently, follow the linked reference page.

---

## Cursor

**Cursor** is an AI code editor.

Official help page: [cursor.com/docs/context/mcp](https://cursor.com/docs/context/mcp)
(checked December 2026; when we checked, this address forwarded to a page
at `docs.grok.com`).

**What works:** looking things up. Cursor's documentation lists both MCP
Apps and elicitation as supported, so the approval card (or a yes/no
question) should appear for changes. If no card appears, nothing is
changed.

1. Install Node.js and get the server file (see
   [above](#before-using-any-other-app-nodejs-and-the-server-file)).
2. Create or open the file `mcp.json` in a folder called `.cursor` in your
   home folder:
   - Mac: `/Users/yourname/.cursor/mcp.json`
   - Windows: `C:\Users\yourname\.cursor\mcp.json`
3. Put this in it, with your own path:

   ```json
   {
     "mcpServers": {
       "populi": {
         "command": "node",
         "args": ["/path/to/server/index.mjs"]
       }
     }
   }
   ```

4. Restart Cursor, then check that **populi** is switched on in Cursor's
   MCP settings.
5. In the chat, type **Open Populi setup**. If the panel appears, set things
   up there (this keeps your key in secure storage).
6. If the panel doesn't appear, add your address and key to the file
   instead, then restart Cursor:

   ```json
   {
     "mcpServers": {
       "populi": {
         "command": "node",
         "args": ["/path/to/server/index.mjs"],
         "env": {
           "POPULI_SITE": "yourschool.populiweb.com",
           "POPULI_API_KEY": "sk_your_key_here"
         }
       }
     }
   }
   ```

---

## Goose

**Goose** is a free, open-source AI assistant with a desktop app and a
command-line version.

Official help page:
[Using Extensions](https://goose-docs.ai/docs/getting-started/using-extensions)
(checked December 2026).

**What works:** looking things up. Goose is listed as supporting MCP Apps,
so the approval card should appear for changes. If no card appears, nothing
is changed.

### Goose Desktop

1. Install Node.js and get the server file (see
   [above](#before-using-any-other-app-nodejs-and-the-server-file)).
2. Click the sidebar button in the top-left corner.
3. Click **Extensions**.
4. Click **Add custom extension**.
5. Fill in the form:
   - **Type**: Standard IO
   - **ID**: populi
   - **Name**: Populi
   - **Description**: Populi connector
   - **Command**: `node /path/to/server/index.mjs`
6. Optional: if you won't use the setup panel, add two environment
   variables, `POPULI_SITE` and `POPULI_API_KEY`. Click the **Add** button
   to the right of each one.
7. Click **Add** to save.
8. Start a chat and type **Open Populi setup**.

### Goose on the command line

1. Run `goose configure`.
2. Choose **Add Extension**, then **Command-line Extension**.
3. Name: `populi`
4. Command: `node /path/to/server/index.mjs`
5. Keep the suggested timeout.
6. When asked about environment variables, add `POPULI_SITE` and
   `POPULI_API_KEY` with your values.

---

## LM Studio

**LM Studio** runs AI models on your own computer.

Official help page: [Use MCP Servers](https://lmstudio.ai/docs/app/mcp)
(checked December 2026). You need LM Studio **0.3.17 or newer**.

**What works:** looking things up. LM Studio's help page doesn't mention MCP
Apps or the yes/no question feature, so expect changes to be refused. Make
changes in Populi itself, or use Claude Desktop for them. Also, smaller
models that run on a laptop may find it hard to choose the right Populi
data. Results depend a lot on the model you pick.

1. Install Node.js and get the server file (see
   [above](#before-using-any-other-app-nodejs-and-the-server-file)).
2. In LM Studio, open the **Program** tab in the right-hand sidebar.
3. Click **Install → Edit mcp.json**.
4. LM Studio uses the same layout as Cursor. Add the connector inside
   `"mcpServers"`:

   ```json
   {
     "mcpServers": {
       "populi": {
         "command": "node",
         "args": ["/path/to/server/index.mjs"],
         "env": {
           "POPULI_SITE": "yourschool.populiweb.com",
           "POPULI_API_KEY": "sk_your_key_here"
         }
       }
     }
   }
   ```

5. Save. LM Studio's page only shows an example for online servers, so if
   this doesn't load, check LM Studio's MCP settings or its latest help
   page.

---

## Any other MCP app

Many other apps support MCP. If yours can run a **local** server (also
called a **stdio** or **command** server, meaning a program that runs on
your computer), the setup is almost always the same:

- **Command:** `node`
- **Arguments:** `/path/to/server/index.mjs`
- **Environment variables** (only if the app can't show the setup panel):
  - `POPULI_SITE` = your school's Populi address
  - `POPULI_API_KEY` = your key

Most apps use a JSON file shaped like this:

```json
{
  "mcpServers": {
    "populi": {
      "command": "node",
      "args": ["/path/to/server/index.mjs"],
      "env": {
        "POPULI_SITE": "yourschool.populiweb.com",
        "POPULI_API_KEY": "sk_your_key_here"
      }
    }
  }
}
```

Some apps call the top part `"servers"` instead of `"mcpServers"`, or want
`"type": "stdio"` added. Check your app's MCP settings or help page.

After setting it up, ask *"What's the current term in Populi?"* to check it
works. Then try a small change on a test record. You'll find out whether
your app shows the card, asks a yes/no question, or refuses.

---

## Apps that can't run it: ChatGPT and other web-only apps

This connector runs **on your computer**. Apps that only run in a web
browser can't start programs on your computer, so they can't use it. That
includes:

- **ChatGPT.** Its custom connectors only connect to servers on the
  internet, not to programs on your computer
  ([OpenAI: developer mode](https://developers.openai.com/api/docs/guides/developer-mode)).
- **Claude on the web** (claude.ai in a browser). Use Claude Desktop
  instead.
- Most phone apps.

There is no workaround in this guide for these apps. That's on purpose:
making the connector reachable over the internet would mean putting your
Populi key on a server, which is exactly what this project avoids.
