/* v255 (15 décembre 2026, Imen : « الاناليز متاع الصور تاخذ برشا وقت… نحب يصير بسرعة »)
   ANALYSE EN AVANCE. Avant : tout commençait quand la cliente touchait « Analyser » (outils de mesure
   MediaPipe téléchargés à ce moment-là, puis mesure, puis Gemini).
   Maintenant :
   1) Dès qu'elle arrive sur la page photo (visage / silhouette), les outils de mesure se téléchargent
      en arrière-plan (`MESURE.charger()`, `SILHOUETTE.charger()`).
   2) Dès que la photo est prise (et pas trop sombre), l'analyse complète part tout de suite
      (mesure sur le téléphone + Gemini + correction) pendant qu'elle regarde sa photo.
      Quand elle touche le bouton, le résultat est souvent déjà là. Nouvelle photo = nouvelle analyse.
   3) Colorimétrie : la préparation de la photo (feuille blanche, teint) est faite en avance ;
      seul Gemini attend la fin du questionnaire (le prompt dépend de ses réponses).
   `runMod` (index.html) demande d'abord `viteResultat(key, file)` ; s'il n'y a rien ou si l'avance a
   échoué (réseau), il refait l'analyse normale. */
(function () {
  const PRE = {};      // key → {f, p}  (p = promesse du résultat final, déjà corrigé)
  const COL = new WeakMap();
  window.VITE_PRE = PRE;

  const dansFlow = k => Array.isArray(S.flow) && S.flow.includes(k);
  function prechargerOutils(page) {
    try {
      if ((page === "a_face" || page === "a_intro") && window.MESURE && MESURE.charger) MESURE.charger();
      if ((page === "b_intro" || page === "a_body") && window.SILHOUETTE && SILHOUETTE.charger) SILHOUETTE.charger();
    } catch (e) {}
  }
  // Pages où on télécharge les outils à l'avance.
  const avantOnPage = window.onPage;
  window.onPage = function (p) {
    try { prechargerOutils(p); } catch (e) {}
    if (typeof avantOnPage === "function") return avantOnPage.apply(this, arguments);
  };

  window.viteColPrep = function (f) {
    if (!f || !window.COULEUR) return null;
    if (!COL.has(f)) { const p = COULEUR.preparer(f); p.catch(() => {}); COL.set(f, p); }
    return COL.get(f);
  };

  async function lancer(key, f) {
    const sm = await getSample();
    if (!sm || !sm.json) return null;
    if (key === "visage") {
      const p = await prepVisage(f);
      if (p && p.erreur) return p;
      const r = await sm.json(p, { images: [f] });
      return fixVisage(r);
    }
    if (key === "corps") {
      const p = await prepCorps(f);
      if (p && p.erreur) return p;
      const r = await sm.json(p, { images: [f] });
      return fixCorps(r);
    }
    return null;
  }
  function demarrer(key, f) {
    if (PRE[key] && PRE[key].f === f) return;
    const p = lancer(key, f);
    p.catch(() => {});
    PRE[key] = { f, p };
  }

  // Après chaque photo : on lance l'analyse qui suivra (si elle est au programme).
  if (typeof setPhoto === "function") {
    const avant = setPhoto;
    setPhoto = async function (k, f) {
      const r = await avant.apply(this, arguments);
      try {
        if (S.file[k] !== f || (S.dark && S.dark[k])) return r;
        if (k === "face") {
          if (dansFlow("v_run")) demarrer("visage", f);
          if (dansFlow("k_run")) viteColPrep(f);
        }
        if (k === "body" && dansFlow("c_run")) demarrer("corps", f);
      } catch (e) {}
      return r;
    };
  }

  // Résultat déjà prêt (ou en route) pour cette photo ; null sinon. Une avance ratée (réseau) → null.
  window.viteResultat = async function (key, f) {
    const x = PRE[key];
    if (!x || x.f !== f) return null;
    delete PRE[key];
    try {
      const r = await x.p;
      if (!r || r.fail) return null;
      return r;
    } catch (e) { return null; }
  };
})();
