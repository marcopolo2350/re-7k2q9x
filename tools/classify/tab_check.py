"""Stage 3c: the Recipes tab, checked in the real app in a headless browser.

    python tools/classify/tab_check.py [screenshot-folder]      (after tools/classify/export.py; needs Node and Microsoft Edge)

The app runs with its isolated test storage (?testenv=1) and a set of made-up "own" recipes. Checked:
  1. Results. For several hundred combinations of the new choices (dish type, protein, diet, leave out, the two
     attributes, with time, cuisine and the meal row), the list the tab computes, its held list and its not-yet-checked list
     must equal filter_reference.py's answer, id for id.
  2. The screen. Real taps on the chips and buttons: counts, the held line and its list, the not-yet-checked line and its
     list, the Filters panel, Clear filters, older saved choices, the finer chips, the meal row, the search sheet left alone.
  3. Arabic. Every new label, line and chip is in Arabic, right to left, with the same results.
  4. Layout at phone width (390) and desktop width (1280): no sideways scrolling, chips at least 44 px tall.
  5. Search. Searches that leave something out against word lists written in this file. Every recipe is the first result for its own full title; the 21 titles that used to be hidden; and for a
     sample of ordinary queries the results are exactly what the search before this stage returned, apart from the title matches
     now placed first (search-before-stage3c.js.txt is search.js as released in v5.28.3).
  6. Saved data. Nothing the app stores (favorites, ratings, notes, plan, own recipes, pantry) changes while filtering.

Writes tab-check.json. Exits 1 on any failure.
"""
import itertools, json, os, re, socket, subprocess, sys, time, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.dirname(os.path.dirname(HERE)); sys.path.insert(0, HERE)
import build, build_dish, filter_reference as FR, filter_parity as FP
P = build_dish.P
ROLES = FR.ROLES
PROT = ["chicken", "beef", "beef:steak", "pork", "lamb & goat", "turkey", "duck & other poultry", "fish", "shellfish"]
DIET = ["vegetarian", "vegan"]
EXCL = ["seafood", "fish", "shellfish", "chicken", "turkey", "duck & other poultry", "beef", "pork", "lamb & goat", "eggs", "dairy", "gluten", "nuts"]
KNOWN21 = [53206, 53347, 200776, 201520, 201521, 201522, 201523, 201524, 201528, 201631, 202433, 210007, 210084, 210089, 210341, 210368, 210588, 220054, 220168, 220194, 220210]
OPS = ["chicken under 30", "not spicy curry", "beef", "chicken soup", "koshari", "no", "without", "chicken in 20 minutes", "soup under an hour", "no bake", "no churn",
       "no cook", "no knead bread", "free range chicken", "fat free", "creamy pasta", "garlic and potatoes", "egyptian dinner", "something sweet", "christmas cookies", "eggs", "butter", "nuts"]
# Searches that leave something out changed on purpose (they used to return recipes that contain it). They are checked against the
# words written here, not against the search's own rules: no result may have one of the words in an ingredient, note or step.
NUT = "almonds?|walnuts?|pecans?|cashews?|pistachios?|hazelnuts?|peanuts?"; EGG = "eggs?|yolks?"; FLESH = "chicken|beef|pork|lamb|turkey|bacon|ham"
LEAVE = [["no dairy", "milk|butter|cream|cheese|yogh?urt|ghee|parmesan|mozzarella|ricotta|feta"], ["dessert without eggs", EGG + "|mayonnaise"], ["egg free", EGG], ["eggless cake", EGG],
         ["gluten free bread", "flour|wheat|barley|rye|couscous|semolina|spaghetti|soy sauce"], ["gluten free cake", "flour|wheat|semolina|breadcrumbs"], ["no flour", "flour"],
         ["chicken without nuts", NUT], ["soup no cream", "cream"], ["pasta no cheese", "cheese|parmesan|mozzarella|cheddar|ricotta"], ["salad minus onion", "onions?|shallots?|scallions?"],
         ["rice no meat", FLESH], ["bread without yeast", "yeast"], ["no salt", "salt"], ["cake except chocolate", "chocolate"], ["sugar free", "sugar"],
         ["vegetarian dinner", FLESH + "|shrimp|salmon|tuna|gelatin|anchov(?:y|ies)|fish sauce"], ["vegan soup", FLESH + "|shrimp|butter|cheese|honey|" + EGG],
         ["بدون بيض", EGG], ["بدون مكسرات", NUT], ["خالي من الجلوتين", "flour|wheat|barley|couscous|semolina|soy sauce"], ["من غير زبدة", "butter|ghee"], ["نباتي", FLESH + "|shrimp|salmon|tuna|gelatin"]]
# A result may hold one of the words only if this recipe and this word were read and are listed here with the reason (AI-read, 2026-12-24).
REVIEWED = {(3187, "cream"): "the thick cream of coconut milk", (3193, "cream"): "the thick cream of coconut milk", (53571, "cream"): "an ice cream scoop, the tool",
            (200059, "cream"): "blend eggs until it becomes a cream", (200150, "milk"): "the milk is rice or soy milk", (200322, "cream"): "cream sherry, a wine",
            (201671, "milk"): "the milk is soy milk", (202316, "butter"): "veggie butter", (202420, "milk"): "a milk tin as a measure", (202428, "milk"): "the milk is coconut milk",
            (210453, "cheese"): "vegan cheese, cheese-like", (210769, "cream"): "an ice cream maker, the tool", (52794, "eggs"): "flax eggs",
            (200334, "egg"): "the shape of an egg roll", (202195, "egg"): "a motion used for egg whites, sushi rice", (202451, "egg"): "butter as big as an egg",
            (200372, "flour"): "potato flour", (201494, "flour"): "masa (corn) flour", (53439, "flour"): "corn flour", (53422, "flour"): "sticky rice flour", (53325, "flour"): "cornmeal",
            (220221, "flour"): "rice flour", (200676, "flour"): "gram flour", (201099, "flour"): "teff flour", (201191, "flour"): "sago and rice flour", (201361, "flour"): "maize flour",
            (201606, "flour"): "black gram flour", (202056, "flour"): "millet flour", (202292, "flour"): "rice flour", (202353, "flour"): "tapioca flour", (201646, "flour"): "ground peanut",
            (3160, "peanut"): "the colour of the roux", (201552, "walnut"): "a size", (200274, "walnut"): "a size", (201303, "walnut"): "a size and shape",
            (210913, "almond"): "one of four flavours the pudding powder may have",
            (210891, "lamb"): "lamb's lettuce", (210512, "lamb"): "lamb's lettuce", (210601, "lamb"): "lamb's lettuce", (210193, "lamb"): "lamb's lettuce",
            (201172, "chicken"): "chicken eggs", (201218, "chicken"): "chicken eggs", (200208, "chicken"): "chicken eggs", (202266, "chicken"): "chicken eggs", (202415, "chicken"): "chicken eggs",
            (200916, "bacon"): "imitation bacon bits, soy", (210713, "beef"): "vegetable broth is the first choice, beef broth another", (210713, "chicken"): "vegetable broth is the first choice, chicken broth another"}
EGGPLANT = {52816, 52817, 53073, 53074, 53094, 53374, 53430}   # "egg plants", written as two words
REVIEWED.update({(i, "egg"): "egg plants" for i in EGGPLANT})
# phrases that hold one of those words without being the thing; taken out before looking
HARMLESS = ["(?:peanut|almond|cashew|cocoa|cacao|shea|nut|seed|apple|sunflower|pumpkin|vegan|vegetable|plant(?:-based)?|soy|soya|oat|rice|coconut|hemp|dairy[- ]free|non[- ]?dairy) (?:butters?|milks?|cream(?:er)?|yogh?urt|cheese)",
            "cream of (?:tartar|coconut)", "butter(?:ed)? (?:beans?|lettuce|knife|knives)", "(?:cream|creamed) (?:together|the|until)", "cheese ?cloths?",
            "(?:rice|corn|tapioca|almond|coconut|chickpea|gram|potato|cassava|teff|sorghum|millet|oat|soy|buckwheat|garbanzo|bean|besan|maize|quinoa|plantain|yam|amaranth|gluten-free(?: all[- ]purpose)?|gluten free(?: all[- ]purpose)?|wheat-free) flours?",
            "(?:walnut|egg|hazelnut|almond|pea)[- ](?:sized?|shaped)", "size of (?:an? |small |large |a small |a large )?[a-z]+", "garden eggs?", "like (?:an? )?[a-z]+", "consistency of [a-z]+ [a-z]+",
            "(?:no|not|without|instead of|never|omit)(?: any| the| using| adding)? [a-z]+", "(?:gluten|dairy|egg|nut|wheat|sugar)[- ]free", "sugar snap", "ham hands", "beef(?:steak)? tomato(?:es)?"]

HELP = """(()=>{ window.__err=[]; addEventListener('error',e=>__err.push(String(e.message)));
  const g=document.getElementById('gate'); if(g) g.remove();
  window.__T={ f0:()=>({cu:'',course:'',mn:'',method:'',time:0,pantry:'',occ:'',fav:false,nu:false,eq:false,part:0,meal:'',taste:'',roles:[],prot:[],diet:[],excl:[],bk:false,stew:false}),
    reset(){ const RS=V525.RS(); RS.q=''; RS.chips=[]; RS.sort='alpha'; RS.lim=30; RS.show=''; RS.f=this.f0(); },
    run(c){ this.reset(); Object.assign(V525.RS().f,JSON.parse(JSON.stringify(c))); const r=V525.rsCompute(), ids=L=>L.map(x=>x.id); return {l:ids(r.L),h:ids(r.held),u:ids(r.unchecked)} } };
  return 1 })()"""
FACTS2 = "JSON.stringify({meal:{breakfast:RECIPES.filter(r=>MEALX.ok(r,'breakfast','')).map(r=>r.id),dinner:RECIPES.filter(r=>MEALX.ok(r,'dinner','')).map(r=>r.id)}})"
RUN = "JSON.stringify(__tc.slice(%d,%d).map(c=>__T.run(c)))"

DOM = r"""(async()=>{ const out={}; const ok=(n,c,i)=>{out[n]=[!!c,String(i==null?'':i).slice(0,400)]}; const E=__exp, RS=V525.RS();
 try {
 const total=()=>RLAST.L.length, shown=()=>{const t=document.querySelector('.rs-count').textContent,m=t.match(/of (\d+) recipes/)||t.match(/^(\d+) recipe/);return m?+m[1]:-1};
 const chipN=(row,k)=>{const b=document.querySelector('.'+row+' .chip[data-k="'+k+'"]');return b&&b.querySelector('.dt-c')?+b.querySelector('.dt-c').textContent:null};
 const click=sel=>{const e=document.querySelector(sel);if(!e)throw new Error('missing '+sel);e.click()};
 const listIds=()=>[...document.querySelectorAll('#rsList [data-a="dOpen"]')].map(x=>+x.dataset.id).sort((a,b)=>a-b);
 const first=()=>[...document.querySelectorAll('#rsList .rg-m, #rsList .dt-m')].map(x=>x.textContent.split(' · ')[0]);
 const OLD=Object.keys(DTAG).filter(k=>DTAG[k][0]==='course').map(k=>DTAG[k][1]), NEW=Object.values(RFILTER.ROLE_NAMES);
 const snap=()=>JSON.stringify(S);
 __T.reset(); RS.sort='rel'; tab='recipes'; render(); const before=snap();
 ok('1 the tab shows the whole library with nothing chosen', total()===E.all && shown()===E.all, total()+' '+shown()+' / '+E.all);
 ok('1 eleven dish chips, each with the count the tables give', E.roles.length===11 && E.roles.every(([k,n])=>chipN('rf-roles',k)===n), E.roles.map(([k,n])=>k+' '+chipN('rf-roles',k)+'/'+n).join(', '));
 ok('1 nine protein chips with the table counts', E.prot.every(([k,n])=>chipN('rf-prot',k)===n), E.prot.map(([k,n])=>k+' '+chipN('rf-prot',k)+'/'+n).join(', '));
 ok('1 vegetarian and vegan chips with the table counts', E.diet.every(([k,n])=>chipN('rf-prot',k)===n), E.diet.map(([k,n])=>k+' '+chipN('rf-prot',k)+'/'+n).join(', '));
 { const t=[...document.querySelectorAll('.rf-roles .chip')].map(b=>b.firstChild.textContent.trim()); ok('1 dish chips are named Main ... Sauces & dips ... Basics', ['All dish types','Main','Dessert','Soup','Side','Salad','Bread','Appetizer','Sauces & dips','Drink','Snack','Basics'].every(x=>t.includes(x)), t.join(' | ')); }
 ok('1 no line about held or unchecked recipes before a choice is made', !document.querySelector('.rf-note'));
 click('.rf-roles .chip[data-k="main"]'); click('.rf-prot .chip[data-k="chicken"]');
 ok('2 Chicken + Main: the count', total()===E.cm.l && shown()===E.cm.l, total()+'/'+E.cm.l);
 ok('2 both chips show as chosen', document.querySelector('.rf-roles .chip[data-k="main"]').getAttribute('aria-pressed')==='true' && document.querySelector('.rf-prot .chip[data-k="chicken"]').classList.contains('on'));
 { const n=document.querySelector('.rf-note'); ok('2 the held line gives the number that match the other choices', !!n && n.textContent.startsWith(E.cm.h+' more recipe') && /not sorted by dish type yet/.test(n.textContent), n&&n.textContent);
   const u=[...document.querySelectorAll('.rf-note')].filter(x=>/Not yet checked/.test(x.textContent)); ok('2 own recipes: not-yet-checked line only when one cannot be settled', E.cm.u ? u.length===1 && u[0].textContent.includes(E.cm.u+' of your own') : u.length===0, u.map(x=>x.textContent).join('|')+' / '+E.cm.u); }
 ok('2 the other dish counts follow the protein', chipN('rf-roles','soup')===E.chickenSoup, chipN('rf-roles','soup')+'/'+E.chickenSoup);
 ok('2 cards carry the table dish type, never the old guess', first().length>0 && first().every(x=>!OLD.includes(x)), first().slice(0,6).join(' | '));
 ok('2 no card line starts with a stray separator', ![...document.querySelectorAll('#rsList .rg-m, #rsList .dt-m')].some(x=>/^\s*·/.test(x.textContent)));
 click('.rf-note [data-a="rShow"]');
 ok('3 Show them lists exactly the held recipes', RS.show==='held' && JSON.stringify(listIds())===JSON.stringify(E.cm.hid), listIds().join(',')+' / '+E.cm.hid.join(','));
 ok('3 a held recipe shows no dish type on its card', first().every(x=>!OLD.includes(x)&&!NEW.includes(x)), first().join(' | '));
 ok('3 the line says the dish type is not confirmed', /has not been confirmed yet/.test(document.querySelector('.rf-note').textContent));
 ok('3 the count shows the held number', shown()===E.cm.h, shown());
 click('.rf-note [data-a="rShow"]');
 ok('3 Back to results returns the list', RS.show==='' && total()===E.cm.l, total());
 click('.rf-roles .chip[data-k="soup"]');
 ok('4 two dish types widen (Main or Soup)', total()===E.cms.l, total()+'/'+E.cms.l);
 ok('4 a recipe with two dish types is listed once', new Set(RLAST.L.map(r=>r.id)).size===RLAST.L.length);
 click('.rf-roles .chip[data-k=""]');
 ok('5 All dish types clears the dish choice only', RS.f.roles.length===0 && RS.f.prot.join()==='chicken' && total()===E.c.l, total()+'/'+E.c.l);
 click('.rf-prot .chip[data-k=""]'); click('.rf-prot .chip[data-k="beef:steak"]'); click('.rf-roles .chip[data-k="main"]');
 ok('5 Steak + Main', total()===E.sm.l, total()+'/'+E.sm.l);
 click('.rf-prot .chip[data-k="chicken"]');
 ok('5 two proteins widen (Steak or Chicken mains)', total()===E.scm.l, total()+'/'+E.scm.l);
 click('.rf-prot .chip[data-k=""]'); click('.rf-roles .chip[data-k=""]');
 click('.rf-prot .chip[data-k="vegetarian"]'); click('[data-a="rFilt"]');
 { const p=document.getElementById('rsFilt');
   ok('6 Filters panel: the two older lists are gone', !!p && !p.querySelector('select[data-k="course"]') && !p.querySelector('select[data-k="mn"]') && !/Any dish type|Any main ingredient/.test(p.textContent));
   ok('6 Filters panel: Leave out comes first', p.firstElementChild.classList.contains('rf-grp'));
   ok('6 Filters panel: the other filters are all still there', ['Cuisine','Cooking method','Cooking time','Pantry','Holiday or occasion','Cookbook part','Only what my kitchen can make','Recently added only','Favorites only'].every(x=>p.textContent.includes(x)));
   ok('6 Filters panel: thirteen leave-out chips, gluten and nuts among them', p.querySelectorAll('[data-a="rExcl"]').length===13 && ['gluten','nuts','eggs','dairy'].every(k=>p.querySelector('[data-a="rExcl"][data-k="'+k+'"]')));
   ok('6 Filters panel: stew and breakfast switches', !!p.querySelector('[data-ch="rStew"]')&&!!p.querySelector('[data-ch="rBk"]'));
   ok('6 Filters panel: the note says how many recipes are not sorted yet', p.querySelector('.rf-about').textContent.includes(E.heldAll+' recipes are not sorted by dish type yet'), p.querySelector('.rf-about').textContent.slice(0,200)); }
 click('#rsFilt [data-a="rExcl"][data-k="eggs"]');
 ok('6 Vegetarian, leave out eggs', total()===E.ve.l, total()+'/'+E.ve.l);
 ok('6 the Filters button counts the leave-out choice', (document.querySelector('.dt-fb .dt-badge')||{}).textContent==='1');
 { const o=[...document.querySelectorAll('#rsFilt select[data-k="cu"] option')].find(x=>x.value===E.veCu[0]); ok('6 cuisine counts in the panel follow the new choices', !!o && o.textContent.includes('('+E.veCu[1]+')'), o&&o.textContent); }
 { const t=[...document.querySelectorAll('.rf-note')].map(x=>x.textContent); ok('7 recipes that may contain eggs get their own line with their number', t.some(x=>/Not yet checked/.test(x)&&x.includes(E.ve.u+' more recipe')&&/may contain/.test(x)), t.join(' || ')+' / '+E.ve.u);
   ok('7 the screen says it goes by the ingredient list and is not an allergy check', t.some(x=>/ingredient list/.test(x)&&/not an allergy check/.test(x)), t.join(' || ')); }
 ok('7 a settled own recipe is listed like any other', E.ve.ownIn.every(id=>RLAST.L.some(r=>r.id===id)) && E.ve.ownOut.every(id=>!RLAST.L.some(r=>r.id===id)), 'in '+E.ve.ownIn+' out '+E.ve.ownOut);
 click('.rf-note [data-a="rShow"][data-k="unchecked"]');
 ok('7 Show them lists the recipes that may contain eggs', RS.show==='unchecked' && shown()===E.ve.u && listIds().length>0 && listIds().every(id=>E.ve.uid.includes(id)), shown()+' / '+E.ve.u);
 click('.rf-note [data-a="rShow"]'); click('#rsFilt [data-a="rExcl"][data-k="eggs"]');
 for(const k of ['gluten','nuts','dairy']){ click('#rsFilt [data-a="rExcl"][data-k="'+k+'"]'); ok('7 leave out '+k+': the count and the not-yet-checked number', total()===E.vx[k].l && RLAST.unchecked.length===E.vx[k].u, total()+' '+RLAST.unchecked.length+' / '+E.vx[k].l+' '+E.vx[k].u); click('#rsFilt [data-a="rExcl"][data-k="'+k+'"]'); }
 click('#rsFilt [data-a="rExcl"][data-k="seafood"]');
 { const t=[...document.querySelectorAll('.rf-note')].map(x=>x.textContent); ok('7 own recipes that cannot be settled get their own line', E.vs.u>0 && t.some(x=>/Not yet checked/.test(x)&&x.includes(E.vs.u+' of your own')), t.join(' || ')); ok('7 leaving out seafood shows no allergy line', !t.some(x=>/allergy/.test(x))); }
 click('.rf-note [data-a="rShow"][data-k="unchecked"]');
 ok('7 Show them lists exactly the not-yet-checked own recipes', RS.show==='unchecked' && JSON.stringify(listIds())===JSON.stringify(E.vs.uid), listIds().join(',')+' / '+E.vs.uid.join(','));
 ok('7 the line says nothing is assumed', /Nothing is assumed/.test(document.querySelector('.rf-note').textContent));
 click('.rf-note [data-a="rShow"]');
 click('.rf-prot .chip[data-k="vegetarian"]'); click('.rf-roles .chip[data-k="main"]');
 ok('8 Main, leave out seafood', total()===E.mxs.l, total()+'/'+E.mxs.l);
 ok('8 nothing left in has fish or shellfish in any role', RLAST.L.every(r=>{const p=(r.mine?RF.ownRow(r):RCLASS.r[r.id])||{};const a=[].concat(p.m||[],p.n||[],p.f||[],p.fg||[]);return !a.includes('fish')&&!a.includes('shellfish')}));
 document.querySelector('#rsFilt [data-ch="rStew"]').click();
 ok('8 the stew switch narrows further', RS.f.stew===true && total()===E.mxsStew.l, total()+'/'+E.mxsStew.l);
 click('[data-a="rFiltReset"]');
 ok('8 Clear filters clears every new choice', RS.f.roles.length+RS.f.prot.length+RS.f.diet.length+RS.f.excl.length===0 && !RS.f.bk && !RS.f.stew && total()===E.all, total());
 if(document.getElementById('rsFilt')) A.rFilt();
 RS.f.course='soups'; RS.f.mn='chicken'; rsRefresh();
 ok('9 a choice saved by the older lists is carried over', RS.f.course===''&&RS.f.mn===''&&RS.f.roles.join()==='soup'&&RS.f.prot.join()==='chicken'&&total()===E.chickenSoup, JSON.stringify([RS.f.roles,RS.f.prot,total()]));
 __T.reset(); RS.sort='rel'; rsRefresh();
 RS.chips=['cookies']; rsRefresh();
 ok('10 the finer chips still work (Cookies)', total()>0 && total()===RECIPES.filter(r=>hasTag(r,'cookies')).length, total());
 RS.f.roles=['dessert']; rsRefresh();
 ok('10 a finer chip combines with a dish type', total()>0 && total()===E.cookieDessert, total()+'/'+E.cookieDessert);
 __T.reset(); RS.sort='rel'; RS.f.meal='breakfast'; rsRefresh();
 ok('11 the Breakfast / Lunch / Dinner row is unchanged', !!document.querySelector('.rs-meals') && total()===RECIPES.filter(r=>MEALX.ok(r,'breakfast','')).length, total());
 __T.reset(); RS.sort='rel'; rsRefresh();
 { const fp=filtersPanel({list:RECIPES.slice()}); ok('12 the search sheet keeps its own Dish type and Main ingredient lists', /Dish type/.test(fp)&&/Main ingredient/.test(fp)); }
 RS.f.roles=['main']; ok('12 a choice made here does not leak into the search sheet', applyFilters(RECIPES.slice()).length===RECIPES.length); RS.f.roles=[];
 RS.q='chicken'; RS.f.roles=['soup']; rsRefresh();
 ok('13 search words and a dish type work together', total()>0 && RLAST.L.every(r=>RF.eng().facts(r).roles.includes('soup')), total());
 __T.reset(); RS.sort='rel'; rsRefresh();
 ok('14 no sideways scrolling', document.documentElement.scrollWidth<=innerWidth+1, document.documentElement.scrollWidth+' / '+innerWidth);
 ok('14 every new chip is at least 44 px tall', [...document.querySelectorAll('.rf-roles .chip,.rf-prot .chip')].every(b=>b.getBoundingClientRect().height>=43.5));
 ok('15 nothing the app saves changed while filtering', snap()===before);
 ok('15 only test storage was written', !Object.keys(localStorage).includes('roses-eats-v1'), Object.keys(localStorage).join(','));
 ok('16 no script error', __err.length===0, __err.join(' | '));
 } catch(e) { out['the screen checks ran to the end']=[false,String(e&&e.stack||e).slice(0,400)]; }
 return JSON.stringify(out) })()"""

ARABIC = r"""(async()=>{ const out={}; const ok=(n,c,i)=>{out[n]=[!!c,String(i==null?'':i).slice(0,400)]}; const E=__exp, RS=V525.RS();
 try {
 await LANG.set('ar'); await new Promise(r=>setTimeout(r,1500)); __T.reset(); RS.sort='rel'; tab='recipes'; render(); await new Promise(r=>setTimeout(r,800));
 const latin=s=>/[A-Za-z]/.test(s), arab=s=>/[\u0600-\u06FF]/.test(s);
 const texts=sel=>[...document.querySelectorAll(sel)].map(x=>x.textContent.trim());
 ok('A the page is right to left', document.documentElement.dir==='rtl');
 ok('A dish chips are in Arabic', texts('.rf-roles .chip').length===12 && texts('.rf-roles .chip').every(t=>arab(t)&&!latin(t)), texts('.rf-roles .chip').join(' | '));
 ok('A protein and diet chips are in Arabic', texts('.rf-prot .chip').length===12 && texts('.rf-prot .chip').every(t=>arab(t)&&!latin(t)), texts('.rf-prot .chip').join(' | '));
 document.querySelector('.rf-roles .chip[data-k="main"]').click(); document.querySelector('.rf-prot .chip[data-k="chicken"]').click();
 ok('A the same results in Arabic (Chicken + Main)', RLAST.L.length===E.cm.l && RLAST.held.length===E.cm.h, RLAST.L.length+' '+RLAST.held.length);
 { const t=texts('.rf-note'); ok('A the held line is in Arabic with the number', t.length>=1 && t.every(x=>arab(x)&&!latin(x)) && t[0].includes(String(E.cm.h)), t.join(' || ')); }
 await new Promise(r=>setTimeout(r,700));
 ok('A card dish types are in Arabic', [...document.querySelectorAll('#rsList .rg-m')].slice(0,6).every(x=>arab(x.textContent.split(' · ')[0])), [...document.querySelectorAll('#rsList .rg-m')].slice(0,3).map(x=>x.textContent).join(' | '));
 document.querySelector('.rf-note [data-a="rShow"]').click();
 { const t=texts('.rf-note'); ok('A the open held list explains itself in Arabic', RS.show==='held' && arab(t[0]) && !latin(t[0]), t.join(' || ')); }
 document.querySelector('.rf-note [data-a="rShow"]').click();
 document.querySelector('.rf-prot .chip[data-k=""]').click(); document.querySelector('.rf-roles .chip[data-k=""]').click(); document.querySelector('.rf-prot .chip[data-k="vegetarian"]').click();
 document.querySelector('[data-a="rFilt"]').click();
 { const g=document.querySelector('#rsFilt .rf-grp'), a=document.querySelector('#rsFilt .rf-about'), tg=[...document.querySelectorAll('#rsFilt label[data-noi18n]')].map(x=>x.textContent.trim());
   ok('A leave-out chips and hint are in Arabic', !!g && arab(g.textContent) && !latin(g.textContent), g&&g.textContent.slice(0,200));
   ok('A the two switches are in Arabic', tg.length===2 && tg.every(t=>arab(t)&&!latin(t)), tg.join(' | '));
   ok('A the note is in Arabic with the held number', !!a && arab(a.textContent) && !latin(a.textContent) && a.textContent.includes(String(E.heldAll)), a&&a.textContent.slice(0,160)); }
 document.querySelector('#rsFilt [data-a="rExcl"][data-k="eggs"]').click();
 { const t=texts('.rf-note'); ok('A the not-yet-checked line is in Arabic', RLAST.L.length===E.ve.l && t.some(x=>arab(x)&&!latin(x)&&x.includes('لم يتم التحقق بعد')), t.join(' || ')); }
 ok('A no sideways scrolling in Arabic', document.documentElement.scrollWidth<=innerWidth+1, document.documentElement.scrollWidth+' / '+innerWidth);
 } catch(e) { out['the Arabic checks ran to the end']=[false,String(e&&e.stack||e).slice(0,400)]; }
 return JSON.stringify(out) })()"""
AR_OFF = "(async()=>{ try{ if(document.getElementById('rsFilt')) A.rFilt(); __T.reset(); await LANG.set('en'); await new Promise(r=>setTimeout(r,800)); V525.RS().sort='rel'; tab='recipes'; render(); }catch(e){ return String(e) } return LANG.cur() })()"

TITLES = """(()=>{ const L=RECIPES.slice(%d,%d), bad=[]; L.forEach(r=>{ const t=SEARCH.norm(r.n); if(!t) return; const a=SEARCH.run(r.n,'recipes',true).recipes; if(!a.length||a[0].e.title!==t||!a.some(x=>x.id===r.id)) bad.push(r.id) }); return JSON.stringify({n:L.length,bad}) })()"""
TABTITLES = """(()=>{ const ids=%s, bad=[]; ids.forEach(id=>{ const r=R_(id); __T.reset(); V525.RS().q=r.n; V525.RS().sort='rel'; const L=V525.rsCompute().L; if(!L.length||SEARCH.norm(L[0].n)!==SEARCH.norm(r.n)||!L.some(x=>x.id===id)) bad.push(id) }); __T.reset(); return JSON.stringify({n:ids.length,bad}) })()"""
# a recipe whose source gives a longer time than the limit is no longer listed (v5.30.0); nothing else may change for these
OLDCMP = """(()=>{ const LIM={'chicken under 30':30,'chicken in 20 minutes':20,'soup under an hour':60}, Q=__oq.slice(%d,%d), bad=[], skip=[]; let moved=0; Q.forEach(q=>{ const o=SEARCH_OLD.run(q,'recipes',true).recipes.map(x=>x.id).filter(id=>!LIM[q]||tFits(R_(id),LIM[q])), nw=SEARCH.run(q,'recipes',true).recipes;
  if(HAS.parse(q)){skip.push(q);return} const lead=nw.filter(x=>x.s>=500).map(x=>x.id), rest=nw.filter(x=>x.s<500).map(x=>x.id), L=new Set(lead); const want=o.filter(id=>!L.has(id));
  if(lead.length) moved++; if(rest.length!==want.length||rest.some((x,i)=>x!==want[i])||nw.slice(0,lead.length).some(x=>x.s<500)) bad.push(q) }); return JSON.stringify({n:Q.length-skip.length,moved,bad,skip}) })()"""
LEAVERUN = r"""(()=>{ const out=[], H=new RegExp('\\b(?:'+%s.join('|')+')\\b','g'), OK=new Set(%s);
 for(const [q,w] of %s){ const rx=new RegExp('\\b(?:'+w+')\\b','g'), R=baseResults(q); const bad=R.list.filter(r=>!r.mine&&[...r.i.map(x=>Array.isArray(x)?x[2]+', '+(x[3]||''):x.item+', '+(x.note||'')),...stepsOf(r)].some(s=>(s.toLowerCase().replace(H,' ').match(rx)||[]).some(m=>!OK.has(r.id+' '+m)))).map(r=>r.id);
  out.push({q,n:R.list.length,left:R.diet?R.diet.yes+R.diet.unknown:-1,note:R.diet?HAS.note(R.diet):'',bad}) } return JSON.stringify(out) })()""" % (json.dumps(HARMLESS), json.dumps(["%d %s" % k for k in REVIEWED]), json.dumps(LEAVE, ensure_ascii=False))
LAYOUT = r"""(()=>{ const out={}; const ok=(n,c,i)=>{out[n]=[!!c,String(i==null?'':i).slice(0,300)]}; const RS=V525.RS(); const g=document.getElementById('gate'); if(g) g.remove();
 __T.reset(); RS.sort='rel'; tab='recipes'; render();
 ok('D desktop: rows are drawn', document.querySelectorAll('.rf-roles .chip').length===12 && document.querySelectorAll('.rf-prot .chip').length===12);
 document.querySelector('.rf-roles .chip[data-k="main"]').click(); document.querySelector('.rf-prot .chip[data-k="chicken"]').click(); document.querySelector('[data-a="rFilt"]').click();
 ok('D desktop: Chicken + Main', RLAST.L.length===__exp.cm.l && RLAST.held.length===__exp.cm.h, RLAST.L.length);
 ok('D desktop: no sideways scrolling', document.documentElement.scrollWidth<=innerWidth+1, document.documentElement.scrollWidth+' / '+innerWidth);
 ok('D desktop: the held line and the panel are on screen', !!document.querySelector('.rf-note') && !!document.querySelector('#rsFilt .rf-grp'));
 return JSON.stringify(out) })()"""

def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0)); return s.getsockname()[1]

def browser(port, steps, name, width=390, height=844, mobile=True):
    base = [{"go": f"http://localhost:{port}/index.html?testenv=1", "settle": 2500},
            {"until": "window.APP_READY===true && typeof RECIPES!=='undefined' && RECIPES.length>5000", "ms": 60000, "label": "loaded"},
            {"until": "typeof tagsOf==='function' && (()=>{try{return RECIPES.slice(0,50).filter(r=>[...tagsOf(r)].length>0).length>=40}catch(e){return false}})()", "ms": 60000, "label": "tags ready"},
            {"until": FP.READY + " && typeof RF!=='undefined' && !!RF.eng() && typeof MEALX!=='undefined'", "ms": 30000, "label": "engine ready"},
            {"eval": FP.SETUP, "label": "setup"}, {"eval": HELP, "label": "help"}]
    run = P(".input/" + name)
    json.dump({"width": width, "height": height, "mobile": mobile, "steps": base + steps}, open(run, "w", encoding="utf8"))
    out = subprocess.run(["node", os.path.join("tools", "cdp.mjs"), run], cwd=APP, capture_output=True, timeout=3600).stdout.decode("utf8", "replace")
    got = {}
    for line in out.splitlines():
        if line.startswith("{"):
            try: got.update(json.loads(line))
            except ValueError: pass
    return got, out

def tab_cases(cuisines):
    """Choices as the tab keeps them (RS.f fields)."""
    out = []; add = lambda **f: out.append(f)
    for x in ROLES: add(roles=[x])
    for p in PROT: add(prot=[p])
    for d in DIET: add(diet=[d])
    for e in EXCL: add(excl=[e])
    add(bk=True); add(stew=True); add(bk=True, stew=True)
    for x, p in itertools.product(ROLES, PROT): add(roles=[x], prot=[p])
    for x, d in itertools.product(ROLES, DIET): add(roles=[x], diet=[d])
    for x, e in itertools.product(ROLES, EXCL): add(roles=[x], excl=[e])
    for p, e in itertools.product(PROT, EXCL): add(prot=[p], excl=[e])
    for d, e in itertools.product(DIET, EXCL): add(diet=[d], excl=[e]); add(diet=[d], excl=[e], roles=["main"])
    for a, b in itertools.combinations(ROLES, 2): add(roles=[a, b]); add(roles=[a, b], diet=["vegetarian"])
    for a, b in itertools.combinations(PROT, 2): add(prot=[a, b]); add(prot=[a, b], roles=["main"], time=30)
    for a, b in itertools.combinations(EXCL, 2): add(excl=[a, b], roles=["main"])
    add(diet=["vegetarian", "vegan"]); add(excl=list(EXCL)); add(roles=list(ROLES)); add(prot=["chicken"], excl=["chicken"]); add(prot=["chicken"], diet=["vegan"])
    for t in (15, 30, 45, 60):
        add(time=t)
        for x in ROLES: add(time=t, roles=[x])
        for p in PROT: add(time=t, prot=[p], roles=["main"])
        add(time=t, diet=["vegetarian"], excl=["eggs", "dairy"])
    for c in cuisines[:12]:
        add(cu=c, roles=["main"]); add(cu=c, roles=["main"], excl=["seafood"]); add(cu=c, diet=["vegetarian"]); add(cu=c, prot=["chicken", "beef"], roles=["main", "soup"])
    for x in ("main", "soup", "side", "dessert"): add(roles=[x], stew=True); add(roles=[x], bk=True)
    for p in ("chicken", "beef", "fish"): add(prot=[p], stew=True); add(prot=[p], stew=True, excl=["dairy"])
    add(fav=True, roles=["main"]); add(fav=True, diet=["vegetarian"]); add(fav=True, excl=["seafood"])
    for m in ("breakfast", "dinner"):
        add(meal=m, roles=["main"]); add(meal=m, prot=["chicken"]); add(meal=m, diet=["vegetarian"], roles=["main"]); add(meal=m, excl=["seafood"], roles=["main", "side"])
    return out

def to_sel(f):
    s = {"roles": f.get("roles", []), "protein": f.get("prot", []), "diet": f.get("diet", []), "exclude": f.get("excl", []), "bk": f.get("bk", False), "stew": f.get("stew", False)}
    if f.get("time"): s["time"] = f["time"]
    if f.get("cu"): s["cu"] = [f["cu"]]
    if f.get("fav"): s["fav"] = True
    return s

def main():
    shots = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else None
    if shots: os.makedirs(shots, exist_ok=True)
    os.makedirs(P(".input"), exist_ok=True)
    old = open(P("search-before-stage3c.js.txt"), encoding="utf8", newline="").read()   # search.js as released in v5.28.3 (main, e20d557), kept for this comparison
    a = old.index("const SEARCH = (() => {"); b = old.index("})();", old.index("return { run, suggest", a)) + 5
    oldload = old[a:b].replace("const SEARCH = (() => {", "window.SEARCH_OLD = (() => {", 1) + "; typeof SEARCH_OLD"   # run by the test harness itself, not by the page
    port = free_port(); url = f"http://localhost:{port}/index.html"
    server = subprocess.Popen([sys.executable, os.path.join("tools", "serve.py"), str(port)], cwd=APP, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(40):
            try: urllib.request.urlopen(url, timeout=3).read(64); break
            except Exception: time.sleep(0.5)
        else: sys.exit("could not start tools/serve.py")
        got, out = browser(port, [{"eval": FP.FACTS, "label": "facts"}, {"eval": FACTS2, "label": "facts2"}], "tab-run1.json")
        if "facts" not in got or "facts2" not in got: sys.exit("the app did not return its recipe facts; output began: " + out[:600])
        facts = json.loads(got["facts"]); recs = facts["recs"][:-25]; meal = {k: set(v) for k, v in json.loads(got["facts2"])["meal"].items()}
        own = [r for r in recs if r["mine"]]
        own_rows = {r["id"]: (build.own_row(r) if r["i"] else None) for r in own}
        ref = FR.Reference(recs, fav=facts["fav"], own_rows=own_rows)
        cuisines = [c for c, _ in sorted({r["cu"]: sum(1 for x in recs if x["cu"] == r["cu"]) for r in recs if r["cu"]}.items(), key=lambda kv: (-kv[1], kv[0]))]
        cases = tab_cases(cuisines)
        def expect(f):
            r = ref.run(to_sel(f)); m = meal.get(f.get("meal"))
            return {k: sorted(i for i in r[k] if m is None or i in m) for k in "lhu"}
        want = [expect(f) for f in cases]
        json.dump(cases, open(P(".input/tab-cases.json"), "w", encoding="utf8"), ensure_ascii=False)
        ownid = {r["id"] for r in own}
        ex = lambda f: (lambda r: {"l": len(r["l"]), "h": len(r["h"]), "u": len(r["u"]), "hid": r["h"], "uid": r["u"]})(expect(f))
        ve = ex({"diet": ["vegetarian"], "excl": ["eggs"]}); vel = set(expect({"diet": ["vegetarian"], "excl": ["eggs"]})["l"])
        ve["ownIn"] = sorted(ownid & vel); ve["ownOut"] = sorted(ownid - vel)
        cu0 = cuisines[0]
        exp = {"all": len(recs), "heldAll": len(ref.held),
               "roles": [[x, len(expect({"roles": [x]})["l"])] for x in ROLES], "prot": [[p, len(expect({"prot": [p]})["l"])] for p in PROT], "diet": [[d, len(expect({"diet": [d]})["l"])] for d in DIET],
               "cm": ex({"roles": ["main"], "prot": ["chicken"]}), "c": ex({"prot": ["chicken"]}), "cms": ex({"roles": ["main", "soup"], "prot": ["chicken"]}),
               "chickenSoup": len(expect({"roles": ["soup"], "prot": ["chicken"]})["l"]), "sm": ex({"roles": ["main"], "prot": ["beef:steak"]}),
               "scm": ex({"roles": ["main"], "prot": ["beef:steak", "chicken"]}), "ve": ve, "vs": ex({"diet": ["vegetarian"], "excl": ["seafood"]}), "vx": {k: ex({"diet": ["vegetarian"], "excl": [k]}) for k in ("gluten", "nuts", "dairy")}, "veCu": [cu0, len(expect({"diet": ["vegetarian"], "excl": ["eggs"], "cu": cu0})["l"])],
               "mxs": ex({"roles": ["main"], "excl": ["seafood"]}), "mxsStew": ex({"roles": ["main"], "excl": ["seafood"], "stew": True}),
               "cookieDessert": len([i for i in expect({"roles": ["dessert"]})["l"] if "cookies" in ref.rec[i]["tags"]])}
        if not (exp["cm"]["h"] and exp["ve"]["u"] and ve["ownIn"] and ve["ownOut"]): sys.exit("the test recipes do not exercise the held or not-yet-checked lines")
        json.dump(exp, open(P(".input/tab-exp.json"), "w", encoding="utf8"))
        ids = [r["id"] for r in recs if not r["mine"]]
        oq = OPS + [ref.rec[i]["n"] for i in KNOWN21] + [ref.rec[i]["n"] for i in ids[::12]]
        json.dump(oq, open(P(".input/tab-oq.json"), "w", encoding="utf8"), ensure_ascii=False)
        CH = 60; nch = (len(cases) + CH - 1) // CH; SB = 250; nt = (len(recs) + SB - 1) // SB; OB = 60; no = (len(oq) + OB - 1) // OB
        shot = lambda n: [{"wait": 500}, {"shot": os.path.join(shots, n)}] if shots else []
        steps = [{"eval": "Promise.all([fetch('/tools/classify/.input/tab-cases.json').then(r=>r.json()),fetch('/tools/classify/.input/tab-exp.json').then(r=>r.json()),fetch('/tools/classify/.input/tab-oq.json').then(r=>r.json())]).then(a=>{window.__tc=a[0];window.__exp=a[1];window.__oq=a[2];return a[0].length})", "label": "fetch"}]
        steps += [{"eval": RUN % (k * CH, (k + 1) * CH), "label": "case%d" % k} for k in range(nch)]
        steps += [{"eval": DOM, "label": "dom"}]
        steps += [{"eval": "(()=>{__T.reset();V525.RS().sort='rel';tab='recipes';render();scrollTo(0,0);return 1})()"}] + shot("phone-1-recipes-tab.png")
        steps += [{"eval": "(()=>{document.querySelector('.rf-roles .chip[data-k=\"main\"]').click();document.querySelector('.rf-prot .chip[data-k=\"chicken\"]').click();scrollTo(0,0);return 1})()"}] + shot("phone-2-chicken-mains-held-line.png")
        steps += [{"eval": "(()=>{document.querySelector('.rf-note [data-a=\"rShow\"]').click();scrollTo(0,0);return 1})()"}] + shot("phone-3-held-recipes-shown.png")
        steps += [{"eval": "(()=>{document.querySelector('.rf-note [data-a=\"rShow\"]').click();document.querySelector('.rf-prot .chip[data-k=\"\"]').click();document.querySelector('.rf-roles .chip[data-k=\"\"]').click();document.querySelector('.rf-prot .chip[data-k=\"vegetarian\"]').click();A.rFilt();document.querySelector('#rsFilt [data-a=\"rExcl\"][data-k=\"eggs\"]').click();document.getElementById('rsFilt').scrollIntoView();scrollBy(0,-90);return 1})()"}] + shot("phone-4-filters-panel-leave-out.png")
        steps += [{"eval": "(()=>{A.rFilt();document.querySelector('.rs-count').scrollIntoView();scrollBy(0,-300);return 1})()"}] + shot("phone-5-not-yet-checked-line.png")
        steps += [{"eval": "(()=>{document.querySelector('.rf-note [data-a=\"rShow\"][data-k=\"unchecked\"]').click();document.querySelector('.rs-count').scrollIntoView();scrollBy(0,-300);return 1})()"}] + shot("phone-6-not-yet-checked-shown.png")
        steps += [{"eval": "(()=>{__T.reset();V525.RS().sort='rel';V525.RS().q='No-Bake Cheesecake';tab='recipes';render();scrollTo(0,0);return 1})()"}] + shot("phone-7-search-no-bake-cheesecake.png")
        steps += [{"eval": "(()=>{__T.reset();return 1})()"}, {"eval": ARABIC, "label": "arabic"}]
        steps += [{"eval": "(()=>{A.rFilt();scrollTo(0,0);return 1})()"}] + shot("phone-8-arabic.png") + [{"eval": AR_OFF, "label": "english again"}]
        titles = [{"eval": TITLES % (k * SB, (k + 1) * SB), "label": "title%d" % k} for k in range(nt)]
        steps += [{"eval": TABTITLES % json.dumps(KNOWN21 + ids[::40]), "label": "tabtitles"}, {"eval": oldload, "label": "oldsearch"}]
        steps += [{"eval": OLDCMP % (k * OB, (k + 1) * OB), "label": "old%d" % k} for k in range(no)] + [{"eval": LEAVERUN, "label": "leave"}]
        got, out = FP.side_by_side(browser, [(port, steps, "tab-run2.json"), (port, titles[::2], "tab-run2b.json"), (port, titles[1::2], "tab-run2c.json")])
        need = ["case%d" % k for k in range(nch)] + ["dom", "arabic", "tabtitles", "english again"] + ["title%d" % k for k in range(nt)] + ["old%d" % k for k in range(no)]
        missing = [k for k in need if not isinstance(got.get(k), str)]
        if missing: sys.exit("the browser run did not finish (missing %s); output ended: %s" % (missing[:5], " | ".join(l[:400] for l in out.splitlines()[-4:])))
        dsteps = [{"eval": "fetch('/tools/classify/.input/tab-exp.json').then(r=>r.json()).then(j=>{window.__exp=j;return 1})", "label": "fetch"}, {"eval": LAYOUT, "label": "desktop"}]
        dsteps += ([{"eval": "(()=>{scrollTo(0,0);return 1})()"}, {"wait": 600}, {"shot": os.path.join(shots, "desktop-1-chicken-mains-filters-open.png")}] if shots else [])
        got2, out2 = browser(port, dsteps, "tab-run3.json", 1280, 900, False)
        if not isinstance(got2.get("desktop"), str): sys.exit("the desktop run did not finish; output ended: " + " | ".join(l[:400] for l in out2.splitlines()[-4:]))
    finally:
        server.terminate()
    tab = [c for k in range(nch) for c in json.loads(got["case%d" % k])]
    norm = lambda r: {k: sorted(r[k]) for k in "lhu"}
    diff = [(c, {k: (len(w[k]), len(g[k])) for k in "lhu" if w[k] != g[k]}) for c, w, g in zip(cases, want, map(norm, tab)) if w != norm(g)]
    dup = sum(1 for g in tab if len(g["l"]) != len(set(g["l"])))
    checks = {}
    for k, src in (("dom", got), ("arabic", got), ("desktop", got2)): checks.update(json.loads(src[k]))
    tt = [json.loads(got["title%d" % k]) for k in range(nt)]; tabt = json.loads(got["tabtitles"]); oc = [json.loads(got["old%d" % k]) for k in range(no)]; lv = json.loads(got["leave"]); skipped = sorted({q for o in oc for q in o["skip"]})
    record = {"what": "The Recipes tab checked in the app in a headless browser (Stage 3c). Written by tab_check.py.",
              "files": {n: build_dish.sha(os.path.join(APP, n)) for n in ("contains.js", "rfilters.js", "v525.js", "search.js", "discover.js", "tools/classify/filters.js", "tools/classify/own.js", "tools/classify/ownrules.js", "tools/classify/classes.js", "tools/classify/dishes.js")},
              "recipes": len(recs) - len(own), "own_test_recipes": len(own), "combinations": len(cases), "combinations_compared": len(tab),
              "combinations_with_results": sum(1 for w in want if w["l"]), "combinations_with_held": sum(1 for w in want if w["h"]), "combinations_with_not_yet_checked": sum(1 for w in want if w["u"]),
              "ids_compared": sum(len(w[k]) for w in want for k in "lhu"), "differences": len(diff), "lists_with_a_recipe_twice": dup,
              "checks": {k: v[0] for k, v in sorted(checks.items())}, "checks_failed": sorted(k for k, v in checks.items() if not v[0]),
              "search": {"titles_searched": sum(t["n"] for t in tt), "title_not_first_or_missing": sorted(i for t in tt for i in t["bad"]),
                         "titles_tried_in_the_tab": tabt["n"], "tab_title_not_first_or_missing": tabt["bad"],
                         "queries_compared_with_the_search_before": sum(o["n"] for o in oc), "of_those_with_title_matches_moved_first": sum(o["moved"] for o in oc),
                         "queries_that_otherwise_differ": [q for o in oc for q in o["bad"]], "titles_with_diet_words_not_compared": skipped, "leave_out_words_read_and_accepted": {"%d %s" % k: v for k, v in sorted(REVIEWED.items())},
                         "leave_out_searches": [{"q": x["q"], "results": x["n"], "left_out": x["left"], "results_with_the_words": x["bad"]} for x in lv]},
              "numbers": {k: exp[k] for k in ("all", "heldAll", "roles", "prot", "diet")}}
    json.dump(record, open(P("tab-check.json"), "w", encoding="utf8", newline="\n"), indent=1, sort_keys=True, ensure_ascii=False)
    for k, v in sorted(checks.items()): print(("  ok   " if v[0] else "  FAIL ") + k + ("" if v[0] else "   -> " + v[1]))
    print(json.dumps({k: v for k, v in record.items() if k not in ("files", "checks", "what", "numbers")}, indent=1, ensure_ascii=False))
    problems = []
    if diff: problems.append("%d combinations differ from the reference, first: %s" % (len(diff), diff[:3]))
    if dup: problems.append("%d lists hold a recipe twice" % dup)
    if record["checks_failed"]: problems.append("screen checks failed: %s" % record["checks_failed"])
    s = record["search"]
    if s["title_not_first_or_missing"]: problems.append("%d recipes are not first for their own title: %s" % (len(s["title_not_first_or_missing"]), s["title_not_first_or_missing"][:20]))
    if s["tab_title_not_first_or_missing"]: problems.append("in the tab, not first for their own title: %s" % s["tab_title_not_first_or_missing"][:20])
    if s["queries_that_otherwise_differ"]: problems.append("search results changed beyond the title fix for: %s" % s["queries_that_otherwise_differ"][:10])
    if any(x["bad"] for x in lv): problems.append("leave-out searches return recipes that name the thing: %s" % [(x["q"], x["bad"][:12]) for x in lv if x["bad"]])
    quiet = [x["q"] for x in lv if x["n"] < 5 or x["left"] < 1 or not x["note"]]
    if quiet or len(lv) != len(LEAVE): problems.append("leave-out searches that give nothing, leave nothing out or say nothing: %s" % quiet)
    if [q for q in skipped if not re.search(r"\b(no|without|free|vegan|vegetarian|veg|less)\b|less\b|[a-z]free\b", q.lower())]: problems.append("an ordinary title was read as a leave-out search: %s" % skipped)
    if record["recipes"] != 5306 or len(tab) != len(cases) or len(checks) < 55 or got.get("oldsearch") != "object": problems.append("wrong number of recipes, combinations or checks (%d, %d, %d)" % (record["recipes"], len(tab), len(checks)))
    if problems: print("\nFAILED\n" + "\n".join(problems)); sys.exit(1)
    print("\nOK: the Recipes tab matches the reference on every combination; every screen, Arabic, layout, search and saved-data check passed")

if __name__ == "__main__": main()
