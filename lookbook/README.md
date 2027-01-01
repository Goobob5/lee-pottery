# Pot lookbook

4,216 openly licensed ceramics photos from 14 museums and Wikimedia Commons, for looking and learning. At `/admin/lookbook`, behind the admin login.

- `index.html` is the page. `site-storage.js` links its picks and collections to this site's database (same table and API as the sketchbook, names `lookpicks` and `looksets`).
- Photos and data are in `public/pot-lookbook`. Those files can be fetched without logging in. That is fine because every one is openly licensed, and search engines are told to skip them.
- New photos arrive as a new batch: add its files and one line in `batches.json`. Existing files never change.
- Each photo shows its licence and source. CC BY and CC BY-SA photos, and those from ColBase, need a credit if published. Check the source page before using any photo in the shop or marketing.
