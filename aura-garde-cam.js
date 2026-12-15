/* v254 (15 décembre 2026, Imen : « كي نصور صورة ما تطلعليش في خزانتي وما تتحطش في مكانها »)
   Caméra DANS l'app pour la garde-robe.
   Avant : « Photographier » ouvrait l'appareil photo du téléphone (input capture). Pendant ce temps l'app passe
   en arrière-plan ; sur iPhone (app ajoutée à l'écran d'accueil) et sur Android, le téléphone la ferme souvent
   pour libérer de la mémoire (soie animée, vidéos de Diva…) → au retour l'app redémarre et la photo est perdue.
   Le retour déclenchait aussi `checkUpdate()` : si une nouvelle version était en ligne, l'app se rechargeait
   au milieu du rangement → pièce restée « Article » sans catégorie.
   Maintenant : la caméra s'ouvre à l'intérieur de l'app (caméra arrière, sans minuteur), on peut enchaîner
   plusieurs photos, chaque photo part tout de suite dans `grAdd` (rangement par Diva). Si la caméra n'est pas
   autorisée → ancien appareil photo du téléphone en secours. La galerie (input sans capture) ne change pas.
   Tant qu'un rangement est en cours (`window.GR_ADD_N`), l'app ne se met pas à jour (voir checkUpdate). */
(function () {
  let GC = null, natif = null;
  window.GR_ADD_N = 0;

  // Compte les rangements en cours (checkUpdate attend qu'ils soient finis).
  if (typeof grAdd === "function") {
    const avant = grAdd;
    grAdd = async function () {
      window.GR_ADD_N++;
      try { return await avant.apply(this, arguments); }
      finally { window.GR_ADD_N = Math.max(0, window.GR_ADD_N - 1); }
    };
  }

  const peut = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  function cible(e) {
    const t = e.target;
    if (!t || !t.closest) return null;
    const inp = t.matches && t.matches("input[type=file]") ? t : (t.closest("label") || { querySelector: () => null }).querySelector("input[type=file]");
    if (!inp || !inp.hasAttribute("capture")) return null;
    if (!inp.hasAttribute("data-gadd") && !inp.hasAttribute("data-ggadd")) return null;
    return inp;
  }
  // Le clic sur « Photographier » ouvre la caméra de l'app au lieu de celle du téléphone.
  document.addEventListener("click", e => {
    const inp = cible(e);
    if (!inp || inp === natif || !peut()) return;
    e.preventDefault(); e.stopPropagation();
    gcOpen(inp);
  }, true);

  function gcOpen(inp) {
    if (document.getElementById("cam")) return;
    try { if (typeof stopVoice === "function") stopVoice(); } catch (e) {}
    GC = { inp, n: 0, busy: false, st: null, guide: S.page === "g_guide" };
    const d = document.createElement("div");
    d.id = "cam"; d.className = "guided gcam"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Photographier mes vêtements");
    d.innerHTML = `<div class="vw"><video id="camv" playsinline muted autoplay></video>
  <div class="tipb" id="camtip" role="status">Pose tes pièces à plat sur un fond blanc, puis touche le bouton.</div><div class="fl" id="camfl"></div>
  <div class="gc-n" id="gcn" hidden></div></div>
  <div class="bar"><button data-gcx aria-label="Fermer">✕</button><button class="shoot" data-gcgo aria-label="Prendre la photo"></button><button data-gcok class="gc-ok" hidden>Terminé ✓</button></div>`;
    document.body.appendChild(d);
    if (window.i18nApply) i18nApply();
    gcStart();
  }
  async function gcStart() {
    const v = document.getElementById("camv");
    if (!v || !GC) return;
    try {
      GC.st = await camStream("environment");
      if (!GC) { GC_stop(); return; }
      v.srcObject = GC.st;
      await v.play().catch(() => {});
    } catch (e) {
      // Caméra refusée ou absente : appareil photo du téléphone, comme avant.
      const inp = GC && GC.inp; gcClose();
      if (inp && document.contains(inp)) { natif = inp; try { inp.click(); } finally { setTimeout(() => { natif = null; }, 0); } }
      else toast("Autorise la caméra pour prendre la photo.");
    }
  }
  function GC_stop(st) { try { (st || (GC && GC.st)) && (st || GC.st).getTracks().forEach(t => t.stop()); } catch (e) {} }
  function gcClose() {
    if (GC) GC_stop(GC.st);
    const fin = GC; GC = null;
    const d = document.getElementById("cam"); if (d) d.remove();
    if (fin && fin.n && S.page === "garde") { const y = window.scrollY; render(false); window.scrollTo(0, y); }
  }
  async function gcGo() {
    if (!GC || GC.busy) return;
    const v = document.getElementById("camv");
    if (!v || !v.videoWidth) { toast("La caméra démarre… réessaie dans une seconde."); return; }
    GC.busy = true;
    try { camBeep(1320, .12); } catch (e) {}
    const k = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight));
    const w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k);
    let c;
    try {
      c = await camRafale(v, c => { c.width = w; c.height = h; const x = c.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(v, 0, 0, w, h); }, 3);
    } catch (e) { c = null; }
    if (!GC) return;
    const fl = document.getElementById("camfl");
    if (fl) { fl.style.opacity = "1"; setTimeout(() => { fl.style.opacity = "0"; }, 150); }
    if (!c) { GC.busy = false; toast("La photo n’a pas marché. Réessaie."); return; }
    c.toBlob(b => {
      if (!GC) return;
      GC.busy = false;
      if (!b) { toast("La photo n’a pas marché. Réessaie."); return; }
      const f = new File([b], "piece-" + Date.now() + ".jpg", { type: "image/jpeg" });
      if (GC.guide && S.page === "g_guide") { GC.guide = false; back(); }
      if (GC.n === 0 && GC.inp && GC.inp.hasAttribute("data-ggadd") && typeof ggNote === "function") { try { ggNote(); } catch (e) {} }
      GC.n++;
      const n = document.getElementById("gcn"), ok = document.querySelector("#cam [data-gcok]");
      if (n) { n.hidden = false; n.textContent = tr("✓ {0} photo(s) envoyée(s) à Diva : elle range tes pièces").replace("{0}", GC.n); }
      if (ok) ok.hidden = false;
      const tip = document.getElementById("camtip");
      if (tip) tip.textContent = tr("Encore une ? Change de pièces et touche le bouton.");
      grAdd([f]);
    }, "image/jpeg", .92);
  }
  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("[data-gcx],[data-gcgo],[data-gcok]");
    if (!t || !GC) return;
    if (t.hasAttribute("data-gcgo")) gcGo(); else gcClose();
  });
  window.gcOpen = gcOpen; window.gcClose = gcClose;

  const st = document.createElement("style");
  st.textContent = `#cam.gcam .vw video{object-fit:cover}
#cam.gcam .bar{justify-content:space-between;padding-left:22px;padding-right:22px}
#cam.gcam .bar .shoot{width:72px;height:72px;padding:0;background:#fff;border:5px solid rgba(255,255,255,.45);background-clip:padding-box}
#cam.gcam .bar .gc-ok{background:var(--dd-champagne,#E9D6AE);color:#1C1714;font-weight:600}
#cam.gcam .bar [data-gcx]{min-width:48px}
#cam.gcam .bar .gc-ok[hidden]{display:inline-block;visibility:hidden}
#cam .gc-n{position:absolute;left:14px;right:14px;bottom:14px;background:rgba(0,0,0,.62);color:#fff;border-radius:14px;padding:10px 14px;font-size:14px;text-align:center}`;
  document.head.appendChild(st);
})();
