/* Diva Divina — « Je te prépare ta tenue » dans la garde-robe (v236, Imen 28 novembre 2026 :
   « بدي اياهم يكونوا مع بعض… في نفس الايقونة » + « فوق جاي سالي اليوم الحلو، بدك أنسق لك ملابسك؟ لما تضغط عليها
   تروح كأنها راحت للخزانة » + « العميلة… شخصية بسيطة »).
   Chargé APRÈS aura-amie.js, avant ms-design.
   1) MÊME ICÔNE : la garde-robe et les tenues sont deux onglets de la même page (« Mes pièces » / « Mes tenues »),
      en haut de `garde` et de `tenues` (l'ancien lien `.gr-tot` « Mes tenues » est remplacé par les onglets).
   2) LE STUDIO DU MATIN : la carte de l'accueil (`acJour`, aura-accueil.js) appelle `mtOuvrir()` → on entre dans la
      garde-robe et Diva y assemble la tenue du jour sous ses yeux : les pièces arrivent une par une (animation, une seule
      fois par tenue). Trois actions seulement : « Je la porte ❤️ » (`data-jporte`, aura-jour.js), « Change une pièce 🔄 »
      (`jrChoisir(true, true)` : une seule pièce change) et « Une autre tenue ↻ ». L'occasion du jour reste facultative.
      Même moteur que « Que porter aujourd'hui ? » (JR, `monstyle_jour`) : la page `jour` et la notification du matin
      partagent la même tenue. */

function mtLook() { try { return JR.d === jrAuj() && JR.look && JR.look.pieces ? JR.look : null; } catch (e) { return null; } }

// Diva compose (ou recompose) puis la page en cours est redessinée (jrChoisir ne redessine que la page `jour`).
async function mtComposer(autre, une) {
  if (typeof jrChoisir !== "function") return;
  S.mtOpen = 1;
  await jrChoisir(!!autre, !!une);
  if (S.page === "garde") { render(false); window.scrollTo(0, 0); }
}
function mtOuvrir() {
  S.flow = null; S.mtOpen = 1;
  go("garde");
  try { window.scrollTo(0, 0); } catch (e) {}
  const pret = typeof jrPret === "function" ? jrPret() : false;
  if (pret && !mtLook() && !S.jrBusy) mtComposer(false);
}

// Onglets de la même icône.
function mtOnglets(t) {
  return `<nav class="mt-tabs" role="tablist" aria-label="Ma garde-robe">
<button role="tab" data-mttab="garde" aria-selected="${t === "garde"}">Mes pièces</button>
<button role="tab" data-mttab="tenues" aria-selected="${t === "tenues"}">Mes tenues</button></nav>`;
}

function mtStudio() {
  const pret = typeof jrPret === "function" ? jrPret() : false, l = mtLook();
  if (!pret || !(S.mtOpen || S.jrBusy || l)) return "";
  const lab = `<span class="hr-lab">Ta tenue du jour</span>`;
  if (S.jrBusy) return `<section class="mt-studio mt-busy" aria-live="polite">${lab}<b class="mt-t">J’ouvre ta garde-robe…</b>
<small class="mt-s">Je choisis tes pièces avec la météo et ton occasion.</small><div class="mt-ph">${[0, 1, 2].map(i => `<span class="mt-slot" style="--i:${i}"></span>`).join("")}</div></section>`;
  if (!l) return `<section class="mt-studio">${lab}${S.jrErr ? `<p class="note">${esc(S.jrErr)}</p>` : ""}<b class="mt-t">Je te prépare ta tenue du jour ?</b>
<button class="btn" data-mtgo>Oui, prépare-moi ma tenue ✨</button></section>`;
  const by = id => GR.items.find(x => x.id === id), it = l.pieces.map(by).filter(Boolean);
  const cle = l.pieces.join("+") + "|" + l.titre, anim = S.mtVu !== cle;
  S.mtVu = cle;
  const occ = typeof jrOcc === "function" ? jrOcc() : "";
  const chips = typeof grOccs === "function" ? `<p class="mt-q">Où vas-tu aujourd’hui ?</p><div class="mt-occ">${grOccs().map(o => `<button data-mtocc="${o[0]}" aria-pressed="${o[0] === occ}"><span aria-hidden="true">${o[4]}</span>${o[1]}</button>`).join("")}</div>` : "";
  return `<section class="mt-studio${anim ? " mt-anim" : ""}">${lab}<b class="mt-t" data-noi18n>${esc(l.titre)}</b>
${S.jrErr ? `<p class="note">${esc(S.jrErr)}</p>` : ""}
<div class="mt-ph" style="--n:${Math.min(Math.max(it.length, 2), 4)}">${it.map((x, i) => `<figure class="mt-p" style="--i:${i}">${grImg(x)}<figcaption>${esc(x.nom || grCat(x.cat))}</figcaption></figure>`).join("")}</div>
${l.conseil ? `<p class="mt-c">${esc(l.conseil)}</p>` : ""}
<div class="mt-acts">${JR.porte ? `<span class="mt-ok">Portée aujourd’hui ✓</span>` : `<button class="btn" data-jporte>Je la porte ❤️</button>`}
<button class="btn ghost" data-mtune>Change une pièce 🔄</button></div>
<button class="link mt-autre" data-mtautre>Une autre tenue ↻</button>
${chips}</section>`;
}

if (typeof P.garde === "function") {
  const gardeAvantMt = P.garde;
  P.garde = (asT) => {
    const r = gardeAvantMt(asT);
    if (!r || typeof r.html !== "string") return r;
    const tab = mtOnglets(asT ? "tenues" : "garde");
    if (asT) { r.html = r.html.replace(/(<h1>Créer une tenue<\/h1>)/, "$1" + tab); return r; }
    r.html = r.html.replace(/<button class="gr-tot"[\s\S]*?<\/button>/, "")
      .replace(/(<h1>Ma garde-robe<\/h1>)/, "$1" + tab + mtStudio());
    return r;
  };
}
// Hors de la garde-robe, le studio se referme (il revient tout seul tant qu'une tenue du jour existe).
if (typeof window.onPage === "function") { const opAvantMt = window.onPage; window.onPage = function (p) { if (p !== "garde") S.mtOpen = 0; return opAvantMt.apply(this, arguments); }; }

addEventListener("click", e => {
  const t = e.target.closest("[data-mttab],[data-mtgo],[data-mtune],[data-mtautre],[data-mtocc]");
  if (!t) return;
  e.stopPropagation();
  if (t.dataset.mttab) { if (S.page !== t.dataset.mttab) { S.flow = null; go(t.dataset.mttab); } return; }
  if (S.jrBusy) return;
  if (t.hasAttribute("data-mtgo")) return mtComposer(false);
  if (t.hasAttribute("data-mtune")) return mtComposer(true, true);
  if (t.hasAttribute("data-mtautre")) return mtComposer(true);
  if (t.dataset.mtocc) { S.jrOcc = t.dataset.mtocc; S.jrErr = ""; return mtComposer(false); }
}, true);

(function mtCSS() {
  const st = document.createElement("style");
  st.textContent = `
.mt-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:6px 0 16px;padding:4px;border-radius:999px;background:rgba(255,255,255,.8);border:1px solid #E6DACA}
.mt-tabs button{min-height:44px;border:0;border-radius:999px;background:none;font:inherit;font-size:15px;font-weight:600;color:#6B625A;cursor:pointer}
.mt-tabs button[aria-selected="true"]{background:var(--dd-bordeaux,#6B1A2C);color:#fff;box-shadow:0 3px 10px rgba(107,26,44,.25)}
.mt-studio{display:flex;flex-direction:column;gap:10px;margin:0 0 20px;padding:18px 16px;border-radius:22px;background:#FFFFFF;border:1px solid #EAE3D8;box-shadow:0 6px 22px rgba(42,36,32,.08)}
.mt-studio .btn{margin:0}
.mt-t{font-size:20px;line-height:1.25}
.mt-s,.mt-c{margin:0;font-size:14.5px;line-height:1.45;color:#5D534B}
.mt-ph{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:8px}
.mt-p{margin:0;display:flex;flex-direction:column;gap:4px}
.mt-p img,.mt-p .gr-ph{width:100%;aspect-ratio:1;object-fit:contain;border-radius:14px;background:#F5F1EB;display:block}
.mt-p figcaption{font-size:12px;color:#6B625A;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mt-anim .mt-p{animation:mtIn .55s cubic-bezier(.2,.8,.25,1.1) both;animation-delay:calc(var(--i) * .35s + .15s)}
.mt-anim .mt-c,.mt-anim .mt-acts{animation:mtFade .4s ease both;animation-delay:calc(var(--n,3) * .35s + .4s)}
@keyframes mtIn{from{opacity:0;transform:translateY(26px) scale(.86) rotate(-3deg)}to{opacity:1;transform:none}}
@keyframes mtFade{from{opacity:0}to{opacity:1}}
.mt-slot{aspect-ratio:1;border-radius:14px;background:linear-gradient(100deg,#F3EDE4 30%,#FBF8F2 50%,#F3EDE4 70%);background-size:220% 100%;animation:mtShim 1.3s linear infinite;animation-delay:calc(var(--i) * .15s)}
@keyframes mtShim{from{background-position:120% 0}to{background-position:-120% 0}}
.mt-acts{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.mt-acts .btn{flex:1 1 0;min-width:0;min-height:48px;padding-inline:12px;white-space:nowrap;font-size:15px}
.mt-ok{flex:1 1 140px;text-align:center;padding:12px;border-radius:999px;background:#F5F1EB;color:var(--dd-bordeaux,#6B1A2C);font-weight:600}
.mt-autre{align-self:center;min-height:44px}
.mt-q{margin:6px 0 0;font-size:13px;color:#6B625A}
.mt-occ{display:flex;flex-wrap:wrap;gap:8px}
.mt-occ button{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:7px 13px;border:1px solid #E6DACA;border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-size:13.5px;cursor:pointer}
.mt-occ button[aria-pressed="true"]{border-color:var(--dd-bordeaux,#6B1A2C);background:var(--dd-bordeaux,#6B1A2C);color:#fff}
@media (prefers-reduced-motion:reduce){.mt-anim .mt-p,.mt-anim .mt-c,.mt-anim .mt-acts,.mt-slot{animation:none}}`;
  document.head.appendChild(st);
})();
