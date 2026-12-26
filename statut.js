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
  const root=document.querySelector('#statut .statuts');
  if(!uid){root.append(make('a','connect','Connecte-toi pour voir les statuts'));root.firstChild.href='compte.html';return}
  const VIS={tous:'🌍 Tout le monde',abonnes:'👥 Abonnés et amis',amis:'🤝 Amis seulement',moi:'🔒 Moi uniquement'};
  let seen=[];try{seen=JSON.parse(localStorage.getItem('senchat-vus'))||[]}catch(e){}
  const rows=async q=>(await q).data||[];
  const following=new Set((await rows(sb.from('follows').select('target_id').eq('user_id',uid))).map(x=>x.target_id));
  const followers=new Set((await rows(sb.from('follows').select('user_id').eq('target_id',uid))).map(x=>x.user_id));
  const info=v=>{const m=/^\[status(?::(\w+))?\](.*)$/s.exec(v.caption||'');return {vis:m?.[1]||'tous',text:m?.[2]||''}};
  const can=v=>{const id=v.user_id,x=info(v).vis;return id===uid||x==='tous'||x==='abonnes'&&(following.has(id)||followers.has(id)&&following.has(id))||x==='amis'&&following.has(id)&&followers.has(id)};
  const all=(await rows(sb.from('videos').select('*,profiles!videos_user_id_fkey(*)').like('caption','[status%').gt('created_at',new Date(Date.now()-864e5).toISOString()).order('id'))).filter(can);
  const heure=d=>new Date(d).toLocaleTimeString('fr',{hour:'2-digit',minute:'2-digit'});
  function viewer(list){
    let i=Math.max(0,list.findIndex(v=>!seen.includes(v.id))),timer,left=0,start=0,m;
    const box=make('div','story'),bars=make('div','bars'),top=make('b'),x=make('button','close','✕'),zone=make('div','zone'),leg=make('p','leg'),foot=make('div','pied');
    box.append(bars,top,x,zone,leg,foot);document.body.append(box);
    const close=()=>{clearTimeout(timer);box.remove();draw()};x.onclick=close;
    const next=d=>{i+=d;if(i<0)i=0;i>=list.length?close():show()};
    const run=ms=>{clearTimeout(timer);left=ms;start=Date.now();timer=setTimeout(()=>next(1),ms)};
    function show(){
      const v=list[i],mine=v.user_id===uid,o=info(v);clearTimeout(timer);
      bars.replaceChildren(...list.map((_,k)=>{const b=make('i',k<i?'fait':k===i?'actif':'');b.append(make('u'));return b}));
      top.textContent=(mine?'Mon statut':'@'+v.profiles.username)+' · '+heure(v.created_at)+(mine?' · '+VIS[o.vis]:'');leg.textContent=o.text;
      m=make(vid(v.url)?'video':'img');m.src=v.url;zone.replaceChildren(m);
      const bar=bars.children[i].firstChild;
      if(vid(v.url)){m.playsInline=m.autoplay=true;m.onloadedmetadata=()=>bar.style.animationDuration=m.duration+'s';m.onended=()=>next(1);m.play().catch(()=>{m.muted=true;m.play()})}
      else{bar.style.animationDuration='6s';run(6000)}
      if(!seen.includes(v.id)){seen=[...seen,v.id].slice(-300);try{localStorage.setItem('senchat-vus',JSON.stringify(seen))}catch(e){}}
      foot.replaceChildren();
      if(mine){const eye=make('button','','👁 Vues'),del=make('button','','🗑 Supprimer');foot.append(eye,del);
        sb.from('status_views').select('profiles(username)').eq('video_id',v.id).then(r=>{if(r.error)return;eye.textContent='👁 '+r.data.length+' vue(s)';
          eye.onclick=()=>{pause();alert(r.data.map(d=>'@'+d.profiles.username).join('\n')||'Personne pour le moment.');resume()}});
        del.onclick=async()=>{const r=await sb.from('videos').delete().eq('id',v.id);if(!r.error)location.reload()};
      }else{
        sb.from('status_views').upsert({video_id:v.id,user_id:uid},{ignoreDuplicates:true}).then(()=>{});
        const form=make('form'),inp=make('input'),send=make('button','','➤');inp.placeholder='Répondre…';inp.onfocus=pause;inp.onblur=resume;
        const reply=async t=>{const r=await sb.from('messages').insert({to_id:v.user_id,body:'↩ Statut : '+t});if(r.error)alert(r.error.message);else{inp.value='';inp.placeholder='Envoyé ✓'}};
        form.onsubmit=e=>{e.preventDefault();if(inp.value.trim())reply(inp.value.trim())};
        for(const em of ['❤️','😂','😍','🔥']){const k=make('button','emo',em);k.type='button';k.onclick=()=>reply(em);form.append(k)}
        form.prepend(inp,send);foot.append(form)}
    }
    function pause(){box.classList.add('stop');clearTimeout(timer);left-=Date.now()-start;m.pause?.()}
    function resume(){box.classList.remove('stop');if(m.tagName==='VIDEO')m.play().catch(()=>{});else run(Math.max(left,800))}
    let t0=0;zone.onpointerdown=()=>{t0=Date.now();pause()};
    zone.onpointerup=e=>{resume();if(Date.now()-t0<250)next(e.clientX<innerWidth/3?-1:1)};
    show();
  }
  const file=make('input');file.type='file';file.accept='image/*,video/*';file.hidden=true;document.body.append(file);
  function composer(blobSource,isText){
    const box=make('div','fond'),s=make('div','feuille compo'),area=make('textarea'),sel=make('select'),ok=make('button','go','Publier'),x=make('button','x','✕');
    area.placeholder=isText?'Écris ton statut…':'Ajouter une légende';area.maxLength=isText?250:200;area.className=isText?'texte':'';
    for(const [k,l] of Object.entries(VIS)){const o=make('option','',l);o.value=k;sel.append(o)}
    try{sel.value=localStorage.getItem('senchat-vis')||'abonnes'}catch(e){}
    s.append(make('b','titre','Nouveau statut'),x);
    if(!isText){const p=make(blobSource.type.startsWith('video')?'video':'img','apercu');p.src=URL.createObjectURL(blobSource);p.muted=true;s.append(p)}
    s.append(area,make('small','','Qui peut voir ?'),sel,ok);box.append(s);document.body.append(box);x.onclick=()=>box.remove();
    ok.onclick=async()=>{const text=area.value.trim();if(isText&&!text){area.focus();return}ok.disabled=true;ok.textContent='Envoi…';
      const url=await upload(isText?await textImage(text):blobSource);
      if(url){const r=await sb.from('videos').insert({url,caption:'[status:'+sel.value+']'+(isText?'':text)});
        if(!r.error){try{localStorage.setItem('senchat-vis',sel.value)}catch(e){}location.reload();return}alert(r.error.message)}
      ok.disabled=false;ok.textContent='Publier'};
  }
  function textImage(t){const c=document.createElement('canvas');c.width=720;c.height=1280;const g=c.getContext('2d');
    g.fillStyle='#7c3aed';g.fillRect(0,0,720,1280);g.fillStyle='#fff';g.font='bold 52px system-ui';g.textAlign='center';
    const lines=[''];for(const ch of t.split(/(\s+)/)){const l=lines.at(-1)+ch;if(g.measureText(l).width<620)lines[lines.length-1]=l;else{let w='';for(const c2 of ch.trim()){if(g.measureText(w+c2).width>620){lines.push(w);w=''}w+=c2}lines.push(w)}}
    lines.forEach((l,k)=>g.fillText(l.trim(),360,640-(lines.length-1)*33+k*66));
    return new Promise(res=>c.toBlob(res,'image/png'))}
  file.onchange=()=>{const f=file.files[0];file.value='';if(f)composer(f,false)};
  function line(label,sub,list,onclick,pic){
    const b=make('button','ligne'),ring=make('i','anneau'),t=make('span');
    if(list.length){const n=list.length,p=360/n;ring.style.background=n===1?(seen.includes(list[0].id)?'#bbb':'#7c3aed'):`conic-gradient(${list.map((v,k)=>`${seen.includes(v.id)?'#bbb':'#7c3aed'} ${k*p}deg ${(k+1)*p-8}deg,transparent 0 ${(k+1)*p}deg`).join(',')})`}
    const face=avatar(pic);ring.append(face);t.append(make('b','',label),make('small','',sub));b.append(ring,t);b.onclick=onclick;return b}
  function draw(){
    root.replaceChildren();
    const actions=make('div','actions'),p=make('button','go','📷 Photo / Vidéo'),tx=make('button','go','✏️ Texte');p.onclick=()=>file.click();tx.onclick=()=>composer(null,true);actions.append(p,tx);
    const my=all.filter(v=>v.user_id===uid),me1={username:session.user.user_metadata.username,id:uid};
    root.append(line('Mon statut',my.length?heure(my.at(-1).created_at)+' · touche pour voir':'Touche pour ajouter',my,()=>my.length?viewer(my):file.click(),me1),actions);
    const groups=new Map();for(const v of all)if(v.user_id!==uid)groups.set(v.user_id,[...(groups.get(v.user_id)||[]),v]);
    for(const [title,read] of [['Mises à jour récentes',false],['Vues',true]]){
      const g=[...groups.values()].filter(l=>l.every(v=>seen.includes(v.id))===read);if(!g.length)continue;
      root.append(make('h3','',title),...g.map(l=>line('@'+l[0].profiles.username,heure(l.at(-1).created_at),l,()=>viewer(l),l[0].profiles)));
    }
    if(!groups.size)root.append(make('p','vide','Aucun statut de tes amis pour le moment.'));
  }
  draw();
}
if(page==='compte'&&uid){
  const mine=document.querySelector('#mine'),stats=make('div','stats'),grid=make('div','grid');
  const count=async col=>(await sb.from('follows').select('*',{count:'exact',head:true}).eq(col,uid)).count||0;
  const {data}=await sb.from('videos').select('*,likes(user_id)').eq('user_id',uid).order('id',{ascending:false});
  const posts=(data||[]).filter(v=>!v.caption?.startsWith('[status')&&!/^(\[repost\]|↻ @)/.test(v.caption||''));
  for(const [n,l] of [[await count('user_id'),'Suivis'],[await count('target_id'),'Abonnés'],[posts.reduce((t,v)=>t+v.likes.length,0),'J’aime']]){
    const p=make('p');p.append(make('b','',n),make('small','',l));stats.append(p)}
  posts.forEach(v=>{const b=make('button'),m=make(vid(v.url)?'video':'img');m.src=v.url;m.muted=true;m.preload='metadata';b.append(m);b.onclick=()=>view(v,session.user.user_metadata.username);grid.append(b)});
  if(!posts.length)grid.textContent='Aucune publication pour le moment.';
  document.querySelector('#count').hidden=true;document.querySelector('#myname').after(stats);mine.append(make('h3','','Mes publications'),grid);
}
})();
