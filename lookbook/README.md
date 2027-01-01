# Pot lookbook

5,001 openly licensed ceramics photos from 14 museums and Wikimedia Commons, for looking and learning. At `/admin/lookbook`, behind the admin login.

- `index.html` is the page. `site-storage.js` links its picks and collections to this site's database (same table and API as the sketchbook, names `lookpicks` and `looksets`).
- Photos and data are in `public/pot-lookbook`. Those files can be fetched without logging in. That is fine because every one is openly licensed, and search engines are told to skip them.
- New photos arrive as a new batch: add its files and one line in `batches.json`. Existing files never change.
- Each photo shows its licence and source. CC BY and CC BY-SA photos, and those from ColBase, need a credit if published. Check the source page before using any photo in the shop or marketing.
- `curated.json` holds the hand-picked collections: name, note, and the photos in order.
- **Like your sketches** in Collections compares each sketchbook idea's picked (or latest) sketch with every outline. **Open in sketchbook** sends a pot the other way.
- In each record: `p` is the outline (40 half-widths, foot to rim, as a share of the height), `al` is where it sits in the photo (centre, rim, foot, as shares of its width and height), `hp` are handles and spouts, and `hs` is the side the handle is on.
- January 2027 check of 200 random records: museum facts held up, but labels did not always. Corrected across all photos: 277 titles, 196 forms and about 230 surface labels. Labels are still partly automatic, so expect some mistakes.
