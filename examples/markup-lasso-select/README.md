# Select markups with a lasso

app: markupcraft
version: 0.13
status: ready
license: Apache-2.0

## What it does

Selects several markups at once by drawing a loop around them, with the Lasso choice of Select (new in 0.13), and reads how many were picked. The sheet has four markups; the loop takes three of them and leaves one out.

The file is a public sample, free to use: `markupcraft-markups-that-act.pdf` (four sheets of a small house, with markups on the first).

## Run it

1. Open MarkupCraft (in the browser at https://getcadcraft.com/use/markupcraft, or in CadCraft Studio). If a green "New to MarkupCraft?" box shows, choose **No thanks**.
2. Choose **File**, then **Open PDFs…**, and pick `markupcraft-markups-that-act.pdf`. Sheet A-101 opens with four markups on it: a yellow note at the upper left, a small green dot at the upper right, a red cloud with a note in the plan, and a red cloud with a note at the bottom of the sheet.
3. On the **Mark up** tab click the small arrow beside **Select** and choose **Select with a lasso**.
4. Press the mouse button on an empty spot left of the upper-left note and, holding it down, draw a loop that takes in the upper-left note, the green dot and the red cloud in the plan, but not the cloud at the bottom. An L-shaped loop works: along the top, down the right side of the plan cloud, back along its left side, then to the left edge. Close the loop where you started and let go.
5. Read the status bar.

## What you should see

The three markups inside the loop show selection handles, the cloud at the bottom does not, and the status bar says:

```
Selected 3 markups.
```

The Properties panel lists what the selection holds (`Cloud, Note.`). Pressing **Ctrl+A** instead selects all four: `Selected 4 markups on this sheet.`

![Three markups selected with a lasso in MarkupCraft 0.13](screenshot.png)
