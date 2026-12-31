// Extensions : personnages, voix, actions, santé, carnet, faune, jour/nuit
const NOMS='Moussa,Awa,Ibou,Fatou,Cheikh,Pape,Aminata,Lamine,Khady,Ousmane,Mariama,Babacar,Ndèye,Alioune,Coumba,Serigne,Astou,Malick,Rokhaya,Assane,Bineta,Abdou,Seynabou,Mamadou,Yacine,Idrissa,Sokhna,Boubacar,Adja,Youssou'.split(',');
const VIES=['Je veux payer les soins de mon père.','Ma fille m’attend à la maison.','Je suis maçon, je cherche du travail.','Je voulais finir mes études.','Toute ma famille a cotisé pour moi.','Les gros bateaux ont vidé notre mer.','J’ai peur, mais je n’ose pas le dire.','Si on rentre, j’ouvrirai un petit commerce.'];
const levres=mat(0x7a2e2e),pantalon=mat(0x2a2f45);
function membre(g,m,r,l,x,y,z,rz,rx){const o=add(cyl(r,r,l),m,x,y,z,g);o.rotation.set(rx||0,0,rz||0);return o}
const tetes=gens.map((g,i)=>{
  const t=g.children.find(o=>o.geometry.type==='SphereGeometry'),peau=t.material,habit=g.children[0].material;
  add(ball(.05),peau,.23,-.04,0,t);add(box(.03,.03,.11),levres,.2,-.11,0,t);
  for(const s of[-1,1]){
    add(ball(.05),peau,0,0,s*.22,t);
    membre(g,habit,.07,.45,.08,.68,s*.27,.5,-s*.15);add(ball(.065),peau,.22,.48,s*.3,g);
    membre(g,pantalon,.09,.45,.2,.15,s*.12,Math.PI/2);membre(g,pantalon,.08,.4,.42,-.03,s*.12);
  }
  membre(g,peau,.08,.14,0,.98,0);g.traverse(o=>o.userData.qui=i);return t;
});
// Voix
let voix=true;
function parler(t,i){
  if(!voix||!son||!window.speechSynthesis)return;speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';u.pitch=i%2?1.35:.8;speechSynthesis.speak(u);
}
function note2(t){E.journal.unshift(Math.floor(E.temps)+' s : '+t);E.journal.length=Math.min(E.journal.length,8)}
function discuter(i){
  const s=E.sante[i],t=s<35?'Je ne me sens pas bien… aidez-moi.':E.eau<30?'J’ai tellement soif.':VIES[i%VIES.length];
  dire(`${NOMS[i]} (santé ${s|0} %) : « ${t} »`);parler(t,i);
}
$('bParler').onclick=()=>{audio();discuter(Math.random()*30|0)};
// Toucher un passager
const rayon=new T.Raycaster();let ox,oy;
R.domElement.addEventListener('pointerdown',e=>{ox=e.clientX;oy=e.clientY});
R.domElement.addEventListener('pointerup',e=>{
  if(pause||Math.hypot(e.clientX-ox,e.clientY-oy)>8)return;
  const d=jeu.classList.contains('tourne'),l=d?innerHeight:innerWidth,ht=d?innerWidth:innerHeight,u=d?e.clientY:e.clientX,w=d?innerWidth-e.clientX:e.clientY;
  rayon.setFromCamera({x:u/l*2-1,y:1-w/ht*2},cam);
  const h1=rayon.intersectObjects(gens,true)[0];if(h1)discuter(h1.object.userData.qui);
});
// Actions à bord
const malade=()=>E.sante.indexOf(Math.min(...E.sante));
function agir(cle,delai,f){
  if(E.temps<(E.attente[cle]||0)){jouer();return dire('Attends encore un peu.')}
  E.attente[cle]=E.temps+delai;const t=f();note2(t);jouer();dire(t);sauver();
}
function actions(){ecran('Actions à bord',`Eau dans la pirogue : ${E.fond|0} % · Poissons : ${E.poissons}`,[
  ['Écoper',()=>agir('eco',6,()=>{E.fond=Math.max(0,E.fond-30);return 'Tout le monde écope. L’eau baisse.'})],
  ['Soigner le plus faible',()=>agir('soin',15,()=>{const i=malade();if(E.eau<8)return 'Plus assez d’eau pour soigner.';E.eau-=8;E.sante[i]=Math.min(100,E.sante[i]+40);return NOMS[i]+' reprend des forces.'})],
  ['Pêcher',()=>agir('peche',20,()=>{const n=Math.random()*4|0;E.poissons+=n;return n?n+' poisson(s) pêché(s) !':'Rien ne mord.'})],
  ['Partager un repas',()=>agir('repas',10,()=>{if(!E.poissons)return 'Il n’y a rien à partager.';E.poissons--;appliquer({moral:12});E.sante=E.sante.map(s=>Math.min(100,s+5));return 'Le repas redonne du courage.'})],
  ['Chanter',()=>agir('chant',20,()=>{appliquer({moral:10});parler('Courage, restons ensemble !',1);return 'Les voix s’élèvent sur la mer.'})],
  ['Passagers et carnet',carnet],['Retour',jouer]])}
function carnet(){
  const faibles=E.sante.map((s,i)=>[s,NOMS[i]]).sort((a,b)=>a[0]-b[0]).slice(0,5).map(a=>a[1]+' '+(a[0]|0)+' %').join(', ');
  ecran('Carnet de bord','Plus faibles : '+faibles+'. '+(E.journal.join(' — ')||'Rien à signaler.'),[['Voix : '+(voix?'oui':'non'),()=>{voix=!voix;carnet()}],['Retour',actions]]);
}
const bA=document.createElement('button');bA.textContent='Actions';bA.onclick=()=>{if(!pause&&!E.fini)actions()};$('actions').prepend(bA);
const lancer0=lancer;
lancer=(etat,reprise)=>{lancer0(Object.assign({sante:Array(30).fill(100),fond:0,poissons:2,journal:[],attente:{}},etat),reprise)};
// Oiseaux, dauphins, soleil
const oiseaux=[],dauphins=[];
for(let i=0;i<6;i++){const o=new T.Group();for(const s of[-1,1])add(box(.3,.05,1),mat(0xffffff),0,0,s*.5,o);S.add(o);oiseaux.push(o)}
for(let i=0;i<3;i++){const d=add(ball(.6),mat(0x5b7c8f),0,-3,0,S);d.scale.set(2,.55,.55);dauphins.push(d)}
const astre=add(ball(5),new T.MeshBasicMaterial({color:0xffd27a,fog:false}),0,0,0,S),nuit=new T.Color(0x0b1730);
let avant=0;
function vie(ms){
  const t=ms/1000,dt=Math.min(t-avant,.05);avant=t;requestAnimationFrame(vie);
  oiseaux.forEach((o,i)=>{const a=t*.3+i;o.position.set(px+Math.cos(a)*(14+i*2),9+Math.sin(t+i),pz+Math.sin(a)*(14+i*2));o.rotation.y=-a-Math.PI/2;o.children.forEach((w,j)=>w.rotation.x=Math.sin(t*6+i)*(j?-.5:.5))});
  dauphins.forEach((d,i)=>{const s=Math.sin(t*1.4+i*.7);d.position.set(px+i*4-4,s*2-1.2,pz+9+i*2);d.rotation.z=Math.cos(t*1.4+i*.7)*.7});
  tetes.forEach((h,i)=>{h.rotation.y=Math.sin(t*.5+i*2)*.6;const malade_=E&&E.sante&&E.sante[i]<35;h.rotation.z=malade_?-.45:0});
  if(!E||!E.sante)return;
  const k=Math.min(E.temps/90,1),sc=SCENARIOS[E.sc];
  S.background.set(sc.ciel).lerp(nuit,sc.pluie?0:k*.85);S.fog.color.copy(S.background);
  astre.position.set(px+90,30-k*34,pz-60);astre.visible=!sc.pluie;
  if(pause||E.fini)return;
  E.fond=Math.min(100,E.fond+dt*(sc.pluie?1.6:.6));
  const mal=.25+(E.eau<30?.6:0)+(sc.pluie?.2:0);
  E.sante=E.sante.map((s,i)=>Math.max(0,s-dt*mal*(1+i%5*.3)));
  if(E.fond>60)appliquer({moral:-dt*.8});
  if(E.fond>=100){note2('La pirogue a sombré.');finir('drame')}
}
requestAnimationFrame(vie);
