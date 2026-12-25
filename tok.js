// Accueil en plein écran
(()=>{
const one=s=>document.querySelector(s);
document.body.classList.add('tok');
const head=one('header'),nav=one('nav'),feedBox=one('#feed'),search=one('.search');
head.querySelector('h1').remove();one('#bell').remove();one('#onlyf').remove();head.querySelector('label').style.display='none';
let tab='all',followers=new Set();
const tabs=document.createElement('div');tabs.className='toptabs';
tabs.innerHTML='<button data-t="follow">Suivis</button><button data-t="friends">Ami(e)s</button><button data-t="all" class="on">Pour toi</button>';
const loupe=document.createElement('button');loupe.className='loupe';loupe.setAttribute('aria-label','Rechercher');
loupe.innerHTML=icon('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4');
head.append(tabs,loupe);
loupe.onclick=()=>{search.classList.toggle('open');search.querySelector('input').focus()};
function filter(){
  const t=search.querySelector('input').value.trim().toLowerCase();
  feedBox.querySelectorAll('article').forEach(a=>{
    const id=a.dataset.uid,okTab=tab==='all'||friends.has(id)&&(tab==='follow'||followers.has(id));
    a.hidden=!okTab||!(a.querySelector('.ph b').textContent+' '+a.querySelector('.cap').textContent).toLowerCase().includes(t)});
}
tabs.querySelectorAll('button').forEach(b=>b.onclick=async()=>{
  if(b.dataset.t!=='all'&&!me){go('compte');return}
  tab=b.dataset.t;tabs.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  if(tab==='friends'){const r=await sb.from('follows').select('user_id').eq('target_id',me);followers=new Set((r.data||[]).map(x=>x.user_id))}
  filter()});
search.querySelector('input').oninput=filter;
function decorate(){
  feedBox.querySelectorAll('article:not([data-ok])').forEach(a=>{
    a.dataset.ok=1;
    const acts=a.querySelector('.acts'),who=document.createElement('div');who.className='who';
    who.append(a.querySelector('.ph .av').cloneNode(true));
    const follow=[...a.querySelectorAll('.ph button')].find(b=>b.textContent==='Suivre');
    if(follow){follow.textContent='+';follow.className='plusf';follow.setAttribute('aria-label','Suivre');who.append(follow)}
    a.querySelector('.ph .av').remove();acts.prepend(who);
    const disc=document.createElement('div');disc.className='disc';disc.textContent='♪';acts.append(disc);
  });
  filter();
}
new MutationObserver(decorate).observe(feedBox,{childList:true});decorate();
// barre du bas : Accueil, Amis, +, Messages, Moi
const get=p=>nav.querySelector(`[data-p="${p}"]`);
get('videos').remove();
for(const [p,l] of [['accueil','Accueil'],['amis','Découvrir'],['messages','Messages'],['compte','Moi']]){const t=document.createElement('small');t.textContent=l;get(p).append(t)}
const add=document.createElement('button');add.className='pub';add.textContent='+';add.setAttribute('aria-label','Publier');
add.onclick=()=>me?one('#post').click():go('compte');
get('messages').before(add);
})();
