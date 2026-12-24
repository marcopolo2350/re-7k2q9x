/* Layout audit (v5.23, extended v5.24.2): every screen, dialog and overlay on iPhone sizes (320-440 px, portrait and
   landscape) and iPad sizes (mini, Air, Pro 11 and 13, both orientations, larger text, Slide Over and Split View),
   with simulated iPhone safe areas (notch/Dynamic Island on top in portrait, on the left or right side in landscape)
   and enlarged text (page zoom 130%, like Safari's text size). Checks: nothing overlaps (navigation vs headings, text,
   images), navigation controls are at least 44 x 44, the sheet header row sits above the heading, and controls stay on
   screen after scrolling. Writes <out>/layout-<case>.json for tools/cdp.mjs; screenshots go to <out>/.
   usage: node tools/layout.mjs <baseUrl> <outdir>   then run tools/cdp.mjs on each written file. */
import fs from "node:fs";
const base = process.argv[2] || "http://localhost:8792/", out = process.argv[3] || "layout";
/* v5.25.0: LAYOUT_LANG=ar runs every case with the Arabic (right-to-left) interface; case names get an "ar-" prefix */
const AR = process.env.LAYOUT_LANG === "ar";
fs.mkdirSync(out, { recursive: true });
const CASES = [];
for (const w of [320, 375, 390, 430]) CASES.push({ n: `p${w}`, w, h: Math.round(w * 2.16), ins: { top: 47, bottom: 34, left: 0, right: 0 } });
CASES.push({ n: "p320zoom", w: 320, h: 690, ins: { top: 47, bottom: 34, left: 0, right: 0 }, zoom: 1.3 });
CASES.push({ n: "p390zoom", w: 390, h: 844, ins: { top: 59, bottom: 34, left: 0, right: 0 }, zoom: 1.3 });
CASES.push({ n: "l667", w: 667, h: 375, ins: { top: 0, bottom: 21, left: 47, right: 47 } });
CASES.push({ n: "l844L", w: 844, h: 390, ins: { top: 0, bottom: 21, left: 59, right: 0 } });   // landscape, island on the left
CASES.push({ n: "l844R", w: 844, h: 390, ins: { top: 0, bottom: 21, left: 0, right: 59 } });   // landscape, island on the right
/* v5.24.2: the rest of the Apple range and iPad multitasking (CSS px; iPad safe areas: status bar and home indicator) */
const PAD = { top: 24, bottom: 20, left: 0, right: 0 };
CASES.push({ n: "p375se", w: 375, h: 667, ins: { top: 20, bottom: 0, left: 0, right: 0 } });        // iPhone SE (2nd/3rd gen), 8
CASES.push({ n: "l568se", w: 568, h: 320, ins: { top: 0, bottom: 0, left: 0, right: 0 } });         // iPhone SE (1st gen) landscape
CASES.push({ n: "p440max", w: 440, h: 956, ins: { top: 62, bottom: 34, left: 0, right: 0 } });      // iPhone 16 Pro Max
CASES.push({ n: "p744mini", w: 744, h: 1133, ins: PAD });                                            // iPad mini
CASES.push({ n: "l1133mini", w: 1133, h: 744, ins: PAD });
CASES.push({ n: "p820air", w: 820, h: 1180, ins: PAD });                                             // iPad / iPad Air 11
CASES.push({ n: "l1180air", w: 1180, h: 820, ins: PAD });
CASES.push({ n: "p834pro", w: 834, h: 1194, ins: PAD });                                             // iPad Pro 11
CASES.push({ n: "p1024pro13", w: 1024, h: 1366, ins: PAD });                                         // iPad Pro / Air 13
CASES.push({ n: "l1366pro13", w: 1366, h: 1024, ins: PAD });
CASES.push({ n: "p820zoom", w: 820, h: 1180, ins: PAD, zoom: 1.3 });                                 // iPad with larger text
CASES.push({ n: "m320slide", w: 320, h: 980, ins: { top: 0, bottom: 20, left: 0, right: 0 } });     // Slide Over
CASES.push({ n: "m507split", w: 507, h: 744, ins: PAD });                                            // iPad mini Split View half
CASES.push({ n: "m678split", w: 678, h: 1024, ins: PAD });                                           // iPad Pro 13 Split View half
CASES.push({ n: "m981split", w: 981, h: 1024, ins: PAD });                                           // iPad Pro 13 Split View two-thirds
const SCREENS = [
  ["home", "closeAll(); go('home')", "#view"],
  ["cookbook-tab", "closeAll(); go('cookbook')", "#view"],
  ["favorites", "closeAll(); go('favorites')", "#view"],
  ["pantry", "closeAll(); go('pantry')", "#view"],
  /* v5.30.0: a plan with meals in it (an empty one hid the unreadable rows), its More panel, and cooking with timers running */
  ["plan-empty", "closeAll(); S.plan={}; go('plan')", "#view"],
  ["plan", "closeAll(); S.week=iso(curMon()); S.plan[todayIso()]=[{uid:'la',id:52772,s:4,m:'L',lo:0},{uid:'lb',id:3006,s:4,m:'D',lo:0}]; go('plan')", "#view"],
  ["plan-more", "closeAll(); go('plan'); setTimeout(()=>document.querySelector('.pa[data-a=peMore]').click(),300)", "#sheet"],
  ["shop", "closeAll(); go('groceries')", "#view"],
  ["settings", "closeAll(); settings()", "#sheet"],
  ["recipe", "closeAll(); openDetail(3006)", "#sheet"],
  ["recipe-scrolled", "closeAll(); openDetail(3006); setTimeout(()=>{document.getElementById('sheet').scrollTop=900},200)", "#sheet"],
  ["remove-confirm", "closeAll(); openDetail(3006); setTimeout(()=>document.querySelector('#sheetIn [data-a=delRec]').click(),300)", "#sheet"],
  ["unit-menu", "closeAll(); openDetail(3006); setTimeout(()=>{const u=[...document.querySelectorAll('#sheetIn .uc')].find(x=>x.offsetParent&&!x.closest('details:not([open])'));u.scrollIntoView({block:'center'});setTimeout(()=>u.click(),400)},400)", ".ucm"],
  ["search", "closeAll(); A.gSearch()", "#sheet"],
  /* v5.25.0: the Recipes tab and its filters */
  ["recipes-tab", "closeAll(); go('recipes')", "#view"],
  ["recipes-filters", "closeAll(); go('recipes'); setTimeout(()=>{A.rFilt();document.getElementById('rsFilt').scrollIntoView({block:'start'})},300)", "#view"],
  ["recipes-list", "closeAll(); V525.RS().view='list'; go('recipes'); setTimeout(()=>scrollTo(0,700),300)", "#view"],
  ["cook", "closeAll(); openCook(3006)", "#cook"],
  ["cook-step2", "closeAll(); openCook(3006); setTimeout(()=>{const b=[...document.querySelectorAll('#cook [data-a=ckGo]')].find(b=>b.dataset.v==='1'&&!b.disabled)||[...document.querySelectorAll('#cook button')].find(b=>/next/i.test(b.textContent));b&&b.click()},300)", "#cook"],
  ["cook-timers", "closeAll(); openCook(52772); A.kNext(); startTimer(10,'Rice'); startTimer(5,'Sauce'); startTimer(30,'Oven')", "#cook"],
  ["cook-timers-off", "S.timers=[]; tickTimers(); closeAll(); go('home')", "#view"],
  ["book", "closeAll(); openBook()", "#book"],
  ["book-recipe", "closeAll(); openBook(0,3006)", "#book"],
  /* v5.24 screens */
  ["search-results", "closeAll(); DISC.DS().q='cookies'; DISC.DS().chips=[]; A.gSearch(); setTimeout(()=>{const i=document.getElementById('gq');i.value='cookies';i.dispatchEvent(new Event('input',{bubbles:true}))},100)", "#sheet"],
  ["search-filters", "closeAll(); DISC.DS().q='chicken'; DISC.DS().chips=[]; A.gSearch(); setTimeout(()=>document.querySelector('[data-a=dFilt]').click(),400)", "#sheet"],
  ["occasions", "closeAll(); A.occAll()", "#sheet"],
  ["holiday", "closeAll(); A.dOcc({dataset:{k:'christmas'}})", "#sheet"],
  ["contents", "closeAll(); S.bm=[3006]; A.tocOpen()", "#sheet"],
  ["whats-new", "closeAll(); DISC.wnShow(DISC.notesSince(\"0\"),false)", "#wnW"],
  ["update-history", "closeAll(); A.relHist()", "#sheet"],
  ["update-history-older", "closeAll(); A.relHist(); setTimeout(()=>{const d=document.querySelectorAll('#uhist details.uh-r')[1];d.open=true;d.scrollIntoView({block:'start'})},500)", "#sheet"],
  ["book-continue", "closeAll(); saveResume(0,3006); S.resume.page=PG0+2; openBook(); setTimeout(()=>COOKBOOK.showResumePop(COOKBOOK.resumeTarget()),700)", "#book"],
];
const prep = `window.closeAll=()=>{try{document.querySelectorAll('.ucm,#wnW,#bkPop').forEach(e=>e.remove());document.getElementById('book').classList.remove('bkpop-on');if(document.getElementById('cook').style.display==='flex'||document.getElementById('cook').classList.contains('open'))closeCook()}catch(e){}try{if(document.getElementById('book').classList.contains('open'))closeBook()}catch(e){}try{closeSheet()}catch(e){}};1`;
for (const c of CASES) {
  const S = [];
  S.push({ go: base + "?testenv=1&r=" + Date.now(), settle: 1200 }, { until: "window.APP_READY===true", ms: 60000, label: "ready" });
  S.push({ cdp: { method: "Emulation.setSafeAreaInsetsOverride", params: { insets: c.ins } } });
  S.push({ eval: "document.getElementById('gate')&&document.getElementById('gate').remove();" + "" + "1" });
  if (AR) S.push({ eval: "LANG.set('ar').then(()=>document.documentElement.dir)", await: true }, { wait: 800 });
  S.push({ eval: `new Promise((y,n)=>{const s=document.createElement('script');s.src='tools/overlap.js?'+Date.now();s.onload=()=>y(1);s.onerror=n;document.head.appendChild(s)})`, await: true });
  S.push({ eval: prep });
  S.push({ label: "CHECK " + c.n + " safe-area simulation", eval: `(()=>{const p=document.createElement('div');p.style.cssText='position:fixed;top:0;left:0;width:env(safe-area-inset-left);height:env(safe-area-inset-top)';document.body.appendChild(p);const r=[p.offsetWidth,p.offsetHeight];p.remove();return {ok:r[0]===${c.ins.left}&&r[1]===${c.ins.top},info:r.join('x')}})()` });
  for (const [n, js, root] of SCREENS) {
    S.push({ eval: `(()=>{${js};return 1})()` }, { wait: 1300 });
    S.push({ label: `CHECK ${c.n} ${n}: no overlapping text, headings, images or controls`, eval: `(()=>{const R=document.querySelector('${root}');if(!R)return {ok:false,info:'${root} did not open'};const b=LAYOUT_OVERLAPS(R);return {ok:!b.length,info:JSON.stringify(b.slice(0,6))}})()` });
    S.push({ label: `CHECK ${c.n} ${n}: no sideways page scrolling`, eval: `(()=>{const w=Math.max(document.documentElement.scrollWidth,document.body.scrollWidth),v=document.documentElement.clientWidth;return {ok:w<=v+1,info:w+' > '+v}})()` });
    S.push({ label: `CHECK ${c.n} ${n}: photo hearts whole and 44 x 44`, eval: `(()=>{const bad=[];document.querySelectorAll('.hrt[data-id],.thrt[data-id]').forEach(b=>{if(!b.getClientRects().length)return;const br=b.getBoundingClientRect();if(br.bottom<0||br.top>innerHeight)return;const c=(b.querySelector('.fh')||b).getBoundingClientRect();if(Math.round(br.width)<44||Math.round(br.height)<44)bad.push('size '+Math.round(br.width));for(let a=b.parentElement;a&&a!==document.body;a=a.parentElement){const cs=getComputedStyle(a);if(cs.overflowX==='visible'&&cs.overflowY==='visible')continue;const r=a.getBoundingClientRect(),H=/auto|scroll/.test(cs.overflowX),V=/auto|scroll/.test(cs.overflowY);if((!H&&(c.left<r.left-.5||c.right>r.right+.5))||(!V&&(c.top<r.top-.5||c.bottom>r.bottom+.5))){bad.push('clipped in '+(a.className||a.tagName));break}}});return {ok:!bad.length,info:bad.slice(0,4).join(' | ')}})()` });
    S.push({ label: `CHECK ${c.n} ${n}: navigation controls at least 44 x 44`, eval: `(()=>{const t=LAYOUT_TARGETS(document);return {ok:!t.length,info:t.slice(0,6).join(' | ')}})()` });
    S.push({ label: `CHECK ${c.n} ${n}: navigation controls fully on screen and clear of the safe areas`, eval: `(()=>{const z=parseFloat(document.documentElement.style.zoom)||1;const I=${JSON.stringify(c.ins)};const bad=[...document.querySelectorAll('.sx,.ck-top button,.bk-bar button,.top button,.rsx')].filter(e=>e.offsetParent).filter(e=>{const r=e.getBoundingClientRect();return r.top*z<I.top-0.5||r.left*z<I.left-0.5||r.right*z>innerWidth*z-I.right+0.5||r.bottom*z>innerHeight*z-I.bottom+0.5}).map(e=>(e.getAttribute('aria-label')||e.textContent).trim().slice(0,20));return {ok:!bad.length,info:bad.join(' | ')}})()` });
    S.push({ label: `CHECK ${c.n} ${n}: navigation labels fit inside their controls (no cut-off or spilling text)`, eval: `(()=>{const bad=[...document.querySelectorAll('.tabs button,.top button,.sx,.ck-top button,.bk-bar button,.rsx')].filter(e=>e.offsetParent).filter(e=>{const r=e.getBoundingClientRect();let L=1e9,R=-1e9;const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let t;const g=document.createRange();while((t=w.nextNode())){if(!t.nodeValue.trim())continue;g.selectNodeContents(t);for(const q of g.getClientRects()){L=Math.min(L,q.left);R=Math.max(R,q.right)}}return R>L&&(L<r.left-1||R>r.right+1)||r.right>innerWidth+1&&!e.closest('.tabs')}).map(e=>(e.getAttribute('aria-label')||e.textContent).trim().slice(0,16));return {ok:!bad.length,info:bad.join(' | ')}})()` });
    if (root === "#sheet") S.push({ label: `CHECK ${c.n} ${n}: sheet header row sits above the heading`, eval: `(()=>{const b=document.getElementById('shbar'),h=document.querySelector('#sheetIn h1,#sheetIn h2,#sheetIn .d-t');if(!b||!h)return {ok:!!b,info:'no heading'};const sh=document.getElementById('sheet');if(sh.scrollTop>0)return {ok:b.getBoundingClientRect().top>=sh.getBoundingClientRect().top-1,info:'scrolled: bar pinned'};return {ok:b.getBoundingClientRect().bottom<=h.getBoundingClientRect().top+1,info:Math.round(b.getBoundingClientRect().bottom)+' vs '+Math.round(h.getBoundingClientRect().top)}})()` });
    S.push({ shot: `${out}/${c.n}-${n}.png` });
  }
  /* Safari's text size (page zoom) shrinks the CSS viewport: 320 px at 130% lays out like 246 px */
  const z = c.zoom || 1, cfg = { width: Math.round(c.w / z), height: Math.round(c.h / z), mobile: true, scale: 2 * z, profile: (AR ? "layout_ar_" : "layout_") + c.n, steps: S };
  fs.writeFileSync(`${out}/layout-${AR ? "ar-" : ""}${c.n}.json`, JSON.stringify(cfg));
}
console.log(CASES.map(c => c.n).join(" "));
