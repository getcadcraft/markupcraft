# Compare two revisions and cloud what changed

app: markupcraft
version: 0.13
status: ready
license: Apache-2.0

## What it does

Lays revision B and revision C of the same floor plan sheet over each other, shows the lines that changed (red on the old sheet, blue on the new one) and draws a revision cloud round each group of changes on the new sheet. In revision C the wall between Bedroom 2 and the bath moved, and a new element appeared at the top of the plan.

The two files are public samples, free to use: `cadcraft-sample-house-rev-B.pdf` and `cadcraft-sample-house-rev-C.pdf`.

## Run it

1. Open MarkupCraft (in the browser at https://getcadcraft.com/use/markupcraft, or in CadCraft Studio). If a green "New to MarkupCraft?" box shows, choose **No thanks**.
2. Choose **File**, then **Open PDFs…**, and pick both files together (`cadcraft-sample-house-rev-B.pdf` and `cadcraft-sample-house-rev-C.pdf`). The status bar says `Opened 2 files (8 sheets in the set).`
3. Open the **Compare** tab on the right. Under **Old sheet** pick `A-101 — CADCRAFT (cadcraft-sample-house-rev-B.pdf)`, under **New sheet** pick `A-101 — CADCRAFT (cadcraft-sample-house-rev-C.pdf)`, and choose **Compare**.
4. Choose **Changed lines** (instead of Picture overlay) and read the line under the buttons.
5. Choose **Cloud the changes**. If a box asks for your name, choose **Not now**.
6. Scroll the mouse wheel up over the plan to look at the clouds.

## What you should see

After step 4 the tab says:

```
Red: 708 pt of lines only on the old sheet. Blue: 1000 pt only on the new one.
```

After step 5 the status bar says `Clouded 2 changes.` One cloud is round the moved wall between Bedroom 2 and the bath (the old wall in red, the new one in blue, and the room sizes now read `9'-0" × 14'-8"` and `9'-10" × 14'-8"`), the other round the new element at the top of the plan. One **Ctrl+Z** takes both clouds away again.

![Changed lines clouded between two revisions in MarkupCraft 0.13](screenshot.png)
