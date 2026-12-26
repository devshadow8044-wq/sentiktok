// Chargement et panneau de commentaires
(()=>{
const feedBox=document.querySelector('#feed');
const make=(t,c='',x='')=>{const e=document.createElement(t);e.className=c;e.textContent=x;return e};
const loader=()=>{const l=make('div','charge');l.append(make('i'),make('i'));l.setAttribute('aria-label','Chargement');return l};
if(!feedBox.querySelector('article'))feedBox.append(loader());
const ago=d=>{const m=Math.floor((Date.now()-new Date(d))/6e4);return m<1?'à l’instant':m<60?m+' min':m<1440?Math.floor(m/60)+' h':Math.floor(m/1440)+' j'};
async function openSheet(vid,counter){
  const fond=make('div','fond'),sheet=make('div','feuille'),title=make('b','titre','Commentaires'),x=make('button','x','✕'),list=make('div','liste'),
    emos=make('div','emos'),reply=make('p','rep-a'),form=make('form'),input=make('input'),send=make('button','envoi','➤');
  input.placeholder='Ajouter un commentaire…';input.maxLength=500;send.setAttribute('aria-label','Envoyer');reply.hidden=true;
  for(const em of ['😂','😍','🔥','👏','❤️','😭','🙏','😮']){const b=make('button','',em);b.type='button';b.onclick=()=>input.value+=em;emos.append(b)}
  form.append(input,send);sheet.append(title,x,list,emos,reply,form);fond.append(sheet);document.body.append(fond);
  x.onclick=()=>fond.remove();fond.onclick=e=>{if(e.target===fond)fond.remove()};
  let parent=null,likesOk=true;const opened=new Set();
  const cancel=()=>{parent=null;reply.hidden=true};reply.onclick=cancel;
  async function load(){
    const q=f=>sb.from('comments').select(f).eq('video_id',vid).order('id');
    let r=likesOk?await q('*,profiles!comments_user_id_fkey(*),comment_likes(user_id)'):null;
    if(!r||r.error){likesOk=false;r=await q('*,profiles!comments_user_id_fkey(*)')}
    if(r.error){list.replaceChildren(make('p','vide','Commentaires indisponibles.'));return}
    const all=r.data;title.textContent=all.length+(all.length>1?' commentaires':' commentaire');counter.textContent=all.length||'';
    const row=(c,root)=>{
      const d=make('div','com'+(c===root?'':' sous')),body=make('div'),small=make('small','',ago(c.created_at)+'  '),ans=make('button','','Répondre');
      ans.onclick=()=>{parent=root.id;reply.textContent='Réponse à @'+c.profiles.username+'  ✕';reply.hidden=false;input.focus()};
      small.append(ans);
      if(c.user_id===me){const del=make('button','','Supprimer');del.onclick=async()=>{await sb.from('comments').delete().eq('id',c.id);load()};small.append(del)}
      body.append(make('small','',c.profiles.username),make('p','',c.body),small);d.append(avatar(c.profiles),body);
      if(likesOk){let n=c.comment_likes.length,on=c.comment_likes.some(l=>l.user_id===me);
        const h=make('button'),paint=()=>{h.className='coeurc'+(on?' on':'');h.textContent=(on?'♥':'♡')+(n?' '+n:'')};paint();
        h.onclick=async()=>{const res=on?await sb.from('comment_likes').delete().match({comment_id:c.id,user_id:me}):await sb.from('comment_likes').insert({comment_id:c.id});
          if(!res.error){on=!on;n+=on?1:-1;paint()}};d.append(h)}
      return d};
    const out=[];
    for(const c of all.filter(c=>!c.parent_id)){
      out.push(row(c,c));const kids=all.filter(k=>k.parent_id===c.id);if(!kids.length)continue;
      const more=make('button','voir',opened.has(c.id)?'— Masquer':'— Voir '+kids.length+(kids.length>1?' réponses':' réponse'));
      more.onclick=()=>{opened.has(c.id)?opened.delete(c.id):opened.add(c.id);load()};out.push(more);
      if(opened.has(c.id))kids.forEach(k=>out.push(row(k,c)));
    }
    list.replaceChildren(...(out.length?out:[make('p','vide','Sois le premier à commenter.')]));
  }
  form.onsubmit=async e=>{e.preventDefault();const body=input.value.trim();if(!body)return;send.disabled=true;
    const {error}=await sb.from('comments').insert({video_id:vid,body,parent_id:parent});send.disabled=false;
    if(error){alert(error.message);return}
    if(parent)opened.add(parent);input.value='';cancel();load()};
  list.append(loader());load();
}
function shareSheet(vid){
  const lien=location.origin+location.pathname+'?v='+vid,t=encodeURIComponent('Regarde sur SenChat : '),u=encodeURIComponent(lien);
  const fond=make('div','fond'),s=make('div','partage');fond.append(s);document.body.append(fond);fond.onclick=e=>{if(e.target===fond)fond.remove()};
  s.append(make('b','titre','Partager vers'));const g=make('div','apps');s.append(g);
  const app=(nom,lettre,fn)=>{const b=make('button');b.append(make('i','',lettre),make('small','',nom));b.onclick=fn;g.append(b)};
  for(const [nom,l,url] of [['WhatsApp','W','https://wa.me/?text='+t+u],['Facebook','f','https://www.facebook.com/sharer/sharer.php?u='+u],
    ['Telegram','T','https://t.me/share/url?url='+u+'&text='+t],['X','X','https://twitter.com/intent/tweet?url='+u+'&text='+t],
    ['SMS','✉','sms:?body='+t+u],['E-mail','@','mailto:?subject=SenChat&body='+t+u]])app(nom,l,()=>{const l=document.createElement('a');l.href=url;l.target='_blank';l.rel='noopener';l.click();fond.remove()});
  app('Copier','⧉',async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(lien);b.lastChild.textContent='Copié ✓'}catch(x){prompt('Copie le lien',lien)}});
  if(navigator.share)app('Plus','…',()=>navigator.share({title:'SenChat',url:lien}).catch(()=>{}));
}
feedBox.addEventListener('click',e=>{
  const p=e.target.closest('.acts button[aria-label="Partager"]');
  if(p&&me){e.stopPropagation();shareSheet(p.closest('article').dataset.vid)}
},true);
// ouvrir la publication reçue par un lien
const voulu=new URLSearchParams(location.search).get('v');
if(voulu){const o=new MutationObserver(()=>{const a=feedBox.querySelector(`article[data-vid="${+voulu}"]`);if(a){o.disconnect();setTimeout(()=>a.scrollIntoView(),100)}});o.observe(feedBox,{childList:true})}
feedBox.addEventListener('click',e=>{
  const b=e.target.closest('.acts button[aria-label="Commenter"]');if(!b||e.defaultPrevented||!me)return;
  e.stopPropagation();openSheet(+b.closest('article').dataset.vid,b.querySelector('span'));
},true);
})();
