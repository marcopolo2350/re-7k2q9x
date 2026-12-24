/* Loads the app's own scripts, in index.html order, into a Node sandbox with a stand-in page, so tests can call the real
   functions (ingText, scaleText, grocery, LANG ...) without a browser. Used by tools/test_scale.mjs. */
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import { fileURLToPath } from "node:url";
export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export function loadApp({ arabic = true, extra = [], stopAt = "", root = ROOT, lang = "en" } = {}) {
  /* one object that answers any page call harmlessly */
  const stub = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => "" : k === Symbol.iterator ? function* () {} : k === "length" ? 0 : k === "nodeType" ? 1 : k === "then" ? undefined : /^(textContent|innerHTML|value|className|id|href|search|hash)$/.test(String(k)) ? "" : stub, set: () => true, apply: () => stub, construct: () => stub, has: () => true });
  const list = () => [], el = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, childNodes: [], children: [], setAttribute() {}, getAttribute: () => null, appendChild() {}, append() {}, remove() {}, addEventListener() {}, insertAdjacentHTML() {}, querySelector: () => null, querySelectorAll: list, closest: () => null, set innerHTML(h) { this._h = String(h); this.textContent = this._h.replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&"); }, get innerHTML() { return this._h || ""; } });
  const mem = { "re-lang": lang }, storage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }, key: () => null, length: 0, clear() {} };
  const doc = Object.assign(el(), { documentElement: el(), head: el(), body: el(), createElement: el, createTextNode: t => ({ nodeType: 3, nodeValue: t }), createDocumentFragment: el, createTreeWalker: () => ({ nextNode: () => null }), getElementById: () => null, querySelector: s => /^(#|\.|main|body)/.test(s) ? el() : null, querySelectorAll: list, addEventListener() {}, hidden: false, visibilityState: "visible", title: "", fonts: { ready: Promise.resolve() } });
  const errors = [];
  const g = { console: { log() {}, warn() {}, error() {}, info() {}, debug() {} }, document: doc, navigator: { userAgent: "node", platform: "", maxTouchPoints: 0, onLine: true, language: "en" }, location: { search: "?testenv=1", hash: "", origin: "http://localhost", pathname: "/index.html", href: "http://localhost/index.html", reload() {} }, localStorage: storage, sessionStorage: storage, history: { pushState() {}, replaceState() {}, state: null, back() {} },
    MutationObserver: class { observe() {} disconnect() {} }, IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} }, ResizeObserver: class { observe() {} disconnect() {} }, NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1, FILTER_ACCEPT: 1, FILTER_REJECT: 2 },
    addEventListener() {}, removeEventListener() {}, dispatchEvent() {}, CustomEvent: class { constructor(t, o) { this.type = t; Object.assign(this, o); } }, Event: class {}, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0, cancelAnimationFrame() {}, requestIdleCallback: () => 0, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }), getComputedStyle: () => stub, innerWidth: 390, innerHeight: 844, scrollTo() {}, alert() {}, confirm: () => false, prompt: () => null, fetch: () => new Promise(() => {}), indexedDB: stub, crypto: globalThis.crypto, performance: globalThis.performance, URL, URLSearchParams, Blob, TextEncoder, TextDecoder, btoa, atob, Image: function () { return el(); }, Audio: function () { return el(); }, structuredClone, screen: {}, CSS: { supports: () => false, escape: s => s }, Node: class {}, HTMLElement: class {}, St: stub };
  g.window = g; g.self = g; g.top = g; g.globalThis = g;
  const ctx = vm.createContext(g);
  const run = (f, src) => { try { vm.runInContext(src != null ? src : fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f }); } catch (e) { errors.push(f + ": " + e.message); } };
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  let files = [...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(m => m[1]).filter(f => fs.existsSync(path.join(root, f)));
  /* scale.js belongs before app.js; index.html is written by the release step */
  if (!files.includes("scale.js") && fs.existsSync(path.join(root, "scale.js"))) files.splice(files.indexOf("app.js"), 0, "scale.js");
  for (const f of files) { run(f); if (f === stopAt) break; }
  if (arabic) fs.readdirSync(path.join(root, "ar")).filter(f => /\.js$/.test(f)).forEach(f => run("ar/" + f));
  extra.forEach(f => run(f));
  return { ev: src => vm.runInContext(src, ctx), errors, files, ctx };
}
