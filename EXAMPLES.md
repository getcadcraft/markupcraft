# MarkupCraft examples

Small things you can run in MarkupCraft in a minute, then read and change. Each one is a folder in [`examples/`](examples/) with the file to open or load, the steps, and what you should see when it works.

| [![Set a sheet's scale and measure a length, in MarkupCraft](examples/markup-measure-a-length/screenshot.png)](examples/markup-measure-a-length/) | [![Compare two revisions and cloud what changed, in MarkupCraft](examples/markup-compare-revisions/screenshot.png)](examples/markup-compare-revisions/) | [![Select markups with a lasso, in MarkupCraft](examples/markup-lasso-select/screenshot.png)](examples/markup-lasso-select/) |
|---|---|---|
| **[Set a sheet's scale and measure a length](examples/markup-measure-a-length/)** | **[Compare two revisions and cloud what changed](examples/markup-compare-revisions/)** | **[Select markups with a lasso](examples/markup-lasso-select/)** |

## Run one now

Nothing to install: MarkupCraft runs in the browser, and your files stay on your computer. This is **[Set a sheet's scale and measure a length](examples/markup-measure-a-length/)**.

1. Open MarkupCraft (in the browser at https://getcadcraft.com/use/markupcraft, or in CadCraft Studio). If a green "New to MarkupCraft?" box shows, choose **No thanks**.
2. Choose **File**, then **Open PDFs…**, and pick [`markupcraft-markups-that-act.pdf`](examples/markup-measure-a-length/markupcraft-markups-that-act.pdf). The first sheet, A-101, shows the floor plan.
3. Click **Not calibrated** in the status bar below the sheet. In the "Sheet scale" box pick `1/4" = 1'-0"` (the scale printed in the title block) and choose **Set scale**.
4. Scroll the mouse wheel up over the plan until the whole plan fills the sheet area (about 74%).
5. On the **Measure** tab choose **Length**. Click the left end of the printed `40'-0"` dimension line, then its right end. Click a little below the printed line, in the empty space, so the new measurement does not sit on top of it. If a box asks for your name, choose **Not now** and click the left end again.
6. Read the value in **Properties** (Length) and in the status bar.

The status bar says `Scale set: 1/4" = 1'-0". Choose Length (M) to measure.` after step 3, and after step 5:

```
Length: 40'-0 3/16" (1/4" = 1'-0").
```

Properties shows `Length 40'-0 3/16"`. Your value can differ by an inch or so, depending on exactly where you click. The sheet's own dimension reads `40'-0"`.

## The examples

| Example | What it shows |
|---|---|
| [Set a sheet's scale and measure a length](examples/markup-measure-a-length/) | Sets the scale of a floor plan sheet from the list of scales, then measures the building's overall length with the Length tool and reads the value. |
| [Compare two revisions and cloud what changed](examples/markup-compare-revisions/) | Lays revision B and revision C of the same floor plan sheet over each other, shows the lines that changed (red on the old sheet, blue on the new one) and draws a revision cloud round each group of changes on the new sheet. |
| [Select markups with a lasso](examples/markup-lasso-select/) | Selects several markups at once by drawing a loop around them, with the Lasso choice of Select (new in 0.13), and reads how many were picked. |

Every example was run on MarkupCraft 0.13 in the browser, and its page quotes what the app showed.

## More, outside this repository

The [examples repository](https://github.com/getcadcraft/examples) holds the examples of all eight apps, with recipes for the command line and for your own AI assistant.

## Add your own

An example is a folder with a `README.md` (what it does, how to run it, what you should see), the file to open or load and a `screenshot.png`. Open a pull request, or send it to us at [getcadcraft.com/suggest](https://getcadcraft.com/suggest). Examples here are Apache-2.0, like the rest of the repository.
