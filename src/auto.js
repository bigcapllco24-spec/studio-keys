
/* ---------- automation (UX-30): a part's filter, volume, reverb or echo changing inside one section ----------
   PROJ.auto = [{id,t:track id,k:'lp'|'hp'|'vol'|'rev'|'dly',s:section id,a,b,v0,v1}]: from beat a to beat b of the section (b null = its end) the control goes
   from v0 to v1 (0..1). It hangs on the section, so moving or copying the layout keeps it in place. Song mode, the MP3 and the DJ render all play it. */
const AK={ lp:{name:'Filter',get:t=>{ const f=(t.fx||{}).lp||20000; return Math.log(f/120)/Math.log(20000/120); },real:v=>120*Math.pow(20000/120,v),par:st=>st.lp.frequency,show:v=>v>0.985?'open':fmtHz(AK.lp.real(v))},
  hp:{name:'Low cut',get:t=>Math.log(((t.fx||{}).hp||10)/10)/Math.log(200),real:v=>10*Math.pow(200,v),par:st=>st.hp.frequency,show:v=>fmtHz(AK.hp.real(v))},
  vol:{name:'Volume',get:t=>t.vol,real:v=>v*v*1.2,par:st=>st.out.gain,show:v=>Math.round(v*100)+'%'},
  rev:{name:'Reverb',get:t=>(t.fx||{}).rev||0,real:v=>v*1.1,par:st=>st.rev.gain,show:v=>Math.round(v*100)+'%'},
  dly:{name:'Echo',get:t=>(t.fx||{}).dly||0,real:v=>v*0.9,par:st=>st.dly.gain,show:v=>Math.round(v*100)+'%'} };
const AUTO={hold:new Map(),last:new Map(),on:false};
const autoList=()=>Array.isArray(PROJ.auto)?PROJ.auto:[];
function autoAt(tid,k,beat){ const w=songAt(beat); if(!w) return null; let hit=null; for(const x of autoList()) if(x.t===tid&&x.k===k&&x.s===w.section.id){ const e=x.b==null?w.section.bars*4:Math.min(x.b,w.section.bars*4); if(w.beatInSection>=x.a-1e-6&&w.beatInSection<e+1e-6) hit={x,e,b:w.beatInSection}; } return hit; }
/* the value now: what the person holds, else the automation, else the track's own setting */
function autoVal(t,k,beat){ const h=AUTO.hold.get(t.id+':'+k); if(h!=null) return {v:h,by:'you',x:null}; const a=autoAt(t.id,k,beat); if(!a) return {v:clamp(AK[k].get(t),0,1),by:null,x:null}; const p=a.e>a.x.a?clamp((a.b-a.x.a)/(a.e-a.x.a),0,1):1; return {v:a.x.v0+(a.x.v1-a.x.v0)*p,by:'keys',x:a.x}; }
function autoKeysOf(){ const m=new Map(); autoList().forEach(x=>m.set(x.t+':'+x.k,[x.t,x.k])); AUTO.hold.forEach((v,key)=>m.set(key,key.split(':'))); return m; }
const autoOwns=(tid,k)=>AUTO.on&&(AUTO.last.has(tid+':'+k));
/* write the moves of beats b0..b1 onto the strips: a point every 1/8 beat, and a clean jump where one move ends and another starts */
function autoWrite(par,k,t,b0,b1,at,prev,gate,step){ let last=prev; const put=B=>{ const r=autoVal(t,k,B), v=gate?AK[k].real(r.v):0, tm=at(B), id=r.x?r.x.id:r.by||'base'; if(!last){ par.setValueAtTime(v,tm); } else if(last.id!==id){ par.setValueAtTime(last.v,Math.max(0,tm-0.004)); par.linearRampToValueAtTime(v,tm+0.004); } else par.linearRampToValueAtTime(v,tm); last={v,id}; };
  for(let B=Math.ceil(b0/step-1e-6)*step;B<b1-1e-9;B+=step) put(B+1e-7); return last; }
function autoSchedule(b0,b1,at){ if(!songOn()) return; const keys=autoKeysOf(); if(!keys.size&&!AUTO.last.size) return; AUTO.on=true;
  AUTO.last.forEach((l,key)=>{ if(keys.has(key)) return; AUTO.last.delete(key); const [tid,k]=key.split(':'), t=PROJ.tracks.find(x=>x.id===tid), st=A.ts.get(tid); if(t&&st){ const p=AK[k].par(st), tm=at(b0); p.cancelScheduledValues(tm); p.setTargetAtTime(k==='vol'&&!trackAudible(t)?0:AK[k].real(clamp(AK[k].get(t),0,1)),tm,0.02); } });
  keys.forEach(([tid,k],key)=>{ const t=PROJ.tracks.find(x=>x.id===tid); if(!t) return; AUTO.last.set(key,autoWrite(AK[k].par(trackStrip(t)),k,t,b0,b1,at,AUTO.last.get(key),k!=='vol'||trackAudible(t),0.125)); }); }
function autoStop(){ if(!AUTO.on) return; AUTO.on=false; const c=A.ctx; AUTO.last.forEach((l,key)=>{ const [tid,k]=key.split(':'), st=A.ts.get(tid); if(st) AK[k].par(st).cancelScheduledValues(0); }); AUTO.last.clear(); if(c) refreshTrackGains(); }
function autoRender(strips,tracks,b0,b1,at){ const held=AUTO.hold; AUTO.hold=new Map(); try{ autoKeysOf().forEach(([tid,k])=>{ const t=tracks.find(x=>x.id===tid), st=strips.get(tid); if(t&&st&&st.lp) autoWrite(AK[k].par(st),k,t,b0,b1,at,null,true,0.25); }); } finally{ AUTO.hold=held; } }
/* drop moves whose track or section is gone */
function autoTidy(){ if(!autoList().length) return; const T=new Set(PROJ.tracks.map(t=>t.id)), S=new Set(songSections().map(s=>s.id)); PROJ.auto=PROJ.auto.filter(x=>T.has(x.t)&&S.has(x.s)); }
function autoSet(t,k,s,o){ const len=s.bars*4, b=o.b==null?null:clamp(o.b,0.25,len), a=clamp(o.a||0,0,(b==null?len:b)-0.25), e=b==null?len:b; PROJ.auto=autoList().filter(x=>!(x.t===t.id&&x.k===k&&x.s===s.id&&x.a<e-1e-6&&(x.b==null?len:x.b)>a+1e-6)); PROJ.auto.push({id:'a'+Date.now().toString(36)+Math.floor(Math.random()*1e5).toString(36),t:t.id,k,s:s.id,a,b,v0:+clamp(o.v0,0,1).toFixed(3),v1:+clamp(o.v1,0,1).toFixed(3)}); }
const AK_WORD=w=>/filter|bright|dark|cutoff|lp|high ?cut/.test(w)?'lp':/low ?cut|hp|thin/.test(w)?'hp':/vol|level|loud|fade/.test(w)?'vol':/rev|space|room|hall|wash/.test(w)?'rev':/echo|delay|dly/.test(w)?'dly':null;
Object.assign(ACT,{
  /* {type:'automate',track,section,effect,from,to,last,over}: from/to in percent; last: only the last N bars; over: only the first N bars */
  automate(a){ if(!songArranged()){ songNote('Make it a song first (“make it a full track”), then parts can change section by section.'); return; }
    const s=findSec(a.section||'this'), tg=partTargets(a.track||'all').filter(x=>!x.piece||x.t), k=AK[a.effect]?a.effect:AK_WORD(String(a.effect||'').toLowerCase()); if(!s||!k){ songNote(`I couldn’t find ${s?'that control':'that section'}.`); return; } if(!tg.length){ songNote(`There’s no ${a.track} in this song yet.`); return; }
    const len=s.bars*4, last=+a.last?clamp(+a.last,0.25,s.bars)*4:0, over=+a.over?clamp(+a.over,0.25,s.bars)*4:0, names=[]; let v0, v1;
    songEdit(()=>{ [...new Set(tg.map(x=>x.t))].forEach(t=>{ const base=clamp(AK[k].get(t),0,1), start=last?len-last:0, cur=(()=>{ const h=autoAt(t.id,k,songStartOf(s)+start+0.01); return h?h.x.v0+(h.x.v1-h.x.v0)*clamp((h.b-h.x.a)/Math.max(0.01,h.e-h.x.a),0,1):base; })(); const num=x=>x!=null&&x!==''&&isFinite(+x); let len0=null; if(num(a.change)){ /* a move already there keeps its shape and shifts; darker never goes so low that the part disappears */ const c=+a.change/100, h=!last&&!over&&autoAt(t.id,k,songStartOf(s)+start+0.01), lo=k==='lp'&&c<0?Math.min(cur,0.25):0; v0=Math.max(lo,(h?h.x.v0:cur)+c); v1=Math.max(lo,(h?h.x.v1:cur)+c); if(h) len0=h.x.b; } else { v1=num(a.to)?+a.to/100:base; v0=num(a.from)?+a.from/100:(a.hold?v1:cur); } v0=clamp(v0,0,1); v1=clamp(v1,0,1); autoSet(t,k,s,{a:start,b:over?over:len0,v0,v1}); names.push(t.name); }); });
    const off=[...new Set(tg.map(x=>x.t))].filter(t=>!(s.parts[t.id]&&s.parts[t.id].on)); if(off.length) songNote(`${off.map(t=>t.name).join(' and ')} ${off.length>1?'don’t':'doesn’t'} play in ${s.name} yet, so you won’t hear that until ${off.length>1?'they’re':'it’s'} brought in.`);
    SONG.view.sel=s.id; const flat=Math.abs(v0-v1)<0.01; return `${names.join(' + ')} in ${s.name}: ${AK[k].name.toLowerCase()} ${flat?AK[k].show(v1):AK[k].show(v0)+' → '+AK[k].show(v1)}${last?` over the last ${last/4} bar${last>4?'s':''}`:over?` over ${over/4} bars`:''}`; },
  automate_off(a){ const s=a.section?findSec(a.section):null, T=a.track?new Set(partTargets(a.track).map(x=>x.t.id)):null, k=a.effect?AK_WORD(String(a.effect).toLowerCase()):null, n0=autoList().length; songEdit(()=>{ PROJ.auto=autoList().filter(x=>!((!s||x.s===s.id)&&(!T||T.has(x.t))&&(!k||x.k===k))); }); const n=n0-autoList().length; if(!n){ songNote('There were no changes to take off there.'); return; } return `Back to normal${s?' in '+s.name:''}`; }
});
SONG_ACTS.add('automate'); SONG_ACTS.add('automate_off');
{ const _o=orderActions; orderActions=list=>{ const auto=list.filter(a=>/^automate/.test(a.type)), tail=/^(loop_section|transport|export|sing|again)$/, r=_o(list.filter(a=>!/^automate/.test(a.type))), i=r.findIndex(a=>tail.test(a.type)); return i<0?r.concat(auto):r.slice(0,i).concat(auto,r.slice(i)); }; }
{ const _s=songSync; songSync=function(){ _s(); autoTidy(); }; const _ls=loopStop; loopStop=function(){ _ls(); autoStop(); }; const _ts=songSchedule; songSchedule=function(b0,b1,g,s){ autoSchedule(b0,b1,B=>g.t+(B-g.b)*s); _ts(b0,b1,g,s); }; const _sa=songStartAt; songStartAt=function(t,b){ AUTO.last.clear(); _sa(t,b); }; }

/* ----- plain requests about one part of the song, understood on the spot (no waiting for the AI): used while the 3D view is open -----
   P = what the person is pointing at: {t: track, s: section}. Returns {actions} or null when any bit isn't understood */
function liveBrain(text,P){ const full=' '+String(text||'').toLowerCase().replace(/[“”"!?.]/g,' ').replace(/[’]/g,"'").replace(/\s+/g,' ').trim()+' ', out=[]; let last=P&&P.t?{t:P.t}:null, lastS=P&&P.s||null;
  const parts=full.replace(/\b(please|can you|could you|just|keys|a bit|a little|slightly|now|maybe|i want|i'd like|make sure)\b/g,' ').split(/\s*(?:,| and then | then | and | also )\s*/).map(s=>s.trim()).filter(Boolean); if(!parts.length) return null;
  for(const c of parts){ const w=' '+c+' ', sm=w.match(new RegExp('\\b'+SEC_RE+'\\b')), whole=/\b(whole song|everywhere|whole track|entire song)\b/.test(w); if(whole) return null; let s=null; if(sm){ const cand=w.match(new RegExp('\\b(before|into) (?:the )?'+SEC_RE)); if(cand){ const n=findSec((cand[2]||'')+cand[3]+(cand[4]||'')), S=songSections(); s=n?S[S.indexOf(n)-1]||n:null; } else s=findSec((sm[1]||'')+sm[2]+(sm[3]||'')); if(!s) return null; } s=s||lastS; if(!s) return null; lastS=s;
    const words=w.replace(new RegExp('\\b(?:in|during|for|from|over|before|into|on) (?:the )?'+SEC_RE,'g'),' ').replace(sm?new RegExp('\\b'+SEC_RE,'g'):/$^/,' '); let trk=null; for(const n of PROJ.tracks) if(words.includes(' '+n.name.toLowerCase()+' ')) trk=n.name; if(!trk){ const m=words.match(/\b(kicks?|hats?|hi-?hats?|claps?|snares?|perc|percussion|shakers?|drums?|beat|bassline|bass|sub|chords?|pads?|melody|lead|arp|pluck|hook|vocals?|voice|everything|all parts)\b/); if(m) trk=m[1]; }
    const N=(m=>m?+m[1]:0)(w.match(/\b(\d+)[- ]?bars?\b/)), lastN=/\blast (\d+ )?bars?\b/.test(w)?N||1:0, track=trk||(last&&(last.t.name||last.t)), tg=track?partTargets(track):[]; if(trk) last={t:trk};
    const A=(effect,o)=>out.push(Object.assign({type:'automate',track,section:s.id,effect},lastN?{last:lastN}:N?{over:N}:{},o)), has=re=>re.test(w);
    if(has(/\b(leave|add|put|want) (?:a |some )?(gap|silence|space|pause|breath)\b|\bsilence\b/)) out.push({type:'transition',section:s.id,to:'kickdrop'});
    else if(has(/\bsnare ?rolls?|\brolls?\b/)) out.push({type:'transition',section:s.id,to:'snareroll'});
    else if(has(/\b(loop|repeat) (this|it|here)?\b/)&&!trk) out.push({type:'loop_section',section:s.id});
    else if(has(/\bplay (this|it|from here|from|the)\b/)&&!trk) out.push({type:'transport',do:'play',from:s.id});
    else if(has(/\b(longer|shorter)\b/)&&!trk) out.push({type:'section',do:has(/shorter/)?'shorter':'longer',section:s.id});
    else if(!tg.length) return null;
    else if(has(/\b(back to normal|reset|like before|as it was|original)\b/)) out.push({type:'automate_off',track,section:s.id});
    else if(has(/\b(bring|put|add|get) .*\b(back|in)\b|\bbring back\b|\bunmute\b/)) out.push({type:'parts',section:s.id,in:[track]});
    else if(!/\b(fade|wash|echo)/.test(w)&&has(/\b(take|leave|cut|pull|drop|get) .*\bout\b|\b(remove|mute|without|lose|kill|no)\b/)&&!has(/\b(filter|reverb|echo|delay)\b/)) out.push({type:'parts',section:s.id,out:[track]});
    else if(has(/\b(something else|something different|different|change|vary|another|new idea|new one)\b/)) out.push({type:'parts',section:s.id,vary:[track]});
    else if(/\bfade\b.*\bin\b/.test(words)) A('vol',{from:0,to:100*AK.vol.get(tg[0].t)}); else if(/\bfade\b/.test(words)) A('vol',{to:0});
    else if(has(/\b(open|opens|opening)\b/)) A('lp',{from:25,to:100}); else if(has(/\b(close|closes|closing|shut)\b/)) A('lp',{to:25});
    else if(has(/\bmuch darker\b/)) A('lp',{change:-32}); else if(has(/\b(darker|duller|muffled?|warmer|softer tone|less bright)\b/)) A('lp',{change:-20}); else if(has(/\b(brighter|sharper|less dark|crisper)\b/)) A('lp',{change:20});
    else if(has(/\bwash\w*\b/)) A('rev',{to:85}); else if(has(/\b(more|add|extra|bigger|lots of) .*\b(reverb|space|room)\b|\b(wetter|spacier)\b/)) A('rev',{change:25}); else if(has(/\b(no|less|remove|kill|without) .*\b(reverb|space)\b|\b(drier|dry)\b/)) A('rev',{change:-40});
    else if(has(/\b(throw|echo out)\b/)) A('dly',{from:80,to:80,last:lastN||1}); else if(has(/\b(more|add|extra) .*\b(echo|echoes|delay)\b/)) A('dly',{change:25}); else if(has(/\b(no|less|remove|kill|without) .*\b(echo|echoes|delay)\b/)) A('dly',{change:-40});
    else if(has(/\b(louder|bigger|harder|boost|turn .* up|up)\b/)) A('vol',{change:9}); else if(has(/\b(quieter|softer|lower|gentler|smaller|turn .* down|down)\b/)) A('vol',{change:-12});
    else return null; }
  return {actions:out}; }
