// Animations de l'accueil
(()=>{
const feedBox=document.querySelector('#feed');
function part(x,y,txt,cls){const e=document.createElement('span');e.className=cls;e.textContent=txt;e.style.left=x+'px';e.style.top=y+'px';document.body.append(e);return e}
function burst(x,y,txt){for(let i=0;i<9;i++){const p=part(x,y,txt,'vole');
  p.style.setProperty('--x',(Math.random()*140-90)+'px');p.style.setProperty('--y',-(60+Math.random()*160)+'px');p.style.animationDelay=i*30+'ms';setTimeout(()=>p.remove(),1400)}}
const center=b=>{const r=b.querySelector('svg').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
let hold,held=false,picker;
const close=()=>{picker?.remove();picker=null};
// l'emoji choisi recouvre le bouton Commenter
let mine={};try{mine=JSON.parse(localStorage.getItem('senchat-emoji'))||{}}catch(x){}
function cover(a,em){const b=a.querySelector('.acts button[aria-label="Commenter"]');if(!b)return;
  let c=b.querySelector('.sur');if(!c){c=document.createElement('i');c.className='sur';b.prepend(c)}c.textContent=em;b.classList.add('couvert')}
new MutationObserver(()=>feedBox.querySelectorAll('article').forEach(a=>{const em=mine[a.dataset.vid];if(em&&!a.querySelector('.sur'))cover(a,em)})).observe(feedBox,{childList:true});
feedBox.addEventListener('click',e=>{
  const b=e.target.closest('.acts button');if(!b)return;
  if(held){held=false;e.preventDefault();e.stopPropagation();return}
  const label=b.getAttribute('aria-label');b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');
  if(!me)return;
  if(label==='J’aime'&&!b.classList.contains('red'))burst(...center(b),'♥');
  if(label==='Favori'&&!b.classList.contains('full'))burst(...center(b),'★');
},true);
// appui long sur Commenter : 4 emojis
feedBox.addEventListener('pointerdown',e=>{
  const b=e.target.closest('.acts button[aria-label="Commenter"]');held=false;if(!b||!me)return;
  hold=setTimeout(()=>{held=true;close();const [x,y]=center(b),a=b.closest('article');
    picker=document.createElement('div');picker.className='choix';picker.style.top=y-28+'px';picker.style.right=innerWidth-x+32+'px';
    for(const em of ['😂','😍','🔥','👏']){const c=document.createElement('button');c.textContent=em;
      c.onclick=async()=>{close();const {error}=await sb.from('comments').insert({video_id:+a.dataset.vid,body:em});
        if(error){alert(error.message);return}
        mine[a.dataset.vid]=em;try{localStorage.setItem('senchat-emoji',JSON.stringify(mine))}catch(x){}cover(a,em);
        const n=b.querySelector('span');n.textContent=(parseInt(n.textContent)||0)+1;burst(x,y,em)};
      picker.append(c)}
    document.body.append(picker)},450);
});
for(const ev of ['pointerup','pointercancel','pointerleave'])feedBox.addEventListener(ev,()=>clearTimeout(hold));
feedBox.addEventListener('scroll',()=>{clearTimeout(hold);close()},true);
document.addEventListener('pointerdown',e=>{if(picker&&!picker.contains(e.target))close()},true);
feedBox.addEventListener('contextmenu',e=>e.preventDefault());
// double toucher sur la photo ou la vidéo : j'aime
let last=0,lastArt;
feedBox.addEventListener('pointerup',e=>{
  if(!e.target.classList.contains('media'))return;
  const a=e.target.closest('article'),now=Date.now();
  if(a===lastArt&&now-last<320){
    const like=a.querySelector('.acts button[aria-label="J’aime"]');
    if(!me){like.click();return}
    const h=part(e.clientX,e.clientY,'♥','coeur');setTimeout(()=>h.remove(),900);
    if(!like.classList.contains('red'))like.click();
  }
  last=now;lastArt=a;
});
})();

// Barre de lecture des vidéos : reculer, avancer, temps
(()=>{
const feedBox=document.querySelector('#feed');
const time=s=>{s=Math.floor(isFinite(s)?s:0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function bar(a){
  const v=a.querySelector('video.media');if(!v||a.querySelector('.lecture'))return;
  const box=document.createElement('div');box.className='lecture';
  box.innerHTML='<button type="button" aria-label="Reculer de 10 secondes">« 10</button><input type="range" min="0" max="1000" value="0" aria-label="Position dans la vidéo"><button type="button" aria-label="Avancer de 10 secondes">10 »</button><span>0:00 / 0:00</span>';
  const [back,range,next,label]=box.children;let drag=false;
  const paint=()=>{const d=isFinite(v.duration)?v.duration:0;label.textContent=time(v.currentTime)+' / '+time(d);
    if(!drag)range.value=d?v.currentTime/d*1000:0;range.style.setProperty('--p',range.value/10+'%')};
  const jump=s=>{if(isFinite(v.duration))v.currentTime=Math.min(v.duration,Math.max(0,v.currentTime+s));paint()};
  back.onclick=()=>jump(-10);next.onclick=()=>jump(10);
  range.oninput=()=>{drag=true;if(isFinite(v.duration))v.currentTime=range.value/1000*v.duration;paint()};
  range.onchange=()=>drag=false;
  v.addEventListener('timeupdate',paint);v.addEventListener('loadedmetadata',paint);
  a.append(box);a.classList.add('avec-lecture');paint();
}
const all=()=>feedBox.querySelectorAll('article').forEach(bar);
new MutationObserver(all).observe(feedBox,{childList:true});all();
})();
