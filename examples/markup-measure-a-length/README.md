# Set a sheet's scale and measure a length

app: markupcraft
version: 0.13
status: ready
license: Apache-2.0

## What it does

Sets the scale of a floor plan sheet from the list of scales, then measures the building's overall length with the Length tool and reads the value. The sheet prints its own 40'-0" dimension, so you can check the measured number against it.

The file is a public sample, free to use: `markupcraft-markups-that-act.pdf` (four sheets of a small house).

## Run it

1. Open MarkupCraft (in the browser at https://getcadcraft.com/use/markupcraft, or in CadCraft Studio). If a green "New to MarkupCraft?" box shows, choose **No thanks**.
2. Choose **File**, then **Open PDFs…**, and pick `markupcraft-markups-that-act.pdf`. The first sheet, A-101, shows the floor plan.
3. Click **Not calibrated** in the status bar below the sheet. In the "Sheet scale" box pick `1/4" = 1'-0"` (the scale printed in the title block) and choose **Set scale**.
4. Scroll the mouse wheel up over the plan until the whole plan fills the sheet area (about 74%).
5. On the **Measure** tab choose **Length**. Click the left end of the printed `40'-0"` dimension line, then its right end. Click a little below the printed line, in the empty space, so the new measurement does not sit on top of it. If a box asks for your name, choose **Not now** and click the left end again.
6. Read the value in **Properties** (Length) and in the status bar.

## What you should see

The status bar says `Scale set: 1/4" = 1'-0". Choose Length (M) to measure.` after step 3, and after step 5:

```
Length: 40'-0 3/16" (1/4" = 1'-0").
```

Properties shows `Length 40'-0 3/16"`. Your value can differ by an inch or so, depending on exactly where you click. The sheet's own dimension reads `40'-0"`.

![A measured length on a floor plan in MarkupCraft 0.13](screenshot.png)
