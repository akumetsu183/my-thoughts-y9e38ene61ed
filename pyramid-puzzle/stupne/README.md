# Step pyramid puzzle

50 parts built from flat shapes in sheet wood. Grid: 18 x 18 mm, one level = two 6 mm sheets.

| File | What it is |
| --- | --- |
| `index.html` | 3D view, assembly animation, self-build mode, file downloads |
| `design.js` | the parts, in assembly order, and the symbol paths |
| `common.js` | symbol placement, cutting and engraving file generation |
| `make.js` | `node make.js [thickness] [kerf] [gap]` |
| `cut-6mm.svg` | 9 sheets, 600 x 300 mm. Red = cut, green = light score, blue = labels only |
| `engrave-6mm.svg` | one true-size template per engraved face |

Checked in software (assembly order, cut outlines). Not yet built in wood: cut a few parts first and tune kerf and play.
