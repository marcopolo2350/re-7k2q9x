/* Application readiness. Always the last app script (v5.25.0; previously the end of cookbook.js): the self-tests and
   anything waiting for "app-ready" start only after every module, including v525.js and i18n.js, has loaded. */
"use strict";
window.APP_READY = true;
BOOT = false; try { render(true); } catch (e) { console.error(e); } /* the first and only start-up drawing, when every part (and the Recipes tab) is there */
document.body.classList.add("app-ready");
dispatchEvent(new Event("app-ready"));
