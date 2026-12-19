
/* ---------- custom sounds from the Sound Lab ---------- */
const IDB={db:null,
  open(){ if(this.db) return Promise.resolve(this.db); return new Promise((res,rej)=>{ try{ const rq=indexedDB.open('studio-keys',2);
    rq.onupgradeneeded=()=>{ const db=rq.result; ['samples','audio','projects'].forEach(n=>{ if(!db.objectStoreNames.contains(n)) db.createObjectStore(n); }); };
    rq.onsuccess=()=>{ this.db=rq.result; res(this.db); }; rq.onerror=()=>rej(rq.error); }catch(e){ rej(e); } }); },
  async tx(store,mode,fn){ const db=await this.open(); return new Promise((res,rej)=>{ const t=db.transaction(store,mode), st=t.objectStore(store), r=fn(st); t.oncomplete=()=>res(r&&r.result); t.onerror=()=>rej(t.error); }); },
  put(k,v,store='samples'){ return this.tx(store,'readwrite',s=>s.put(v,k)); }, get(k,store='samples'){ return this.tx(store,'readonly',s=>s.get(k)); },
  del(k,store='samples'){ return this.tx(store,'readwrite',s=>s.delete(k)); }, all(store){ return this.tx(store,'readonly',s=>s.getAll()); }
};
let CUSTOM=store.get('custom',[]);
const persistCustom=()=>store.set('custom',CUSTOM);
function makeCustomInst(meta,data){
  if(meta.kind==='sampler'){
    if(!data) return null; let ab;
    try{ ab=new AudioBuffer({length:data.length,numberOfChannels:1,sampleRate:meta.sr}); ab.copyToChannel(data,0); }catch(e){ return null; }
    const s={buffer:ab,rootFreq:meta.rootFreq,percussive:meta.percussive,loop:meta.loop,release:meta.release};
    return {id:meta.id,name:meta.name,cat:'Mine',custom:true,percussive:meta.percussive,gm:0,desc:`Sampler · ${meta.label} from ${meta.source}${meta.percussive?' · one-shot':' · root '+noteName(Math.round(ftom(meta.rootFreq)))}`,play:(c,d,n,v,t)=>playSampler(s,c,d,n,v,t)};
  }
  const p=meta.patch;
  return {id:meta.id,name:meta.name,cat:'Mine',custom:true,percussive:!!p.drum,gm:0,desc:`Synth · ${meta.label} resynth from ${meta.source}${meta.shape?' · '+meta.shape.toLowerCase()+'-like':''}`,play:(c,d,n,v,t)=>playResynth(p,c,d,n,v,t)};
}
function registerInst(inst){ INST.set(inst.id,inst); if(!ORDER.includes(inst.id)) ORDER.push(inst.id); }
async function loadCustom(){
  const keep=[], ids=new Set(CUSTOM.map(m=>m.id));
  for(const m of CUSTOM){
    let data=null;
    if(m.kind==='sampler'){ try{ const r=await IDB.get(m.id); if(r&&r.data) data=r.data; }catch(e){} if(!data){ rememberGone(m); continue; } }
    const inst=makeCustomInst(m,data); if(inst){ registerInst(inst); keep.push(m); } else rememberGone(m);
  }
  CUSTOM=keep; persistCustom(); renderRack();
  if(typeof renderTracks==='function'&&PROJ.tracks.some(t=>ids.has(t.inst))){ FALLBACK_CACHE.clear(); renderTracks(); } /* track menus that were waiting for a saved sampler (UX-25) */
}
/* ---------- UX-25: deleting a sound asks first when a song uses it, can be undone, and a missing sound never means silence ---------- */
/* names of deleted Lab sounds (id → name, label, one-shot), so a track can still say what it used to play */
let GONE=store.get('customGone',{});
function rememberGone(m){ GONE[m.id]={name:m.name,label:m.label||'',percussive:!!m.percussive}; const k=Object.keys(GONE); if(k.length>60) delete GONE[k[0]]; store.set('customGone',GONE); }
function forgetGone(id){ if(GONE[id]){ delete GONE[id]; store.set('customGone',GONE); } }
/* the built-in sound a track plays while its own sound is missing: the song's style/artist default for its role (like partInst),
   else Sub Bass / Pad / Grand Piano / the acoustic kit. The saved song keeps its old sound id until the user picks a new one. */
const FALLBACK_CACHE=new Map();
function fallbackInstId(t,p,g){
  p=p||PROJ; g=g||GONE[t.inst]||{}; const key=[t.inst,t.role,p.style||'',p.ref||'',g.label||'',g.percussive?1:0].join('|'); if(FALLBACK_CACHE.has(key)) return FALLBACK_CACHE.get(key);
  const S=(typeof STYLES!=='undefined'&&STYLES[p.style])||{}, A=p.ref&&typeof findArtist==='function'?findArtist(p.ref):null, snd=(A&&A.sounds)||{}, lbl=(g.label||g.name||'');
  const role=/^(drums|hats|perc)$/.test(t.role)||g.percussive?'drums':t.role==='bass'||/bass/i.test(lbl)?'bass':t.role==='chords'||/pad|chord/i.test(lbl)?'chords':'melody';
  const pick={drums:[snd.kit,S.kit,'kitAcoustic'],bass:[snd.bass,S.bass,'subbass'],chords:[snd.chords,S.chords,'pad'],melody:[snd.lead,S.lead,'piano']}[role];
  const id=pick.find(x=>x&&INST.has(x)&&!INST.get(x).custom)||'piano'; FALLBACK_CACHE.set(key,id); return id;
}
/* every place that plays, renders or exports a track's notes asks this instead of INST.get(t.inst) */
function trackInst(t){ return INST.get(t.inst)||INST.get(fallbackInstId(t)); }
function instMissing(t){ return !!t&&t.kind==='notes'&&!INST.has(t.inst); }
function missingLabel(t){ const fb=INST.get(fallbackInstId(t)), c=CUSTOM.find(x=>x.id===t.inst), g=GONE[t.inst];
  if(c) return `${c.name} (loading…)`; return `Missing → ${fb?fb.name:'Grand Piano'} (was ${g?g.name:'a sound from another browser'})`; }
/* the saved songs (and the open one, which may not be saved yet) whose tracks play this sound */
async function songsUsing(id){
  let list=[]; try{ list=await IDB.all('projects'); }catch(e){}
  const out=[], seen=new Set([PROJ.id]), uses=p=>((p&&p.tracks)||[]).filter(t=>t.kind==='notes'&&t.inst===id);
  if(uses(PROJ).length) out.push({name:PROJ.name,proj:PROJ,tracks:uses(PROJ)});
  for(const r of list){ if(!r||seen.has(r.key)) continue; seen.add(r.key); const u=uses(r.proj); if(u.length) out.push({name:r.name||(r.proj&&r.proj.name)||'Untitled',proj:r.proj,tracks:u}); }
  return out;
}
function askDeleteSound(m,used){ return new Promise(res=>{
  const md=$('#sndDelModal'), n=used.length, names=used.slice(0,2).map(u=>`“${u.name}”`).join(', ')+(n>2?'…':''), prev=document.activeElement;
  const fb=[...new Set(used.flatMap(u=>u.tracks.map(t=>(INST.get(fallbackInstId(t,u.proj,m))||{}).name)).filter(Boolean))];
  $('#sndDelTxt').textContent=`“${m.name}” is used in ${n} song${n>1?'s':''} (${names}). Delete it? Those tracks will switch to ${fb.join(' / ')||'a built-in sound'}.`;
  md.hidden=false; $('#sndDelKeep').focus();
  const done=ok=>{ md.hidden=true; md.onclick=null; document.removeEventListener('keydown',key,true); if(prev&&prev.focus) try{ prev.focus(); }catch(e){} res(ok); };
  const key=e=>{ if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); done(false); } };
  document.addEventListener('keydown',key,true);
  md.onclick=e=>{ if(e.target===md||e.target.closest('#sndDelKeep')) done(false); else if(e.target.closest('#sndDelGo')) done(true); };
}); }
/* a toast with an Undo button; the deleted sound stays in memory until it goes */
function toastUndo(msg,fn,ms,onGone){
  const t=$('#toast'), sp=document.createElement('span'), b=document.createElement('button'); let over=false;
  sp.textContent=msg; b.type='button'; b.className='btn small'; b.textContent='Undo'; t.textContent=''; t.append(sp,b); t.classList.add('show','act');
  const end=()=>{ if(over) return; over=true; t.classList.remove('act'); if(onGone) onGone(); };
  b.onclick=()=>{ if(over) return; fn(); end(); };
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove('show'),ms); setTimeout(end,ms+250);
}
let SND_UNDO=null;
async function deleteCustom(id,o={}){
  let m=CUSTOM.find(x=>x.id===id); if(!m||!$('#sndDelModal').hidden) return;
  if(!o.force){ const used=await songsUsing(id); if(used.length&&!(await askDeleteSound(m,used))){ toast(`Kept “${m.name}”`); return; } }
  const ci=CUSTOM.findIndex(x=>x.id===id); if(ci<0) return; m=CUSTOM[ci];
  let rec=null; if(m.kind==='sampler'){ try{ rec=await IDB.get(id); }catch(e){} if(!CUSTOM.includes(m)) return; }
  const oi=ORDER.indexOf(id), inst=INST.get(id), zones={keys:ZONES.keys===id,pads:ZONES.pads===id}, cj=CUSTOM.indexOf(m);
  CUSTOM.splice(cj,1); persistCustom(); INST.delete(id); if(oi>=0) ORDER.splice(oi,1);
  if(m.kind==='sampler') IDB.del(id).catch(()=>{});
  rememberGone(m); FALLBACK_CACHE.clear();
  if(zones.keys) setZone('keys','piano'); if(zones.pads) setZone('pads','kitAcoustic');
  renderRack(); if(typeof renderTracks==='function'){ renderTracks(); preloadTracks(); }
  const u={m,rec,inst,ci:cj,oi,zones}; SND_UNDO=u;
  toastUndo(`Deleted “${m.name}”`,()=>restoreCustom(u),8000,()=>{ if(SND_UNDO===u) SND_UNDO=null; });
}
function restoreCustom(u){
  if(SND_UNDO!==u) return; SND_UNDO=null; const id=u.m.id; if(CUSTOM.some(x=>x.id===id)) return;
  CUSTOM.splice(Math.min(u.ci,CUSTOM.length),0,u.m); persistCustom();
  if(u.rec) IDB.put(id,u.rec).catch(()=>toast('Couldn’t save the sample again in this browser, so it lasts until you close the page.'));
  if(u.inst){ INST.set(id,u.inst); if(!ORDER.includes(id)) ORDER.splice(u.oi<0?ORDER.length:Math.min(u.oi,ORDER.length),0,id); }
  forgetGone(id); FALLBACK_CACHE.clear();
  if(u.zones.keys) setZone('keys',id); if(u.zones.pads) setZone('pads',id);
  renderRack(); if(typeof renderTracks==='function') renderTracks(); toast(`“${u.m.name}” is back`);
}
