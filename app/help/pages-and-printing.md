---
title: Print, and change the pages of a PDF
summary: Print sheets with their markups, and rotate, move, insert, replace, delete or extract pages of an open PDF.
section: tasks
order: 125
keywords: print, printer, paper, pages, page, rotate, turn, reorder, move page, insert, replace page, swap page, revised sheet, add page, blank page, delete page, remove page, extract, split, page operations
---

The {{ui:Pages}} menu in the {{ui:File}} group works on the PDF that the open sheet belongs to. Your PDF on this computer is never changed: the changes are part of the copy you save.

## Print

1. Press {{key:Mod+P}}, or choose {{ui:Pages}}, then {{ui:Print…}}.
2. When more than one sheet is open, pick what to print: {{ui:This sheet}}, every page of this file, the whole set, or the pages you type (such as `1-3, 5`).
3. Choose {{ui:Print}}. Your browser's printer dialog opens: pick the printer, the paper and the scale there.

The markups print as they look on the sheet: they are drawn into the pages of the copy that goes to the printer. Comments other programs made print the way their PDF says.

:::safari firefox
If your browser cannot print from inside the page, the sheets open as a PDF in a new tab. Print from there.
:::

## Turn a page

Choose {{ui:Pages}}, then {{ui:Rotate page clockwise}} or {{ui:Rotate page counterclockwise}}. The open sheet turns a quarter turn. Its markups stay where they were on the drawing, and text you typed turns with the page so it still reads upright.

Text boxes, callouts, stamps and pictures keep their shape when they turn, and move in if they would run over the edge of the page. Boxes that were close together can then lie over one another: drag them apart. Turn the page back and they are where you placed them, unless you moved them in between. One that has no room on the turned page, such as a text box longer than the page is now wide, stays as it was on the drawing and reads sideways.

## Move a page

Choose {{ui:Pages}}, then {{ui:Move page earlier}} or {{ui:Move page later}}. The open sheet swaps places with its neighbor in its own PDF. Its markups, its scale and its sheet number go with it.

## Insert pages

- {{ui:Insert pages from a PDF…}} puts every page of another PDF after the open sheet.
- {{ui:Insert a blank page}} adds an empty page of the same size after the open sheet, for sketches and notes. In a set made with {{ui:New}}, it has the set's grid too.
- In a set made with {{ui:New}}, {{ui:Add a blank page}} under the {{ui:Sheets}} list adds one more page like the others at the end. See [Start with blank pages](topic:open-a-plan-set#start-with-blank-pages).

Inserted pages get their page number as their label until you rename them. See [Rename a sheet](topic:open-a-plan-set#rename-a-sheet).

## Replace pages from another PDF

Use this when a revised sheet comes in and the page it replaces already carries your markups.

1. Right-click the page's thumbnail in the {{ui:Sheets}} list and choose {{ui:Replace page from a PDF…}}. The same command is in {{ui:Pages}} (choose {{ui:Replace pages from a PDF…}}) and on the {{ui:Pages}} tab of the ribbon.
2. Choose the other PDF.
3. In the window that opens, click the pages of that PDF that take the place of this one: one page, several (Shift+click for a run, Ctrl+click to add or remove one), or {{ui:All pages}}. You can also type them, such as `2` or `1-3, 5`.
4. Leave {{ui:Keep the markups of the replaced page on the new page}} on or off, then choose {{ui:Replace}}.

One page goes out and the pages you chose come in at its place. To replace a run of pages, Ctrl+click or Shift+click several thumbnails first, then right-click one of them. When you choose as many new pages as old ones, each new page takes the place of the page it replaces, with that page's markups, scale and sheet number. With a different number, the first replaced page's markups, scale and sheet number go to the first new page, and the other replaced pages go with their markups.

- **Markups.** They stay on the new page when its size and turn match the old one, so they sit on the same spots of the drawing. The box starts on in that case. When the sizes differ it starts off and says so; you can turn it on, but the markups may not line up.
- **Scale.** The page's scale carries over only when the new page is the same size.
- **Sheet numbers, bookmarks and links.** The replaced page's sheet number goes to the new page, and bookmarks, links and named destinations that jumped to it now jump to the new page.
- **Undo.** {{key:Mod+Z}} puts the replaced pages back in one step, and redo replaces them again. MarkupCraft keeps both versions of the file in memory for that, so with a very large PDF close the file or save first if memory is short. Steps from before the replace cannot be reached.
- **Big PDFs.** The page pictures in the window draw as you scroll, so a PDF of hundreds of pages opens at once.

The pages you choose are copied into this file. The other PDF on your computer is not changed.

## Delete pages

1. Choose {{ui:Pages}}, then {{ui:Delete pages…}}.
2. Type the page numbers of this PDF, such as `3` or `2-4`. A range needs both its first and its last page. The open sheet's page is filled in; what you type replaces it.
3. Choose {{ui:Delete pages}}. If those pages hold markups, MarkupCraft says how many and asks again.

A PDF keeps at least one page. To drop a whole file, close the set and open the files you still need.

## Extract pages

Choose {{ui:Pages}}, then {{ui:Extract pages…}}, and type the pages. They download as a new PDF named "<file> (pages 1-3).pdf", with their markups as comments you can keep editing. The open file stays as it is.

## Good to know

- **Undo stops at a page change.** {{key:Mod+Z}} undoes markups drawn after it, but not the page change itself or anything before it. The exception is replacing pages, which is one undo step (see above). Close without saving to start over from your original PDF.
- When you type pages to print, extract or replace, a range can leave out one end: `4-` is page 4 to the last page, and `-3` is the first three pages. {{ui:Delete pages…}} asks for both ends. A range may have spaces round its dash: `2 - 4` is `2-4`.
- Page numbers count the pages of one PDF, not the whole set. Moving a page keeps it inside its own file.
- The changed pages are unsaved work: {{ui:Save}} downloads the reorganized copy, and leaving asks first.
- If something in the file is changed while its pages are still being changed (by you, or by someone else in a shared session), the pages stay as they were and a message says so. Nothing is lost: do it again.
