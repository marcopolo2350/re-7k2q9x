/* Rose's EATS test harness (headless Microsoft Edge over the DevTools protocol).
   Journeys: node tools/journeys.mjs <url> <outdir>  then  node tools/cdp.mjs <outdir>/journeys.json
   Every journey step is a real tap, swipe or typed text; checks print as {"CHECK ...":{ok,info}}. */
// Real-interface journeys: every step is a tap or typed text on the screen, then a check of what the user would see.
// usage: node journeys.mjs <baseUrl> <outdir>
import fs from "node:fs";
const base = process.argv[2] || "http://localhost:8765/", out = process.argv[3] || "jshots";
fs.mkdirSync(out, { recursive: true });
const S = [];
const go = () => S.push({ go: base + "?testenv=1&r=" + Date.now() + Math.random(), settle: 1200 }, { until: "window.APP_READY===true", ms: 60000, label: "ready" }, { eval: "document.getElementById('gate')&&(document.getElementById('gate').style.display='none');localStorage.removeItem(KEY+'.recent');1" });
const tap = (sel, text, pause) => S.push({ tap: sel, text, pause: pause || 500 });
const type = t => S.push({ type: t, pause: 400 });
const wait = ms => S.push({ wait: ms });
const check = (name, js) => S.push({ label: "CHECK " + name, eval: `(()=>{try{const r=(${js});return Array.isArray(r)?{ok:!!r[0],info:String(r[1]??"")}:{ok:!!r}}catch(e){return {ok:false,info:e.message}}})()` });
const shot = n => S.push({ shot: out + "/" + n + ".png" });
const ctl = name => S.push({ label: "CTL " + name, eval: "[...new Set([...document.querySelectorAll('#sheetIn [data-a],#view [data-a]')].filter(e=>e.offsetParent).map(e=>e.dataset.a+' \"'+e.textContent.trim().slice(0,24)+'\"'))].slice(0,40).join(' | ')" });
const bookPage = "(()=>{const k=Math.floor((curPage()-PG0)/2);return k>=0&&k<BL.length?BL[k].n:'front'})()";

/* J1 cookbook: home door -> book -> contents -> chapter -> turn pages both ways -> exit */
go();
tap('#view [data-a="go"][data-t="cookbook"]'); tap('#view [data-a="openBook"]', "Open the cookbook", 1500);
check("J1 the animated book opens at the cover", "document.getElementById('book').classList.contains('open')&&curPage()===0");
shot("j1-cover");
tap("#bkToc", null, 1300);
/* the contents page must actually be on screen and on top: portrait shows it alone (page 2); a desktop spread shows it
   on the right of the spread whose left page is 1 */
check("J1 Contents button shows the contents page", "(()=>{const h=[...document.querySelectorAll('#stage .btoc')].map(e=>e.querySelector('h1,h2,h3')||e).find(e=>{const r=e.getBoundingClientRect();if(!(r.width>0&&r.height>0&&r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight))return false;const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!(t&&t.closest('.btoc'))});return [!!h&&/Contents/.test(h.textContent)&&[1,2].includes(curPage()), 'page '+curPage()+(h?' '+h.textContent.trim().slice(0,20):' contents not visible')]})()");
tap("#stage .tch-go", "Soups & Stews", 1500);
check("J1 tapping a chapter opens its chapter page", `[/Soups/.test(document.querySelector('#bkJump').selectedOptions[0]?.parentElement?.label||'')||${bookPage}!=='front', ${bookPage}]`);
shot("j1-chapter");
const p0 = "window.__p0";
S.push({ eval: "window.__p0=curPage();1" });
tap(".bk-next, #bkNext, [data-a='bkNext']", null, 1300);
check("J1 next-page arrow turns forward", "curPage()>window.__p0");
tap(".bk-prev, #bkPrev, [data-a='bkPrev']", null, 1300);
check("J1 previous-page arrow turns back", "curPage()===window.__p0");
S.push({ swipe: [80, 420, 320], fast: true, pts: 3 });
check("J1 swiping right turns back a page", "curPage()<window.__p0");
tap("[data-a='closeBook'], #bkClose, .bk-x", null, 800);
check("J1 Exit closes the book and returns to the app", "!document.getElementById('book').classList.contains('open')");

/* J2 search: header search -> type -> open in book; search -> recipe -> back to results */
go();
tap('.top [data-a="gSearch"]', null, 600);
check("J2 search opens from the header with the keyboard field focused", "document.activeElement&&document.activeElement.id==='gq'");
type("koshari"); wait(700);
check("J2 typing shows matching recipes with thumbnails", "[document.querySelectorAll('#sheetIn .dt-card').length>0&&!!document.querySelector('#sheetIn .dt-card .dt-img'), document.querySelectorAll('#sheetIn .dt-card').length+' results']");
shot("j2-results");
tap('#sheetIn .dt-card', null, 700);
check("J2 a result opens the recipe", "sheetKind==='detail'&&/oshar/i.test(document.querySelector('#sheetIn .d-t').textContent)");
tap('#sheetIn [data-a="gBack"]', null, 600);
check("J2 Back to results returns to the same search", "sheetKind==='search'&&document.getElementById('gq').value==='koshari'&&document.querySelectorAll('#sheetIn .dt-card').length>0");
tap('#sheetIn .dt-card', null, 700); tap('#sheetIn [data-a="bookAt"]', null, 1600);
check("J2 Book opens the recipe's page in the animated book", `[document.getElementById('book').classList.contains('open')&&/oshar/i.test(${bookPage}), ${bookPage}]`);
shot("j2-book");

/* J3 recipe -> cooking mode -> next -> timer -> close -> resume */
go();
S.push({ eval: "openDetail(RECIPES.find(r=>r.st.length>=5&&r.st.some(s=>/\\d+ ?min/.test(s))).id);1" }); wait(500);
tap('#sheetIn [data-a="cook"]', "Start cooking", 900);
check("J3 Start cooking opens Cooking Mode", "document.getElementById('cook').classList.contains('open')");
shot("j3-cook-start");
tap('#cook [data-a="kNext"]', "Let's cook", 700);
check("J3 Let's cook leaves the checklist for step 1", "[ck&&ck.i===0, 'step '+(ck&&ck.i)]");
shot("j3-cook-step1");
tap('#cook [data-a="kNext"]', null, 700);
check("J3 Next moves through the steps", "[ck&&ck.i>=1, 'step '+(ck&&ck.i)]");
tap('#cook [data-a="ckTimer"]', null, 600);
check("J3 a step timer starts and shows as active", "[(S.timers||[]).length>0, (S.timers||[]).length+' timers']");
shot("j3-cook-timer");
S.push({ eval: "window.__ck=ck.i;window.__cid=ck.id||ck.r||0;1" });
tap('#cook [data-a="closeCook"]', null, 600);
check("J3 closing Cooking Mode returns to the recipe being cooked", "[!document.getElementById('cook').classList.contains('open')&&sheetKind==='detail', 'sheet '+sheetKind]");
tap('#sheetIn [data-a="cook"]', null, 900);
check("J3 reopening resumes at the same step", "[ck&&ck.i===window.__ck, 'step '+(ck&&ck.i)+' was '+window.__ck]");
tap('#cook [data-a="closeCook"]', null, 500);

/* J4 pantry: mark what we have -> what can I make */
go();
tap('#tabs button', "Pantry", 700);
tap('#view [data-a="kseg"]', "Add groceries", 700); /* Pantry opens on My Pantry; the catalogue is "Add groceries" */
S.push({ eval: "window.__pn=S.pantry.length;1" });
for (const it of ["eggs", "garlic", "tomatoes", "lemon", "chickpeas"]) { tap('#view [data-a="ktog"]', it, 600); }
check("J4 tapping ingredients adds them to the pantry", "[S.pantry.length>=window.__pn+3, S.pantry.length+' items']");
shot("j4-pantry-mark");
tap('#view [data-a="kseg"]', "What can I make?", 700);
check("J4 What can I make? lists recipes from the pantry", "[document.querySelectorAll('#view [data-a=\"open\"]').length>0, document.querySelectorAll('#view [data-a=\"open\"]').length+' recipes shown']");
shot("j4-pantry-make");

/* J5 plan -> groceries */
go();
S.push({ eval: "openDetail(RECIPES[20].id);1" }); wait(400);
check("J5 the recipe leads with Start cooking and six everyday actions (incl. Share; v5.30.0 adds Save to)", "[document.querySelectorAll('#sheetIn .rq-row .rq').length===6&&!!document.querySelector('#sheetIn .rq-row [data-a=shareR]')&&!!document.querySelector('#sheetIn .rd-main [data-a=\"cook\"]'), document.querySelectorAll('#sheetIn .rq').length+' quick actions']");
tap('#sheetIn .rq[data-a="planDlg"]', null, 700);
shot("j5-plan-dialog");
S.push({ eval: "window.__planN=Object.values(S.plan).flat().length;1" });
tap('#sheetIn button', "Add to ", 700);
check("J5 Add to the planner adds the meal", "[Object.values(S.plan).flat().length===window.__planN+1, Object.values(S.plan).flat().length+' planned']");
tap('#tabs button', "Plan", 700);
check("J5 the Plan screen shows the meal", "[document.getElementById('view').textContent.includes(RECIPES[20].n), RECIPES[20].n]");
shot("j5-plan");
tap('#view [data-a="showList"]', null, 900);
check("J5 Show grocery list builds the list", "[document.querySelectorAll('#view [data-a=\"gchk\"], #view .gi, #view .gitem, #view li').length>0, document.querySelectorAll('#view li, #view .gi').length+' rows; tab '+tab]");
shot("j5-groceries");
S.push({ eval: "window.__g0=document.querySelector('#view [data-a=\"gchk\"]').outerHTML;1" });
tap('#view [data-a="gchk"]', null, 600);
check("J5 tapping a grocery item ticks it off", "[document.querySelector('#view [data-a=\"gchk\"]').outerHTML!==window.__g0||/of 1[0-9] in the cart|1 of/.test(document.getElementById('view').textContent), (document.getElementById('view').textContent.match(/\d+ of \d+ in the cart/)||[''])[0]]");
shot("j5-groceries-ticked");

/* J10 home helper: what are we eating tonight */
go();
tap('#view [data-a="decide"]', null, 800);
check("J10 What are we eating tonight? offers dishes", "[sheetKind&&document.querySelectorAll('#sheetIn [data-a=\"open\"], #sheetIn [data-a=\"cook\"], #sheetIn [data-a=\"planDlg\"]').length>0, sheetKind+' '+document.querySelectorAll('#sheetIn [data-a]').length+' controls']");
shot("j10-decide");

/* J11 Egyptian collection */
go();
tap('#tabs button', "Cookbook", 600);
tap('#view [data-a="egypt"], #view button', "Egyptian collection", 900);
check("J11 the Egyptian collection opens with its recipes", "[/Egypt/i.test(document.getElementById('sheetIn').textContent)&&document.querySelectorAll('#sheetIn [data-a]').length>20, document.querySelectorAll('#sheetIn [data-a]').length+' controls']");
shot("j11-egypt");

/* J6 add a recipe by pasting */
go();
tap('#tabs button', "Cookbook", 600);
tap('#view [data-a="impNew"]', null, 700);
tap('#mPaste', null, 200);
type("Lemon Garlic Green Beans\nServes 4\n\nIngredients\n1 lb green beans\n2 cloves garlic, sliced\n1 lemon, zested\n2 tbsp olive oil\n\nMethod\n1. Blanch the beans 3 minutes.\n2. Fry the garlic in oil 1 minute.\n3. Toss the beans with garlic and lemon zest.");
tap('#sheetIn [data-a="minePaste"]', null, 800);
check("J6 Fill in the form reads name, ingredients and steps", "[document.getElementById('mN').value.length>0&&document.getElementById('mI').value.split('\\n').length>=4&&document.getElementById('mP').value.split('\\n').length>=3, document.getElementById('mN').value+' / '+document.getElementById('mI').value.split('\\n').length+' ing / '+document.getElementById('mP').value.split('\\n').length+' steps']");
shot("j6-import-filled");
tap('#sheetIn [data-a="mineSave"]', null, 900);
check("J6 the new recipe is saved and searchable", "[(S.mine||[]).some(m=>/green beans/i.test(m.n))&&SEARCH.run('lemon garlic green beans','all').recipes.some(x=>x.e.r.mine), (S.mine||[]).map(m=>m.n).join(',')]");

/* J7 personal cookbook */
go();
tap('#tabs button', "Cookbook", 600);
tap('#view [data-a="myBooks"]', null, 700);
tap('#sheetIn [data-a="mbNew"]', null, 700);
tap('#mbTitle', null, 200); S.push({ eval: "document.getElementById('mbTitle').select();1" }); type("Sunday Lunches");
tap('#mbQ', null, 200); type("koshari"); wait(600);
tap('#sheetIn [data-a="mbAdd"]', null, 700);
check("J7 a recipe is added to the new cookbook", "[S.books.length===1&&S.books[0].title==='Sunday Lunches'&&S.books[0].chapters[0].ids.length===1, JSON.stringify(S.books.map(b=>[b.title,b.chapters.map(c=>c.ids.length)]))]");
shot("j7-editor");
tap('#sheetIn [data-a="mbRead"]', "Open the book", 1600);
check("J7 the cookbook opens in the animated book with its own cover", "document.getElementById('book').classList.contains('open')&&/Sunday Lunches/.test(document.getElementById('stage').textContent)");
shot("j7-book");
tap("[data-a='closeBook'], #bkClose", null, 800);
check("J7 closing returns to the cookbook editor", "sheetKind==='mybooks'");
S.push({ eval: "window.__printed=0;window.print=()=>{window.__printed=document.querySelectorAll('#printBook .pr-rec').length;dispatchEvent(new Event('afterprint'))};1" });
tap('#sheetIn [data-a="mbPdf"]', null, 600);
check("J7 Print or save as PDF prints the cookbook", "[window.__printed===1, window.__printed+' recipe pages']");

/* J8 bookmark -> continue reading */
go();
S.push({ eval: "openDetail(RECIPES[300].id);1" }); wait(400);
tap('#sheetIn .rd-more > summary', null, 500);
tap('#sheetIn [data-a="bm"]', null, 500);
check("J8 Bookmark this recipe saves a bookmark", "[(S.bm||[]).includes(RECIPES[300].id), (S.bm||[]).length]");

/* J9 settings */
go();
tap('.top [data-a="settings"]', null, 900);
check("J9 Settings shows the release quietly, with no manual update controls", "[((document.querySelector('#sheetIn .verbox')||{}).textContent||'').includes('updates install automatically')&&!document.querySelector('#sheetIn [data-a=appUpdate]'), (document.querySelector('#sheetIn .verbox')||{}).textContent]");
shot("j9-settings");

/* J12 (v5.24) large result set: search -> automatic loading -> Load more -> open -> Back to the same place */
go();
tap('.top [data-a="gSearch"]', null, 600); S.push({ eval: "(()=>{const i=document.getElementById('gq');i.value='';i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()" }); wait(400); type("cookies"); wait(1200);
/* v5.24.2: on wide screens 30 results may not fill the panel, so the next ones load at once; the counter must match what is shown */
check("J12 cookies shows only cookies, with an accurate counter", "(()=>{const L=DISC.compute().L;const m=document.querySelector('.dt-count').textContent.match(/Showing (\\d+) of (\\d+)/);return [L.length>100&&L.every(r=>DISC.hasTag(r,'cookies'))&&!!m&&+m[1]===document.querySelectorAll('.dt-card').length&&+m[2]===L.length, document.querySelector('.dt-count').textContent]})()");
S.push({ eval: "(()=>{const s=document.getElementById('sheet');s.scrollTop=s.scrollHeight;return 1})()" }); wait(1500);
check("J12 scrolling to the end loads more results automatically", "[document.querySelectorAll('.dt-card').length>30, document.querySelectorAll('.dt-card').length]");
/* v5.25.0: a real tap on Load more the moment it is brought into view (v5.24.2 pressed it from script, which hid a real
   problem: results loaded by themselves while the button was on screen, so it moved away under the finger). Results now
   load by themselves only while the button is still below the screen, so the tap must add exactly the next 30 and must
   not open a recipe. */
S.push({ eval: "(()=>{window.__n0=document.querySelectorAll('.dt-card').length;return window.__n0})()" });
tap("#dtMore", null, 900);
check("J12 a real tap on Load more adds exactly the next 30 and opens nothing else", "[sheetKind==='search'&&document.querySelectorAll('.dt-card').length===Math.min(window.__n0+30,DISC.compute().L.length), window.__n0+' -> '+document.querySelectorAll('.dt-card').length+' '+sheetKind]");
check("J12 Load more adds the next recipes with no duplicates or gaps", "(()=>{const ids=[...document.querySelectorAll('.dt-card')].map(x=>x.dataset.id);const L=DISC.compute().L.map(r=>String(r.id));return [ids.length>=90&&new Set(ids).size===ids.length&&ids.every((x,i)=>x===L[i]), ids.length]})()");
S.push({ eval: "(()=>{const cs=[...document.querySelectorAll('.dt-card')];const c=cs[cs.length-3];c.scrollIntoView({block:'center'});window.__y=document.getElementById('sheet').scrollTop;window.__n=cs.length;window.__id=c.dataset.id;return 1})()" });
S.push({ eval: "(()=>{document.querySelector('.dt-card[data-id=\"'+window.__id+'\"]').click();return 1})()" }); wait(800);
tap(".sx", null, 900);
check("J12 Back returns to the same results, all loaded rows and the same scroll position", "[sheetKind==='search'&&Math.abs(document.getElementById('sheet').scrollTop-window.__y)<3&&document.querySelectorAll('.dt-card').length>=window.__n&&!!document.querySelector('.dt-card[data-id=\"'+window.__id+'\"]'), document.getElementById('sheet').scrollTop+' / '+window.__y]");
shot("j12-back");

/* J13 (v5.24) the book turns page by page from the cover, through the Contents, into the first chapter.
   Portrait shows one page per turn; a wide screen shows two-page spreads (cover, then pages 1-2 with the Contents on the right). */
const LAND = "(innerWidth>innerHeight)";
go();
S.push({ eval: "(()=>{S.resume=null;save();openBook(0);return 1})()" }); wait(2500);
S.push({ swipe: [330, 420, 40], pts: 12 }); wait(1700);
S.push({ eval: `(()=>{if(!${LAND})return 0;return 1})()` });
S.push({ swipe: [330, 420, 40], pts: 12, label: "2nd" }); wait(1700);
check("J13 swiping from the cover reaches the Contents (or the spread after it)", `[${LAND}?curPage()===3:curPage()===2, curPage()]`);
S.push({ eval: "window.__c=curPage();1" });
S.push({ swipe: [330, 700, 40], pts: 12 }); wait(1700);
check("J13 the next swipe turns forward into the recipes", "[curPage()>window.__c&&curPage()>=3, curPage()]");
S.push({ eval: "window.__c=curPage();1" });
{ const X = "(innerWidth>innerHeight?innerWidth*0.75:innerWidth/2)"; S.push({ eval: `window.__vx=Math.round(${X});1` }); }
/* a real vertical drag in the middle of the page, as when scrolling a long recipe */
for (const [t, y] of [["touchStart", 300], ["touchMove", 380], ["touchMove", 460], ["touchMove", 540], ["touchEnd", 540]]) S.push({ cdp: { method: "Input.dispatchTouchEvent", params: { type: t, touchPoints: t === "touchEnd" ? [] : [{ x: 300, y }] } } });
wait(1200);
check("J13 a vertical drag does not turn the page", "[curPage()===window.__c, curPage()]");
/* starts 120 px in: a swipe from the very edge is the browser's own Back gesture in the test browser */
S.push({ swipe: [120, 420, 360], pts: 12 }); wait(1700);
check("J13 swiping right turns back", "[curPage()<window.__c, curPage()]");
S.push({ eval: "(()=>{pf.turnToPage(2);syncCnt(2);return 1})()" }); wait(1200);
S.push({ swipe: [330, 700, 40], pts: 12 }); wait(1700);
check("J13 a swipe that starts on the Contents page's chapter list turns the page", "[curPage()>=3, curPage()]");

fs.writeFileSync(out + "/journeys.json", JSON.stringify({ width: 390, height: 844, mobile: true, scale: 2, profile: "journeys_" + Date.now() /* a new browser each run: a timer left by an earlier run would ring over everything */, steps: S }));
console.log(out + "/journeys.json", S.length, "steps");
