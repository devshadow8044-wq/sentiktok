const $=i=>document.getElementById(i),P=$('panneau'),CLE='pirogueSN';
let E,pause=true,px=0,pz=0,h=0,v=0,last=0,vue=0,tour=0,haut=0,joy={x:0,y:0},sauveur,son=true,tDial,prochain=25,rep=0,note=0;
const neuf=(sc,perso)=>({sc,perso,temps:0,etape:0,eau:100,essence:100,moral:80});
function lire(){try{return JSON.parse(localStorage.getItem(CLE))}catch(e){return null}}
function sauver(){try{localStorage.setItem(CLE,JSON.stringify(E))}catch(e){}}
function ecran(titre,texte,choix){
  pause=true;joy={x:0,y:0};v=0;P.style.display='flex';P.innerHTML='';
  for(const [tag,t] of[['h1',titre],['p',texte]])if(t){const e=document.createElement(tag);e.textContent=t;P.appendChild(e)}
  for(const [nom,f] of choix){const b=document.createElement('button');b.textContent=nom;b.onclick=()=>{audio();f()};P.appendChild(b)}
}
const jouer=()=>{P.style.display='none';pause=false};
function dire(t){const d=$('dialogue');d.textContent=t;d.style.opacity=1;clearTimeout(tDial);tDial=setTimeout(()=>d.style.opacity=0,4000)}
function menu(){
  const c=lire();
  ecran('PIROGUE SÉNÉGAL','Une histoire sur les dangers de la traversée clandestine.',[
    ['Nouvelle partie',choisir],...(c?[['Continuer',()=>lancer(c,true)]]:[]),['Paramètres',reglages]]);
}
function reglages(){ecran('Paramètres','',[
  ['Son : '+(son?'oui':'non'),()=>{son=!son;reglages()}],
  ['Graphismes légers',()=>{R.setPixelRatio(1);size();menu()}],['Retour',menu]])}
function choisir(){ecran('Ton personnage','',[['Modou, pêcheur',()=>scenario(0x2b59c3)],['Awa, capitaine',()=>scenario(0x8e3b8e)]])}
function scenario(p){ecran('Scénario','',Object.entries(SCENARIOS).map(([id,s])=>[s.nom,()=>lancer(neuf(id,p))]))}
function lancer(etat,reprise){
  E=etat;const s=SCENARIOS[E.sc];capitaine.color.set(E.perso);S.background.set(s.ciel);S.fog.color.set(s.ciel);S.fog.far=s.pluie?110:170;
  pluie.visible=s.pluie;px=reprise?E.x||0:0;pz=reprise?E.z||0:0;h=reprise?E.h||0:0;
  ecran(s.nom,'Des passagers embarquent en secret, avec l’espoir d’aider leur famille. Tu tiens la barre. Leur vie dépend de tes choix.',[['Monter à bord',jouer],['Rester au pays',()=>finir('retour')]]);
}
function finir(type){
  try{localStorage.removeItem(CLE)}catch(e){}
  const montrer=()=>ecran('Fin',FINS[type]+' Beaucoup de personnes sont mortes ou disparues sur la route des Canaries. Formation, visa, projet au pays : d’autres voies existent.',[['Menu principal',()=>location.reload()]]);
  if(type!=='secours')return montrer();
  jouer();E.fini=true;sauveur=new T.Group();S.add(sauveur);
  add(box(12,2,4),mat(0xf2f2f2),0,1,0,sauveur);add(box(4,2,3),mat(0xe31b23),-1,3,0,sauveur);
  sauveur.position.set(px+45,0,pz+25);dire('Un bateau de secours approche !');setTimeout(montrer,7000);
}
function appliquer(f){for(const q in f)E[q]=Math.max(0,Math.min(100,E[q]+f[q]))}
// Pluie
const gp=new T.BufferGeometry(),pts=[];for(let i=0;i<900;i++)pts.push(Math.random()*50-25,Math.random()*20,Math.random()*50-25);
gp.setAttribute('position',new T.Float32BufferAttribute(pts,3));
const pluie=new T.Points(gp,new T.PointsMaterial({color:0xbfd7ff,size:.12}));pluie.visible=false;S.add(pluie);
// Son : vagues/vent et mélodie originale
let au,bruit;
function audio(){
  if(!au){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;au=new A();
    const b=au.createBuffer(1,au.sampleRate*2,au.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const src=au.createBufferSource(),f=au.createBiquadFilter();src.buffer=b;src.loop=true;f.frequency.value=500;bruit=au.createGain();src.connect(f).connect(bruit).connect(au.destination);src.start();}
  au.resume();
}
setInterval(()=>{
  if(!au)return;bruit.gain.value=son?.1+Math.random()*.1:0;if(!son||pause)return;
  const o=au.createOscillator(),g=au.createGain(),t=au.currentTime;o.type='triangle';o.frequency.value=[220,262,294,330,392,440][[0,2,4,3,5,4,1,2][note++%8]];
  g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.6);o.connect(g).connect(au.destination);o.start(t);o.stop(t+.6);
},420);
// Commandes : joystick (tient compte de l'écran tourné), regard, boutons
const st=$('stick'),bouton=st.firstElementChild;
function bouge(e){
  const r=st.getBoundingClientRect();let dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
  if(jeu.classList.contains('tourne'))[dx,dy]=[dy,-dx];
  const n=Math.max(1,Math.hypot(dx,dy)/45);joy={x:dx/n/45,y:dy/n/45};bouton.style.transform=`translate(${joy.x*45}px,${joy.y*45}px)`;
}
st.onpointerdown=e=>{st.setPointerCapture(e.pointerId);audio();bouge(e)};
st.onpointermove=e=>{if(st.hasPointerCapture(e.pointerId))bouge(e)};
st.onpointerup=st.onpointercancel=()=>{joy={x:0,y:0};bouton.style.transform=''};
let ax,ay;const c=R.domElement;
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);ax=e.clientX;ay=e.clientY};
c.onpointermove=e=>{if(!c.hasPointerCapture(e.pointerId))return;let dx=e.clientX-ax,dy=e.clientY-ay;ax=e.clientX;ay=e.clientY;
  if(jeu.classList.contains('tourne'))[dx,dy]=[dy,-dx];tour+=dx*.008;haut=Math.max(-3,Math.min(12,haut+dy*.05))};
$('bCam').onclick=()=>{vue=(vue+1)%3;tour=haut=0};
$('bParler').onclick=()=>dire(REPLIQUES[rep++%REPLIQUES.length]);
$('bPause').onclick=()=>ecran('Pause','Progression sauvegardée.',[['Reprendre',jouer],['Menu principal',()=>location.reload()]]);
function loop(ms){
  const t=ms/1000,dt=Math.min(t-last,.05);last=t;
  if(!pause&&!E.fini){
    E.temps+=dt;appliquer({eau:-dt*.4,essence:-dt*(.15+Math.abs(v)*.03)});
    v+=(-joy.y*(E.essence?8:0))*dt;v=Math.max(-4,Math.min(14,v*Math.pow(.65,dt)));
    h-=joy.x*.8*dt*(.35+Math.min(Math.abs(v)/10,1)*.65);
    const e=ETAPES[E.etape];
    if(e&&E.temps>e[0]){E.etape++;sauver();ecran('Décision',e[1],e[2].map(([n,f])=>[n,()=>{if(typeof f==='string')return finir(f);appliquer(f);jouer()}]))}
    else if(E.temps>prochain){prochain=E.temps+18;const [txt,f]=ALEAS[Math.random()*ALEAS.length|0];appliquer(f);dire(txt);E.x=px;E.z=pz;E.h=h;sauver()}
  }
  const fx=Math.cos(h),fz=-Math.sin(h);if(!pause){px=Math.max(-12,px+fx*v*dt);pz+=fz*v*dt}
  sea.position.set(Math.round(px/3)*3,0,Math.round(pz/3)*3);
  const fort=E&&SCENARIOS[E.sc].pluie?2.2:1,p=sg.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,wave(p.getX(i)+sea.position.x,p.getZ(i)+sea.position.z,t)*fort);p.needsUpdate=true;
  const av=wave(px+fx*7,pz+fz*7,t)*fort,ar=wave(px-fx*7,pz-fz*7,t)*fort;
  boat.position.set(px,(av+ar)/2,pz);boat.rotation.set(Math.sin(t*1.1)*.025*fort,h,(av-ar)/14,'YZX');
  flag.rotation.y=Math.sin(t*5)*.2;
  const peur=E&&E.moral<40;gens.forEach((g,i)=>{g.rotation.x=Math.sin(t*(peur?7:1.5)+i)*(peur?.1:.04)});
  pluie.position.set(px,-(t*14%8),pz);
  if(sauveur){sauveur.position.lerp(new T.Vector3(px+4,0,pz+9),.006);sauveur.position.y=av}
  const [d,y]=[[21,8],[30,16],[10,4.5]][vue],ang=h+Math.PI+.5+tour,k=Math.max(1,1.2/cam.aspect);
  cam.position.set(px+Math.cos(ang)*d*k,(y+haut)*k,pz-Math.sin(ang)*d*k);cam.lookAt(px,1.6,pz);
  if(E)$('jauges').textContent=`Eau ${E.eau|0} % · Carburant ${E.essence|0} % · Moral ${E.moral|0} %`;
  R.render(S,cam);requestAnimationFrame(loop);
}
menu();requestAnimationFrame(loop);
