/* Recipe accuracy notes (v5.22, safety screening extended v5.23): cook-facing notes from the recipe consistency audit (AUDITFIX[id].note) plus a
   food-safety doneness line for meat/poultry recipes whose directions give no doneness cue. Shown on the recipe page,
   in the cookbook reader, in Cook mode and in shared recipe text. */
(function () {
  /* USDA FSIS safe minimum internal temperatures and FDA consumer guidance (raw/undercooked seafood and eggs, leftovers).
     A line is added only when the directions give no doneness cue of their own; nothing is added that contradicts the
     dish's own method (rare steak, runny yolks, raw dishes keep their method and get the raw-food advice instead). */
  const CUE = {
    any: /internal temperature|\b1[46]5\s*°|\b160\s*°|\b74\s*°|\b63\s*°|\b71\s*°|thermometer|cooked through|cook through|fully cooked/,
    poultry: /no longer pink|juices run clear|until (?:done|cooked)|until the chicken|until the turkey/,
    ground: /no longer pink|browned|until (?:done|cooked)|until the meat/,
    whole: /\brare\b|medium|well.done|to your liking|desired doneness|until (?:done|cooked|tender)|\btender\b|falls? apart|fork.tender/,
    sea: /opaque|flakes?|flaky|turns? pink|turn pink|pink and|shells? (?:have )?open|until (?:done|cooked|firm)|cooked through/,
  };
  const RAWDISH = /ceviche|tartare|tartar\b|carpaccio|sashimi|sushi|\bpoke\b|crudo|gravlax|graved|kitfo|yukhoe|kibbeh nayyeh|mett\b|hackepeter|steak tatar/;
  const RAWEGG = /mayonnaise|\bmayo\b|aioli|mousse|tiramis|eggnog|egg nog|caesar dressing|zabaione cru/;
  const LEFT = /leftover|reheat|re-heat|will keep|keeps (?:for|well|in)|store (?:in|it|them|covered|leftover)|make.ahead|can be made ahead/;
  const NOTMEAT = /broth|stock|bouillon|cube|powder|seasoning|\bfat\b|gravy|soup|base|flavou?r|extract|cooked|leftover|roasted|rotisserie|smoked|cured|ham\b|salami|prosciutto|pepperoni|chorizo seco|jerky|canned|tinned|sauce|paste|dried|bonito|dashi|anchov|mushroom|crayfish|imitation|surimi|cheese|lettuce|\begg|fish ?cake|salt pork|salted|rind|milk|bean|tomato|suet|corned|chipped|salt beef|dried beef|matjes|rollmop|brown shrimp|north sea shrimp|bismarck|vinegar|wine|flour|paper|cereal|chex|krispies/;
  const memo = new Map(), memoS = new Map();
  function safety(r) {
    if (memoS.has(r.id)) return memoS.get(r.id);
    const out = [], low = (r.st || []).join(" ").toLowerCase(), name = String(r.n || "").toLowerCase();
    if (!r.st || !r.st.length || /biltong|jerky|bresaola|\bcured\b|pickled|kilishi/.test(name)) { memoS.set(r.id, out); return out; }
    const it = r.i.map(g => String(g.item || "").toLowerCase()), meat = it.filter(x => !NOTMEAT.test(x));
    const has = re => meat.some(x => re.test(x)), cue = k => CUE.any.test(low) || CUE[k].test(low);
    const long = /\bhours?\b|\b(?:4[5-9]|[5-9]\d|1\d\d)\s*(?:-\s*\d+\s*)?min/.test(low);
    const raw = RAWDISH.test(name) || /\bserve(?:d)? raw\b|\braw fish\b/.test(low);
    if (raw && (has(/\bfish\b|salmon|tuna|trout|shrimp|prawn|scallop|beef|steak|lamb|pork|meat|mince|hackfleisch|octopus|squid|sea bass|snapper|halibut|cod|mackerel/)))
      out.push("Food safety: this dish is eaten raw (acid does not cook it safely). Use very fresh fish or meat from a trusted source (fish sold for raw eating, or previously frozen); not advised for pregnant people, young children, older adults or anyone with weakened immunity.");
    else {
      if (has(/chicken|turkey|duck|goose|poultry|hen\b|quail|pigeon|guinea fowl/)) { if (!cue("poultry")) out.push("Food safety: cook poultry until it reaches 165°F (74°C) in the thickest part."); }
      else if (has(/ground (beef|pork|lamb|meat|veal)|minced? (beef|pork|lamb|meat|veal|steak)|lean minced|\bmince\b|burger|sausage|hackfleisch|kofta|kefta/)) { if (!cue("ground")) out.push("Food safety: cook ground meat and sausages until they reach 160°F (71°C) in the center."); }
      else if (has(/\bliver\b|\bkidneys?\b|sweetbread|\btripe\b|kebda|\bleber/)) { if (!CUE.any.test(low)) out.push("Food safety: cook liver and other organ meats to 160°F (71°C)."); }
      else if (has(/\bpork\b|pork (chop|loin|shoulder|belly|tenderloin)/)) { if (!cue("whole") && !long) out.push("Food safety: cook whole cuts of pork to at least 145°F (63°C), then rest 3 minutes."); }
      else if (has(/\bbeef\b|steak|\blamb\b|mutton|\bveal\b|\bgoat\b|venison|sirloin|tenderloin|brisket|chuck|ribeye|rib eye|lamb chop/) && !has(/(?:salmon|tuna|fish|swordfish|halibut|cauliflower|cabbage) steak/)) { if (!cue("whole") && !long) out.push("Food safety: cook whole cuts of beef, lamb, veal or goat to at least 145°F (63°C), then rest 3 minutes."); }
      if (has(/\bfish\b|salmon|\bcod\b|tilapia|trout|halibut|haddock|snapper|sea bass|mackerel|sardine|catfish|tuna steak|fresh tuna|swordfish|shrimp|prawn|scallop|mussel|clam|oyster|crab|lobster|squid|calamari|octopus/) && !cue("sea"))
        out.push(has(/mussel|clam|oyster/) ? "Food safety: cook shellfish until the shells open and discard any that stay closed; cook fish and shrimp until opaque (145°F / 63°C for fish)." : "Food safety: cook fish to 145°F (63°C), until the flesh is opaque and separates easily; shrimp, prawns and scallops until firm and opaque.");
    }
    if (it.some(x => /\beggs?\b|yolk/.test(x)) && RAWEGG.test(name) && !/\bbake|oven|\b160\s*°|double boiler|until (?:thick|it coats)|custard|cook(?:ed)? (?:the )?(?:egg|yolk)/.test(low))
      out.push("Food safety: the eggs in this recipe are not cooked; use pasteurized eggs, especially for pregnant people, young children, older adults or anyone with weakened immunity.");
    if (LEFT.test(low) && !/^(baking|treats)$/.test(r.c) && meat.some(x => /chicken|turkey|beef|pork|lamb|\bfish\b|salmon|shrimp|prawn|crab|\brice\b|meat|sausage|seafood|mince/.test(x)))
      out.push("Food safety: refrigerate leftovers within 2 hours of cooking and eat within 3–4 days; reheat to 165°F (74°C), until steaming hot.");
    memoS.set(r.id, out); return out;
  }
  function notes(r) {
    if (!r) return [];
    if (memo.has(r.id)) return memo.get(r.id);
    const a = [], f = typeof AUDITFIX !== "undefined" && AUDITFIX[r.id];
    if (f && f.note) a.push(f.note);
    a.push(...safety(r));
    memo.set(r.id, a); return a;
  }
  const box = r => { const n = notes(r); return n.length ? `<div class="rnote" role="note">${n.map(x => `<p>${/^Food safety:/.test(x) ? "🌡️ " : "⚠️ "}${esc(x)}</p>`).join("")}</div>` : ""; };
  window.RNOTES = notes; window.RNOTE_BOX = box;
  if (typeof stepsHtml === "function") { const _s = stepsHtml; stepsHtml = function (r, f) { return box(r) + _s.apply(this, arguments); }; }
  if (typeof bookPages === "function") {
    const _b = bookPages;
    const fix = h => typeof h === "string" ? h.replace(/<ol class="st2" id="bs-(-?\d+)">/g, (m, id) => box(R_(+id)) + m) : h;
    bookPages = function () { const out = _b.apply(this, arguments); return Array.isArray(out) ? out.map(fix) : fix(out); };
  }
  if (typeof rCook === "function") {
    const _c = rCook;
    rCook = function () { const v = _c.apply(this, arguments); try { const r = R_(ck.id), b = document.getElementById("ckBody"); if (r && b && ck.i <= 0 && !b.querySelector(".rnote")) b.insertAdjacentHTML("afterbegin", box(r)); } catch (e) {} return v; };
  }
  const st = document.createElement("style");
  st.textContent = `.rnote{border:1.5px solid #d39b2a;background:color-mix(in srgb,#f2c14e 16%,transparent);border-radius:14px;padding:10px 12px;margin:10px 0;font-size:14px;line-height:1.4}.rnote p{margin:0}.rnote p+p{margin-top:6px}`;
  document.head.appendChild(st);
})();
