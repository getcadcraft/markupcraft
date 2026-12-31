---
title: What is not built yet
summary: What this build of MarkupCraft does not do yet, and what to do instead today.
section: trouble
order: 20
keywords: missing, roadmap, planned, limitation, not supported, coming, feature request, sessions, cloud, digital signature, web links
---

MarkupCraft is in development. This is what the current build does **not** do, so you can plan around it. It describes today's build, not promises.

## Working with other people

| Not built yet | Do this today |
|---|---|
| Cloud saving and sync between computers | Keep the PDFs with your project files. Cloud saving is not available yet. |
| Merging two people's copies of the markups inside the app | Mark up one set together in a TeamWork session: see [Review one plan set together with TeamWork](topic:work-live). Or divide the sheets between reviewers, or copy a few markups across with {{key:Mod+C}} and {{key:Mod+V}}. Outside the app, a version control program can merge two copies: see [Merge two people's edits of one PDF](topic:merge-markups). RFIs, submittals and daily logs do merge: see [Track RFIs, submittals and daily logs](topic:field-records). |
| Teams, notifications and cloud projects for RFIs and submittals | Pass the PDF on and use Merge to bring copies together. |
| RFIs, submittals and daily logs in a live session | Each person works on their own copy; bring the copies together with {{ui:Merge}}. |
| Merging two people's changes to different fields of one record | The copy changed last wins that record as a whole (its thread and attachment names are joined). Agree who edits which record. |
| Assistant tools for RFIs, submittals and daily logs | Work with them in the {{ui:Field}} tab. Assistants can work with markups: see [Use MarkupCraft with an AI assistant](topic:use-with-ai-assistants). |
| Editing or deleting a reply once sent | Undo right away, or add a correcting reply. |
| Changing who a markup is by | Set your name before you start. |

## Markups

| Not built yet | Do this today |
|---|---|
| Stamps with fill-in fields, certified digital signatures | Use a custom text stamp, which carries your name and the date, or a picture of your signature. |
| Attaching files other than photos (documents, videos) | Keep them alongside the PDF and refer to them in the comment. |
| Links to websites or to files that are not open | Write the address or file name in the comment. |
| Custom status sets | Use the four statuses, and the subject for anything more. |
| Editing comments that came with the file as read-only (text highlights, other programs' stamps) | Reply to them, or draw a MarkupCraft markup next to them. |
| Pressure-sensitive pen strokes | Set the line width. |

## The page's own content

| Not built yet | Do this today |
|---|---|
| Drawing new shapes straight into the page | Draw them as markups, then {{ui:Put into the page}}. See [Change the page's own content](topic:page-content). |
| Turning page objects to any angle | Move and resize them; turn the whole page with {{ui:Pages}}. |
| Changing a line of text's font or size, or text that flows over several lines | Change the words one line at a time; for new wording in another font, add a text markup. |
| Editing what is inside a scanned picture | Replace the picture, or mark it up. |
| Editing encrypted or signed PDFs | Ask for an unsigned, unprotected copy. Markups work on a signed PDF, but its signature is no longer valid in the marked-up copy. An encrypted PDF that opens can be marked up on screen, but the marked-up copy cannot be saved. |

## Measuring

| Not built yet | Do this today |
|---|---|
| Radius measurements | Draw an {{ui:Arc}} along it, or measure the {{ui:Length}} across and halve it. |
| Editing a cut-out's corners | Remove the cut-outs and draw them again. |
| Applying one scale to many sheets at once | Calibrate each sheet; picking a preset takes a few seconds per sheet. |
| Several scales on one sheet (viewports) | Calibrate to the drawing you measure most. Changing a sheet's scale re-measures everything on it, so write down detail values before you recalibrate for them. |
| Snapping to lines in the drawing | Zoom in before clicking, or type lengths and angles (see [Sketch to scale](topic:calibrate-and-measure#sketch-to-scale)). |
| A full takeoff with items, assemblies and prices | Use TakeoffCraft, the CadCraft family's takeoff app. |

## Sheets and files

| Not built yet | Do this today |
|---|---|
| Undoing a page change (rotate, move, insert, delete) | Close without saving and open the original PDF again. See [Print, and change the pages](topic:pages-and-printing). |
| Closing one file of a set | {{ui:Close}} closes the whole set; reopen the files you need. |
| Saving a set as a project to reopen in one step | Open the same PDFs again. |
| Printing to a chosen scale, or several sheets per paper | Use your browser's printer dialog, or print the saved copy from another PDF viewer. |

## Lists and exports

| Not built yet | Do this today |
|---|---|
| Placing imported BCF issues at their model position | Imported issues tied to no sheet are stacked at the top left: move them. |
| Importing tool sets from other markup programs | Rebuild the tools you need and save them to the chest; export it for the office. |

## Compare

| Not built yet | Do this today |
|---|---|
| Showing changed text set in a font with {{ui:Changed lines}} | Use the overlay and the slider. {{ui:List the changes}} names the words that appeared or disappeared on each sheet: see [List what changed between revisions](topic:what-changed-in-words). |
| Comparing scanned sheets by their lines | Use the picture overlay. |
| Lining up every pair automatically when comparing a whole set | Compare a shifted pair on its own and use {{ui:Align by two points}}. |

## Panels

| Not built yet | Do this today |
|---|---|
| Moving the status bar, or the tools of the {{ui:PDF review}} and {{ui:Ribbon}} menu styles, in the {{ui:CadCraft classic}} interface style | The side panels and MarkupCraft's own toolbar do move: their ⋯ menu has {{ui:Move to a new window}}. In an interface style such as {{ui:Duncan}} the tool rows and the status bar have that menu too. See [Arrange the panels](common:arrange-panels). |

## Platforms

- **Desktop:** MarkupCraft runs in the browser on Mac, Windows, Linux and iPad, and in CadCraft Studio, the desktop app with all eight apps in one install.
- MarkupCraft is in development. Labels and behavior may still change, and this help changes with them.
