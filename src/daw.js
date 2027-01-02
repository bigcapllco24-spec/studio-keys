
/* ---------- DAW workspace: playlist of tracks, piano roll / step sequencer, mixer view, song manager ---------- */
const DRUM_ROWS=[[49,'Crash'],[51,'Ride'],[46,'Open hat'],[44,'Pedal hat'],[42,'Closed hat'],[56,'Cowbell'],[50,'High tom'],[47,'Mid tom'],[45,'Low tom'],[37,'Rim'],[39,'Clap'],[38,'Snare'],[36,'Kick']];
const ED={tid:null,grid:0.25,top:84,rowH:13,sel:null,drag:null,paint:null};
let VIEW='playlist';
const SEL=new Set(), FXOPEN=new Set();
const fxCount=t=>Object.keys(t.fx||{}).filter(k=>TFX_DEF[k]&&t.fx[k]!=null&&!(k==='lp'&&t.fx[k]>=20000)&&!(k==='pan'&&!t.fx[k])&&t.fx[k]!==0).length;
const fxLog=(d,v)=>Math.round(d.min*Math.pow(d.max/d.min,v/1000));
const fxPos=(d,x)=>d.log?Math.round(1000*Math.log(x/d.min)/Math.log(d.max/d.min)):Math.round((x-d.min)/(d.max-d.min)*1000);
const fxShow=(k,x)=>{ const d=TFX_DEF[k]; if(d.unit==='Hz') return x>=1000?(x/1000).toFixed(1)+' kHz':x+' Hz'; if(k==='pan') return x===0?'Centre':(x<0?'L ':'R ')+Math.round(Math.abs(x)*100); return Math.round(x*100)+'%'; };
function fxPanel(t){
  const fx=t.fx||{}, on=TFX_ORDER.filter(k=>fx[k]!=null&&!(k==='lp'&&fx[k]>=20000)&&fx[k]!==0||(k==='pan'&&fx.pan));
  const rows=on.map(k=>{ const d=TFX_DEF[k], x=fx[k]; return `<div class="fxrow"><span class="fxn" title="${esc(d.hint)}">${d.name}</span><input type="range" min="0" max="1000" value="${fxPos(d,x)}" data-tfxk="${t.id}:${k}" aria-label="${d.name} for ${esc(t.name)}"><span class="fxv" data-tfxv="${t.id}:${k}">${fxShow(k,x)}</span><button class="lk" type="button" data-tfxrm="${t.id}:${k}" title="Remove ${d.name}">✕</button></div>`; }).join('');
  const add=TFX_ORDER.filter(k=>!on.includes(k)).map(k=>`<option value="${k}">${TFX_DEF[k].name}</option>`).join('');
  return `<div class="tfx" data-fxfor="${t.id}"><div class="tfx-eq"><b>EQ</b>${dialHTML('eq:'+t.id+':lo','Low')}${dialHTML('eq:'+t.id+':mid','Mid')}${dialHTML('eq:'+t.id+':hi','High')}</div>
    <div class="tfx-list">${rows||'<span class="hint">No effects yet. Add one, or use the studio preset for this kind of part.</span>'}</div>
    <div class="tfx-add row"><select class="select inline" data-tfxadd="${t.id}" aria-label="Add an effect to ${esc(t.name)}"><option value="">+ Add effect…</option>${add}</select>
      <button class="btn small" type="button" data-tfxpreset="${t.id}" title="Effects a producer would start with for this part">Studio preset</button>
      <button class="btn small ghost" type="button" data-tfxclear="${t.id}">Clear effects</button></div></div>`;
}
function selBar(){ if(SEL.size<2) return ''; return `<div class="selbar"><b>${SEL.size} tracks selected</b><span class="hint">Ctrl/Cmd+click a track to add or remove it</span><span class="spacer"></span>
  <button class="btn small primary" type="button" data-sel="play">▶ Play these together</button><button class="btn small" type="button" data-sel="mute">Mute</button><button class="btn small" type="button" data-sel="solo">Solo</button><button class="btn small" type="button" data-sel="fx">FX</button><button class="btn small" type="button" data-sel="dup">Duplicate</button><button class="btn small ghost" type="button" data-sel="del">Delete</button><button class="btn small ghost" type="button" data-sel="clear">Clear selection</button></div>`; }
function setPreview(ids){ ensureAudio(); PREVIEW=ids&&ids.size?new Set(ids):null; refreshTrackGains(); if(PREVIEW&&!TR.running) loopPlay(); if(!PREVIEW&&TR.running) loopStop(); renderTracks(); }
function setView(v){ VIEW=v; document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.view===v))); $('#playlist').hidden=v!=='playlist'; $('#mixerView').hidden=v!=='mixer'; if(v==='mixer') renderMixerView(); else drawRolls(); }
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));

/* ----- track list ----- */
let instOpts='';
function instOptions(){ if(!instOpts){ instOpts=CAT_ORDER.concat(['Mine']).map(cat=>{ const l=ORDER.map(id=>INST.get(id)).filter(i=>i.cat===cat); return l.length?`<optgroup label="${cat}">${l.map(i=>`<option value="${i.id}">${esc(i.name)}</option>`).join('')}</optgroup>`:''; }).join(''); } return instOpts; }
function renderTracks(){
  instOpts=''; songUI(); const songFk=songFocusKey(), song=songOn();
  $('#projName').value=PROJ.name; $('#barsSel').value=String(PROJ.bars); $('#keySel').value=PROJ.key?`${PROJ.key.tonic}:${PROJ.key.mode}`:'';
  $('#keyInfo').textContent=PROJ.key?'':`detected ${keyName(projectKey())}`;
  const box=$('#tracks');
  if(!PROJ.tracks.length){ box.innerHTML='<div class="custom-empty big">No tracks yet. Ask the assistant (“Keys, give me a house beat at 124”), hum a melody, press Record and play, or use the + buttons.</div>'; closeEditor(); drawRuler(); renderFaders(); songRender(); return; }
  [...SEL].forEach(id=>{ if(!PROJ.tracks.some(t=>t.id===id)) SEL.delete(id); });
  box.innerHTML=selBar()+PROJ.tracks.map((t,i)=>`<div class="trk${t.id===ED.tid?' sel':''}${SEL.has(t.id)?' picked':''}${trackAudible(t)?'':' quiet'}" data-tid="${t.id}" style="--c:${t.color}">
    <div class="th">
      <div class="th1"><span class="tnum">${i+1}</span><input class="tname" value="${esc(t.name)}" data-tname="${t.id}" aria-label="Track name">
        <button class="ib${PREVIEW&&PREVIEW.has(t.id)?' on':''}" type="button" data-prev="${t.id}" title="Play only this track (Ctrl/Cmd+click to add more)">${PREVIEW&&PREVIEW.has(t.id)?'■':'▶'}</button>
        <button class="ib fxb${fxCount(t)?' on':''}${FXOPEN.has(t.id)?' open':''}" type="button" data-tfx="${t.id}" title="Effects and EQ for this track">FX${fxCount(t)?`<small>${fxCount(t)}</small>`:''}</button>
        <button class="ib ms${t.mute?' on':''}" type="button" data-mute="${t.id}" aria-pressed="${!!t.mute}" title="Mute">M</button>
        <button class="ib ms${t.solo?' on':''}" type="button" data-solo="${t.id}" aria-pressed="${!!t.solo}" title="Solo">S</button></div>
      <div class="th2">${t.kind==='notes'?`<select class="select inline tinst" data-tinst="${t.id}" aria-label="Instrument for ${esc(t.name)}">${instOptions()}</select>`:`<select class="select inline tinst" data-tonotes="${t.id}" aria-label="Turn ${esc(t.name)} into notes"><option value="">♪ Turn into notes…</option><option value="melody">Melody</option><option value="bass">Bassline</option><option value="chords">Chords</option></select>`}
        <input class="tvol" type="range" min="0" max="100" value="${Math.round(t.vol*100)}" data-vol="${t.id}" aria-label="${esc(t.name)} volume" title="Volume"></div>
      <div class="th3"><span class="trole">${ROLE_NAME[t.role]||'Part'} · ${t.kind==='audio'?'audio':t.events.length+' notes'}</span>
        <span class="row" style="gap:4px">${t.kind==='notes'?`<button class="lk ed-l" type="button" data-edit="${t.id}">✎ Edit notes</button>`:''}<button class="lk" type="button" data-dup="${t.id}" title="Duplicate track">Copy</button><button class="lk del-l" type="button" data-tdel="${t.id}">Delete</button></span></div>
    </div>
    ${song?songLaneHTML(t):`<canvas class="troll" data-roll="${t.id}" aria-label="${esc(t.name)} clip" title="${t.kind==='audio'?'Drag to move · Shift+drag to trim the start':'Click to edit notes'}"></canvas>`}
    ${FXOPEN.has(t.id)?fxPanel(t):''}
  </div>`).join('');
  PROJ.tracks.forEach(t=>{ const s=box.querySelector(`[data-tinst="${t.id}"]`); if(s) s.value=t.inst; });
  if(ED.tid && !PROJ.tracks.find(t=>t.id===ED.tid)) closeEditor();
  drawRolls(); drawRuler(); renderFaders(); if(VIEW==='mixer') renderMixerView(); if(ED.tid){ drawEditor(); edPatUI(); }
  songRender(); songRefocus(songFk);
}
function drawRuler(){ if(songOn()){ songDrawRuler(); return; } const cv=$('#ruler'); if(!cv||!cv.clientWidth) return; const {g,w,h}=prepCanvas(cv), L=PROJ.bars*4; g.font='11px '+cssVar('--mono'); for(let b=0;b<=L;b++){ const x=b/L*w; g.fillStyle=b%4===0?cssVar('--muted'):cssVar('--line'); g.fillRect(Math.min(w-1,x),b%4===0?6:14,1,h); if(b%4===0&&b<L){ g.fillStyle=cssVar('--muted'); g.fillText(String(b/4+1),x+4,13); } } }
function drawRolls(){
  const L=PROJ.bars*4, line=cssVar('--line'), mut=cssVar('--muted');
  PROJ.tracks.forEach(t=>{ const cv=document.querySelector(`[data-roll="${t.id}"]`); if(!cv||!cv.clientWidth) return; const {g,w,h}=prepCanvas(cv);
    g.fillStyle=t.color+'14'; g.fillRect(0,0,w,h);
    for(let b=0;b<=L;b++){ g.fillStyle=b%4===0?mut+'66':line; g.fillRect(Math.min(w-1,b/L*w),0,1,h); }
    g.fillStyle=t.color;
    if(t.kind==='audio'){ const buf=AUD.get(t.id); if(!buf){ g.fillStyle=mut; g.font='11px '+cssVar('--mono'); g.fillText('loading audio…',6,h/2); return; }
      const d=buf.getChannelData(0), sr=buf.sampleRate, pxPerSec=w/(L*spb()), x0=(t.start||0)/L*w, off=Math.floor((t.trim||0)*sr), per=Math.max(1,Math.floor(sr/pxPerSec)), secW=(buf.duration-(t.trim||0))*pxPerSec;
      g.fillStyle=t.color+'22'; g.fillRect(x0,2,Math.min(w-x0,secW),h-4); g.fillStyle=t.color;
      for(let x=0;x<Math.min(w-x0,secW);x++){ let m=0; for(let i=off+x*per;i<off+(x+1)*per&&i<d.length;i+=4) m=Math.max(m,Math.abs(d[i])); g.fillRect(x0+x,h/2-m*h*0.45,1,Math.max(1,m*h*0.9)); }
      g.fillStyle=cssVar('--ink'); g.fillRect(x0,2,2,h-4); return; }
    if(!t.events.length){ g.fillStyle=mut; g.font='11px '+cssVar('--body'); g.fillText('Empty · click to add notes',8,h/2+4); return; }
    const ns=t.events.map(e=>e.n), lo=Math.min(...ns), hi=Math.max(...ns), rngN=Math.max(6,hi-lo);
    t.events.forEach(e=>{ const x=mod(e.b,L)/L*w, y=h-5-((e.n-lo)/rngN)*(h-12); g.globalAlpha=0.45+0.55*e.v; g.fillRect(x,y-2,Math.max(2,e.d/L*w-1),4); }); g.globalAlpha=1; });
}
$('#tracks').addEventListener('change',e=>{ if(e.target.closest('[data-tfxk]')){ saveProject(); const b=document.querySelector(`[data-tfx="${e.target.closest('[data-tfxk]').dataset.tfxk.split(':')[0]}"]`); return; }
  const ad=e.target.closest('[data-tfxadd]'); if(ad){ const t=PROJ.tracks.find(x=>x.id===ad.dataset.tfxadd), k=ad.value; if(t&&k){ t.fx=t.fx||{}; t.fx[k]=TFX_DEF[k].def; ensureAudio(); refreshTrackGains(); saveProject(); renderTracks(); } return; } const s=e.target.closest('[data-tinst]'); if(s){ const t=PROJ.tracks.find(x=>x.id===s.dataset.tinst); const I=INST.get(s.value); if(I.set) loadSet(I.set,loadOpts(I.set)).catch(()=>{}); if(t.name===(INST.get(t.inst)||{}).name) t.name=I.name; t.inst=s.value; saveProject(); renderTracks(); } });
$('#tracks').addEventListener('input',e=>{ const fk=e.target.closest('[data-tfxk]'); if(fk){ const [id,k]=fk.dataset.tfxk.split(':'), t=PROJ.tracks.find(x=>x.id===id), d=TFX_DEF[k]; if(!t) return; t.fx=t.fx||{};
    const v=+fk.value; t.fx[k]=d.log?fxLog(d,v):Math.round((d.min+(d.max-d.min)*v/1000)*100)/100; if(k==='pan'&&Math.abs(t.fx.pan)<0.04) t.fx.pan=0;
    const lbl=document.querySelector(`[data-tfxv="${CSS.escape(fk.dataset.tfxk)}"]`); if(lbl) lbl.textContent=fxShow(k,t.fx[k]); ensureAudio(); refreshTrackGains(); return; } const n=e.target.closest('[data-tname]'); if(n){ const t=PROJ.tracks.find(x=>x.id===n.dataset.tname); t.name=n.value.slice(0,40); saveProject(); if(ED.tid===t.id) $('#edTitle').textContent=t.name; } });
$('#tracks').addEventListener('click',e=>{ if(e.target.closest('[data-mute],[data-solo]')&&!(SEL.size>1&&SEL.has((e.target.closest('[data-mute],[data-solo]').dataset.mute||e.target.closest('[data-mute],[data-solo]').dataset.solo)))) return;
  const d=e.target.closest('[data-tdel]'); if(d){ if(d.dataset.armed){ const t=removeTrack(d.dataset.tdel); if(t) toast(`Deleted “${t.name}”`); } else { d.dataset.armed='1'; d.textContent='Confirm delete'; setTimeout(()=>{ if(d.isConnected){ delete d.dataset.armed; d.textContent='Delete'; } },3000); } return; }
  const p=e.target.closest('[data-prev]'); if(p){ togglePreview(p.dataset.prev,e.ctrlKey||e.metaKey); return; }
  const fb=e.target.closest('[data-tfx]'); if(fb){ const id=fb.dataset.tfx; FXOPEN.has(id)?FXOPEN.delete(id):FXOPEN.add(id); renderTracks(); return; }
  const rm=e.target.closest('[data-tfxrm]'); if(rm){ const [id,k]=rm.dataset.tfxrm.split(':'); const t=PROJ.tracks.find(x=>x.id===id); if(t&&t.fx){ delete t.fx[k]; refreshTrackGains(); saveProject(); renderTracks(); } return; }
  const pr=e.target.closest('[data-tfxpreset]'); if(pr){ const t=PROJ.tracks.find(x=>x.id===pr.dataset.tfxpreset); if(t){ t.fx=roleFx(t.role,PROJ.style); refreshTrackGains(); saveProject(); renderTracks(); toast(`Studio effects for ${t.name}`); } return; }
  const cl=e.target.closest('[data-tfxclear]'); if(cl){ const t=PROJ.tracks.find(x=>x.id===cl.dataset.tfxclear); if(t){ t.fx={}; refreshTrackGains(); saveProject(); renderTracks(); } return; }
  const sb=e.target.closest('[data-sel]'); if(sb){ selAction(sb.dataset.sel,sb); return; }
  const ms=e.target.closest('[data-mute],[data-solo]'); if(ms&&SEL.size>1){ const id=ms.dataset.mute||ms.dataset.solo, f=ms.dataset.mute?'mute':'solo'; if(SEL.has(id)){ e.stopPropagation(); const t0=PROJ.tracks.find(x=>x.id===id), v=!t0[f]; PROJ.tracks.forEach(t=>{ if(SEL.has(t.id)) t[f]=v; }); refreshTrackGains(); saveProject(); renderTracks(); return; } }
  const head=e.target.closest('.th'); if(head&&!e.target.closest('input,select,button,textarea')){ const id=head.closest('.trk').dataset.tid; if(e.ctrlKey||e.metaKey){ SEL.has(id)?SEL.delete(id):SEL.add(id); if(SEL.size===1&&!SEL.has(id)){} } else { SEL.clear(); SEL.add(id); } renderTracks(); return; }
  const du=e.target.closest('[data-dup]'); if(du){ duplicateTrack(du.dataset.dup); return; }
  const ed=e.target.closest('[data-edit]'); if(ed){ openEditor(ed.dataset.edit); return; }
  const r=e.target.closest('.troll'); if(r){ const t=PROJ.tracks.find(x=>x.id===r.dataset.roll); if(t&&t.kind==='notes') openEditor(t.id); }
});
function selAction(a,btn){
  const ids=PROJ.tracks.filter(t=>SEL.has(t.id)).map(t=>t.id); if(!ids.length) return;
  if(a==='play'){ setPreview(new Set(ids)); return; }
  if(a==='mute'||a==='solo'){ const v=!PROJ.tracks.find(t=>t.id===ids[0])[a]; PROJ.tracks.forEach(t=>{ if(SEL.has(t.id)) t[a]=v; }); refreshTrackGains(); saveProject(); renderTracks(); return; }
  if(a==='fx'){ const all=ids.every(id=>FXOPEN.has(id)); ids.forEach(id=>all?FXOPEN.delete(id):FXOPEN.add(id)); renderTracks(); return; }
  if(a==='dup'){ ids.forEach(id=>duplicateTrack(id)); return; }
  if(a==='del'){ if(!btn.dataset.armed){ btn.dataset.armed='1'; btn.textContent=`Confirm: delete ${ids.length}`; setTimeout(()=>{ if(btn.isConnected){ delete btn.dataset.armed; btn.textContent='Delete'; } },3000); return; } ids.forEach(id=>removeTrack(id)); SEL.clear(); toast(`Deleted ${ids.length} tracks`); renderTracks(); return; }
  if(a==='clear'){ SEL.clear(); renderTracks(); }
}
function duplicateTrack(id){ const t=PROJ.tracks.find(x=>x.id===id); if(!t) return; const c=makeTrack(Object.assign(serialize(t),{id:undefined,name:t.name+' copy',solo:false})); c.id='t'+Date.now().toString(36)+Math.floor(Math.random()*1e4); c.color=TRACK_COLORS[PROJ.tracks.length%TRACK_COLORS.length]; songCopyParts(t.id,c.id);
  if(t.kind==='audio'&&AUD.has(t.id)){ AUD.set(c.id,AUD.get(t.id)); const d=AUD.get(t.id).getChannelData(0); IDB.put('aud:'+c.id,{sr:AUD.get(t.id).sampleRate,data:new Float32Array(d)},'audio').catch(()=>{}); }
  PROJ.tracks.splice(PROJ.tracks.indexOf(t)+1,0,c); saveProject(); renderTracks(); toast(`Duplicated “${t.name}”`); }
function togglePreview(id,add){
  const cur=new Set(PREVIEW||[]);
  if(add){ cur.has(id)?cur.delete(id):cur.add(id); setPreview(cur); return; }
  if(SEL.size>1&&SEL.has(id)){ const same=PREVIEW&&PREVIEW.size===SEL.size&&[...SEL].every(x=>PREVIEW.has(x)); setPreview(same?null:SEL); return; }
  setPreview(PREVIEW&&PREVIEW.size===1&&PREVIEW.has(id)?null:new Set([id]));
}

/* ----- editor: piano roll for notes, step sequencer for drums, velocity lane, selection, copy/paste ----- */
function edTrack(){ const t=PROJ.tracks.find(x=>x.id===ED.tid); if(!t||!ED.pat||ED.pat==='A'||!(t.patterns&&t.patterns[ED.pat])) return t;
  const P=t.patterns[ED.pat], w=Object.create(t); Object.defineProperty(w,'events',{get(){ return P.events; },set(v){ P.events=v; }}); return w; }
function isDrumTrack(t){ return t && (t.role==='drums' || (INST.get(t.inst)||{}).drums); }
ED.sel=new Set(); ED.mode=store.get('edMode','draw'); ED.velH=58; ED.clip=null;
function setEdMode(m){ ED.mode=m; store.set('edMode',m); document.querySelectorAll('#edMode [data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m))); edHint(); }
function edHint(){ const t=edTrack(); if(!t) return; $('#edHint').textContent=isDrumTrack(t)
  ?(ED.mode==='draw'?'Click or drag across steps to add or remove hits · Shift for soft hits · Drag in the bottom lane to set how hard each hit is (drag a selected bar to move all selected, Alt sets them equal)':'Drag a box to select hits · Drag them to move · Ctrl+C / Ctrl+V to copy · Delete removes · Bottom lane sets how hard the selected hits are')
  :(ED.mode==='draw'?'Click to add a note · Drag notes to move, right edge to resize · Alt+drag copies · Right-click deletes · Bottom lane sets loudness: drag a selected bar to move all selected, Alt sets them equal':'Drag a box to select · Shift+click adds to the selection · Drag to move · Arrows nudge · Ctrl+C / Ctrl+V / Ctrl+D · Delete removes · Bottom lane sets the loudness of the selected notes'); }
function edGeomRows(){ return clamp(Math.floor(edFitH(0)/ED.rowH),16,36); }
function openEditor(id,o={}){ const t=PROJ.tracks.find(x=>x.id===id); if(!t||t.kind!=='notes') return; if(ED.tid!==id) ED.sel=new Set(); ED.tid=id;
  if(songOn()){ const s=(o.sid&&songFind(o.sid))||songSel()||(songAt(SONG.cursor)||{}).section, p=s&&s.parts[id]; ED.sid=s?s.id:null; ED.pat=o.pat||(p&&p.on&&p.variant)||'A'; } else { ED.sid=null; ED.pat=o.pat||'A'; }
  if(ED.pat!=='A'&&!(t.patterns&&t.patterns[ED.pat])) ED.pat='A'; edPatUI();
  if(!isDrumTrack(t) && t.events.length){ const ns=t.events.map(e=>e.n).sort((a,b)=>a-b); ED.top=clamp(Math.max(ns[ns.length-1]+4,ns[0]+edGeomRows()-6),40,120); } else if(!isDrumTrack(t)) ED.top=t.role==='bass'?60:84;
  $('#editor').hidden=false; $('#edTitle').textContent=t.name; edHint(); setEdMode(ED.mode);
  document.querySelectorAll('.trk').forEach(r=>r.classList.toggle('sel',r.dataset.tid===id)); drawEditor(); $('#editor').scrollIntoView({behavior:'smooth',block:'nearest'}); }
/* give the keyboard to the note editor (e.g. after a double-click on a song part), so Delete / Ctrl+D act on its notes, not on the song's sections (UX-7) */
function edFocus(){ const cv=$('#edCanvas'); if(cv&&!$('#editor').hidden&&document.activeElement!==cv) cv.focus({preventScroll:true}); }
function closeEditor(){ ED.tid=null; ED.sel=new Set(); ED.pat='A'; ED.sid=null; $('#editor').hidden=true; document.querySelectorAll('.trk.sel').forEach(r=>r.classList.remove('sel')); }
$('#edClose').onclick=closeEditor;
/* patterns: which version of this track's notes the section plays (A is the main one; B, C… belong to some sections only) */
function edPatUI(){ const box=$('#edPat'); if(!box) return; const t=PROJ.tracks.find(x=>x.id===ED.tid), show=!!t&&t.kind==='notes'&&(songOn()||songLetters(t).length>1); box.hidden=!show; if(!show) return;
  const letters=songLetters(t); if(!letters.includes(ED.pat)) ED.pat='A'; const cur=ED.pat||'A', s=songOn()&&ED.sid?songFind(ED.sid):null;
  const where=v=>songPlaysIn(t,v).map(x=>x.name), uc=where(cur);
  const line=uc.length>1?`Pattern ${cur} plays in ${uc.join(', ')}: editing ${cur} changes all of them`:uc.length===1?`Pattern ${cur} plays only in ${uc[0]}`:`Pattern ${cur} isn’t used in any section yet`;
  const others=letters.filter(v=>v!==cur).map(v=>{ const w=where(v); return `Pattern ${v} plays in ${w.length?w.join(', '):'no section'}`; }).join(' · ');
  box.innerHTML=`<span class="hint">${s?`Pattern for <b>${esc(s.name)}</b>`:'Pattern'}</span><span class="seg" role="group" aria-label="Pattern">${letters.map(v=>`<button type="button" data-pat="${v}" aria-pressed="${v===cur}" title="${s?`Use pattern ${v} in ${esc(s.name)}`:`Show pattern ${v}`}">${v}</button>`).join('')}<button type="button" data-pat="+" title="A new empty pattern${s?' for '+esc(s.name):''}">+ New</button></span>
    <span class="ed-plays">${esc(line)}${others?' · '+esc(others):''}</span>${s&&uc.length>1&&uc.includes(s.name)?`<button class="btn small" type="button" data-pat="unique" title="Give ${esc(s.name)} its own copy of pattern ${cur}, so you can change it without touching the other sections">Make unique for ${esc(s.name)}</button>`:''}`; }
$('#edPat').addEventListener('click',e=>{ const b=e.target.closest('[data-pat]'); if(!b) return; const t=PROJ.tracks.find(x=>x.id===ED.tid); if(!t) return; const v=b.dataset.pat, s=songOn()&&ED.sid?songFind(ED.sid):null;
  if(v==='unique'){ if(!s) return; const L=songMakeUnique(s.id,t.id); if(L){ ED.pat=L; ED.sel=new Set(); } }
  else if(v==='+'){ const L=songNewPattern(s?s.id:null,t.id); if(L){ ED.pat=L; ED.sel=new Set(); toast(`New empty pattern ${L}${s?' for '+s.name:''}. Draw the notes.`); } }
  else { ED.pat=v; ED.sel=new Set(); if(s){ const p=s.parts[t.id]||{}; if(!p.on||(p.variant||'A')!==v){ songSetPart(s.id,t.id,{on:true,variant:v}); songFlash({parts:[[s.id,t.id]]},`${s.name} now plays ${t.name} pattern ${v}`); } } }
  drawEditor(); edPatUI(); });
document.querySelectorAll('#edMode [data-mode]').forEach(b=>b.addEventListener('click',()=>setEdMode(b.dataset.mode)));
$('#edGrid').addEventListener('change',e=>{ ED.grid=+e.target.value; drawEditor(); });
const edTargets=t=>ED.sel.size?t.events.filter(e=>ED.sel.has(e)):t.events;
$('#edQuant').onclick=()=>{ const t=edTrack(); if(!t) return; const q=ED.grid; edTargets(t).forEach(e=>{ e.b=Math.round(e.b/q)*q; e.d=Math.max(q,Math.round(e.d/q)*q); delete e.cyc; }); edChanged(); toast(ED.sel.size?'Selected notes quantized':'Notes quantized to the grid'); };
$('#edUp').onclick=()=>edShift(1); $('#edDown').onclick=()=>edShift(-1);
function edShift(s){ const t=edTrack(); if(!t||isDrumTrack(t)) return; edTargets(t).forEach(e=>e.n+=s); if(!ED.sel.size) ED.top+=s; edChanged(); }
$('#edClear').onclick=()=>{ const t=edTrack(); if(!t) return; const b=$('#edClear'); if(!b.dataset.armed){ b.dataset.armed='1'; b.textContent='Confirm clear'; setTimeout(()=>{ delete b.dataset.armed; b.textContent='Clear notes'; },3000); return; } delete b.dataset.armed; b.textContent='Clear notes'; t.events=[]; ED.sel=new Set(); edChanged(); };
function edChanged(){ if(typeof undoBoundary==='function'&&!ED.oneStep) undoBoundary(); ED.oneStep=false; const t=edTrack(), real=PROJ.tracks.find(x=>x.id===ED.tid); if(real) real.gen=false; if(t){ t.events.forEach(e=>{ if(e.cyc!==undefined && !TR.running) delete e.cyc; }); } saveProject(); drawEditor(); drawRolls(); const r=document.querySelector(`.trk[data-tid="${ED.tid}"] .trole`); if(r&&t) r.textContent=`${ROLE_NAME[t.role]||'Part'} · ${t.events.length} notes`; }
function drumRows(t){ const rows=DRUM_ROWS.slice(); t.events.forEach(e=>{ if(!rows.some(r=>r[0]===e.n)) rows.unshift([e.n,DRUM_LABEL[drumPiece(e.n)]+' '+noteName(e.n)]); }); return rows; }
/* height the grid may use so the velocity lane always shows inside the editor box (UX-2) */
function edFitH(W){ const wrap=$('#edWrap'), mh=parseFloat(getComputedStyle(wrap).maxHeight)||480; return mh-2-ED.velH-8-(W>wrap.clientWidth+1?14:0); }
function edGeom(){ const t=edTrack(), L=PROJ.bars*4, K=78, wrap=$('#edWrap'), vh=ED.velH;
  if(isDrumTrack(t)){ const rows=drumRows(t), steps=L*4, cw=Math.max(16,(wrap.clientWidth-K-2)/steps), W=K+steps*cw, rh=clamp(Math.floor(edFitH(W)/rows.length),16,24), gh=rows.length*rh; return {drum:true,rows,steps,cw,rh,K,L,W,gh,H:gh+vh+8,bw:cw*4}; }
  const rh=ED.rowH, W=Math.max(wrap.clientWidth-2,400), rows=clamp(Math.floor(edFitH(W)/rh),16,36), gh=rows*rh; return {drum:false,rows,rh,K,L,W,gh,H:gh+vh+8,bw:(W-K)/L}; }
function evRect(t,G,e){ if(G.drum){ const r=G.rows.findIndex(x=>x[0]===e.n), s=Math.round(e.b*4); if(r<0||s>=G.steps) return null; return {x:G.K+s*G.cw+2,y:r*G.rh+3,w:G.cw-4,h:G.rh-6}; }
  const r=ED.top-Math.round(e.n); if(r<0||r>=G.rows) return null; return {x:G.K+e.b*G.bw,y:r*G.rh+1,w:Math.max(4,e.d*G.bw-1),h:G.rh-2}; }
function drawEditor(){
  const t=edTrack(); if(!t) return; const G=edGeom(), cv=$('#edCanvas'), dpr=devicePixelRatio||1;
  cv.style.width=G.W+'px'; cv.style.height=G.H+'px'; cv.width=Math.round(G.W*dpr); cv.height=Math.round(G.H*dpr);
  const g=cv.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0); g.clearRect(0,0,G.W,G.H);
  const line=cssVar('--line'), mut=cssVar('--muted'), ink=cssVar('--ink'); g.font='11px '+cssVar('--mono');
  if(G.drum){
    G.rows.forEach(([n,label],r)=>{ const y=r*G.rh; g.fillStyle=r%2?TC.t2:TC.t3; g.fillRect(0,y,G.W,G.rh); g.fillStyle=ink; g.fillText(label,8,y+G.rh/2+4); });
    for(let s=0;s<=G.steps;s++){ const x=G.K+s*G.cw; g.fillStyle=s%16===0?mut:s%4===0?TC.t7:line; g.fillRect(x,0,1,G.gh); }
    for(let s=0;s<G.steps;s+=4) if((s/4)%2===1){ g.fillStyle='rgba(255,255,255,.025)'; g.fillRect(G.K+s*G.cw,0,G.cw*4,G.gh); }
  } else {
    for(let r=0;r<G.rows;r++){ const n=ED.top-r, y=r*G.rh, blk=isBlack(n); g.fillStyle=blk?TC.t1:TC.t3; g.fillRect(G.K,y,G.W-G.K,G.rh); g.fillStyle=blk?TC.t5:'#efe7e2'; g.fillRect(0,y,G.K-30,G.rh-1);
      if(PROJ.key&&SCALES[PROJ.key.mode].includes(mod(n-PROJ.key.tonic,12))){ g.fillStyle='rgba(255,255,255,.035)'; g.fillRect(G.K,y,G.W-G.K,G.rh); }
      if(n%12===0){ g.fillStyle=mut; g.fillText(noteName(n),G.K-28,y+G.rh-2); g.fillStyle=line; g.fillRect(G.K,y+G.rh-1,G.W,1); } }
    const q=ED.grid; for(let b=0;b<=G.L+1e-9;b+=q){ const x=G.K+b*G.bw; const bar=Math.abs(b%4)<1e-6, beat=Math.abs(b%1)<1e-6; g.fillStyle=bar?mut:beat?TC.t7:'rgba(255,255,255,.05)'; g.fillRect(x,0,1,G.gh); }
    const above=t.events.filter(e=>Math.round(e.n)>ED.top).length, below=t.events.filter(e=>Math.round(e.n)<=ED.top-G.rows).length;
    g.fillStyle=cssVar('--accent'); if(above) g.fillText(`▲ ${above} higher (scroll)`,G.W-130,12); if(below) g.fillText(`▼ ${below} lower (scroll)`,G.W-130,G.gh-4);
  }
  t.events.forEach(e=>{ const R=evRect(t,G,e); if(!R) return; const on=ED.sel.has(e);
    g.fillStyle=t.color; g.globalAlpha=0.45+0.55*e.v; g.fillRect(R.x,R.y,R.w,R.h); g.globalAlpha=1;
    if(on){ g.strokeStyle=ink; g.lineWidth=1.5; g.strokeRect(R.x+0.5,R.y+0.5,R.w-1,R.h-1); }
    if(!G.drum){ g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(R.x+R.w-3,R.y+1,2,R.h-2); } });
  /* velocity lane */
  const vy=G.gh+8, vh=ED.velH; g.fillStyle=TC.t1; g.fillRect(0,vy,G.W,vh); g.fillStyle=mut; g.fillText('Velocity',8,vy+14);
  g.fillStyle=line; g.fillRect(G.K,vy+vh/2,G.W-G.K,1);
  t.events.forEach(e=>{ const x=G.drum?G.K+Math.round(e.b*4)*G.cw+G.cw/2:G.K+e.b*G.bw+1, hh=Math.max(2,e.v*(vh-6)); g.fillStyle=ED.sel.has(e)?ink:t.color; g.globalAlpha=ED.sel.size&&!ED.sel.has(e)?0.45:1; g.fillRect(x-1.5,vy+vh-hh,3,hh); g.fillRect(x-3,vy+vh-hh,7,2); g.globalAlpha=1; });
  if(ED.box){ const b=ED.box; g.strokeStyle=cssVar('--accent'); g.setLineDash([4,3]); g.strokeRect(Math.min(b.x0,b.x1)+0.5,Math.min(b.y0,b.y1)+0.5,Math.abs(b.x1-b.x0),Math.abs(b.y1-b.y0)); g.setLineDash([]); g.fillStyle='rgba(255,255,255,.07)'; g.fillRect(Math.min(b.x0,b.x1),Math.min(b.y0,b.y1),Math.abs(b.x1-b.x0),Math.abs(b.y1-b.y0)); }
}
function previewNote(t,n){ const c=ensureAudio(); if(!c) return; const I=INST.get(t.inst); if(!I) return; try{ const v=I.play(c,trackStrip(t).inp,n,0.8,c.currentTime); if(v&&!v.oneShot) v.release(c.currentTime+0.25); }catch(e){} }
function edCopy(){ const t=edTrack(); if(!t||!ED.sel.size) return false; const ev=[...ED.sel], b0=Math.min(...ev.map(e=>e.b)), end=Math.max(...ev.map(e=>e.b+e.d));
  ED.clip={tid:t.id,notes:ev.map(e=>({b:e.b-b0,d:e.d,n:e.n,v:e.v})),span:Math.max(ED.grid,Math.ceil((end-b0)/1-1e-6)*1),at:b0}; return true; }
function edPaste(at){ const t=edTrack(); if(!t||!ED.clip) return; let L=PROJ.bars*4; let base=at!=null?at:ED.clip.at+ED.clip.span; if(base>=L){ if(PROJ.bars<16){ toast('No room after the end of the song, so I doubled its length first'); const oldL=L; undoBoundary(); setBars(PROJ.bars*2); ED.oneStep=true; /* the longer loop and the pasted notes are one Undo step (UX-7) */ L=PROJ.bars*4; t.events=t.events.filter(e=>e.b<oldL); } else { toast('The song is already 16 bars long. Move the playhead or select less.'); return; } } ED.clip.at=base;
  const add=ED.clip.notes.map(x=>({b:base+x.b,d:x.d,n:x.n,v:x.v})).filter(e=>e.b<L); t.events.push(...add); ED.sel=new Set(add); edChanged(); }
(function(){
  const cv=$('#edCanvas');
  const pos=e=>{ const r=cv.getBoundingClientRect(); return {x:e.clientX-r.left,y:e.clientY-r.top}; };
  const snap=b=>Math.floor(b/ED.grid+1e-6)*ED.grid;
  const hit=(t,G,p)=>{ for(let i=t.events.length-1;i>=0;i--){ const e=t.events[i], R=evRect(t,G,e); if(!R) continue; if(p.y>=R.y-1&&p.y<=R.y+R.h+1&&p.x>=R.x-1&&p.x<=R.x+R.w+1) return {e,edge:!G.drum&&p.x>R.x+R.w-7}; } return null; };
  const velHit=(t,G,p)=>{ let best=null,bd=9; t.events.forEach(e=>{ const x=G.drum?G.K+Math.round(e.b*4)*G.cw+G.cw/2:G.K+e.b*G.bw+1, d=Math.abs(x-p.x); if(d<bd&&(!ED.sel.size||ED.sel.has(e)||!best)){ bd=d; best=e; } }); return best; };
  /* velocity: a selected note's bar moves every selected note together, keeping their differences (Ableton); Alt sets them all to the same value; an unselected bar changes just that note (UX-2) */
  const setVel=(t,G,p,e)=>{ const vy=G.gh+8, v=clamp(1-(p.y-vy-3)/(ED.velH-6),0.05,1), D=ED.drag, r=x=>Math.round(x*100)/100;
    if(D&&D.group){ const dv=v-D.orig.get(D.lead); D.group.forEach(x=>x.v=r(D.alt?v:clamp(D.orig.get(x)+dv,0.05,1))); } else e.v=r(v); };
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('pointerdown',e=>{
    const t=edTrack(); if(!t) return; const G=edGeom(), p=pos(e); e.preventDefault(); ensureAudio(); edFocus();
    if(p.y>G.gh+4){ const v=velHit(t,G,p); if(v){ const grp=ED.sel.has(v)&&ED.sel.size>1?[...ED.sel]:null; ED.drag={mode:'vel',group:grp,lead:v,alt:e.altKey,orig:new Map((grp||[v]).map(x=>[x,x.v]))}; setVel(t,G,p,v); drawEditor(); try{ cv.setPointerCapture(e.pointerId); }catch(_){} } return; }
    if(p.x<G.K){ const n=G.drum?(G.rows[Math.floor(p.y/G.rh)]||[])[0]:ED.top-Math.floor(p.y/G.rh); if(n!=null) previewNote(t,n); return; }
    const h=hit(t,G,p);
    if(e.button===2){ if(h){ const del=ED.sel.has(h.e)?[...ED.sel]:[h.e]; t.events=t.events.filter(x=>!del.includes(x)); ED.sel=new Set(); edChanged(); } return; }
    if(G.drum&&ED.mode==='draw'&&!h||G.drum&&ED.mode==='draw'&&h&&!e.altKey&&!ED.sel.has(h.e)){
      const r=Math.floor(p.y/G.rh), row=G.rows[r]; if(!row) return; const s=Math.floor((p.x-G.K)/G.cw); if(s<0||s>=G.steps) return;
      const has=t.events.some(x=>x.n===row[0]&&Math.round(x.b*4)===s); ED.sel=new Set();
      ED.paint={on:!has,soft:e.shiftKey,row:row[0]}; paintStep(t,row[0],s,ED.paint); try{ cv.setPointerCapture(e.pointerId); }catch(_){} return; }
    if(h){
      if(e.shiftKey&&ED.mode==='select'){ ED.sel.has(h.e)?ED.sel.delete(h.e):ED.sel.add(h.e); drawEditor(); return; }
      if(!ED.sel.has(h.e)) ED.sel=new Set([h.e]);
      if(e.altKey){ const copies=[...ED.sel].map(x=>Object.assign({},x)); delete copies.cyc; t.events.push(...copies); ED.sel=new Set(copies); }
      const group=[...ED.sel], orig=new Map(group.map(x=>[x,{b:x.b,n:x.n,d:x.d}])), lead=ED.sel.has(h.e)?h.e:group[0];
      ED.drag={mode:h.edge?'resize':'move',lead,group,orig,x0:p.x,y0:p.y,moved:false}; if(!G.drum) previewNote(t,lead.n);
    } else if(ED.mode==='select'||e.shiftKey&&!G.drum){
      if(!e.shiftKey) ED.sel=new Set(); ED.box={x0:p.x,y0:p.y,x1:p.x,y1:p.y,base:new Set(ED.sel)};
    } else {
      const b=clamp(snap((p.x-G.K)/G.bw),0,G.L-ED.grid), n=ED.top-Math.floor(p.y/G.rh), ne={b,d:Math.max(ED.grid,0.25),n,v:0.8}; t.events.push(ne); ED.sel=new Set([ne]);
      ED.drag={mode:'resize',lead:ne,group:[ne],orig:new Map([[ne,{b,n,d:ne.d}]]),x0:p.x,y0:p.y,moved:true}; previewNote(t,n);
    }
    try{ cv.setPointerCapture(e.pointerId); }catch(_){} drawEditor();
  });
  cv.addEventListener('pointermove',e=>{
    const t=edTrack(); if(!t) return; const G=edGeom(), p=pos(e);
    if(ED.paint){ const r=Math.floor(p.y/G.rh), row=G.rows[r], s=Math.floor((p.x-G.K)/G.cw); if(row&&s>=0&&s<G.steps&&p.y<G.gh) paintStep(t,row[0],s,ED.paint); return; }
    const D=ED.drag;
    if(ED.box){ const B=ED.box; B.x1=p.x; B.y1=Math.min(p.y,G.gh); const x0=Math.min(B.x0,B.x1), x1=Math.max(B.x0,B.x1), y0=Math.min(B.y0,B.y1), y1=Math.max(B.y0,B.y1);
      ED.sel=new Set(B.base); t.events.forEach(ev=>{ const R=evRect(t,G,ev); if(R&&R.x<x1&&R.x+R.w>x0&&R.y<y1&&R.y+R.h>y0) ED.sel.add(ev); }); drawEditor(); return; }
    if(!D){ if(p.y>G.gh+4){ cv.style.cursor='ns-resize'; return; } const h=hit(t,G,p); cv.style.cursor=h?(h.edge?'ew-resize':'grab'):(ED.mode==='select'?'default':'crosshair'); return; }
    if(D.mode==='vel'){ const v=D.group?D.lead:velHit(t,G,p); if(v) setVel(t,G,p,v); drawEditor(); return; }
    const o=D.orig.get(D.lead);
    if(D.mode==='move'){
      const db=Math.round(((p.x-D.x0)/G.bw)/ED.grid)*ED.grid; let dn=0;
      if(G.drum){ const r0=G.rows.findIndex(x=>x[0]===o.n), r1=clamp(r0+Math.round((p.y-D.y0)/G.rh),0,G.rows.length-1); dn=r1-r0; }
      else dn=-Math.round((p.y-D.y0)/G.rh);
      const minB=Math.min(...D.group.map(x=>D.orig.get(x).b)), maxE=Math.max(...D.group.map(x=>D.orig.get(x).b+(G.drum?0.25:D.orig.get(x).d)));
      const dB=clamp(db,-minB,G.L-maxE);
      D.group.forEach(x=>{ const O=D.orig.get(x); x.b=Math.round((O.b+dB)*1000)/1000;
        if(G.drum){ const r0=G.rows.findIndex(y=>y[0]===O.n); x.n=G.rows[clamp(r0+dn,0,G.rows.length-1)][0]; } else x.n=O.n+dn; });
      if(!G.drum&&dn!==D.lastDn){ D.lastDn=dn; previewNote(t,D.lead.n); } if(db||dn) D.moved=true;
    } else {
      const end=Math.max(o.b+ED.grid,Math.ceil(((p.x-G.K)/G.bw)/ED.grid-1e-6)*ED.grid), dd=Math.min(end,G.L)-o.b-o.d;
      D.group.forEach(x=>{ const O=D.orig.get(x); x.d=clamp(O.d+dd,ED.grid,G.L-x.b); }); D.moved=true;
    }
    drawEditor();
  });
  const up=()=>{ if(ED.box){ ED.box=null; drawEditor(); return; } if(ED.drag||ED.paint){ const ch=ED.paint||ED.drag.moved||ED.drag.mode==='vel'; ED.drag=null; ED.paint=null; if(ch) edChanged(); else drawEditor(); } };
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
  cv.addEventListener('dblclick',e=>{ const t=edTrack(); if(!t) return; const G=edGeom(); if(G.drum) return; const h=hit(t,G,pos(e)); if(h){ t.events.splice(t.events.indexOf(h.e),1); ED.sel.delete(h.e); edChanged(); } });
  cv.addEventListener('wheel',e=>{ const t=edTrack(); if(!t||isDrumTrack(t)) return; e.preventDefault(); ED.top=clamp(ED.top+(e.deltaY>0?-2:2),40,127); drawEditor(); },{passive:false});
  document.addEventListener('keydown',e=>{
    if(!ED.tid||$('#editor').hidden) return; const tg=e.target; if(tg&&/INPUT|SELECT|TEXTAREA/.test(tg.tagName)) return; const t=edTrack(); if(!t) return;
    const mod_=e.ctrlKey||e.metaKey, k=e.key.toLowerCase();
    if(e.key===' '&&!mod_&&tg===cv){ e.preventDefault(); if(!e.repeat){ ensureAudio(); if(TR.running) loopStop(); else loopPlay(); } return; } /* the editor has the keyboard: Space plays or stops, as in the song area */
    if(mod_&&k==='a'){ ED.sel=new Set(t.events); drawEditor(); e.preventDefault(); return; }
    if(mod_&&k==='c'){ if(edCopy()){ toast(`Copied ${ED.sel.size} note${ED.sel.size>1?'s':''}`); e.preventDefault(); } return; }
    if(mod_&&k==='x'){ if(edCopy()){ t.events=t.events.filter(x=>!ED.sel.has(x)); ED.sel=new Set(); edChanged(); e.preventDefault(); } return; }
    if(mod_&&k==='v'){ if(ED.clip){ edPaste(); e.preventDefault(); } return; }
    if(mod_&&k==='d'){ if(edCopy()){ edPaste(); e.preventDefault(); } return; }
    if(!mod_&&k==='b'){ setEdMode(ED.mode==='draw'?'select':'draw'); e.preventDefault(); return; }
    if(e.key==='Escape'){ ED.sel=new Set(); drawEditor(); return; }
    if(!ED.sel.size) return;
    if(e.key==='Delete'||e.key==='Backspace'){ t.events=t.events.filter(x=>!ED.sel.has(x)); ED.sel=new Set(); edChanged(); e.preventDefault(); return; }
    const L=PROJ.bars*4, sel=[...ED.sel];
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){ const d=(e.key==='ArrowLeft'?-1:1)*ED.grid; if(sel.every(x=>x.b+d>=0&&x.b+d<L)) sel.forEach(x=>x.b=Math.round((x.b+d)*1000)/1000); edChanged(); e.preventDefault(); }
    if((e.key==='ArrowUp'||e.key==='ArrowDown')&&!isDrumTrack(t)){ const d=(e.key==='ArrowUp'?1:-1)*(e.shiftKey?12:1); sel.forEach(x=>x.n+=d); previewNote(t,sel[0].n); edChanged(); e.preventDefault(); }
  });
})();
function paintStep(t,n,s,P){ const i=t.events.findIndex(x=>x.n===n&&Math.round(x.b*4)===s);
  if(P.on&&i<0){ t.events.push({b:s/4,d:0.25,n,v:P.soft?0.55:0.92}); previewNote(t,n); } else if(!P.on&&i>=0) t.events.splice(i,1); drawEditor(); }

/* ----- mixer view ----- */
function renderMixerView(){
  const ch=[['keys','Keys (live)',zoneInst('keys').name,TC.accent],['pads','Pads (live)',zoneInst('pads').name,TC.signal],...PROJ.tracks.map(t=>[t.id,t.name,t.kind==='audio'?'Recorded audio':(INST.get(t.inst)||{}).name||'',t.color]),['master','Master','After effects','#ece7dd']];
  $('#mixerView').innerHTML=`<div class="mixer">${ch.map(([id,nm,sub,col])=>{ const cfg=chCfg(id); return `<div class="mstrip" style="--c:${col}"><div class="mname"><span class="tsw"></span><b>${esc(nm)}</b><span>${esc(sub)}</span></div>${stripControls(id,cfg,{solo:!MIX[id],name:nm})}</div>`; }).join('')}</div>`;
}

/* ----- playhead and position ----- */
(function anim(){ requestAnimationFrame(anim);
  if(songOn()){ songAnim(); return; }
  const ph=$('#playhead'), first=document.querySelector('.troll'), pos=$('#posDisp');
  if(pos) pos.classList.toggle('cnt',LOOP.state==='counting');
  if(!TR.running||!LOOP.L||LOOP.state==='counting'){ ph.style.display='none'; if(pos) pos.textContent=LOOP.state==='counting'?'Count-in':'1 . 1'; return; }
  const beat=mod(LOOP.rawBeat(),LOOP.L); if(pos) pos.textContent=`${Math.floor(beat/4)+1} . ${Math.floor(beat%4)+1}`;
  if(first && VIEW==='playlist'){ const r=first.getBoundingClientRect(), pr=$('#playlist').getBoundingClientRect(); ph.style.display='block'; ph.style.left=(r.left-pr.left+beat/LOOP.L*r.width)+'px'; ph.style.top=(r.top-pr.top-22)+'px'; ph.style.height=($('#tracks').getBoundingClientRect().bottom-r.top+22)+'px'; } else ph.style.display='none';
  const ec=$('#edCanvas'), t=edTrack(); if(t && ED.tid && !$('#editor').hidden){ const G=edGeom(); const x=G.drum?G.K+beat*4*G.cw:G.K+beat*G.bw; const m=$('#edPlay'); m.style.left=x+'px'; m.style.height=G.gh+'px'; m.style.display='block'; }
})();

/* ----- song manager ----- */
let projAutoT=0;
/* TAB (UX-32): this tab's id, the song revision it last loaded or saved (seen), its edit count, and an open "changed in another tab" question (ask) */
const TAB={id:Math.random().toString(36).slice(2,10),seen:new Map(),edits:0,saved:0,ask:null,heard:[],bc:null,copyOf:null};
function autoSaveNamed(){ TAB.edits++; clearTimeout(projAutoT); if(TAB.ask){ $('#saveState').textContent='Not saved'; return; } /* never autosave over a newer version from another tab */ projAutoT=setTimeout(()=>saveNamed(true),1500); }
async function refreshProjList(){}
/* owner, 13 Nov: the app opens on a new empty song. The last song is put into the songs list first, so nothing is lost;
   if this browser can't keep the list, the last song opens as before.
   UX-32 fix 1: every tab keeps its own copy of its song (localStorage 'project:<tab id>'), so another tab's edits never overwrite it.
   On load, the copies of every tab that is closed now go into the songs list (never over a newer save: then as "‹name› (copy)"), then are cleared */
async function keepLastSong(){ const cur=PROJ, gone=store.get('detached',null); if(gone) store.set('detached',null);
  { const k=PROJ.id; IDB.get(k,'projects').then(r=>{ if(r&&PROJ.id===k&&!TAB.seen.has(k)) tabOpened(k,r); }).catch(()=>{}); } /* an empty last song reopened as is (UX-32) */
  const done=[]; let fail=null;
  const run=async()=>{ const ids=[]; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(k&&k.startsWith('studiokeys.project:')) ids.push(k.slice(19)); }
    const cands=[]; for(const id of ids){ if(id===TAB.id||await tabAlive(id)) continue; const s=store.get('project:'+id,null); cands.push({slot:id,p:s&&s.p,b:s&&s.b}); }
    const base=store.get('projectBase',null); /* the shared 'project' key: only songs written before the per-tab copies existed */
    if(LAST_PROJ&&(!base||base.dirty===undefined)&&!(base&&ids.includes(base.tab))) cands.push({p:LAST_PROJ,b:base,legacy:true});
    for(const c of cands){ try{ const r=await tabRecover(c,gone); if(r) done.push(r); if(c.slot) localStorage.removeItem('studiokeys.project:'+c.slot); }
      catch(e){ if(!fail) fail=c; } } };
  try{ if(navigator.locks&&navigator.locks.request) await navigator.locks.request('sk-recover',run); else await run(); }catch(e){}
  if(PROJ!==cur) return; /* the user already opened another song */
  if(fail&&fail.p&&(fail.p.tracks||[]).length){ const L=fail.legacy?fail.p:dropTakeVoices(Object.assign(newProject(),fail.p)); PROJ=migrateSong(L); songViewLoad(); SONG.ver++; LOOP.state='stopped'; loadAudioFor(PROJ).then(()=>drawRolls()); preloadTracks(); renderTracks(); uiLoop();
    if(typeof undoReset==='function') undoReset(); storeProj(); return; }
  storeProj(); if(!done.length) return; $('#saveState').textContent='New song';
  const kept=done.filter(r=>r.out==='changed'||r.out==='gone'||r.out==='new'||r.out==='written');
  if(done.length>1&&kept.length>1){ toast(`New song. Changes from tabs that were closed are kept: ${kept.map(r=>'“'+r.name+'”').join(', ')}. Open them from Open song…`); return; }
  const r=kept[0]||done.sort((a,b)=>b.at-a.at)[0];
  toast(r.out==='changed'||r.out==='new'?`New song. Your last changes to “${r.was}” were made while another tab changed it too, so they’re kept as “${r.name}”: open it from Open song…`
    :r.out==='gone'?`New song. “${r.was}” was deleted in another tab; your last changes to it are kept as a new song in Open song…`:`New song. “${r.name}” is saved: open it again from Open song…`); }
/* one tab's kept copy into the songs list: null when there's nothing in it, else {out: clean|same|written|changed|gone|new, name, was, at} */
async function tabRecover(c,gone){ const b=c.b&&typeof c.b==='object'?c.b:null; if(!c.p||typeof c.p!=='object') return null;
  const L=c.legacy?c.p:dropTakeVoices(Object.assign(newProject(),c.p)); if(L===PROJ||!(L.tracks||[]).length||gone===L.id) return null; /* a song deleted while open stays deleted */
  const at=(b&&b.at)||0; if(b&&b.dirty===false) return {out:'clean',name:L.name,was:L.name,at}; /* everything in it was saved */
  const known=!!b&&b.id===L.id&&b.rev!=null; /* which saved version these edits started from */
  if(c.legacy&&known&&await tabAlive(b.tab)) return null; /* the tab that made them is still open and saves them itself */
  const bpm=(!c.legacy&&L.bpm)||CTRL.bpm, proj=Object.assign(serialize(L),{bpm}); migrateSong(proj); const bars=proj.sections.reduce((a,s)=>a+s.bars,0), arranged=!(proj.sections.length===1&&proj.sections[0].auto);
  const mk=(key,name)=>({key,name,bpm,bars:L.bars,song:arranged?`${bars} bars · ${fmtMS(bars*240/bpm)}`:null,tracks:L.tracks.length,savedAt:Date.now(),proj:Object.assign({},proj,{id:key,name})});
  const out=await tabSwap(L.id,ex=>{ const same=ex&&ex.proj&&ex.name===L.name&&JSON.stringify(ex.proj.tracks)===JSON.stringify(proj.tracks)&&JSON.stringify(ex.proj.sections||null)===JSON.stringify(proj.sections);
    if(same) return 'same';
    if(ex&&b&&b.tab&&ex.tab===b.tab&&(ex.rev||0)>(b.rev==null?0:b.rev)) return 'same'; /* that tab saved it itself after writing this copy */
    if(known&&(!ex||(ex.rev||0)!==b.rev)) return ex?'changed':'gone'; /* saved or deleted in another tab since: never write over it */
    if(!ex&&b&&b.copyOf) return 'new'; /* a "Keep mine as a copy" the tab couldn't finish */
    return tabStamp(mk(L.id,L.name),ex?ex.rev||0:0); });
  let name=L.name, key=L.id, res=typeof out==='object'?'written':out;
  if(out==='changed'||out==='new'){ if(out==='changed') key=newSongId(); name=await tabCopyPut(tabStamp(mk(key,name),0),out==='new'?b.copyOf:L.name); } /* kept next to it as its own song */
  else if(out==='gone'){ key=newSongId(); await IDB.put(key,tabStamp(mk(key,name),0),'projects'); }
  if(out!=='same') tabSend({t:'saved',key,rev:typeof out==='object'?out.rev:1});
  return {out:res,name,was:out==='new'?b.copyOf:L.name,at}; }
/* deleting the song you're in (QA, 16 Nov: it came back with the next autosave): it stays open but isn't saved again
   until you change something; DETACH (declared in studio.js) remembers it, also across a reload (store 'detached') */
const detachedNow=()=>!!DETACH&&PROJ.id===DETACH.id&&snapState()===DETACH.snap;
function detachCheck(){ if(DETACH&&!detachedNow()){ DETACH=null; store.set('detached',null); } }
/* returns true when the song was written; SAVE_FAIL keeps the last error so the assistant never says "Saved" when this browser can't save */
let SAVE_FAIL='';
const songRec=key=>({key,name:PROJ.name,bpm:CTRL.bpm,bars:PROJ.bars,song:songArranged()?songLenText():null,tracks:PROJ.tracks.length,savedAt:Date.now(),proj:Object.assign(serialize(PROJ),{bpm:CTRL.bpm})});
async function saveNamed(quiet){
  if(detachedNow()){ if(quiet){ $('#saveState').textContent='Not saved'; return false; }
    DETACH=null; store.set('detached',null); } /* Save after deleting the open song puts it back (QA, 16 Nov); quiet saves keep skipping */
  /* the record is taken now, before any wait, so it can't pick up a song opened or copied meanwhile */
  const key=PROJ.id, rec=songRec(key);
  if(quiet&&!rec.tracks){ let ex=null; try{ ex=await IDB.get(key,'projects'); }catch(e){} if(!ex) return false; } /* an untouched new song doesn't go into the list */
  try{ if(!await tabPut(key,rec,quiet)) return false; /* refused: another tab saved or deleted this song meanwhile (UX-32) */ SAVE_FAIL=''; if(PROJ.id!==key) return true;
    $('#saveState').textContent='Saved '+new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}); if(!quiet) toast(`Saved “${rec.name}”`); return true; }
  catch(e){ SAVE_FAIL=(e&&e.message)||'storage is blocked'; if(PROJ.id===key) $('#saveState').textContent='Not saved'; if(!quiet) toast('Couldn’t save in this browser: '+SAVE_FAIL); return false; }
}
async function loadAudioFor(p){ for(const t of p.tracks){ if(t.kind==='audio' && !AUD.has(t.id)){ try{ const r=await IDB.get('aud:'+t.id,'audio'); if(r) AUD.set(t.id,makeBuf(r.data,r.sr)); }catch(e){} } } }
async function loadNamed(key){ if(tabBusy()) return; clearTimeout(projAutoT); await saveNamed(true); /* keep the last edits of the song you leave */ let r=null; try{ r=await IDB.get(key,'projects'); }catch(e){} if(!r) return; loopStop(); PREVIEW=null; closeEditor(); PROJ=migrateSong(dropTakeVoices(Object.assign(newProject(),r.proj))); songViewLoad(); SONG.ver++; if(r.proj.bpm) setTempo(r.proj.bpm); await loadAudioFor(PROJ); preloadTracks(); LOOP.state=PROJ.tracks.length?'stopped':'empty'; renderTracks(); uiLoop();
  tabOpened(key,r); storeProj(); tabNoteOff(); if(typeof undoReset==='function') undoReset(); $('#saveState').textContent=savedLabel(r.savedAt); toast(`Opened “${PROJ.name}”`); }
/* "Saved 2:41 PM" today, "Saved 12 Nov" before */
function savedLabel(at){ if(!at) return ''; const d=new Date(at), today=new Date().toDateString()===d.toDateString();
  return 'Saved '+(today?d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):d.toLocaleDateString([], {day:'numeric',month:'short'})); }
async function newSong(name){ if(tabBusy()) return; await saveNamed(true); loopStop(); PREVIEW=null; closeEditor(); PROJ=newProject(); if(name) PROJ.name=String(name).slice(0,60); songViewLoad(); SONG.ver++; LOOP.state='empty'; TAB.saved=TAB.edits; storeProj(); tabNoteOff(); renderTracks(); uiLoop(); if(typeof undoReset==='function') undoReset(); $('#saveState').textContent='New song'; }
/* the copy starts its own undo history: Undo in the copy never reaches back into the original (QA, 16 Nov) */
async function saveCopy(){ clearTimeout(projAutoT); await saveNamed(true); const v=Object.assign({},SONG.view); PROJ=Object.assign(serialize(PROJ),{id:'p'+Date.now().toString(36),name:PROJ.name+' (copy)'}); SONG.view=v; songViewSave(); SONG.ver++;
  storeProj(); tabNoteOff(); if(typeof undoReset==='function') undoReset(); renderTracks(); await saveNamed(); }
function preloadTracks(){ PROJ.tracks.forEach(t=>{ const I=INST.get(t.inst); if(I&&I.set) loadSet(I.set,loadOpts(I.set)).catch(()=>{}); }); }
async function openSongs(){
  const m=$('#projModal'), was=!m.hidden; m.hidden=false; let list=[]; try{ list=await IDB.all('projects'); }catch(e){} list.sort((a,b)=>b.savedAt-a.savedAt);
  /* a refresh while the list is open (another tab saved) keeps a half-armed "Confirm delete" and the focus (UX-32 fix 1) */
  const box=$('#projItems'), armed=was&&box.querySelector('[data-pdel][data-armed]'), ak=armed?armed.dataset.pdel:null, fe=document.activeElement,
    fk=was&&fe&&box.contains(fe)?(fe.dataset.open!=null?['open',fe.dataset.open]:fe.dataset.pdel!=null?['pdel',fe.dataset.pdel]:null):null;
  box.innerHTML=list.length?list.map(p=>`<div class="pitem${p.key===PROJ.id?' cur':''}"><div><b>${esc(p.name)}</b><span>${p.bpm} BPM · ${p.song?esc(p.song):(p.bars||4)+' bars'} · ${p.tracks??(p.proj.tracks||[]).length} tracks · ${new Date(p.savedAt).toLocaleString([], {dateStyle:'medium',timeStyle:'short'})}</span></div><div class="row"><button class="btn small primary" type="button" data-open="${esc(p.key)}">${p.key===PROJ.id?'Open (current)':'Open'}</button><button class="btn small ghost" type="button" data-pdel="${esc(p.key)}">Delete</button></div></div>`).join(''):'<div class="custom-empty">No saved songs yet. Your current song saves automatically as you work.</div>';
  const find=(a,k)=>[...box.querySelectorAll('[data-'+a+']')].find(el=>el.dataset[a]===k);
  if(ak!=null){ const d=find('pdel',ak); if(d){ d.dataset.armed='1'; d.textContent='Confirm delete'; } }
  if(fk){ const el=find(fk[0],fk[1]); if(el) el.focus(); }
}
$('#projModal').addEventListener('click',async e=>{
  if(e.target===$('#projModal')||e.target.closest('#projClose')){ $('#projModal').hidden=true; return; }
  const o=e.target.closest('[data-open]'); if(o){ $('#projModal').hidden=true; if(o.dataset.open!==PROJ.id) await loadNamed(o.dataset.open); return; }
  const d=e.target.closest('[data-pdel]'); if(d){ if(!d.dataset.armed){ d.dataset.armed='1'; d.textContent='Confirm delete'; return; } const k=d.dataset.pdel, cur=k===PROJ.id; if(cur) clearTimeout(projAutoT); await IDB.del(k,'projects').catch(()=>{}); tabForget(k); /* other tabs with it open hear at once (UX-32) */
    if(cur&&k===PROJ.id){ DETACH={id:k,snap:snapState()}; store.set('detached',k); $('#saveState').textContent='Not saved';
      toast(`Deleted “${PROJ.name}”. It stays open here and saves again only if you change it.`); }
    openSongs(); }
  if(e.target.closest('#projNew2')){ $('#projModal').hidden=true; newSong(); }
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape' && !$('#projModal').hidden) $('#projModal').hidden=true; });
$('#saveBtn').onclick=()=>saveNamed(false); $('#newBtn').onclick=()=>newSong(); $('#openBtn').onclick=openSongs; $('#copyBtn').onclick=saveCopy;
document.querySelectorAll('[data-add]').forEach(b=>b.addEventListener('click',()=>{ ensureAudio(); const k=b.dataset.add; if(k==='sing'){ TAKE.start('melody'); return; } if(k==='voice'){ TAKE.start('voice'); return; } if(k==='empty'){ const t=addTrack({role:'melody',inst:zoneInst('keys').percussive?'piano':ZONES.keys,name:'New track',events:[]}); openEditor(t.id); return; } if(k==='beat'){ const t=addTrack({role:'drums',inst:ZONES.pads||'kit909',zone:'pads',name:'Beat',events:[]}); openEditor(t.id); return; } ASSIST.run(b.dataset.say); }));

/* ----- the same song open in two tabs (UX-32, QA 2 Jan: each tab's autosave overwrote the other's edits and both said "Saved").
   Every stored song carries a revision (rev) and the tab that wrote it (tab). A save checks, inside the same storage transaction,
   that no other tab saved the song since this tab loaded or saved it. Other tabs hear about each save and delete at once through
   a BroadcastChannel, with the localStorage 'storage' event as a fallback (both stay inside this browser). One tab alone: no change */
const sameSong=(a,b)=>!!a&&!!b&&JSON.stringify([a.name,a.bpm,a.tracks,a.sections||null])===JSON.stringify([b.name,b.bpm,b.tracks,b.sections||null]);
const tabDirty=()=>TAB.edits!==TAB.saved; /* changes made here since the song was last saved or loaded */
const tabStamp=(rec,r)=>Object.assign(rec,{rev:r+1,tab:TAB.id});
const newSongId=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,5); /* unique even for two copies made in the same millisecond */
/* read the stored song and write fn's answer in one readwrite transaction, so two tabs can't both pass the check */
function tabSwap(key,fn){ return IDB.open().then(db=>new Promise((res,rej)=>{ const t=db.transaction('projects','readwrite'), st=t.objectStore('projects'), g=st.get(key); let out;
  g.onsuccess=()=>{ out=fn(g.result||null); if(out&&typeof out==='object') st.put(out,key); };
  t.oncomplete=()=>res(out); t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error||new Error('storage write cancelled')); })); }
/* the song in localStorage 'project' and the revision it was based on, so a later page load never puts stale edits over a newer save */
/* fix 1: also into this tab's own slot 'project:<tab id>' ({p: song, b: base}), which no other tab writes; dirty = it holds changes not saved yet.
   slotOnly: a tab that only follows another tab's save leaves the shared key alone */
function tabBase(){ const k=PROJ.id; return {id:k,rev:TAB.seen.has(k)?TAB.seen.get(k):null,tab:TAB.id,dirty:tabDirty()||!!TAB.ask,at:Date.now(),copyOf:TAB.copyOf&&TAB.copyOf.id===k?TAB.copyOf.name:null}; }
function storeProj(slotOnly){ const p=serialize(PROJ), b=tabBase(); store.set('project:'+TAB.id,{p:Object.assign({},p,{bpm:CTRL.bpm}),b}); if(!slotOnly){ store.set('project',p); store.set('projectBase',b); } }
/* after a save: the slot's base moves to the saved revision (the song in it is already there) */
function storeBase(key){ const s=store.get('project:'+TAB.id,null), b=tabBase(); if(s&&s.p&&s.p.id===key){ s.b=b; store.set('project:'+TAB.id,s); } if(tabOwnsProj(key)) store.set('projectBase',b); }
function tabOwnsProj(key){ const b=store.get('projectBase',null); return !!b&&b.tab===TAB.id&&b.id===key; }
function tabOpened(key,r){ TAB.seen.set(key,(r&&r.rev)||0); TAB.saved=TAB.edits; }
/* saveNamed's write: false when refused (the bar or a note says why) */
async function tabPut(key,rec,quiet){ const e=TAB.edits;
  if(TAB.ask&&TAB.ask.key===key){ if(PROJ.id===key) $('#saveState').textContent='Not saved'; if(!quiet) tabBusy(); return false; }
  const base=TAB.seen.has(key)?TAB.seen.get(key):null;
  const out=await tabSwap(key,ex=>{ if(!ex) return base==null?tabStamp(rec,0):'gone'; /* it was stored and isn't now: deleted in another tab */
    if(ex.tab!==TAB.id&&base!=null&&(ex.rev||0)!==base&&!sameSong(ex.proj,rec.proj)) return 'changed';
    return tabStamp(rec,ex.rev||0); });
  if(out==='gone'){ tabGone(key,true); return false; }
  if(out==='changed'){ tabAsk(key); if(!quiet) tabBusy(); return false; }
  TAB.seen.set(key,rec.rev); TAB.saved=e; if(PROJ.id===key) storeBase(key);
  tabSend({t:'saved',key,rev:rec.rev}); if(TAB.ask&&TAB.ask.key!==PROJ.id) tabClear();
  const b=$('#tabBar'); if(!TAB.ask&&b.dataset.kind==='detached'&&PROJ.id===key) b.hidden=true; /* "saved again only if you change it": now it is */ return true; }
function tabSend(m){ m=Object.assign({tab:TAB.id,n:Math.random().toString(36).slice(2)},m); try{ if(TAB.bc) TAB.bc.postMessage(m); }catch(e){} store.set('tabMsg',m); }
function tabForget(k){ TAB.seen.delete(k); if(TAB.ask&&TAB.ask.key===k) tabClear(); tabSend({t:'deleted',key:k}); }
function tabIn(m){ if(!m||typeof m!=='object'||m.tab===TAB.id||!m.n||TAB.heard.includes(m.n)) return; TAB.heard.push(m.n); if(TAB.heard.length>40) TAB.heard.shift();
  if(!$('#projModal').hidden) openSongs(); /* the songs list shows the other tab's change */ tabHeard(m); }
async function tabHeard(m){ const key=m.key; if(key!==PROJ.id) return;
  if(m.t==='deleted'){ tabGone(key); return; }
  if(m.t!=='saved'||TAB.seen.get(key)===m.rev) return;
  let r=null; try{ r=await IDB.get(key,'projects'); }catch(e){ return; } if(PROJ.id!==key) return;
  if(!r){ tabGone(key); return; } if(r.tab===TAB.id||(r.rev||0)===TAB.seen.get(key)) return;
  if(sameSong(r.proj,Object.assign(serialize(PROJ),{bpm:CTRL.bpm}))){ TAB.seen.set(key,r.rev||0); storeProj(!tabOwnsProj(key)); return; } /* same song as here: nothing to ask */
  if(TAB.ask||tabDirty()) tabAsk(key); else tabReload(r); }
/* coming back to this tab checks too, in case a message was missed (a sleeping tab) */
async function tabCheck(){ const key=PROJ.id; if(TAB.ask||!TAB.seen.has(key)) return; let r=null; try{ r=await IDB.get(key,'projects'); }catch(e){ return; } if(PROJ.id!==key||!TAB.seen.has(key)) return;
  if(!r) tabGone(key); else if(r.tab!==TAB.id&&(r.rev||0)!==TAB.seen.get(key)) tabHeard({t:'saved',key,rev:r.rev||0}); }
/* no edits here: take the newer version quietly, keep playing, keep the open editor when its track is still there */
function tabReload(r){ const key=r.key; PROJ=migrateSong(dropTakeVoices(Object.assign(newProject(),r.proj))); SONG.ver++; if(r.proj.bpm&&r.proj.bpm!==CTRL.bpm) setTempo(r.proj.bpm);
  if(ED.tid&&!PROJ.tracks.find(t=>t.id===ED.tid)) closeEditor(); ED.sel=new Set();
  if(!PROJ.tracks.length&&LOOP.state!=='empty'){ loopStop(); LOOP.state='empty'; } else if(PROJ.tracks.length&&LOOP.state==='empty') LOOP.state='stopped';
  loadAudioFor(PROJ).then(()=>drawRolls()); preloadTracks(); refreshTrackGains(); renderTracks(); uiLoop(); if(ED.tid&&!$('#editor').hidden) drawEditor();
  tabOpened(key,r); storeProj(!tabOwnsProj(key)); if(typeof undoReset==='function') undoReset(); SAVE_FAIL=''; const s=$('#saveState'); s.textContent=savedLabel(r.savedAt); s.title=''; }
/* edits on both sides: ask, and don't autosave until answered */
function tabAsk(key){ if(PROJ.id!==key) return; clearTimeout(projAutoT); TAB.ask={key,name:TAB.ask&&TAB.ask.key===key?TAB.ask.name:PROJ.name}; /* name: the song as it was when first asked */ SAVE_FAIL='this song was changed in another tab';
  const s=$('#saveState'); s.textContent='Not saved'; s.title='This song was changed in another tab. Choose Load it or Keep mine as a copy.';
  tabBar('This song was changed in another tab.',true); storeProj(!tabOwnsProj(key)); /* the slot now says: changes not saved */
  if(document.visibilityState==='hidden') setTimeout(tabLeave,0); /* asked while nobody looks at this tab: keep it as a copy now (fix 1) */ }
function tabBusy(){ if(!TAB.ask) return false; tabBar('This song was changed in another tab.',true); toast('First choose: Load it, or Keep mine as a copy.'); return true; }
function tabClear(){ TAB.ask=null; $('#tabBar').hidden=true; if(SAVE_FAIL==='this song was changed in another tab') SAVE_FAIL=''; $('#saveState').title=''; }
/* a note (not a question) goes away with OK, when another song is opened or started, or 12 s after it's seen, so it never covers the top bar for long */
let tabNoteT=0;
function tabBar(text,ask,kind){ const b=$('#tabBar'); b.dataset.kind=kind||(ask?'ask':'note'); $('#tabBarT').textContent=text; $('#tabLoad').hidden=$('#tabKeep').hidden=!ask; $('#tabOk').hidden=!!ask; b.hidden=false;
  clearTimeout(tabNoteT); b.dataset.wait=''; if(!ask){ if(document.visibilityState==='hidden') b.dataset.wait='1'; else tabNoteT=setTimeout(tabNoteOff,12000); } }
function tabNoteOff(){ const b=$('#tabBar'); if(!TAB.ask&&b.dataset.kind!=='ask'){ b.hidden=true; clearTimeout(tabNoteT); } }
function tabNoteSeen(){ const b=$('#tabBar'); if(b.dataset.wait&&!b.hidden){ b.dataset.wait=''; clearTimeout(tabNoteT); tabNoteT=setTimeout(tabNoteOff,12000); } }
async function tabLoadIt(){ const a=TAB.ask; if(!a){ $('#tabBar').hidden=true; return; } let r=null; try{ r=await IDB.get(a.key,'projects'); }catch(e){}
  if(PROJ.id!==a.key){ tabClear(); return; } if(!r){ tabGone(a.key); return; } tabClear(); tabReload(r); toast(`Loaded the newer “${r.name}” from the other tab`); }
/* the name of a copy: "‹name› (copy)", then "(copy 2)", "(copy 3)"… (fix 1: several tabs keeping their version never give songs with one name) */
function copyName(root,names){ root=String(root||'Untitled song').replace(/ \(copy(?: \d+)?\)$/,''); let n=1, c=root+' (copy)'; while(names.has(c)) c=`${root} (copy ${++n})`; return c; }
/* write a copy with the first free copy name, picked inside the write itself, so two tabs doing it at once never pick the same name */
function tabCopyPut(rec,root){ return IDB.open().then(db=>new Promise((res,rej)=>{ const t=db.transaction('projects','readwrite'), st=t.objectStore('projects'), g=st.getAll(); let name;
  g.onsuccess=()=>{ name=copyName(root,new Set((g.result||[]).filter(r=>r&&r.key!==rec.key).map(r=>r.name))); rec.name=name; if(rec.proj) rec.proj.name=name; st.put(rec,rec.key); };
  t.oncomplete=()=>res(name); t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error||new Error('storage write cancelled')); })); }
/* auto: this tab was hidden or closed with the question open, so its version is kept without asking (fix 1) */
async function tabKeepMine(auto){ const a=TAB.ask; tabClear(); if(!a||PROJ.id!==a.key) return; clearTimeout(projAutoT); const v=Object.assign({},SONG.view), key=newSongId(), e=TAB.edits;
  const root=PROJ.name; /* this tab's name for it (it may have been renamed here) */
  PROJ=Object.assign(serialize(PROJ),{id:key,name:copyName(root,new Set())}); SONG.view=v; songViewSave(); SONG.ver++; TAB.copyOf={id:key,name:root}; storeProj(); /* if the page goes now, the next page load finishes the copy */
  if(typeof undoReset==='function') undoReset(); renderTracks();
  const rec=tabStamp(songRec(key),0); let name;
  try{ name=await tabCopyPut(rec,root); }catch(x){ SAVE_FAIL=(x&&x.message)||'storage is blocked'; if(PROJ.id===key) $('#saveState').textContent='Not saved'; toast('Couldn’t save in this browser: '+SAVE_FAIL); return; }
  TAB.copyOf=null; SAVE_FAIL=''; tabSend({t:'saved',key,rev:1}); if(PROJ.id!==key) return;
  PROJ.name=name; TAB.seen.set(key,1); TAB.saved=e; storeProj(); renderTracks(); $('#saveState').textContent='Saved '+new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
  if(auto) tabBar(`“${a.name}” was changed in another tab while this tab had changes too, so your version is saved as “${name}”.`,false);
  else toast(`Your version is saved as “${name}”. “${a.name}” stays as the other tab saved it.`); }
/* hidden or closing with the question open: keep this tab's version as a copy straight away, so nothing depends on a later page load (fix 1) */
function tabLeave(){ if(TAB.ask&&TAB.ask.key===PROJ.id) tabKeepMine(true); }
/* deleted in another tab: it stays open here and saves as a new song (a new id), never back under the deleted one */
function tabGone(key,now){ if(PROJ.id!==key) return; const name=PROJ.name, keep=!!TAB.ask||tabDirty()||!!now; tabClear(); TAB.seen.delete(key); clearTimeout(projAutoT);
  const v=Object.assign({},SONG.view); PROJ.id=newSongId(); SONG.view=v; songViewSave(); storeProj();
  if(keep){ saveNamed(true); tabBar(`“${name}” was deleted in another tab. Your version here is saved as a new song.`,false); return; }
  DETACH={id:PROJ.id,snap:snapState()}; store.set('detached',PROJ.id); $('#saveState').textContent='Not saved';
  tabBar(`“${name}” was deleted in another tab. It stays open here and is saved again, as a new song, only if you change it.`,false,'detached'); }
/* is the tab that wrote localStorage 'project' still open? (each tab holds a lock named after it while it lives) */
async function tabAlive(id){ if(!id||id===TAB.id||!navigator.locks||!navigator.locks.query) return false; try{ const q=await navigator.locks.query(); return (q.held||[]).some(l=>l.name==='sk-tab-'+id); }catch(e){ return false; } }
try{ if(navigator.locks) navigator.locks.request('sk-tab-'+TAB.id,()=>new Promise(()=>{})).catch(()=>{}); }catch(e){}
try{ TAB.bc=new BroadcastChannel('studio-keys-songs'); TAB.bc.onmessage=e=>tabIn(e.data); }catch(e){}
addEventListener('storage',e=>{ if(e.key==='studiokeys.tabMsg'&&e.newValue){ let m=null; try{ m=JSON.parse(e.newValue); }catch(x){} tabIn(m); } });
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'){ tabCheck(); tabNoteSeen(); } else tabLeave(); });
addEventListener('pagehide',tabLeave);
$('#tabLoad').onclick=tabLoadIt; $('#tabKeep').onclick=()=>tabKeepMine(false); $('#tabOk').onclick=()=>{ $('#tabBar').hidden=true; };
