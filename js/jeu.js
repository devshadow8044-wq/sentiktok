const $=i=>document.getElementById(i),P=$('panneau'),CLE='pirogueSN2';
let E,pause=true,px=0,pz=0,h=0,v=0,last=0,vue=0,tour=0,haut=0,joy={x:0,y:0},sauveur,son=true,tDial,prochain=25,rep=0,note=0,selPerso=null;
const neuf=(sc,perso)=>({sc,perso,temps:0,etape:0,eau:100,essence:100,moral:80});
function lire(){try{return JSON.parse(localStorage.getItem(CLE))}catch(e){return null}}
function sauver(){try{localStorage.setItem(CLE,JSON.stringify(E))}catch(e){}}
function el(tag,txt,cls){const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e}
function ecran(){pause=true;joy={x:0,y:0};v=0;P.style.display='flex';P.innerHTML='';return P}
function bouton(label,sub,fn,cls){
  const b=el('button',null,'btn '+(cls||''));
  b.appendChild(el('span',label));
  if(sub)b.appendChild(el('small',sub));
  b.onclick=()=>{audio();fn()};P.appendChild(b);return b;
}
const jouer=()=>{P.style.display='none';pause=false};
function dire(txt){
  const [nom,...reste]=txt.split(' : ');
  $('dialNom').textContent=nom;$('dialTxt').textContent=reste.join(' : ').replace(/[«»]/g,'');
  const d=$('dialogue');d.classList.add('on');clearTimeout(tDial);
  tDial=setTimeout(()=>d.classList.remove('on'),4200);
}
let tToast;
function toast(txt){const t=$('toast');t.textContent=txt;t.classList.add('on');clearTimeout(tToast);tToast=setTimeout(()=>t.classList.remove('on'),2600)}

const PERSOS=[
  {nom:'Modou',metier:'Pêcheur de Mbour',desc:'Il connaît la mer depuis l’enfance et sait lire les vagues.',couleur:0x2b59c3,bg:'#2563eb'},
  {nom:'Awa',metier:'Capitaine',desc:'Calme et courageuse, elle garde la tête froide quand tout vacille.',couleur:0x8e3b8e,bg:'#a21caf'}
];

function menu(){
  const c=lire();ecran();
  const logo=el('div',null,'logo');
  logo.innerHTML='<div class="sur">Sénégal · Atlantique</div><div class="nom">PIROGUE</div><div class="drapeau"><i></i><i></i><i></i></div>';
  P.appendChild(logo);
  P.appendChild(el('p','Une traversée, des vies, des choix. Pilote la pirogue, écoute les passagers et affronte la mer — chaque décision compte.'));
  bouton('Nouvelle partie','Choisir ton personnage et ton scénario',choisir);
  if(c)bouton('Continuer','Reprendre là où tu t’étais arrêté',()=>lancer(c,true),'vert');
  bouton('Paramètres','Son et qualité graphique',reglages,'ghost');
  const aide=el('div',null,'aide');
  aide.innerHTML='<div>🕹️ Joystick : piloter</div><div>👉 Glisser l’écran : regarder autour</div><div>📷 Caméra : 3 vues</div>';
  P.appendChild(aide);
}
function reglages(){
  ecran();P.appendChild(el('h1','Paramètres'));
  bouton('Son : '+(son?'Activé 🔊':'Coupé 🔇'),'',()=>{son=!son;reglages()});
  bouton('Graphismes légers','Idéal pour les téléphones peu puissants',()=>{R.setPixelRatio(1);size();toast('Mode léger activé')},'ghost');
  bouton('Qualité normale','Image plus nette',()=>{R.setPixelRatio(Math.min(devicePixelRatio,2));size();toast('Qualité normale')},'ghost');
  bouton('Retour','',menu,'ghost');
}
function choisir(){
  ecran();selPerso=null;
  P.appendChild(el('h1','Qui vas-tu incarner ?'));
  P.appendChild(el('p','Choisis ton personnage : sa couleur apparaîtra sur la pirogue.'));
  const cs=el('div',null,'cartes');
  PERSOS.forEach((p,i)=>{
    const c=el('div',null,'carte');
    c.innerHTML='<div class="avatar" style="background:'+p.bg+'">'+p.nom[0]+'</div><b>'+p.nom+'</b><span>'+p.metier+'<br>'+p.desc+'</span>';
    c.onclick=()=>{audio();selPerso=i;[...cs.children].forEach(k=>k.classList.remove('sel'));c.classList.add('sel');
      boutonValider.disabled=false;};
    cs.appendChild(c);
  });
  P.appendChild(cs);
  const boutonValider=bouton('Valider ce personnage','Ensuite, choisis ton scénario',scenario,'vert');
  boutonValider.disabled=true;boutonValider.style.opacity=.45;
  bouton('Retour','',menu,'ghost');
}
function scenario(){
  ecran();
  P.appendChild(el('h1','Choisis ton scénario'));
  P.appendChild(el('p','Deux traversées, deux ambiances. La nuit de tempête est bien plus éprouvante.'));
  const cs=el('div',null,'cartes');
  Object.entries(SCENARIOS).forEach(([id,s])=>{
    const c=el('div',null,'carte');
    c.innerHTML='<div class="thumb '+(s.pluie?'nuit':'jour')+'">'+(s.pluie?'🌧️ Nuit & tempête':'☀️ Départ de jour')+'</div><b>'+s.nom+'</b><span>'+(s.pluie?'Pluie, rafales et obscurité. Le moral des passagers chute vite.':'Soleil couchant sur Mbour, mer encore calme au départ.')+'</span>';
    c.onclick=()=>{audio();lancer(neuf(id,PERSOS[selPerso??0].couleur))};
    cs.appendChild(c);
  });
  P.appendChild(cs);
  bouton('Retour','',choisir,'ghost');
}
function appliquerAmbiance(s){
  if(s.pluie){
    peindreCiel('#0b1e33','#233a55','#3b4a63');cielTex.needsUpdate=true;
    S.fog.color.set(0x24344d);S.fog.near=30;S.fog.far=120;
    soleil.material.opacity=0;halo.material.opacity=0;etoiles.material.opacity=.9;
    sun.intensity=.25;sun.color.set(0x9db8e8);
    sea.material.color.set(0x0a4a63);
    lampLight.intensity=1.4;faisceau.material.opacity=.16;
    lampes.forEach(l=>l.material=mat(0xffe9a8));
  }else{
    peindreCiel('#3a7bd5','#f6b352','#ffd29d');cielTex.needsUpdate=true;
    S.fog.color.set(0xf6c177);S.fog.near=70;S.fog.far=260;
    soleil.material.opacity=.95;halo.material.opacity=.28;etoiles.material.opacity=0;
    sun.intensity=1.05;sun.color.set(0xffd9a0);
    sea.material.color.set(0x0d7ea6);
    lampLight.intensity=0;faisceau.material.opacity=0;
  }
}
function lancer(etat,reprise){
  E=etat;const s=SCENARIOS[E.sc];
  capitaine.color.set(E.perso);appliquerAmbiance(s);
  pluie.visible=s.pluie;
  $('scenarioNom').textContent=s.nom;
  px=reprise?E.x||0:0;pz=reprise?E.z||0:0;h=reprise?E.h||0:0;prochain=25;
  ecran();
  P.appendChild(el('h1',s.nom));
  P.appendChild(el('p','Des passagers embarquent en secret, avec l’espoir d’aider leur famille. Tu tiens la barre. Leur vie dépend de tes choix.'));
  const aide=el('div',null,'aide');
  aide.innerHTML='<div>🕹️ Joystick en bas à gauche</div><div>👉 Glisse sur l’écran pour regarder</div><div>💬 Bouton jaune : écouter les passagers</div>';
  P.appendChild(aide);
  bouton('Monter à bord','Prendre la barre',jouer,'vert');
  bouton('Rester au pays','Refuser la traversée',()=>finir('retour'),'danger');
}
function finir(type){
  try{localStorage.removeItem(CLE)}catch(e){}
  const montrer=()=>{
    ecran();P.appendChild(el('h1','Fin de la traversée'));
    const stats=el('div',null,'stats');
    const vals=[['Eau restante',(E?E.eau|0:0)+'%'],['Carburant',(E?E.essence|0:0)+'%'],['Moral',(E?E.moral|0:0)+'%'],['Temps en mer',(E?E.temps|0:0)+' s']];
    vals.forEach(([l,v])=>{const st=el('div',null,'stat');st.innerHTML='<b>'+v+'</b><small>'+l+'</small>';stats.appendChild(st)});
    P.appendChild(stats);
    const p=el('p',FINS[type]+' Beaucoup de personnes sont mortes ou disparues sur la route des Canaries. Formation, visa, projet au pays : d’autres voies existent.','alerte');
    P.appendChild(p);
    bouton('Menu principal','Rejouer une autre traversée',()=>location.reload(),'vert');
  };
  if(type!=='secours')return montrer();
  jouer();E.fini=true;
  if(!sauveur){sauveur=new T.Group();S.add(sauveur);
    add(box(12,2,4),mat(0xf2f2f2),0,1,0,sauveur);add(box(4,2,3),mat(0xe31b23),-1,3,0,sauveur);
    add(cyl(.12,.12,3),mat(0x333333),3,3.5,0,sauveur);}
  sauveur.position.set(px+45,0,pz+25);dire('Secours : « On vous a repérés ! Restez calmes, on arrive. »');
  setTimeout(montrer,7000);
}
function appliquer(f){for(const q in f)E[q]=Math.max(0,Math.min(100,E[q]+f[q]))}
function majJauges(){
  if(!E)return;
  const maj=(bar,val,v)=>{$(bar).style.width=v+'%';$(val).textContent=(v|0)+'%';$(bar).classList.toggle('bas',v<25)};
  maj('barEau','valEau',E.eau);maj('barEssence','valEssence',E.essence);maj('barMoral','valMoral',E.moral);
  $('vit').textContent=Math.max(0,Math.round(Math.abs(v)*1.4));
  const dirs=['N','NE','E','SE','S','SO','O','NO'];
  $('cap').textContent='Cap '+dirs[Math.round((((h%(Math.PI*2))+Math.PI*2)%(Math.PI*2))/(Math.PI/4))%8];
  $('barTraversee').style.width=Math.min(100,Math.max(0,(pz/-900)*100))+'%';
}

/* Pluie */
const gp=new T.BufferGeometry(),pts=[];for(let i=0;i<900;i++)pts.push(Math.random()*50-25,Math.random()*20,Math.random()*50-25);
gp.setAttribute('position',new T.Float32BufferAttribute(pts,3));
const pluie=new T.Points(gp,new T.PointsMaterial({color:0xbfd7ff,size:.14,transparent:true,opacity:.85}));pluie.visible=false;S.add(pluie);

/* Son : vagues/vent et mélodie originale */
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

/* Commandes tactiles */
const st=$('stick'),boutonStick=st.firstElementChild;
function bouge(e){
  const r=st.getBoundingClientRect();let dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
  if(jeu.classList.contains('tourne'))[dx,dy]=[dy,-dx];
  const n=Math.max(1,Math.hypot(dx,dy)/45);joy={x:dx/n/45,y:dy/n/45};boutonStick.style.transform=`translate(${joy.x*45}px,${joy.y*45}px)`;
}
st.onpointerdown=e=>{st.setPointerCapture(e.pointerId);audio();bouge(e)};
st.onpointermove=e=>{if(st.hasPointerCapture(e.pointerId))bouge(e)};
st.onpointerup=st.onpointercancel=()=>{joy={x:0,y:0};boutonStick.style.transform=''};
let ax,ay;const c=R.domElement;
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);ax=e.clientX;ay=e.clientY};
c.onpointermove=e=>{if(!c.hasPointerCapture(e.pointerId))return;let dx=e.clientX-ax,dy=e.clientY-ay;ax=e.clientX;ay=e.clientY;
  if(jeu.classList.contains('tourne'))[dx,dy]=[dy,-dx];tour+=dx*.008;haut=Math.max(-3,Math.min(12,haut+dy*.05))};
$('bCam').onclick=()=>{vue=(vue+1)%3;tour=haut=0;toast(['Caméra arrière','Caméra haute','Vue du capitaine'][vue])};
$('bParler').onclick=()=>{audio();dire(REPLIQUES[rep++%REPLIQUES.length])};
$('bPause').onclick=()=>{
  if(E){E.x=px;E.z=pz;E.h=h;sauver()}
  ecran();P.appendChild(el('h1','Pause'));
  P.appendChild(el('p','Progression sauvegardée. La mer t’attend.'));
  bouton('Reprendre','Retour à la barre',jouer,'vert');
  bouton('Menu principal','',()=>location.reload(),'ghost');
};

function loop(ms){
  const t=ms/1000,dt=Math.min(t-last,.05);last=t;
  const pluieOn=E&&SCENARIOS[E.sc].pluie;
  const fort=pluieOn?2.2:1;
  if(!pause&&E&&!E.fini){
    E.temps+=dt;appliquer({eau:-dt*.4,essence:-dt*(.15+Math.abs(v)*.03)});
    v+=(-joy.y*(E.essence?8:0))*dt;v=Math.max(-4,Math.min(14,v*Math.pow(.65,dt)));
    h-=joy.x*.8*dt*(.35+Math.min(Math.abs(v)/10,1)*.65);
    if(E.eau<=0||E.essence<=0){E.eau=Math.max(E.eau,0);E.moral=Math.max(0,E.moral-dt*2)}
    const e=ETAPES[E.etape];
    if(e&&E.temps>e[0]){E.etape++;E.x=px;E.z=pz;E.h=h;sauver();
      ecran();P.appendChild(el('h1','Décision'));
      P.appendChild(el('p',e[1]));
      e[2].forEach(([n,f])=>{
        const danger=(f==='drame'||f==='secours');
        bouton(n,'',()=>{if(typeof f==='string')return finir(f);appliquer(f);jouer()},danger?'danger':'');
      });
    }
    else if(E.temps>prochain){prochain=E.temps+18;const [txt,f]=ALEAS[Math.random()*ALEAS.length|0];appliquer(f);dire(txt);E.x=px;E.z=pz;E.h=h;sauver()}
  }
  const fx=Math.cos(h),fz=-Math.sin(h);if(!pause){px=Math.max(-12,px+fx*v*dt);pz+=fz*v*dt}
  sea.position.set(Math.round(px/3)*3,0,Math.round(pz/3)*3);
  skyDome.position.set(px,0,pz);soleil.position.set(px-260,95,pz-180);halo.position.set(px-260,95,pz-181);
  etoiles.position.set(px,0,pz);
  nuages.children.forEach((n,i)=>{n.position.x+=dt*(1+i%3)*.4;if(n.position.x>px+200)n.position.x=px-200});
  const p=sg.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,wave(p.getX(i)+sea.position.x,p.getZ(i)+sea.position.z,t)*fort);p.needsUpdate=true;
  const av=wave(px+fx*7,pz+fz*7,t)*fort,ar=wave(px-fx*7,pz-fz*7,t)*fort;
  boat.position.set(px,(av+ar)/2,pz);boat.rotation.set(Math.sin(t*1.1)*.025*fort,h,(av-ar)/14,'YZX');
  /* Drapeau ondulant */
  const fp=flag.geometry.attributes.position;
  for(let i=0;i<fp.count;i++){const lx=fp.getX(i);fp.setZ(i,Math.sin(t*7+lx*4)*.09*(lx+.9)/1.8)}
  fp.needsUpdate=true;flag.geometry.computeVertexNormals();
  flag.rotation.y=Math.sin(t*5)*.2;
  /* Passagers : balancement, têtes qui regardent, peur */
  const peur=E&&E.moral<40;
  gens.forEach((g,i)=>{
    g.rotation.x=Math.sin(t*(peur?7:1.5)+i)*(peur?.1:.04);
    g.rotation.z=Math.cos(t*1.2+i*1.7)*.03;
    tetes[i].rotation.y=Math.sin(t*.5+i*2.3)*.35;
  });
  moteur.rotation.x=Math.sin(t*30)*.01*(Math.abs(v)>.5?1:.2);
  /* Sillage */
  sillage.position.set(px-fx*8,(av+ar)/2+.12,pz-fz*8);sillage.rotation.y=h;
  sillage.material.opacity=Math.min(.75,Math.abs(v)*.09);
  const sc=1+Math.abs(v)*.06;sillage.scale.set(sc,1,sc);
  pluie.position.set(px,-(t*14%8),pz);
  sun.position.set(px-40,pluieOn?18:28,pz+18);sun.target.position.set(px,0,pz);
  if(sauveur){sauveur.position.lerp(new T.Vector3(px+4,0,pz+9),.006);sauveur.position.y=av;
    sauveur.rotation.y=Math.sin(t*.8)*.1}
  const [d,y]=[[21,8],[30,16],[10,4.5]][vue],ang=h+Math.PI+.5+tour,k=Math.max(1,1.2/cam.aspect);
  if(pause){
    /* Caméra cinématique : elle tourne doucement autour de la pirogue dans les menus */
    const oa=t*.12;
    cam.position.set(px+Math.cos(oa)*17,6.5+Math.sin(t*.3)*1.2,pz+Math.sin(oa)*17);
    cam.lookAt(px,1.4,pz);
  }else{
    cam.position.set(px+Math.cos(ang)*d*k,(y+haut)*k,pz-Math.sin(ang)*d*k);cam.lookAt(px,1.6,pz);
  }
  majJauges();
  R.render(S,cam);requestAnimationFrame(loop);
}
menu();requestAnimationFrame(loop);
