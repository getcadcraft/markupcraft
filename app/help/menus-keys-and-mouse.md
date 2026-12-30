---
title: Menus, keys and mouse
summary: Pick MarkupCraft's own toolbar, a PDF review menu bar or a ribbon, give any tool your own key, move tools between menus, and set what the wheel and the mouse buttons do.
section: reference
order: 11
keywords: menu style, menus, menu bar, toolbar, ribbon, tabs, pdf review, keyboard shortcuts, hotkeys, keys, customize, remap, rebind, mouse, wheel, invert, zoom direction, middle button, right button, pan, export, import, switching, familiar
---

MarkupCraft's tools are the same whichever way you reach them. A **menu style** only decides where they sit on screen, what they are called there and which keys pick them. Choose one in {{ui:Settings}} ({{key:Mod+,}}) › {{ui:MarkupCraft}} › {{ui:Menus, keys and mouse}}; the change is immediate, and this browser remembers it.

## The three styles

| Style | What you get |
|---|---|
| {{ui:MarkupCraft}} | MarkupCraft's own toolbar (File, Edit, Select, Draw, Revise, Annotate, Measure) and its one-letter keys: {{key:V}} select, {{key:H}} pan, {{key:P}} pen, {{key:I}} highlighter, {{key:L}} line, {{key:A}} arrow, {{key:R}} rectangle, {{key:E}} ellipse, {{key:C}} cloud, {{key:K}} callout, {{key:T}} text, {{key:N}} note, {{key:S}} stamp, {{key:M}} length, {{key:Q}} area, {{key:U}} count. The start. |
| {{ui:PDF review}} | A menu bar ({{ui:File}}, {{ui:Edit}}, {{ui:View}}, {{ui:Document}}, {{ui:Markup}}, {{ui:Measure}}, {{ui:Review}}, {{ui:Window}}) over a row of review tools, with keys set out the way PDF review programs set theirs: {{key:V}} select, {{key:Shift+V}} pan, {{key:H}} highlighter, {{key:Q}} callout, {{key:N}} polygon, {{key:Shift+N}} polyline, {{key:Shift+T}} note, {{key:Shift+A}} arc, and the measurements on {{key:Alt+Shift}}: {{key:Alt+Shift+K}} calibrate, {{key:Alt+Shift+L}} length, {{key:Alt+Shift+G}} angle, {{key:Alt+Shift+A}} area, {{key:Alt+Shift+C}} count. {{key:Alt+L}} opens the markups list. The middle button pans; a right click does not. |
| {{ui:Ribbon}} | Tabs named for the work: {{ui:Mark up}} (select, draw, clouds, callouts, text, notes, stamps), {{ui:Measure}}, {{ui:Edit}}, {{ui:Review}} (the markups list and its exports, BCF issues, the punch list, field records, the tool chest, compare), {{ui:Pages}} and {{ui:View}}, with {{ui:File}} and quick buttons for open, save, undo and redo. The tools keep MarkupCraft's own one-letter keys. A button for a panel that is not open opens that panel first. |

Every style keeps the {{key:Mod}} keys: {{key:Mod+Z}}, {{key:Mod+Y}}, {{key:Mod+S}}, {{key:Mod+O}}, {{key:Mod+P}}, {{key:Mod+C}}, {{key:Mod+X}}, {{key:Mod+V}}, {{key:Mod+D}}, {{key:Mod+A}}, {{key:Mod+F}}, {{key:Mod+0}} fit page and {{key:Mod+9}} fit width; {{key:PageUp}} and {{key:PageDown}} change sheet.

:::tip
A key that belongs to MarkupCraft's own layout but not to the style you picked does nothing, and the status bar says where its tool went ("In PDF review, Callout is Q"). {{key:Delete}}, {{key:Esc}}, {{key:Enter}}, {{key:Tab}}, {{key:Space}} and the arrows always keep their meaning. While you type in a text box, callout or note, every key is the text's, and numbers typed while drawing still open the length box.
:::

## Make it your own

1. Pick the style closest to what you want, then click {{ui:Customize…}}.
2. On {{ui:Keys and menus}}, find a tool (the search box helps). {{ui:Add a key}} and press the key, or two keys in a row for a two-letter key. Click a key to take it off.
3. With the menu bar, {{ui:Where it sits}} moves the tool to another menu, or to {{ui:Keys only}}.
4. On {{ui:Mouse}}, set the wheel and the buttons that pan the sheet.
5. Give it a name and click {{ui:Save}}.

Saving a built-in style makes your own copy ("My PDF review"); the built-in one never changes. A key given to two tools is shown in red and has to be fixed before you can save.

## Mouse

- **Mouse wheel**: {{ui:Scroll up zooms in}} (the start) or {{ui:Scroll up zooms out}}, and how fast. A trackpad pinch always zooms the way your fingers move.
- **Pan the sheet with**: the middle button, the right button, or both. {{key:Space}} and drag, and the {{ui:Pan}} tool, always pan; the left button otherwise draws and selects, so ticking it changes nothing here.
- MarkupCraft has no 3D view, so the 3D buttons do nothing here.

## Take it with you

{{ui:Export}} saves the style in use as a small `.ccinput.json` file; {{ui:Import…}} adds one, from another computer or a colleague. An imported file can only point at MarkupCraft's own tools: anything else in it is left out and counted in the status bar. {{ui:Delete this style}} removes one of your own.

### As a plain list

In the lab build, {{ui:Save keys as text}} writes the keys of the style in use as a text file, one line each: `key = command`, for example `Ctrl+Shift+L = Line`. Lines that start with `#` or `;` are comments. Change or add lines, then {{ui:Read keys from text}} says what would be new, what would replace another key, what is the same and which lines are refused, with their line numbers; nothing changes until you press {{ui:Read them}}.

A command named in the file gets exactly the keys the file lists for it (three at most); commands the file does not name keep theirs. A command is matched by the name shown in {{ui:Customize…}} or by its identifier. Keys the browser keeps, such as `Ctrl+W`, are refused. Reading into a built-in style makes your own copy, and {{ui:Undo reading keys}} puts things back until you change the style again. A file holds up to 2,000 lines of 200 characters.

:::note
These settings stay in this browser. {{ui:Use this style in every app}} under the style cards makes every app open in its matching style: {{ui:PDF review}} goes with the other apps' menu-bar styles, {{ui:Ribbon}} with their ribbons, MarkupCraft's own toolbar with theirs. An app without a matching style keeps its own.
:::

:::tip
The interface styles in {{ui:Settings}} › {{ui:Global}} › {{ui:Interface style}} ({{ui:Ribbon and project browser}}, {{ui:Toolbox and info box}}) build their ribbon from the {{ui:Ribbon}} style's tabs and their toolbox from MarkupCraft's toolbar, so every tool runs the same way in them.
:::

Related: [Keyboard and mouse](topic:keyboard) · [MarkupCraft settings](topic:settings) · [Coming from other markup software](topic:coming-from)
