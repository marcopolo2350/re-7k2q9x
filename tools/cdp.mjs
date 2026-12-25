/* Rose's EATS test harness (headless Microsoft Edge over the DevTools protocol).
   Journeys: node tools/journeys.mjs <url> <outdir>  then  node tools/cdp.mjs <outdir>/journeys.json
   Every journey step is a real tap, swipe or typed text; checks print as {"CHECK ...":{ok,info}}. */
// Minimal headless-Edge driver over the DevTools protocol.
// usage: node cdp.mjs <script.json>   where script.json = { width, height, mobile, steps:[{go:url}|{eval:js, await:true}|{wait:ms}|{until:js, ms}|{shot:file}] }
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
/* When Windows runs out of memory it can kill or freeze the page under test. Such a run has no result, so it is started again
   from the beginning with a fresh profile, at most twice, and every restart is printed. This happens only when the page is lost,
   never because a check failed; checks that had already failed in the lost run are printed too. */
if (!process.env.CDP_CHILD) {
  let code = 0;
  for (let k = 0; k < 3; k++) {
    let out = ""; const c = spawn(process.execPath, process.argv.slice(1), { env: { ...process.env, CDP_CHILD: String(k + 1) }, stdio: ["pipe", "pipe", "inherit"] });
    c.stdout.setEncoding("utf8"); c.stdout.on("data", d => { out += d; }); code = await new Promise(r => c.on("close", r));
    if (code !== 3 || k === 2) { process.stdout.write(out); break; }
    const L = out.split("\n"), bad = L.filter(x => /"CHECK/.test(x) && !/"ok":true/.test(x));
    console.log(JSON.stringify({ "HARNESS page lost, run started again": (L.find(x => /PAGE LOST/.test(x)) || "").trim(), "failed checks before that": bad.length })); if (bad.length) console.log(bad.join("\n").replace(/"CHECK/g, '"LOST RUN CHECK'));
  }
  await new Promise(r => process.stdout.write("", r)); process.exit(code || 0);
}
const cfg = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const port = 9300 + Math.floor(Math.random() * 500);
/* Test-browser profiles are throwaway. They go to G:\cdp-profiles by default (a faster drive than the temp folder); CDP_PROFILE_DIR overrides that, and if the folder cannot be used the temp folder is used. */
const prof = (() => { const d = process.env.CDP_PROFILE_DIR || "G:\\cdp-profiles"; if (d) { try { fs.mkdirSync(d, { recursive: true }); fs.accessSync(d, fs.constants.W_OK); return d; } catch (e) {} } return (process.env.TEMP || ".") + "\\claude"; })() + "\\cdp_" + (cfg.profile || port + "_" + Date.now()) + (+process.env.CDP_CHILD > 1 ? "_again" + process.env.CDP_CHILD : "");
/* Windows can report the headless window as covered (for example while the screen is off or locked). Edge then marks the
   page hidden and stops animation frames, so the book never builds and page turns never finish. A phone showing the app
   is never in that state, so the test browser must not be either: keep occlusion detection and backgrounding off. */
const ed = spawn(EDGE, ["--headless=new", "--disable-gpu", "--disable-features=CalculateNativeWinOcclusion,msImplicitSignin,msEdgeImplicitSignIn,msForceBrowserSignIn", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--remote-debugging-port=" + port, "--user-data-dir=" + prof, "--no-first-run", "--disable-sync", "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const killAll = () => { try { spawnSync("taskkill", ["/PID", String(ed.pid), "/T", "/F"], { stdio: "ignore" }); } catch (e) {} };
let over = false; const lost = why => { if (over) return; over = true; console.log("PAGE LOST: " + why); killAll(); setTimeout(() => process.exit(3), 300); };
process.stdin.on("end", () => { if (!over) { killAll(); process.exit(4); } }); process.stdin.on("error", () => {}); process.stdin.resume(); /* the starter was stopped: leave no browser behind */
let ws, id = 0; const pend = new Map();
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
async function main() {
  let tgt;
  for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); tgt = l.find(t => t.type === "page"); if (tgt) break; } catch (e) {} await sleep(250); }
  ws = new WebSocket(tgt.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.method === "Inspector.targetCrashed") return lost("the page crashed"); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(JSON.stringify(d.error))) : p.res(d.result); } };
  await send("Inspector.enable"); await send("Page.enable"); await send("Runtime.enable");
  /* no answer at all for 4 minutes: frozen (the longest single step of any test takes well under that) */
  let asked = 0; const beat = setInterval(() => { if (!asked) { asked = Date.now(); send("Runtime.evaluate", { expression: "1" }).then(() => { asked = 0; }, () => { asked = 0; }); } else if (Date.now() - asked > 240000) lost("no answer for 4 minutes"); }, 5000); globalThis.__cdpBeat = () => clearInterval(beat);
  /* Headless Edge on Windows sometimes marks the tab hidden partway through a run (seen after about 7 page loads while the
     screen was off). A hidden page gets no animation frames, so the book never builds and page turns never finish: false
     failures and hangs. Keep the tab in front, as a phone keeps the app in front, and count every time it was found hidden. */
  let hiddenSeen = 0;
  const keepFront = setInterval(() => send("Page.bringToFront").catch(() => {}), 250);
  globalThis.__cdpVisible = async where => { const v = await ev("document.visibilityState"); if (v !== "visible") { hiddenSeen++; console.log(JSON.stringify({ "HARNESS page hidden, brought to front": where })); await send("Page.bringToFront"); await sleep(300); } };
  globalThis.__cdpStop = () => { clearInterval(keepFront); if (hiddenSeen) console.log(JSON.stringify({ "HARNESS hidden-page recoveries": hiddenSeen })); };
  if (cfg.net) { await send("Network.enable"); await send("Network.emulateNetworkConditions", { offline: false, latency: cfg.net.latency, downloadThroughput: cfg.net.down, uploadThroughput: cfg.net.down }); }
  if (cfg.cpu) await send("Emulation.setCPUThrottlingRate", { rate: cfg.cpu });
  if (cfg.width) await send("Emulation.setDeviceMetricsOverride", { width: cfg.width, height: cfg.height, deviceScaleFactor: cfg.scale || 2, mobile: !!cfg.mobile });
  if (cfg.mobile) { await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 }); await send("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" }); }
  const ev = async (js, aw = true) => { const r = await send("Runtime.evaluate", { expression: js, awaitPromise: aw, returnByValue: true, timeout: 120000 }); if (r.exceptionDetails) return { error: r.exceptionDetails.exception ? r.exceptionDetails.exception.description : r.exceptionDetails.text }; return r.result.value; };
  for (const s of cfg.steps) {
    if (s.go) {
      await send("Page.navigate", { url: s.go }); await sleep(s.settle || 1500);
      await __cdpVisible("after loading " + s.go);
    }
    else if (s.front) { await send("Page.bringToFront"); console.log("front " + await ev("document.visibilityState")); }
    else if (s.wait) await sleep(s.wait);
    else if (s.until) { const t = Date.now(); let v; while (Date.now() - t < (s.ms || 60000)) { v = await ev(s.until); if (v && !v.error) break; await sleep(500); } console.log(JSON.stringify({ until: s.label || s.until.slice(0, 60), ok: !!(v && !v.error), ms: Date.now() - t })); }
    else if (s.eval) { const v = await ev(s.eval); console.log(JSON.stringify(s.label ? { [s.label]: v } : v)); }
    else if (s.shot) { const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!s.full }); fs.writeFileSync(s.shot, Buffer.from(r.data, "base64")); console.log("shot " + s.shot); }
    else if (s.pdf) { const r = await send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true, generateDocumentOutline: true }); fs.writeFileSync(s.pdf, Buffer.from(r.data, "base64")); console.log("pdf " + s.pdf); }
    else if (s.tap) { await __cdpVisible("before tap " + s.tap); const r = await ev(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(s.tap)})].find(x=>x.offsetParent!==null&&(!${JSON.stringify(s.text||"")}||x.textContent.includes(${JSON.stringify(s.text||"")})));if(e)e.scrollIntoView({block:"center"});if(!e)return null;const b=e.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}})()`); if (!r || r.error) { console.log(JSON.stringify({ tap: s.tap + (s.text ? " [" + s.text + "]" : ""), found: false })); } else { for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: r.x, y: r.y, button: "left", clickCount: 1 }); await sleep(s.pause || 150); } }
    else if (s.swipe) { await __cdpVisible("before swipe"); const [x1, y, x2] = s.swipe; const pts = s.pts || 8; await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x1, y }] }); for (let i = 1; i <= pts; i++) { await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x1 + (x2 - x1) * i / pts, y }] }); if (!s.fast) await sleep(16); } await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(s.pause || 1300); console.log("swipe " + x1 + "->" + x2); }
    else if (s.type != null) { await send("Input.insertText", { text: s.type }); await sleep(s.pause || 300); }
    else if (s.sh) { const { execSync } = await import("node:child_process"); try { console.log("sh: " + execSync(s.sh, { shell: "powershell.exe", encoding: "utf8" }).trim()); } catch (e) { console.log("sh error: " + e.message.slice(0, 200)); } }
    else if (s.cdp) { try { await send(s.cdp.method, s.cdp.params || {}); console.log("cdp ok " + s.cdp.method); } catch (e) { console.log("cdp error " + s.cdp.method + " " + e.message.slice(0, 160)); } }
    else if (s.offline != null) { await send("Network.enable"); await send("Network.emulateNetworkConditions", { offline: !!s.offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); console.log("offline=" + s.offline); }
  }
}
/* close the browser normally so storage is written to the profile, like a person closing the app */
main().catch(e => { if (!over) console.log("ERR " + e.message); }).finally(async () => {
  if (over) return; over = true; try { __cdpBeat(); } catch (e) {}
  try { globalThis.__cdpStop && __cdpStop(); } catch (e) {}
  try { await Promise.race([send("Browser.close"), sleep(5000)]); } catch (e) {}
  const t = Date.now(); while (ed.exitCode === null && Date.now() - t < 10000) await sleep(200);
  if (ed.exitCode === null) { console.log("browser did not close; killing"); ed.kill(); }
  try { ws && ws.close(); } catch (e) {} setTimeout(() => process.exit(0), 300);
});
