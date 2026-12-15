/* v5.28.2: light or dark appearance. Loaded in <head> so the first paint is already right.
   localStorage "re-theme": "light" | "dark"; absent = Automatic (follow the device), except that someone who had already
   switched on the older night mode (S.night) stays dark until they choose otherwise. The dark look itself is the existing
   body.night styling. */
(function () {
  var m = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  function pref() { var v = null; try { v = localStorage.getItem("re-theme"); } catch (e) {} if (v === "light" || v === "dark") return v; try { if (typeof S !== "undefined" && S && S.night) return "dark"; } catch (e) {} return "auto"; }
  function ap() {
    var v = pref(), d = v === "dark" || (v === "auto" && !!m && m.matches);
    document.documentElement.classList.toggle("dark", d);
    if (document.body) document.body.classList.toggle("night", d);
    var t = document.querySelector('meta[name="theme-color"]'); if (t) t.content = d ? "#1C1114" : "#6E1E2F";
    return d;
  }
  ap();
  if (m) { if (m.addEventListener) m.addEventListener("change", ap); else if (m.addListener) m.addListener(ap); }
  document.addEventListener("DOMContentLoaded", ap);
  window.applyTheme = ap; window.themePref = pref;
})();
