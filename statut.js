// Statuts (24 h) sur l'accueil, et détails de la page Compte
(async()=>{
const {data:{session}}=await sb.auth.getSession(), uid=session?.user.id;
const page=document.body.dataset.page;
const make=(t,c='',x='')=>{const e=document.createElement(t);e.className=c;e.textContent=x;return e};
const vid=u=>!/\.(jpe?g|png|webp|gif)$/i.test(u);
function view(v,name){
  const box=make('div','story'),m=make(vid(v.url)?'video':'img'),top=make('b','', '@'+name),x=make('button','close','✕');
  m.src=v.url;box.append(m,top,x);document.body.append(box);
  let timer;const end=()=>{clearTimeout(timer);box.remove()};x.onclick=end;
  if(vid(v.url)){m.autoplay=m.playsInline=true;m.onended=end;m.play().catch(()=>{m.muted=true;m.play()})}else timer=setTimeout(end,6000);
  if(v.user_id===uid){const d=make('button','drop','Supprimer');box.append(d);
    d.onclick=async()=>{const r=await sb.from('videos').delete().eq('id',v.id);if(!r.error)location.reload()}}
}
if(page==='statut'){
  const row=document.querySelector('.statuts'),input=make('input');input.type='file';input.accept='image/*,video/*';input.hidden=true;
  const bubble=(label,letter,fn,cls='')=>{const b=make('button','statut '+cls);b.append(make('i','',letter),make('small','',label));b.onclick=fn;row.append(b)};
  bubble('Ton statut','+',()=>uid?input.click():location.href='compte.html');
  input.onchange=async()=>{const f=input.files[0];if(!f)return;const url=await upload(f);if(!url)return;
    const r=await sb.from('videos').insert({url,caption:'[status]'});if(r.error)alert(r.error.message);else location.reload()};
  document.body.append(input);
  const since=new Date(Date.now()-864e5).toISOString();
  const {data}=await sb.from('videos').select('*,profiles!videos_user_id_fkey(username)').eq('caption','[status]').gt('created_at',since).order('id');
  (data||[]).forEach(v=>{const n=v.user_id===uid?'Moi':v.profiles.username;bubble(n,n[0].toUpperCase(),()=>view(v,v.profiles.username),'new')});
}
if(page==='compte'&&uid){
  const mine=document.querySelector('#mine'),stats=make('div','stats'),grid=make('div','grid');
  const count=async col=>(await sb.from('follows').select('*',{count:'exact',head:true}).eq(col,uid)).count||0;
  const {data}=await sb.from('videos').select('*,likes(user_id)').eq('user_id',uid).order('id',{ascending:false});
  const posts=(data||[]).filter(v=>v.caption!=='[status]');
  for(const [n,l] of [[await count('user_id'),'Suivis'],[await count('target_id'),'Abonnés'],[posts.reduce((t,v)=>t+v.likes.length,0),'J’aime']]){
    const p=make('p');p.append(make('b','',n),make('small','',l));stats.append(p)}
  posts.forEach(v=>{const b=make('button'),m=make(vid(v.url)?'video':'img');m.src=v.url;m.muted=true;m.preload='metadata';b.append(m);b.onclick=()=>view(v,session.user.user_metadata.username);grid.append(b)});
  if(!posts.length)grid.textContent='Aucune publication pour le moment.';
  document.querySelector('#count').hidden=true;document.querySelector('#myname').after(stats);mine.append(make('h3','','Mes publications'),grid);
}
})();
