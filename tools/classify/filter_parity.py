"""Stage 3b: run the filter engine inside the real app, in a browser, and compare it with the reference by recipe id.

    python tools/classify/filter_parity.py          (needs Python 3, Node and Microsoft Edge, like export.py)

Opens the app from this checkout in a throwaway headless browser with the isolated test storage (?testenv=1), so no saved user
data is read or written. The engine and the two tables are added to that one page by the test; no app file loads them.
Then, for every case from filter_reference.cases():
  1. the engine's answer (with the app's own tag, favourite and pantry functions) must equal the reference's, id for id;
  2. for the filters the app already has, the engine must equal the app's current applyFilters, id for id;
  3. every recipe, held ones included, must still be found by searching its title, and held ones by an ingredient.
Writes filter-parity.json (what was compared, and the fingerprints of the files compared). Exits 1 on any difference.
"""
import json, os, socket, subprocess, sys, time, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.dirname(os.path.dirname(HERE)); sys.path.insert(0, HERE)
import build_dish, filter_reference as FR
P = build_dish.P
CHUNK = 300

OWN = [{"id": 1001 + k, "n": n, "c": c, "t": 20 + 5 * k, "s": 4, "d": "", "ing": ing, "st": ["Cook it."]} for k, (n, c, ing) in enumerate([
    ("Test own chicken soup", "soup", ["1 lb chicken thighs", "2 carrots"]), ("Test own beef bake", "comfort", ["1 lb ground beef", "1 cup cheese"]),
    ("Test own shrimp plate", "light", ["1 lb shrimp", "1 lemon"]), ("Test own sandwich", "lunch", ["2 slices bread", "1 tomato"]),
    ("Test own steak", "quick", ["2 ribeye steaks", "1 tbsp butter"]), ("Test own pork rice", "prep", ["1 lb pork shoulder", "2 cups rice"]),
    ("Test own oats", "breakfast", ["1 cup oats", "1 cup milk"]), ("Test own cookies", "treats", ["2 cups flour", "1 cup sugar"]),
    # Stage 3c: own recipes are read from their ingredient lines. These cannot be settled, or only partly:
    ("Test own nothing written", "comfort", []), ("Test own pot", "soup", ["4 cups stock", "2 potatoes"]),
    ("Test own noodles", "comfort", ["8 oz rice noodles", "2 tbsp fish sauce"]), ("Test own brownies", "treats", ["1 cup flour", "1 cup chocolate", "1 cup sugar"]),
    ("Test own chicken salad", "light", ["2 lettuce", "1 cucumber"]), ("Test own pasta", "light", ["8 oz spaghetti", "1 cup parmesan"]),
    ("Test own tomato toast", "lunch", ["2 slices bread", "1 tomato", "1 tbsp olive oil"])])]

SETUP = """(()=>{ S.mine=%s; syncMine(); S.fav=RECIPES.filter((r,i)=>i%%37===0).slice(0,60).map(r=>r.id).concat([1002,1008]); S.pantry=ALLITEMS.slice(0,400).filter((x,i)=>i%%3===0);
  window.__eng=RFILTER.create({protein:RCLASS.r,dish:RDISH.r,codes:RCLASS.a},{hasTag:(r,k)=>hasTag(r,k)&&vegOk(r,k),isFav:isFav,pantry:pstat,ownRow:RF.ownRow,timeOk:tFits,may:HAS.may}); window.__all=RECIPES.concat(RECIPES.slice(0,25)); return RECIPES.length })()""" % json.dumps(OWN)
INJECT = "1"   # since Stage 3c the app loads the tables, the engine and own.js itself (index.html); nothing is injected
READY = "typeof RFILTER!=='undefined' && typeof RCLASS!=='undefined' && typeof RDISH!=='undefined' && typeof ROWN!=='undefined' && ROWN.ready()"
FACTS = "JSON.stringify({recs:__all.map(r=>({id:r.id,n:r.n,t:r.t,pt:!r.mine&&PROV[r.id]&&PROV[r.id].t?PROV[r.id].t[0]:null,cu:r.cu||'',isNew:!!r.isNew,mine:!!r.mine,c:r.c,mn:[...(r.mn||[])],tags:[...tagsOf(r)].filter(k=>vegOk(r,k)),key:(r.keys||[])[0]||'',s:r.s,i:r.mine?r.i.map(x=>[x.q==null?null:x.q,x.u||'',x.item||'',x.note||'']):undefined,st:r.mine?stepsOf(r):undefined,ownrow:r.mine?ROWN.classify(r):undefined})),fav:S.fav,method:Object.keys(DTAG).filter(k=>DTAG[k][0]==='method'),occ:Object.keys(DTAG).filter(k=>DTAG[k][0]==='occ')})"
RUN = "(()=>{const ids=L=>L.map(r=>r.id);return JSON.stringify(__cases.slice(%d,%d).map(c=>{const r=__eng.apply(__all,c.sel,{except:c.x,primaryFirst:!!c.pf});return {l:ids(r.list),h:ids(r.held),u:ids(r.unchecked),g:r.ignored}}))})()"
# the filters the app already has: its own applyFilters against the engine, same recipes, same state
EXISTING = """(()=>{ const keep=JSON.stringify({f:DS.f,chips:DS.chips}); const cu={}; RECIPES.forEach(r=>{if(r.cu)cu[r.cu]=(cu[r.cu]||0)+1});
  const cus=Object.keys(cu).sort(), tg=k=>Object.keys(DTAG).filter(x=>DTAG[x][0]===k), M=tg('method'), O=tg('occ'), other=Object.keys(DTAG).filter(x=>!['course','method','occ'].includes(DTAG[x][0]));
  const T=[]; const add=(f,chips)=>T.push({f:f||{},chips:chips||[]});
  add({}); cus.forEach(c=>{add({cu:c}); add({cu:c,time:30}); add({cu:c,fav:true})}); M.forEach(m=>{add({method:m}); add({method:m,time:45}); O.slice(0,6).forEach(o=>add({method:m,occ:o}))});
  O.forEach(o=>{add({occ:o}); add({occ:o,pantry:'near'})}); [10,15,20,30,45,60,120].forEach(t=>{add({time:t}); add({time:t,pantry:'ready'}); add({time:t,fav:true})});
  add({fav:true}); add({pantry:'ready'}); add({pantry:'near'}); add({nu:true}); add({fav:true,pantry:'near',time:60});
  other.forEach(k=>{add({},[k]); add({time:30},[k]); add({cu:cus[0]},[k])}); for(let i=0;i<other.length-1;i+=2) add({},[other[i],other[i+1]]); M.slice(0,5).forEach(m=>other.slice(0,8).forEach(k=>add({method:m},[k])));
  const bad=[]; let nonempty=0;
  T.forEach(t=>{ DS.f=Object.assign({cu:'',course:'',mn:'',method:'',time:0,pantry:'',occ:'',fav:false},t.f); DS.chips=t.chips;
    const a=applyFilters(RECIPES).map(r=>r.id), b=__eng.apply(RECIPES,{cu:t.f.cu,method:t.f.method,occ:t.f.occ,time:t.f.time,fav:t.f.fav,nu:t.f.nu,pantry:t.f.pantry,chips:t.chips}).list.map(r=>r.id);
    if(a.length)nonempty++; if(a.length!==b.length||a.some((x,i)=>x!==b[i])) bad.push({t,app:a.length,engine:b.length}) });
  const k=JSON.parse(keep); DS.f=k.f; DS.chips=k.chips; return JSON.stringify({cases:T.length,nonempty,bad:bad.slice(0,10),nbad:bad.length}) })()"""
# Search reads "no X", "without X" and "X-free" as "leave X out". Until Stage 3c that hid 21 recipes from their own full title
# (No-Bake Cheesecake). Fixed in Stage 3c: every recipe must now be found by its full title; any miss fails this run.
TITLES = """(()=>{ const found=(q,id)=>baseResults(q).list.some(x=>x.id===id), miss=[], L=RECIPES.slice(%d,%d);
  L.forEach(r=>{ if(found(r.n,r.id)) return; const w=norm(r.n).replace(/[^a-z0-9' ]/g,' ').split(' ').filter(x=>x.length>3); miss.push([r.id, w.find(x=>found(x,r.id))||'']) }); return JSON.stringify({searched:L.length,miss}) })()"""
HELD = """(()=>{ const held=RECIPES.filter(r=>RDISH.r[r.id]&&RDISH.r[r.id].rev), miss=[], found=(q,id)=>SEARCH.run(q,'recipes',true).recipes.map(x=>x.e&&x.e.r||x.r||x).some(x=>x&&x.id===id);
  held.slice(%d,%d).forEach(r=>{ const qs=(r.keys||[]).filter(k=>k!=='(no ingredients)').concat(r.i.map(x=>x.item).filter(Boolean)); if(!qs.some(q=>found(q,r.id))) miss.push([r.id,qs[0]||'']) });
  return JSON.stringify({held:held.length,miss,roleShown:held.filter(r=>__eng.roleLabels(r).length).length}) })()"""
SB = 250

def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0)); return s.getsockname()[1]

def browser(port, steps, name):
    base = [{"go": f"http://localhost:{port}/index.html?testenv=1", "settle": 2500},
            {"until": "window.APP_READY===true && typeof RECIPES!=='undefined' && RECIPES.length>5000", "ms": 60000, "label": "loaded"},
            {"until": "typeof tagsOf==='function' && (()=>{try{return RECIPES.slice(0,50).filter(r=>[...tagsOf(r)].length>0).length>=40}catch(e){return false}})()", "ms": 60000, "label": "tags ready"},
            {"eval": INJECT, "label": "inject"}, {"until": READY, "ms": 30000, "label": "engine ready"}, {"eval": SETUP, "label": "setup"}]
    run = P(".input/" + name)
    json.dump({"width": 390, "height": 844, "mobile": True, "steps": base + steps}, open(run, "w", encoding="utf8"))
    out = subprocess.run(["node", os.path.join("tools", "cdp.mjs"), run], cwd=APP, capture_output=True, timeout=3600).stdout.decode("utf8", "replace")
    got = {}
    for line in out.splitlines():
        if line.startswith("{"):
            try: got.update(json.loads(line))
            except ValueError: pass
    return got, out

def side_by_side(fn, groups):
    """Runs groups of steps that do not depend on each other, each in its own browser, and joins what they returned."""
    from concurrent.futures import ThreadPoolExecutor
    # SIDE=2: at most two browsers at once, for a computer short of memory
    with ThreadPoolExecutor(int(os.environ.get("SIDE", len(groups)))) as ex: res = list(ex.map(lambda g: fn(*g), groups))
    got = {}
    for g, _ in res: got.update(g)
    return got, "\n".join(o for _, o in res)

def main():
    os.makedirs(P(".input"), exist_ok=True)
    port = free_port(); url = f"http://localhost:{port}/index.html"
    server = subprocess.Popen([sys.executable, os.path.join("tools", "serve.py"), str(port)], cwd=APP, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(40):
            try: urllib.request.urlopen(url, timeout=3).read(64); break
            except Exception: time.sleep(0.5)
        else: sys.exit("could not start tools/serve.py")
        got, out = browser(port, [{"eval": FACTS, "label": "facts"}], "parity-run1.json")
        if "facts" not in got: sys.exit("the app did not return its recipe facts; output began: " + out[:400])
        facts = json.loads(got["facts"]); recs = facts["recs"]
        # the old "vegetarian" chip: only recipes the table calls vegetarian may carry it (checked here against the table itself)
        rows = build_dish.load_protein()
        wrong = [r["id"] for r in recs if not r["mine"] and "vegetarian" in r["tags"] and not (rows[r["id"]].get("veg") and not rows[r["id"]].get("flag"))]
        if wrong: sys.exit("%d recipes carry the vegetarian chip although the table does not call them vegetarian: %s" % (len(wrong), wrong[:10]))
        tags = sorted({t for r in recs for t in r["tags"]}); cuisines = sorted({r["cu"] for r in recs if r["cu"]})
        cases = FR.cases(tags, cuisines)
        json.dump(cases, open(P(".input/filter-cases.json"), "w", encoding="utf8"), ensure_ascii=False)
        first = [{"eval": "fetch('/tools/classify/.input/filter-cases.json').then(r=>r.json()).then(j=>{window.__cases=j}),1", "label": "fetch"},
                 {"until": "window.__cases && __cases.length", "ms": 30000, "label": "cases ready"}]
        nchunk = (len(cases) + CHUNK - 1) // CHUNK
        chunks = [{"eval": RUN % (k * CHUNK, (k + 1) * CHUNK), "label": "chunk%d" % k} for k in range(nchunk)]
        nrec = len(recs) - 25; nt = (nrec + SB - 1) // SB
        titles = [{"eval": TITLES % (k * SB, (k + 1) * SB), "label": "title%d" % k} for k in range(nt)]
        rest = [{"eval": EXISTING, "label": "existing"}] + [{"eval": HELD % (k * 100, (k + 1) * 100), "label": "held%d" % k} for k in range(8)]
        got, out = side_by_side(browser, [(port, first + chunks, "parity-run2.json"), (port, titles[::2] + rest, "parity-run2b.json"), (port, titles[1::2], "parity-run2c.json")])
    finally:
        server.terminate()
    missing = [k for k in range(nchunk) if "chunk%d" % k not in got]
    missing += [k for k in ["existing"] + ["title%d" % k for k in range(nt)] + ["held%d" % k for k in range(8)] if not isinstance(got.get(k), str)]
    if missing: sys.exit("the browser run did not finish (missing %s); output ended: %s" % (missing[:5], " | ".join(l[:300] for l in out.splitlines()[-4:])))
    engine = [c for k in range(nchunk) for c in json.loads(got["chunk%d" % k])]
    # own recipes: the Python rules read the same parsed ingredient lines the app holds; own.js (in the app) must agree row for row
    import build
    own_rows = {r["id"]: (build.own_row(r) if r["i"] else None) for r in recs if r["mine"]}
    def same_row(a, b):
        if a is None or b is None: return a is None and b is None
        blind = any(w in (a.get("flag") or "") for w in ("unreadable ingredient line", "broth or stock with no source named"))   # own.js marks these with u
        a = dict(a); a["flag"] = "1" if a.get("flag") else None; b = dict(b); b["flag"] = "1" if b.get("flag") else None
        if bool(b.pop("u", 0)) != blind: return False
        return {k: v for k, v in a.items() if v} == {k: v for k, v in b.items() if v}
    own_diff = [r["id"] for r in recs if r["mine"] and not same_row(own_rows[r["id"]], r.get("ownrow"))]
    ref = FR.Reference(recs, fav=facts["fav"], own_rows=own_rows); expect = FR.run_all(ref, cases)
    diff = [(c, {k: (len(e[k]), len(g[k])) for k in "lhug" if e[k] != g[k]}) for c, e, g in zip(cases, expect, engine) if e != g]
    ex = json.loads(got["existing"])
    tt = [json.loads(got["title%d" % k]) for k in range(nt)]; hh = [json.loads(got["held%d" % k]) for k in range(8)]
    tm = [m for t in tt for m in t["miss"]]
    se = {"searched": sum(t["searched"] for t in tt), "not_full": sorted(m[0] for m in tm), "lost": sorted(m[0] for m in tm if not m[1]), "held": hh[0]["held"],
          "missIng": [m for h in hh for m in h["miss"]], "roleShown": hh[0]["roleShown"]}
    se["nmissIng"] = len(se["missIng"])
    if se["held"] > 800: sys.exit("more held recipes than the search batches cover")
    plain = FR.Reference([r for r in recs if not r["mine"]])
    named = {name: (lambda r: {"recipes": len(r["l"]), "held": len(r["h"])})(plain.run(sel)) for name, sel in FR.NAMED.items()}
    record = {"what": "filters.js run inside the app in a headless browser, compared with filter_reference.py by recipe id. Written by filter_parity.py.",
              "files": {n: build_dish.sha(P(n)) for n in ("filters.js", "classes.js", "dishes.js", "filter_reference.py", "own.js", "ownrules.js")},
              "own_rows_differing_from_the_python_rules": own_diff, "own_test_recipes_not_settled": sum(1 for v in own_rows.values() if v is None or v.get("flag")),
              "recipes": len(plain.order), "own_test_recipes": sum(1 for r in recs if r["mine"]) , "cases": len(cases), "cases_compared": len(engine),
              "cases_with_results": sum(1 for e in expect if e["l"]), "cases_with_held": sum(1 for e in expect if e["h"]), "cases_with_unchecked": sum(1 for e in expect if e["u"]),
              "ids_compared": sum(len(e[k]) for e in expect for k in "lhu"), "differences": len(diff),
              "existing_filter_cases": ex["cases"], "existing_filter_cases_with_results": ex["nonempty"], "existing_filter_differences": ex["nbad"],
              "title_search": {"recipes_searched": se["searched"], "not_found_by_the_full_title": se["not_full"], "of_those_found_by_a_word_of_the_title": len(se["not_full"]) - len(se["lost"]), "not_found_at_all": se["lost"]},
              "held": {"recipes": se["held"], "not_found_by_any_ingredient": [m[0] for m in se["missIng"]], "shown_with_a_role": se["roleShown"]},
              "tags_used": len(tags), "cuisines_used": len(cuisines), "named": named}
    json.dump(record, open(P("filter-parity.json"), "w", encoding="utf8", newline="\n"), indent=1, sort_keys=True)
    print(json.dumps({k: v for k, v in record.items() if k not in ("files", "named", "what")}, indent=1))
    for name, v in named.items(): print("  %-45s %5d   held %d" % (name, v["recipes"], v["held"]))
    problems = []
    if diff: problems.append("%d cases differ from the reference, first: %s" % (len(diff), diff[:3]))
    if ex["nbad"]: problems.append("%d existing-filter cases differ from the app: %s" % (ex["nbad"], ex["bad"][:3]))
    if own_diff: problems.append("own.js and the Python rules disagree on own recipes %s" % own_diff)
    if se["not_full"]: problems.append("%d recipes not found by their own full title: %s" % (len(se["not_full"]), se["not_full"][:30]))
    if se["lost"]: problems.append("%d recipes not found by their title or any word of it: %s" % (len(se["lost"]), se["lost"]))
    if se["nmissIng"]: problems.append("%d held recipes not found by any ingredient: %s" % (se["nmissIng"], se["missIng"]))
    if se["roleShown"]: problems.append("%d held recipes show a role" % se["roleShown"])
    if record["recipes"] != 5306 or len(engine) != len(cases): problems.append("wrong number of recipes or cases")
    if problems: print("\nFAILED\n" + "\n".join(problems)); sys.exit(1)
    print("\nOK: the engine in the browser matches the reference on every case, and the app's existing filters on every case")

if __name__ == "__main__": main()
