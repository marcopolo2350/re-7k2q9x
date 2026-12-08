/* Application readiness. Always the last app script (v5.25.0; previously the end of cookbook.js): the self-tests and
   anything waiting for "app-ready" start only after every module, including v525.js and i18n.js, has loaded. */
"use strict";
window.APP_READY = true;
document.body.classList.add("app-ready");
dispatchEvent(new Event("app-ready"));
