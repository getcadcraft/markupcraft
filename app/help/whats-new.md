---
title: What's new in 0.12.1
summary: A patch release to 0.12: a guided tour, menus that stay on screen, a full-screen crosshair, tear-off toolbars, the finished PRO-cad1 layout with a compact ribbon, a faster first paint and new Settings.
section: start
order: 5
keywords: whats new, what's new, 0.12.1, patch, release notes, changelog, changes, version, new features, guided tour, tour, start card, menus, crosshair, tear-off toolbars, pro-cad1, ribbon, compact ribbon, settings, tooltips, units, add-ons, problems panel, pen, stylus
---

This is what changed in MarkupCraft 0.12.1, a patch release to 0.12. It switches on a set of interface features that were finished but until now ran only in our test builds. Everything in 0.12 is still there: see What's new in 0.12 (earlier).

## In the lab build (0.16)
- **A library folder for My objects.** Keep your own objects as files in a folder you choose, with no sign-in; a shared or synced folder carries them to your other computers. See [Your own objects](topic:my-objects).
- **Several assistant calls at once.** A connected assistant can send up to 50 independent tool calls in one request; each is checked, answered and undone on its own. See [Assistants](topic:use-with-ai-assistants#several-calls-at-once-in-the-lab).
- **Starts faster.** In our test runs the lab build of MarkupCraft showed its drawing area a little sooner than 0.15. Words needed at start now come with the page.
- **Keys as a text file.** MarkupCraft: {{ui:Settings}} › {{ui:MarkupCraft}} › {{ui:Menus, keys and mouse}} has {{ui:Save keys as text}} and {{ui:Read keys from text}}: one `key = command` a line, refused lines named by number.
- **Charts and graphs in the Python notebook.** With the Python add-on, a table under a cell can be shown as a {{ui:Line}}, {{ui:Bar}}, {{ui:Scatter}} or {{ui:Pie}} chart, {{ui:Show as graph}} draws a code cell's steps and the names passed between them, and Ask cells can be answered by a model server on your own computer (the Your own AI key add-on).
- **Ask cells in the Python notebook.** With the Python add-on, an {{ui:Ask}} cell puts a question to your assistant and keeps the answer under it, with the project summary if you tick it, and {{ui:Insert project summary}} adds the units, counts and names of the open file as a text cell.
- **Sort your recent files.** {{ui:Sort}} under {{ui:Recent files}} on the start screen orders them by last use, by name either way, or oldest first. See [Get started](topic:getting-started).
- **Find a recent file.** {{ui:Find}} under {{ui:Recent files}} on the start screen narrows the list by name, folder or description, and looks through every file the list keeps, not only those shown. See [Get started](topic:getting-started).
- **Say what kind of report it is, and attach the log.** {{ui:Report a problem}} (in {{ui:About}}) has three choices above the text, {{ui:A problem}}, {{ui:An idea}} and {{ui:A question}}, and a box you tick: {{ui:Attach the activity log}} (with {{ui:See what is sent}}). It travels in one zip that only our staff see, kept 14 days; nothing is sent until {{ui:Send}}. The copy of the open file is not in this app yet.
- **Interface size: Automatic.** {{ui:Settings}} › {{ui:General}} › {{ui:Interface size}} has a new last entry, {{ui:Automatic}}: the bars, panels, dialogs and the touch toolbar take a size from the width of your display (90 % on a 13 inch laptop, 100 % on a 1920 monitor, 120 % from 2400 points, 130 % from 3200), a line under the list says which, and the size follows when you move the window to another screen. A size you chose before is never changed. Every app follows the choice.

- **Assistant suggestions you have not decided are kept** in this browser and offered again when you open the file: **Bring back** or **Discard**. A file never saved keeps none. See [Let it only suggest](topic:use-with-ai-assistants).
- **An assistant or script can work the window itself: list and press buttons, run commands, type answers and take a picture of the window.** It is off until you tick **Press buttons and take pictures of the window** under Assistants in Settings. See [Use MarkupCraft with an assistant](topic:use-with-ai-assistants).

## Fixed

- **Take the tour.** The start card's Take the tour button did nothing. It now opens the guided tour.

## Getting around

- **A guided tour.** "I'm new…" walks you through the app on your first session, from the start card.
- **Menus that stay on screen.** Menus and pop-up panels move back inside the window instead of running off an edge. When the toolbars leave the drawing too little room on a short or zoomed window, the app offers to tighten the layout (one row of tools, a folded ribbon, then icons only). Nothing changes without your Yes.
- **Tear-off toolbars.** In the classic layout, a toolbar's "…" pulls it into its own window.
- **A full-screen crosshair**, with its own switch in Settings.
- **Type anywhere.** In layouts with a docked command line (Duncan, Rhino), start typing with the pointer over the drawing and the letters land in the command line, with the matching commands listed above it.
- **Tooltips in two stages:** the tool's name and shortcut first, one line of description a moment later.
- **Units on import.** A file with no units set asks for its units once, and the answer is kept for that file.

## The finished PRO-cad1 layout

- Smaller typed fields, fonts and close, pin and menu marks in panels; one zoom, one inset and one text size for panels and menus.
- A panel's caret folds only its own section, and what you left open stays open next time.
- The ribbon gets ‹ › scroll buttons when its tools run past the edge, a group's close mark that shows when you point at the group, and shorter labels. With Settings › Toolbar buttons › Icons only, the whole ribbon gets compact.
- Menus, pop-ups and dialogs have drop shadows.
- Pick a layout for this app only or for every app. Toolbar rows (Wrap, 1 row, Automatic) work inside a layout's tool rows.
- The window paints faster at start: the layout's frame is drawn from the first bytes of the page and the app bar stays up while the layout loads.

## Settings

- The sections sit in a new order: Interface first, then Language and units, Input, Other; Input devices is under Input.
- Hardware specs shows the exact report the app would send before you share it.
- The view cube sits at the top or the bottom, the same in every app.
- One list of every "Don't show this again" and "Don't ask again", each with Show again.

## Add-ons and more

- The add-ons on your account load in every app when you are signed in, and an add-on can no longer start twice after a reload.
- An add-on that opens its own screen clears the start card.
- A new version of the Problems panel, one shared pen and stylus handler, About › Report a problem that can add the steps you took, the icon set on every button, and larger icons in the browser tab.

## In the 0.14 lab build

- Every app: Esc stops slow work, the same as the Stop button on the working card.
- Assistants can ask for a picture of a markup: the sheet around it with the redline.
