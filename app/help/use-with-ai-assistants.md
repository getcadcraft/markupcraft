---
title: Use MarkupCraft with an AI assistant
summary: Let your own AI assistant or script list the markups of a set, see a picture of each, add simple ones, set their status, reply and export the list: permissions, connecting through CadCraft Studio, and the activity log.
section: tasks
order: 135
keywords: ai, assistant, agent, mcp, model context protocol, script, automation, markups, review, permissions, disconnect, activity
---

## What you will learn

How to let an AI assistant (or a script you wrote) work with MarkupCraft, and how to decide what it is allowed to touch.

MarkupCraft has **no AI of its own** and sends nothing anywhere. You bring the assistant: any program that speaks the Model Context Protocol (MCP). MarkupCraft only gives it tools, and you choose which.

## Turn it on

1. Open {{ui:Settings}} (the gear in the app bar, or {{key:Mod+,}}) and go to the {{ui:MarkupCraft}} tab.
2. Under {{ui:Assistants}}, tick **Let AI assistants and scripts use MarkupCraft**. It is off until you do.
3. Choose what it may do: **Read** is ticked to start with; tick **Edit**, **Save** or **Export** only when you need them.

Tools outside the permissions you ticked are not offered to the assistant, and if it asks for one anyway, MarkupCraft refuses and writes it in the activity log. Turning the switch off ends every connection at once; {{ui:Reset MarkupCraft settings}} turns it off too.

## Connect your assistant

Assistants connect through **CadCraft Studio** on your computer: Studio runs a small server only this computer can reach, protected by a token it makes each time it starts. In Studio, choose {{ui:Connect an assistant}} and copy the address and the token into your assistant (Studio shows the exact settings to paste). Never share the token.

:::note
A browser tab can't open a connection for an assistant: in the browser apps the switch has no effect until you use CadCraft Studio on your computer.
:::

## You stay in charge

- **Every change is one undo step**, labeled with the assistant's name for it (for example "Assistant: add cloudrect"). {{key:Mod+Z}} takes back the assistant's last change as a whole.
- **You know when one is connected.** A button in the app bar names the assistant while it is connected; click it to see what it may do, or to **Disconnect** it.
- **Activity.** {{ui:Settings}} › {{ui:MarkupCraft}} › {{ui:Assistants}} › {{ui:Activity}} lists every call: when, which tool, done or refused. {{ui:Save the log}} keeps a copy.

## What an assistant can ask for

| Tool | Permission | What it does |
|---|---|---|
| `pdf_open` | Read | Opens a PDF by `path` from an allowed folder, as {{ui:File}} › {{ui:Open}} does, and says which sheets it brought |
| `app_info`, `sheets_list` | Read | The sets open, their sheets and how many markups each has |
| `markups_list` | Read | The markups with type, sheet, text, comment, measurement, status, author and replies, filtered by sheet, status, type or author |
| `markup_picture` | Read | A picture of one markup, or up to twenty: the part of the sheet around it with the markup drawn on it as on screen, or (redline off) the drawing under it. Each picture comes with the markup's sheet, its place on the sheet, text, status and thread. You can set the size (200 to 2000 pixels on the long side, 900 by default) and the margin kept round the markup, so the drawing near it is in view. It is the same picture the BCF export holds for each markup. |
| `markup_add` | Edit | Adds a rectangle, cloud, ellipse, text box, note, line or arrow to a sheet |
| `markup_status`, `markup_reply` | Edit | Sets a markup's status (logged in its thread, signed by the assistant); adds a comment to a thread |
| `markups_export` | Export | The {{ui:Markups}} list's own CSV or BCF of what the list shows (its filters as you set them); in Studio it can write the file to a folder you allowed |
| `tasks_list` | Read | The markups that are tasks: assignee (person or assistant), due day, state, link, how it closed. `assignee: "assistant"` lists the work waiting for an assistant |
| `task_set`, `task_clear` | Edit | Make a markup a task or change it (title, assignee, due, state, link); take the task off |
| `tasks_check` | Edit | Close tasks whose linked drawing area or model element really changed; pass the element states you read from the other app |
| `revisions_changes` | Read | The plain list of what changed between two open plan sets, to put in your own words |
| `pins_list`, `decision_add` | Read, Edit | Voice notes (length, who, when, caption; never the sound, no transcript) and decisions; pin a decision and replace an earlier one |
| `redline_export`, `redline_answer` | Export, Edit | Write the redline file for the drafter; apply the drafter's answers |

A markup an assistant adds names it as the author: the name the assistant program gives itself, followed by "(assistant)", or by "(assistant for <your name>)" once you have set your reviewer name. Its status changes and replies are signed the same way. Each is one undo step. Saving the marked-up PDF stays with you: use {{ui:Save}} as usual.

Without opening MarkupCraft, the CadCraft MCP server lists the markups of a PDF in a folder you name (`markups_list`), and `cadcraft info Set.pdf` prints them on the command line.

## On a server with no display

Studio can run on a Linux computer with no screen: `cadcraft-studio --headless --root ~/sheets --allow read,edit,save,export`. Settings do not need to be opened and no folder needs picking: the apps come on by themselves. Your assistant opens MarkupCraft with `studio_apps_open`, opens a PDF from the `--root` folder (`pdf_open`), lists the sheets and markups, adds and answers markups, and writes them as CSV or BCF into the `--root` folder (`markups_export`). It can reach only that folder, and only what `--allow` names. The full steps, the command line and how an assistant connects are in Studio's help: **Run Studio on a server with no display** (on Studio's home window, press {{key:F1}}).

## If something doesn't work

- **The assistant sees no MarkupCraft tools:** check that the switch is on in this window, and that the window is open in Studio.
- **"needs the edit permission":** tick **Edit** under {{ui:Assistants}}, then ask again.
- **"401" or "token" errors:** the token changed (Studio restarted, or {{ui:New token}}). Copy the new one into the assistant's settings.

## Start with what it can do, and long jobs

Before it begins, an assistant connected through Studio can ask for an overview: which apps are open and taking assistants, what you allowed in each, what each app's tools can read, change, save or export (one line on each), which of them only check, the units the app works in, the ready-made workflows that go with it, and which tools go together (for example: try a change with a preview first, then run a check). It is made from what the apps and your allowed add-ons offer right now, so it is never out of date.

The assistant also hears when that list changes. When you open an app, switch assistants on or off, change what is allowed, or allow or take back an add-on's tools, an assistant connected with Studio's connect command is told within a few seconds and asks for the new list by itself. One that connects by address and token sees the change the next time it asks.

Long jobs say how far they are and can be stopped. When an assistant gives up waiting for a long call, Studio stops waiting too and tells the app to stop. A change that is already being made is finished, never left half done, so it is still one step you can undo. The progress notes reach assistants that run the command-line server; through Studio they do not yet.

## See also

- [Recipes for AI assistants](common:assistants-recipes): worked examples, each with the tools it calls.
