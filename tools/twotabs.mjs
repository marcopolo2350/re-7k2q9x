/* The real app open in two browser tabs that share storage: node tools/twotabs.mjs <baseUrl>
   Uses the test storage (?testenv=1). Prints {"CHECK ...":{ok,info}} and a total. */
import { spawn } from "node:child_process"; import fs from "node:fs";
const base = process.argv[2] || "http://localhost:8792/";
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", port = 9300 + Math.floor(Math.random() * 500);
const prof = (process.env.CDP_PROFILE_DIR || "G:\\cdp-profiles") + "\\cdp_twotabs_" + port + "_" + Date.now(); fs.mkdirSync(prof, { recursive: true });
const args = ["--headless=new", "--disable-gpu", "--disable-features=CalculateNativeWinOcclusion,msImplicitSignin,msEdgeImplicitSignIn,msForceBrowserSignIn", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-background-timer-throttling", "--remote-debugging-port=" + port, "--user-data-dir=" + prof, "--no-first-run", "--disable-sync", "about:blank"];
let ed = spawn(EDGE, args, { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0;
const check = (n, ok, info) => { ok ? pass++ : fail++; console.log(JSON.stringify({ ["CHECK " + n]: { ok: !!ok, info: info === undefined ? "" : JSON.stringify(info).slice(0, 300) } })); };
class Tab { constructor(u) { this.ws = new WebSocket(u); this.id = 0; this.p = new Map(); this.ready = new Promise(r => this.ws.onopen = r); this.ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const p = this.p.get(d.id); this.p.delete(d.id); d.error ? p[1](new Error(d.error.message)) : p[0](d.result); } }; }
  send(m, params = {}) { return new Promise((a, b) => { const i = ++this.id; this.p.set(i, [a, b]); this.ws.send(JSON.stringify({ id: i, method: m, params })); }); }
  async ev(js) { const r = await this.send("Runtime.evaluate", { expression: js, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text); return r.result.value; }
  async load(q = "") { await this.ev("window.__old=1"); await this.send("Page.navigate", { url: base + "index.html?testenv=1" + q }); await sleep(800); for (let i = 0; i < 160; i++) { try { if (await this.ev("!window.__old&&window.APP_READY===true")) break; } catch (e) {} await sleep(250); } await this.ev("document.getElementById('gate')&&document.getElementById('gate').remove();1"); } }
async function tab() { let t; for (let i = 0; i < 60; i++) { try { t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json(); break; } catch (e) { await sleep(250); } } const x = new Tab(t.webSocketDebuggerUrl); await x.ready; await x.send("Page.enable"); await x.send("Runtime.enable"); x.tid = t.id; return x; }
const disk = t => t.ev("(()=>{const o=JSON.parse(localStorage.getItem(KEY));delete o._rev;return o})()");
async function main() {
  const A = await tab(), B = await tab(); await A.load(); await A.ev("S=freshInstall();STORE.replace(S);1"); await A.load(); await B.load();
  /* the reported loss: two favorites, one in each window */
  await A.ev("A.fav({dataset:{id:'20'}});1").catch(() => A.ev("togArr(S.fav,20);save();1")); await B.ev("togArr(S.fav,21);save();1"); await sleep(400);
  let s = await disk(A); check("favorites saved in two tabs are both stored", s.fav.includes(20) && s.fav.includes(21), s.fav);
  check("both tabs show both", (await A.ev("S.fav.includes(20)&&S.fav.includes(21)")) && (await B.ev("S.fav.includes(20)&&S.fav.includes(21)")));
  /* really at the same moment, 20 times each */
  await Promise.all([A.ev("(async()=>{for(let i=0;i<20;i++){S.fav.push(3001+i);save();await new Promise(r=>setTimeout(r,i%3))}})()"), B.ev("(async()=>{for(let i=0;i<20;i++){S.pantry.push('zz'+i);save();await new Promise(r=>setTimeout(r,i%4))}})()")]); await sleep(900);
  s = await disk(A); const f = [...Array(20)].filter((_, i) => s.fav.includes(3001 + i)).length, p = [...Array(20)].filter((_, i) => s.pantry.includes("zz" + i)).length; check("20 + 20 saves at the same moment are all stored", f === 20 && p === 20, { f, p });
  check("both tabs agree with storage afterwards", await A.ev("(()=>{const o=JSON.parse(localStorage.getItem(KEY));delete o._rev;return SMERGE.eq(o,JSON.parse(JSON.stringify(S)))})()") && await B.ev("(()=>{const o=JSON.parse(localStorage.getItem(KEY));delete o._rev;return SMERGE.eq(o,JSON.parse(JSON.stringify(S)))})()"));
  /* everything else, through the app's own actions where there is one */
  await A.ev("S.rating[20]=9;save();(S.plan['2030-01-07']=S.plan['2030-01-07']||[]).push({uid:'pa',id:20,s:4,m:'D'});save();S.left.push({uid:'la',id:20,type:'dish',date:todayIso()});save();S.extras.push({uid:'xa',name:'foil',amt:'',done:false});save();S.cols[0].ids.push(20);save();A.mbNew();1");
  await B.ev("S.rating[21]=7;save();(S.plan['2030-01-07']=S.plan['2030-01-07']||[]).push({uid:'pb',id:21,s:2,m:'L'});save();S.basket[21]=2;save();S.cols[0].ids.push(21);save();1"); await sleep(500);
  s = await disk(B); check("ratings, planner, leftovers, grocery list, collections and a personal cookbook", s.rating[20] === 9 && s.rating[21] === 7 && s.plan["2030-01-07"].length === 2 && s.left.some(x => x.uid === "la") && s.extras.some(x => x.uid === "xa") && s.basket[21] === 2 && s.cols[0].ids.includes(20) && s.cols[0].ids.includes(21) && s.books.length === 1, { r: s.rating, p: s.plan["2030-01-07"], c: s.cols[0] });
  /* the same note typed in both, with the box open */
  await A.ev("closeSheet();openDetail(22);1"); await B.ev("closeSheet();openDetail(22);1"); await sleep(200);
  const type = (t, v) => t.ev(`(()=>{const x=document.querySelector('textarea[data-in="note"]');x.focus();x.value=${JSON.stringify(v)};x.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`);
  await type(A, "from A: less salt"); await type(B, "from B: more lemon"); await sleep(1100);
  s = await disk(A); check("the same note typed in both tabs keeps both texts", /less salt/.test(s.notes[22]) && /more lemon/.test(s.notes[22]), s.notes[22]);
  check("the open note box shows the combined text", /less salt/.test(await B.ev("document.querySelector('textarea[data-in=\"note\"]').value")) && /more lemon/.test(await A.ev("document.querySelector('textarea[data-in=\"note\"]').value")));
  await type(A, (await A.ev("document.querySelector('textarea[data-in=\"note\"]').value")) + " AND MORE"); await sleep(900); s = await disk(B); check("typing on does not lose the other text", /less salt/.test(s.notes[22]) && /more lemon/.test(s.notes[22]) && /AND MORE/.test(s.notes[22]), s.notes[22]);
  /* a note typed just before the tab closes */
  await type(B, "typed just before closing"); await B.load(); s = await disk(A); check("a note typed just before leaving the page is stored", /typed just before closing/.test(s.notes[22]), s.notes[22]);
  /* own recipe: same form open in both tabs */
  const mk = (t, n) => t.ev(`(()=>{closeSheet();openMine(0);document.querySelector('#mName,#mN,[id^=m]');md.n=${JSON.stringify(n)};return Object.keys(md).length})()`);
  await A.ev("S.mine.push({id:1001,n:'Soup',c:'soup',t:30,s:4,d:'',ing:['1 onion'],st:['Cook.'],img:''});save();syncMine();1"); await sleep(300);
  await A.ev("openMine(1001);1"); await B.ev("openMine(1001);1");
  const fill = (t, st) => t.ev(`(()=>{const r=readMineForm;const T=[...document.querySelectorAll('#sheetIn textarea')].filter(x=>x.value.includes('Cook.'));T[0].value=${JSON.stringify(st)};A.mineSave();return 1})()`);
  await fill(A, "Cook slowly."); await sleep(300); await fill(B, "Cook fast."); await sleep(500);
  s = await disk(A); check("one own recipe edited in two open forms: both texts are kept", s.mine.length === 2 && s.mine.some(m => m.st.includes("Cook slowly.")) && s.mine.some(m => m.st.includes("Cook fast.")), s.mine.map(m => [m.id, m.n, m.st]));
  /* the previous app version, still open: it writes its whole old record */
  const oldRaw = await A.ev("localStorage.getItem(KEY)"); await A.ev("S.fav.push(4000);save();1");
  await B.ev(`(()=>{const o=JSON.parse(${JSON.stringify(oldRaw)});o.rating[30]=8;localStorage.setItem(KEY,JSON.stringify(o));return 1})()`); await sleep(500);
  s = await disk(A); check("a tab still running the previous version cannot erase newer changes", s.fav.includes(4000) && s.rating[30] === 8, { f: s.fav.includes(4000), r: s.rating[30] });
  /* restore in one tab */
  await A.ev(`(async()=>{closeSheet();await importBackup(JSON.stringify({app:"x",format:2,schema:3,state:Object.assign(fresh(),{schema:3,fav:[5,6],notes:{5:"kept"}}),photos:{}}));await A.lImpYes();return 1})()`); await sleep(700);
  check("a restore in one tab reaches the other", JSON.stringify(await B.ev("S.fav")) === "[5,6]" && await B.ev("S.notes[5]") === "kept", await B.ev("S.fav"));
  await B.ev("togArr(S.fav,7);save();1"); await sleep(300); check("...and does not come undone", JSON.stringify(await A.ev("S.fav")) === "[5,6,7]");
  /* undo of that restore */
  await A.ev("(()=>{A.lUndoImport();const b=[...document.querySelectorAll('button')].find(x=>x.textContent==='Undo import');b.click();return 1})()"); await sleep(500); s = await disk(B); check("undoing the restore brings the earlier data back", s.fav.includes(4000) && s.fav.includes(20), s.fav.length);
  /* safety copy, then unreadable data */
  check("a safety copy is made", await A.ev("keepCopy(true)") === true); await A.send("Page.navigate", { url: "about:blank" }); await sleep(700); await B.ev("addEventListener('storage',()=>{});localStorage.setItem(KEY,'{\"v\":1,\"fav\":[1,2');STORE.blocked=true;1");
  await A.load(); for (let k = 0; k < 40 && !(await A.ev("!!document.getElementById('dmgAsk')")); k++) await sleep(250); check("unreadable data: the app opens, says so and offers the copy", await A.ev("!!document.getElementById('dmgAsk')&&!!document.querySelector('[data-a=dmgCopy]')"));
  await A.ev("S.fav.push(1);save();1"); check("...and writes nothing over it", (await A.ev("localStorage.getItem(KEY)")) === '{"v":1,"fav":[1,2');
  await A.ev("document.querySelector('[data-a=dmgCopy]').click();1"); await sleep(700); s = await disk(A); check("...the copy brings the data back", s.fav.includes(4000), s.fav.length);
  check("...the unreadable text is kept aside", await A.ev("COPIES.all().then(L=>L.some(x=>x.kind==='damaged'&&x.raw==='{\"v\":1,\"fav\":[1,2'))"));
  /* crash: closed normally once (everything on disk), opened again, one more change, then the browser is killed */
  const quit = async t => { const gone = new Promise(r => ed.once("exit", () => r(true))); t.send("Browser.close").catch(() => {}); const ok = await Promise.race([gone, sleep(10000)]); await sleep(1000); return ok === true; };
  const look = t => t.ev("(async()=>({chars:(localStorage.getItem(KEY)||'').length,favs:S.fav.length,keys:Object.keys(localStorage),copies:(await COPIES.all()).map(x=>x.kind)}))()");
  await A.ev("S.fav.push(4998);save();1"); const before = await look(A), closed = await quit(A); ed = spawn(EDGE, args, { stdio: "ignore" }); const C = await tab(); await C.load(); s = await disk(C); check("closed and opened again: everything is there", s.fav.includes(4000) && s.fav.includes(4998), { closed, before, after: await look(C) });
  await C.ev("S.fav.push(4999);save();1"); await sleep(1500); ed.kill("SIGKILL"); await sleep(2500);
  ed = spawn(EDGE, args, { stdio: "ignore" }); const D = await tab(); await D.load(); s = await disk(D); check("after the browser is killed the data opens whole (the very last change may be missing: the browser writes to disk some seconds later)", s.fav.includes(4000) && s.fav.includes(4998) && s.notes[22], { lastChangeKept: s.fav.includes(4999) });
}
main().catch(e => { fail++; console.log("ERR " + e.message); }).finally(async () => { console.log(`two tabs: ${pass} passed, ${fail} failed`); try { ed.kill(); } catch (e) {} setTimeout(() => process.exit(fail ? 1 : 0), 500); });
