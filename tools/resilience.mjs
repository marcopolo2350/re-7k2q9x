/* Rose's EATS test harness (headless Microsoft Edge over the DevTools protocol).
   Background/foreground resilience of the animated book: usage  node tools/resilience.mjs <baseUrl> [width height mobile]
   The app's tab is really hidden by switching to a second tab (as when an iPhone user switches apps, locks the screen or
   backgrounds Safari): the page then gets no animation frames. Checks print as {"CHECK ...":{ok,info}}. Test copy only:
   ?testenv=1 and the passcode screen is hidden in this browser profile; no household data is touched. */
import { spawn } from "node:child_process";
import fs from "node:fs";
const base = process.argv[2] || "http://localhost:8773/", W = +(process.argv[3] || 390), H = +(process.argv[4] || 844), MOB = (process.argv[5] || "1") === "1";
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const port = 9300 + Math.floor(Math.random() * 500), prof = (() => { const d = process.env.CDP_PROFILE_DIR || "G:\\cdp-profiles"; if (d) { try { fs.mkdirSync(d, { recursive: true }); fs.accessSync(d, fs.constants.W_OK); return d; } catch (e) {} } return (process.env.TEMP || ".") + "\\claude"; })() + "\\cdp_resil_" + port + "_" + Date.now();
const ed = spawn(EDGE, ["--headless=new", "--disable-gpu", "--remote-debugging-port=" + port, "--user-data-dir=" + prof, "--no-first-run", "--disable-sync", "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const pend = new Map(); let pass = 0, fail = 0;
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async js => { const r = await send("Runtime.evaluate", { expression: js, awaitPromise: true, returnByValue: true }); return r.exceptionDetails ? { error: r.exceptionDetails.text } : r.result.value; };
const check = (name, ok, info) => { ok ? pass++ : fail++; console.log(JSON.stringify({ ["CHECK " + name]: { ok: !!ok, info: String(info ?? "") } })); };
const raf = () => ev("Promise.race([new Promise(r=>requestAnimationFrame(()=>r(true))),new Promise(r=>setTimeout(()=>r(false),1500))])");
const state = () => ev("JSON.stringify({open:document.getElementById('book').classList.contains('open'),built:!!(window.__bookwin&&__bookwin.inner),total:window.__bookwin?__bookwin.total:0,cur:typeof curPage==='function'?curPage():-1,st:(typeof pf!=='undefined'&&pf&&pf.getState)?pf.getState():'none',vis:document.visibilityState})").then(JSON.parse);
let other, mine;
/* while the app is meant to be on screen, keep its tab in front: headless Edge on Windows sometimes hides a tab by itself */
let front = true;
const hide = async () => { front = false; await send("Target.activateTarget", { targetId: other }); await sleep(400); };
const show = async () => { front = true; await send("Target.activateTarget", { targetId: mine }); await send("Page.bringToFront"); await sleep(400); };
async function main() {
  let l; for (let i = 0; i < 60; i++) { try { l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (l.find(t => t.type === "page")) break; } catch (e) {} await sleep(250); }
  const tgt = l.find(t => t.type === "page"); mine = tgt.id;
  ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(JSON.stringify(d.error))) : p.res(d.result); } };
  await send("Page.enable"); await send("Runtime.enable");
  setInterval(() => { if (front) send("Page.bringToFront").catch(() => {}); }, 250);
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 2, mobile: MOB });
  if (MOB) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  other = (await send("Target.createTarget", { url: "about:blank", background: true })).targetId;
  await send("Page.navigate", { url: base + "?testenv=1&r=" + Date.now() }); await sleep(1500);
  for (let i = 0; i < 120 && (await ev("window.APP_READY===true")) !== true; i++) await sleep(500);
  await ev("document.getElementById('gate')&&(document.getElementById('gate').style.display='none');1");

  /* 1. the hiding itself works: the app tab is hidden and gets no animation frames */
  await hide();
  const v = await ev("document.visibilityState"), rf = await raf();
  check("switching away hides the app tab and stops animation frames (test precondition)", v === "hidden" && rf === false, v + ", frame fired " + rf);

  /* 2. opening the cookbook while hidden: it must be ready, at the right page, when the user comes back */
  await ev("S.resume=null;openBook(0);1"); await sleep(2500);
  const s1 = await state();
  await show(); await sleep(1500);
  const s2 = await state();
  check("cookbook opened while the app was in the background is built when it returns", s2.open && s2.built && s2.total > 0, JSON.stringify({ hidden: s1, back: s2 }));
  const onTop = await ev("(()=>{const r=document.querySelector('#stage .fb');if(!r)return false;const b=r.getBoundingClientRect();const e=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);return b.width>50&&b.height>50&&!!(e&&e.closest('#stage'))})()");
  check("the returned cookbook is drawn on screen", onTop, "");

  /* 3. a page turn interrupted by switching away finishes when the app returns, and turning still works */
  await ev("pf.flip(" + (await ev("PG0")) + " + 40);1"); await sleep(1500);
  const p0 = (await state()).cur;
  await ev("document.querySelector('#bkNext, .bk-next, [data-a=bkNext]').click();1"); await sleep(120);
  await hide(); await sleep(3000);
  const mid = await state();
  await show(); await sleep(2000);
  const s3 = await state();
  check("a page turn interrupted by backgrounding completes on return", s3.st === "read" && s3.cur > p0, JSON.stringify({ before: p0, hidden: mid, back: s3 }));
  await ev("document.querySelector('#bkPrev, .bk-prev, [data-a=bkPrev]').click();1"); await sleep(1600);
  const s4 = await state();
  check("turning back works after returning", s4.cur === p0 && s4.st === "read", JSON.stringify({ expected: p0, got: s4 }));

  /* 4. switching away during a window rebuild (turning near the edge of the built pages) */
  const edge = await ev("__bookwin.b - __bookwin.EDGE - 1");
  await ev("pf.flip(" + edge + ");1"); await sleep(1600);
  const p1 = (await state()).cur;
  await ev("document.querySelector('#bkNext, .bk-next, [data-a=bkNext]').click();1"); await sleep(150);
  await hide(); await sleep(3000); await show(); await sleep(2500);
  const s5 = await state(); const win = await ev("JSON.stringify({a:__bookwin.a,b:__bookwin.b,pending:__bookwin.pending})");
  check("backgrounding during a turn near the window edge recovers and the window follows", s5.st === "read" && s5.cur > p1 && !JSON.parse(win).pending && s5.cur > JSON.parse(win).a && s5.cur < JSON.parse(win).b, JSON.stringify({ before: p1, back: s5, win }));
  await ev("document.querySelector('#bkNext, .bk-next, [data-a=bkNext]').click();1"); await sleep(1600);
  const s6 = await state();
  check("turning forward again works after the rebuild", s6.cur > s5.cur, JSON.stringify({ from: s5.cur, to: s6.cur }));

  /* iOS suspends a backgrounded Safari page completely (no scripts or timers at all). Freeze the page mid-turn and resume. */
  const p2 = (await state()).cur;
  await ev("document.querySelector('#bkNext, .bk-next, [data-a=bkNext]').click();1"); await sleep(150);
  await hide(); await send("Page.setWebLifecycleState", { state: "frozen" }); await sleep(5000);
  await send("Page.setWebLifecycleState", { state: "active" }); await show(); await sleep(2500);
  const s8 = await state();
  check("a page turn suspended mid-animation (frozen page, as iOS does) completes on resume", s8.st === "read" && s8.cur > p2, JSON.stringify({ before: p2, back: s8 }));
  await ev("document.querySelector('#bkPrev, .bk-prev, [data-a=bkPrev]').click();1"); await sleep(1600);
  const s9 = await state();
  check("turning back works after resuming from suspension", s9.cur === p2 && s9.st === "read", JSON.stringify({ expected: p2, got: s9 }));

  /* 5. reading position survives backgrounding: close the book while hidden, reopen when back */
  await hide(); await ev("closeBook();1"); await sleep(800); await show(); await sleep(500);
  await ev("S.resume=null;openBook(0);1"); await sleep(2000);
  const s7 = await state();
  check("the book reopens and is usable after being closed in the background", s7.open && s7.built && s7.st === "read", JSON.stringify(s7));
  console.log(JSON.stringify({ RESULT: { pass, fail, width: W, height: H } }));
}
main().catch(e => console.log("ERR " + e.message)).finally(async () => {
  try { await Promise.race([send("Browser.close"), sleep(4000)]); } catch (e) {}
  if (ed.exitCode === null) ed.kill(); try { ws && ws.close(); } catch (e) {} setTimeout(() => process.exit(0), 300);
});
