"""Checks that the sketchbook still does its job. Run after every change:  pytest tests
   The browser talks to a small stand-in for Claude's storage, so no account is needed."""
import json, math, pathlib, struct, base64, collections
import pytest
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).parent.parent
PAGE, LIB = (ROOT / "index.html").read_text(encoding="utf-8"), (ROOT / "vendor/three.min.js").read_text(encoding="utf-8")
GOLDEN = json.loads((ROOT / "examples/golden.json").read_text())
STORE = """
const st=Object.assign({ideas:{},designs:{},history:{},historydata:{},meta:{}},SEED),subs=[];window.__st=st;window.__up={};
const cp=v=>JSON.parse(JSON.stringify(v)),snap=c=>({metadata:{fromCache:false},docs:Object.entries(st[c]).map(([id,v])=>({id,exists:true,data:()=>Object.freeze(cp(v))}))});
window.__fire=c=>subs.filter(s=>s[0]===c).forEach(s=>s[1](snap(c)));
const db={collection:c=>({get:async()=>snap(c),onSnapshot:f=>{subs.push([c,f]);setTimeout(()=>f(snap(c)),60)}}),doc:p=>{const[c,i]=p.split('/');return{get:async()=>({exists:!!st[c][i],data:()=>cp(st[c][i])}),set:async v=>{st[c][i]=cp(v);setTimeout(()=>__fire(c),10)},delete:async()=>{delete st[c][i];setTimeout(()=>__fire(c),10)}}}};
window.__saved=[];
window.claude={use:async n=>n==='db'?db:n==='downloads'?{save:async f=>{__saved.push({name:f.filename,text:typeof f.data==='string'?f.data:''});return{status:'saved'}}}:n==='assets'?{upload:async b=>{const id='up'+Object.keys(__up).length;__up[id]=b.size;return{id,url:'/_blob/'+id}}}:null};"""

@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader"]); yield b; b.close()

@pytest.fixture
def open_page(browser):
    made = []
    def go(seed=None, claude=True, local=None):
        c = browser.new_context(viewport={"width": 1180, "height": 820}, accept_downloads=True); errs = []
        if claude: c.add_init_script(STORE.replace("SEED", json.dumps(seed or {})))
        if local: c.add_init_script("if(!localStorage.getItem('pots1'))localStorage.setItem('pots1'," + json.dumps(json.dumps(local)) + ")")
        pg = c.new_page(); pg.on("pageerror", lambda e: errs.append(e.stack or str(e)))
        pg.route("**/*", lambda r: r.fulfill(body=LIB, content_type="text/javascript") if "three.min" in r.request.url else r.fulfill(body=PAGE, content_type="text/html") if r.request.url.startswith("https://pots.test/?") else r.fulfill(status=404))
        pg.goto("https://pots.test/?test"); pg.wait_for_function("window.__t"); pg.wait_for_timeout(700); made.append((c, errs)); return pg
    yield go
    for c, errs in made: c.close()
    assert not [e for _, x in made for e in x], "script errors on the page"

counts = "[Object.keys(__t.S.ideas).length,Object.keys(__t.S.designs).length]"
golden_seed = lambda: json.loads(json.dumps({"ideas": GOLDEN["ideas"], "designs": GOLDEN["designs"]}))
def mesh(pg, k=1):
    raw = base64.b64decode(pg.evaluate("k=>{const u=new Uint8Array(__t.stl(__t.D(),k));let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)}", k))
    E, V = collections.Counter(), 0
    for i in range(struct.unpack("<I", raw[80:84])[0]):
        f = struct.unpack("<12f", raw[84 + i*50:132 + i*50]); a, b, c = [tuple(round(x, 2) for x in f[j:j+3]) for j in (3, 6, 9)]
        V += (a[0]*(b[1]*c[2]-b[2]*c[1]) - a[1]*(b[0]*c[2]-b[2]*c[0]) + a[2]*(b[0]*c[1]-b[1]*c[0])) / 6
        for q in ((a, b), (b, c), (c, a)):
            if q[0] != q[1]: E[q] += 1
    return sum(1 for (x, y), n in E.items() if E.get((y, x), 0) != n), V / 1000

# --- the numbers -------------------------------------------------------------
def test_a_plain_cylinder_holds_what_geometry_says(open_page):
    pg = open_page(); pg.evaluate("""()=>{const d=__t.D();d.nodes=[{x:50,y:0,c:0},{x:50,y:100,c:0},{x:50,y:200,c:0}];d.wall=5;d.floor=6;d.fill=0;d.handle.on=0;d.shrink=10}""")
    s = pg.evaluate("(s=>({h:s.h,w:s.w,brim:s.brim,g:s.g,k:s.k}))(__t.stats(__t.D()))")
    assert s["h"] == pytest.approx(200, abs=.01) and s["w"] == pytest.approx(100, abs=.01)
    assert s["brim"] == pytest.approx(math.pi * 4.5**2 * 19.4, rel=.005)
    assert s["k"] == pytest.approx(1 / .9)  # 10% shrinkage means throwing 11.1% bigger, not 10%

@pytest.mark.parametrize("id", list(GOLDEN["expect"]))
def test_known_pots_still_measure_the_same(open_page, id):
    pg = open_page(golden_seed()); pg.evaluate("id=>{__t.S.cur=id}", id)
    got = pg.evaluate("(s=>({h:s.h,w:s.w,rim:s.rim,foot:s.foot,brim:s.brim,g:s.g}))(__t.stats(__t.D()))")
    for k, v in GOLDEN["expect"][id].items(): assert got[k] == pytest.approx(v, rel=.005), k

def test_scaling_up_keeps_every_proportion(open_page):
    pg = open_page(golden_seed()); r = pg.evaluate("()=>{const d=Object.values(__t.S.designs).find(d=>d.handle.on),a=__t.stats(d),b=__t.stats(__t.rescale(d,1.5,1.5));return[b.h/a.h,b.w/a.w,b.brim/a.brim]}")
    assert r[0] == pytest.approx(1.5, rel=.002) and r[1] == pytest.approx(1.5, rel=.005) and r[2] == pytest.approx(1.5**3, rel=.01)

@pytest.mark.parametrize("id", list(GOLDEN["expect"]))
def test_3d_models_are_sealed_and_the_right_way_out(open_page, id):
    pg = open_page(golden_seed()); pg.evaluate("id=>{__t.S.cur=id}", id); holes, v1 = mesh(pg); _, v2 = mesh(pg, 2)
    assert holes == 0 and v1 > 0 and v2 == pytest.approx(8 * v1, rel=.01)

# --- keeping work ------------------------------------------------------------
def test_backup_then_restore_on_an_empty_copy(open_page):
    seed = golden_seed(); pg = open_page(seed); pg.click("#fileBtn"); pg.click("#vaultBtn"); pg.click("#vGo"); pg.wait_for_timeout(500)
    saved = pg.evaluate("__saved[0]"); j = json.loads(saved["text"]); assert j["app"] == "pot-sketchbook" and len(j["designs"]) == len(seed["designs"])
    fresh = open_page(); fresh.set_input_files("#vPick", {"name": "b.json", "mimeType": "application/json", "buffer": saved["text"].encode()}); fresh.wait_for_timeout(1500)
    assert fresh.evaluate(counts) == [len(seed["ideas"]), len(seed["designs"])]
    strip = "o=>JSON.stringify(Object.values(o).sort((a,b)=>a.id<b.id?-1:1).map(d=>({...d,at:0})))"
    assert fresh.evaluate(f"({strip})(__t.S.designs)") == pg.evaluate(f"({strip})(__t.S.designs)") and len(fresh.evaluate("Object.keys(__st.designs)")) == len(seed["designs"])

def test_photos_travel_with_the_backup(open_page):
    px = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
    j = golden_seed(); d = next(iter(j["designs"].values())); d["photo"] = {"key": "k1", "id": "gone", "ax": .5, "rim": .1, "foot": .9, "mm": 100, "r": [.3] * 48}
    pg = open_page(); pg.set_input_files("#vPick", {"name": "b.json", "mimeType": "application/json", "buffer": json.dumps({**j, "format": 1, "photos": {"k1": px}}).encode()}); pg.wait_for_timeout(1800)
    assert pg.evaluate("Object.keys(__up).length") == 1, "the photo is stored again on this copy's server"
    again = pg.evaluate("__t.fullBackup()"); assert json.loads(again["text"])["photos"]["k1"] == px and again["miss"] == []

def test_restoring_never_overwrites_newer_work_or_deletes(open_page):
    seed = golden_seed(); ids = list(seed["designs"]); old = json.loads(json.dumps(seed)); old["designs"].pop(ids[0]); old["designs"][ids[1]].update(name="stale", at=1); seed["designs"][ids[1]]["at"] = 99
    pg = open_page(seed); pg.set_input_files("#vPick", {"name": "b.json", "mimeType": "application/json", "buffer": json.dumps(old).encode()}); pg.wait_for_timeout(800)
    assert pg.evaluate(counts)[1] == len(ids) and pg.evaluate("i=>__t.S.designs[i].name", ids[1]) != "stale"

def test_yesterdays_version_brings_back_a_scrapped_pot(open_page):
    seed = golden_seed(); j = json.dumps(seed); seed["history"] = {"2026-12-31": {"day": "2026-12-31", "at": 1, "parts": 1, "len": len(j), "designs": len(seed["designs"]), "ideas": len(seed["ideas"])}}; seed["historydata"] = {"2026-12-31-0": {"json": j}}
    kept = len(seed["designs"]); seed["designs"].pop("bottle"); pg = open_page(seed); assert pg.evaluate(counts)[1] == kept - 1
    pg.click("#fileBtn"); pg.click("#vaultBtn"); pg.locator('.vd[data-d="2026-12-31"] [data-h=add]').click(); pg.wait_for_timeout(1200); assert pg.evaluate(counts)[1] == kept == len(pg.evaluate("Object.keys(__st.designs)"))

def test_a_version_is_kept_each_day(open_page):
    pg = open_page(golden_seed()); pg.wait_for_timeout(600); h = pg.evaluate("__st.history"); assert len(h) == 1
    q = next(iter(h.values())); text = "".join(pg.evaluate("__st.historydata")[f"{q['day']}-{i}"]["json"] for i in range(q["parts"])); assert len(text) == q["len"] and len(json.loads(text)["designs"]) == len(GOLDEN["designs"])

def test_an_emptied_server_does_not_empty_the_device(open_page):
    seed = golden_seed(); d = dict(seed["designs"]); base = next(iter(d.values()))
    for i in range(6): d[f"x{i}"] = {**base, "id": f"x{i}"}
    seed["designs"] = d; pg = open_page(seed); n = pg.evaluate(counts)[1]; pg.evaluate("()=>{__st.designs={};for(const k in __st.designs)delete __st.designs[k];__fire('designs')}"); pg.wait_for_timeout(1500)
    assert pg.evaluate(counts)[1] == n

def test_damaged_entries_are_mended_or_skipped(open_page):
    good = next(iter(GOLDEN["designs"].values())); bad = {"a": {**good, "id": "a", "wall": "thick", "glaze": {"a": "nope"}, "handle": None}, "b": {"id": "b", "nodes": "?"}, "c": None, "d": {**good, "id": "d", "idea": "missing"}}
    pg = open_page({"ideas": GOLDEN["ideas"], "designs": {k: v for k, v in bad.items() if v}}); assert pg.evaluate("__t.S.designs.a.wall") == 5 and not pg.evaluate("!!__t.S.designs.b")
    r = pg.evaluate("j=>{const q=__t.cleanSet(j);return[Object.keys(q.designs).length,q.bad]}", {"ideas": {}, "designs": bad}); assert r == [2, 2]

# --- life without Claude -----------------------------------------------------
def test_runs_alone_and_remembers(open_page):
    pg = open_page(claude=False); pg.click('#shapes [data-k="Jug"]'); pg.wait_for_timeout(900); pg.reload(); pg.wait_for_function("window.__t"); assert pg.evaluate("__t.D().name") == "Jug"
    pg.click("#fileBtn"); pg.click("#vaultBtn")
    with pg.expect_download() as f: pg.click("#vGo")
    assert json.loads(pathlib.Path(f.value.path()).read_text())["format"] == 1

def test_the_published_copies_match_the_source():
    import subprocess, sys; was = [(ROOT / "dist" / n).read_bytes() for n in ("site.html", "offline.html")]; subprocess.run([sys.executable, str(ROOT / "build.py")], check=True)
    assert was == [(ROOT / "dist" / n).read_bytes() for n in ("site.html", "offline.html")], "run build.py and commit dist/"

def test_the_standalone_build_needs_no_network(browser):
    import subprocess, sys; subprocess.run([sys.executable, str(ROOT / "build.py")], check=True); c = browser.new_context(offline=True); pg = c.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto((ROOT / "dist/offline.html").as_uri() + "?test"); pg.wait_for_function("window.__t"); pg.wait_for_timeout(600); assert pg.evaluate("!!__t.G()") and not errs; c.close()

# --- the everyday actions ----------------------------------------------------
def test_draw_branch_scrap_undo(open_page):
    pg = open_page(); b = pg.locator("#pad").bounding_box(); v = pg.evaluate("__t.V()"); cx, by, k = b["x"] + v["cx"], b["y"] + v["by"], v["k"]
    pg.click("[data-tool=draw]"); pg.mouse.move(cx + 40*k, by); pg.mouse.down(); [pg.mouse.move(cx + (40 + 25*math.sin(t/30*3))*k, by - t*5*k) for t in range(1, 31)]; pg.mouse.up(); pg.wait_for_timeout(300)
    assert pg.evaluate("__t.stats(__t.D()).h") == pytest.approx(150, rel=.03)
    pg.click("#br6"); pg.wait_for_timeout(300); assert pg.evaluate(counts)[1] == 7
    pg.locator("[data-a=del]").nth(2).click(); pg.wait_for_timeout(200); assert pg.evaluate(counts)[1] == 6
    pg.click("#toast button"); pg.wait_for_timeout(200); assert pg.evaluate(counts)[1] == 7

def test_a_photo_without_its_colours_still_opens(open_page):
    seed = golden_seed(); seed["designs"]["mug"]["photo"] = {"key": "k", "id": "gone", "ax": .5, "rim": .1, "foot": .9, "mm": 100, "r": [.3] * 48}; seed["designs"]["mug"]["glaze"]["match"] = {"b": 1}
    pg = open_page(seed); pg.evaluate("__t.S.cur='mug'"); pg.click("[data-tab=glaze]"); pg.wait_for_timeout(300)

def test_every_screen_opens(open_page):
    pg = open_page(golden_seed())
    for t in ("shape", "size", "vol", "handle", "glaze"): pg.click(f"[data-tab={t}]")
    pg.click("#vIdeas"); pg.click("#vTable"); pg.wait_for_timeout(1500); pg.click("#tk [data-k=shelf]"); pg.click("#vSketch"); pg.set_viewport_size({"width": 390, "height": 800}); pg.wait_for_timeout(300); assert pg.evaluate("document.documentElement.scrollWidth") <= 390

# ---------- added January 2027: save status, test tiles, throwing, lookbook
def test_says_when_work_is_only_on_this_device(open_page):
    pg = open_page(golden_seed()); pg.wait_for_function("document.getElementById('saved').textContent==='Saved'")
    pg.evaluate("window.__real=claude.use; __t.S.tab='size'")
    # the server stops answering: every write fails
    pg.evaluate("claude.use('db').then(db=>{window.__doc=db.doc;db.doc=()=>({set:async()=>{throw Error('down')},delete:async()=>{throw Error('down')}})})")
    pg.evaluate("document.getElementById('ideaName').value='Renamed';document.getElementById('ideaName').oninput({target:{value:'Renamed'}})")
    pg.wait_for_function("document.getElementById('saved').textContent==='Only on this device'")
    pg.evaluate("claude.use('db').then(db=>{db.doc=window.__doc})"); pg.click("#saved")
    pg.wait_for_function("document.getElementById('saved').textContent==='Saved'")
    assert "Renamed" in pg.evaluate("Object.values(__st.ideas).map(i=>i.name)")

def test_offline_copy_never_claims_to_be_saved_elsewhere(open_page):
    pg = open_page(claude=False, local=golden_seed() | {"p": {}, "synced": [], "dirty": []})
    pg.wait_for_function("document.getElementById('saved').textContent==='Only on this device'", timeout=9000)

def test_shrinkage_comes_from_fired_tiles(open_page):
    pg = open_page(golden_seed()); pg.click("[data-tab=size]")
    for fired in ("88", "87"): pg.fill("#tlF", fired); pg.click("#tlAdd")
    assert "12.5%" in pg.inner_text("#panel") and pg.locator("#tlList button").count() == 2
    pg.click("#tlAll"); pg.wait_for_timeout(1200)
    clay = pg.evaluate("__t.D().clay")
    assert pg.evaluate("c=>Object.values(__st.designs).filter(d=>d.clay===c).every(d=>d.shrink===12.5)", clay)
    assert pg.evaluate("__st.meta.tiles.tiles")[clay][0]["f"] == 88
    pg.fill("#tlF", "40"); pg.click("#tlAdd"); assert pg.locator("#tlList button").count() == 2, "an impossible tile is refused"

def test_throwing_shows_only_wet_sizes(open_page):
    pg = open_page(golden_seed())
    for i in GOLDEN["designs"]:
        pg.evaluate("i=>{__t.S.idea=__t.S.designs[i].idea;__t.S.cur=i}", i); pg.click("#throwBtn")
        st, w = pg.evaluate("[__t.stats(__t.D()),__t.wet(__t.D())]"); k = 1 / (1 - GOLDEN["designs"][i]["shrink"] / 100)
        assert abs(w["h"] - st["h"] * k) < .01 and abs(w["rim"] - st["rim"] * k) < .01 and abs(w["foot"] - st["foot"] * k) < .01
        seen = pg.inner_text("#thrN").split("\n"); assert str(round(st["h"] * k)) in seen and str(round(st["w"] * k)) in seen
        assert pg.evaluate("(()=>{const a=document.querySelector('#thrD').getBoundingClientRect();return[...document.querySelectorAll('#thrD text')].every(t=>{const b=t.getBoundingClientRect();return b.left>=a.left-1&&b.right<=a.right+1&&b.top>=a.top-1&&b.bottom<=a.bottom+1})})()"), i + ": a size runs off the sheet"
        pg.click("#thrX")

def test_emailed_backup_restores_as_it_is(open_page):
    import gzip
    j = golden_seed() | {"app": "pot-sketchbook", "format": 1, "photos": {}, "tiles": {"speck": [{"w": 100, "f": 87.5, "at": 5}]}}
    pg = open_page(); pg.set_input_files("#vPick", {"name": "pot sketchbook 2027-01-04.json.gz", "mimeType": "application/gzip", "buffer": gzip.compress(json.dumps(j).encode())}); pg.wait_for_timeout(1500)
    assert pg.evaluate(counts)[1] == len(j["designs"]) and pg.evaluate("__t.TILES().speck[0].f") == 87.5

def test_lookbook_stays_hidden_without_a_lookbook(open_page):
    assert open_page(golden_seed()).locator("#tabLike").is_hidden()

@pytest.mark.parametrize("w,h", [(360, 740), (390, 844), (820, 1180), (1024, 768)])
def test_fits_phones_and_tablets(browser, w, h):
    c = browser.new_context(viewport={"width": w, "height": h}, has_touch=True, is_mobile=w < 500); c.add_init_script(STORE.replace("SEED", json.dumps(golden_seed()))); pg = c.new_page()
    pg.route("**/*", lambda r: r.fulfill(body=LIB, content_type="text/javascript") if "three.min" in r.request.url else r.fulfill(body=PAGE, content_type="text/html") if r.request.url.startswith("https://pots.test/?") else r.fulfill(status=404))
    pg.goto("https://pots.test/?test"); pg.wait_for_function("window.__t"); pg.wait_for_timeout(600)
    off = "[...document.querySelectorAll('header button, header select')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&(r.left<-1||r.right>innerWidth+1||b.scrollWidth>b.clientWidth+1)}).map(b=>b.textContent.trim().slice(0,30))"
    assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth") and pg.evaluate(off) == []
    pg.click("#throwBtn"); assert pg.evaluate("[...document.querySelectorAll('#thrN dd,#thrX')].every(e=>e.getBoundingClientRect().right<=innerWidth+1)"); c.close()
