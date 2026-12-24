// Sentiktok : liaison avec Supabase
const sb=supabase.createClient('https://yflmfwfsniqhgfmzzejq.supabase.co','sb_publishable_T8U7Rj1GhXwDqOLQKI3E0w_yVmMVvCI');
const page=location.pathname.split('/').pop()||'index.html';
const q=s=>document.querySelector(s);
const ok=r=>{if(r.error){alert('Erreur : '+r.error.message);throw r.error}return r.data};
let uid=null,follows=new Set(),favs=new Set();
const isImg=u=>/\.(jpe?g|png|webp|gif)$/i.test(u);

async function start(){
  const {data:{session}}=await sb.auth.getSession();
  uid=session?.user.id||null;
  const name=session?.user.user_metadata.username;
  let old=null;try{old=localStorage.getItem('sentiktok-session');
    name?localStorage.setItem('sentiktok-session',name):localStorage.removeItem('sentiktok-session')}catch(e){}
  if(page!=='connexion.html'&&old!==(name||null)){location.reload();return}
  const people=ok(await sb.from('profiles').select('username'));
  try{localStorage.setItem('sentiktok-comptes',JSON.stringify(Object.fromEntries(people.map(p=>[p.username,{name:p.username}]))))}catch(e){}
  if(uid){
    follows=new Set(ok(await sb.from('follows').select('target_id').eq('user_id',uid)).map(x=>x.target_id));
    favs=new Set(ok(await sb.from('favorites').select('video_id').eq('user_id',uid)).map(x=>x.video_id));
  }
  if(page==='index.html')accueil();
  if(page==='profil.html'&&uid)profil();
}

// ---------- Accueil ----------
function card(v,first){
  const p=post({user:v.profiles.username,caption:v.caption,[isImg(v.url)?'pic':'src']:v.url},first);
  const like=p.querySelector('.like'),fav=p.querySelector('.fav'),follow=p.querySelector('.follow'),com=p.querySelector('.com');
  let n=v.likes.length;
  const paint=on=>{like.classList.toggle('liked',on);like.querySelector('i').textContent=n};
  paint(v.likes.some(l=>l.user_id===uid));
  p.toggle=async()=>{if(!uid)return;const on=!like.classList.contains('liked');n+=on?1:-1;paint(on);
    ok(on?await sb.from('likes').insert({video_id:v.id}):await sb.from('likes').delete().match({video_id:v.id,user_id:uid}))};
  like.onclick=p.toggle;
  fav.classList.toggle('saved',favs.has(v.id));
  fav.onclick=async()=>{const on=fav.classList.toggle('saved');
    ok(on?await sb.from('favorites').insert({video_id:v.id}):await sb.from('favorites').delete().match({video_id:v.id,user_id:uid}))};
  if(v.user_id===uid||follows.has(v.user_id))follow.remove();
  else follow.onclick=async()=>{ok(await sb.from('follows').insert({target_id:v.user_id}));follows.add(v.user_id);follow.textContent='✓';follow.classList.add('done');setTimeout(()=>follow.remove(),900)};
  com.querySelector('i').textContent=v.comments[0].count;
  com.onclick=async()=>{
    const rows=ok(await sb.from('comments').select('*,profiles!comments_user_id_fkey(username)').eq('video_id',v.id).order('id'));
    const all=rows.map(r=>({id:r.id,parent:r.parent_id,t:r.body,user:r.profiles.username,replies:[]}));
    const byId=new Map(all.map(c=>[c.id,c]));
    all.forEach(c=>byId.get(c.parent)?.replies.push(c));
    current={vid:v.id,comments:all.filter(c=>!c.parent),count:com.querySelector('i')};show();q('#sheet').style.display='flex';
  };
}
async function accueil(){
  const list=ok(await sb.from('videos').select('*,profiles!videos_user_id_fkey(username),likes(user_id),comments(count)').order('id',{ascending:false}).limit(30));
  list.forEach(v=>card(v));
  add=async c=>{
    if(c.img){alert('Les images en commentaire arrivent bientôt.');return}
    const root=replyTo;replyTo=null;q('#text').placeholder='Ajouter un commentaire...';
    const r=ok(await sb.from('comments').insert({video_id:current.vid,parent_id:root?.id||null,body:c.t}).select().single());
    const item={id:r.id,t:c.t,user:me,replies:[]};
    if(root){root.replies.push(item);root.open=true}else current.comments.push(item);
    show();
  };
  window.onDelete=async c=>ok(await sb.from('comments').delete().eq('id',c.id));
  publish=async files=>{
    q('#pub').style.display='none';
    for(const f of files){
      let file=f.file;
      if(f.uri){const r=await Capacitor.Plugins.Gallery.open({uri:f.uri});file=await(await fetch(Capacitor.convertFileSrc(r.path))).blob()}
      const path=uid+'/'+Date.now()+'.'+(file.type.split('/')[1]||'mp4').replace('quicktime','mov');
      ok(await sb.storage.from('media').upload(path,file,{contentType:file.type}));
      const url=sb.storage.from('media').getPublicUrl(path).data.publicUrl;
      const v=ok(await sb.from('videos').insert({url}).select().single());
      card({...v,profiles:{username:me},likes:[],comments:[{count:0}]},true);
    }
    picked.clear();feed.scrollTo({top:0});
  };
}

// ---------- Compte ----------
async function profil(){
  const p=ok(await sb.from('profiles').select('*').eq('id',uid).single());
  q('#name').textContent=p.username;q('#name').contentEditable='false';
  q('#bio').textContent=p.bio||'Ajoute une bio';
  q('#bio').oninput=null;q('#bio').onblur=async()=>ok(await sb.from('profiles').update({bio:q('#bio').textContent}).eq('id',uid));
  const count=async col=>(await sb.from('follows').select('*',{count:'exact',head:true}).eq(col,uid)).count||0;
  const videos=ok(await sb.from('videos').select('id,url,user_id,likes(user_id)').order('id',{ascending:false}));
  const mine=videos.filter(v=>v.user_id===uid);
  const nums=[await count('user_id'),await count('target_id'),mine.reduce((t,v)=>t+v.likes.length,0)];
  document.querySelectorAll('.stats b').forEach((b,i)=>b.textContent=nums[i]);
  const show=tab=>{
    const list=tab==='saved'?videos.filter(v=>favs.has(v.id)):tab==='liked'?videos.filter(v=>v.likes.some(l=>l.user_id===uid)):tab==='private'?[]:mine;
    q('#grid').replaceChildren(...list.map(v=>{const m=document.createElement(isImg(v.url)?'img':'video');m.src=v.url;m.muted=true;m.preload='metadata';
      m.style.cssText='width:100%;aspect-ratio:3/4;object-fit:cover';return m}));
    if(!list.length)q('#grid').textContent='Aucune vidéo pour le moment.';
  };
  document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));show(b.dataset.t)});
  show('all');
  q('.top span:last-child').onclick=async()=>{await sb.auth.signOut();try{localStorage.removeItem('sentiktok-session')}catch(e){}location.href='index.html'};
}
start();
