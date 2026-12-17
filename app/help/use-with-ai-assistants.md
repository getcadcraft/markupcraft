---
title: Use MarkupCraft with an AI assistant
summary: Let your own AI assistant or script list the markups of a set, see a picture of each, add simple ones, set their status, reply and export the list: permissions, connecting through CadCraft Studio, and the activity log.
section: tasks
order: 135
keywords: ai, assistant, agent, mcp, model context protocol, script, automation, markups, review, permissions, disconnect, activity, suggest, suggestions, kept suggestions, drafts, reopen, closed the app, come back later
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

## Let it only suggest (in the lab)

To check an assistant's changes before they are made, open the {{ui:Suggestions}} panel (search commands for "Suggestions" if its button is not in the top bar) and, under **In this file**, choose **Assistants may only suggest here**. The file needs to have been saved. Its changes then wait in the panel until you accept or reject them.

What you have not decided is kept in this browser, not in the file, and offered again when you open the file: **Bring back** lists it as waiting and **Discard** removes it. It is kept for 30 days, for up to 20 files; a file never saved keeps none.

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

## For programmers: the address, the token and the messages

A program of your own can connect to MarkupCraft through **CadCraft Studio** on the same computer, with plain HTTP. No window of MarkupCraft is needed beyond having it open in Studio with assistants turned on.

- **The address and the token.** Open Studio's home window and go to **Connect your AI**: it shows the address (it looks like `http://127.0.0.1:47615/mcp`, only your own computer can reach it) and the token, with a Copy button. **New token** makes a new one and disconnects every program. Send the token in every request as `Authorization: Bearer <token>`; never put it in the address.
- **Asking: POST.** Send JSON-RPC messages (the Model Context Protocol) to the address with POST. First `initialize`: the answer carries the `Mcp-Session-Id` header; send it with every later request. Then `tools/list` and `tools/call` as an assistant would.
- **Listening: GET.** A GET to the same address with `Accept: text/event-stream` and your `Mcp-Session-Id` opens a stream that stays open. Studio sends a comment line every 15 seconds so you can tell it is alive. The stream ends when you send DELETE for the session, when you press **New token** or when Studio stops. Opening a second stream for the same session closes the first. Without a session the answer is 405.
- **The messages.** Each change is one event whose `data:` line is a JSON-RPC notification, method `notifications/cadcraft/changed`, with these `params`:

| Field | What it is |
|---|---|
| `seq` | A number that only goes up. Keep the last one you saw. |
| `app`, `file` | The app (`markupcraft`) and the file it shows. |
| `kind` | `added`, `changed`, `deleted`, `drag`, `selection`, `opened`, `saved`, `closed`, `undo` or `redo`. |
| `ids` | The ids of what changed, when the app can say (up to 50). |
| `step` | The name of the undo step, when there is one. |
| `final` | `true` on the last `drag` notice of a drag. While a drag goes on there is at most one notice every 250 ms. |
| `at` | When it happened (date and time, UTC). |

- **What you do by hand.** Clicking or picking something sends a `selection` notice with its ids. Dragging something so that the file changes sends a `drag` notice with `final: true` when you let go. Moving or turning the view, or a box selection, sends no `drag`.
- **Choosing what you get.** Call the tool `changes_watch` with `kinds` and/or `apps` to hear only those; call it with nothing to hear everything again.
- **After a break.** Call `changes_since` with the last `seq` you saw. It returns the notices of the last five minutes after that number, with `missed: true` when older ones were already dropped: then read the file again with the app's read tools.

Python (no packages to install):

```python
import json, urllib.request
URL, TOKEN = "http://127.0.0.1:47615/mcp", "paste-the-token-here"
def call(body, sid=None, accept="application/json"):
    h = {"Authorization": "Bearer " + TOKEN, "Content-Type": "application/json", "Accept": accept}
    if sid: h["Mcp-Session-Id"] = sid
    return urllib.request.urlopen(urllib.request.Request(URL, json.dumps(body).encode(), h))
hello = {"protocolVersion": "2025-11-25", "capabilities": {}, "clientInfo": {"name": "my-script", "version": "1"}}
sid = call({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": hello}).headers["Mcp-Session-Id"]
call({"jsonrpc": "2.0", "method": "notifications/initialized"}, sid)
req = urllib.request.Request(URL, headers={"Authorization": "Bearer " + TOKEN,
                                           "Mcp-Session-Id": sid, "Accept": "text/event-stream"})
for line in urllib.request.urlopen(req):              # stays open: one line per piece of the stream
    if line.startswith(b"data:"):
        p = json.loads(line[5:])["params"]
        print(p["seq"], p["app"], p["kind"], p.get("ids"))
```

JavaScript (Node 18 or later):

```js
const URL = "http://127.0.0.1:47615/mcp", TOKEN = "paste-the-token-here";
const head = { Authorization: "Bearer " + TOKEN, "Content-Type": "application/json", Accept: "application/json" };
const post = (body, sid) => fetch(URL, { method: "POST", headers: sid ? { ...head, "Mcp-Session-Id": sid } : head, body: JSON.stringify(body) });
const hello = { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "my-script", version: "1" } };
const sid = (await post({ jsonrpc: "2.0", id: 1, method: "initialize", params: hello })).headers.get("mcp-session-id");
await post({ jsonrpc: "2.0", method: "notifications/initialized" }, sid);
const stream = await fetch(URL, { headers: { Authorization: "Bearer " + TOKEN, "Mcp-Session-Id": sid, Accept: "text/event-stream" } });
const text = new TextDecoder();
for await (const piece of stream.body) {               // stays open: pieces arrive as things change
  for (const line of text.decode(piece).split("\n")) {
    if (line.startsWith("data:")) { const p = JSON.parse(line.slice(5)).params; console.log(p.seq, p.app, p.kind, p.ids); }
  }
}
```

Change notices come from MarkupCraft's tools (an assistant's edit) and from the undo steps you make by hand. The stream needs Studio 0.14 or later.

## For programmers: pictures of the window and pressing controls (in the lab)

An assistant or a script can also work MarkupCraft's own window, as you would with a mouse and keyboard. This has its own switch in Settings, under Assistants: **Press buttons and take pictures of the window**. It is off until you tick it, and it is as strong as sitting at the keyboard: a pressed button or a typed command can edit, save and export, whatever the other boxes say. While it is off, each of these calls is refused and the answer says how to switch it on. No call can reach the Assistants switches themselves.

The calls go the same way as every other tool (`tools/call`, or `tools.call` on the control channel):

| Tool | What it does |
|---|---|
| `ui_list` | The app's commands and the controls on screen, each with an id, its kind, its label and its state. `filter` narrows the list. |
| `ui_run` | Starts a command by name: `{"command": "line"}`. |
| `ui_type` | Answers what the running command asks, for example `{"text": "0,0"}`. With an `id` it fills that box. Enter is pressed unless `enter` is `false`. |
| `ui_press` | Clicks a control: `{"id": "..."}` with an id from `ui_list`. |
| `ui_screenshot` | A PNG of the whole window (`"window"`), the drawing or model view (`"view"`), or one panel or control by its id. The browser does not ask to share the screen. |

The picture is drawn from the page itself, so a few things can differ from what is on your screen: pictures from other web sites and some decorations may be missing.

Each of these calls is listed in {{ui:Activity}} with the others. A project rule that narrows what assistants may do also takes this permission away. In the lab: the switch reaches MarkupCraft in CadCraft Studio with a later Studio build, and Studio run with no display cannot be started with this permission.

## See also

- [Recipes for AI assistants](common:assistants-recipes): worked examples, each with the tools it calls.
