# What a backup file holds

Plain JSON. All lengths are millimetres at **fired** size unless stated.

    { app, format: 1, saved, ideas: {id: idea}, designs: {id: design}, photos: {key: "data:image/..."} }

Older backups with only `ideas` and `designs` still load.

**idea**: `id, name, note, at` (`at` is the last change, in milliseconds since 1970).

**design**

| Field | Meaning |
|---|---|
| `id, idea, parent` | itself, the idea it belongs to, the sketch it branched from |
| `name, status, at` | status is `live`, `parked` or `chosen` (picked) |
| `nodes` | the outside profile, foot to rim: `x` distance from the centre line, `y` height, `c` 1 for a sharp corner. Smooth curve between points |
| `wall, wallRim, wallFoot, floor` | thickness at the middle, rim, foot, and base |
| `shrink` | percent lost from wet to fired. Throwing size = fired / (1 - shrink/100) |
| `cham, rim` | foot chamfer; lip style `k` and its size `v` |
| `fill` | how full, as a share of the height to the brim |
| `clay, spout` | clay key; pouring lip size |
| `handle` | `on`; `top, bot` attachment heights as a share of the pot's height; `pts` points out from the wall; `w, w2` width and `t, t2` thickness at top and bottom; `n` how many; `fuse` join size; `flow` smoothing |
| `glaze` | `a` main, `b` second, `dip` and `foot` line heights (share), `line` 0 neat to 2 messy, `inn` inside, `custom` colour, `match` colours from a photo |
| `tb` | place on the table or shelf |
| `photo` | `key` into `photos`, plus where the rim and foot sit in the picture |

Volume is the inside profile spun around the centre line. Clay weight is the wall's volume times an assumed density.

**ref** (on a design, optional): `id, t`, the lookbook pot it started from.

**tiles** (in backups, and in `meta/tiles`): fired test tiles for each clay key, as `{w, f, at}`: wet length, fired length, when added. Shrinkage is the mean of `1 - f/w`.
