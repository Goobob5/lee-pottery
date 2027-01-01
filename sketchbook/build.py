"""Run after every change to index.html:  python3 build.py
   dist/offline.html  one file that runs with no account and no internet
   dist/site.html     the page served at leepottery.com.au/admin/sketchbook"""
import pathlib, re
here = pathlib.Path(__file__).parent; out = here / "dist"; out.mkdir(exist_ok=True)
page = (here / "index.html").read_text(encoding="utf-8")
lib = (here / "vendor/three.min.js").read_text(encoding="utf-8").replace("</script", "<\\/script")
tag = re.search(r'<script src="https://cdn\.jsdelivr\.net/npm/three@[^"]+"></script>', page)
assert tag, "the three.js script tag has changed: update build.py"
page = page.replace(tag.group(0), "<script>" + lib + "</script>")
(out / "offline.html").write_text(page, encoding="utf-8")

assert page.count("'/_blob/'") == 3, "the photo address is used in a new place: check it still gets swapped"
head = """</title>
<link rel="manifest" href="/sketchbook/manifest.webmanifest">
<link rel="icon" href="/sketchbook/icon-192.png"><link rel="apple-touch-icon" href="/sketchbook/icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="#1c338f"><meta name="robots" content="noindex">"""
site = page.replace("</title>", head, 1).replace("'/_blob/'", "'/api/admin/sketchbook/photo/'")
at = site.rindex("<script>")
site = site[:at] + "<script>" + (here / "site-storage.js").read_text(encoding="utf-8") + "</script>\n" + site[at:]
(out / "site.html").write_text(site, encoding="utf-8")
print("built", round(len(site) / 1e6, 2), "MB")
