// Tests v236 « Je te prépare ta tenue » : carte de l'accueil → garde-robe, Diva assemble la tenue dans la garde-robe,
// onglets « Mes pièces / Mes tenues », « Change une pièce », « Une autre tenue », occasion, « Je la porte », arabe, largeurs.
// L'IA et la météo sont simulées. Lancer : python3 -m http.server 8765, puis : node tests/matin.js
const {chromium}=require('playwright');const URL=process.env.URL||'http://localhost:8765/';
let fails=0;const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 await p.route('https://api.open-meteo.com/**',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({current:{temperature_2m:29},daily:{temperature_2m_max:[31],temperature_2m_min:[24]}})}));
 const items=[['haut','Chemise en soie','blanc'],['haut','Blouse fluide','beige'],['pantalon','Pantalon large','noir'],['jupe','Jupe plissée','camel'],['chaussures','Escarpins','nude'],['sac','Sac structuré','noir']].map((a,i)=>({id:'it'+i,cat:a[0],nom:a[1],couleur:a[2],hex:'',img:''}));
 const RES={corps:{forme:'Sablier',kibbe:'Soft Classic'},visage:{forme:'Ovale'}};
 const boot=async(lang)=>{await p.goto(URL);await p.waitForTimeout(900);await p.evaluate(()=>{document.getElementById('splash')?.remove();S.hist=[];home()});await p.waitForTimeout(250)};
 await p.goto(URL);
 await p.evaluate(([it,res])=>{localStorage.clear();localStorage.setItem('monstyle',JSON.stringify({nom:'Imen',lang:'fr',later:true,info:{email:'t@t.t'},res:{...res,couleurs:{saison:Object.keys(SEASONS)[0]}}}));localStorage.setItem('monstyle_gr',JSON.stringify({items:it,looks:{},saved:[]}))},[items,RES]);
 await boot();
 const carte=await p.evaluate(()=>document.querySelector('.am-mot.am-mt')?.innerText||'');
 ok(/Imen/.test(carte)&&/prépare/.test(carte),'v237 Mot de Diva : bonjour avec le prénom + « Tu veux que je te prépare ta tenue du jour ? »');
 ok(await p.evaluate(()=>!/Imen/.test(document.querySelector('.ac-jour').innerText)),'v237 : pas de bonjour en double dans la grande carte');
 ok(await p.evaluate(()=>{const hx=document.querySelector('#page .hx');const k=[...hx.children].findIndex(x=>x.classList.contains('ac-jour'));const s=[...hx.children].findIndex(x=>x.classList.contains('ac-st'));return k>=0&&k<s}),'La carte est en haut, avant Diva');
 // Diva simulée : 1) tenue, 2) une pièce changée, 3) autre tenue
 await p.evaluate(()=>{window.__pr=[];let n=0;SAMPLE={json:async pr=>{__pr.push(pr);n++;await new Promise(r=>setTimeout(r,250));
  return n===1?{titre:'Douceur du matin',pieces:['it0','it2','it4'],conseil:'Le blanc éclaire ton teint.'}:n===2?{titre:'Douceur du matin',pieces:['it1','it2','it4'],conseil:'La blouse adoucit.'}:{titre:'Jupe et soie',pieces:['it0','it3','it5'],conseil:'Fluide et chic.'}}}});
 await p.click('.ac-jour [data-acgo]');await p.waitForTimeout(80);
 ok(await p.evaluate(()=>S.page==='garde'),'Le bouton ouvre la garde-robe');
 ok(await p.evaluate(()=>!!document.querySelector('.mt-studio.mt-busy .mt-slot')),'Pendant que Diva choisit : « J’ouvre ta garde-robe… »');
 await p.waitForTimeout(600);
 ok(await p.evaluate(()=>document.querySelectorAll('.mt-studio .mt-p').length===3&&/Douceur du matin/.test(document.querySelector('.mt-t').textContent)),'La tenue apparaît dans la garde-robe avec ses 3 pièces');
 ok(await p.evaluate(()=>document.querySelector('.mt-studio').classList.contains('mt-anim')),'Les pièces arrivent une par une (animation)');
 ok(await p.evaluate(()=>/Météo|°C/.test(__pr[0])),'Diva reçoit la météo');
 await p.evaluate(()=>render(false));
 ok(await p.evaluate(()=>!document.querySelector('.mt-studio').classList.contains('mt-anim')),'Animation une seule fois (pas à chaque rendu)');
 ok(await p.evaluate(()=>!!document.querySelector('.mt-studio [data-jporte]')&&!!document.querySelector('[data-mtune]')&&!!document.querySelector('[data-mtautre]')),'3 actions : Je la porte / Change une pièce / Une autre tenue');
 ok(await p.evaluate(()=>document.querySelectorAll('.mt-tabs [role=tab]').length===2&&document.querySelector('.mt-tabs [aria-selected=true]').dataset.mttab==='garde'),'Onglets « Mes pièces / Mes tenues » (Mes pièces choisi)');
 ok(await p.evaluate(()=>!document.querySelector('.gr-tot')&&document.querySelectorAll('.gr-grid .gr-it').length===6),'Les pièces restent en dessous, ancien lien « Mes tenues » remplacé');
 await p.click('[data-mtune]');await p.waitForTimeout(700);
 ok(await p.evaluate(()=>/EXACTEMENT UNE seule pièce/.test(__pr[1])&&/it0\+it2\+it4/.test(__pr[1])),'« Change une pièce » : Diva garde la tenue et change une seule pièce');
 ok(await p.evaluate(()=>JR.look.pieces.join()==='it1,it2,it4'&&S.page==='garde'),'Nouvelle tenue affichée dans la garde-robe');
 await p.click('[data-mtautre]');await p.waitForTimeout(700);
 ok(await p.evaluate(()=>/différente de celles-ci/.test(__pr[2])&&JR.look.titre==='Jupe et soie'),'« Une autre tenue » : tenue différente');
 await p.click('.mt-studio [data-jporte]');await p.waitForTimeout(200);
 ok(await p.evaluate(()=>JR.porte===1&&!!document.querySelector('.mt-ok')&&GR.items.find(x=>x.id==='it3').w.includes(jrAuj())),'« Je la porte » : date notée, « Portée aujourd’hui ✓ »');
 // Occasion
 await p.evaluate(()=>{SAMPLE={json:async pr=>{__pr.push(pr);return {titre:'Soir chic',pieces:['it1','it3','it5'],conseil:'Chic.'}}}});
 await p.click('[data-mtocc="soiree"]');await p.waitForTimeout(400);
 ok(await p.evaluate(()=>/Soirée/.test(__pr[__pr.length-1])&&JR.look.titre==='Soir chic'&&document.querySelector('[data-mtocc="soiree"]').getAttribute('aria-pressed')==='true'),'Occasion choisie → nouvelle tenue pour l’occasion');
 // Onglet Mes tenues
 await p.click('[data-mttab="tenues"]');await p.waitForTimeout(250);
 ok(await p.evaluate(()=>S.page==='tenues'&&document.querySelector('.mt-tabs [aria-selected=true]').dataset.mttab==='tenues'),'Onglet « Mes tenues » → Créer une tenue');
 await p.click('[data-mttab="garde"]');await p.waitForTimeout(250);
 ok(await p.evaluate(()=>S.page==='garde'&&!!document.querySelector('.mt-studio .mt-p')),'Retour « Mes pièces » : la tenue du jour est toujours là');
 // Accueil : tenue prête
 await p.evaluate(()=>{S.hist=[];home()});await p.waitForTimeout(250);
 ok(await p.evaluate(()=>/prête/.test(document.querySelector('.am-mot').innerText)&&/Soir chic/.test(document.querySelector('.ac-jour').innerText)),'Accueil : « Ta tenue du jour est prête 💕 » (mot de Diva) + la tenue dans la carte');
 await p.evaluate(()=>{window.__n=__pr.length});await p.click('.ac-jour [data-acgo]');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>S.page==='garde'&&__pr.length===__n),'Tenue prête : la garde-robe s’ouvre sans redemander à Diva');
 // Garde-robe vide : la carte invite à photographier
 await p.evaluate(()=>{localStorage.setItem('monstyle_gr',JSON.stringify({items:[],looks:{},saved:[]}));localStorage.removeItem('monstyle_jour')});
 await boot();
 ok(await p.evaluate(()=>{const c=document.querySelector('.ac-jour');return /Photographie 5 pièces/.test(c.innerText)&&c.dataset.go==='garde'}),'Garde-robe vide : « Photographie 5 pièces » → garde-robe');
 await p.evaluate(()=>go('garde'));await p.waitForTimeout(200);
 ok(await p.evaluate(()=>!document.querySelector('.mt-studio')&&!!document.querySelector('.mt-tabs')),'Garde-robe vide : pas de studio, onglets présents');
 // Arabe
 await p.evaluate(it=>{localStorage.setItem('monstyle_gr',JSON.stringify({items:it,looks:{},saved:[]}));const m=JSON.parse(localStorage.getItem('monstyle'));m.lang='ar';localStorage.setItem('monstyle',JSON.stringify(m))},items);
 await boot();await p.waitForTimeout(300);
 const ar=await p.evaluate(()=>document.querySelector('.am-mot').innerText);
 ok(/(صباحچ|يومچ|مساءچ) حلو/.test(ar)&&/أنسّق/.test(ar),'Arabe : « صباحچ حلو … تبين أنسّق لچ لبسچ اليوم؟ » ('+ar.split('\n')[0]+')');
 await p.evaluate(()=>go('garde'));await p.waitForTimeout(200);
 ok(await p.evaluate(()=>/قطعي/.test(document.querySelector('.mt-tabs').innerText)),'Arabe : onglet « قطعي »');
 // Largeurs
 await p.evaluate(()=>{S.lang='fr';JR={d:jrAuj(),occ:'quotidien',porte:0,vus:[],look:{titre:'Douceur',pieces:['it0','it2','it4','it5'],conseil:'Joli.',manque:''}};jrSave()});
 for(const w of [320,360,430,768]){await p.setViewportSize({width:w,height:800});const bad=[];
  for(const pg of ['garde','home','tenues']){await p.evaluate(x=>{S.hist=[];go(x)},pg);await p.waitForTimeout(500);
   const r=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,W:document.documentElement.clientWidth}));if(r.sw>r.W)bad.push(pg)}
  ok(!bad.length,w+' px : aucun débordement'+(bad.length?' — '+bad.join(','):''))}
 ok(!errs.length,'Aucune erreur JavaScript'+(errs.length?' : '+errs.join(' | '):''));
 console.log(fails?fails+' test(s) en échec':'Tous les tests passent');await b.close();process.exit(fails?1:0)})();
