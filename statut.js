// Statuts (24 h) sur l'accueil, et détails de la page Compte
// icônes dessinées d'après les modèles
const IC={
supprimer:'<path d="M5 9h14M4 9l-.5-2.500L18 3l.7 2.500zM9 5.800l-.5-2 4-1 .5 2M6 9l1 12h10l1-12M9.500 12v6M12 12v6M14.500 12v6"/>',
partager:'<path d="M13 4l9 7.500-9 7.500v-4.500c-5 0-8 1.500-11 5 1-7 5-10.500 11-11z"/>',
aime:'<path d="M12 21l-8-8a5.200 5.200 0 0 1 8-6.500 5.200 5.200 0 0 1 8 6.500z"/>',
vues:'<path class="plein" d="M2 12q10-13 20 0-10 13-20 0z"/><circle class="blanc" cx="12" cy="12" r="4"/><circle class="plein" cx="12" cy="12" r="2"/>',
audio:'<path class="plein" d="M3 9h4l6-5v16l-6-5H3z"/><path d="M16 9q2 3 0 6M19 6q4 6 0 12"/>',
texte:'<path d="M5 2h10l5 5v15H5zM15 2v5h5M8 10h9M8 13h9M8 16h9M8 19h9"/>',
video:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 8h18M7 3l4 5M12 3l4 5"/><path class="plein" d="M10 11.500l6 3-6 3z"/>',
photo:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4.200"/><path d="M12 11q2 0 2 2"/>',
tous:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3q9 9 0 18-9-9 0-18z"/>',
abonnes:'<circle cx="9" cy="8" r="4"/><path d="M2 21c1-8 13-8 14 0M16 4a4 4 0 0 1 0 8M19 15q3 2 3 6"/>',
amis:'<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><path d="M2 20c0-7 8-8 10-3 2-5 10-4 10 3"/>',
moi:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2"/>',
republier:'<path d="M17 2l4 4-4 4M3 12V6h18M7 22l-4-4 4-4M21 12v6H3"/>'};
const icone=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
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
  const VIS={tous:'Tout le monde',abonnes:'Abonnés et amis',amis:'Amis seulement',moi:'Moi uniquement'};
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
      m=make(vid(v.url)?'video':'img');m.src=v.url;zone.replaceChildren(m);if(o.text.startsWith('🎤')){const mi=make('span','micro');mi.innerHTML=icone('audio');zone.prepend(mi)};
      const bar=bars.children[i].firstChild;
      if(vid(v.url)){m.playsInline=m.autoplay=true;m.onloadedmetadata=()=>bar.style.animationDuration=m.duration+'s';m.onended=()=>next(1);m.play().catch(()=>{m.muted=true;m.play()})}
      else{bar.style.animationDuration='6s';run(6000)}
      if(!seen.includes(v.id)){seen=[...seen,v.id].slice(-300);try{localStorage.setItem('senchat-vus',JSON.stringify(seen))}catch(e){}}
      foot.replaceChildren();
      const acts=make('div','sact'),btn=t=>{const b=make('button','',t);b.type='button';const [n,...reste]=t.split('|');if(IC[n])b.innerHTML=icone(n)+'<span>'+reste.join('')+'</span>';acts.append(b);return b};
      const eye=mine?btn('vues|0'):null,like=btn('aime|0');
      sb.from('likes').select('user_id').eq('video_id',v.id).then(r=>{let n=(r.data||[]).length,on=(r.data||[]).some(l=>l.user_id===uid);
        const paint=()=>{like.lastChild.textContent=n;like.classList.toggle('on',on)};paint();
        like.onclick=async()=>{const q=on?await sb.from('likes').delete().match({video_id:v.id,user_id:uid}):await sb.from('likes').insert({video_id:v.id});if(!q.error){on=!on;n+=on?1:-1;paint()}}});
      if(mine||o.vis==='tous'){
        if(!mine){const re=btn('republier|Republier');re.onclick=async()=>{re.disabled=true;const q=await sb.from('videos').insert({url:v.url,caption:'[status:abonnes]'+(o.text.startsWith('🎤')?'🎤 ':'')+'↻ @'+v.profiles.username});re.lastChild.textContent=q.error?'Erreur':'Republié ✓'}}
        const sh=btn('partager|Partager');sh.onclick=async()=>{if(navigator.share)navigator.share({url:v.url}).catch(()=>{});else{await navigator.clipboard?.writeText(v.url);sh.lastChild.textContent='Lien copié ✓'}};
      }
      foot.append(acts);
      if(mine){
        sb.from('status_views').select('profiles(username)').eq('video_id',v.id).then(r=>{if(r.error)return;eye.lastChild.textContent=r.data.length;
          eye.onclick=()=>{pause();alert(r.data.map(d=>'@'+d.profiles.username).join('\n')||'Personne pour le moment.');resume()}});
        const del=btn('supprimer|Supprimer');del.onclick=async()=>{const r=await sb.from('videos').delete().eq('id',v.id);if(!r.error)location.reload()};
      }else{
        sb.from('status_views').upsert({video_id:v.id,user_id:uid},{ignoreDuplicates:true}).then(()=>{});
        const form=make('form'),inp=make('input'),send=make('button','','➤');inp.placeholder='Répondre à @'+v.profiles.username+'…';inp.onfocus=pause;send.setAttribute('aria-label','Envoyer');
        form.onsubmit=async e=>{e.preventDefault();const t=inp.value.trim();if(!t)return;send.disabled=true;
          const r=await sb.from('messages').insert({to_id:v.user_id,body:'↩ Statut : '+t});
          if(r.error){send.disabled=false;alert(r.error.message)}else location.href='messages.html?u='+encodeURIComponent(v.user_id)};
        form.append(inp,send);foot.append(form)}
    }
    function pause(){box.classList.add('stop');clearTimeout(timer);left-=Date.now()-start;m.pause?.()}
    function resume(){box.classList.remove('stop');if(m.tagName==='VIDEO')m.play().catch(()=>{});else run(Math.max(left,800))}
    let t0=0;zone.onpointerdown=()=>{t0=Date.now();pause()};
    zone.onpointerup=e=>{resume();if(Date.now()-t0<250)next(e.clientX<innerWidth/3?-1:1)};
    show();
  }
  const file=make('input');file.type='file';file.accept='image/*,video/*';file.hidden=true;document.body.append(file);
  function composer(blobSource,isText){
    const box=make('div','fond'),s=make('div','feuille compo'),area=make('textarea'),sel=make('div','vis'),ok=make('button','go','Publier'),x=make('button','x','✕');
    area.placeholder=isText?'Écris ton statut…':'Ajouter une légende';area.maxLength=isText?250:200;area.className=isText?'texte':'';
    const choisir=k=>{sel.value=VIS[k]?k:'abonnes';[...sel.children].forEach(c=>c.classList.toggle('on',c.dataset.k===sel.value))};
    for(const [k,l] of Object.entries(VIS)){const o=make('button');o.type='button';o.dataset.k=k;o.innerHTML=icone(k)+'<span>'+l+'</span>';o.onclick=()=>choisir(k);sel.append(o)}
    let v0='abonnes';try{v0=localStorage.getItem('senchat-vis')||v0}catch(e){}choisir(v0);
    s.append(make('b','titre','Nouveau statut'),x);
    const audio=!isText&&blobSource.type.startsWith('audio');
    if(!isText){const p=make(audio?'audio':blobSource.type.startsWith('video')?'video':'img','apercu');p.src=URL.createObjectURL(blobSource);p.controls=audio;p.muted=!audio;s.append(p)}
    s.append(area,make('small','','Qui peut voir ?'),sel,ok);box.append(s);document.body.append(box);x.onclick=()=>box.remove();
    ok.onclick=async()=>{const text=area.value.trim();if(isText&&!text){area.focus();return}ok.disabled=true;ok.textContent='Envoi…';
      const url=await upload(isText?await textImage(text):blobSource);
      if(url){const r=await sb.from('videos').insert({url,caption:'[status:'+sel.value+']'+(isText?'':(audio?'🎤 ':'')+text)});
        if(!r.error){try{localStorage.setItem('senchat-vis',sel.value)}catch(e){}location.reload();return}alert(r.error.message)}
      ok.disabled=false;ok.textContent='Publier'};
  }
  function menu(){
    const fond=make('div','fond'),m=make('div','partage'),g=make('div','apps');fond.append(m);m.append(make('b','titre','Nouveau statut'),g);document.body.append(fond);
    fond.onclick=e=>{if(e.target===fond)fond.remove()};
    for(const [ic,nom,fn] of [['photo','Photo',()=>{file.accept='image/*';file.click()}],['video','Vidéo',()=>{file.accept='video/*';file.click()}],['texte','Texte',()=>composer(null,true)],['audio','Audio',record]]){
      const b=make('button');const i=make('i');i.innerHTML=icone(ic);b.append(i,make('small','',nom));b.onclick=()=>{fond.remove();fn()};g.append(b)}
  }
  async function record(){
    let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){alert('Autorise le micro pour enregistrer un audio.');return}
    const rec=new MediaRecorder(stream),parts=[],fond=make('div','fond'),m=make('div','partage'),stop=make('button','go stop-rec','■ Terminer'),no=make('button','stop-rec','Annuler');
    m.append(make('b','titre','🎤 Enregistrement…'),stop,no);fond.append(m);document.body.append(fond);
    let keep=false;rec.ondataavailable=e=>parts.push(e.data);
    rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());fond.remove();if(keep)composer(new Blob(parts,{type:(rec.mimeType||'audio/webm').split(';')[0]}),false)};
    const end=ok=>{keep=ok;if(rec.state!=='inactive')rec.stop()};stop.onclick=()=>end(true);no.onclick=()=>end(false);rec.start();setTimeout(()=>end(true),60000);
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
    const plus=make('button','splus','+');plus.setAttribute('aria-label','Ajouter un statut');plus.onclick=menu;
    const my=all.filter(v=>v.user_id===uid),me1={username:session.user.user_metadata.username,id:uid};
    root.append(line('Mon statut',my.length?heure(my.at(-1).created_at)+' · touche pour voir':'Touche pour ajouter',my,()=>my.length?viewer(my):menu(),me1),plus);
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
