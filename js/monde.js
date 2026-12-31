const T=THREE,R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,2));
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
R.outputEncoding=T.sRGBEncoding;
document.getElementById('jeu').appendChild(R.domElement);
const S=new T.Scene();
S.fog=new T.Fog(0xf6c177,70,260);
const cam=new T.PerspectiveCamera(58,1,.1,600);
const jeu=document.getElementById('jeu');
function size(){
  const debout=innerHeight>innerWidth,l=debout?innerHeight:innerWidth,h=debout?innerWidth:innerHeight;
  jeu.classList.toggle('tourne',debout);jeu.style.width=l+'px';jeu.style.height=h+'px';
  jeu.style.transform=debout?'translateX('+innerWidth+'px) rotate(90deg)':'none';
  R.setSize(l,h);cam.aspect=l/h;cam.updateProjectionMatrix();
}
addEventListener('resize',size);size();

/* ---------- Lumières ---------- */
S.add(new T.HemisphereLight(0xbfd9ff,0x8a6a3b,.85));
const sun=new T.DirectionalLight(0xffd9a0,1.05);
sun.position.set(-40,28,18);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;
sun.shadow.camera.far=160;sun.shadow.bias=-0.0005;
S.add(sun);S.add(sun.target);
const mat=(c,o)=>new T.MeshLambertMaterial(Object.assign({color:c},o));
const std=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.75,metalness:.05},o));

/* ---------- Ciel dégradé + soleil + nuages ---------- */
const cielCv=document.createElement('canvas');cielCv.width=4;cielCv.height=256;
function peindreCiel(haut,mid,bas){
  const x=cielCv.getContext('2d'),g=x.createLinearGradient(0,0,0,256);
  /* Texture flipY : le haut du canvas arrive en bas de la sphère, on inverse donc l'ordre */
  g.addColorStop(0,bas);g.addColorStop(.42,mid);g.addColorStop(.62,mid);g.addColorStop(1,haut);
  x.fillStyle=g;x.fillRect(0,0,4,256);
}
peindreCiel('#3a7bd5','#f6b352','#ffd29d');
const cielTex=new T.CanvasTexture(cielCv);
const skyDome=new T.Mesh(new T.SphereGeometry(420,24,14),new T.MeshBasicMaterial({map:cielTex,side:T.BackSide,fog:false}));
skyDome.material.color.set(0xffffff);S.add(skyDome);
const soleil=new T.Mesh(new T.CircleGeometry(16,32),new T.MeshBasicMaterial({color:0xfff3b0,fog:false,transparent:true,opacity:.95}));
soleil.position.set(-260,95,-180);S.add(soleil);
const halo=new T.Mesh(new T.CircleGeometry(34,32),new T.MeshBasicMaterial({color:0xffd98a,fog:false,transparent:true,opacity:.28}));
halo.position.copy(soleil.position);halo.position.z-=1;S.add(halo);

const nuages=new T.Group();S.add(nuages);
const matNuage=new T.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:.82,flatShading:true});
for(let i=0;i<14;i++){
  const n=new T.Group();
  for(let j=0;j<4;j++){const b=new T.Mesh(new T.SphereGeometry(3+Math.random()*4,8,6),matNuage);
    b.position.set(j*4-6,Math.random()*1.4,Math.random()*3-1.5);b.scale.y=.45;n.add(b);}
  n.position.set(Math.random()*340-170,34+Math.random()*22,Math.random()*260-200);
  nuages.add(n);
}
/* Étoiles (scénario nuit) */
const eg=new T.BufferGeometry(),ep=[];
for(let i=0;i<400;i++){const a=Math.random()*Math.PI*2,e=Math.random()*1.1+.12,r=380;
  ep.push(Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,Math.sin(a)*Math.cos(e)*r);}
eg.setAttribute('position',new T.Float32BufferAttribute(ep,3));
const etoiles=new T.Points(eg,new T.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,fog:false,transparent:true,opacity:0}));
S.add(etoiles);

/* ---------- Peinture de la coque (améliorée) ---------- */
const cv=document.createElement('canvas');cv.width=2048;cv.height=256;
const x=cv.getContext('2d');
const band=(y,h,c)=>{x.fillStyle=c;x.fillRect(0,y,2048,h)};
band(0,256,'#1557a8');band(0,20,'#e31b23');band(20,13,'#fff');band(33,30,'#00853f');band(63,11,'#fdef42');band(168,18,'#fff');band(186,70,'#e31b23');
x.fillStyle='rgba(0,0,0,.14)';for(let i=0;i<2048;i+=128)x.fillRect(i,0,3,256);
for(let i=0;i<2048;i+=64){x.fillStyle=i%128?'#fdef42':'#fff';x.beginPath();x.moveTo(i,63);x.lineTo(i+32,33);x.lineTo(i+64,63);x.fill()}
[230,500,1548,1818].forEach(cx=>{['#fdef42','#e31b23','#fff','#111'].forEach((c,i)=>{const r=48-i*12;x.fillStyle=c;x.beginPath();x.moveTo(cx-r*2,124);x.lineTo(cx,124-r);x.lineTo(cx+r*2,124);x.fill()})});
x.textAlign='center';x.textBaseline='middle';x.font='900 70px sans-serif';x.lineWidth=10;x.strokeStyle='#111';x.fillStyle='#fdef42';
x.strokeText('TERANGA · SÉNÉGAL',1024,122);x.fillText('TERANGA · SÉNÉGAL',1024,122);
const tex=new T.CanvasTexture(cv);tex.anisotropy=8;tex.encoding=T.sRGBEncoding;

/* ---------- Coque ---------- */
function section(s){
  const u=s*2-1,px=u*10,w=1.55*Math.pow(Math.max(0,1-u*u),.65)+.06;
  const top=1+(u>0?2.4:1.2)*Math.pow(u,6)+.3*u*u,bot=-.45+(u>0?1.7:.9)*Math.pow(u,8);
  return{px,w,top,bot};
}
const boat=new T.Group();S.add(boat);
function strip(f,m){
  const N=60,pos=[],uv=[],idx=[];
  for(let i=0;i<=N;i++){const s=i/N,[a,b]=f(section(s),s);pos.push(...a[0],...b[0]);uv.push(a[1],a[2],b[1],b[2]);
    if(i<N){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const mesh=new T.Mesh(g,m);mesh.castShadow=true;boat.add(mesh);return mesh;
}
const paint=mat(0xffffff,{map:tex,side:T.DoubleSide}),dark=mat(0x12233f,{side:T.DoubleSide}),wood=std(0x9a6b3c,{side:T.DoubleSide,roughness:.9});
for(const z of[1,-1]){
  const u=s=>z>0?s:1-s;
  strip((c,s)=>[[[c.px,c.top,z*c.w],u(s),1],[[c.px,c.bot+.45,z*c.w*.8],u(s),0]],paint);
  strip(c=>[[[c.px,c.bot+.45,z*c.w*.8],0,0],[[c.px,c.bot,0],0,0]],dark);
  strip(c=>[[[c.px,c.top+.04,z*c.w],0,0],[[c.px,c.top+.04,z*(c.w-.16)],0,0]],wood);
}
strip(c=>[[[c.px,c.bot+.5,c.w*.8],0,0],[[c.px,c.bot+.5,-c.w*.8],0,0]],wood);
function add(geo,m,px,py,pz,parent){const o=new T.Mesh(geo,m);o.position.set(px,py,pz);o.castShadow=true;(parent||boat).add(o);return o}
const box=(a,b,c)=>new T.BoxGeometry(a,b,c),cyl=(a,b,h)=>new T.CylinderGeometry(a,b,h,10),ball=r=>new T.SphereGeometry(r,12,10);
for(const px of[-6,-3.5,-1,1.5,4,6.3])add(box(.4,.14,section((px+10)/20).w*2),wood,px,.85,0);

/* Passagers animés */
const gens=[],peaux=[0x4a2a1a,0x5a3522,0x70442c,0x3a2013],tenues=[0xfdef42,0x2b59c3,0x00853f,0xffffff,0x8e3b8e,0xe31b23,0x14b8a6,0x333a55,0xff8c42,0xec4899];
const oeil=mat(0x111111),gilet=mat(0xff7a00);
const tetes=[];
for(let i=0;i<30;i++){
  const g=new T.Group(),col=mat(tenues[i%10]),peau=mat(peaux[i%4]);
  g.position.set(-7+Math.floor(i/2)*.98,.9,(i%2?.5:-.5));boat.add(g);
  add(cyl(.2,.3,.8),col,0,.55,0,g);if(i%3==0)add(cyl(.25,.31,.42),gilet,0,.6,0,g);
  const tete=add(ball(.22+(i%4)*.012),peau,0,1.18,0,g);tetes.push(tete);
  for(const z of[-.08,.08])add(ball(.035),oeil,.2,.04,z,tete);
  if(i%2)add(ball(.23),i%4==1?col:oeil,-.02,.1,0,tete).scale.y=.6;
  gens.push(g);
}
const capitaine=mat(0x2b59c3);add(cyl(.3,.38,1.3),capitaine,-8.6,1.6,0);add(ball(.28),mat(0x5a3522),-8.6,2.52,0);
add(cyl(.3,.3,.1),mat(0xfdef42),-8.6,2.78,0);
/* Filet, moteur, drapeau */
const net=add(ball(.9),mat(0x2f7d5c,{wireframe:true}),6,1.1,0);net.scale.y=.5;
const moteur=add(box(.7,.8,.55),mat(0x222a33),-10.3,1.7,0);add(cyl(.1,.1,2.2),dark,-10.4,.4,0);
add(cyl(.05,.05,3.4),wood,8.6,3,0);
const fc=document.createElement('canvas');fc.width=90;fc.height=60;const f=fc.getContext('2d');
['#00853f','#fdef42','#e31b23'].forEach((c,i)=>{f.fillStyle=c;f.fillRect(i*30,0,30,60)});
f.fillStyle='#00853f';f.font='30px sans-serif';f.textAlign='center';f.textBaseline='middle';f.fillText('★',45,31);
const flagTex=new T.CanvasTexture(fc);
const flag=add(new T.PlaneGeometry(1.8,1.2,8,4),new T.MeshLambertMaterial({map:flagTex,side:T.DoubleSide}),7.65,4.1,0);

/* Sillage (traînée d'écume derrière la pirogue) */
const silCv=document.createElement('canvas');silCv.width=128;silCv.height=128;
{const sx=silCv.getContext('2d');const gr=sx.createRadialGradient(64,64,4,64,64,62);
 gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(.5,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');
 sx.fillStyle=gr;sx.fillRect(0,0,128,128);}
const silTex=new T.CanvasTexture(silCv);
const sillage=new T.Mesh(new T.PlaneGeometry(3.4,15),new T.MeshBasicMaterial({map:silTex,transparent:true,opacity:.0,depthWrite:false}));
sillage.geometry.rotateX(-Math.PI/2);sillage.geometry.translate(0,0,7.5);S.add(sillage);

/* ---------- Mer ---------- */
const sg=new T.PlaneGeometry(420,420,110,110);sg.rotateX(-Math.PI/2);
const sea=new T.Mesh(sg,new T.MeshPhongMaterial({color:0x0d7ea6,shininess:90,specular:0x99ddff,flatShading:true,transparent:true,opacity:.97}));
sea.receiveShadow=true;S.add(sea);
const wave=(a,b,t)=>Math.sin(a*.18+t*1.3)*.22+Math.sin(b*.27+t*1.7)*.16+Math.sin((a+b)*.09+t*.8)*.12;

/* ---------- Côte sénégalaise détaillée ---------- */
const cote=new T.Group();S.add(cote);
const bloc=(g,c,x,y,z)=>add(g,mat(c),x,y,z,cote);
bloc(box(30,1.2,170),0xe6c78a,-42,0,0);
bloc(box(16,.5,5),0x8a6238,-22,.9,-12);
const lampes=[];
for(let i=0;i<16;i++){const z=-75+i*10,x=-38-(i%3)*5;
  bloc(box(5,3.5,6),[0xf4a261,0x8ecae6,0xf1faee,0xffd166,0xf8a5c2][i%5],x,2.3,z);
  bloc(box(5.6,.4,6.6),0x9b3d2b,x,4.2,z);
  bloc(box(1.1,1.4,.15),0x5b3a1e,x+2.55,1.7,z+1.5);
  bloc(box(.9,.9,.15),0xffe9a8,x+2.55,2.6,z-1.5);
  bloc(cyl(.2,.35,6),0x7a5230,-30,3.4,z+5);
  const palme=bloc(ball(1.9),0x2a9d4a,-30,6.6,z+5);palme.scale.y=.32;
  const palme2=bloc(ball(1.5),0x34b45c,-28.6,6.2,z+6.2);palme2.scale.y=.3;
  /* lampadaire du quai */
  bloc(cyl(.07,.09,3.4),0x334155,-26,1.8,z+3);
  const lamp=bloc(ball(.22),0xfff2b0,-26,3.6,z+3);lampes.push(lamp);
  if(i%2){bloc(box(8,.8,1.4),[0xe31b23,0x00853f,0x1557a8][i%3],-25,.9,z);bloc(cyl(.3,.4,1.4),tenues[i%10],-29,1.3,z+2);bloc(ball(.3),0x5a3522,-29,2.3,z+2);}
  if(i%3==1){bloc(cyl(.8,.8,1),0xd97706,-33,1,z-3);bloc(cyl(.8,.8,1),0x2563eb,-33,2,z-3);}
}
/* Mosquée du village (repère) */
bloc(box(6,7,6),0xffffff,-46,4,-38);bloc(box(7,.5,7),0x0ea5b7,-46,7.7,-38);
bloc(cyl(.5,.7,9),0xffffff,-50,5,-44);bloc(ball(.7),0x0ea5b7,-50,10,-44);
/* Phare au bout du quai */
bloc(cyl(.9,1.3,7),0xf8fafc,-24,4.2,-78);bloc(cyl(1,1,.8),0xe31b23,-24,6.6,-78);
const phareLamp=bloc(ball(.55),0xfff2b0,-24,7.8,-78);lampes.push(phareLamp);
const faisceau=new T.Mesh(new T.ConeGeometry(6,60,20,1,true),new T.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}));
faisceau.position.set(-24,7.8,-108);faisceau.rotation.x=-Math.PI/2;S.add(faisceau);

/* Lumière de nuit : lampes + phare */
const lampLight=new T.PointLight(0xffd98a,0,60);lampLight.position.set(-26,5,-20);S.add(lampLight);
