---
title: BCF basics
summary: What a BCF export from MarkupCraft contains, how to use it with BIM coordination tools, and its limits.
section: reference
order: 50
keywords: bcf, bcfzip, bim collaboration format, issues, coordination, clash, topics, viewpoint, snapshot, openbim, buildingsmart, export issues
---

BCF (BIM Collaboration Format) is an open file format for passing issues between BIM tools. Many model coordination and authoring programs can import a `.bcfzip` file as a list of issues. MarkupCraft writes **BCF 2.1**.

## Make one

1. Open the {{ui:Markups}} tab.
2. Filter the list to what you want to send, for example {{ui:Status}} "Open". Only the listed markups are exported.
3. Choose {{ui:BCF}}.
4. Wait while it makes a snapshot of each markup ("Making snapshots for BCF (5 of 20)…").

Result: "<name> markups.bcfzip" downloads, and the status bar says how many topics it holds and the file size.

## What is in it

Each markup becomes one **topic**:

| Topic field | Filled with |
|---|---|
| Title | Punch number, subject and sheet, for example "#4 Cloud on A-101 — Floor plan" |
| Type | The markup kind (Cloud, Callout, Length…) |
| Status | Open, Accepted, Rejected or Completed |
| Labels | The markup kind and the sheet |
| Author and dates | The markup's author, created and modified dates |
| Assigned to, due date | From its punch item, when it has one |
| Description | Its text or stamp wording, measured value, comment, and the sheet and file |
| Comments | One per reply, with author and date |
| Snapshot | A picture of the markup on its part of the sheet |
| Viewpoint | A top-down view of the markup's place on the sheet |

Exporting the same markup again gives the same topic ID, so a tool that imports BCF can recognize it as the same issue. A note made from another tool's issue goes back under the topic and comment IDs it came with, so that tool knows it again (unless the topic ID belongs to a field record of the set, or another note in the same export already sends it).

## What comes back in when you import

{{ui:Import BCF}} reads BCF 2.0, 2.1 and 3.0 files (checked on the 19 official buildingSMART 3.0 test files: every topic read, and the comments of the three that have text). For a topic that is one of yours (same topic ID) it adds the new comments as replies and takes the new status. Any other topic becomes a note on the sheet its label or file name names, else on the open sheet, with its title, description, assignee and due date as the note's text and its comments as replies.

Such a note keeps the topic's ID, in the saved PDF too. Move it where it belongs on its sheet: the next import of that topic adds its new comments and status to the same note instead of making another. A copy of the note (copy and paste, cut and paste, duplicate, copy to other sheets) is a new issue of its own, so a note you take to another sheet by cut and paste is a new issue there. A slip-sheet takes the ID to the new sheet with the note.

| In the BCF topic | In MarkupCraft |
|---|---|
| Title, description, assignee, due date | The note's text |
| Comments with text | Replies |
| Status Open, Accepted, Rejected, Completed (Closed, Resolved, Done count as Completed) | The markup's status |
| Author and creation date | The note's author and date |
| Camera position | A place on the sheet, only for a topic tied to a sheet by label or file name |
| Model selection, hidden parts, clipping planes, snapshots | Not kept: a sheet has no model to show them in |

## Limits to know

- **A sheet is not a model.** The viewpoint points at the markup's position on the paper, measured in meters of paper. It does not take a BIM tool to a place in the model. Use the snapshot and the sheet name to find the spot.
- **Statuses and types are MarkupCraft's own** (Open, Accepted, Rejected, Completed; Cloud, Callout…). The file declares them, as BCF allows, but a tool with fixed lists of its own may map or ignore them.
- **Importing brings comments, not model views.** {{ui:Import BCF}} adds replies and statuses to the markups you exported and to the notes it made from BCF issues, and makes notes of other issues; it cannot show a model camera. A note imported by an earlier version of MarkupCraft has no stored ID, so its issue comes in once more. See [Markups list and export](topic:markups-list-and-export#import-bcf).
- **An issue you send back keeps its IDs, not its wording.** Its title, type, labels, description, assignee and due date are written from the note and its punch item, as for any markup, so a tool that updates its issue from your file may replace its own with them. Its status goes back as one of MarkupCraft's four: a status MarkupCraft does not know, such as In Progress, makes an Open note and goes back as Open, and Closed or Resolved goes back as Completed.
- **Notes that do not print are not exported.** If you turn an imported note into a show and hide note or a private note, or leave it on the pasteboard, exports leave it out; an import of its issue still goes to it.
- Sending markups back as a PDF is often simpler for drawing reviews. BCF is for getting drawing comments into a model coordination workflow.
