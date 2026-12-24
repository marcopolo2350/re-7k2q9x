"""Stage 3d: the Plan tab's recipe picker ("Add to the planner"), checked in the real app in a headless browser.

    python tools/classify/plan_check.py [screenshot-folder]     (after tools/classify/export.py; needs Node and Microsoft Edge)

The app runs with its isolated test storage (?testenv=1) and the same made-up "own" recipes as tab_check.py. Checked:
  1. Results. For several hundred combinations of the new choices (dish type, "breakfast dishes only", "stews and curries
     only", protein, diet, leave out), each under a set
     of the picker's own settings (meal, "Suits"/"All recipes", time limit, search words, sort), the list the picker
     shows, its held list and its not-yet-checked list must equal filter_reference.py's answer, id for id, in the
     picker's own order. With no new choice, the list must be exactly what the picker gave before this stage.
  2. The screen. Real taps: the picker opens from the Plan tab, the four chip rows and their counts, the held line and its
     list, the not-yet-checked line and its list, Back, OR within a row, leave out, the two switches (their counts, alone,
     together, with a dish type, with "Suits breakfast", their held recipes), the search box updating the counts,
     picking a held recipe, an existing meal being edited, the choices starting empty when the picker opens again.
  3. Arabic. Every new label, line and chip in Arabic, right to left, same results.
  4. Layout at phone width (390) and desktop width (1280): no sideways scrolling, chips at least 44 px tall.
  5. Nothing else moves. Saved data (plan, favorites, ratings, notes, own recipes, pantry) is unchanged by choosing, and the
     Recipes tab's choices are untouched.

Writes plan-check.json. Exits 1 on any failure.
"""
import itertools, json, os, socket, subprocess, sys, time, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.dirname(os.path.dirname(HERE)); sys.path.insert(0, HERE)
import build, build_dish, filter_reference as FR, filter_parity as FP, tab_check as TC
P = build_dish.P
ROLES = FR.ROLES
PROT = TC.PROT; DIET = TC.DIET; EXCL = TC.EXCL

HELP = """(()=>{ window.__err=[]; addEventListener('error',e=>__err.push(String(e.message)));
  const g=document.getElementById('gate'); if(g) g.remove();
  window.__P={ open(ctx){ pd={uid:null,id:0,date:todayIso(),m:ctx.m||'D',s:2,q:ctx.q||''}; pd.f=null; const f=pdF(); f.sug=ctx.sug?1:0; f.time=ctx.time||0; f.sort=ctx.sort||'best'; return f },
    run(c){ const f=this.open(c.ctx); Object.assign(f,JSON.parse(JSON.stringify(c.sel))); const R=PF.compute(), ids=L=>L.map(x=>x.id);
      f.roles=[];f.prot=[];f.diet=[];f.excl=[];f.bk=false;f.stew=false; const before=PF.compute().list; return {p:ids(R.pool),l:ids(R.list),h:ids(R.held),u:ids(R.unchecked),same:ids(before).join()===ids(R.pool).join()} } };
  return 1 })()"""
RUN = "JSON.stringify(__pc.slice(%d,%d).map(c=>__P.run(c)))"

DOM = r"""(async()=>{ const out={}; const ok=(n,c,i)=>{out[n]=[!!c,String(i==null?'':i).slice(0,400)]}; const E=__pe;
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 try {
 const snap=()=>JSON.stringify(S), rs0=JSON.stringify(V525.RS().f), before=snap();
 const cnt=()=>{const t=document.querySelector('#pdl > .mut.small');return t?+(t.textContent.match(/\d+/)||[-1])[0]:-1};
 const chipN=(row,k)=>{const b=document.querySelector('#pfc .'+row+' .chip[data-k="'+k+'"]');return b&&b.querySelector('.dt-c')?+b.querySelector('.dt-c').textContent:null};
 const click=sel=>{const e=document.querySelector(sel);if(!e)throw new Error('missing '+sel);e.click()};
 const ids=()=>[...document.querySelectorAll('#pdl [data-a="pdPick"]')].map(x=>+x.dataset.id);
 const notes=()=>[...document.querySelectorAll('#pdl .rf-note')].map(x=>x.textContent);
 tab='plan'; render(); await wait(200);
 const add=document.querySelector('[data-a="planDlg"]');
 ok('1 the Plan tab has an add button that opens the picker', !!add); add.click(); await wait(300);
 const f=pdF(); f.sug=1; f.time=0; f.sort='best'; pd.m='D'; pd.q=''; rerSheet(); await wait(100);
 ok('1 the picker shows four new chip rows', document.querySelectorAll('#pfc .rs-cats').length===4);
 ok('1b the two switches sit in their own row, off', document.querySelectorAll('#pfc .pf-only [data-a="pBk"]').length===1 && document.querySelectorAll('#pfc .pf-only [data-a="pStew"]').length===1 && !document.querySelector('#pfc .pf-only .chip.on'));
 ok('1b the switch counts are the Recipes tab\'s (recipes left with it on)', chipN('pf-only','bk')===E.bk.l && chipN('pf-only','stew')===E.st.l, chipN('pf-only','bk')+' '+chipN('pf-only','stew')+' / '+E.bk.l+' '+E.st.l);
 ok('1 the picker keeps its own controls (search, Suits, time, sort)', !!document.querySelector('[data-in="pdq"]') && !!document.querySelector('[data-a="pdSug"]') && !!document.querySelector('[data-a="pdTime"]') && !!document.querySelector('[data-ch="pdsort"]'));
 ok('1 with no new choice the list is the picker\'s own list', cnt()===E.pool, cnt()+'/'+E.pool);
 ok('1 no new line before a choice is made', notes().length===0 && !document.querySelector('#pdl .pf-about'));
 ok('1 dish chips carry the counts the tables give', E.roles.every(([k,n])=>chipN('pf-roles',k)===(n||null)), E.roles.map(([k,n])=>k+' '+chipN('pf-roles',k)+'/'+n).join(', '));
 ok('1 protein chips carry the counts the tables give', E.prot.every(([k,n])=>chipN('pf-prot',k)===(n||null)), E.prot.map(([k,n])=>k+' '+chipN('pf-prot',k)+'/'+n).join(', '));
 ok('1 vegetarian and vegan chips carry the counts the tables give', E.diet.every(([k,n])=>chipN('pf-prot',k)===n), E.diet.map(([k,n])=>k+' '+chipN('pf-prot',k)+'/'+n).join(', '));
 ok('1 thirteen leave-out chips, gluten and nuts among them', document.querySelectorAll('#pfc .pf-excl [data-a="pExcl"]').length===13 && ['gluten','nuts'].every(k=>document.querySelector('#pfc [data-a="pExcl"][data-k="'+k+'"]')));
 /* the two switches */
 click('#pfc [data-a="pStew"]');
 ok('S stews and curries only: the count and list', cnt()===E.st.l && JSON.stringify(ids())===JSON.stringify(E.st.lid.slice(0,30)), cnt()+'/'+E.st.l);
 ok('S the switch shows as on', document.querySelector('#pfc [data-a="pStew"]').classList.contains('on') && document.querySelector('#pfc [data-a="pStew"]').getAttribute('aria-pressed')==='true');
 { const n=notes(); ok('S held recipes get the same line as under a dish type', E.st.h===0 ? !n.some(x=>/more recipe/.test(x)) : n.some(x=>x.startsWith(E.st.h+' more recipe')), n.join(' || ')+' / '+E.st.h); }
 if (E.st.h) { click('#pdl [data-a="pShow"][data-k="held"]'); ok('S Show them lists exactly the held recipes', JSON.stringify(ids())===JSON.stringify(E.st.hid.slice(0,30)), ids().length+' / '+E.st.h); click('#pdl [data-a="pShow"][data-k=""]'); }
 ok('S dish chip counts follow the switch', E.stRoles.every(([k,n])=>chipN('pf-roles',k)===(n||null)), E.stRoles.map(([k,n])=>k+' '+chipN('pf-roles',k)+'/'+n).join(', '));
 click('#pfc [data-a="pRole"][data-k="main"]');
 ok('S stews and curries only + Main', cnt()===E.stm.l, cnt()+'/'+E.stm.l);
 click('#pfc [data-a="pBk"]');
 ok('S both switches together', cnt()===E.bkst.l && PF.last().held.length===E.bkst.h, cnt()+'/'+E.bkst.l);
 click('#pfc [data-a="pStew"]');
 ok('S breakfast dishes only + Main', cnt()===E.bkm.l, cnt()+'/'+E.bkm.l);
 click('#pfc [data-a="pRole"][data-k=""]');
 ok('S breakfast dishes only: the count and list', cnt()===E.bk.l && JSON.stringify(ids())===JSON.stringify(E.bk.lid.slice(0,30)), cnt()+'/'+E.bk.l);
 pd.m='B'; rerSheet(); await wait(50);
 ok('S breakfast dishes only combines with "Suits breakfast"', cnt()===E.bkB.l && pdF().sug===1, cnt()+'/'+E.bkB.l);
 ok('S "Suits breakfast" is still there and on', !!document.querySelector('[data-a="pdSug"]') && pdF().sug===1);
 click('#pfc [data-a="pBk"]');
 ok('S switches off: "Suits breakfast" alone again', cnt()===E.poolB && notes().length===0, cnt()+'/'+E.poolB);
 pd.m='D'; rerSheet(); await wait(50);
 ok('S switches off: the picker\'s own list again', cnt()===E.pool && notes().length===0, cnt());
 click('#pfc [data-a="pRole"][data-k="main"]'); click('#pfc [data-a="pProt"][data-k="chicken"]');
 ok('2 Main + Chicken: the count', cnt()===E.cm.l, cnt()+'/'+E.cm.l);
 ok('2 Main + Chicken: the list in the picker\'s order', JSON.stringify(ids())===JSON.stringify(E.cm.lid.slice(0,30)), ids().slice(0,5)+' / '+E.cm.lid.slice(0,5));
 ok('2 both chips show as chosen', document.querySelector('#pfc [data-k="main"]').classList.contains('on') && document.querySelector('#pfc [data-a="pProt"][data-k="chicken"]').getAttribute('aria-pressed')==='true');
 { const n=notes(); ok('2 the held line gives the number that match the other choices', n.some(x=>x.startsWith(E.cm.h+' more recipe')&&/not sorted by dish type yet/.test(x)), n.join(' || ')); }
 ok('2 a short note says the labels are automatic', /automatic reading/.test((document.querySelector('#pdl .pf-about')||{}).textContent||''));
 click('#pdl [data-a="pShow"][data-k="held"]');
 ok('3 Show them lists exactly the held recipes', JSON.stringify(ids())===JSON.stringify(E.cm.hid.slice(0,30)) && cnt()===E.cm.h, ids().join(',')+' / '+E.cm.hid.join(','));
 ok('3 the open held list says the dish type is not confirmed', notes().some(x=>/has not been confirmed yet/.test(x)));
 click('#pdl [data-a="pShow"][data-k=""]');
 ok('3 Back to results', cnt()===E.cm.l && pdF().show==='', cnt());
 click('#pfc [data-a="pRole"][data-k="soup"]');
 ok('4 two dish types widen (Main or Soup)', cnt()===E.cms.l, cnt()+'/'+E.cms.l);
 click('#pfc [data-a="pProt"][data-k="beef"]');
 ok('4 two proteins widen (Chicken or Beef, Main or Soup)', cnt()===E.cbms.l, cnt()+'/'+E.cbms.l);
 ok('4 a recipe is listed once', new Set(PF.last().list.map(r=>r.id)).size===PF.last().list.length);
 click('#pfc [data-a="pProt"][data-k=""]'); click('#pfc [data-a="pRole"][data-k=""]');
 ok('5 All dish types and Any protein clear the choices', cnt()===E.pool && notes().length===0, cnt());
 click('#pfc [data-a="pRole"][data-k="main"]'); click('#pfc [data-a="pExcl"][data-k="seafood"]');
 ok('5 Main, leave out seafood', cnt()===E.mxs.l, cnt()+'/'+E.mxs.l);
 ok('5 nothing left in has fish or shellfish in any role', PF.last().list.every(r=>{const p=(r.mine?RF.ownRow(r):RCLASS.r[r.id])||{};const a=[].concat(p.m||[],p.n||[],p.f||[],p.fg||[]);return !a.includes('fish')&&!a.includes('shellfish')}));
 click('#pfc [data-a="pExcl"][data-k="seafood"]'); click('#pfc [data-a="pRole"][data-k=""]');
 click('#pfc [data-a="pDiet"][data-k="vegetarian"]'); click('#pfc [data-a="pExcl"][data-k="eggs"]');
 ok('6 Vegetarian, leave out eggs', cnt()===E.ve.l, cnt()+'/'+E.ve.l);
 { const n=notes(); ok('6 recipes that may contain eggs get their own line with their number', E.ve.u>0 && n.some(x=>/Not yet checked/.test(x)&&x.includes(E.ve.u+' more recipe')&&/may contain/.test(x)), n.join(' || ')+' / '+E.ve.u);
   ok('6 the screen says it goes by the ingredient list and is not an allergy check', n.some(x=>/ingredient list/.test(x)&&/not an allergy check/.test(x)), n.join(' || ')); }
 click('#pfc [data-a="pExcl"][data-k="eggs"]');
 for(const k of ['gluten','nuts','dairy']){ click('#pfc [data-a="pExcl"][data-k="'+k+'"]'); ok('6 leave out '+k+': the count and the not-yet-checked number', cnt()===E.vx[k].l && PF.last().unchecked.length===E.vx[k].u, cnt()+' '+PF.last().unchecked.length+' / '+E.vx[k].l+' '+E.vx[k].u); click('#pfc [data-a="pExcl"][data-k="'+k+'"]'); }
 click('#pfc [data-a="pExcl"][data-k="seafood"]');
 { const n=notes(); ok('6 own recipes that cannot be settled get their own line', E.vs.u>0 && n.some(x=>/Not yet checked/.test(x)&&x.includes(E.vs.u+' of your own')), n.join(' || ')); }
 click('#pdl [data-a="pShow"][data-k="unchecked"]');
 ok('6 Show them lists exactly the not-yet-checked own recipes', JSON.stringify(ids().slice().sort((a,b)=>a-b))===JSON.stringify(E.vs.uid.slice().sort((a,b)=>a-b)), ids()+' / '+E.vs.uid);
 ok('6 the line says nothing is assumed', notes().some(x=>/Nothing is assumed/.test(x)));
 click('#pdl [data-a="pShow"][data-k=""]');
 click('#pfc [data-a="pProt"][data-k=""]'); click('#pfc [data-a="pExcl"][data-k="seafood"]');
 click('#pfc [data-a="pRole"][data-k="main"]');
 { const inp=document.querySelector('[data-in="pdq"]'); inp.value='chicken'; inp.dispatchEvent(new Event('input',{bubbles:true})); await wait(100); }
 ok('7 typing in the search box narrows the list', cnt()===E.qMain.l, cnt()+'/'+E.qMain.l);
 ok('7 and the dish chip counts follow the search', chipN('pf-roles','main')===E.qMain.l && chipN('pf-roles','soup')===E.qSoup, chipN('pf-roles','main')+' '+chipN('pf-roles','soup')+' / '+E.qMain.l+' '+E.qSoup);
 ok('7 the Main chip stays chosen after typing', document.querySelector('#pfc [data-k="main"]').classList.contains('on'));
 { const inp=document.querySelector('[data-in="pdq"]'); inp.value=''; inp.dispatchEvent(new Event('input',{bubbles:true})); await wait(100); }
 pdF().time=30; rerSheet(); await wait(50);
 ok('8 the time chip combines with a dish type', cnt()===E.m30.l, cnt()+'/'+E.m30.l);
 pdF().time=0; pdF().sug=0; rerSheet(); await wait(50);
 ok('8 "All recipes" combines with a dish type', cnt()===E.mAll.l, cnt()+'/'+E.mAll.l);
 pdF().sug=1; rerSheet(); await wait(50);
 click('#pdl [data-a="pShow"][data-k="held"]');
 const hid=ids()[0]; click('#pdl [data-a="pdPick"][data-id="'+hid+'"]'); await wait(50);
 ok('9 a held recipe can be picked like any other', pd.id===hid && !!document.querySelector('.prow.sel') && !document.querySelector('#pfc'), pd.id+' / '+hid);
 click('[data-a="pdChange"]'); await wait(50);
 ok('9 Change brings the list and the choices back', !!document.querySelector('#pfc') && pd.id===0 && pdF().roles.join()==='main', pdF().roles.join());
 closeSheet(); await wait(100); tab='plan'; render(); await wait(200);
 const add2=document.querySelector('[data-a="planDlg"]'); ok('10 the add button is still there after closing', !!add2); add2.click(); await wait(300);
 ok('10 the choices start empty when the picker opens again', !document.querySelector('#pfc .chip.on[data-a="pRole"]:not([data-k=""])') && !document.querySelector('#pfc .pf-only .chip.on') && pdF().roles.length===0 && !pdF().bk && !pdF().stew && notes().length===0);
 closeSheet(); await wait(100);
 planDlg(0,null,{uid:'t-1',id:E.someId,date:todayIso(),m:'D',s:2,q:''}); await wait(200);
 ok('10 editing a planned meal shows the chosen recipe, not the rows', !document.querySelector('#pfc') && !!document.querySelector('.prow.sel'));
 click('[data-a="pdChange"]'); await wait(50);
 ok('10 Change on a planned meal shows the rows', !!document.querySelector('#pfc'));
 ok('11 no sideways scrolling', document.documentElement.scrollWidth<=innerWidth+1 && document.getElementById('sheet').scrollWidth<=document.getElementById('sheet').clientWidth+1, document.documentElement.scrollWidth+' / '+innerWidth);
 ok('11 every new chip is at least 44 px tall', [...document.querySelectorAll('#pfc .chip')].every(b=>b.getBoundingClientRect().height>=43.5), Math.min(...[...document.querySelectorAll('#pfc .chip')].map(b=>b.getBoundingClientRect().height)));
 closeSheet(); await wait(100);
 ok('12 nothing the app saves changed while choosing', snap()===before);
 ok('12 the Recipes tab\'s choices are untouched', JSON.stringify(V525.RS().f)===rs0);
 ok('12 only test storage was written', !Object.keys(localStorage).includes('roses-eats-v1'), Object.keys(localStorage).join(','));
 ok('13 no script error', __err.length===0, __err.join(' | '));
 } catch(e) { out['the screen checks ran to the end']=[false,String(e&&e.stack||e).slice(0,400)]; }
 return JSON.stringify(out) })()"""

ARABIC = r"""(async()=>{ const out={}; const ok=(n,c,i)=>{out[n]=[!!c,String(i==null?'':i).slice(0,400)]}; const E=__pe; const wait=ms=>new Promise(r=>setTimeout(r,ms));
 try {
 await LANG.set('ar'); await wait(1500); tab='plan'; render(); await wait(300);
 document.querySelector('[data-a="planDlg"]').click(); await wait(300);
 const f=pdF(); f.sug=1; f.time=0; f.sort='best'; pd.m='D'; pd.q=''; rerSheet(); await wait(200);
 const latin=s=>/[A-Za-z]/.test(s), arab=s=>/[\u0600-\u06FF]/.test(s), texts=sel=>[...document.querySelectorAll(sel)].map(x=>x.textContent.trim());
 ok('A the page is right to left', document.documentElement.dir==='rtl');
 ok('A dish chips are in Arabic', texts('#pfc .pf-roles .chip').length>=10 && texts('#pfc .pf-roles .chip').every(t=>arab(t)&&!latin(t)), texts('#pfc .pf-roles .chip').join(' | '));
 ok('A protein and diet chips are in Arabic', texts('#pfc .pf-prot .chip').every(t=>arab(t)&&!latin(t)), texts('#pfc .pf-prot .chip').join(' | '));
 ok('A the switch row label and switches are in Arabic', texts('#pfc .pf-only > *').length===3 && texts('#pfc .pf-only > *').every(t=>arab(t)&&!latin(t)), texts('#pfc .pf-only > *').join(' | '));
 document.querySelector('#pfc [data-a="pStew"]').click();
 ok('A the same results in Arabic (stews and curries only)', PF.last().matched===E.st.l && PF.last().held.length===E.st.h, PF.last().matched);
 document.querySelector('#pfc [data-a="pStew"]').click();
 ok('A leave-out label and chips are in Arabic', texts('#pfc .pf-excl > *').every(t=>arab(t)&&!latin(t)), texts('#pfc .pf-excl > *').join(' | '));
 document.querySelector('#pfc [data-a="pRole"][data-k="main"]').click(); document.querySelector('#pfc [data-a="pProt"][data-k="chicken"]').click();
 ok('A the same results in Arabic (Main + Chicken)', PF.last().matched===E.cm.l && PF.last().held.length===E.cm.h, PF.last().matched+' '+PF.last().held.length);
 { const t=texts('#pdl .rf-note'), a=(document.querySelector('#pdl .pf-about')||{}).textContent||''; ok('A the held line and the note are in Arabic', t.length>=1 && t.every(x=>arab(x)&&!latin(x)) && t[0].includes(String(E.cm.h)) && arab(a) && !latin(a), t.join(' || ')+' || '+a); }
 document.querySelector('#pdl [data-a="pShow"][data-k="held"]').click();
 { const t=texts('#pdl .rf-note'); ok('A the open held list explains itself in Arabic', pdF().show==='held' && t.every(x=>arab(x)&&!latin(x)), t.join(' || ')); }
 document.querySelector('#pdl [data-a="pShow"][data-k=""]').click();
 ok('A no sideways scrolling in Arabic', document.documentElement.scrollWidth<=innerWidth+1, document.documentElement.scrollWidth+' / '+innerWidth);
 } catch(e) { out['the Arabic checks ran to the end']=[false,String(e&&e.stack||e).slice(0,400)]; }
 return JSON.stringify(out) })()"""
AR_OFF = "(async()=>{ try{ closeSheet(); await LANG.set('en'); await new Promise(r=>setTimeout(r,800)); tab='plan'; render(); }catch(e){ return String(e) } return LANG.cur() })()"

DESK = r"""(async()=>{ const out={}; const ok=(n,c,i)=>{out[n]=[!!c,String(i==null?'':i).slice(0,300)]}; const wait=ms=>new Promise(r=>setTimeout(r,ms));
 tab='plan'; render(); await wait(200); document.querySelector('[data-a="planDlg"]').click(); await wait(300);
 const f=pdF(); f.sug=1; f.time=0; f.sort='best'; pd.m='D'; pd.q=''; rerSheet(); await wait(100);
 document.querySelector('#pfc [data-a="pRole"][data-k="main"]').click(); document.querySelector('#pfc [data-a="pProt"][data-k="chicken"]').click();
 ok('D desktop: four rows', document.querySelectorAll('#pfc .rs-cats').length===4);
 ok('D desktop: Main + Chicken', PF.last().matched===__pe.cm.l && PF.last().held.length===__pe.cm.h, PF.last().matched);
 ok('D desktop: no sideways scrolling', document.documentElement.scrollWidth<=innerWidth+1, document.documentElement.scrollWidth+' / '+innerWidth);
 return JSON.stringify(out) })()"""

def contexts():
    base = {"m": "D", "sug": 1, "time": 0, "q": "", "sort": "best"}
    out = [base]
    for m, sug, t in itertools.product("BLDS", (1, 0), (0, 30, 60)):
        c = {"m": m, "sug": sug, "time": t, "q": "", "sort": "best"}
        if c != base: out.append(c)
    for q in ("chicken", "soup", "cake", "rice", "no bake"): out.append({"m": "D", "sug": 0, "time": 0, "q": q, "sort": "best"})
    for s in ("quick", "pantry", "fav", "alpha"): out.append({"m": "L", "sug": 1, "time": 0, "q": "", "sort": s})
    return out

KEYS = ("roles", "prot", "diet", "excl")
def norm(f): s = {k: list(f.get(k, [])) for k in KEYS}; s["bk"] = bool(f.get("bk")); s["stew"] = bool(f.get("stew")); return s

def switch_cases():
    """the two switches with every other choice the picker has"""
    out = []; add = lambda **f: out.append(f)
    for sw in ({"bk": True}, {"stew": True}, {"bk": True, "stew": True}):
        add(**sw)
        for x in ROLES: add(roles=[x], **sw)
        for p in PROT: add(prot=[p], **sw); add(prot=[p], roles=["main"], **sw)
        for d in DIET: add(diet=[d], **sw); add(diet=[d], roles=["main"], **sw)
        for e in EXCL: add(excl=[e], **sw)
        add(roles=["main", "soup"], **sw); add(roles=["main"], prot=["chicken", "beef"], excl=["dairy"], **sw); add(diet=["vegetarian"], excl=["eggs"], **sw)
    return out

def selections():
    keep = []
    for f in TC.tab_cases([]) + switch_cases():
        if set(f) - {"roles", "prot", "diet", "excl", "bk", "stew"}: continue
        s = norm(f)
        if s not in keep: keep.append(s)
    return keep

def to_sel(s): return {"roles": s["roles"], "protein": s["prot"], "diet": s["diet"], "exclude": s["excl"], "bk": s["bk"], "stew": s["stew"]}

def main():
    shots = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else None
    if shots: os.makedirs(shots, exist_ok=True)
    os.makedirs(P(".input"), exist_ok=True)
    port = TC.free_port(); url = f"http://localhost:{port}/index.html"
    server = subprocess.Popen([sys.executable, os.path.join("tools", "serve.py"), str(port)], cwd=APP, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(40):
            try: urllib.request.urlopen(url, timeout=3).read(64); break
            except Exception: time.sleep(0.5)
        else: sys.exit("could not start tools/serve.py")
        got, out = TC.browser(port, [{"eval": FP.FACTS, "label": "facts"}], "plan-run1.json")
        if "facts" not in got: sys.exit("the app did not return its recipe facts; output began: " + out[:600])
        facts = json.loads(got["facts"]); recs = facts["recs"][:-25]
        own = [r for r in recs if r["mine"]]
        own_rows = {r["id"]: (build.own_row(r) if r["i"] else None) for r in own}
        ref = FR.Reference(recs, fav=facts["fav"], own_rows=own_rows)
        ctxs = contexts(); sels = selections()
        cases = [{"ctx": ctxs[0], "sel": s} for s in sels]
        sample = sels[::max(1, len(sels) // 30)][:30]
        sample += [s for s in sels if (s["bk"] or s["stew"]) and sum(len(s[k]) for k in KEYS) <= 1][::4][:12]   # the switches under every other picker setting too
        cases += [{"ctx": c, "sel": s} for c in ctxs[1:] for s in sample]
        json.dump(cases, open(P(".input/plan-cases.json"), "w", encoding="utf8"), ensure_ascii=False)
        CH = 40; nch = (len(cases) + CH - 1) // CH
        steps = [{"eval": "fetch('/tools/classify/.input/plan-cases.json').then(r=>r.json()).then(j=>{window.__pc=j;return j.length})", "label": "fetch"}, {"eval": HELP, "label": "phelp"}]
        steps += [{"eval": RUN % (k * CH, (k + 1) * CH), "label": "case%d" % k} for k in range(nch)]
        got, out = TC.browser(port, steps, "plan-run2.json")
        miss = [k for k in ["case%d" % k for k in range(nch)] if not isinstance(got.get(k), str)]
        if miss: sys.exit("the browser run did not finish (missing %s); output ended: %s" % (miss[:5], " | ".join(l[:400] for l in out.splitlines()[-4:])))
        res = [x for k in range(nch) for x in json.loads(got["case%d" % k])]
        RC = {}
        def verdict(s):
            k = json.dumps(s, sort_keys=True)
            if k not in RC: r = ref.run(to_sel(s)); RC[k] = (set(r["l"]), set(r["h"]), set(r["u"]))
            return RC[k]
        diff = []; same_off = 0; ids = 0
        for c, g in zip(cases, res):
            L, H, U = verdict(c["sel"]); pool = g["p"]
            want = {"l": [i for i in pool if i in L], "h": [i for i in pool if i in H], "u": [i for i in pool if i in U]}
            ids += sum(len(v) for v in want.values())
            if g["same"]: same_off += 1
            if any(want[k] != g[k] for k in "lhu"): diff.append((c, {k: (len(want[k]), len(g[k])) for k in "lhu" if want[k] != g[k]}))
        # expected numbers for the screen checks: picker default (Dinner, Suits, any time, best)
        base = [r for r in res if True]
        g0 = res[0]; pool0 = g0["p"]
        def ex(s, pool=pool0):
            L, H, U = verdict(norm(s))
            l = [i for i in pool if i in L]; h = [i for i in pool if i in H]; u = [i for i in pool if i in U]
            return {"l": len(l), "h": len(h), "u": len(u), "lid": l, "hid": h, "uid": u}
        cnt_ctx = lambda ctx: next(g["p"] for c, g in zip(cases, res) if c["ctx"] == ctx)
        # pools for other settings come from the browser run itself (the picker's own list, unchanged by this stage)
        exp = {"pool": len(pool0), "roles": [[x, ex({"roles": [x]})["l"]] for x in ROLES], "prot": [[p, ex({"prot": [p]})["l"]] for p in PROT],
               "diet": [[d, ex({"diet": [d]})["l"]] for d in DIET], "cm": ex({"roles": ["main"], "prot": ["chicken"]}), "cms": ex({"roles": ["main", "soup"], "prot": ["chicken"]}),
               "cbms": ex({"roles": ["main", "soup"], "prot": ["chicken", "beef"]}), "mxs": ex({"roles": ["main"], "excl": ["seafood"]}), "ve": ex({"diet": ["vegetarian"], "excl": ["eggs"]}), "vs": ex({"diet": ["vegetarian"], "excl": ["seafood"]}), "vx": {k: ex({"diet": ["vegetarian"], "excl": [k]}) for k in ("gluten", "nuts", "dairy")}, 
               "someId": pool0[0], "bk": ex({"bk": True}), "st": ex({"stew": True}), "stm": ex({"roles": ["main"], "stew": True}),
               "bkm": ex({"roles": ["main"], "bk": True}), "bkst": ex({"bk": True, "stew": True}), "stRoles": [[x, ex({"roles": [x], "stew": True})["l"]] for x in ROLES]}
        if not (exp["cm"]["h"] and exp["ve"]["u"]): sys.exit("the test recipes do not exercise the held or not-yet-checked lines")
    finally:
        server.terminate()
    # pools for the search, time and "all recipes" screen checks: ask the app for them in the screen run itself
    server = subprocess.Popen([sys.executable, os.path.join("tools", "serve.py"), str(port)], cwd=APP, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(40):
            try: urllib.request.urlopen(url, timeout=3).read(64); break
            except Exception: time.sleep(0.5)
        POOLS = "JSON.stringify({q:__P.run({ctx:{m:'D',sug:1,time:0,q:'chicken',sort:'best'},sel:{roles:[],prot:[],diet:[],excl:[]}}).p,t30:__P.run({ctx:{m:'D',sug:1,time:30,q:'',sort:'best'},sel:{roles:[],prot:[],diet:[],excl:[]}}).p,all:__P.run({ctx:{m:'D',sug:0,time:0,q:'',sort:'best'},sel:{roles:[],prot:[],diet:[],excl:[]}}).p,bf:__P.run({ctx:{m:'B',sug:1,time:0,q:'',sort:'best'},sel:{roles:[],prot:[],diet:[],excl:[]}}).p})"
        g1, o1 = TC.browser(port, [{"eval": HELP, "label": "phelp"}, {"eval": POOLS, "label": "pools"}], "plan-run3.json")
        if "pools" not in g1: sys.exit("could not read the picker's lists: " + o1[-600:])
        pools = json.loads(g1["pools"])
        exp["qMain"] = ex({"roles": ["main"]}, pools["q"]); exp["qSoup"] = ex({"roles": ["soup"]}, pools["q"])["l"]
        exp["m30"] = ex({"roles": ["main"]}, pools["t30"]); exp["mAll"] = ex({"roles": ["main"]}, pools["all"])
        exp["bkB"] = ex({"bk": True}, pools["bf"]); exp["poolB"] = len(pools["bf"])
        json.dump(exp, open(P(".input/plan-exp.json"), "w", encoding="utf8"))
        shot = lambda n: [{"wait": 500}, {"shot": os.path.join(shots, n)}] if shots else []
        fetch = {"eval": "fetch('/tools/classify/.input/plan-exp.json').then(r=>r.json()).then(j=>{window.__pe=j;return 1})", "label": "fetch"}
        open_ = "(async()=>{closeSheet();tab='plan';render();await new Promise(r=>setTimeout(r,200));document.querySelector('[data-a=\"planDlg\"]').click();await new Promise(r=>setTimeout(r,300));const f=pdF();f.sug=1;f.time=0;f.sort='best';pd.m='D';pd.q='';rerSheet();document.getElementById('sheet').scrollTop=0;return 1})()"
        scrollTo = lambda sel: "(()=>{const s=document.getElementById('sheet'),e=document.querySelector('%s');s.scrollTop=e.offsetTop-80;return 1})()" % sel
        steps = [fetch, {"eval": HELP, "label": "phelp"}, {"eval": DOM, "label": "dom"}]
        steps += [{"eval": open_}] + shot("plan-1-picker-opened.png")
        steps += [{"eval": "(()=>{document.querySelector('#pfc [data-a=\"pRole\"][data-k=\"main\"]').click();document.querySelector('#pfc [data-a=\"pProt\"][data-k=\"chicken\"]').click();return 1})()"}, {"eval": scrollTo("#pfc")}] + shot("plan-2-main-chicken-held-line.png")
        steps += [{"eval": "(()=>{document.querySelector('#pdl [data-a=\"pShow\"][data-k=\"held\"]').click();return 1})()"}, {"eval": scrollTo("#pdl")}] + shot("plan-3-held-shown.png")
        steps += [{"eval": "(()=>{document.querySelector('#pdl [data-a=\"pShow\"][data-k=\"\"]').click();document.querySelector('#pfc [data-a=\"pProt\"][data-k=\"\"]').click();document.querySelector('#pfc [data-a=\"pRole\"][data-k=\"\"]').click();document.querySelector('#pfc [data-a=\"pDiet\"][data-k=\"vegetarian\"]').click();document.querySelector('#pfc [data-a=\"pExcl\"][data-k=\"eggs\"]').click();return 1})()"}, {"eval": scrollTo("#pfc")}] + shot("plan-4-vegetarian-no-eggs-not-yet-checked.png")
        steps += [{"eval": open_}, {"eval": "(()=>{document.querySelector('#pfc [data-a=\"pStew\"]').click();return 1})()"}, {"eval": scrollTo("#pfc")}] + shot("plan-7-stews-switch.png")
        steps += [{"eval": "(async()=>{pd.m='B';rerSheet();await new Promise(r=>setTimeout(r,50));document.querySelector('#pfc [data-a=\"pStew\"]').click();document.querySelector('#pfc [data-a=\"pBk\"]').click();return 1})()"}, {"eval": scrollTo("#pfc")}] + shot("plan-8-breakfast-switch-with-suits-breakfast.png")
        steps += [{"eval": ARABIC, "label": "arabic"}, {"eval": scrollTo("#pfc")}] + shot("plan-5-arabic.png") + [{"eval": AR_OFF, "label": "english again"}]
        got, out = TC.browser(port, steps, "plan-run4.json")
        for k in ("dom", "arabic", "english again"):
            if not isinstance(got.get(k), str): sys.exit("the screen run did not finish (%s); output ended: %s" % (k, " | ".join(l[:400] for l in out.splitlines()[-4:])))
        dsteps = [fetch, {"eval": HELP, "label": "phelp"}, {"eval": DESK, "label": "desktop"}, {"eval": scrollTo("#pfc")}] + (shot("plan-6-desktop.png") if shots else [])
        got2, out2 = TC.browser(port, dsteps, "plan-run5.json", 1280, 900, False)
        if not isinstance(got2.get("desktop"), str): sys.exit("the desktop run did not finish: " + " | ".join(l[:400] for l in out2.splitlines()[-4:]))
    finally:
        server.terminate()
    checks = {}
    for k, src in (("dom", got), ("arabic", got), ("desktop", got2)): checks.update(json.loads(src[k]))
    record = {"what": "The Plan tab's recipe picker checked in the app in a headless browser (Stage 3d). Written by plan_check.py.",
              "files": {n: build_dish.sha(os.path.join(APP, n)) for n in ("contains.js", "pfilters.js", "rfilters.js", "app.js", "tools/classify/filters.js", "tools/classify/own.js", "tools/classify/ownrules.js", "tools/classify/classes.js", "tools/classify/dishes.js")},
              "recipes": len(recs) - len(own), "own_test_recipes": len(own), "picker_settings": len(ctxs), "choice_sets": len(sels),
              "combinations": len(cases), "combinations_compared": len(res), "ids_compared": ids, "differences": len(diff),
              "combinations_where_no_choice_gives_the_picker_list_unchanged": same_off,
              "combinations_with_held": sum(1 for c, g in zip(cases, res) if g["h"]), "combinations_with_not_yet_checked": sum(1 for c, g in zip(cases, res) if g["u"]),
              "combinations_with_a_switch": sum(1 for c in cases if c["sel"]["bk"] or c["sel"]["stew"]),
              "lists_with_a_recipe_twice": sum(1 for g in res if len(g["l"]) != len(set(g["l"]))),
              "checks": {k: v[0] for k, v in sorted(checks.items())}, "checks_failed": sorted(k for k, v in checks.items() if not v[0])}
    json.dump(record, open(P("plan-check.json"), "w", encoding="utf8", newline="\n"), indent=1, sort_keys=True, ensure_ascii=False)
    for k, v in sorted(checks.items()): print(("  ok   " if v[0] else "  FAIL ") + k + ("" if v[0] else "   -> " + v[1]))
    print(json.dumps({k: v for k, v in record.items() if k not in ("files", "checks", "what")}, indent=1, ensure_ascii=False))
    problems = []
    if diff: problems.append("%d combinations differ from the reference, first: %s" % (len(diff), diff[:3]))
    if record["lists_with_a_recipe_twice"]: problems.append("a list holds a recipe twice")
    if same_off != len(cases): problems.append("with no choice the picker's list changed in %d combinations" % (len(cases) - same_off))
    if record["checks_failed"]: problems.append("screen checks failed: %s" % record["checks_failed"])
    if record["recipes"] != 5306 or len(res) != len(cases) or len(checks) < 60: problems.append("wrong number of recipes, combinations or checks (%d, %d, %d)" % (record["recipes"], len(res), len(checks)))
    if problems: print("\nFAILED\n" + "\n".join(problems)); sys.exit(1)
    print("\nOK: the Plan tab's picker matches the reference on every combination; every screen, Arabic, layout and saved-data check passed")

if __name__ == "__main__": main()
