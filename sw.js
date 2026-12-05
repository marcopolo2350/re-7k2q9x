/* Rose's EATS service worker. Regenerate with build_sw.ps1 after changing any precached file. */
const VERSION="1dc58b88e6";
const SHELL="shell-"+VERSION;
const IMGS="imgs-v1";
const PRECACHE=['./', 'index.html', 'data.js?v=3', 'world.js?v=3', 'newrecipes.js?v=3', 'egypt.js?v=2', 'egypt-chef.js?v=1', 'auditfix.js?v=4','egypt-guide.js?v=1', 'library2.js?v=8', 'classify-fixes.js?v=3', 'photos.js?v=40', 'photo-audit.js?v=14', 'release.js?v=22', 'illus.js?v=1', 'chef.js?v=12', 'guide.js?v=6', 'risk.js?v=2', 'variations.js?v=2', 'app.js?v=46', 'kitchen.js?v=14', 'life.js?v=7', 'nutdb.js?v=3', 'nutrition.js?v=5', 'life2.js?v=2', 'closure.js?v=1', 'org.js?v=12', 'search.js?v=2', 'toc.js?v=2', 'share/bip39.js?v=1', 'share/crypto.js?v=1', 'share/model.js?v=1', 'share/store.js?v=1', 'share/pantry-tx.js?v=1', 'share/house.js?v=4', 'share/hook.js?v=4', 'share/ui.js?v=4', 'nav.js?v=22', 'cookflow.js?v=3', 'bookcontents.js?v=3', 'finish.js?v=6', 'pantryview.js?v=2', 'bookwindow.js?v=2', 'safeimport.js?v=1', 'units.js?v=2', 'rshare.js?v=4', 'auditnote.js?v=2', 'design.css?v=13', 'theme.css?v=5'];
/* install is all-or-nothing: if any file fails to download (outage, closed app), this worker is discarded and the
   current one keeps serving its complete cache; a partial new cache is removed, an existing one is never touched */
self.addEventListener("install",e=>{e.waitUntil(caches.has(SHELL).then(had=>caches.open(SHELL).then(c=>Promise.all(PRECACHE.map(u=>fetch(new Request(u,{cache:"reload"})).then(res=>{if(!res||!res.ok)throw new Error("precache "+u);return c.put(u,res)})))).then(()=>self.skipWaiting()).catch(err=>(had?Promise.resolve():caches.delete(SHELL)).then(()=>{throw err}))))});
self.addEventListener("message",e=>{const d=e.data||{};if(d.type==="version"&&e.ports&&e.ports[0])e.ports[0].postMessage({version:VERSION});else if(d.type==="skip")self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("shell-")&&k!==SHELL).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
const isImg=/\.(jpe?g|png|webp)$|\/medium$|\/small$|\/large$/.test(u.pathname)||r.destination==="image";
if(u.origin!==location.origin){if(isImg)e.respondWith(caches.match(r.url).then(hit=>hit||fetch(r)));return}
if(isImg){e.respondWith(caches.match(r.url).then(hit=>{const net=fetch(r).then(res=>{if(res&&res.ok)caches.open(IMGS).then(c=>c.put(r,res.clone()).catch(()=>{}));return res}).catch(()=>hit);return hit||net}));return}
e.respondWith(fetch(r,{cache:"no-cache"}).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(SHELL).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:false}).then(h=>h||caches.match(r,{ignoreSearch:true})).then(h=>h||(r.mode==="navigate"?caches.match("index.html"):Response.error()))))});
