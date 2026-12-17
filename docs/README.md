# Populi connector: the staff guide

Welcome! This guide is for school staff: registrars, admissions teams,
business office staff and anyone else who works in Populi every day. You
don't need to be technical to follow it.

The **Populi connector** lets an AI assistant such as Claude work with your
school's Populi for you, in plain language. You can ask it to look things up
("Which students have a balance over $500?") and to suggest changes ("Add a
note to this student's record"). A change only happens when **you** press
**Apply**.

## The short version

1. Ask your Populi admin for your own API key. ([How](getting-a-key.md))
2. Install the connector in Claude Desktop. ([How](install.md))
3. In a chat, type **Open Populi setup**. Enter your school's Populi
   address, paste your key, and press **Connect**.
4. Ask away. Looking things up happens right away. For any change, Claude
   shows you a card, and nothing changes until you press **Apply**.

> **Independent project.** The Populi connector is free, open-source
> software. It is not made, endorsed or supported by Populi or by Anthropic
> (the maker of Claude).

## A few words you'll see

- **Populi** is your school's student information system.
- **Claude** is an AI assistant made by Anthropic. **Claude Desktop** is its
  app for Mac and Windows.
- **MCP** (Model Context Protocol) is the standard that lets AI apps use
  outside tools, like this connector.
- An **extension** (a `.mcpb` file) is a one-file package you add to Claude
  Desktop, much like an add-on for a web browser.
- An **API key** is a long password made for an app rather than a person.
  Your Populi admin makes one for you. It starts with `sk_`.
- The **setup panel** and the **approval card** are small windows that
  appear inside your chat. You use them to set things up and to approve
  changes.

## The guide

| Page | What's in it |
| --- | --- |
| [Installing it](install.md) | Step-by-step setup for Claude Desktop (recommended) and other AI apps. |
| [Getting your API key](getting-a-key.md) | What to ask your Populi admin for, and the steps for the admin. |
| [What you can ask](examples.md) | Lots of example requests: reports, lookups, approved changes, and teaching it your school's words. |
| [Safety and privacy](safety-and-privacy.md) | What it can't do, how approvals work, where things are kept, and how to remove it. |
| [When something goes wrong](troubleshooting.md) | Common messages and what to do about them. |

## How it works, in one paragraph

The connector runs on your own computer. When you ask a question, the AI
works out which Populi data it needs and asks Populi for it, using your
key. Your key's Populi roles decide what it can see and change, exactly as
if you were using Populi yourself. There is no company server in the
middle. Keep in mind that the answers Populi sends back are shown to the AI
app you use, so that it can answer you. See
[Safety and privacy](safety-and-privacy.md) for what that means.
