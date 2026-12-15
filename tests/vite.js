// Test v255 : l'analyse part DÈS que la photo est prise ; quand la cliente touche le bouton, le résultat est déjà là.
// Lancer : python3 -m http.server 8765, puis : node tests/vite.js
const {chromium}=require('playwright');const URL=process.env.URL||'http://localhost:8765/';
let fails=0;const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 await p.goto(URL);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('monstyle',JSON.stringify({nom:'Test',lang:'fr',later:true,email:'t@t.fr',res:{}}))});
 await p.goto(URL);await p.waitForTimeout(1000);
 const photo=async(k)=>p.evaluate(async k=>{const c=document.createElement('canvas');c.width=400;c.height=600;const g=c.getContext('2d');g.fillStyle='#ddd';g.fillRect(0,0,400,600);
  const bl=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));await setPhoto(k,new File([bl],k+'.jpg',{type:'image/jpeg'}))},k);
 // Visage : Gemini simulé met 1,5 s.
 await p.evaluate(()=>{document.getElementById('splash')?.remove();window.__n=0;
  MESURE.mesurer=async()=>null;SILHOUETTE.mesurer=async()=>null;
  SAMPLE={json:async pr=>{__n++;await new Promise(z=>setTimeout(z,1500));return /silhouette|Silhouette|corps/.test(pr)&&!/visage d/.test(pr)?{forme:'X · Sablier',kibbe:'Natural',pourquoi:'p'}:{forme:'Ovale',pourquoi:'Explication.',coupes:'c',couleur_cheveux:'c',lunettes:'l',makeup:'k'}}};
  S.res.visage=null;S.hist=['home'];S.flow=['a_face','v_run','r_visage'];go('a_face')});
 await photo('face');
 ok(await p.evaluate(()=>!!(VITE_PRE.visage)),'Analyse du visage lancée dès la photo');
 await p.waitForTimeout(1800); // elle regarde sa photo puis touche « Analyser »
 const t0=Date.now();await p.evaluate(async()=>{go('v_run');await run('v_run')});const ms=Date.now()-t0;
 await p.waitForTimeout(200);
 ok(await p.evaluate(()=>S.res.visage&&S.res.visage.forme==='Ovale'),'Résultat du visage reçu');
 ok(ms<700,'Résultat presque immédiat après le bouton ('+ms+' ms au lieu de ~1500)');
 ok(await p.evaluate(()=>__n)===1,'Une seule demande à Gemini (pas de double analyse)');
 // Nouvelle photo = nouvelle analyse (l'ancienne n'est pas réutilisée)
 await p.evaluate(()=>{window.__n=0;S.res.visage=null;S.flow=['a_face','v_run','r_visage'];go('a_face')});
 await photo('face');await photo('face');
 await p.evaluate(async()=>{go('v_run');await run('v_run')});await p.waitForTimeout(200);
 ok(await p.evaluate(()=>S.res.visage&&S.res.visage.forme==='Ovale'),'Photo reprise : résultat de la dernière photo');
 // Avance ratée (réseau) → analyse normale
 await p.evaluate(()=>{let k=0;SAMPLE.json=async()=>{k++;if(k===1)throw new Error('réseau');return {forme:'Ovale',pourquoi:'x'}};S.res.visage=null;S.flow=['a_face','v_run','r_visage'];go('a_face')});
 await photo('face');await p.waitForTimeout(300);
 await p.evaluate(async()=>{go('v_run');await run('v_run')});await p.waitForTimeout(200);
 ok(await p.evaluate(()=>S.res.visage&&S.res.visage.forme==='Ovale'),'Avance ratée : l’analyse normale prend le relais');
 // Silhouette aussi
 await p.evaluate(()=>{window.__n=0;SAMPLE.json=async()=>{__n++;await new Promise(z=>setTimeout(z,1500));return {forme:'X · Sablier',kibbe:'Natural',pourquoi:'p'}};S.res.corps=null;S.flow=['b_intro','a_body','c_run','r_corps'];go('a_body')});
 await photo('body');ok(await p.evaluate(()=>!!VITE_PRE.corps),'Analyse de la silhouette lancée dès la photo');
 await p.waitForTimeout(1800);const t1=Date.now();await p.evaluate(async()=>{go('c_run');await run('c_run')});
 ok(Date.now()-t1<700&&await p.evaluate(()=>!!S.res.corps),'Silhouette prête presque tout de suite');
 // Hors parcours d'analyse : rien n'est lancé (pas de coût en plus)
 await p.evaluate(()=>{delete VITE_PRE.visage;S.flow=null;go('home')});await photo('face');
 ok(await p.evaluate(()=>!VITE_PRE.visage),'Pas d’analyse en avance hors du parcours');
 ok(!errs.length,'Aucune erreur JS '+errs.join(' | '));
 await b.close();console.log(fails?'\n'+fails+' problème(s)':'\nTout est bon');process.exit(fails?1:0)})();
