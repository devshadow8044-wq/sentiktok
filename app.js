
const PAGE=document.body.dataset.page;
const URLS={accueil:'index.html',videos:'reels.html',messages:'messages.html',amis:'amis.html',compte:'compte.html',statut:'statut.html'};
// un élément absent de la page est remplacé par un élément vide
const $=s=>document.querySelector(s)||document.createElement('input');
const go=p=>location.href=URLS[p];
const STORE='https://yflmfwfsniqhgfmzzejq.supabase.co/storage/';
let me=null,myName='',peer=null,last=0,online={},people=[],friends=new Set(),blocked=[],seen={},busy=false,room,tab='accueil',typed;
try{blocked=JSON.parse(localStorage.getItem('senchat-bloques'))||[];seen=JSON.parse(localStorage.getItem('senchat-lu'))||{}}catch(e){}
const keep=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e};
const person=id=>people.find(p=>p.id===id)||{id,username:'?'};
const others=()=>Object.keys(online).filter(id=>id!==me&&!blocked.includes(id));
const preview=b=>b.startsWith('img:')?'📷 Photo':b.slice(0,40);
function avatar(p){const a=el('i',p.avatar_url?'':(p.username[0]||'?').toUpperCase(),'av'+(online[p.id]?' on':''));
  if(p.avatar_url?.startsWith(STORE))a.style.backgroundImage=`url("${p.avatar_url}")`;return a}
function row(p,sub,extra){const d=el('div','','row'),t=el('span');t.append(el('b','@'+p.username+(p.verified?' ✔':'')),el('br'),el('small',sub));
  d.append(avatar(p),t);if(extra)d.append(extra);d.onclick=()=>open(p.id);return d}
const fill=(box,items,empty)=>$(box).replaceChildren(...(items.length?items:[el('p',empty,'c')]));
function draw(){
  if(!me)return;
  $('#st').textContent=others().length+' personne(s) en ligne';
  fill('#now',others().map(id=>row(person(id),'En ligne')),'');
  const q=$('#s').value.trim().toLowerCase();
  fill('#people',people.filter(p=>p.id!==me&&!blocked.includes(p.id)&&p.username.toLowerCase().includes(q))
    .sort((a,b)=>friends.has(b.id)-friends.has(a.id)).map(p=>{
    const b=el('button',friends.has(p.id)?'Ami ✓':'Ajouter');
    b.onclick=async e=>{e.stopPropagation();const has=friends.has(p.id);
      const {error}=has?await sb.from('follows').delete().match({user_id:me,target_id:p.id}):await sb.from('follows').insert({target_id:p.id});
      if(!error){has?friends.delete(p.id):friends.add(p.id);draw()}};
    return row(p,p.bio||(online[p.id]?'En ligne':'Hors ligne'),b)}),'Personne pour le moment.');
}
function show(name){tab=name;peer=null;$('#chat').hidden=true;$('nav').hidden=false;$('header').hidden=name!=='accueil';
  const reels=videoOnly&&name==='accueil';document.body.classList.toggle('reels',reels);
  $('header h1').textContent=reels?'Reels ⌄':'SenChat ⌄';
  for(const p of ['accueil','amis','messages','compte'])$('#'+p).hidden=p!==name;
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.p===PAGE));draw();refresh()}
function title(){const typing=online[peer]?.typing===me;
  $('#who').textContent='@'+person(peer).username+(typing?' écrit…':online[peer]?' • en ligne':'')}
function open(id){if(PAGE!=='messages'){location.href='messages.html?u='+encodeURIComponent(id);return}peer=id;last=0;title();$('#msgs').replaceChildren();
  for(const p of ['accueil','amis','messages','compte'])$('#'+p).hidden=true;
  $('nav').hidden=true;$('header').hidden=true;$('#chat').hidden=false;refresh()}
function find(){
  const pool=others().filter(id=>id!==peer);
  if(!pool.length){show('messages');$('#st').textContent='Personne d’autre en ligne pour le moment.';return}
  open(pool[Math.floor(Math.random()*pool.length)]);
}
function bubble(m){const p=el('div','','m'+(m.user_id===me?' me':''));
  if(m.body.startsWith('img:'+STORE)){const i=el('img');i.src=m.body.slice(4);i.onload=()=>$('#msgs').scrollTop=1e9;p.append(i)}else p.append(el('span',m.body));
  p.append(el('small',new Date(m.created_at).toLocaleTimeString('fr',{hour:'2-digit',minute:'2-digit'})));return p}
async function loadPeople(){const {data}=await sb.from('profiles').select('*').limit(500);if(data)people=data;draw()}
async function refresh(){
  if(!me||busy)return;busy=true;const current=peer;
  try{
    if(current){
      const {data}=await sb.from('messages').select('*').or(`and(user_id.eq.${me},to_id.eq.${current}),and(user_id.eq.${current},to_id.eq.${me})`).gt('id',last).order('id').limit(500);
      if(current===peer&&data?.length){data.forEach(m=>$('#msgs').append(bubble(m)));last=data.at(-1).id;seen[current]=last;keep('senchat-lu',seen);$('#msgs').scrollTop=1e9}
    }else{
      const {data}=await sb.from('messages').select('*').order('id',{ascending:false}).limit(200);
      const conv=new Map();let unread=0;
      for(const m of data||[]){const o=m.user_id===me?m.to_id:m.user_id;if(blocked.includes(o))continue;
        if(!conv.has(o))conv.set(o,{m,n:0});if(m.user_id===o&&m.id>(seen[o]||0)){conv.get(o).n++;unread++}}
      if([...conv.keys()].some(id=>!people.some(p=>p.id===id)))await loadPeople();
      $('#badge').textContent=unread||'';$('#dot').hidden=!unread;
      fill('#list',[...conv].map(([id,c])=>row(person(id),preview(c.m.body),c.n?el('b',c.n,'n'):null)),'Aucune conversation pour le moment.');
    }
  }finally{busy=false}
}
async function send(body){
  const {error}=await sb.from('messages').insert({to_id:peer,body});
  if(error){alert('Message non envoyé : '+error.message);return false}refresh();return true}
async function upload(file){
  const path=me+'/'+Date.now()+'.'+file.type.split('/')[1];
  const {error}=await sb.storage.from('media').upload(path,file,{contentType:file.type});
  if(error){alert('Photo non envoyée : '+error.message);return null}
  return sb.storage.from('media').getPublicUrl(path).data.publicUrl}
const typing=to=>room?.track({name:myName,typing:to});
$('#find').onclick=$('#next').onclick=find;
$('#back').onclick=()=>{typing(null);show('messages')};
$('#block').onclick=()=>{if(!confirm('Bloquer cette personne ?'))return;blocked.push(peer);keep('senchat-bloques',blocked);show('messages')};
let videoOnly=PAGE==='videos',friendsOnly=false;
$('#onlyf').onclick=()=>{friendsOnly=!friendsOnly;$('#onlyf').classList.toggle('sel',friendsOnly);feed()};
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>b.dataset.p==='pub'?$('#post').click():go(b.dataset.p));
$('#bell').onclick=()=>go('messages');
$('#s').oninput=draw;
for(const x of ['😂','❤️','😍','🔥','👍','🙏','😭','👋']){const b=el('button',x);b.type='button';b.onclick=()=>$('#t').value+=x;$('#emos').append(b)}
$('#t').oninput=()=>{if(!typed)typing(peer);clearTimeout(typed);typed=setTimeout(()=>{typed=null;typing(null)},2000)};
$('#f').onsubmit=async e=>{e.preventDefault();const body=$('#t').value.trim();if(!body||!peer)return;$('#t').value='';if(!await send(body))$('#t').value=body};
$('#photo').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const url=await upload(f);if(url&&peer)send('img:'+url)};
$('#avatar').onchange=async e=>{const f=e.target.files[0];if(!f)return;const url=await upload(f);if(!url)return;
  await sb.from('profiles').update({avatar_url:url}).eq('id',me);$('#pic').style.backgroundImage=`url("${url}")`};
$('#save').onclick=async()=>{const {error}=await sb.from('profiles').update({bio:$('#bio').value.trim()}).eq('id',me);$('#save').textContent=error?'Erreur':'Enregistré ✓';loadPeople()};
$('#out').onclick=async()=>{await sb.auth.signOut();location.reload()};
const isImg=u=>/\.(jpe?g|png|webp|gif)$/i.test(u);
const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const short=n=>n>999?(n/1000).toFixed(1).replace('.',',')+' K':n||'';
const watch=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?e.target.play().catch(()=>{}):e.target.pause()),{threshold:.6});
async function feed(){
  const {data,error}=await sb.from('videos').select('*,profiles!videos_user_id_fkey(*),likes(user_id),comments(count)').order('id',{ascending:false}).limit(100);
  if(error){fill('#feed',[],'Publications indisponibles.');return}
  const fav=await sb.from('favorites').select('video_id').eq('user_id',me),saved=new Set((fav.data||[]).map(x=>x.video_id));
  // une republication est un simple repère : elle montre la publication d'origine aux abonnés
  for(const v of data)v.reposts=data.filter(r=>r.caption==='[repost]'+v.id&&(r.user_id===me||friends.has(r.user_id)));
  fill('#feed',data.filter(v=>v.url.startsWith(STORE)&&!v.caption?.startsWith('[status')&&!v.caption?.startsWith('↻ @')&&!v.caption?.startsWith('[repost]')&&!blocked.includes(v.user_id)&&!(videoOnly&&(isImg(v.url)||friendsOnly&&!friends.has(v.user_id)))).map(v=>post(v,saved)),'Aucune publication. Touche + pour publier.');
}
function post(v,saved){
  const a=el('article'),u=v.profiles,head=el('div','','ph'),m=el(isImg(v.url)?'img':'video');
  head.append(avatar(u),el('b',u.username+(u.verified?' ✔':'')));
  const texte=v.caption||'';
  const mention=()=>{head.querySelector('.repub')?.remove();const r=v.reposts[0];if(!r)return;
    const t=el('small','','repub'),n=v.reposts.length-1;t.append(avatar(r.profiles),r.profiles.username+(n?' et '+n+(n>1?' autres ont':' autre ont'):' a')+' republié');head.querySelector('b').prepend(t)};
  mention();
  if(v.user_id!==me&&!friends.has(v.user_id)){const f=el('button','Suivre');f.onclick=async()=>{const {error}=await sb.from('follows').insert({target_id:v.user_id});if(!error){friends.add(v.user_id);f.remove()}};head.append(f)}
  m.src=v.url;m.className='media';if(m.tagName==='VIDEO'){m.muted=m.loop=m.playsInline=true;let wait;m.onclick=()=>{if(wait){clearTimeout(wait);wait=null;return}
    wait=setTimeout(()=>{wait=null;m.muted=false;if(m.paused)m.play().catch(()=>{});else m.pause()},300)};
    m.onpause=()=>a.classList.add('pause');m.onplay=()=>a.classList.remove('pause');watch.observe(m)}
  const bar=el('div','','acts'),btn=(d,label,n)=>{const b=el('button');b.innerHTML=icon(d);b.append(el('span',n));b.setAttribute('aria-label',label);bar.append(b);return b};
  let likes=v.likes.length,liked=v.likes.some(l=>l.user_id===me),count=v.comments[0].count,kept=saved.has(v.id);
  const like=btn("M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z",'J’aime',short(likes));like.classList.toggle('red',liked);
  like.onclick=async()=>{const {error}=liked?await sb.from('likes').delete().match({video_id:v.id,user_id:me}):await sb.from('likes').insert({video_id:v.id});
    if(error)return;liked=!liked;likes+=liked?1:-1;like.classList.toggle('red',liked);like.lastChild.textContent=short(likes)};
  const com=btn('M21 12a9 9 0 0 1-13 8l-5 1 1-5a9 9 0 1 1 17-4z','Commenter',short(count)),box=el('div','','coms');box.hidden=true;
  const redo=btn('M17 2l4 4-4 4M3 12V6h18M7 22l-4-4 4-4M21 12v6H3','Republier','');
  let mine=v.reposts.find(r=>r.user_id===me);redo.classList.toggle('done',!!mine);
  redo.onclick=async()=>{redo.disabled=true;
    if(mine){const {error}=await sb.from('videos').delete().eq('id',mine.id);if(!error){v.reposts=v.reposts.filter(r=>r!==mine);mine=null}}
    else{const {data,error}=await sb.from('videos').insert({url:v.url,caption:'[repost]'+v.id}).select('*,profiles!videos_user_id_fkey(*)').single();
      if(error)alert(error.message);else{mine=data;v.reposts.unshift(data)}}
    redo.disabled=false;redo.classList.toggle('done',!!mine);mention()};
  btn('M3 5h18L12 21l-2-7zM10 14l11-9','Partager','').onclick=()=>{if(navigator.share)navigator.share({url:v.url}).catch(()=>{});else navigator.clipboard?.writeText(v.url)};
  const keepB=btn('M6 3h12v18l-6-5-6 5z','Favori','');keepB.className='end'+(kept?' full':'');
  keepB.onclick=async()=>{const {error}=kept?await sb.from('favorites').delete().match({video_id:v.id,user_id:me}):await sb.from('favorites').insert({video_id:v.id});
    if(!error){kept=!kept;keepB.classList.toggle('full',kept)}};
  const list=el('div'),f=el('form'),inp=el('input');inp.placeholder='Ajouter un commentaire…';inp.maxLength=500;f.append(inp,el('button','Publier'));box.append(list,f);
  const load=async()=>{const {data}=await sb.from('comments').select('body,profiles!comments_user_id_fkey(username)').eq('video_id',v.id).order('id');
    list.replaceChildren(...(data||[]).map(c=>{const p=el('p');p.append(el('b',c.profiles.username+' '),c.body);return p}))};
  com.onclick=()=>{box.hidden=!box.hidden;if(!box.hidden)load()};
  f.onsubmit=async e=>{e.preventDefault();const body=inp.value.trim();if(!body)return;const {error}=await sb.from('comments').insert({video_id:v.id,body});
    if(!error){inp.value='';com.lastChild.textContent=short(++count);load()}};
  const cap=el('p','','cap');cap.append(el('b',u.username+' '),texte,el('small',new Date(v.created_at).toLocaleDateString('fr',{day:'numeric',month:'long'})));
  m.ondblclick=()=>{if(videoOnly&&!liked)like.click()};m.addEventListener('click',()=>box.hidden=true);a.dataset.uid=v.user_id;a.dataset.vid=v.id;
  const stage=el('div','','stage');stage.append(m,bar);a.append(head,stage,cap,box);return a}
$('#post').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file||!me)return;
  const caption=prompt('Légende (facultatif)')||'',url=await upload(file);if(!url)return;
  const {error}=await sb.from('videos').insert({url,caption});if(error)alert(error.message);else if(PAGE==='accueil')feed();else go('accueil')};
let signup=true;
function mode(v){signup=v;$('#atitle').textContent=$('#ok').textContent=v?'S’inscrire':'Se connecter';
  $('#user').hidden=!v;$('#user').required=v;$('#err').textContent='';$('#up').classList.toggle('on',v);$('#in').classList.toggle('on',!v)}
$('#up').onclick=()=>mode(true);$('#in').onclick=()=>mode(false);
$('#auth').onsubmit=async e=>{e.preventDefault();$('#err').textContent='';$('#ok').disabled=true;
  const email=$('#mail').value.trim(),password=$('#pass').value,username=$('#user').value.trim().toLowerCase().replace(/\s+/g,'.');
  const {data,error}=signup?await sb.auth.signUp({email,password,options:{data:{username}}}):await sb.auth.signInWithPassword({email,password});
  $('#ok').disabled=false;
  if(error){$('#err').textContent=/Database/.test(error.message)?'Ce nom d’utilisateur est déjà pris.':/already/.test(error.message)?'Ce compte existe déjà.':/Invalid login/.test(error.message)?'E-mail ou mot de passe incorrect.':error.message;return}
  if(!data.session){$('#err').textContent='Confirme ton e-mail, puis connecte-toi.';return}
  location.reload()};
// sans compte : on peut regarder, le reste mène à Compte
document.addEventListener('click',e=>{
  if(!me&&e.target.closest('.acts button,.ph button,#find,header label,#bell,nav [data-p="messages"],nav [data-p="amis"],nav [data-p="pub"]')){
    e.preventDefault();e.stopImmediatePropagation();go('compte')}},true);
function start(){show(PAGE==='videos'?'accueil':PAGE);if(PAGE==='accueil'||PAGE==='videos')feed()}
show(PAGE==='videos'?'accueil':PAGE);
(async()=>{
  const {data:{session}}=await sb.auth.getSession();
  me=session?.user.id||null;if(!me){$('#mine').hidden=true;start();return}$('#auth').hidden=true;
  myName=session.user.user_metadata.username;$('nav').hidden=false;
  await loadPeople();
  const f=await sb.from('follows').select('target_id').eq('user_id',me);friends=new Set((f.data||[]).map(x=>x.target_id));
  const p=person(me);$('#myname').textContent='@'+myName+(p.verified?' ✔':'');$('#bio').value=p.bio||'';
  if(p.avatar_url?.startsWith(STORE))$('#pic').style.backgroundImage=`url("${p.avatar_url}")`;
  $('#count').textContent=friends.size+' ami(s)';
  room=sb.channel('en-ligne',{config:{presence:{key:me}}});
  room.on('presence',{event:'sync'},()=>{online={};for(const [id,v] of Object.entries(room.presenceState()))online[id]=v.at(-1);
    if(others().some(id=>!people.some(p=>p.id===id)))loadPeople();peer?title():draw()})
    .subscribe(s=>{if(s==='SUBSCRIBED')typing(null)});
  start();const u=new URLSearchParams(location.search).get('u');if(u&&PAGE==='messages')open(u);draw();refresh();setInterval(refresh,3000);
})();

// barre de recherche de l'accueil
if(PAGE==='accueil'){
  const bar=el('div','','search');
  bar.innerHTML=icon('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4')+'<input type="search" placeholder="Rechercher une personne ou une publication" aria-label="Rechercher">';
  const box=document.getElementById('feed');box.before(bar);

}
