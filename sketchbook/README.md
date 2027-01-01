# Pot sketchbook

A drawing tool for pots: profile, handle, glaze, shrinkage, volume, 3D, blueprint and table setting. It is one web page, `index.html`.

## Where it runs
- **leepottery.com.au/admin/sketchbook**: the working copy. Behind the admin login; sketches and photos are in the site's database.
- **The Claude artifact "Pot sketchbook"**: where changes are tried first. It has its own separate sketches.
- **`dist/offline.html`**: one file for any browser, no account or internet. Keeps its own sketches in that browser.

Move work between them with **Export > Backup and restore**.

## Change it
1. Edit `index.html` (or `site-storage.js`, which links it to the site's database).
2. Run `python3 build.py` to remake `dist/`. Commit the result: the site serves `dist/site.html`.
3. Run `pytest sketchbook/tests` (needs `pip install pytest playwright` and `playwright install chromium`).
4. Write what changed in `CHANGELOG.md`.

Do not publish if a test fails. Never change what an existing saved field means: add a new field, or raise `FORMAT` and convert the old one in `cleanDesign`.

This repository is public, so never commit a backup file: it holds unreleased designs and photos.

## If Claude is gone
Any web developer, or another AI, can pick this up. It is plain HTML, CSS and JavaScript, with one library (three.js r147, MIT licence) kept in `vendor/`. Storage goes through three optional services (`db`, `assets`, `downloads`) set up in `connect()`. Without them the page uses the browser's own storage.

## What is here
- `index.html` the app; `site-storage.js` its link to this site's database; `build.py` makes `dist/`
- `tests/` automatic checks; `examples/golden.json` seven basic forms with their known measurements
- `docs/DATA-FORMAT.md` what a saved pot means, field by field
- In the site: `src/app/admin/sketchbook`, `src/app/api/admin/sketchbook`, `src/lib/sketchbook.ts`
