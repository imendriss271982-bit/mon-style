// Test des événements du Golfe (v155) : d'abord le pays de la cliente, puis « Ailleurs dans le Golfe ».
// Lancer : python3 -m http.server 8765 (dans le dossier du projet), puis : node tests/events.js
const {chromium}=require('playwright');
const URL=process.env.URL||'http://localhost:8765/';
(async()=>{const b=await chromium.launch(),errs=[],ko=[];const ok=(c,m)=>{if(c)console.log('✓ '+m);else{ko.push(m);console.log('✗ '+m)}};
 const p=await b.newPage({viewport:{width:390,height:844}});p.on('pageerror',e=>errs.push(e.message));
 // v231 : le test a ses PROPRES événements (dates calculées autour d'aujourd'hui). Avant, il dépendait du vrai events.json :
 // quand un événement disparaissait de la liste, le test échouait et l'app n'était plus publiée (22/11/2026).
 const j=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10),T=(x,ar)=>({fr:x,en:x,ar:ar||x});
 const FIX={maj:j(0),evenements:[
  {debut:j(-5),fin:j(20),lieu:'M7',titre:T('ERDEM Test'),desc:T('Expo'),type:'mode',lien:'https://example.com/a',pays:'QA'},
  {debut:j(3),fin:j(9),lieu:'Dubai',titre:T('Dubai Shopping Festival'),desc:T('Soldes'),type:'mode',lien:'https://example.com/b',pays:'AE'},
  {debut:j(1),fin:j(40),lieu:'Riyadh',titre:T('Riyadh Season'),desc:T('Saison'),type:'mode',lien:'https://example.com/c',pays:'SA'},
  {debut:j(2),fin:j(6),lieu:'Manama',titre:T('Jewellery Arabia'),desc:T('Bijoux'),type:'bijoux',lien:'https://example.com/d',pays:'BH'},
  {debut:j(-40),fin:j(-2),lieu:'Doha',titre:T('Événement passé'),desc:T('Fini'),type:'mode',pays:'QA'}]};
 await p.route('**/events.json*',r=>r.fulfill({contentType:'application/json',body:JSON.stringify(FIX)}));
 const open=async(pays,lang='fr')=>{await p.goto(URL);await p.evaluate(([pays,lang])=>{localStorage.clear();localStorage.setItem('monstyle',JSON.stringify({nom:'T',lang,later:true,pays}));sessionStorage.setItem('ms_hi','1')},[pays,lang]);
  await p.goto(URL);await p.waitForTimeout(1200);await p.evaluate(()=>{document.getElementById('splash')?.remove();S.hist=[];go('news')});await p.waitForTimeout(600);return p.evaluate(()=>document.querySelector('#page').innerText)};
 let t=await open('QA');
 ok(/Événements mode et beauté/.test(t),'Titre Golfe');
 ok(t.indexOf('ERDEM')>=0&&t.indexOf('ERDEM')<t.indexOf('Ailleurs dans le Golfe'),'Qatar : événements du Qatar en premier');
 ok(t.indexOf('Dubai Shopping Festival')>t.indexOf('Ailleurs dans le Golfe')&&/Ailleurs dans le Golfe/.test(t),'Qatar : le reste du Golfe en dessous');
 ok(!/Événement passé/.test(t),'Événement terminé caché');
 t=await open('SA');
 ok(t.indexOf('Riyadh Season')>=0&&t.indexOf('Riyadh Season')<t.indexOf('Ailleurs dans le Golfe'),'Arabie saoudite : Riyadh Season en premier');
 ok(/Qatar/.test(t.split('Ailleurs dans le Golfe')[1]||''),'Ailleurs : le pays est indiqué');
 t=await open('KW');
 ok(/Pas encore d’événement annoncé dans ton pays/.test(t),'Koweït : message clair quand rien n’est annoncé');
 ok(/Jewellery Arabia/.test(t),'Koweït : voit les événements du Golfe');
 t=await open('AE','ar');
 ok(/في باقي الخليج/.test(t)&&/فعاليات الموضة والجمال/.test(t),'Arabe : titres traduits');
 ok(!errs.length,'Aucune erreur JavaScript'+(errs.length?' : '+errs.join(' | '):''));
 await b.close();console.log(ko.length?ko.length+' échec(s)':'Tous les tests passent');process.exit(ko.length?1:0)})();
