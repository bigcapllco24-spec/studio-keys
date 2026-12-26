
/* ---------- song actions: the single place where the assistant (AI or offline) changes the song ---------- */
const HAT_NOTES=[42,44,46];
const DRUM_WORD={kick:36,bd:36,snare:38,sd:38,clap:39,rim:37,rimshot:37,hat:42,hihat:42,'hi-hat':42,'closed hat':42,closedhat:42,ch:42,'open hat':46,openhat:46,oh:46,'pedal hat':44,shaker:44,tom:47,'low tom':45,'mid tom':47,'high tom':50,crash:49,ride:51,cowbell:56,perc:37,conga:45,dhol:45};
function drumEvents(style,L,hats){
  const S=STYLES[style]||STYLES.house, ev=patternEvents(S.drums,L,{swing:S.swing||0,seed:3}), hk=hats===undefined?S.hats:hats;
  if(hk && hk!=='none' && HATS[hk]) ev.push(...patternEvents(HATS[hk],L,{swing:S.swing||0,trapRolls:hk==='trap',seed:5}));
  return ev;
}
function findTrack(ref){
  if(!ref) return null; if(typeof ref==='object') return ref;
  const r=String(ref).toLowerCase().trim().replace(/^the /,'');
  const roleOf={drum:'drums',drums:'drums',beat:'drums',kick:'drums',hats:'drums',hat:'drums','hi-hats':'drums',hihats:'drums',bass:'bass',bassline:'bass',chords:'chords',chord:'chords',pad:'chords',pads:'chords',melody:'melody',lead:'melody',hook:'melody',vocal:'voice',vocals:'voice',voice:'voice',hum:'melody'}[r];
  return PROJ.tracks.find(t=>t.id===ref)||PROJ.tracks.find(t=>t.name.toLowerCase()===r)||(roleOf&&[...PROJ.tracks].reverse().find(t=>t.role===roleOf))||PROJ.tracks.find(t=>t.name.toLowerCase().includes(r))||PROJ.tracks.find(t=>{ const I=INST.get(t.inst); return I&&I.name.toLowerCase().includes(r); });
}
function resolveInst(name,want){
  if(!name) return null; if(INST.has(name)) return name;
  const n=String(name).toLowerCase().replace(/[_-]+/g,' ').trim(); let hit=null;
  const ok=I=>!want||(want==='drums'?I.drums:want==='bass'?I.cat==='Bass':!I.drums);
  for(const id of ORDER){ const I=INST.get(id); if(!ok(I)) continue; const nm=I.name.toLowerCase(); if(nm===n||id.toLowerCase()===n.replace(/ /g,'')) return id; if(!hit&&(nm.includes(n)||n.includes(nm))) hit=id; }
  if(!hit) for(const [k,re] of INST_WORDS){ if(re.test(n) && INST.get(k) && ok(INST.get(k))) return k; }
  if(!hit && want==='drums' && /808/.test(n)) return 'kit808';
  return hit;
}
function parsePitch(p){
  if(typeof p==='number') return clamp(Math.round(p),0,127);
  const m=/^\s*([A-Ga-g])\s*([#b♯♭]?)\s*(-?\d)\s*$/.exec(String(p||'')); if(!m) return null;
  return (+m[3]+1)*12+{c:0,d:2,e:4,f:5,g:7,a:9,b:11}[m[1].toLowerCase()]+(m[2]==='#'||m[2]==='♯'?1:m[2]==='b'||m[2]==='♭'?-1:0);
}
function parseKey(k){
  if(!k) return null; if(typeof k==='object'&&k.tonic!=null) return k;
  const m=/^\s*([A-Ga-g])\s*([#b♯♭]|sharp|flat)?\s*(major|minor|maj|min|m)?\s*$/i.exec(String(k)); if(!m) return null;
  const base={c:0,d:2,e:4,f:5,g:7,a:9,b:11}[m[1].toLowerCase()]+(/^(#|♯|sharp)$/i.test(m[2]||'')?1:/^(b|♭|flat)$/i.test(m[2]||'')?-1:0);
  return {tonic:mod(base,12),mode:/^(minor|min|m)$/i.test(m[3]||'')?'minor':m[3]?'major':'minor'};
}
function normAction(a){
  if(!a||typeof a!=='object') return null; if(a.type) return a;
  const k=Object.keys(a)[0]; if(!k) return null; const v=a[k];
  if(v&&typeof v==='object'&&!Array.isArray(v)) return Object.assign({type:k},v);
  const field={tempo:'bpm',bars:'bars',key:'key',style:'style',hats:'pattern',transport:'do',remove:'track',save:'name',new_project:'name',rename:'name'}[k]||'value';
  return {type:k,[field]:v};
}
const L_=()=>PROJ.bars*4;
/* quantize grid: "1/8", "1/16", "1/8t" or "1/8 triplets", "8th", "16th", "quarter"; a number is beats (0.25 = 1/16), or a note value
   when it is 3..64 (8 = 1/8). Nothing said: 1/16. */
function gridBeats(g){ if(g==null||g==='') return 0.25;
  if(typeof g==='number'||/^\s*\d*\.?\d+\s*$/.test(String(g))){ const n=+g; return n>=3&&n<=64?4/n:n>0&&n<=4?n:0.25; }
  const s=String(g).toLowerCase(), trip=/\btriplets?\b|\btrip\b|\d\s*t\b/.test(s); let m=s.match(/1\s*\/\s*(\d+)/)||s.match(/\b(\d+)(?:st|nd|rd|th|s)?\b/);
  let den=m?+m[1]:/quarter|crotchet/.test(s)?4:/half/.test(s)?2:/sixteenth/.test(s)?16:/eighth|quaver/.test(s)?8:trip?8:16;
  if(![1,2,4,8,16,32,64].includes(den)) den=16; return 4/den*(trip?2/3:1); }
function gridName(q){ for(const d of [1,2,4,8,16,32,64]){ if(Math.abs(4/d-q)<1e-6) return `1/${d} notes`; if(Math.abs(8/(3*d)-q)<1e-6) return `1/${d} triplets`; } return `${Math.round(q*1000)/1000} beats`; }
/* dB words shared by the replies and the chips, so they always say the same number: 2.8, 3, 5 */
function dbTxt(x){ const r=Math.round(Math.abs(+x||0)*10)/10; return r%1?r.toFixed(1):String(r); }
/* the dB a fader really moves for a step (gain is vol², so dB/40 is the fader step; full volume caps it) */
function faderDb(v0,db){ const v1=clamp(v0*Math.pow(10,clamp(+db,-24,12)/40),0,1); return v0>0&&v1>0?40*Math.log10(v1/v0):0; }
/* the whole song moves every part by the same dB; going up stops when the loudest part reaches full volume */
function songDbStep(db){ db=clamp(+db||0,-24,12); if(db<=0) return db; const top=Math.max(0,...PROJ.tracks.map(t=>t.vol>0?t.vol:0)); return top>0?Math.min(db,40*Math.log10(1/top)):0; }
/* genre names the AI sometimes joins up ("afrohouse", "ukgarage"), mapped to the studio's styles */
const STYLE_ALIAS={afrohouse:'afro',afrotech:'afro',afrobeat:'afro',afrobeats:'afro',ukgarage:'ukg',garage:'ukg',ukg:'ukg',lofihiphop:'lofi',lofihouse:'deephouse',chillhouse:'deephouse',deeptech:'techhouse',minimalhouse:'techhouse',minimaltechno:'techno',drumandbass:'dnb',drumnbass:'dnb',melodic:'melodichouse',boombap:'boombap',hiphop:'hiphop'};
const pickStyle=s=>{ if(!s) return null; if(STYLES[s]) return s; const k=String(s).toLowerCase().replace(/[^a-z0-9& ]+/g,'').replace(/\s+/g,''); if(STYLES[k]) return k; if(STYLE_ALIAS[k]) return STYLE_ALIAS[k]; return (STYLE_WORDS.find(([key,re])=>re.test(' '+String(s).toLowerCase()+' '))||[])[0]||null; };
let BATCH={}; const LAST_TEXT={text:''}; const LAST_TAKE={part:null};
function singPart(a){ const raw=String(a.part||a.role||a.track||'melody').toLowerCase(); return /voice|audio|note/.test(raw)&&!/melody/.test(raw)?'voice':/bass/.test(raw)?'bass':/chord|pad|harmon/.test(raw)?'chords':'melody'; }
const newSeed=()=>1+Math.floor(Math.random()*2e9);
function tasteArtist(){ const p=TASTE.profile; if(!p||!p.artists) return null; for(const a of p.artists){ const A=findArtist(a); if(A) return artistAs(A,a); } return null; }
/* style + artist for a request: named artist > named style > the song's vibe > the person's taste > house */
function resolveVibe(a){
  /* the AI sometimes invents a reference; only switch away from the song's vibe when the user actually named it */
  const said=normName(LAST_TEXT.text||''), named_=x=>{ const k=normName(x||''); return !said||!k||said.includes(k.split(' ')[0])||(findArtist(x)&&findArtist(x).names.some(n=>said.includes(normName(n)))); };
  if(PROJ.ref&&(a.ref||a.artist||a.like)&&!named_(a.ref||a.artist||a.like)){ a=Object.assign({},a,{ref:undefined,artist:undefined,like:undefined}); }
  if(PROJ.style&&a.style&&pickStyle(a.style)!==PROJ.style&&said&&!STYLE_WORDS.some(([k,re])=>k===pickStyle(a.style)&&re.test(' '+said+' '))) a=Object.assign({},a,{style:undefined});
  /* the user named a genre and no artist ("afro house beat", "lofi hip hop beat"): the AI's artist pick is dropped and the genre is used,
     so Keys never says or saves an artist the user didn't name (QA, 16 Nov) */
  { const w=a.ref||a.artist||a.like, RA=w&&!/playlist/i.test(w)?findArtist(w):null, said_=LAST_TEXT.text||'', sw=typeof askText==='function'?askText(said_):' '+said_.toLowerCase()+' ', gen=RA&&said_?STYLE_WORDS.find(([k,re])=>re.test(sw)):null;
    if(gen&&!artistAlias(RA,said_)&&!(PROJ.ref&&findArtist(PROJ.ref)===RA)) a=Object.assign({},a,{ref:undefined,artist:undefined,like:undefined,style:a.style||gen[0]}); }
  let artist=findArtist(a.ref||a.artist||a.like); let named=artist?null:pickStyle(a.style); /* a known artist decides the style; the AI's style guess is ignored */
  const pl=typeof findPlaylist==='function'?findPlaylist(a.playlist||(/playlist/i.test(a.ref||a.like||'')?(a.ref||a.like):null)):null;
  if(pl){ artist=artist||pl.artists.map(n=>artistAs(findArtist(n),n)).find(Boolean)||null; named=named||pl.style||(artist&&artist.style)||null; }
  if(!artist&&!named&&PROJ.ref) artist=findArtist(PROJ.ref);
  if(!artist&&!named&&!PROJ.style) artist=tasteArtist();
  /* the name the user said: "like Black Coffee" shows and saves Black Coffee, not the first name of the table row (Keinemusik) */
  if(artist) artist=artistAs(artist,LAST_TEXT.text,a.ref||a.artist||a.like,PROJ.ref,artist.name);
  const s=named||(artist&&artist.style)||PROJ.style||tasteStyle()||'house';
  return {s,artist};
}
function adoptVibe(s,artist,a,noKey){
  if(a.style||artist||!PROJ.style) PROJ.style=s;
  if(artist&&(a.ref||a.artist||a.like)) PROJ.ref=artist.name;
  const b=+a.bpm; if(b&&!BATCH.tempo&&Math.abs(b-BATCH.startBpm)>0.5) setTempo(b); else if(!PROJ.tracks.length&&!BATCH.tempo&&!BATCH.vibe) setTempo(artist?artist.bpm:STYLES[s].bpm);
  if(!noKey&&!PROJ.key&&!BATCH.key&&artist&&!PROJ.tracks.some(t=>t.role!=='drums')) setKey(parseKey(artist.key));
}
function ensureProg(force){ if(PROJ.prog&&!force) return; const k=projectKey(), list=PROGS[k.mode]||PROGS.minor; let p, n=0; do{ p=list[Math.floor(Math.random()*list.length)]; n++; }while(force&&PROJ.prog&&n<9&&p.join()===PROJ.prog.join()); PROJ.prog=p.slice(); }
const HAT_KIND={'8':'8th','8ths':'8th',eighth:'8th',eighths:'8th','8th':'8th','16':'16th','16ths':'16th',sixteenth:'16th',sixteenths:'16th','16th':'16th',quarters:'quarter',quarter:'quarter','4':'quarter',offbeat:'offbeat',offbeats:'offbeat',shuffle:'shuffle16',shuffled:'shuffle16',shuffle16:'shuffle16',trap:'trap',rolls:'rolls',roll:'rolls',drill:'drill',none:'none',off:'none',
  faster:'faster',quicker:'faster',busier:'faster',more:'faster',up:'faster',double:'faster',slower:'slower',fewer:'slower',less:'slower',calmer:'slower',down:'slower',half:'slower',simpler:'slower'};
/* hats one step faster or slower (QA, 28 Nov AI-15): quarter → 8th → 16th → 16ths with rolls; off-beats → off-beats with 16th ghosts → 16th;
   trap and drill hats (8ths with rolls) → 16ths with rolls. null at the top or the bottom (the reply says so). */
function hatStepOf(rec,dir){ const h=(rec&&rec.hats)||'8th', r=!!(rec&&rec.rolls)&&!/^(trap|drill|none)$/.test(h);
  if(dir>0) return r?null:h==='none'||h==='quarter'?{hats:'8th',rolls:false}:h==='offbeat'?{hats:'offbeat16',rolls:false}:h==='8th'||h==='offbeat16'?{hats:'16th',rolls:false}:h==='trap'||h==='drill'?{hats:'16th',rolls:true}:{rolls:true};
  return r?{rolls:false}:h==='16th'||h==='shuffle16'||h==='trap'||h==='drill'?{hats:'8th',rolls:false}:h==='offbeat16'?{hats:'offbeat',rolls:false}:h==='8th'?{hats:'quarter',rolls:false}:null; }
const HAT_WORD={offbeat:'off-beat hats',offbeat16:'off-beat hats with 16th ghosts','8th':'8th hats','16th':'16th hats',shuffle16:'shuffled 16th hats',trap:'trap hats with rolls',drill:'drill hats with rolls',quarter:'quarter-note hats',none:'no hats'};
/* straight 16ths are "rolling", only swung ones "shuffled" (AI-17: Black Coffee's beat said shuffled at 0% swing) */
const hatWord=rec=>{ const w=rec.hats==='shuffle16'&&(+rec.swing||0)<0.02?'rolling 16th hats':HAT_WORD[rec.hats]||'hats'; return w+(rec.rolls&&!/^(trap|drill|none)$/.test(rec.hats)?(/ with /.test(w)?' and rolls':' with rolls'):''); };
/* swing: a number (0..0.4, 0.333 = full triplet swing; above 1 it is a percent, 50 straight to 66 triplet), "58%",
   or words ("more", "less", "a bit more", "a bit less", "none"), stepped from the beat's current swing (curSwing).
   The user's own swing words win over the AI's number, once per request, so "less swing" always steps down. */
function swingOver(a,curSwing){
  if(BATCH.swing!=null) return a.swing==null?undefined:BATCH.swing;
  const said=typeof swingSaid==='function'?swingSaid(LAST_TEXT.text):null;
  const v=resolveSwing(said!=null?said:a.swing,curSwing); if(v!==undefined&&said!=null) BATCH.swing=v; return v; }
function grooveOver(a,curSwing,cur){
  const o={feel:a.feel!=null?(/half/i.test(String(a.feel))?'half':'normal'):undefined,kick:a.kick,back:a.back||(a.claps===true||a.clap===true?'clap':a.snare===true?'snare':undefined),open:a.open,shaker:a.shaker,ghost:a.ghost,swing:swingOver(a,curSwing),energy:a.energy,fill:a.fill,ride:a.ride};
  if(a.hats===false) o.hats='none'; else if(typeof a.hats==='string'){ const k=HAT_KIND[a.hats.toLowerCase()]||a.hats.toLowerCase(); if(k==='open') o.open=true; else if(k==='shaker') o.shaker=true; else if(k==='rolls') o.rolls=true; else if(k==='faster'||k==='slower'){ if(cur) Object.assign(o,hatStepOf(cur,k==='faster'?1:-1)||{}); } else { o.hats=k; o.rolls=false; } }
  const pw=[a.perc,a.percussion,a.congas===true?'congas':null].filter(x=>typeof x==='string').join(' ').toLowerCase();
  if(pw){ const set=[]; [[45,/conga|bongo|hand/],[37,/rim/],[47,/tom/],[56,/cowbell/],[50,/high tom|timbale/]].forEach(([n,re])=>{ if(re.test(pw)) set.push(n); }); if(set.length){ o.percSet=set; o.perc=set.length; } else o.perc=2; }
  else if(a.perc!=null) o.perc=clamp(Math.round(+a.perc),0,3);
  return o;
}
/* a new part is a new track; it replaces the last generated part of that kind only when asked (replace: true) */
function addPart(o,a){ const replace=a.replace===true||a.mode==='replace';
  if(replace){ const old=[...PROJ.tracks].reverse().find(t=>t.role===o.role&&t.kind==='notes'&&t.gen); if(old){ const t=addTrack(o,{replaceRole:o.role}); t.isNew=false; return t; } }
  if(o.name&&PROJ.tracks.some(t=>t.name===o.name)){ let k=2; while(PROJ.tracks.some(t=>t.name===o.name+' '+k)) k++; o.name=o.name+' '+k; }
  const t=addTrack(o); t.isNew=true; return t; }
function regenTrack(t,opts={}){
  if(!t||!t.gen) return null; const s=t.style||PROJ.style||'house', seed=opts.seed||newSeed();
  if(t.role==='drums'){ const rec=Object.assign({},t.recipe||grooveRecipe(s,findArtist(t.ref)),opts.recipe||{}); rec.energy=clamp(Math.round(+rec.energy||3),1,5); const g=makeGroove(rec,L_(),seed); Object.assign(t,{events:g.events,recipe:rec,seed,desc:g.desc}); return g.desc; }
  /* the chord rhythm a held sound was given (t.cs), the bass pattern a new take picked (t.bs) and simpler/busier/shorter (t.dens, t.art) stay (AI-9) */
  if(t.role==='bass'){ t.events=shapeEvents(t,genBass(s,L_(),seed,t.bs)); t.seed=seed; return 'a new bassline'; }
  if(t.role==='chords'){ t.events=shapeEvents(t,genChords(s,L_(),seed,t.cs)); t.seed=seed; return 'a new chord rhythm'; }
  if(t.role==='melody'){ t.events=shapeEvents(t,genMelody(L_(),seed,s)); t.seed=seed; return 'a new melody'; }
  return null;
}
/* ---------- AI-9: one part at a time, changed in place, with a memory of what changed (owner, 19 Nov) ----------
   A comment about one part changes only that part. "change/replace X" changes X on its own track (new notes or a new
   sound), never a second copy. "new chords" really changes the chords and keeps the melody; a generated bassline follows
   the new chords. Each request is remembered (ASSIST.changes, sent to the AI as "recent"), the part talked about last is
   the "focus" ("make it softer" right after the bass = the bass), and every part keeps its earlier versions this session
   ("go back to the previous chords", "no, the other one"). */
const ROMAN={major:['I','ii','iii','IV','V','vi','vii°'],minor:['i','ii°','III','iv','v','VI','VII']};
function romans(prog,mode){ const R=ROMAN[mode]||ROMAN.minor; return (prog||[]).map(d=>R[mod(d,7)]).join('–'); }
/* the chords the song plays now, bar by bar ("Am F C G"); spoken: "A minor, F, C, G" */
function chordList(){ try{ const {key,plan}=chordPlan(); return {key,list:plan.map(c=>{ const th=mod(c.pcs[1]-c.pcs[0],12), fi=mod(c.pcs[2]-c.pcs[0],12); return {root:c.root,q:fi===6?'dim':th===3?'m':'',deg:c.deg}; })}; }catch(e){ return null; } }
/* chord roots spelled for the key: flats in flat keys (F minor: D♭, not C♯), sharps in sharp keys (QA, 22 Nov) */
const PC_SHARP=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'], PC_FLAT=['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
const pcKey=(pc,k)=>{ const maj=k?mod(k.tonic+(k.mode==='minor'?3:0),12):0; return ([7,2,9,4,11].includes(maj)?PC_SHARP:PC_FLAT)[mod(pc,12)]; };
const pcSay=(pc,k)=>pcKey(pc,k).replace('♯',' sharp').replace('♭',' flat');
function chordsSaid(spoken){ const c=chordList(); if(!c||!PROJ.tracks.some(t=>t.role==='chords'||t.role==='bass')) return null; const L=c.list.slice(0,Math.min(c.list.length,8));
  const names=L.map(x=>spoken?pcSay(x.root,c.key)+(x.q==='m'?' minor':x.q==='dim'?' diminished':''):pcKey(x.root,c.key)+x.q);
  const R=ROMAN[c.key.mode]||ROMAN.minor; return spoken?names.join(', '):`${names.join(' ')} (${L.map(x=>R[x.deg]).join('–')}) in ${keyName(c.key)}`; }
/* which parts the user's words name: role words, or a track's own name ("the grand piano") */
const PART_SAID=[['drums',/\b(drums?|beat|kicks?|hats|hi ?hats?|snares?|claps?|groove|percussion|perc|shakers?|rims?|toms?|cymbals?|crash)\b/],['bass',/\b(bass ?lines?|bass|808s?|sub ?bass)\b/],['chords',/\b(chords?|pads?|harmony|progression)\b/],['melody',/\b(melod(?:y|ies)|lead|hook|riff|top ?line|arp|pluck)\b/],['voice',/\b(vocals?|voice ?notes?)\b/]];
const roleWord=w=>{ const s=' '+String(w||'').toLowerCase()+' '; return (PART_SAID.find(([k,re])=>re.test(s))||[])[0]||null; };
function partsSaid(text){ const P=protectSaid(text); text=P.rest; let s=' '+String(text||'').toLowerCase().replace(/hi[\s-]?hats?/g,'hats')+' '; const nm=String((typeof ASSIST!=='undefined'&&ASSIST.name)||'Keys').toLowerCase().replace(/[^a-z0-9 ]/g,''); if(nm) s=s.replace(new RegExp('\\b'+nm+'\\b','g'),' ');
  const out=new Set(PART_SAID.filter(([k,re])=>re.test(s)).map(x=>x[0])); PROJ.tracks.forEach(t=>{ const n=String(t.name||'').toLowerCase(); if(n.length>3&&!/^(drums|bassline|chords|melody)$/.test(n)&&s.includes(' '+n)) out.add(t.role); }); P.kept.forEach(r=>out.delete(r)); return out; }
/* parts the user praises or protects ("the drums are fine, just change the chords", "don't touch the drums", "the kick is great but…",
   "I like the chords", "keep the bass", "drums theek hai", "drums mat chhedo") are never changed, offline or on the AI path (owner, 22 Nov).
   kept: those parts; rest: the words with those clauses taken out (what the request is really about). A praised part is the target
   after all when the rest names no part ("the melody is good but too loud", "I love the bass but it's too loud"). */
/* Hinglish praise: "drums theek hai", "bass mast hai", "drums bahut acche hai", "chords kamaal ke hain" (QA, 22 Nov fix 4) */
const KEEP_HIN='(?:(?:bahut|bohot|bohat|bht|kaafi|kafi|ekdum|bilkul|sach me|sach mein|full)\\s+)*(?:theek|thik|badhiya|badiya|badhia|mast|accha|acha|achha|acche|achhe|ache|achche|achchhe|acchi|achhi|achi|achchhi|sahi|perfect|zabardast|kamaal|kamal|jhakaas|jhakas|solid|fire|op)(?:\\s+(?:ke|ki|ka))?\\s+(?:hai|he|h|hain|hai na|lag (?:raha|rahi|rahe) (?:hai|hain|h)|lagta hai|lagti hai|lagte hain?)';
const KEEP_PRAISE=new RegExp("\\b(?:is|are|was|were|'s|’s|its|it's|it is|theyre|they're|they are|sounds?|sounding|feels?|looks?|seems?)\\s+(?:(?:really|pretty|so|very|totally|just|actually|already|perfectly|quite|super|bloody|honestly|lowkey|kinda|absolutely|fully|straight|mad|hella|real|crazy|damn|freaking|still)\\s+)*(?:fine|great|good|perfect|ok|okay|cool|nice|sick|fire|dope|solid|alright|all right|amazing|awesome|lovely|spot on|on point|banging|bangin|sweet|tight|beautiful|gorgeous|excellent|brilliant|killer|sorted|right|vibing|a vibe|crazy(?!\\s+(?:loud|quiet|soft|busy|fast|slow|much|bright|dark|muddy|harsh|long|short))|insane|unreal|bomb|class|classy|legit|heat|magic|wicked|fantastic|incredible|lit|epic|mint|hitting(?!\\s+too)|bumping|cooking|grooving|popping|smacking|knocking|slapping|too good to (?:change|touch|lose|mess with|redo)|full|rich|fat|thick|lush|huge|massive)\\b|\\b(?:could(?:n'?t|nt| not)|can'?t|cannot)\\s+(?:be|sound|get)\\s+(?:any\\s+)?better\\b|\\b"+KEEP_HIN+"\\b");
const KEEP_ASK0=/\b(?:don'?t|dont|do not|never|no need to)\s+(?:touch|change|mess(?: with| up)?|alter|edit|redo|regenerate|tweak|move|modify|replace|lose|break|vary)\b|\b(?:leave|keep)\b(?!.*\bout\b)|\b(?:if|we|you|just|i)\s+(?:kept|keeping)\b|\b(?:chhod do|chhodo|chhod dena|waise hi rakho|aise hi rakho|same rakho)\b|\bmat\s+(?:chhed\w*|chhu\w*|badl\w*|badal\w*|chhoo\w*)\b|\b(?:rehne|rehnay)\s+do\b|^\s*(?:but\s+)?not\s+(?:the|my)\b|\b(?:except(?: for)?|apart from|other than|besides)\b/;
/* "dont make the bass louder", "i dont want new chords", "the drums dont need to change", "i wouldnt change the bass": that part stays
   (but "dont make it so loud" is a complaint; QA, 22 Nov fix 7) */
const KEEP_ASK=new RegExp(KEEP_ASK0.source+"|\\b(?:don'?t|dont|do not|never)\\s+(?:make|turn|give|add|put)\\b(?![^,.!?;]*\\b(?:so|too|this|that)\\s+(?:loud|quiet|soft|busy|bright|dark|boomy|muddy|harsh|much|weak)\\b)|\\b(?:i|we)\\s+(?:don'?t|dont|do not)\\s+(?:want|need)\\b(?![^,.!?;]*\\b(?:so|too|this|that)\\s+(?:loud|quiet|soft|busy|bright|dark|boomy|muddy|harsh|much|weak)\\b)|\\b(?:doesn'?t|doesnt|don'?t|dont|do not|does not)\\s+need\\s+(?:to\\s+)?(?:change|be changed|anything|work|touching)\\b|\\b(?:wouldn'?t|wouldnt|would not)\\s+(?:change|touch)\\b");
const KEEP_LIKE=/\b(?:i|we)\s+(?:really\s+|totally\s+|kinda\s+|do\s+)?(?:like|love|dig)\b/;
/* praise with no verb at the start of a clause ("nice bassline!", "sick drums,", "love those chords") and producer praise after a part
   ("the drums slap", "the beat bangs", "this kick hits hard"): the part is kept (QA, 22 Nov fix 2) */
const KEEP_PW='drums?|beat|kicks?|hats|snares?|claps?|groove|bass ?lines?|bass|808s?|sub|chords?|pads?|harmony|progression|melod(?:y|ies)|lead|hook|riff|top ?line|arp|vocals?|voice';
/* "never mind the drums change the bass": the drums are left as they are (QA, 22 Nov fix 8) */
const KEEP_NEVERMIND=new RegExp('\\bnever ?mind\\s+(?:about\\s+)?(?:the\\s+|my\\s+)?(?:'+KEEP_PW+')\\b','i');
const KEEP_ADJ=new RegExp('^\\s*(?:(?:oh|wow|yo|man|ok|okay|ah|damn)\\b[\\s,!]*)*(?:(?:i\\s+|we\\s+)?(?:really\\s+|totally\\s+)?(?:love|loving|like|liking|dig|digging|feeling)\\s+(?:the|that|this|those|these|my|your)|(?:(?:really|so|very|super|pretty|hella|mad|real)\\s+)*(?:nice|great|good|sick|fire|dope|lovely|sweet|killer|banging|bangin|solid|awesome|amazing|beautiful|gorgeous|perfect|wicked|brilliant|excellent|epic|insane|lit|cool|tight)(?:\\s+(?:the|that|this|those|these|my|your))?)\\s+(?:(?:new|little|lil)\\s+)?(?:'+KEEP_PW+')\\b');
const KEEP_SLAP=new RegExp('\\b(?:'+KEEP_PW+')\\s+(?:(?:really|just|totally|so|lowkey|kinda|actually|absolutely)\\s+)*(?:slaps?|slapping|bangs?|banging|knocks?|knocking|hits?\\s+(?:so\\s+|really\\s+)?hard|goes\\s+(?:so\\s+)?hard|go\\s+hard|going\\s+hard|go(?:es)?\\s+(?:so\\s+)?crazy|going\\s+crazy|rips?|ripping|rocks?|(?:is|are)\\s+(?:a\\s+)?(?:vibe|heat|hard|crazy|vibing))\\b');
const KEEP_IMP=/^\s*(?:(?:please|now|ok|okay|can you|could you|let'?s|let it|i want(?: the)?|make|get|have)\b)/;
/* "everything but the melody is too loud" / "everything except the melody should be quieter": the except part goes last,
   so the rest reads "everything should be quieter except the melody" */
function exceptNorm(t){ const P='(?:the |my )?(?:'+KEEP_PW+')(?:(?:\\s*,\\s*|\\s+and\\s+|\\s+or\\s+|\\s*&\\s*)(?:the |my )?(?:'+KEEP_PW+'))*';
  t=t.replace(new RegExp('\\b(everything|every part|all (?:the )?parts|all of it|the rest|all|the whole (?:song|mix|track))\\s+but\\s+(?=(?:the |my )?(?:'+KEEP_PW+')\\b)','i'),'$1 except ');
  const m=new RegExp('^(.*?\\b(?:everything|every part|all (?:the )?parts|all of it|the rest|all|the whole (?:song|mix|track)))\\s+((?:except(?: for)?|apart from|other than|besides)\\s+'+P+')\\s+((?:is|are|should|needs?|has|have|could|must|can|sounds?|feels?|gets?|go|goes|to)\\b.+?)([.!?]*)$','i').exec(t);
  return m?m[1]+' '+m[3]+' '+m[2]+m[4]:t; }
/* a phrase of praise that runs straight into the request ("great chords make the melody simpler", "the drums slap change the chords"):
   a comma after the praise, so it is its own clause */
/* spoken requests have no punctuation (Chrome speech): "ok cool the drums are sick try new chords", "the melody is perfect give me a new
   bassline", "dont touch the drums make the melody simpler", "leave the drums and bass alone change the melody". A comma goes after the
   filler ("ok cool"), after the praise ("…are sick") and after the protected list ("…drums alone") when a request or another part follows,
   so each is its own clause (QA, 22 Nov fix 3) */
const KEEP_REQ='(?:try|trying|change|give|make|new|swap|switch|replace|redo|rework|rewrite|regenerate|add|put|turn|let\'?s|lets|let|can|could|would|maybe|how about|what about|what if|i want|i need|i wanna|i\'?d like|we need|need|needs|do|get|bring|fix|tweak|vary|another|different|fresh|play|use|mute|remove|take|drop|lower|raise|boost|cut|simplify|thin|go|shorten|lengthen|transpose|move|show|tell|badlo|badal do|badal|karo|kar do|kardo|nayi|naya|naye|banao|lagao|daalo|hatao|chahiye|koi aur|dusr[aie])';
const KEEP_FILL='(?:(?:now|then|so|but|just|only|please|ok|okay|maybe|and|yeah|yo|bro|yaar|bhai|honestly|nah)\\s+)*';
const KEEP_ADJS='fine|great|good|perfect|ok|okay|cool|nice|sick|fire|dope|solid|alright|all right|amazing|awesome|lovely|spot on|on point|banging|bangin|sweet|tight|beautiful|gorgeous|excellent|brilliant|killer|sorted|right|bomb|hard|clean|super|incredible|insane|wicked|lit|vibing|a vibe|crazy|unreal|class|classy|legit|heat|magic|fantastic|epic|hitting|bumping|cooking|grooving|popping|smacking|knocking|slapping|too good to (?:change|touch|lose|mess with|redo)|full|rich|fat|thick|lush|huge|massive';
/* words that only fill a spoken sentence ("nice", "okay okay", "yo keys", "bro"): a request made only of them asks for nothing (QA, 22 Nov fix 4) */
const KEEP_FILLW='ok|okay|yeah|yes|yep|yo|alright|all right|cool|nice|great|sweet|right|man|wow|oh|hmm|um|uh|so|and|perfect|awesome|dope|sick|lovely|damn|bro|dude|nah|honestly|yaar|bhai|listen|hey|haan|well|look|now|thanks|thank you|lol|haha|for real|fr|tho|though|really|just|keys|love it|i love it|i like it|like that|nice one|good one|wah|waah|arre|accha|acha';
/* it / them / those / usko / unko after leave or don't touch: the part just praised or named ("the bassline is sick dont touch it") */
const KEEP_PRON='(?:it|them|those|these|that|this|em|usko|unko|isko|inko|use|unhe|inhe|ise)';
const KEEP_PRON_RE=new RegExp('\\b'+KEEP_PRON+'\\b');
const KEEP_PROT='(?:(?:you\\s+|we\\s+)?(?:don\'?t|dont|do not)\\s+need\\s+to\\s+(?:touch|change)|(?:i\\s+)?(?:wouldn\'?t|wouldnt|would not)\\s+(?:touch|change)|(?:please\\s+)?(?:don\'?t|dont|do not|never|no need to)\\s+(?:touch|change|mess with|mess up|alter|edit|redo|tweak|move|modify|replace|vary|regenerate|lose)|leave|keep|keeping|kept)';
/* a list of kept parts ("the drums the bass or the chords", "it or the drums"); it stops at a part that has its own request after it and no
   other part ("dont touch the drums chords badlo": the drums are kept, the chords change) */
const KEEP_LIST='(?:(?:(?:the|my|that|this|those|these)\\s+)?(?:'+KEEP_PW+')\\b|'+KEEP_PRON+'\\b)(?:(?:\\s*,\\s*|\\s+and\\s+|\\s+or\\s+|\\s*&\\s*|\\s+)(?:(?:the|my)\\s+)?(?:'+KEEP_PW+')\\b(?!\\s+(?:ko\\s+)?'+KEEP_REQ+'\\b(?![^,.!?;]*\\b(?:'+KEEP_PW+')\\b)))*';
const KEEP_NEXT='(?=\\s+'+KEEP_FILL+KEEP_REQ+'\\b|\\s+(?:and\\s+|but\\s+|now\\s+)?(?:the|my|that|this|those|these)\\s+(?:'+KEEP_PW+')\\b|\\s+'+KEEP_FILL+KEEP_PROT+'\\b|\\s+(?:usko|unko|isko|inko|ise|use|unhe|inhe)\\b)';
/* Hinglish keep: "chords ko mat chhedo", "usko rehne do", "drums aur bass waise hi rakho" */
const KEEP_HPROT='(?:ko\\s+)?(?:mat\\s+(?:chhed\\w*|chher\\w*|cher\\w*|chhu\\w*|chhoo\\w*|badl\\w*|badal\\w*|touch\\s+kar\\w*)|(?:waise|aise|vaise)\\s+hi\\s+(?:rehne do|rakho|chhodo|chhod do)|(?:rehne|rehnay|rehene)\\s+do|chhod do|chhodo|same rakho)';
const KEEP_HSUBJ='(?:(?:(?:the|my)\\s+)?(?:'+KEEP_PW+')(?:\\s*(?:aur|and|or|ya|,)\\s*(?:(?:the|my)\\s+)?(?:'+KEEP_PW+'))*|usko|unko|isko|inko|use|unhe|inhe|ise|ye|yeh|wo|woh|it|them|those)';
/* "and all", "and stuff" before "but" or the end only fill the sentence ("the beat is cool and all but the chords feel flat"): never "all but" */
/* "dont change anything except the chords", "keep everything but the bass": the except part is the one to change (QA, 22 Nov fix 4) */
const KEEP_INV=new RegExp('\\b(?:(?:please\\s+)?(?:don\'?t|dont|do not)\\s+(?:touch|change|mess with)\\s+(?:anything|everything|any of it|the rest)|(?:keep|leave)\\s+(?:everything|it all|all of it|the rest|all the rest|all))(?:\\s+else)?\\s+(?:except(?: for)?|but|apart from|other than|besides|save)\\s+((?:(?:the|my)\\s+)?(?:'+KEEP_PW+')(?:(?:\\s*,\\s*|\\s+and\\s+|\\s+or\\s+)(?:(?:the|my)\\s+)?(?:'+KEEP_PW+'))*)\\b','gi');
/* "everything else / the rest / the others / baaki sab" + praise or a keep: every part the request is NOT about ("make the bass quieter
   everything else is fine", "bass thoda kam karo baaki sab mast hai"; QA, 22 Nov fix 5) */
const KEEP_OTH='(?:everything else|anything else|every other (?:part|thing|bit|element|track|sound)s?|all (?:of )?the other (?:parts?|stuff|things?|bits?|elements?|tracks?|sounds?|ones)|all the others|all else|(?:the\\s+)?rest(?:\\s+of\\s+(?:it|the song|the track|the beat|the loop|the parts|them|everything|the mix))?|(?:the\\s+)?others|(?:the\\s+)?other (?:parts?|stuff|things?|bits?|elements?|tracks?|sounds?|ones)|(?:baaki|baki|baqi)(?:\\s+(?:sab|sabh|saare|sare|kuch|ka|ki|ke|parts?|cheezein|chizein))*)';
const KEEP_OTHP=KEEP_OTH+'\\s+(?:(?:(?:is|are|\'s|’s|sounds?|sounding|feels?|looks?|seems?|stays?|remains?|can stay|should stay|is all)\\s+)?(?:(?:really|pretty|so|very|totally|just|actually|already|perfectly|quite|super|honestly|still|mad|hella|all)\\s+)*(?:'+KEEP_ADJS+'|the same|as it is|as they are|untouched|good to go|slaps?|bangs?|hits|rocks|goes hard|go hard|works?|is working|vibes?|sits? (?:well|nicely|right))\\b(?!\\s+(?:loud|quiet|soft|busy|fast|slow|much|bright|dark|muddy|harsh|long|short|weak|boring|repetitive)\\b)|(?:ko\\s+)?(?:'+KEEP_HIN+'|'+KEEP_HPROT+'))';
const KEEP_OTHK=KEEP_PROT+'\\s+'+KEEP_OTH+'(?:\\s+(?:alone|as (?:it|they) (?:is|are)|the same|untouched|intact))?';
const KEEP_OTH_RE=new RegExp('^\\s*(?:(?:'+KEEP_FILLW+')\\s+)*(?:'+KEEP_OTHP+'|'+KEEP_OTHK+')(?:\\s+(?:'+KEEP_FILLW+'|to me|honestly|for real|btw|by the way|though|tho))*\\s*$','i');
/* "everything is good except the bass give me a new one", "keep everything the same except make the melody simpler", "dont change anything
   except the chords", "keep everything but the bass": the except part is the one to change, everything else is kept (QA, 22 Nov fix 4/5) */
const KEEP_EXC=new RegExp('\\b(?:(?:please\\s+)?(?:don\'?t|dont|do not)\\s+(?:touch|change|mess with)\\s+(?:anything|everything|any of it|the rest)|(?:keep|leave)\\s+(?:everything|it all|all of it|the rest|all the rest|all|the whole thing)(?:\\s+(?:the same|as it is|as is|like (?:it is|this|that)|alone|untouched))?|(?:everything|it all|its all|it\'s all|it is all|all|all of it|the rest)\\s+(?:(?:is|are|\'s|sounds?|feels?|looks?|seems?)\\s+)?(?:(?:really|pretty|so|very|totally|just|actually|already|super|mad|hella)\\s+)*(?:'+KEEP_ADJS+')(?:\\s+(?:to me|now|honestly|bro|yaar|man))*)(?:\\s+else)?\\s*,?\\s+(except(?: for)?|apart from|but|other than|besides|save for|minus|siwaay|siwa)\\s+','i');
/* except / apart from / other than / besides / but not / siwaay / chhod ke + a part (QA, 22 Nov fix 6, structural): when the words before it only
   praise or keep ("dont change a thing", "everything slaps", "love it all", "i like it all") that part is the one to change and everything else
   stays. When they change everything ("mute everything except the drums", "turn everything down except the drums") the part is the one left alone. */
const EXC_LIST='((?:(?:the|my)\\s+)?(?:'+KEEP_PW+')(?:(?:\\s*,\\s*|\\s+and\\s+|\\s+or\\s+|\\s+aur\\s+)(?:(?:the|my)\\s+)?(?:'+KEEP_PW+'))*)';
const EXC_ANY=new RegExp('\\b(?:except(?: for)?|apart from|other than|besides|but not|siwaay|siwaai|siwa|sivay)\\s+'+EXC_LIST+'\\b','i');
const EXC_PRAISE=new RegExp('\\b(?:'+KEEP_ADJS+'|slaps?|bangs?|hits|rocks|goes hard|love|loving|like|liking|dig|digging|keep|leave|happy with|mast|theek|thik|sahi|badhiya|kamaal|acche|achha|accha)\\b|\\b(?:don\'?t|dont|do not|never|no need to)\\s+(?:change|touch|mess with)\\b','i');
const EXC_CHANGE=/\b(mute|solo|unmute|turn|change|make|redo|swap|switch|replace|remove|delete|lower|raise|boost|cut|give|add|transpose|quantize|regenerate|put|set|bring|take|double|reverse|shift|move|drop|play|loop|copy|duplicate|export|download|quieter|louder|softer|reverb|delay|eq|compress|should|needs?|could)\b/i;
function excAny(t){
  /* Hinglish: "chords chhod ke baaki sab mast hai", "siwaay chords ke …", "chords ke alawa …" */
  t=t.replace(new RegExp('\\b'+EXC_LIST+'\\s+(?:ko\\s+)?(?:chhod ke|chhodke|chhod kar|ke siwa|ke siwaay|ke alawa|ke ilava|ke elawa)\\b','gi'),'except $1').replace(new RegExp('\\b(siwaay|siwaai|siwa|sivay)\\s+'+EXC_LIST+'\\s+ke\\b','gi'),'except $2');
  const m=EXC_ANY.exec(t); if(!m) return t; const before=t.slice(0,m.index);
  const ch=before.replace(/\b(?:don'?t|dont|do not|never|no need to)\s+\w+/gi,' ');
  if(!EXC_PRAISE.test(before)||EXC_CHANGE.test(ch)) return t;
  const tail=t.slice(m.index+m[0].length).replace(/^[\s,]*(?:(?:but|and|so|just|though|tho|bro|yaar)\b[\s,]*)*/i,'').replace(/[.!?\s]+$/,'');
  return (tail&&!/^(?:only|please|now|bro|yaar|na)$/i.test(tail)?m[1]+' '+tail:'change '+m[1])+', everything else is fine'; }
function excNorm(t){ t=excAny(t); const m=KEEP_EXC.exec(t); if(!m) return t; const before=t.slice(0,m.index), tail=t.slice(m.index+m[0].length).replace(/^\s*(?:that|the fact that)\s+/i,'');
  /* "… but too loud": "but" only when a part or a request follows */
  if(m[1].toLowerCase()==='but'&&!new RegExp('^\\s*(?:(?:the|my|that|this)\\s+)?(?:'+KEEP_PW+')\\b|^\\s*'+KEEP_FILL+KEEP_REQ+'\\b','i').test(tail)) return t;
  const only=new RegExp('^((?:(?:the|my)\\s+)?(?:'+KEEP_PW+')(?:(?:\\s*,\\s*|\\s+and\\s+|\\s+or\\s+)(?:(?:the|my)\\s+)?(?:'+KEEP_PW+'))*)(?:\\s+(?:only|please|now|bro|yaar))*\\s*[.!?]*\\s*$','i').exec(tail);
  return (before.trim()?before.replace(/[\s,]+$/,'')+', ':'')+(only?'change '+only[1]:tail.replace(/[.!?\s]+$/,''))+', everything else is fine'; }
const fillNorm=t=>excNorm(String(t||'')).replace(/\s+(?:and all|n all|and stuff|and that)\b(?=\s+(?:but|though|tho|yet)\b|\s*[,.!?;]|\s*$)/gi,'');
function speechComma(t){
  t=t.replace(new RegExp('('+KEEP_NEVERMIND.source+')(?=\\s+[a-z])','gi'),'$1,');
  /* "drums acche hai par thode loud hai", "melody acchi hai lekin thodi loud hai": par / lekin / magar = but, bas = just (QA, 22 Nov fix 7) */
  t=t.replace(new RegExp('(\\b'+KEEP_HIN+')\\s+(par|pr|lekin|lekn|magar|bas)\\b','gi'),(m,a,w)=>a+(/^bas$/i.test(w)?', just':', but')).replace(/\s+(?:lekin|magar)\s+/gi,', but ');
  t=t.replace(new RegExp('('+KEEP_DONE.source+')(?=\\s+[a-z])','gi'),'$1,');
  t=t.replace(new RegExp('\\b(?:'+KEEP_OTHP+'|'+KEEP_OTHK+')\\b','gi'),(m,off,str)=>(/[a-z0-9'’]\s*$/i.test(str.slice(0,off))?', ':'')+m+(/^\s*[a-z]/i.test(str.slice(off+m.length))?',':''));
  const nm=String((typeof ASSIST!=='undefined'&&ASSIST.name)||'Keys').toLowerCase().replace(/[^a-z0-9 ]/g,'').trim(), FW='ok|okay|yeah|yes|yep|yo|alright|all right|cool|nice|great|sweet|right|man|wow|oh|hmm|um|so|and|perfect|awesome|dope|sick|lovely|damn|bro|dude|nah|honestly|yaar|bhai|listen|hey|haan|well|look|keys'+(nm&&nm!=='keys'?'|'+nm:'');
  /* "ok cool the drums are sick", "nice the melody is great now", "okay okay the chords are fire", "yaar drums bahut acche hai":
     the filler is not praise of a part, and the praise after it still counts */
  t=t.replace(new RegExp('(^|[,.!?;]\\s*)((?:(?:'+FW+')\\b\\s*)+?)(?=(?:(?:the|that|this|those|these|my|your)\\s+)?(?:'+KEEP_PW+')\\s+(?:(?:(?:really|just|so|totally|actually|already|pretty|still)\\s+)*(?:is|are|was|were|\'s|’s|sounds?|sounding|feels?|looks?|seems?|slaps?|bangs?|knocks?|hits?|goes|go|rocks?)\\b|'+KEEP_HIN+'))','gi'),(m,a,b)=>a+b.replace(/\s+$/,'')+', ');
  /* praise in the middle or at the end ("make it simpler the drums are good though", "change the chords i love the drums",
     "bass badlo drums mast hai"): its own clause */
  const MIDNO=/\b(?:and|aur|ya|or|but|n|if|when|whether|why|how|what|think|thought|sure|guess|because|cause|coz|cuz|since|unless|until|till|while|hope|wish|whole)$/i;
  const mid=(re)=>{ t=t.replace(re,(m,a,off,str)=>MIDNO.test(str.slice(0,off+a.length))?m:a+', '); };
  mid(new RegExp('([a-z0-9\'’])\\s+(?=(?:the|my|that|this|those|these)\\s+(?:'+KEEP_PW+')\\s+(?:(?:really|just|so|totally|actually|already|pretty|still)\\s+)*(?:is|are|was|were|sounds?|feels?|looks?)\\s+(?:(?:really|pretty|so|very|totally|just|actually|already|perfectly|quite|super|honestly|still|mad|hella|real|lowkey|kinda|damn|freaking)\\s+)*(?:'+KEEP_ADJS+')\\b(?!\\s+(?:loud|quiet|soft|busy|fast|slow|much|bright|dark|muddy|harsh|long|short|weak|boring|repetitive|enough)\\b))','gi'));
  mid(new RegExp('([a-z0-9\'’])\\s+(?=(?:the\\s+)?(?:'+KEEP_PW+')\\s+'+KEEP_HIN+'\\b)','gi'));
  mid(new RegExp('([a-z0-9\'’])\\s+(?=(?:i|we)\\s+(?:really\\s+|totally\\s+)?(?:like|love|dig)\\s+(?:the|that|this|those|these|my)\\s+(?:'+KEEP_PW+')\\b)','gi'));
  /* "<part> is/are <praise>" + a request, another part or a keep: "the drums are fine try new chords", "the bassline is sick dont touch it" */
  t=t.replace(new RegExp('(\\b(?:is|are|was|were|\'s|’s|its|it\'s|theyre|they\'re|sounds?|sounding|feels?|looks?|seems?)\\s+(?:(?:really|pretty|so|very|totally|just|actually|already|perfectly|quite|super|bloody|honestly|still|mad|hella|real|lowkey|kinda|damn|freaking)\\s+)*(?:'+KEEP_ADJS+')\\b(?:\\s+(?:as (?:it|they) (?:is|are)|already|to me|man|bro|dude|yaar|bhai|honestly|for real|fr|for now|right now|now|though|tho|too|as well|the way (?:it|they) (?:is|are)))*)'+KEEP_NEXT,'gi'),'$1,');
  /* Hinglish praise + more words that name a part or ask: "drums theek hai chords badlo", "bass mast hai usko rehne do" */
  t=t.replace(new RegExp('(\\b'+KEEP_HIN+')(?=\\s+[^,.!?;]*\\b(?:'+KEEP_PW+'|badlo|badal\\w*|karo|kar do|banao|lagao|daalo|hatao|chahiye|nayi|naya|naye|usko|unko|isko|inko)\\b)','gi'),'$1,');
  /* Hinglish keep, wherever it is: "chords ko mat chhedo melody nayi do", "melody nayi do chords ko mat chhedo" */
  t=t.replace(new RegExp('\\b'+KEEP_HSUBJ+'\\s+'+KEEP_HPROT+'\\b','gi'),(m,off,str)=>(/[a-z0-9]\s*$/i.test(str.slice(0,off))?', ':'')+m+(/^\s*[a-z]/i.test(str.slice(off+m.length))?',':''));
  /* "the chords dont need to change make the bass quieter", "the drums can stay give me new chords": its own clause (QA, 22 Nov fix 7) */
  t=t.replace(new RegExp('(\\b(?:'+KEEP_PW+')\\s+(?:(?:don\'?t|dont|doesn\'?t|doesnt|do not|does not)\\s+need\\s+(?:to\\s+)?(?:change|be changed|anything|touching|work)|can stay(?: as (?:it is|they are)| the same)?|stays? the same))(?=\\s+[a-z])','gi'),'$1,');
  /* "dont touch the drums make the melody simpler", "leave the drums and bass alone change the melody", "dont touch it or the drums try new chords",
     "don't touch the drums the bass or the chords change the melody", "leave those make the bass bouncier" */
  t=t.replace(new RegExp('(\\b'+KEEP_PROT+'\\s+'+KEEP_LIST+'(?:\\s+(?:alone|as (?:it|they) (?:is|are)|intact|untouched|the same|too|as well|like (?:that|this|it is|they are)))?)(?=\\s+'+KEEP_FILL+KEEP_REQ+'\\b|\\s+(?:(?:the|my)\\s+)?(?:'+KEEP_PW+')\\s+(?:ko\\s+)?'+KEEP_REQ+'\\b)','gi'),'$1,');
  return t.replace(/,\s*,/g,','); }
/* "i love the drums and the chords new bassline please": the whole praised list is one clause (QA, 22 Nov fix 4) */
function praiseComma(t){ return t.replace(new RegExp('((?:^|[,.!?;]\\s*|\\b(?:and|but|so|now|then)\\s+)'+KEEP_ADJ.source.replace(/^\^\\s\*/,'')+'(?:\\s+(?:and|aur|or|&)\\s+(?:(?:the|my|that|this|those|these)\\s+)?(?:'+KEEP_PW+')\\b)*)(?!\\s*[,.!?;]|\\s*$)','gi'),'$1,')
    .replace(new RegExp('('+KEEP_SLAP.source+')(?!\\s*[,.!?;]|\\s*$)','gi'),'$1,'); }
const KEEP_NOT=/\b(previous|other one|old|older|last|first|original|before|earlier|better than)\b/;
const KEEP_SHAPE=/\b(louder|quieter|softer|simpler|busier|shorter|longer|brighter|darker|warmer|lower|higher|down|up|quiet|loud|simple|busy|tight(?:er)?|in key|in time|on beat|same key)\b/;
/* "so" and "just" before praise are part of it ("the melody is so good now", "the drums are just perfect"), not a new clause (QA, 22 Nov fix 4) */
const KEEP_SEP=new RegExp('(\\s*(?:[,;.!?]|\\s-\\s|\\b(?:but|and|though|although|however|only|while|whereas)\\b|\\b(?:so|just)\\b(?!\\s+(?:(?:really|very|so|damn|freaking)\\s+)?(?:'+KEEP_ADJS+'|much|many|loud|quiet|soft|busy|boring|bad|dark|bright|muddy|harsh|happy|sad|fast|slow|good)\\b))\\s*)');
const KEEP_MEMO=new Map();
const KEEP_SONGPRAISE=new RegExp('^(?:(?:'+KEEP_FILLW+')\\s+)*(?:(?:leave|keep)\\s+(?:it|that|this|them|everything|it all)(?:\\s+(?:like (?:that|this)|as it is|as they are|as is|the same|alone|there))?|(?:aise|waise|vaise)\\s+hi\\s+(?:rehne do|rakho|theek hai)|(?:everything|it all|all of it|the whole (?:thing|song|track|mix|loop)|the (?:song|track|mix|loop)|this (?:song|track|loop))\\s+(?:(?:is|are|\'s|sounds?|feels?|looks?|seems?)\\s+)?(?:(?:really|pretty|so|very|totally|just|actually|already|super|mad|hella|lowkey|kinda|damn|freaking|absolutely)\\s+)*(?:'+KEEP_ADJS+'|slaps?|bangs?|goes hard|hits hard|rocks)|(?:i|we)\\s+(?:really\\s+|totally\\s+)?(?:love|like|dig)\\s+(?:it|this|that|everything|the song|the track|the loop)|(?:sab|sab kuch|ye|yeh|gaana)\\s+'+KEEP_HIN+')(?:\\s+(?:'+KEEP_FILLW+'|now|already|to me|for real|honestly|as it is|the way it is))*$','i');
/* closing words after working on a part ("perfect thats it", "thats perfect keep it", "thats it bro thats the one") and praise of the whole
   song ("this sounds amazing", "love this", "its perfect", "dont change anything", "nice nice nice"): nothing changes (QA, 22 Nov fix 5).
   A bare "sounds good" or "ok cool" can mean yes to a question, so it is not one. */
/* "thats it for the drums", "we're done with the bass": that part is finished, so it stays (QA, 22 Nov fix 6) */
const KEEP_DONE=new RegExp('\\b(?:(?:thats|that\'s|that is)\\s+(?:it|enough|good|perfect|fine|done|good enough|sorted)|(?:we\'?re|were|we are|im|i\'?m|i am)\\s+(?:done|good|happy|sorted))\\s+(?:for|with|on)\\s+(?:the\\s+|my\\s+)?(?:'+KEEP_PW+')\\b','i');
const KEEP_CL='(?:(?:thats|that\'s|that is|this is|its|it\'s|it is)\\s+(?:(?:so|really|much|way|just|exactly|perfect|pretty)\\s+)*(?:it|the one|better|exactly it|what i wanted|exactly what i wanted|the vibe|a vibe|'+KEEP_ADJS+')|keep (?:it|that|this|them)(?: like (?:this|that)| that way| as it is| as is)?|(?:we\'?re|were|i\'?m|im) (?:done|good|happy)|done|nailed it|you nailed it|(?:i|we) (?:really )?(?:love|like) (?:it|this|that)(?: a lot| so much)?|love (?:it|this|that)|this (?:sounds?|is sounding|sounding|feels?|looks?) (?:(?:really|so|very|super|mad|hella|damn|pretty)\\s+)*(?:'+KEEP_ADJS+')|sounds? (?:(?:so|really|very|super|mad|hella|damn)\\s+)+(?:'+KEEP_ADJS+')|(?:please\\s+)?(?:don\'?t|dont|do not) (?:change|touch|add) (?:anything|a thing|it|that|this|any more|anything else|more)|this (?:track|song|beat|loop|one) (?:is|sounds) (?:(?:so|really|super|mad|hella)\\s+)*(?:'+KEEP_ADJS+')|(?:we are|we\'re|were) done|(?:i|we) (?:really )?(?:love|like) how (?:this|it|that|everything) (?:sounds|is sounding|feels|is)|(?:bas )?yahi chahiye(?: tha)?|bas yahi|'+KEEP_HIN+')';
const KEEP_CL_ONE=new RegExp('\\b'+KEEP_CL+'\\b','i'), KEEP_CL_ALL=new RegExp('^(?:(?:'+KEEP_FILLW+'|'+KEEP_CL+'|now|already|to me|honestly|for real|right there|there|ekdum|bilkul|bas|beautiful|gorgeous|lovely|amazing|awesome|brilliant|incredible|fantastic|wonderful|superb|excellent|magic|bliss)\\b[\\s,.!?]*)+$','i');
function closingSaid(t){ t=String(t||'').toLowerCase().replace(/[,.!?;]+/g,' ').replace(/\s+/g,' ').trim(); if(!t||!KEEP_CL_ALL.test(t)) return false; if(KEEP_CL_ONE.test(t)) return true;
  return (t.match(/\b(?:nice|great|perfect|amazing|awesome|sick|fire|dope|beautiful|lovely|sweet|brilliant|incredible|insane|wicked|lit|gorgeous|excellent|epic|killer|banging|unreal|fantastic)\b/g)||[]).length>=2; } /* "nice nice nice", never "ok cool" */
const KEEP_FILLONLY=()=>{ const nm=String((typeof ASSIST!=='undefined'&&ASSIST.name)||'').toLowerCase().replace(/[^a-z0-9 ]/g,'').trim(); return new RegExp('^[\\s,.!?;:-]*(?:(?:'+KEEP_FILLW+(nm?'|'+nm:'')+')\\b[\\s,.!?;:-]*)*$','i'); };
/* the part a sentence asks to change (QA, 22 Nov fix 6, structural): a part with a request word next to it ("make the drums louder", "swap the
   bass sound", "new chords"), a complaint after it ("the drums need more punch", "the melody could be a bit louder", "bass thoda kam karo"), or
   the part "it / them" points to after a request ("make it louder"). Praise and keep words never protect a part asked about like this. */
const ASK_BEFORE=/\b(?:make|making|give|change|try|swap|switch|replace|redo|rework|turn|put|bring|boost|cut|lower|raise|simplify|shorten|lengthen|tweak|fix|vary|mute|solo|unmute|remove|delete|add|new|another|different|fresh|darker|happier|sadder|brighter|busier|simpler|louder|quieter|softer|punchier|nayi|naya|naye|transpose|quantize|double|move|pan|compress)\b(?:\s+[\w'’]+){0,3}\s*$/;
const ASK_AFTER=/\b(?:needs?|could (?:be|use|do with|have|sound)|should (?:be|have|sound)|can be|too(?! good to)|(?:feels?|sounds?|is|are|'s) (?:a bit |a little |kinda |kind of |so |really |too |pretty )?(?:weak|flat|boring|thin|empty|off|muddy|harsh|dull|bland|plain|lifeless|repetitive|cheesy|annoying|messy|cluttered|busy|loud|quiet|bad|meh|wrong)|louder|quieter|softer|simpler|busier|shorter|longer|brighter|darker|warmer|happier|sadder|punchier|bouncier|karo|kar do|kardo|badlo|badal|banao|hatao)\b/;
const ASK_NEAR=/^\s*(?:[\w'’]+\s+)?(?:more|less|up|down|a bit|thoda|thodi)\b/;
const ASK_HIN=/\b(?:loud|boring|bore|tez|halka|halki|kam|zyada|jyada|dull|flat|weak|thin|muddy|harsh|bekar|bakwas|ajeeb|dheema|dheemi|bhaari|bhari|patla|patli|nahi|nai|lag rah[aei]|lagt[aei])\b/;
function askedParts(orig){ const out=new Set(); let last=null; const pron=/\b(?:it|them|they|those|these|usko|unko|isko|inko|unhe|inhe)\b/g;
  for(let ci=0;ci<orig.length;ci+=2){ const c=String(orig[ci]||'').toLowerCase().replace(/hi[\s-]?hats?/g,'hats'), sep=String(orig[ci-1]||'').toLowerCase(); if(!c.trim()) continue; const M=[];
    PART_SAID.forEach(([k,re])=>{ const g=new RegExp(re.source,'g'); let x; while((x=g.exec(c))) M.push({k,s:x.index,e:x.index+x[0].length}); });
    { let x; pron.lastIndex=0; while((x=pron.exec(c))){ if(/^\s+all\b/.test(c.slice(x.index+x[0].length))||/\b(?:all|whole) of\s+$/.test(c.slice(0,x.index))) continue; M.push({k:null,s:x.index,e:x.index+x[0].length}); } }
    M.sort((a,b)=>a.s-b.s);
    /* "drums acche hai, but thode loud hai", "the bass is nice but its too loud": a complaint after but / par / lekin is about the part just praised */
    if(last&&!M.some(m=>m.k)&&/\b(?:but|though|however|just)\b/.test(sep)&&!/\b(?:don'?t|dont|do not|never|not)\b/.test(c)&&(ASK_AFTER.test(c)||ASK_HIN.test(c)||ASK_NEAR.test(c))) out.add(last);
    M.forEach((m,i)=>{ const before=c.slice(i?M[i-1].e:0,m.s), after=c.slice(m.e,i+1<M.length?M[i+1].s:c.length); let k=m.k;
      if(!k) k=last||(typeof ASSIST!=='undefined'&&ASSIST.focus)||null; else last=k; if(!k) return;
      /* "make everything quieter except the drums", "everything except the melody should be quieter": the part after except is left alone */
      const exc=/\b(?:except(?: for)?|apart from|other than|besides|but not|siwaay|siwa)\b/.test(before);
      /* "dont make the bass louder", "the drums dont need to change": nothing is asked */
      const negB=/\b(?:don'?t|dont|do not|never|no need to|wouldn'?t|wouldnt)\b/.test(c.slice(0,m.s)), negA=/^\s*(?:[\w'’]+\s+){0,2}(?:don'?t|dont|doesn'?t|doesnt|do not|does not|never|no need)\b/.test(after);
      /* the request verb closest to the part ("…dont need to change make the bass quieter": "make", not "change") */
      const mb=(()=>{ let x, lastM=null; const g=new RegExp(ASK_BEFORE.source.split('(?:\\s+[')[0],'g'); while((x=g.exec(before))) lastM=x; return lastM&&/^(?:\s+[\w'’]+){0,3}\s*$/.test(before.slice(lastM.index+lastM[0].length))?lastM:null; })();
      const neg=mb&&/\b(?:don'?t|dont|do not|never|no need to|not|mat|leave|keep|wouldn'?t|wouldnt|would not)\s*(?:[\w'’]+\s*){0,2}$/.test(before.slice(0,mb.index));
      const asks=!exc&&(mb&&!neg||m.k&&!negB&&!negA&&!/\bmat\b/.test(after)&&(ASK_AFTER.test(after)||ASK_NEAR.test(after)));
      if(asks) out.add(k); }); }
  return out; }
/* Keys' last reply asked something ("Want me to turn the bass up 3 dB?"): "thats perfect", "nice" are a yes, not praise (QA, 22 Nov fix 6) */
function askedLast(){ try{ if(typeof ASSIST==='undefined'||!ASSIST.engine) return false; const h=ASSIST.history||[]; for(let i=h.length-1;i>=0;i--) if(h[i].role==='assistant') return /\?\s*$|\b(?:want me to|should i|shall i|how about|do you want|would you like|ready for)\b/i.test(String(h[i].content||'').trim()); }catch(e){} return false; }
function protectSaid(text){ text=String(text||''); const qp=askedLast(), key=text+'\u0001'+((typeof ASSIST!=='undefined'&&ASSIST.focus)||'')+'\u0001'+(typeof PROJ!=='undefined'?PROJ.tracks.map(t=>t.role).join():'')+'\u0001'+qp; if(KEEP_MEMO.has(key)) return KEEP_MEMO.get(key); let others=false;
  text=praiseComma(speechComma(exceptNorm(fillNorm(text))));
  const orig=text.split(KEEP_SEP), kept=new Set(), drop=new Set(), cut=new Map(), praised=new Set(), rOf=new Map(); let pending=[], after=false, lastKept=[];
  const low=c=>String(c||'').toLowerCase().replace(/hi[\s-]?hats?/g,'hats'), roles0=c=>PART_SAID.filter(([k,re])=>re.test(' '+low(c)+' ')).map(x=>x[0]), roles=(c,j)=>j!=null&&rOf.has(j)?rOf.get(j):roles0(c);
  for(let i=0;i<orig.length;i+=2){ const c=low(orig[i]); let R=roles0(c);
    /* "dont touch it", "leave those", "usko rehne do", "keep them": the parts just praised or kept (QA, 22 Nov fix 4) */
    if(!R.length&&lastKept.length&&(KEEP_PRON_RE.test(c)||/^\s*(?:(?:just|bas|so|and)\s+)*(?:mat\s+(?:chhed\w*|chhu\w*|chhoo\w*|badl\w*|badal\w*)|rehne do|waise hi rakho|aise hi rakho|chhod do|chhodo|(?:please\s+)?(?:don'?t|dont|do not)\s+(?:touch|change)|leave alone|keep as is)\s*$/.test(c))&&KEEP_ASK.test(c)){ R=lastKept.slice(); rOf.set(i,R); }
    if(!c.trim()) continue; /* ", just": nothing between two separators */
    if(KEEP_OTH_RE.test(c)){ drop.add(i); others=true; pending=[]; continue; } /* "everything else is fine": the parts not asked about, below */
    /* "the drums and the bass are fine": a half with only a part in it goes with the clause after it;
       "keep the drums and bass, …", "leave the drums, bass and chords alone": a list after keep/leave/don't touch keeps every part in it */
    if(R.length&&!c.replace(/\b(the|my|your|that|this|those|these|and|aur|or|ya|both|all|alone|too|as well|intact|untouched|the same|as (?:it|they) (?:is|are)|yo|bro|ok|okay|so|nah|honestly|yaar|bhai|man|dude|keys|kick|drums?|beat|hats|snares?|claps?|bass ?lines?|bass|808s?|chords?|pads?|melod(?:y|ies)|lead|hook)\b|&/g,'').trim()){
      if(after&&/^\s*(?:,|and|&|or)?\s*$/i.test(orig[i-1]||'')){ drop.add(i); R.forEach(r=>kept.add(r)); continue; }
      pending.push(i); continue; }
    /* "change everything except the drums": the drums stay, the rest of the clause is the request */
    const ex=/\b(?:except(?: for)?|apart from|other than|besides|but not)\s+(?:the |my )?/.exec(c);
    if(ex){ const RA=roles(c.slice(ex.index)); if(RA.length){ RA.forEach(r=>kept.add(r)); if(roles(c.slice(0,ex.index)).length||c.slice(0,ex.index).trim()) cut.set(i,orig[i].slice(0,ex.index));
        /* "except bass sab kuch thoda kam karo" (from "bass ko chhod ke …"): the words after the part are the request (QA, 22 Nov fix 7) */
        else { const m2=new RegExp('^\\s*(?:except(?: for)?|apart from|other than|besides|but not)\\s+'+EXC_LIST,'i').exec(orig[i].slice(ex.index)), tail=m2?orig[i].slice(ex.index+m2[0].length).trim():''; if(tail) cut.set(i,tail); else drop.add(i); } } pending=[]; continue; }
    const praise=R.length&&!KEEP_NOT.test(c)&&(KEEP_DONE.test(c)||KEEP_PRAISE.test(c)&&!/\b(not|isn'?t|aren'?t|wasn'?t|too)\b/.test(c.replace(/\btoo good to \w+|\b(?:could(?:n'?t|nt| not)|can'?t|cannot)\s+(?:be|sound|get)\s+(?:any\s+)?better\b/g,''))||KEEP_LIKE.test(c)&&!/\b(don'?t|do not|didn'?t|would|'d)\b/.test(c)
      ||(KEEP_ADJ.test(c)||KEEP_SLAP.test(c))&&!KEEP_IMP.test(c)&&!/\b(not|too|more|less|harder|er)\b/.test(c));
    const ask=R.length&&!KEEP_NOT.test(c)&&(KEEP_ASK.test(c)||KEEP_NEVERMIND.test(c))&&!(/\b(keep|leave)\b/.test(c)&&KEEP_SHAPE.test(c));
    if(!praise&&!ask){ pending=[]; after=false; continue; }
    const P=pending.concat([i]); P.forEach(j=>{ drop.add(j); roles(orig[j],j).forEach(r=>{ kept.add(r); if(praise&&!ask) praised.add(r); }); }); lastKept=[...new Set(P.flatMap(j=>roles(orig[j],j)))]; pending=[]; after=true; }
  /* rest: the words without the praised clauses; "except the drums" stays in it (the parser knows "mute everything except the drums"),
     but its part doesn't count as one the rest is about */
  const join=useCut=>{ const out=[]; for(let i=0;i<orig.length;i+=2){ if(drop.has(i)) continue; if(out.length) out.push(orig[i-1]||' '); out.push(useCut&&cut.has(i)?cut.get(i):orig[i]||''); }
    return out.join('').replace(/^\s*(?:(?:ok|okay|yeah|yes|yep|yo|alright|cool|nice|great|sweet|man|wow|oh|hmm|um|so|perfect|awesome|dope|sick|lovely|damn|bro|dude)\b\s*)+,\s*/i,'').replace(/^[\s,;.!?-]*(?:(?:but|and|just|though|so|only|however)\b[\s,]*)*/i,'').replace(/[\s,;-]+$/,'').trim(); };
  /* praise of the whole song with no request ("everything sounds great", "this is fire", "i love it"): every part stays (QA, 22 Nov fix 4) */
  const asked=askedParts(orig);
  if(asked.size) [...drop].forEach(i=>{ if(roles(orig[i],i).some(r=>asked.has(r))&&!KEEP_OTH_RE.test(low(orig[i]))) drop.delete(i); });
  /* "no", "nah leave it", "no thanks", "nahi rehne do", "actually no keep it" (after Keys asks): nothing changes, whatever the AI sends (QA, 22 Nov fix 7) */
  { const nm=/^\s*(?:(?:actually|um|uh|hmm|oh|nah)\s+)*(?:(?:no|nah|nope|nahi|nahin|nai|naa)\b[\s,.!]*)+(.*)$/i.exec(low(key.split('\u0001')[0]).replace(/^\s*(?:not now|not yet|maybe later|abhi nahi|baad me|baad mein)\b/,'no $&')), rem=nm?nm[1].replace(/[,.!?]+/g,' ').replace(/\s+/g,' ').trim():null;
    if(nm&&(!rem||closingSaid(rem)||KEEP_FILLONLY().test(rem)||KEEP_SONGPRAISE.test(rem)||/^(?:thanks|thank you|no thanks|leave it|keep it|its fine|it'?s fine|its good|it'?s good|its ok|it'?s ok|its okay|not now|maybe later|later|rehne do|mat karo|chhodo|chhod do|let it be|its perfect|it'?s perfect|thats fine|that'?s fine|all good|i'?m good|im good|we'?re good)\b/.test(rem))&&typeof PROJ!=='undefined'){
      PROJ.tracks.forEach(t=>{ if(t.kind==='notes'&&t.role) kept.add(t.role); }); if(kept.size){ const v={kept,rest:'',restCut:'',song:true,no:true}; KEEP_MEMO.set(key,v); return v; } } }
  if(!qp&&!kept.size&&!drop.size&&!cut.size&&(KEEP_SONGPRAISE.test(low(text).replace(/[,.!?;]+/g,' ').replace(/\s+/g,' ').trim())||closingSaid(text))&&typeof PROJ!=='undefined'){ PROJ.tracks.forEach(t=>{ if(t.kind==='notes'&&t.role) kept.add(t.role); }); if(kept.size){ const v={kept,rest:'',restCut:'',song:true}; KEEP_MEMO.set(key,v); return v; } }
  let rest=drop.size||cut.size?join(false):text, restCut=cut.size?join(true):rest;
  /* what is left is only filler ("nice", "okay okay", "yo keys", "bro"): pure praise, nothing to change */
  if(kept.size&&(KEEP_FILLONLY().test(rest)||new RegExp('^[\\s,]*(?:(?:and|so|really|very|super|nice and|too|now|as well)\\s+)*(?:(?:'+KEEP_ADJS+'|warm|deep|smooth|crisp|punchy|wide|big|groovy|bouncy|bright|chunky|silky)\\b[\\s,]*(?:(?:and|too|now|as well|also)\\b[\\s,]*)*)+$','i').test(rest))){ rest=''; restCut=''; }
  /* "make the bass quieter everything else is fine": every part but the one asked about (named, or the focus for "make it quieter") is kept */
  if(others&&typeof PROJ!=='undefined'){ const T=new Set(roles(restCut).concat([...asked])), lr=low(restCut); if(!T.size&&ASSIST.focus&&(BACK_SAID.test(lr)||BARE_LEVEL.test(lr)||KEEP_SHAPE.test(lr))) T.add(ASSIST.focus);
    if(!rest.trim()) PROJ.tracks.forEach(t=>{ if(t.kind==='notes'&&t.role) kept.add(t.role); });
    else if(T.size){ PROJ.tracks.forEach(t=>{ if(t.kind==='notes'&&t.role&&!T.has(t.role)) kept.add(t.role); }); T.forEach(r=>kept.delete(r)); } }
  const restRoles=new Set(roles(restCut)), song=SONG_SAID.test(low(restCut));
  /* the rest is about that same part ("the kick is great but the snare is too loud"), or about no part at all after praise: it is the target */
  restRoles.forEach(r=>kept.delete(r));
  if(rest&&!restRoles.size&&!song&&praised.size){ praised.forEach(r=>kept.delete(r)); }
  asked.forEach(r=>kept.delete(r)); /* a part the words ask to change is never protected */
  const v={kept,rest:kept.size||restRoles.size||others?rest:text,restCut:kept.size||restRoles.size||others?restCut:text,others:others&&kept.size>0,song:others&&!rest.trim()&&kept.size>0,asked}; if(KEEP_MEMO.size>40) KEEP_MEMO.clear(); KEEP_MEMO.set(key,v); return v; }
const keptTxt=kept=>{ const L=[...kept].map(r=>'the '+(ROLE_TXT[r]||r)); return 'Kept '+(L.length>1?L.slice(0,-1).join(', ')+' and '+L[L.length-1]:L[0])+(L.length>1||[...kept][0]==='drums'||[...kept][0]==='chords'?' as they are.':' as it is.'); };
/* "it all", "all of it", "the whole thing", "them all" are the whole song, never the part just worked on (QA, 22 Nov fix 8) */
const SONG_SAID=/\b(everything|every part|all (?:the )?parts|(?:whole|entire|full) (?:song|track|mix|thing)|the song|the mix|the rest|all of it|it all|them all|all of them|master)\b/;
const BACK_SAID0=/\b(it|that|this|them|those|another( one)?|one more|new one|the other one|previous one|last one)\b/;
const ALL_IT=/\b(?:it all|all of it|them all|all of them|the whole thing|(?:the )?whole (?:song|track|loop|mix))\b/g;
const BACK_SAID={ test:t=>BACK_SAID0.test(String(t||'').replace(ALL_IT,' ')) };
const ADD_SAID=/\b(add|adding|layer|another|second|extra|also|too|as well|on top|double|bring in|throw in|plus|new track|one more)\b/;
const CHANGE_SAID=/\b(change|replace|redo|swap|switch|rework|rewrite|regenerate|new|different|other|fresh)\b/;
/* "the bass", "the chords": the part a word means (its newest track), or the focus when nothing is named */
const partTrack=role=>[...PROJ.tracks].reverse().find(t=>t.role===role&&t.kind==='notes');
/* actions that rewrite, regenerate or replace a part; mixing and effects are never dropped here */
const PART_ACTS=new Set(['vary','add_drums','add_bass','add_chords','add_melody','hats','groove','drum_pattern','notes','instrument','convert','transpose','quantize','remove','reshape','revert']);
function actRole(a){ const m=/^add_(drums|bass|chords|melody)$/.exec(a.type); if(m) return m[1];
  if(a.type==='hats'||a.type==='drum_pattern') return 'drums';
  const t=a.track!=null&&a.track!==''?findTrack(a.track):null; if(t) return t.role;
  if(a.type==='groove'||a.type==='vary') return roleWord(a.track)||'drums';
  return roleWord(a.track)||roleWord(a.role)||null; }
const ROLE_TXT={drums:'drums',bass:'bassline',chords:'chords',melody:'melody',voice:'vocal'};
/* the guard: the parts this request is about (named, or the focus for "make it softer"); actions that rewrite other parts are
   dropped, "another one" goes to the part just added or named, and "change the chords" changes the Chords track in place */
const SONG_TRACK=/^(all|song|the song|whole song|the whole song|everything|every part|mix|the mix|master|all tracks|tracks)$/i;
/* a one-word follow-up ("louder", "a bit softer", "simpler") right after a part: that part (QA, 22 Nov) */
const BARE_LEVEL=/^\s*(?:(?:ok|okay|now|and|maybe|bit|a bit|a little|little|slightly|even|just)\s+)*(?:louder|softer|quieter|brighter|darker|warmer|simpler|busier|shorter|longer|lower|higher|punchier)(?:\s+(?:please|still|again|than that|a bit|a little|bit|more|now))*\s*[.!?]?\s*$/i;
/* a song-wide mix or effect sent for a one-part comment, moved onto that part; an absolute volume that would go the wrong way is a 3 dB step */
const volDir=said=>/\b(softer|quieter|more quiet|down|lower|less|too loud|too much|kam)\b/i.test(said)?-1:/\b(louder|up|boost|more|too quiet|too soft|can'?t hear|cannot hear|barely hear|not loud enough|badhao)\b/i.test(said)?1:0;
/* an absolute volume that goes against the words ("the melody is too quiet" sent as volume 20 from 40): a 3 dB step the right way */
function volFix(a,T,said){ if(a.type!=='mix'||a.volume==null||!T) return a; const dir=volDir(said); if(dir&&Math.sign(+a.volume-T.vol*100)!==dir){ const b=Object.assign({},a); delete b.volume; b.db=dir*3; return b; } return a; }
function ontoPart(a,T,said){ return volFix(Object.assign({},a,{track:T.id}),T,said); }
/* "make it half time" and "make the hats faster" mean one thing (QA, 28 Nov AI-15). Only the AI's wrong bits are replaced: a dubstep style or
   vibe for "half time", a tempo change the user didn't ask for (no number, bpm or tempo said), kick "halftime" (the feel), a new beat for
   a feel or hats comment, and plain hats for faster/slower words. Everything else the AI sent stays (a tempo they named, an open hat, claps,
   other parts), and the feel or hat step is added when the AI forgot it. */
const GROOVE_KEEP=['open','claps','clap','snare','shaker','ghost','swing','energy','change','perc','percussion','congas','fill','ride','back'];
function feelFix(list,said){ if(typeof feelSaid!=='function'||!list) return list; const tt=askText(said), feelW=feelSaid(tt), hatW=hatStepSaid(tt); if(!feelW&&!hatW) return list;
  const hasBeat=PROJ.tracks.some(t=>t.role==='drums'&&t.recipe), newBeat=/\b(a|an|new|another|different|fresh|other)\s+(?:[a-z-]+\s+){0,3}(beat|drums|groove|drum beat|loop)\b/.test(tt)||!hasBeat;
  const tempoSaid=/\bbpm\b|\btempo\b|\bspeed\b|\b\d{2,3}\b/.test(tt), dub=/\bdubstep\b/.test(tt), again=/\b(another|different|new one|one more|switch it up|change it up)\b/.test(tt);
  const grooveOf=a=>{ const g={type:'groove',track:'drums'}; GROOVE_KEEP.forEach(k=>{ if(a[k]!=null) g[k]=a[k]; }); return g; };
  /* the tempo: a number the user said is the tempo; "keep the tempo" never changes it; with half time, an AI tempo near half or double the
     current one is the AI halving the song and is dropped; "a bit slower / faster" is the usual 5 BPM step (AI-15 fix 2) */
  const cur=Math.round(CTRL.bpm), um=tt.match(/\b(\d{2,3}(?:\.\d)?)\s*bpm\b/)||tt.match(/\b(?:tempo|bpm|speed)\s+(?:down |up )?(?:to |at |of |on )?(\d{2,3})\b/)||tt.match(/\b(?:at|to)\s+(\d{2,3})\b(?!\s*(?:%|percent|bars?|beats?|db|hz))/), userBpm=um&&+um[1]>=40&&+um[1]<=250?+um[1]:null;
  const keepT=/\b(keep|same|hold|leave|don'?t change|do not change|not change)( the| my| this)? (tempo|bpm|speed)\b|\b(tempo|bpm|speed) (the same|as it is|stays)\b/.test(tt);
  const stepW=tt.replace(/\b(faster|slower|quicker|busier|calmer)\s+(the\s+|my\s+)?hats\b|\bhats\b( [a-z]+){0,3} (faster|slower|quicker)\b/g,' '), tStep=(feelW||hatW)&&!userBpm&&!keepT&&/\b(slower|slow (it )?down|faster|speed (it )?up|quicker)\b/.test(stepW)?cur+(/\b(slower|slow (it )?down)\b/.test(stepW)?-5:5)*(/\b(a lot|much|way)\b/.test(stepW)?2:1):null;
  const halfish=b=>Math.abs(b-cur/2)<=cur*0.08||Math.abs(b-cur*2)<=cur*0.08;
  let tempoDone=false;
  let out=[]; for(let a of list){ a=Object.assign({},a);
    if((feelW||hatW)&&a.type==='tempo'&&hasBeat){ if(keepT||tempoDone) continue; const want=userBpm||tStep;
      if(want){ a.bpm=want; tempoDone=true; } else if(!tempoSaid||feelW&&halfish(+a.bpm)||hatW&&!feelW) continue; else tempoDone=true;
      a.words=true; } /* the tempo the words named stays, even with a one-part comment ("faster hats at 128", AI-15 fix 3) */
    if(feelW){
      if(/^(style|vibe)$/.test(a.type)&&!a.ref&&!a.artist&&pickStyle(a.style||a.value)==='dubstep'&&!dub&&hasBeat) continue;
      if(a.type==='vary'&&hasBeat&&!again&&(!a.track||roleWord(a.track)==='drums'||/drum|beat/i.test(String(a.track)))) continue;
      if(a.type==='groove'&&a.kick==='halftime'){ delete a.kick; if(a.feel==null) a.feel=feelW; }
      if(a.type==='add_drums'&&hasBeat&&!newBeat){ a=Object.assign(grooveOf(a),{feel:feelW}); }
      else if(a.type==='add_drums'&&feelW==='half'&&a.feel==null) a.feel='half'; }
    if(hatW){
      if(a.type==='hats') a.pattern=hatW;
      if(a.type==='groove'&&typeof a.hats==='string') a.hats=hatW;
      if(a.type==='add_drums'&&hasBeat&&!newBeat&&!feelW){ const g=grooveOf(a); out.push({type:'hats',pattern:hatW}); if(Object.keys(g).length>2) out.push(g); continue; }
      if(a.type==='vary'&&hasBeat&&!again&&(!a.track||roleWord(a.track)==='drums')) continue; }
    out.push(a); }
  /* one feel change per request (a second one would only say "already"); the feel or hat step the words asked for is always there */
  out.forEach(a=>{ if(a.type==='groove'&&a.feel!=null||a.type==='hats'&&hatW) a.words=true; });
  let seen=false; out=out.filter(a=>{ if(a.type!=='groove'||a.feel==null) return true; if(seen){ delete a.feel; return Object.keys(a).some(k=>!/^(type|track|seg|words)$/.test(k)); } seen=true; return true; });
  if(feelW&&hasBeat&&!newBeat&&!seen) out.unshift({type:'groove',track:'drums',feel:feelW,words:true});
  if(hasBeat&&!keepT&&!tempoDone&&(userBpm&&(feelW||hatW)||tStep)) out.push({type:'tempo',bpm:userBpm||tStep,words:true});
  if(hatW&&hasBeat&&!out.some(a=>a.type==='hats'||a.type==='groove'&&typeof a.hats==='string')) out.unshift({type:'hats',pattern:hatW,words:true});
  return out; }
function onePart(list,depth){
  const said=typeof songNoun==='function'?songNoun(String(LAST_TEXT.text||'')):String(LAST_TEXT.text||''); if(!said||!list.length) return list; /* "a techno tune" = the song (AI-17 fix 4) */
  /* praised or protected parts ("the drums are fine, just change the chords") are never touched; the rest of the words is the request */
  const P=protectSaid(said), kept=P.kept, text=P.rest||'', lc=text.toLowerCase(); if(kept.size) BATCH.kept=kept;
  const named=partsSaid(said), whole=SONG_SAID.test(lc), bare=BARE_LEVEL.test(said);
  /* a genre or artist with no part but the drums named ("make it techno", "a dnb beat", "like Disclosure"): the song's sound, never the focus
     part; its style or vibe and tempo stay, and the AI's new or changed other parts are left out (AI-17 fix 3) */
  const genre=typeof genreSaid==='function'&&!kept.size?genreSaid(text):null;
  /* AI-17 fix 5, the structure of this guard: (A) a song-level clause anywhere in the request ("add a bassline and make it techno", "make it a
     techno tune and add a bassline", "keep the drums and make it house") lets the song-level actions through: style, vibe, tempo and key
     (a layout still only when the words ask for one). (B) the guard only removes changes to parts that exist and weren't named: a new part
     the song doesn't have yet is never removed, and on an empty song nothing is. (C) the reply says only what ran (honestReply, tempo check) */
  const songG=genre||(kept.size&&typeof genreSaid==='function'?genreSaid(text):null)||(typeof songAsked==='function'?(songAsked(text)||{}).genre:null)||null, empty=!PROJ.tracks.length;
  let G=new Set(named); if(!G.size&&!genre&&P.asked&&P.asked.size) P.asked.forEach(r=>{ if(!kept.has(r)) G.add(r); }); /* "drums acche hai par thode loud hai" */ if(!G.size&&!whole&&!genre&&(BACK_SAID.test(lc)||bare)&&ASSIST.focus&&!kept.has(ASSIST.focus)) G.add(ASSIST.focus);
  const added=new Set(list.map(a=>(/^add_(drums|bass|chords|melody)$/.exec(a.type)||[])[1]).filter(r=>r&&!kept.has(r)));
  const swing=typeof swingSaid==='function'&&swingSaid(text)!=null, again=/\b(another|different|one more|new one|again|switch it up|change it up)\b/.test(lc);
  const one=G.size===1?[...G][0]:null, oneT=one&&one!=='voice'?partTrack(one):null, out=[], dropped=[];
  const levelOnly=/\b(softer|quieter|louder|less loud|too loud|too quiet|turn (?:it |them |the \w+ )?(?:down|up)|volume|db|kam karo|soft karo)\b/.test(lc)&&!CHANGE_SAID.test(lc)&&!again&&!reshapeSaid(lc);
  /* a question ("which chords are these", "what key is it in") changes nothing, whatever the AI sent with its answer */
  const askQ=!depth&&typeof askFix==='function'&&(()=>{ try{ const q=askFix(said.toLowerCase(),said); return q&&!(q.actions||[]).length?q:null; }catch(e){ return null; } })(), asked=!!askQ;
  /* words with one clear meaning that the AI sometimes sends as a new or remade part (QA, 22 Nov, AI-14): "pan the melody left" as add_melody,
     "bring the bass in at the intro" as add_bass. The offline brain's action runs instead, with its reply */
  if(!depth&&ASSIST.engine&&typeof panFix==='function'&&list.some(a=>/^(add_\w+|vary|notes|hats|groove|reshape|sing|mix|track_fx|fx)$/.test(a.type))){ try{ const tt=askText(said), wide=list.some(a=>/^(add_\w+|vary|notes|hats|groove|reshape|sing)$/.test(a.type));
    /* "make the drop bigger" sent as a whole-song groove or mix change: what the layout can do for that section, or the honest reply */
    const SL=songArranged()&&!list.some(a=>/^(parts|transition|section)$/.test(a.type))?sectionSayFix(tt):null;
    const L=SL?SL:!wide?null:PAN_SAID.test(tt)&&!list.some(a=>a.type==='track_fx'&&/pan/i.test(String(a.effect||'')))?panFix(tt):songArranged()&&secSaid()&&/\b(bring|start|let|add|put|take|drop|remove|kill|cut|pull)\b/.test(tt)&&!/\b(a|an|some|new|another|second)\s+(bass ?line|bass|chords?|melody|beat|drums)\b/.test(tt)?localBrain(said):null;
    if(L&&(L.reply||(L.actions||[]).length)&&(!(L.actions||[]).length||L.actions.every(a=>/^(track_fx|parts|mix)$/.test(a.type)))){ BATCH.local=L; return (L.actions||[]).map(normAction).filter(a=>a&&ACT[a.type]); } }catch(e){ console.warn('words first',e); } }
  if(!depth) list=feelFix(list,said);
  /* AI-16: a register, tone, length or open-hat comment ("the melody is too high", "brighter chords", "the chords are too long", "the open hats
     are too loud") sent as a new, remade or second part: the offline brain's in-place edit of that part runs instead, with its own reply */
  if(!depth&&typeof partComment==='function'){ try{ const pcm=partComment(askText(said))||(typeof octaveComment==='function'?octaveComment(askText(said)):null); if(pcm&&pcm.role&&!kept.has(pcm.role)){
      const mine=new Set((pcm.actions||[]).map(a=>a.type)), mineOf=k=>(pcm.actions||[]).find(b=>b.type===k)||{}, g0=mineOf('groove'), gk=x=>JSON.stringify([x.open,x.hatsLevel||(typeof x.hats==='string'&&/^(quieter|softer|louder)$/i.test(x.hats)?x.hats:undefined)]);
      /* the same kind of action going the other way counts as wrong too: reshape shorter for "short and choppy", transpose up for "too high" (AI-16 fix 1);
         a tone comment's EQ or effect sent by the AI (a 6 kHz shelf you can't hear on a pad) gives way to the app's full tone move, as does a remove for "drop them down" */
      const differs=a=>a.type==='groove'&&pcm.open?gk(a)!==gk(g0):a.type==='reshape'&&mine.has('reshape')?String(a.do||a.how||'').slice(0,4)!==String(mineOf('reshape').do).slice(0,4):a.type==='transpose'&&mine.has('transpose')?Math.sign(+a.semitones||0)!==Math.sign(+mineOf('transpose').semitones||0):!mine.has(a.type);
      const toneAct=a=>pcm.tone&&/^(mix|track_fx)$/.test(a.type)&&(actRole(a)===pcm.role||SONG_TRACK.test(String(a.track||''))||/^keys$/i.test(String(a.track||'')));
      const bad=list.filter(a=>toneAct(a)||actRole(a)===pcm.role&&differs(a)&&(/^(vary|notes|add_\w+|hats|groove|reshape|instrument|revert|convert|transpose|drum_pattern|remove)$/.test(a.type)||pcm.open&&/^(mix|track_fx)$/.test(a.type)));
      if(bad.length){ list=list.filter(a=>!bad.includes(a)).concat((pcm.actions||[]).map(normAction).filter(a=>a&&ACT[a.type])); BATCH.local=pcm; BATCH.guardActs=(BATCH.guardActs||[]).concat(bad); } } }catch(e){ console.warn('part comment',e); } }
  for(let a of list){
    /* the drum change the words themselves ask for ("half time", "faster hats") is never dropped as "a part not named" */
    if(a.words){ out.push(a); continue; }
    if(empty&&!asked){ out.push(a); continue; } /* nothing to protect yet: every part the AI built stays ("make me a techno tune") */
    if(kept.size){ const r0=actRole(a);
      if(r0&&kept.has(r0)&&a.type!=='transport'){ dropped.push(a); continue; }
      if(/^(vibe|style|new_project|arrange)$/.test(a.type)&&!whole&&!(songG&&/^(vibe|style)$/.test(a.type))){ dropped.push(a); continue; }
      /* "turn everything down except the drums": every other part moves */
      if(a.type==='mix'&&SONG_TRACK.test(String(a.track||''))&&!G.size&&(a.db!=null||a.change!=null)&&a.volume==null){ const L=PROJ.tracks.filter(t=>!kept.has(t.role)&&t.vol>0); L.forEach(t=>out.push(Object.assign({},a,{track:t.id})));
        const db=a.db!=null?+a.db:+a.change>0?3:-3; if(L.length) BATCH.sayInstead=`Turned every part but ${[...kept].map(r=>'the '+(ROLE_TXT[r]||r)).join(' and ')} ${db>0?'up':'down'} ${dbTxt(Math.abs(db))} dB, same notes.`; continue; } }
    /* a song-wide mix or effect for a comment about one part ("the bass is too loud", "the bass is muddy", "make it softer" after the bass):
       that part only; dropped when the AI also sent the same kind of change for that part */
    if(G.size&&!whole&&(a.type==='mix'||a.type==='track_fx')&&SONG_TRACK.test(String(a.track||''))){
      if(oneT&&!list.some(b=>b!==a&&b.type===a.type&&!SONG_TRACK.test(String(b.track||''))&&actRole(b)===one)){ a=ontoPart(a,oneT,said); if(!named.size) BATCH.retold=true; else BATCH.redirected=true; out.push(a); }
      else dropped.push(a); continue; }
    if(G.size&&!whole&&a.type==='fx'){ dropped.push(a); continue; } /* the master knobs are the whole song */
    /* a layout, vibe or new song riding along with a one-part comment ("the bass is too loud" + arrange full, "new drums" + vibe trap,
       which changed the song's progression but not its chords): only when the words ask for it (QA, 22 Nov fix 2) */
    if(G.size&&!whole&&/^(vibe|style|new_project|arrange)$/.test(a.type)){ const asks=a.type==='arrange'?/\b(full (?:track|song)|arrange\w*|structure|intro|outro|verse|chorus|drops?|break(?:down)?|build ?up|sections?|song|club|extended|dj)\b|\b\d+(?:\.\d+)?(?:\s|-)?(?:min|mins|minutes?)\b/.test(lc)
        :!!songG&&a.type!=='new_project'||/\b(vibe|genre|style|new song|new project|start over|from scratch)\b/.test(lc)||!PROJ.tracks.some(t=>t.kind==='notes'&&!G.has(t.role));
      if(!asks){ dropped.push(a); continue; } }
    /* "play the bass an octave lower" sent as a volume move: an octave is a transpose (the offline brain's, below) */
    if(/\boctaves?\b/.test(lc)&&(a.type==='mix'||a.type==='track_fx')&&!list.some(b=>b.type==='transpose')){ dropped.push(a); continue; }
    if(a.type==='mix'&&a.volume!=null&&!SONG_TRACK.test(String(a.track||''))){ const T=findTrack(a.track), b=volFix(a,T,said); if(b!==a){ BATCH.redirected=true; a=b; } }
    /* a level comment ("make the bass softer") never brings new notes along with the fader move */
    if(levelOnly&&(a.type==='vary'||a.type==='notes')){ dropped.push(a); continue; }
    if(asked&&(PART_ACTS.has(a.type)||/^(key|tempo|bars|vibe|style|mix|track_fx|fx)$/.test(a.type))){ dropped.push(a); continue; }
    if(genre&&PART_ACTS.has(a.type)&&actRole(a)&&actRole(a)!=='drums'&&partTrack(actRole(a))){ dropped.push(a); continue; } /* a part the song has; a new one stays (B) */
    if(!G.size||!PART_ACTS.has(a.type)){ out.push(a); continue; }
    const r=actRole(a);
    /* exact notes sent for "make the melody simpler": the part's own notes get simpler (and a sung part is never rewritten) */
    if(a.type==='notes'&&r&&G.has(r)&&a.mode!=='add'&&reshapeSaid(lc)){ const T=findTrack(a.track)||partTrack(r); if(T){ out.push({type:'reshape',track:T.id,do:reshapeSaid(lc)}); continue; } }
    /* a new part rides along only when the words name it, say add, or the song doesn't have it yet (QA, 22 Nov: "new chords" + add_melody gave Melody 2);
       an add word next to another part ("another bassline" + add_melody) is that part's, so no Melody 2 (AI-17 fix 5) */
    if(songG&&!genre&&r==='drums'&&!kept.has('drums')){ out.push(a); continue; } /* "add a bassline and make it techno": the beat in techno too, as for "make it techno" */
    if(!r||G.has(r)||(added.has(r)&&/^add_/.test(a.type)&&(named.has(r)||ADD_SAID.test(lc)&&!named.size||!partTrack(r)))){ out.push(inPlace(a,text,named)); continue; }
    if(a.type==='groove'&&swing&&Object.keys(a).every(k=>/^(type|track|swing)$/.test(k))){ out.push(a); continue; } /* "more swing on the chords": the swing lives in the drums */
    dropped.push(a); }
  /* a key, tempo or loop length the words don't ask for never comes along with a one-part comment ("make the chords happier" is not a key change;
     "make the bass a bit faster" is the bass, not the tempo) */
  if((G.size||kept.size)&&!empty) for(let i=out.length-1;i>=0;i--){ const ty=out[i].type; if(ty==='key'&&!songG&&!/\bkey\b|\b[a-g](?:#|b| sharp| flat)? ?(major|minor)\b/.test(lc)||ty==='tempo'&&!out[i].words&&!songG&&!(/\b(bpm|tempo|speed)\b/.test(lc)||typeof tempoSaid==='function'&&tempoSaid(lc)||/\b(faster|slower)\b/.test(lc)&&!named.size)||ty==='bars'&&!/\bbars?\b|\bloop\b/.test(lc)) dropped.push(...out.splice(i,1)); }
  /* "add a bassline and give me another one": the AI's vary of the drums becomes another bassline */
  const addedOk=new Set(out.map(a=>(/^add_(drums|bass|chords|melody)$/.exec(a.type)||[])[1]).filter(Boolean)), tgt=addedOk.size===1?[...addedOk][0]:G.size===1?[...G][0]:null;
  if(dropped.length&&tgt&&tgt!=='voice'&&!kept.has(tgt)&&!out.some(a=>PART_ACTS.has(a.type)&&actRole(a)===tgt)){ const T=partTrack(tgt), sh=reshapeSaid(lc);
    if(sh&&T) out.push({type:'reshape',track:T.id,do:sh}); /* "make the bass simpler" sent as a simpler drum groove: the bass gets simpler */
    else if(again&&(T||addedOk.has(tgt))) out.push({type:'vary',track:tgt}); }
  if(dropped.length){ BATCH.guarded=dropped.map(a=>a.type+':'+actRole(a)); BATCH.guardActs=(BATCH.guardActs||[]).concat(dropped); }
  /* a question the AI answered with a change: nothing changes, and the reply is the answer from the song */
  if(asked&&dropped.length&&askQ.reply){ BATCH.local=askQ; return []; }
  let res=out.filter(a=>a.type!=='noop');
  /* everything the AI sent was for other parts or the whole song ("the bass is muddy" sent as a master high-pass): the offline brain's
     one-part change instead, with its own reply */
  if(!depth&&ASSIST.engine&&dropped.length&&!res.some(a=>a.type!=='transport')&&!BATCH.declined&&typeof localBrain==='function'){ try{ const L=localBrain(said); if(L&&L.actions&&L.actions.length){ res=onePart(L.actions.map(normAction).filter(a=>a&&ACT[a.type]),1); BATCH.local=L; } }catch(e){ console.warn('offline fallback',e); } }
  if(kept.size&&!depth&&P.others&&!P.song){ songNote('Kept everything else as it is.',/\b(kept|keep|keeping|left|leaving|didn.t (?:touch|change))\b/i); }
  else if(kept.size&&!depth&&P.song){ songNote('Kept everything as it is.',/\b(kept|keep|keeping|left|leaving|didn.t (?:touch|change))\b/i); }
  else if(kept.size&&!depth){ const w=[...kept].map(r=>({drums:'drums|beat|kick',bass:'bass(?:line)?',chords:'chords',melody:'melody',voice:'vocals?|voice'})[r]||r).join('|');
    songNote(keptTxt(kept),new RegExp('\\b(kept|keep|keeping|left|leaving|didn.t touch)\\b[^.]*\\b('+w+')\\b|\\b('+w+')\\b[^.]*\\b(kept|stay|stays|unchanged|untouched|as (it|they) (is|are|was|were))\\b','i')); }
  return res; }
/* the AI's reply after the guard dropped or moved some of its actions: its sentences about what didn't happen are left out
   ("Turned the whole song down 3 dB." when only the bass moved, "Here are fresh drums…" when the drums were kept). '' = say what changed. */
/* the AI said it changed the whole song ("Turned the whole song down a bit.") but only one part's mix or notes moved (QA, 22 Nov fix 4) */
const SONG_CLAIM=/\b(?:whole (?:song|track|mix)|every part|all (?:the )?parts|overall|master|everything(?!\s+else))\b/;
/* Keys' own questions and ideas ("Want me to turn the bass up 3 dB?", "You could make the melody simpler…", "Maybe try a darker progression")
   are never claims of a change, so the honest reply never drops them (QA, 22 Nov fix 6) */
const REPLY_ASKS=/\?\s*$|\b(?:want me to|should i|shall i|how about|what about|maybe|you could|we could|could try|you can|you might|next|try|if you want|if you like|say the word|would you like|do you want|let me know|or i can|i can also)\b/i;
function honestReply(reply){ reply=String(reply||''); const G=BATCH.guardActs||[];
  const ran=BATCH.ran||[], songWide=ran.some(a=>/^(fx|tempo|key|vibe|style|arrange|new_project|bars|groove|swing)$/.test(a.type)||/^(mix|track_fx)$/.test(a.type)&&SONG_TRACK.test(String(a.track||'all'))), wrongSong=!songWide&&(BATCH.touched||[]).length>0&&SONG_CLAIM.test(reply.toLowerCase());
  const touched0=new Set(BATCH.touched||[]), keptR=[...(BATCH.kept||[])].filter(r=>!touched0.has(r));
  /* "Made the drums louder." / "Here is a new melody!" when that part didn't change at all (QA, 22 Nov fix 5) */
  const claimRe=typeof PROJ==='undefined'?[]:[...new Set(PROJ.tracks.filter(t=>t.kind==='notes').map(t=>t.role))].filter(r=>r&&!touched0.has(r)).map(r=>(PART_SAID.find(x=>x[0]===r)||[])[1]).filter(Boolean)
    .map(re=>new RegExp('\\b(?:made|make|changed|change|turned|turn|added|add|swapped|swap|switched|switch|replaced|replace|refreshed|rewrote|regenerated|redid|put|moved|gave|new|fresh|another|different|louder|quieter|softer|simpler|busier|darker|brighter)\\s+(?:(?:the|your|a|an|some|up|down|my)\\s+){0,2}(?:\\w+\\s+)?'+re.source.replace(/^\\b/,'')));
  const claim=claimRe.length&&(reply.match(/[^.!?]+[.!?]*/g)||[]).some(x=>!REPLY_ASKS.test(x.trim())&&!/\b(kept|keep|keeping|left|leaving|stays?|unchanged|untouched)\b/i.test(x)&&claimRe.some(re=>re.test(' '+x.toLowerCase()+' ')));
  /* (C, AI-17 fix 5) a tempo or genre the reply claims that the song doesn't have after the run ("Chords, and dnb at 174." at 122) */
  const lie=factLie(), lies=lie&&(reply.match(/[^.!?]+[.!?]*/g)||[]).some(x=>!REPLY_ASKS.test(x.trim())&&lie.test(' '+x.toLowerCase()+' '));
  if(!reply||!G.length&&!BATCH.redirected&&!wrongSong&&!keptR.length&&!claim&&!lies) return reply;
  const touched=new Set(BATCH.touched||[]), roles=new Set(G.map(actRole).concat(keptR).filter(r=>r&&!touched.has(r))), types=new Set(G.map(a=>a.type));
  const bad=[...roles].map(r=>(PART_SAID.find(x=>x[0]===r)||[])[1]).filter(Boolean);
  if(wrongSong) bad.push(SONG_CLAIM); if(claim) bad.push(...claimRe); if(lie) bad.push(lie);
  if(BATCH.redirected||G.some(a=>/^(mix|track_fx|fx)$/.test(a.type)&&SONG_TRACK.test(String(a.track||'all')))) bad.push(/\b(whole song|whole track|everything|every part|all (?:the )?parts|the (?:whole )?mix|overall|master)\b/);
  if(types.has('arrange')) bad.push(/\b(full (?:track|song)|arrange\w*|sections?|intro|outro|drops?|structure|\d+ bars|break)\b/);
  if(types.has('vibe')||types.has('style')||types.has('new_project')) bad.push(/\b(vibe|style|genre|tempo|bpm|new song|trap|house|drill|lo-?fi|techno|afro\w*|r&b|pop)\b/);
  if(types.has('key')) bad.push(/\b(key|major|minor)\b/); if(types.has('tempo')) bad.push(/\b(tempo|bpm|faster|slower)\b/);
  /* "Set the melody volume to 20." when it really went up 3 dB */
  if(G.some(a=>a.type==='mix'&&a.volume!=null)||BATCH.redirected) bad.push(/\bvolume (?:(?:to|at|of) )?\d+\b|\b(?:to|at) \d+ ?(?:%|percent)?(?=[\s.!?,]|$)/);
  const S=reply.match(/[^.!?]+[.!?]*\s*/g)||[reply], keep=/\b(kept|keep|keeping|left|leaving|stays?|unchanged|untouched|as (?:it|they) (?:is|are))\b/i;
  const isBad=x=>bad.some(re=>re.test(' '+x.toLowerCase().replace(/hi[\s-]?hats?/g,'hats')+' '));
  /* a sentence that says a part was kept is fine, unless another clause in it claims a change that didn't happen
     ("Here is a new bassline and a fresh melody, drums kept as they are." when the bassline was kept, QA 22 Nov fix 3) */
  return S.filter(x=>REPLY_ASKS.test(x.trim())||(keep.test(x)&&!/\b(whole song|everything)\b/i.test(x)?!x.split(/[,;:]|\s(?:but|while|whereas)\s/).some(c=>!keep.test(c)&&isBad(c)):!isBad(x))).join('').trim(); }
/* a test for sentences that claim a tempo the song isn't at ("at 174", "174 BPM"; not "cut at 150 Hz") or a style the AI sent that didn't
   happen ("techno" when the style stayed melodic house). null when there's nothing to check (AI-17 fix 5) */
function factLie(){ if(typeof CTRL==='undefined'||typeof PROJ==='undefined') return null; const bpm=+CTRL.bpm;
  const sent=(BATCH.aiActs||[]).filter(a=>/^(style|vibe)$/.test(a&&a.type)), lost=sent.filter(a=>{ const s=pickStyle(a.style||a.value)||((typeof findArtist==='function'&&findArtist(a.ref||a.artist||a.like||a.style))||{}).style; return s&&s!==PROJ.style; });
  const styleRe=lost.length&&typeof STYLE_WORDS!=='undefined'?lost.map(a=>{ const s=pickStyle(a.style||a.value)||((findArtist(a.ref||a.artist||a.like||a.style))||{}).style; return (STYLE_WORDS.find(x=>x[0]===s)||[])[1]; }).filter(Boolean):[];
  const bpmLie=x=>{ for(const m of x.matchAll(/\b(\d{2,3}(?:\.\d)?)\s*bpm\b|\b(?:at|to|@)\s*(\d{2,3}(?:\.\d)?)\b(?!\s*(?:%|percent|db|hz|khz|k\b|ms|bars?|beats?|cents?|semitones?))/g)){ const n=+(m[1]||m[2]);
      if(n>=60&&n<=200&&Math.abs(n-bpm)>0.6&&(m[1]||!/\b(cut|low|high|filter|eq|pass|shelf|hz|reverb|delay|volume|level|fader|velocity|bar|beat \d)\b/.test(x))) return true; } return false; };
  /* "Techno drums on Deep Techno Kit." is about the drums, which did change */
  const styleLie=x=>{ const y=x.replace(/\b[\w&-]+(?: [\w&-]+)?\s+(?:drums?|beat|kit|bass ?line|bass|chords?|melody|lead|groove)\b/g,' '); return styleRe.some(re=>re.test(y)); };
  if(!(BATCH.aiActs||[]).length) return null;
  return {test:x=>bpmLie(x)||styleLie(x)}; }
/* the real changes in a few spoken words, for when every sentence of the AI's reply was wrong: "New melody.", "Bassline down 3 dB." */
function shortDone(done){ const out=(done||[]).map(d=>{ d=String(d).replace(/\s*\([^)]*\)/g,''); let m;
    if((m=/^New (\w+):.*?(follows)?/.exec(d))) return 'New '+m[1]+(/\bfollows\b/.test(d)?', and the bassline follows them':'');
    if((m=/^([\w ]+?): an? (?:new|fresh) ([\w ]+?)(?:[,;]|$)/.exec(d))) return 'New '+m[2];
    /* "Bassline: already at full volume": the reason, never just the part's name (QA, 22 Nov fix 7) */
    if((m=/^([\w ]+?): (already\b.*)$/.exec(d))) return 'The '+m[1].toLowerCase()+' is '+m[2].replace(/\.$/,'');
    if((m=/^([\w ]+?): (up|down) ([\d.]+) dB/.exec(d))) return m[1]+' '+m[2]+' '+m[3]+' dB';
    if((m=/^([\w ]+?) (simpler|busier)\b/.exec(d))) return m[1]+' '+m[2];
    if((m=/^([\w ]+?): (shorter|longer)\b/.exec(d))) return m[2]+' '+m[1].toLowerCase()+' notes'; /* "Shorter melody notes." */
    return d.split(/[:;,]/)[0].trim(); }).filter(Boolean);
  return out.map(x=>x.replace(/^./,c=>c.toUpperCase())+'.').join(' '); }
/* add_bass/add_chords/add_melody about a part that is already there, with no add word: change that part in place */
function inPlace(a,text,named){ const m=/^add_(bass|chords|melody)$/.exec(a.type); if(!m) return a; const role=m[1], lc=String(text).toLowerCase();
  const T=partTrack(role); if(!T||!named.has(role)||ADD_SAID.test(lc)||a.new) return a;
  if(!T.gen){ songNote(`${T.name} is your own part, so I kept your notes ${/^(sung|hummed)\b/i.test(T.name)?'as you sang them':'as you played them'}. ${newPartSay(role)}`); BATCH.declined=true; return {type:'noop'}; }
  const inst=a.instrument&&resolveInst(a.instrument,role==='bass'?'bass':'keys');
  if(inst&&inst!==T.inst&&!/\b(new|different|other|fresh|regenerate|rewrite|simpler|busier)\b/.test(lc)) return {type:'instrument',track:T.id,instrument:inst};
  const sh=reshapeSaid(lc); if(sh) return {type:'reshape',track:T.id,do:sh};
  /* tone words sent as a new part ("make the chords warmer"): an EQ step on that part, same notes */
  const tone=/\b(warm(er|th)?)\b/.test(lc)?{high:-3,low:2}:/\b(bright(er)?|more air|sparkl\w*)\b/.test(lc)?{high:3}:/\b(dark(er)?|duller|mellow(er)?)\b/.test(lc)&&!/\b(new|different|change|replace)\b/.test(lc)?{high:-3}:null;
  if(tone) return {type:'mix',track:T.id,eq:tone};
  /* a level word sent as a new part ("make the bass softer" as add_bass): a fader step on that part, same notes */
  const lvl=/\b(softer|quieter|less loud|too loud|turn (?:it |them |the \w+ )?down|kam karo)\b/.test(lc)?-3:/\b(louder|too quiet|turn (?:it |them |the \w+ )?up|boost|badhao)\b/.test(lc)?3:0;
  if(lvl&&!CHANGE_SAID.test(lc)) return {type:'mix',track:T.id,db:lvl};
  if((CHANGE_SAID.test(lc)||role==='chords'&&moodSaid(lc))&&!inst) return {type:'vary',track:T.id,mood:moodSaid(lc)||a.mood};
  return Object.assign({},a,{replace:true}); }
const reshapeSaid=t=>/\b(bass ?line|bass|chords?|melody|lead|pads?|arp|hook|riff)\b[^,.!?;]*\b(bouncier|bouncy|more bounce)\b/.test(t)?'busier':/\b(busy|zyada|jyada) (karo|kar do|kardo)\b|\b(aur|zyada|jyada) notes\b/.test(t)?'busier':/\bkam notes\b/.test(t)?'simpler':/\b(lamb[aie]|lamba|lambi)\b/.test(t)?'longer':/\b(chhot[aie]|chot[aie])\b/.test(t)?'shorter':/\b(simpler|simplify|simple|less busy|too busy|not so busy|fewer notes|less notes|sparser|sparse|too full|way too full|too thick|too dense|too much going on|thin (it|them|this|that) out|thin out|thin down|strip(ped)? (it |them )?back|calmer|minimal)\b/.test(t)?'simpler':/\b(busier|more busy|more notes|denser|fuller|more movement|more going on|more active|livelier|more rhythm(ic)?)\b/.test(t)?'busier':/\b(shorter|staccato|choppier|chopp?(ed|y)|short notes|plucky|punchier notes)\b/.test(t)?'shorter':/\b(longer|legato|held|sustained|smoother|long notes|hold (them|it|the [a-z]+))\b/.test(t)?'longer':null;
const moodSaid=t=>/\b(happ(y|ier)|bright(er)?|uplifting|major|hopeful|cheer(ful|ier)|positive|euphoric)\b/.test(t)?'happier':/\b(sad(der)?|dark(er)?|moody|moodier|melanchol\w*|emotional|minor|deeper)\b/.test(t)?'darker':null;
/* a new progression for "new chords": differs from the chords playing now, fits the melody that stays (generated or the
   user's), and leans happier or darker when asked */
function pickProg(mood){ const k=projectKey(), list=PROGS[k.mode]||PROGS.minor, cur=(PROJ.prog||[]).join(), mel=PROJ.tracks.filter(t=>t.kind==='notes'&&t.role==='melody').flatMap(t=>t.events);
  const saved={prog:PROJ.prog,locked:PROJ.progLocked}, own=PROJ.tracks.some(t=>t.kind==='notes'&&t.role==='melody'&&!t.gen), now=chordPlan().plan.map(c=>c.deg).join(), L=PROJ.bars*4, bright=k.mode==='minor'?[2,5,6]:[0,3,4], cands=[], seen=new Set(VERSIONS.map(v=>(v.prog||[]).join()));
  /* a bassline that stays (praised, kept, or the user's own): the new chords sit on its notes, bar by bar (the first note of each bar
     in the chord; aim 4/4, at least 3/4; QA 22 Nov fix 3) */
  const stay=PROJ.tracks.filter(t=>t.kind==='notes'&&t.role==='bass'&&(!t.gen||BATCH.kept&&BATCH.kept.has('bass'))), bars=[];
  stay.forEach(t=>{ for(let bar=0;bar<PROJ.bars;bar++){ const f=t.events.filter(e=>mod(e.b,L)>=bar*4&&mod(e.b,L)<bar*4+4).sort((x,y)=>mod(x.b,L)-mod(y.b,L))[0]; if(f) bars.push([bar,mod(Math.round(f.n),12),mod(f.b,L)]); } });
  /* measured on the chord notes that really sound when each bar's first bass note starts (the chord rhythm can hold or anticipate; QA, 22 Nov fix 6) */
  const CT=bars.length?PROJ.tracks.find(t=>t.gen&&t.role==='chords'&&t.kind==='notes'):null;
  try{ for(const p of list){ if(p.join()===cur) continue; PROJ.prog=p.slice(); PROJ.progLocked=own||undefined; const {plan}=chordPlan(), nd=plan.map(c=>c.deg), od=now.split(','), diff=nd.filter((d,i)=>String(d)!==od[i]).length; if(!diff) continue;
      let fit=0,tot=0; mel.forEach(e=>{ const c=plan[Math.floor(mod(e.b,L)/4)%plan.length], pc=mod(Math.round(e.n),12), d=e.d||0.5; tot+=d; if(c.pcs.includes(pc)) fit+=d; else if(c.sev.includes(pc)) fit+=d/2; });
      let ev=null; if(CT) try{ ev=shapeEvents(CT,genChords(CT.style||PROJ.style||'house',L_(),CT.seed,CT.cs)); }catch(e){ ev=null; }
      /* bars where a chord sounds under the bass note count; with none, the chord chart decides */
      const sb=ev?bars.map(([bar,pc,at])=>({pc,on:ev.filter(e=>mod(e.b,L)<=at+0.01&&mod(e.b,L)+(e.d||0)>at+0.01).map(e=>mod(Math.round(e.n),12))})).filter(x=>x.on.length):[];
      const bf=!bars.length?1:sb.length?sb.filter(x=>x.on.includes(x.pc)).length/sb.length:bars.filter(([bar,pc])=>plan[bar%plan.length].pcs.includes(pc)).length/bars.length, bq=bf>0.999?2:bf>=0.75?1:0;
      const br=p.filter(d=>bright.includes(d)).length; cands.push({p,bf,bq,fit:(tot?fit/tot:1)+(diff>=Math.ceil(nd.length/2)?0.25:0)-(seen.has(p.join())?0.3:0),m:mood==='happier'?br:mood==='darker'?-br:0}); } }
  finally{ PROJ.prog=saved.prog; PROJ.progLocked=saved.locked; }
  if(!cands.length) return null; /* a bassline that stays comes first, then the mood ("happier chords" over a kept bass: the brightest that still sit on it; QA, 22 Nov fix 6) */
  cands.sort((a,b)=>bars.length?b.bq-a.bq||b.m-a.m||b.fit-a.fit:b.m-a.m||b.bq-a.bq||b.fit-a.fit); const best=cands[0], top=cands.filter(c=>c.m===best.m&&c.bq===best.bq&&c.fit>=best.fit-0.2);
  const pick=top[Math.floor(Math.random()*top.length)]; pickProg.bass=bars.length?{fit:pick.bf,bars:bars.length}:null;
  return pick.p.slice(); }
/* simpler / busier / shorter / longer, on the part's own notes (its sound and harmony stay); kept for later takes (t.dens, t.art) */
const nearB=(x,y)=>Math.abs(x-y)<1e-3;
function onsets(ev){ const m=new Map(); ev.forEach(e=>{ const k=Math.round(e.b*1000)/1000; if(!m.has(k)) m.set(k,[]); m.get(k).push(e); }); return [...m.entries()].sort((a,b)=>a[0]-b[0]); }
function thinPart(ev,role){ const L=L_(), on=onsets(ev), keep=[];
  const w=b=>{ const x=mod(b,4); return nearB(x,0)?5:nearB(x,2)?4:nearB(mod(x,1),0)?3:nearB(mod(x,0.5),0)?2:1; };
  for(let bar=0;bar<L/4;bar++){ const inBar=on.filter(([b])=>b>=bar*4-1e-6&&b<bar*4+4-1e-6); if(inBar.length<=1){ keep.push(...inBar); continue; }
    const n=Math.max(1,Math.round(inBar.length*0.55)); const ranked=inBar.map((o,i)=>({o,s:w(o[0])*10-(i%2)+(i===0?100:0)})).sort((a,b)=>b.s-a.s).slice(0,n).map(x=>x.o); keep.push(...ranked); }
  keep.sort((a,b)=>a[0]-b[0]); if(keep.length===on.length) return null;
  return keep.flatMap(([b,es],i)=>{ const nx=i+1<keep.length?keep[i+1][0]:L; return es.map(e=>Object.assign({},e,{d:role==='bass'?e.d:Math.max(e.d,Math.min(nx-b-0.05,role==='chords'?4:2))})); }); }
function busyPart(ev,role){ const L=L_(), on=onsets(ev), out=[]; const k=projectKey(), sc=scaleOf(k);
  const step=(n,dir)=>{ let x=n+dir; while(!sc.includes(mod(x,12))) x+=dir; return x; };
  on.forEach(([b,es],i)=>{ const nx=i+1<on.length?on[i+1][0]:L, gap=nx-b;
    if(role==='bass'){ es.forEach(e=>{ if(e.d>=1){ for(let x=0;x<e.d-0.1;x+=0.5) out.push(Object.assign({},e,{b:b+x,d:0.4,v:x?e.v*0.8:e.v})); } else { out.push(e); const nb=b+0.25; if(gap>=0.5&&!nearB(mod(nb,1),0)&&nb<L) out.push(Object.assign({},e,{b:nb,d:Math.min(0.2,e.d),n:i%2?e.n+12:e.n,v:e.v*0.75})); } }); }
    else if(role==='melody'){ es.forEach((e,j)=>{ if(e.d>=0.75&&!j){ const h=Math.round(e.d/2*4)/4; out.push(Object.assign({},e,{d:h-0.05})); out.push(Object.assign({},e,{b:b+h,d:e.d-h,n:step(e.n,i%2?-1:1),v:e.v*0.85})); } else out.push(e); }); }
    else { const held=es.every(e=>e.d>=1.5); if(held){ const H=[0,0.75,1.5,2.5,3.25].filter(x=>x<es[0].d-0.2&&b+x<L); H.forEach((x,j)=>{ const nx2=j+1<H.length?H[j+1]:Math.min(es[0].d,gap); es.forEach(e=>out.push(Object.assign({},e,{b:b+x,d:Math.max(0.3,nx2-x-0.08),v:j%2?e.v*0.95:e.v}))); }); }
      else { es.forEach(e=>out.push(e)); if(gap>=1){ const mb=Math.round((b+gap/2)*2)/2; if(mb>b&&mb<nx&&mb<L) es.forEach(e=>out.push(Object.assign({},e,{b:mb,d:Math.min(e.d,0.3),v:e.v*0.8}))); } } } });
  return out.length>ev.length?out.sort((a,b)=>a.b-b.b):null; }
function artPart(ev,how){ const L=L_(), on=onsets(ev); return on.flatMap(([b,es],i)=>{ const nx=i+1<on.length?on[i+1][0]:L; return es.map(e=>Object.assign({},e,{d:how==='shorter'?Math.max(0.15,Math.round(e.d*0.5*100)/100):Math.max(e.d,Math.min(nx-b-0.05,4))})); }); }
function shapeEvents(t,ev){ let x=ev; const dn=t.dens||0; for(let i=0;i<Math.abs(dn);i++){ const y=dn<0?thinPart(x,t.role):busyPart(x,t.role); if(y) x=y; } if(t.art) x=artPart(x,t.art); return x; }
/* every part's earlier versions this session, newest last: what "go back to the previous chords" brings back */
const keyNamedIn=t=>!t||/\b[a-g](?:#|♯|b|♭| sharp| flat)? ?(?:major|minor|maj|min|m)\b|\bkey of\b|\bin the key\b/i.test(String(t));
const VERSIONS=[], REVERT_AT=new Map(); /* REVERT_AT: the version each part went back to last, so going back again walks further back */
/* a new or replaced generated part starts plain; a held sound keeps the chord rhythm it was given (SE-4 note: regenTrack forgot it) */
function freshShape(t,cs){ if(!t) return; t.cs=cs; delete t.bs; delete t.dens; delete t.art; }
const partCopy=t=>({events:JSON.parse(JSON.stringify(t.events||[])),inst:t.inst,name:t.name,seed:t.seed,recipe:t.recipe?JSON.parse(JSON.stringify(t.recipe)):t.recipe,desc:t.desc,cs:t.cs,bs:t.bs,dens:t.dens,art:t.art});
const partSig=t=>JSON.stringify([t.events,t.inst]), partMix=t=>JSON.stringify([t.vol,t.lo,t.mid,t.hi,t.fx,t.mute,t.solo]);
/* bass patterns that suit the same groove, for a take that must come out different */
const BASS_ALT={offbeat:['mhoffbeat','techhouse','sync'],mhoffbeat:['offbeat','techhouse','sync'],rolling:['rolling16','techhouse'],rolling16:['rolling','techhouse','mhoffbeat'],techhouse:['mhoffbeat','rolling16','offbeat'],disco:['root8','offbeat','sync'],root8:['sync','disco','follow'],sync:['root8','offbeat','follow'],follow:['sync','root8'],follow808:['slide808'],slide808:['follow808'],dembow:['sync','follow'],reese:['follow','sync'],logdrum:['sync','dembow']};
const loadI=id=>{ const I=INST.get(id); if(I&&I.set) loadSet(I.set,loadOpts(I.set)).catch(()=>{}); return I; };
const ACT={
  vibe(a){ const {s,artist}=resolveVibe(a); if(!artist&&!pickStyle(a.style)) return; PROJ.style=s; if(artist) PROJ.ref=artist.name;
    if(!BATCH.tempo) setTempo(+a.bpm&&Math.abs(+a.bpm-BATCH.startBpm)>0.5?+a.bpm:(artist?artist.bpm:STYLES[s].bpm)); BATCH.vibe=true; const k=parseKey(a.key)||(artist?parseKey(artist.key):null), mine=a.key&&parseKey(a.key)&&keyNamedIn(LAST_TEXT.text);
    /* a key the user names is theirs: a sung take never moves it (UX-14, PROJ.keyBy) */
    if(mine){ setKey(parseKey(a.key)); PROJ.keyBy='you'; } else if(k&&!PROJ.key) setKey(k); ensureProg(true);
    return artist?`Vibe: ${artist.name}, ${artist.desc} (${CTRL.bpm} BPM, ${keyName(projectKey())})`:`Vibe: ${STYLES[s].name}, ${CTRL.bpm} BPM`; },
  add_drums(a){ const gd=drumsGuard(a); if(gd&&typeof gd==='object') return gd.r; const beside=gd==='beside', layer=gd==='layer'||beside, anew=gd==='anew', ln=layer?drumLayerName():0;
    const {s,artist}=resolveVibe(a); adoptVibe(s,artist,a,true);
    const base=grooveRecipe(s,artist), rec=grooveRecipe(s,artist,grooveOver(a,base.swing,base)); let seed=+a.seed||newSeed();
    if(rec.feel!=='half'||/^(halftime|trap|drill)$/.test(rec.kick)) delete rec.feel; /* dubstep, trap and drill are half time already */
    const kit=resolveInst(a.kit||a.instrument,'drums')||(artist&&artist.sounds.kit)||STYLES[s].kit, I=loadI(kit);
    let g=makeGroove(rec,L_(),seed); if(BATCH.swing!=null) BATCH.swingShown=true;
    /* new drums in place of the old ones always sound different: a seed that lands on the very same hits is passed over (about 1 in 14 did) */
    { const old=!layer&&!a.seed?partTrack('drums'):null, sg=E=>(E||[]).map(e=>(+e.b).toFixed(3)+':'+e.n+':'+(+e.d).toFixed(3)).join(' '); if(old){ const o=sg(old.events); for(let k=0;k<8&&sg(g.events)===o;k++){ seed=newSeed(); g=makeGroove(rec,L_(),seed); } } }
    addTrack({role:'drums',inst:kit,zone:'pads',gen:true,name:layer?`Drums ${ln}`:'Drums',events:g.events,recipe:rec,seed,style:s,ref:artist?artist.name:undefined,desc:g.desc},layer?{}:{replaceRole:'drums'});
    if(beside) songNote('Your played drums stay; mute them to hear only mine.',/\b(played|your) drums\b[^.]*\b(stay|kept|keep)\b|\bmute them\b/i);
    const head=beside?`Drums ${ln}, next to your played drums: `:layer?`${({2:'A second',3:'A third',4:'A fourth'})[ln]||'Another'} drum track (Drums ${ln}): `:'';
    return `${head}${artist?artist.name+'-style':STYLES[s].name} drums on ${I.name}: ${g.desc}${anew?' (a fresh groove in place of your edited one; Undo brings yours back)':''}`; },
  hats(a){ const kind=HAT_KIND[String(a.pattern||a.value||'8th').toLowerCase()]||String(a.pattern||a.value||'8th').toLowerCase();
    let t=findTrack('drums'); if(t&&!t.gen&&!t.recipe) return ownKept(t); /* drums you played or drew yourself are never replaced (AI-17) */
    if(!t||!t.recipe){ return ACT.add_drums(Object.assign({},a,{hats:kind==='faster'?'16th':kind==='slower'?'quarter':kind})); }
    const was=hatWord(t.recipe);
    /* faster / slower: one step from the hats that play now, and the reply names the real result (QA, 28 Nov AI-15) */
    if(kind==='faster'||kind==='slower'){ const st=hatStepOf(t.recipe,kind==='faster'?1:-1);
      if(!st){ songNote(kind==='faster'?`The hats are already ${was}, as busy as they go. Want a shaker or more percussion?`:`The hats are already ${was}, as sparse as they go. Say “no hats” to take them out.`); BATCH.declined=true; return; }
      if(regenHats(t,st)==null) return ownKept(t); if(!t.gen) return ownHatsDone(t,`${kind==='faster'?'Faster':'Slower'} hats: ${hatWord(t.recipe)} (were ${was})`);
      return `${kind==='faster'?'Faster':'Slower'} hats: ${hatWord(t.recipe)} (were ${was})`; }
    if(kind==='rolls'){ if(t.recipe.rolls||/^(trap|drill)$/.test(t.recipe.hats)){ songNote(`The hats already have rolls (${was}).`); BATCH.declined=true; return; }
      if(regenHats(t,t.recipe.hats==='none'?{hats:'8th',rolls:true}:{rolls:true})==null) return ownKept(t); if(!t.gen) return ownHatsDone(t,`Hat rolls: ${hatWord(t.recipe)}`);
      return `Hat rolls: ${hatWord(t.recipe)}`; }
    const over=kind==='open'?{open:true}:kind==='shaker'?{shaker:true}:{hats:kind,rolls:false};
    if(regenHats(t,over)==null) return ownKept(t); if(regenHats.same&&(kind==='open'||kind==='shaker')) return sameHats(t,kind);
    if(!t.gen) return ownHatsDone(t,kind==='none'?'Hi-hats out':`Hi-hats: ${ownHatsSaid(over,t)}`);
    return kind==='none'?'Hi-hats removed':`Hi-hats: ${t.desc}`; },
  groove(a){ const t=findTrack(a.track||'drums'); if(!t||t.role!=='drums') return;
    /* "the hats are too loud", "louder hats": the hat hits only, about 4 dB by velocity; the AI's {"hats":"quieter"} means the same (AI-16 fix 1) */
    if(typeof a.hats==='string'&&/^(quieter|softer|louder|lower|down|up)$/i.test(a.hats)&&a.hatsLevel==null){ a=Object.assign({},a,{hatsLevel:a.hats}); delete a.hats; }
    if(a.hatsLevel!=null&&a.hatsLevel!==''){ const op=/^(louder|up|more|higher)$/i.test(String(a.hatsLevel))?'louder':'quieter', r1=hatsLevelEdit(t,op), rest=Object.assign({},a); delete rest.hatsLevel;
      const more=Object.keys(rest).some(k=>!/^(type|track|seg|words)$/.test(k)&&rest[k]!=null); if(!more) return r1; const r2=ACT.groove(rest); return r1&&r2?`${r1}; ${r2}`:r1||r2; }
    /* "the open hats are too loud", "less open hats", "no open hats": only the open-hat hits change, on any drums (AI-16) */
    if(a.open===false||/^(quieter|softer|louder|fewer|less|none|remove)$/i.test(String(a.open||''))){ const op=a.open===false||/^(none|remove)$/i.test(a.open)?false:/^(quieter|softer)$/i.test(a.open)?'quieter':/^louder$/i.test(a.open)?'louder':'fewer';
      const r1=openHatsEdit(t,op), rest=Object.assign({},a); delete rest.open; const more=Object.keys(rest).some(k=>!/^(type|track|seg|words)$/.test(k)&&rest[k]!=null);
      if(!more) return r1; const r2=ACT.groove(rest); return r1&&r2?`${r1}; ${r2}`:r1||r2; }
    if(!t.gen) return ownGroove(t,a); /* drums you edited by hand: your hits stay (AI-17) */
    if(!t.recipe) return ACT.add_drums(a);
    /* half time is a feel on these drums (snare on 3, sparser kick): same style, tempo and kit; double time undoes it (QA, 28 Nov AI-15) */
    if(a.feel!=null&&a.feel!==''){ const f=/half/i.test(String(a.feel))?'half':'normal', R=t.recipe, native=/^(halftime|trap|drill)$/.test(R.kick), on=R.feel==='half';
      const back={clap:'clap',snare:'snare',rim:'rim',dembow:'snare'}[R.back]||'snare', sn=((STYLES[t.style]||STYLES[PROJ.style]||{}).name||'').replace(/&/g,'and'), bpm=Math.round(CTRL.bpm);
      const rest=Object.assign({},a); delete rest.feel; const more=Object.keys(rest).some(k=>!/^(type|track|seg|words)$/.test(k)&&rest[k]!=null);
      if(f==='half'&&(on||native)){ songNote(`The drums already play half time: ${back} on 3, ${bpm} BPM.`); if(!more){ BATCH.declined=true; return; } return ACT.groove(rest); }
      if(f==='normal'&&!on){ songNote(native?`These ${sn||''} drums are half time by style, ${back} on 3. Say faster hats or a new tempo for more drive.`.replace(/ {2,}/g,' '):`The drums are already in normal time, ${back} on 2 and 4.`); if(!more){ BATCH.declined=true; return; } return ACT.groove(rest); }
      if(regenTrack(t,{seed:t.seed,recipe:{feel:f}})==null) return ownKept(t); const tA=(BATCH.ran||[]).find(x=>x.type==='tempo'&&+x.bpm>0), bt=tA?`${Math.round(+tA.bpm)} BPM`:`still ${bpm} BPM`;
      const r1=f==='half'?`Half-time drums: ${back} on 3, ${bt}${sn?' '+sn:''}`:`Normal-time drums again: ${back} on 2 and 4, ${bt}`;
      if(!more) return r1; const r2=ACT.groove(rest); return r2?`${r1}; ${r2}`:r1; }
    const prev=+t.recipe.swing||0, over=grooveOver(a,prev,t.recipe); if(a.change!=null) over.energy=(t.recipe.energy||3)+Math.sign(+a.change);
    Object.keys(over).forEach(k=>over[k]===undefined&&delete over[k]);
    /* the swing was already set and shown by vary or add_drums in this request: no second chip */
    if(BATCH.swingShown&&Object.keys(over).join()==='swing'&&Math.abs(over.swing-prev)<0.001) return;
    /* "busier drums" at full energy (or "calmer" at the sparsest): nothing changes, so say so instead of "Done" (QA, 21 Nov) */
    const e0=clamp(Math.round(+t.recipe.energy||3),1,5);
    if(Object.keys(over).join()==='energy'&&clamp(Math.round(over.energy),1,5)===e0){ songNote(e0>=5?'The drums are already at full energy (5 of 5), so I left them. Want more percussion, 16th hats or a shaker?':'The drums are already as sparse as they go (1 of 5). Want the hats off, or a simpler kick?'); BATCH.declined=true; return; }
    const sig0=JSON.stringify(t.events), keep0={recipe:t.recipe,desc:t.desc};
    if((a.fresh?regenTrack(t,{recipe:over}):regenHats(t,over))==null) return ownKept(t); BATCH.swingShown=over.swing!==undefined||BATCH.swingShown;
    if(!a.fresh&&regenHats.same&&(over.open||over.shaker)&&Object.keys(over).every(k=>k==='open'||k==='shaker')) return sameHats(t,over.open?'open':'shaker');
    /* the new take plays exactly the same hits ("busier" on a garage beat at energy 3): busier adds a percussion layer or ghost snares on empty
       steps; anything else says nothing changed, never a groove listing (AI-17) */
    if(over.swing===undefined&&JSON.stringify(t.events)===sig0){ Object.assign(t,keep0);
      if(Object.keys(over).join()==='energy'&&over.energy>e0){ const m=ownBusier(t,{energy:over.energy}); if(m) return `Drums busier (energy ${t.recipe.energy} of 5): ${m.n} ${m.n===1?'hit':'hits'} added (${m.kinds.join(', ')}), the rest of the beat as it was`; }
      songNote('The drums already play like that, so nothing changed. Say “new drums” for a different groove.'); BATCH.declined=true; return; }
    if(over.swing===undefined) return over.energy!==undefined&&Object.keys(over).length===1?`Drums ${over.energy>e0?'busier':'simpler'} (energy ${clamp(Math.round(over.energy),1,5)} of 5): ${t.desc}`:`Groove: ${t.desc}`;
    const sw=swingWords(+t.recipe.swing||0,prev); return Object.keys(over).length>1?`${sw}; ${t.desc}`:sw; },
  vary(a){ const t=findTrack(a.track||'drums'); if(!t) return;
    /* "new drums" on a beat Keys made that you edited by hand: a fresh groove in its place, and the reply says your edits went (Undo) (AI-17) */
    const edited=ownDrums(t); if(edited){ t.gen=true; BATCH.editedDrums=true; }
    if(!t.gen){ songNote(`${t.name} is your own part, so I kept your notes ${/^(sung|hummed)\b/i.test(t.name)?'as you sang them':'as you played them'}. ${newPartSay(t.role)}`); BATCH.declined=true; return; }
    /* new chords (AI-9): a different progression that fits the melody, which stays as it is; a generated bassline follows the new chords.
       With the user's own melody the chords stop following its notes bar by bar (progLocked), or they would come out the same again. */
    if(t.role==='chords'&&a.progression!==false){ const k=projectKey(), was=chordPlan().plan.slice(0,4).map(c=>c.deg), mood=a.mood||moodSaid(String(LAST_TEXT.text||'').toLowerCase()), p=pickProg(mood);
      if(!p){ songNote('Those are the only chords that fit this melody in '+keyName(k)+'. Say “change the key” or sing a new melody for others.'); BATCH.declined=true; return; }
      { const bf=pickProg.bass; if(bf&&bf.fit<0.75){ const off=Math.round((1-bf.fit)*bf.bars); songNote(`The bassline stays as it is, so it sits outside the new chords in ${off} of ${bf.bars} bars. Say “new bassline” if that clashes.`); } }
      PROJ.prog=p; if(PROJ.tracks.some(x=>x.kind==='notes'&&x.role==='melody'&&!x.gen)) PROJ.progLocked=true;
      PROJ.tracks.filter(x=>x.gen&&x.role==='chords').forEach(x=>regenTrack(x,{seed:x.seed}));
      const bass=PROJ.tracks.filter(x=>x.gen&&x.role==='bass'&&!(BATCH.kept&&BATCH.kept.has('bass'))); bass.forEach(x=>{ regenTrack(x,{seed:x.seed}); (BATCH.follow=BATCH.follow||new Set()).add(x.id); });
      const mel=PROJ.tracks.some(x=>x.kind==='notes'&&x.role==='melody'), ownBass=PROJ.tracks.find(x=>x.kind==='notes'&&x.role==='bass'&&!x.gen);
      return `New chords: ${romans(chordPlan().plan.slice(0,4).map(c=>c.deg),k.mode)} (were ${romans(was,k.mode)})${mood?', '+(mood==='happier'?'brighter':'darker'):''}${mel?', same melody':''}${bass.length?'; the bassline follows the new chords':ownBass?`; your bassline stays as you ${/^(sung|hummed)\b/i.test(ownBass.name)?'sang':'played'} it`:''}`; }
    /* "another one with less swing": the new take gets the new swing, so its chip shows the real amount (one chip, not two) */
    if(t.role==='drums'&&t.recipe&&typeof swingSaid==='function'&&swingSaid(LAST_TEXT.text)!=null){ const prev=+t.recipe.swing||0, v=swingOver({},prev);
      if(v!==undefined){ const d=regenTrack(t,{recipe:{swing:v}}); BATCH.swingShown=true; return d?`${swingWords(v,prev)}; ${t.name}: ${d}${edited?' (a fresh groove in place of your edited one; Undo brings yours back)':''}`:null; } }
    /* another bassline, melody or chord rhythm is always different from the one playing (QA, 21 Nov: "change the bassline" gave the same one 6 of 10 times) */
    /* "make the melody happier / sadder": of six new melodies, the one that sits higher on the bright notes (or lower on the dark ones) */
    if(t.role==='melody'&&(a.mood==='happier'||a.mood==='darker')){ const old=JSON.stringify(t.events.map(e=>[e.b,e.n,e.d])), k=projectKey(), up=a.mood==='happier', tri=k.mode==='minor'?(up?[3,7,10]:[0,3,7]):(up?[0,4,7]:[9,0,4]); let best=null;
      for(let i=0;i<6;i++){ const seed=newSeed(), ev=shapeEvents(t,genMelody(L_(),seed,t.style||PROJ.style||'house')); if(!ev.length||JSON.stringify(ev.map(e=>[e.b,e.n,e.d]))===old) continue;
        const mean=ev.reduce((s,e)=>s+e.n,0)/ev.length, on=ev.filter(e=>tri.includes(mod(Math.round(e.n)-k.tonic,12))).length/ev.length, sc=(up?1:-1)*mean/12+on*2; if(!best||sc>best.sc) best={sc,ev,seed}; }
      if(best){ t.events=best.ev; t.seed=best.seed; return `${t.name}: a new melody, leaning ${up?'happier':'darker'}`; } }
    if(t.role!=='drums'){ const old=JSON.stringify(t.events.map(e=>[e.b,e.n,e.d])); let d=null;
      for(let i=0;i<8;i++){ if(t.role==='bass'&&i>=2){ const alt=BASS_ALT[t.bs||(STYLES[t.style||PROJ.style]||STYLES.house).bassStyle]||['sync','root8','offbeat']; t.bs=alt[(i-2)%alt.length]; }
        d=regenTrack(t); if(JSON.stringify(t.events.map(e=>[e.b,e.n,e.d]))!==old) break; }
      return d?`${t.name}: ${d}`:null; }
    /* a new beat is always different from the one playing (the smoke test saw the same drums about 1 in 12 times) */
    const old=JSON.stringify(t.events.map(e=>[e.b,e.n,e.d])); let d=null; for(let i=0;i<6;i++){ d=regenTrack(t); if(JSON.stringify(t.events.map(e=>[e.b,e.n,e.d]))!==old) break; }
    return d?`${t.name}: ${d}${edited?' (a fresh groove in place of your edited one; Undo brings yours back)':''}`:null; },
  add_bass(a){ a=Object.assign({},a,{instrument:instSaid(a)}); const {s,artist}=resolveVibe(a); adoptVibe(s,artist,a); ensureProg(); const id=resolveInst(a.instrument,'bass')||(artist&&artist.sounds.bass)||STYLES[s].bass, I=loadI(id); let seed=+a.seed||newSeed(), bs;
    /* a bassline in place of a generated one is never the same notes again (AI-16 fix 1: "add a deeper bassline" gave identical notes and said "Bassline on …"):
       other takes, then the style's other bass patterns; "deeper" / "lower" puts it an octave down when every note stays at or above E1, and says so when it can't */
    const rep=a.replace!==false&&!a.new, old=rep?partTrack('bass'):null, sig=E=>E.map(e=>Math.round(e.n)+'@'+(+e.b).toFixed(3)).join(' '), said=String(LAST_TEXT.text||'').toLowerCase();
    const deep=/\b(deeper|lower|subbier)\b/.test(said)&&!/\b(higher|brighter)\b/.test(said), nn=n=>PC_NAMES[mod(n,12)].replace('♯',' sharp').replace('♭',' flat')+' '+(Math.floor(n/12)-1);
    let ev=genBass(s,L_(),seed), lower=false; const oct=E=>{ const lo=Math.min(...E.map(e=>e.n)); return deep&&E.length&&lo-12>=28?E.map(e=>Object.assign({},e,{n:e.n-12})):E; };
    const was=old&&old.gen&&old.events&&old.events.length?sig(old.events):null;
    if(was&&sig(oct(ev))===was){ const alt=BASS_ALT[old.bs||(STYLES[s]||STYLES.house).bassStyle]||['sync','root8','offbeat']; for(let i=0;i<alt.length+3&&sig(oct(ev))===was;i++){ if(i<3){ seed=newSeed(); ev=genBass(s,L_(),seed,old.bs); } else { bs=alt[(i-3)%alt.length]; ev=genBass(s,L_(),seed,bs); } } }
    if(was&&sig(oct(ev))===was){ songNote('A new bassline comes out with the same notes in this style, so I kept the one you have. Say “busier bass” or “new chords” for a different one.'); BATCH.declined=true; return; }
    const ev2=oct(ev); lower=ev2!==ev; ev=ev2;
    const t=addPart({role:'bass',inst:id,gen:true,name:'Bassline',events:ev,seed,style:s,ref:artist?artist.name:undefined},Object.assign({},a,{replace:rep})); freshShape(t); if(bs) t.bs=bs;
    const lo=ev.length?Math.min(...ev.map(e=>e.n)):null, oldLo=old&&old.events&&old.events.length?Math.min(...old.events.map(e=>e.n)):null;
    return `${was?'A new bassline':'Bassline'} on ${I.name} in ${keyName(projectKey())}${deep&&lo!=null?(lower?`, an octave lower (down to ${nn(lo)})`:oldLo!=null&&lo<oldLo?`, lower than before (down to ${nn(lo)})`:`; it already sits at the bottom (lowest note ${nn(lo)}), so it isn’t lower. Say “make the bass deeper” for more low end`):''}`; },
  add_chords(a){ a=Object.assign({},a,{instrument:instSaid(a)}); const {s,artist}=resolveVibe(a); adoptVibe(s,artist,a); ensureProg(); const id=resolveInst(a.instrument,'keys')||(artist&&artist.sounds.chords)||STYLES[s].chords, I=loadI(id), seed=+a.seed||newSeed();
    const held=/choir|strings|pad|organ|cello|brass|darkpad/i.test(id+' '+I.name), cs=held&&!/pads|seventh|sustain/.test(STYLES[s].chordStyle)?'pads':undefined;
    const t=addPart({role:'chords',inst:id,gen:true,name:a.instrument?I.name:'Chords',events:genChords(s,L_(),seed,cs),seed,style:s,ref:artist?artist.name:undefined},a); freshShape(t,cs); return `${t.name} (${t.isNew?'new track':'replaced'}) on ${I.name} in ${keyName(projectKey())}`; },
  add_melody(a){ a=Object.assign({},a,{instrument:instSaid(a)}); const {s,artist}=resolveVibe(a); adoptVibe(s,artist,a); ensureProg(); const id=resolveInst(a.instrument,'keys')||(artist&&artist.sounds.lead)||STYLES[s].lead||'lead', I=loadI(id), seed=+a.seed||newSeed();
    const t=addPart({role:'melody',inst:id,gen:true,name:a.instrument?I.name:'Melody',events:genMelody(L_(),seed,s),seed,style:s,ref:artist?artist.name:undefined},a); freshShape(t); return `${t.name} (${t.isNew?'new track':'replaced'}) on ${I.name}`; },
  /* simpler, busier, shorter or longer notes on ONE part; its sound and chords stay (AI-9). Drums: one energy step. */
  reshape(a){ const t=findTrack(a.track||(ASSIST.focus&&partTrack(ASSIST.focus)&&partTrack(ASSIST.focus).id)); if(!t||t.kind!=='notes') return;
    const w=String(a.do||a.how||a.change||'').toLowerCase(), how=+a.change<0||/simpl|sparse|less|fewer|calm|thin|strip/.test(w)?'simpler':+a.change>0||/bus|more|dense|full|activ/.test(w)?'busier':/short|stacc|chop|tight/.test(w)?'shorter':/long|legato|sustain|held|hold|smooth/.test(w)?'longer':null;
    if(!how) return;
    if(t.role==='drums'){ if(how==='shorter'||how==='longer'){ songNote('Drum hits have no length to change. Try “simpler drums” or “busier drums”.'); BATCH.declined=true; return; } return ACT.groove({track:t.id,change:how==='busier'?1:-1}); }
    if(!t.gen){ songNote(`${t.name} is your own part, so I kept your notes ${/^(sung|hummed)\b/i.test(t.name)?'as you sang them':'as you played them'}. Double-click the track to edit them, or say “quantize it”.`); BATCH.declined=true; return; }
    const n0=t.events.length, name=ROLE_TXT[t.role]||t.name, pl=/s$/.test(name), are=pl?'are':'is';
    if(how==='simpler'||how==='busier'){ const y=how==='simpler'?thinPart(t.events,t.role):busyPart(t.events,t.role);
      if(!y){ songNote(`The ${name} ${are} already as ${how==='simpler'?'simple':'busy'} as I’d make ${pl?'them':'it'}.`); BATCH.declined=true; return; }
      t.events=y; t.dens=clamp((t.dens||0)+(how==='simpler'?-1:1),-3,3); return `${t.name} ${how}: ${t.events.length} notes (was ${n0}), same sound${t.role==='melody'?' and key':' and chords'}`; }
    const y=artPart(t.events,how), sumD=E=>E.reduce((x,e)=>x+(+e.d||0),0); /* longer by under 3% (held chords) is not a change you'd hear: say so (AI-16 fix 1) */
    if(JSON.stringify(y)===JSON.stringify(t.events)||how==='longer'&&sumD(y)<sumD(t.events)*1.03){ songNote(how==='longer'?`The ${name} ${pl?'are':'notes are'} already held right up to the next ${pl?'chord':'note'}, so they can’t get longer. Say “more reverb on the ${name}” for a longer tail.`:`The ${name} ${pl?'are':'notes are'} already as short as they go.`); BATCH.declined=true; return; }
    t.events=y; t.art=how; return `${t.name}: ${how==='shorter'?'shorter, tighter notes':'longer, held notes'}, same ${t.role==='chords'?'chords':'notes'}`; },
  /* the part as it was before its last change ("go back to the previous chords", "no, the other one"); the rest of the song stays */
  revert(a){ const t=findTrack(a.track)||(ASSIST.focus&&partTrack(ASSIST.focus))||null, said=String(LAST_TEXT.text||'').toLowerCase();
    /* "the original/first chords": the oldest version this session; "go back" again right after going back: one more step back;
       "no, the other one": the one just before, so it toggles (QA, 22 Nov fix 2). Versions are kept, never used up. */
    const first=a.to==='first'||/\b(original|first|very first|start|sabse pehl[aei]|sabse pahl[aei]|shuru wal[aei])\b/.test(said), toggle=!first&&/\bother one\b/.test(said);
    let i=VERSIONS.length-1, chain=false;
    if(t){ const cur=partSig(t), w=REVERT_AT.get(t.id), wi=w?VERSIONS.indexOf(w):-1;
      if(!first&&!toggle&&wi>=0&&w.tracks[t.id]&&partSig(w.tracks[t.id])===cur){ i=wi-1; chain=true; }
      const ok=k=>VERSIONS[k].tracks[t.id]&&partSig(VERSIONS[k].tracks[t.id])!==cur;
      if(first){ i=VERSIONS.findIndex((v,k)=>ok(k)); }
      else while(i>=0&&!ok(i)) i--; }
    if(i<0||!t){ songNote(t?(chain||first?`${/^(chords|drums)$/.test(t.role)?'These are':'That’s'} already the first ${ROLE_TXT[t.role]||t.name} of this session. Say “new ${ROLE_TXT[t.role]||t.name}” for another one.`:`There’s no earlier ${ROLE_TXT[t.role]||t.name} this session to go back to. Say “undo” to take back the last change.`):'Which part should go back? Say “go back to the previous bassline”, for example.'); BATCH.declined=true; return; }
    const v=VERSIONS[i], ids=[t.id].concat(t.role==='chords'?Object.keys(v.tracks).filter(id=>id!==t.id&&v.follow&&v.follow.includes(id)):[]);
    ids.forEach(id=>{ const T=PROJ.tracks.find(x=>x.id===id); if(T) Object.assign(T,JSON.parse(JSON.stringify(v.tracks[id]))); });
    /* the version this saves (the chords as they were a moment ago) keeps its bassline too, so going back again brings both (QA, 22 Nov) */
    ids.slice(1).forEach(id=>(BATCH.follow=BATCH.follow||new Set()).add(id));
    if(t.role==='chords'&&v.prog!==undefined){ PROJ.prog=v.prog; PROJ.progLocked=v.locked; } BATCH.reverted=true; REVERT_AT.set(t.id,v);
    return `${t.name}: back to the ${first?'first version':chain?'version before that':'previous version'}${ids.length>1?' (the bassline follows it)':''}`; },
  tempo(a){ const b=+a.bpm||+a.value; if(!b) return; setTempo(b); BATCH.tempo=true; return `Tempo ${CTRL.bpm} BPM`; },
  bars(a){ setBars(+a.bars||+a.value||4); return `${PROJ.bars} bars`; },
  key(a){ const k=parseKey(a.key||a.value); if(!k) return; setKey(k); BATCH.key=true; return `Key ${keyName(k)}`; },
  style(a){ const s=pickStyle(a.style||a.value)||(findArtist(a.style||a.value)||{}).style; if(!s) return; PROJ.style=s;
    /* a new genre ends the old artist reference, so the next part ("…and add a bassline", or next turn) is made in the new genre, not back
       in the artist's (AI-17 fix 5: "make it techno" then "add a bassline" went back to melodic house) */
    if(PROJ.ref&&pickStyle(a.style||a.value)){ const R=findArtist(PROJ.ref); if(R&&R.style!==s) PROJ.ref=null; }
    if(a.keepTempo!==true && !a.bpm) setTempo(STYLES[s].bpm); return `${STYLES[s].name} style`; },
  drum_pattern(a){ const rows=a.rows||a.pattern||{}; const spec={};
    for(const [name,str] of Object.entries(rows)){ const n=DRUM_WORD[String(name).toLowerCase()]||parsePitch(name)||(+name||null); if(n&&typeof str==='string') spec[n]=str.replace(/[^xo.|X-]/g,'').replace(/X/g,'x').replace(/-/g,'.'); }
    if(!Object.keys(spec).length) return; const s=pickStyle(a.style)||PROJ.style||'house', kit=resolveInst(a.kit,'drums')||(findTrack('drums')||{}).inst||STYLES[s].kit;
    addTrack({role:'drums',inst:kit,zone:'pads',gen:true,name:'Drums',events:patternEvents(spec,L_(),{seed:9})},{replaceRole:'drums'}); return 'Custom drum pattern'; },
  notes(a){ const list=(a.notes||[]).map(n=>({b:Math.max(0,+n.beat||+n.b||0),d:Math.max(0.1,+n.len||+n.length||+n.d||0.5),n:parsePitch(n.pitch!=null?n.pitch:n.note),v:clamp((+n.vel||+n.velocity||96)/127,0.1,1)})).filter(e=>e.n!=null&&e.b<L_());
    if(!list.length) return; let t=a.replace===false?null:findTrack(a.track);
    /* the user's own (sung or played) part is never rewritten by notes the AI made up (QA, 22 Nov); notes they dictate are theirs */
    if(t&&!t.gen&&t.kind==='notes'&&a.mode!=='add'&&!/\b[a-g](?:#|b|♯|♭| sharp| flat)?\s?[1-7]\b/i.test(String(LAST_TEXT.text||''))){ songNote(`${t.name} is your own part, so I kept your notes ${/^(sung|hummed)\b/i.test(t.name)?'as you sang them':'as you played them'}. Double-click the track to edit them.`); BATCH.declined=true; return; }
    const role=a.role||(t&&t.role)||(/bass/i.test(a.track||'')?'bass':/chord|pad/i.test(a.track||'')?'chords':'melody');
    const inst=resolveInst(a.instrument,role==='bass'?'bass':'keys')||(t&&t.inst)||(role==='bass'?'bass':'piano'); const I=INST.get(inst); if(I&&I.set) loadSet(I.set,loadOpts(I.set)).catch(()=>{});
    if(t && a.mode!=='add'){ t.events=list; t.inst=inst; } else if(t){ t.events.push(...list); } else t=addTrack({role,inst,name:a.track&&!/^(melody|bass|chords)$/i.test(a.track)?String(a.track).slice(0,30):ROLE_NAME[role],events:list});
    return `${list.length} notes on ${t.name}`; },
  instrument(a){ const t=findTrack(a.track); if(!t||t.kind!=='notes') return; const id=resolveInst(a.instrument||a.value,t.role==='drums'?'drums':t.role==='bass'?'bass':null); if(!id) return;
    const I=INST.get(id); if(id===t.inst){ songNote(`${t.name} is already on ${I.name}.`); BATCH.declined=true; return; } if(I.set) loadSet(I.set,loadOpts(I.set)).catch(()=>{}); t.inst=id; return `${t.name} now on ${I.name}, same notes`; },
  mix(a){ const sw=a.mute!=null&&a.volume==null&&a.change==null&&a.db==null&&songArranged()&&secSaid(); /* "drop the drums in the outro" sent as a mute: that is one section, not the whole song */
    if(sw) return ACT.parts({section:sw,[a.mute?'out':'in']:[a.track]});
    const ref=String(a.track||'').toLowerCase().trim();
    /* the whole song ("turn it down a bit", "make it louder"): every part's fader moves by the same dB, so it is part of the song and
       Undo restores it exactly. The master fader itself is a studio setting outside Undo, so relative moves on "master" come here too. */
    if(/^(all|song|the song|whole song|the whole song|everything|mix|the mix)$/.test(ref)||ref==='master'&&a.volume==null&&(a.db!=null||a.change!=null)){
      const db=a.db!=null?+a.db:40*Math.log10(clamp(0.8+(+a.change||0)/100,0.05,1)/0.8); if(!isFinite(db)||!db||!PROJ.tracks.length) return;
      const got=songDbStep(db); if(Math.abs(got)<0.05) return `Whole song: ${db>0?'the loudest part is already at full volume':'already silent'}`;
      const k=Math.pow(10,got/40); PROJ.tracks.forEach(t=>{ if(t.vol>0) chSet(t.id,'vol',clamp(t.vol*k,0,1)); });
      return `Whole song: ${got>0?'up':'down'} ${dbTxt(got)} dB (every part, same balance)`; }
    const id=['master','keys','pads'].includes(ref)?ref:(findTrack(a.track)||{}).id; if(!id) return; const cfg=chCfg(id); const out=[];
    if(a.volume!=null){ chSet(id,'vol',clamp(+a.volume/100,0,1)); out.push(`volume ${Math.round(cfg.vol*100)}`); }
    if(a.change!=null){ chSet(id,'vol',clamp(cfg.vol+(+a.change)/100,0,1)); out.push(`volume ${Math.round(cfg.vol*100)}`); }
    /* db: a relative fader move in decibels ("a bit quieter" = -3); the fader's gain is vol² so dB/40 is the fader step */
    if(a.db!=null&&isFinite(+a.db)&&+a.db){ const v0=cfg.vol, v1=clamp(v0*Math.pow(10,clamp(+a.db,-24,12)/40),0,1); chSet(id,'vol',v1); const got=v0>0&&v1>0?40*Math.log10(v1/v0):0;
      out.push(Math.abs(got)<0.05?(+a.db>0?'already at full volume':'already silent'):`${got>0?'up':'down'} ${dbTxt(got)} dB (volume ${Math.round(v1*100)})`); }
    /* eq: relative EQ steps in dB, {low:+3} ("more kick" on the drums), {high:-3} ("softer hats") */
    if(a.eq&&typeof a.eq==='object') ['low','mid','high'].forEach(b=>{ const d=+a.eq[b]; if(!d||!isFinite(d)) return; const f={low:'lo',mid:'mid',high:'hi'}[b], v0=Math.round(+cfg[f]||0), v=clamp(Math.round(v0+d),-15,15); chSet(id,f,v); out.push(v===v0?`${b} EQ already at ${v>0?'+':''}${v} dB`:`${b} EQ ${v>v0?'+':'-'}${Math.abs(v-v0)} dB (now ${v>0?'+':''}${v})`); });
    ['low','mid','high'].forEach(b=>{ if(a[b]!=null){ chSet(id,{low:'lo',mid:'mid',high:'hi'}[b],clamp(+a[b],-15,15)); out.push(`${b} ${a[b]>0?'+':''}${a[b]} dB`); } });
    if(a.mute!=null){ cfg.mute=!!a.mute; chApply(id); out.push(a.mute?'muted':'unmuted'); }
    if(a.solo!=null){ cfg.solo=!!a.solo; refreshTrackGains(); out.push(a.solo?'solo':'solo off'); }
    return `${chName(id)}: ${out.join(', ')||'unchanged'}`; },
  fx(a){ const want=String(a.effect||'').toLowerCase().replace(/[-_]/g,' '); const type=Object.keys(FX_LIB).find(k=>FX_LIB[k].name.toLowerCase()===want||k===want.replace(/ /g,''))||Object.keys(FX_LIB).find(k=>FX_LIB[k].name.toLowerCase().includes(want)||want.includes(k));
    if(!type) return; let i=FX.slots.findIndex(s=>s.type===type); if(i<0){ i=7; FX.setType(i,type); } FX.set(i,clamp((+a.amount)/100,0,1)); return `${FX_LIB[type].name} ${Math.round(FX.slots[i].amount*100)}%`; },
  remove(a){ const ref=a.track||a.value; if(!PROJ.tracks.some(t=>t.name.toLowerCase()===String(ref||'').toLowerCase())&&songArranged()&&findSec(ref)) return; /* "remove the second drop" sent as a track: the section action does it */
    const t=findTrack(ref); if(!t) return;
    /* "remove the reverb from the chords" turns the reverb off; the part stays (QA, 16 Nov: the AI or the parser deleted the track) */
    const fw=fxOffSaid(LAST_TEXT.text,t); if(fw) return ACT.track_fx({track:t.id,effect:fw,remove:true});
    removeTrack(t.id); return `Removed ${t.name}`; },
  quantize(a){ const t=findTrack(a.track); if(!t||t.kind==='audio'||!t.events) return; const q=gridBeats(a.grid), L=L_(); let moved=0;
    t.events.forEach(e=>{ let b=Math.round(e.b/q)*q; if(b>=L&&e.b<L) b=0; if(Math.abs(b-e.b)>1e-6) moved++; e.b=b; e.d=Math.max(q,Math.round(e.d/q)*q); });
    return `Quantized ${t.name} to ${gridName(q)} (${moved} of ${t.events.length} notes moved)`; },
  transpose(a){ const t=findTrack(a.track); if(!t||(INST.get(t.inst)||{}).percussive) return; const s=Math.round(+a.semitones||0); if(!s) return; t.events.forEach(e=>e.n+=s); const o=Math.abs(s)/12; return `${t.name} ${s>0?'up':'down'} ${o===1?'an octave':o===2?'two octaves':Math.abs(s)+' semitone'+(Math.abs(s)>1?'s':'')}`; },
  transport(a){ const d=String(a.do||a.value||'').toLowerCase(); if(/stop|pause/.test(d)){ loopStop(); return 'Stopped'; }
    /* "play from the second drop": from = a section (name, "drop 2", "second drop", number in the list) or a bar ("bar 33") */
    if(a.from!=null&&a.from!==''&&!/rec/.test(d)){ if(!songArranged()){ loopPlay(); return 'Playing'; } const f=String(a.from).toLowerCase(), bar=/^bar\s*(\d+)$/.exec(f);
      if(bar||/^(start|top|beginning|the start|the top|the beginning|1)$/.test(f)){ songPlay({from:bar?+bar[1]:1}); return bar?`Playing from bar ${bar[1]}`:'Playing the song from the start'; }
      const s=findSec(a.from); if(!s){ songNote(`I couldn’t find “${a.from}” in the song.`); return; } songPlay({from:s}); return `Playing from ${s.name}`; } if(/rec/.test(d)){ recordPress(); return 'Recording'; } if(PROJ.tracks.length && !TR.running){ loopPlay(); return 'Playing'; } },
  sing(a){ /* "mute the voice note" / "turn off the recording" sent as a take (QA, 22 Nov bug 2): that track is muted, the mic stays off */
    /* ...unless the words also ask for a take ("mute the voice note and sing the bassline", "… and record a new one"): then the voice note
       is muted (when nothing else in this request mutes it) and the take still starts (QA, 22 Nov AI-14 fix 2) */
    let pre='';
    if(LAST_TEXT.text&&typeof audioMuteFix==='function'){ const said=String(LAST_TEXT.text), segs=(typeof splitAsks==='function'&&splitAsks(said))||[{text:said}];
      const takeW=/\b(sing|hum|whistle|record|re-?record|retake|new take|voice ?note)\b/, mc=segs.map(g=>audioMuteFix(askText(g.text))), wants=segs.length>1&&segs.some((g,i)=>!mc[i]&&takeW.test(askText(g.text)));
      const sent=x=>{ const T0=x&&x.actions[0]&&findTrack(x.actions[0].track); return !!T0&&(BATCH.ran||[]).some(b=>b!==a&&b.type==='mix'&&b.mute!=null&&findTrack(b.track)===T0); };
      if(wants){ const M=mc.find(x=>x&&x.actions.length); if(M&&!sent(M)) pre=M.actions.map(x=>ACT.mix(x)).filter(Boolean).join(', ');
        /* AI [sing voice, sing melody] for "mute the recording, I'll hum the melody": the voice one is the mute, the melody one is the take */
        if(singPart(a)==='voice'&&(BATCH.ran||[]).some(b=>b!==a&&b.type==='sing'&&singPart(b)!=='voice')) return pre||undefined; }
      else { const T=audioMuteFix(askText(said)); if(T){ if(sent(T)) return; if(T.actions.length) return T.actions.map(x=>ACT.mix(x)).filter(Boolean).join(', '); songNote(T.reply); BATCH.declined=true; return; } } }
    const part=singPart(a);
    BATCH.take=part; if(part==='melody') delete PROJ.progLocked; return (pre?pre+'. ':'')+(part==='voice'?`Recording a voice note after the count-in: ${PROJ.bars} bars`:`Sing the ${part==='bass'?'bassline':part==='chords'?'chord roots (one note per chord)':'melody'} after the count-in: ${PROJ.bars} bars`); },
  convert(a){ const t=findTrack(a.track||'melody'); if(!t||t.kind!=='notes'||(INST.get(t.inst)||{}).percussive) return; const to=/bass/.test(a.to||'')?'bass':/chord|pad/.test(a.to||'')?'chords':'melody';
    t.events=shapePart(t.events,to,projectKey()); t.role=to; t.inst=partInst(to); loadI(t.inst); t.gen=false; t.name=(to==='bass'?'Bassline':to==='chords'?'Chords':'Melody')+' (from '+t.name.replace(/^(Sung|Hummed) /,'').toLowerCase()+')';
    return `${t.name} on ${INST.get(t.inst).name}`; },
  again(a){ const p=LAST_TAKE.part; if(!p) return; BATCH.take=p; return `Again: sing the ${p} after the count-in`; },
  track_fx(a){ const t=findTrack(a.track); if(!t) return; const w=String(a.effect||'').toLowerCase();
    /* "remove the effects from the chords": every effect off, the part stays */
    if(/^(all|effects?|fx|all effects)$/.test(w.trim())&&(a.remove||a.amount===0)){ t.fx={}; refreshTrackGains(); return `Effects off on ${t.name}`; }
    /* the AI sometimes sends EQ as an effect ({effect:"eq",amount:{high:-3}}): that is a relative EQ step on the mixer */
    if(/^(eq|equali[sz](er|ation)?)$/.test(w.trim())){ const eq=a.eq||(a.amount&&typeof a.amount==='object'?a.amount:null)||(a.band&&isFinite(+(a.change??a.amount))?{[String(a.band).toLowerCase()]:+(a.change??a.amount)}:null); return eq?ACT.mix({track:t.id,eq}):undefined; }
    const k=/rev|room|hall|space/.test(w)?'rev':/delay|echo/.test(w)?'dly':/side|pump|duck/.test(w)?'duck':/low ?cut|high ?pass|hp|rumble/.test(w)?'hp':/high ?cut|low ?pass|lp|dark|muffle/.test(w)?'lp':/drive|satur|distort|warm|grit/.test(w)?'drive':/comp|glue|punch/.test(w)?'comp':/wid|stereo|spread/.test(w)?'width':/pan/.test(w)?'pan':/preset|default|studio/.test(w)?'preset':null;
    if(!k) return; t.fx=t.fx||{};
    if(k==='preset'){ t.fx=roleFx(t.role,PROJ.style); refreshTrackGains(); return `Studio effects on ${t.name}`; }
    const d=TFX_DEF[k]; if(a.remove||a.amount===0||/off|remove|no /.test(String(a.value||''))){ delete t.fx[k]; refreshTrackGains(); return `${d.name} off on ${t.name}`; }
    const num=x=>x!=null&&x!==''&&isFinite(+x); let v=num(a.amount)?+a.amount:(num(a.change)?null:d.def*100);
    if(d.unit==='Hz'){ v=num(a.hz)?+a.hz:(num(a.amount)&&+a.amount>=20?+a.amount:(k==='hp'?(t.role==='bass'?35:t.role==='drums'?30:180):6000));
      /* a high cut under 800 Hz is never what was meant (the AI sent "amount":60 for "softer hats"): read 0-100 as how much to cut, on the log scale */
      if(k==='lp'&&!num(a.hz)&&num(a.amount)&&+a.amount<=100) v=d.max*Math.pow(d.min/d.max,clamp(+a.amount,0,100)/100);
      t.fx[k]=clamp(Math.round(v),d.min,d.max); }
    else if(k==='pan'){ t.fx.pan=clamp((num(a.amount)?+a.amount:0)/100,-1,1); ASSIST.lastPan={id:t.id,text:String(LAST_TEXT.text||'')}; } /* "left" alone right after this is a pan (focusText) */
    else { const cur=t.fx[k]||0; let nv=clamp(v==null?cur+(+a.change)/100:v/100,0,1);
      /* "add some reverb" / "more delay" never lowers it, even when the AI sends an amount under what the track has (QA, 16 Nov) */
      /* only when the add/more is about THIS effect and no number, set, less or too wet was said for it (QA, 16 Nov: "set the chords reverb to 20 and add some delay" kept 20) */
      if(nv<cur&&fxAddOnly(fxClause(LAST_TEXT.text,k,t))) nv=clamp(cur+0.1,0,1); t.fx[k]=nv; }
    if(FXOPEN) FXOPEN.add(t.id); refreshTrackGains();
    return `${d.name} on ${t.name}: ${fxShow(k,t.fx[k])}`; },
  export(a){ const fmt=String(a.format||a.value||'mp3').toLowerCase(); const len=a.minutes?Math.round(+a.minutes*60):a.seconds?+a.seconds:a.loops?Math.min(16,+a.loops):undefined;
    if(!PROJ.tracks.length) return; if(/zip|stem|ableton|wav/.test(fmt)){ exportZip(); return 'Packing the Ableton zip (WAV mix, stems and MIDI)'; } if(/mid/.test(fmt)){ exportMidiOnly(); return 'Downloading the MIDI file'; }
    if(len) { const sel=$('#mp3Len'); if(sel && [...sel.options].some(o=>+o.value===len)) sel.value=String(len); }
    exportMp3(len); return 'Making your MP3, the download starts in a few seconds'; },
  save(a){ if(a.name) PROJ.name=String(a.name).slice(0,60); if(typeof indexedDB==='undefined') return `Couldn’t save “${PROJ.name}”: this browser can’t keep songs`;
    const fail=SAVE_FAIL; saveNamed(false); /* the real result also shows as a toast */
    return fail?`Trying to save “${PROJ.name}” again: last time this browser couldn’t (${fail})`:`Saved “${PROJ.name}”`; },
  new_project(a){ newSong(a.name); return 'New song'; },
  rename(a){ if(!a.name) return; PROJ.name=String(a.name).slice(0,60); saveProject(); return `Song renamed to “${PROJ.name}”`; }
};
/* ---------- the song by voice (AI-1): arrange, section, parts, transition, loop_section, transport from ----------
   Works on the shared layout in song.js (songTemplate, songAdd, songFind …). runActions sets SONG.batch, so one request is one undo step,
   and shows one Undo chip in the song view for it. The owner's rules (14 Nov): "full track" is about 3 minutes (16-bar sections) unless
   the user says club, extended or DJ (32-bar sections, about 6 minutes); arranging never adds parts, it suggests them; transitions are drum
   transitions (a riser is a snare roll plus a crash, and Keys says so). */
const SONG_ACTS=new Set(['arrange','section','parts','transition','loop_section']);
const WHOLE_MIX=new Set(['mix','track_fx','fx','groove','hats','reshape','instrument']);
const SEC_BARS={intro:8,build:8,drop:16,break:16,verse:16,chorus:16,bridge:8,hook:8,outro:8,other:8};
const SONG_FAM={
  electronic:[['Intro','intro',16],['Build','build',16],['Drop','drop',16],['Break','break',16],['Drop 2','drop',16],['Outro','outro',16]],
  pop:[['Intro','intro',8],['Verse','verse',16],['Chorus','chorus',16],['Verse 2','verse',16],['Chorus 2','chorus',16],['Bridge','bridge',8],['Chorus 3','chorus',16],['Outro','outro',8]],
  hiphop:[['Intro','intro',8],['Hook','hook',8],['Verse','verse',16],['Hook 2','hook',8],['Verse 2','verse',16],['Hook 3','hook',8],['Outro','outro',8]],
  dnb:[['Intro','intro',16],['Build','build',16],['Drop','drop',32],['Break','break',16],['Build 2','build',16],['Drop 2','drop',32],['Outro','outro',16]],
  dnbClub:[['Intro','intro',32],['Build','build',16],['Drop','drop',32],['Break','break',32],['Build 2','build',16],['Drop 2','drop',32],['Outro','outro',32]]
};
const CLUB_WORDS=/\b(club|extended|dj|long version|longer version|6 ?min(ute)?s?|six minutes?)\b/, SHORT_WORDS=/\b(short|reel|reels|sketch|teaser|quick|30 ?sec(ond)?s?|chhota|chota|chhoti|choti)\b/;
function songFamily(style){ const s=style||PROJ.style||'house';
  return /^(dnb|liquid|dubstep)$/.test(s)?'dnb':/^(hiphop|boombap|trap|drill|lofi)$/.test(s)?'hiphop':/^(pop|rock|bollywood|punjabi|bhangra|reggaeton)$/.test(s)?'pop':'electronic'; }
const snapBars=(b,step=4)=>clamp(Math.round((+b||0)/step)*step||step,4,64);
const said=()=>normName(LAST_TEXT.text||'');
/* the section the user's own words name ("in the outro", "outro mein", "from the second drop"), or null */
const SEC_RE='((?:first|second|third|last|1st|2nd|3rd) )?(intro|build ?up|build|drop|breakdown|break|outro|chorus|verse|bridge|hook)( \\d+| two| three)?';
function secSaid(){ const t=said(); let m=t.match(new RegExp('\\b(?:in|during|for|from|throughout|out of|at|inside) (?:the )?'+SEC_RE+'\\b'))||t.match(new RegExp('\\b'+SEC_RE+' (?:mein|me|main|ke liye|ke lie|se(?! (?:pehle|pahle|phele|baad)))\\b')); return m?((m[1]||'')+m[2]+(m[3]||'')).trim():null; }
/* the user's words name a transition ("roll", "fill", "silence", "riser" …): only then does an AI transition next to a new layout count (fix 2) */
const TRANS_WORDS=/\b(rolls?|snare ?rolls?|fills?|silence|silent|gaps?|pauses?|risers?|uplifters?|sweeps?|crash|kick ?drop|transitions?|khamoshi|chup|breath)\b/;
const noGapSaid=()=>/\b(no|without|remove|lose|skip|take out|hata\w*) (?:the |a )?(gap|silence|pause)\b|\b(gap|silence|pause) (?:hata\w*|nahi|mat)\b/.test(said());
const songNote=(text,unless)=>{ (BATCH.notes=BATCH.notes||[]).push({text,unless}); };
/* "the break" when there are two: the one playing, else the one touched last (the selected one), else the first (songFind) */
function findSec(ref){ if(ref==null||ref==='') return null; if(typeof ref==='object'&&!ref.id&&ref.index!=null) ref=+ref.index;
  return songFind(typeof ref==='string'?ref.replace(/\bthe\s+/g,'').trim():ref); }
function secName(ref){ const k=songKindOf(String(ref||'').replace(/\d+/g,'')); return k==='other'?String(ref||'Section').replace(/\b(first|second|third|fourth|another|new|one more|a|an|the)\b/gi,'').trim().replace(/^\w/,c=>c.toUpperCase())||'Section':SONG_KIND_NAME[k]; }
const isGap=n=>/\b(silence|silent|gap|pause|quiet|stop|break in the beat)\b/i.test(String(n||''));
/* which tracks a word means: drums, kick (a piece inside the one drums track), bass, chords, melody, voice, all, or a track name */
const PIECE_WORD={kick:'kick',kicks:'kick',bd:'kick',hats:'hats',hat:'hats',hihat:'hats',hihats:'hats','hi-hats':'hats',clap:'clap',claps:'clap',snare:'snare',snares:'snare',perc:'perc',percussion:'perc',congas:'perc',shaker:'hats',shakers:'hats',crash:'crash',ride:'ride'};
const ROLE_OF={drums:'drums',drum:'drums',beat:'drums',groove:'drums',bass:'bass',bassline:'bass',sub:'bass',chords:'chords',chord:'chords',pad:'chords',pads:'chords',keys:'chords',harmony:'chords',strings:'chords',choir:'chords',melody:'melody',lead:'melody',arp:'melody',pluck:'melody',hook:'melody',voice:'voice',vocal:'voice',vocals:'voice'};
function partTargets(w){ const k=String(w||'').toLowerCase().replace(/^the\s+/,'').trim(); if(!k) return [];
  if(/^(all|everything|every part|the lot|all parts)$/.test(k)) return PROJ.tracks.map(t=>({t}));
  const isDrum=t=>['drums','hats','perc'].includes(songRole(t));
  if(PIECE_WORD[k]){ const own=PROJ.tracks.filter(t=>songRole(t)===(PIECE_WORD[k]==='perc'?'perc':'hats')&&PIECE_WORD[k]!=='kick'); if(own.length&&/hats|perc/.test(PIECE_WORD[k])) return own.map(t=>({t}));
    return PROJ.tracks.filter(t=>songRole(t)==='drums').map(t=>({t,piece:PIECE_WORD[k]})); }
  const r=ROLE_OF[k]; if(r) return PROJ.tracks.filter(t=>r==='drums'?isDrum(t):songRole(t)===r).map(t=>({t}));
  const t=findTrack(k); return t?[{t}]:[]; }
const PIECES=['kick','clap','snare','hats','perc'];
function partSet(s,t,on,piece){ const p=Object.assign({on:false,variant:'A'},s.parts[t.id]||{}); let wo=new Set(p.without||[]);
  if(piece){ if(on){ if(!p.on){ wo=new Set(PIECES.filter(x=>x!==piece)); p.on=true; } else wo.delete(piece); } else { if(!p.on) return; wo.add(piece); if(PIECES.every(x=>wo.has(x))) p.on=false; } }
  else { p.on=!!on; if(on) wo=new Set(); }
  songSetPart(s.id,t.id,{on:p.on,without:p.on&&wo.size?[...wo]:null}); }
/* a fresh generated version of a part, without touching the track's main pattern */
/* a hats change keeps every other drum hit exactly as it is (AI-16: "less busy hats" moved all 16 kicks' micro-timing): the beat is made
   again with the new hats, and only the hat notes of that new take replace the old hat notes. Kick, clap, snare and percussion stay. */
const HAT_KEYS={hats:[42,46],rolls:[42,46],open:[46],shaker:[44],ride:[51]};
function regenHats(t,over){ const keys=Object.keys(over||{}).filter(k=>over[k]!==undefined); regenHats.same=false; regenHats.own=null;
  if(ownDrums(t)&&keys.length&&keys.every(k=>HAT_KEYS[k])){ const m=ownMerge(t,over,'hats'); if(!m) return null; regenHats.own=m; regenHats.same=!m.n&&!m.r; return t.desc||'hats'; } /* drums you edited: only Keys' hat hits change (AI-17) */
  if(!t||t.role!=='drums'||!keys.length||keys.some(k=>!HAT_KEYS[k])) return regenTrack(t,{seed:t&&t.seed,recipe:over});
  const set=new Set(); keys.forEach(k=>HAT_KEYS[k].forEach(n=>set.add(n))); const old=t.events.slice(), keep={recipe:t.recipe,desc:t.desc,seed:t.seed}, d=regenTrack(t,{seed:t.seed,recipe:over}); if(d==null) return d;
  /* the same hat hits as before ("add open hats" when they are there): the drums stay exactly as they were, so no Undo step (AI-16 fix 1) */
  const sig=L=>JSON.stringify(L.filter(e=>set.has(e.n)).map(e=>[e.n,+(+e.b).toFixed(4),+(+e.v||0).toFixed(3),+(+e.d||0).toFixed(4)]).sort((x,y)=>x[1]-y[1]||x[0]-y[0]));
  if(sig(old)===sig(t.events)){ t.events=old; Object.assign(t,keep); regenHats.same=true; return d; }
  t.events=old.filter(e=>!set.has(e.n)).concat(t.events.filter(e=>set.has(e.n))).sort((a,b)=>a.b-b.b); return d; }
regenHats.same=false;
/* ---------- AI-17: drums Keys made that you then edited by hand (gen false after a mouse edit, recipe kept) ----------
   Groove words still work there, and never by making a new beat over your hits: swing re-times every hit on an off 16th (hits you
   drew straight too) and keeps velocities; hat words swap only the hat notes; busier, more percussion or ghost notes add hits only on
   empty steps, never where you erased one. Anything else (simpler, half time, another kick or clap) keeps your drums as they are
   and the reply says so, never a groove listing for a change that didn't happen. */
const ownDrums=t=>!!(t&&t.role==='drums'&&!t.gen&&t.recipe);
function ownKept(t){ songNote(t&&t.role==='drums'?(t.recipe?'Your drums have your own edits, so I kept them. Say “new drums” for a fresh groove.':`${t.name||'Drums'} is your own part, so I kept your notes as you played them. ${newPartSay('drums')}`):`${(t&&t.name)||'That part'} is your own part, so I kept it as it is.`); BATCH.declined=true; }
/* what to say for one of Keys' parts next to the user's own (AI-17 fix 2: "Say “add a new chords”" was wrong; each phrase really adds one) */
const newPartSay=role=>`Say “${{drums:'add another drum track',bass:'add a new bassline',chords:'add some more chords',melody:'add a new melody',voice:'add a new vocal'}[role]||'add a new part'}” for one of mine next to it.`;
/* "add another drum track", "layer more drums", "a second drum track": the only words that put a second Drums track next to one (AI-17 fix 2) */
const DRUM_LAYER=/\b(layer(?:ed|ing)?|stack|second|2nd|extra|separate|additional)\b(?: [\w'-]+){0,2}? (drums?|drum (?:track|kit|part|loop|beat)|beat)\b|\b(another|one more|a new|new|a second) drum (track|layer|part|kit)\b|\bdrums? (layer|on top)\b|\b(layer|stack)\b(?: [\w'-]+){0,3}? on top\b/;
const GROOVE_W=/\b(groov(?:y|ier|iest|e)|funk(?:y|ier|iest)|bounc(?:y|ier|iest|e)|more swing)\b/;
/* add_drums with a Drums track there already (AI-17 fix 2): Keys' untouched drums get a new take on the same track (addTrack replaceRole);
   drums the user edited or played are never doubled: groove words ("groovier", "funkier", "more bounce") change them through ownGroove
   (a bit more swing re-timing the off-beat hits, or busier on empty steps), a new artist, style or "new drums" replaces them (Undo brings
   them back), anything else keeps them with an honest reply. Returns {r} when it handled the request, 'layer' for a second track, else nothing. */
/* "new drums", "replace the drums", "different beat": words that ask for the drums there to go */
const DRUMS_NEW=/\b(new|different|another|fresh|other|change|replace|redo|swap)\b(?: [\w'-]+){0,2}? (drums?|beat|groove|drum beat|drum pattern)\b|\b(drums?|beat|groove) (again|from scratch)\b/;
/* what add_drums does with the drums already there (no side effects, so runActions can ask first): 'layer' a second track on request,
   'beside' for drums the user played (no Keys groove): Keys' beat goes in as "Drums 2" next to the take, which stays (AI-17 fix 3: fix 2
   refused every beat there), 'keep' for "new / replace drums" on played drums, 'anew' / 'groove' for drums Keys made that were edited */
function drumsPlan(a){
  const ds=PROJ.tracks.filter(x=>x.role==='drums'&&x.kind==='notes'); if(!ds.length) return null;
  const said=String(LAST_TEXT.text||'').toLowerCase().replace(/[,.!?]+/g,' ');
  if(a.layer===true||DRUM_LAYER.test(said)) return {kind:'layer'};
  if(ds.some(x=>x.gen)) return null;
  const t=ds.find(x=>x.recipe); if(!t) return DRUMS_NEW.test(said)?{kind:'keep',t:ds[0]}:{kind:'beside',t:ds[0]};
  const art=a.ref&&typeof findArtist==='function'?findArtist(a.ref):null, st=pickStyle(a.style), grooveW=GROOVE_W.test(said);
  const anew=art&&art.name!==t.ref||st&&st!==t.style&&!grooveW&&!(art&&art.name===t.ref)||DRUMS_NEW.test(said);
  if(anew) return {kind:'anew',t};
  const g={type:'groove',track:'drums'}; GROOVE_KEEP.forEach(k=>{ if(a[k]!=null) g[k]=a[k]; }); if(a.hats!=null) g.hats=a.hats;
  /* the AI's {"perc":true} ("add some percussion") is one more percussion layer, as the offline words give (tester low 3) */
  if(g.perc===true||g.percussion===true){ delete g.percussion; g.perc=clamp((+t.recipe.perc||0)+1,1,3); }
  const plain=!grooveW&&Object.keys(g).every(k=>/^(type|track)$/.test(k));
  return {kind:plain?'keep':'groove',t,g,grooveW}; }
/* the next free "Drums n" name for a drum layer, and how the reply counts it ("A second drum track"); a played take ("Acoustic Kit") is not
   counted, so the first layer next to it is always "Drums 2" (tester low 1: "Drums 3" with the reply "A second drum track") */
function drumLayerName(){ const names=new Set(PROJ.tracks.map(t=>t.name)); let n=Math.max(2,PROJ.tracks.filter(t=>t.role==='drums'&&t.kind==='notes'&&/^Drums(?: \d+)?$/.test(t.name)).length+1); while(names.has('Drums '+n)) n++; return n; }
function drumsGuard(a){
  const P=drumsPlan(a); if(!P) return; if(P.kind==='layer'||P.kind==='beside') return P.kind;
  const t=P.t; if(P.kind==='keep') return {r:ownKept(t)};
  if(P.kind==='anew'){ t.gen=true; BATCH.editedDrums=true; return 'anew'; }
  const g=P.g, grooveW=P.grooveW;
  if(grooveW&&g.swing==null&&g.energy==null&&g.change==null){ const sw=+t.recipe.swing||0, off=t.events.some(e=>{ const k=swingStep(e,sw); return k&&k.s%2===1; });
    if(off&&sw<0.33) g.swing='a bit more'; else g.change=1; }
  return {r:ownGroove(t,g)}; }
/* a hit's 16th step under the current swing: a straight step, or an off 16th pushed late by the swing; null when it sits off the grid
   (rolls, 32nds, triplets: they stay where they are). Micro-timing (the drummer feel) is what's left over. */
function swingStep(e,sw){ const x=(+e.b||0)*4, s0=Math.round(x); let s=s0, off=0, d=Math.abs(x-s0);
  if(sw>0.005){ const s1=Math.round(x-sw); if(Math.abs(s1%2)===1){ const d1=Math.abs(x-sw-s1); if(d1<d){ s=s1; off=sw; d=d1; } } }
  return d>0.2?null:{s,off,micro:x-s-off}; }
function swingRetime(t,sw){ const prev=+t.recipe.swing||0, L=L_(); let moved=0;
  t.events=t.events.map(e=>{ const k=swingStep(e,prev); if(!k||k.s%2===0) return e; const nb=Math.max(0,Math.round((k.s+sw+k.micro)/4*1000)/1000);
    if(nb>=L||Math.abs(nb-e.b)<1e-6) return e; moved++; return Object.assign({},e,{b:nb}); }).sort((a,b)=>a.b-b.b);
  t.recipe=Object.assign({},t.recipe,{swing:sw}); t.desc=grooveDescOf(t); return moved; }
function grooveDescOf(t){ try{ return makeGroove(Object.assign({},t.recipe),L_(),t.seed||1).desc; }catch(e){ return t.desc; } }
const PERC_NAME={37:'rims',38:'ghost snares',39:'claps',42:'hats',44:'shaker',45:'congas',46:'open hats',47:'toms',48:'toms',50:'high toms',51:'ride',56:'cowbell'};
/* a change on edited drums, as the difference between two takes of Keys' groove with the same seed: the one your part started from
   (its recipe now) and the one with the change. mode 'hats': Keys' hat hits that the change takes out go (if you kept them), its new hat
   hits land on steps that are empty in your part; hats you drew stay. mode 'add' (busier, more percussion, ghost notes): only new hits on
   empty steps, never a kick, never on a step you erased (that step is in the first take). */
function ownMerge(t,o,mode,only){ const sw=+t.recipe.swing||0, L=L_(), seed=t.seed||1, slot=e=>{ const k=swingStep(e,sw); return e.n+':'+(k?k.s:'x'+Math.round((+e.b||0)*8)); };
  const set=new Set(); if(mode==='hats') Object.keys(o).forEach(k=>(HAT_KEYS[k]||[]).forEach(n=>set.add(n)));
  const inScope=e=>mode==='hats'?set.has(e.n):drumPiece(e.n)!=='kick';
  let base, fresh, rec; try{ base=makeGroove(Object.assign({},t.recipe),L,seed); rec=Object.assign({},t.recipe,o); rec.energy=clamp(Math.round(+rec.energy||3),1,5); fresh=makeGroove(rec,L,seed); }catch(e){ return null; }
  const B=new Set(base.events.filter(inScope).map(slot)), F=new Set(fresh.events.filter(inScope).map(slot)), gone=mode==='hats'?new Set([...B].filter(k=>!F.has(k))):new Set();
  const bn=new Set(base.events.map(e=>e.n)), have=new Set(t.events.map(slot)), add=[]; fresh.events.forEach(e=>{ if(!inScope(e)||only&&!only(e,bn)) return; const k=slot(e); if(B.has(k)||have.has(k)) return; have.add(k); add.push(Object.assign({},e)); });
  const keep=t.events.filter(e=>!(inScope(e)&&gone.has(slot(e)))), r=t.events.length-keep.length;
  if(!add.length&&!r) return {n:0,r:0,kinds:[]};
  t.events=keep.concat(add).sort((a,b)=>a.b-b.b); t.recipe=rec; t.desc=fresh.desc;
  /* the hats left after a hat change: the ones you drew (not in Keys' groove) and Keys' own by kind, so the reply never credits Keys' hats to you (AI-17 fix 1) */
  const FS=new Set(fresh.events.map(slot)), hl=t.events.filter(e=>/^hat[COP]$/.test(drumPiece(e.n))), keysHats=[...new Set(hl.filter(e=>FS.has(slot(e))).map(e=>e.n===44?'shaker':({hatO:'open hats',hatC:'closed hats',hatP:'pedal hats'})[drumPiece(e.n)]))];
  return {n:add.length,r,kinds:[...new Set(add.map(e=>PERC_NAME[e.n]||'percussion'))],drawnHats:hl.filter(e=>!FS.has(slot(e))).length,keysHats}; }
/* busier on edited drums: one energy step; when that adds nothing on your steps, a new percussion layer, then ghost snares. A change in
   the percussion re-rolls the take's other choices, so those tries only take a new percussion instrument or ghost snares. */
const PERC_N=[37,45,47,50,56], newPerc=(e,bn)=>PERC_N.includes(e.n)&&!bn.has(e.n), ghostHit=e=>e.n===38&&(+e.v||0)<0.45;
function ownBusier(t,o){ const R=t.recipe, o2=Object.assign({},o,{perc:clamp(Math.max(+o.perc||0,(+R.perc||0)+1),0,3)}), o3=Object.assign({},o2,{energy:Math.max(+o.energy||0,+R.energy||3,4)}), o4=Object.assign({},o3,{ghost:Math.min(0.6,Math.max(+o.ghost||0,(+R.ghost||0)+0.2))});
  const f1=o.perc!=null?(e,bn)=>newPerc(e,bn)||o.ghost!=null&&ghostHit(e):o.energy!=null?null:ghostHit;
  for(const [x,f] of [[o,f1],[o2,newPerc],[o3,newPerc],[o4,(e,bn)=>newPerc(e,bn)||ghostHit(e)]]){ const m=ownMerge(t,x,'add',f); if(!m) return null; if(m.n) return m; } return null; }
/* the hats an edited part plays now, in words: "16th hats", "open hats", "a shaker" */
function ownHatsSaid(o,t){ const w=[]; if(o.hats!==undefined||o.rolls!==undefined) w.push(hatWord(t.recipe)); if(o.open) w.push('open hats'); if(o.shaker) w.push('a shaker'); if(o.ride) w.push('a ride'); return w.join(', ')||hatWord(t.recipe); }
/* the reply for a hat change on edited drums, with the real counts; nothing changed: say so (never a listing) */
function ownHatsDone(t,head){ const m=regenHats.own||{n:0,r:0}, pl=k=>k===1?'1 hit':k+' hits';
  if(!m.n&&!m.r){ songNote('Your hats already play on those steps, so nothing changed. Say “new drums” for a fresh groove.'); BATCH.declined=true; return; }
  const out=/^Hi-hats out/.test(head), left=+m.drawnHats||0, kh=m.keysHats||[], bits=[m.n?pl(m.n)+' added':'',m.r?pl(m.r)+' taken out':''].filter(Boolean).join(', ');
  if(!out) return `${head}; ${bits}, every hit you drew stays`;
  const still=kh.length?` (the ${kh.join(' and ')} still ${kh.length===1&&!/s$/.test(kh[0])?'plays':'play'})`:'';
  return `${head}; ${bits}${still}${left?`, ${left===1?'the hat you drew stays':`the ${left} hats you drew stay`}`:''}`; }
function ownGroove(t,a){ if(!t.recipe) return ownKept(t);
  const prev=+t.recipe.swing||0, over=grooveOver(a,prev,t.recipe), e0=clamp(Math.round(+t.recipe.energy||3),1,5); if(a.change!=null) over.energy=e0+Math.sign(+a.change);
  Object.keys(over).forEach(k=>over[k]===undefined&&delete over[k]); const keys=Object.keys(over);
  if(!keys.length) return ownKept(t);
  if(BATCH.swingShown&&keys.join()==='swing'&&Math.abs(over.swing-prev)<0.001) return;
  if(keys.join()==='energy'&&clamp(Math.round(over.energy),1,5)===e0){ songNote(e0>=5?'The drums are already at full energy (5 of 5), so I left them. Want more percussion, 16th hats or a shaker?':'The drums are already as sparse as they go (1 of 5). Want the hats off, or a simpler kick?'); BATCH.declined=true; return; }
  const out=[]; let kept=false;
  /* swing: your hits on the off 16ths move to the new swing; velocities, every other hit and the drummer feel stay */
  if(over.swing!==undefined){ const sw=over.swing; BATCH.swingShown=true;
    if(Math.abs(sw-prev)<0.001) out.push(swingWords(sw,prev));
    else { const n=swingRetime(t,sw); out.push(`${swingWords(sw,prev)} (${n?`${n} off-beat ${n===1?'hit':'hits'} re-timed`:'no hits on the off 16ths to move yet'}, your own hits kept)`); } }
  const hk=keys.filter(k=>HAT_KEYS[k]);
  if(hk.length){ const ho={}; hk.forEach(k=>ho[k]=over[k]); const d=regenHats(t,ho);
    if(d==null) kept=true; else if(regenHats.same){ if(!out.length) return hk.every(k=>k==='open'||k==='shaker')?sameHats(t,ho.open?'open':'shaker'):ownHatsDone(t,''); }
    else out.push(ownHatsDone(t,`Hi-hats: ${ownHatsSaid(ho,t)}`)); }
  const ak=keys.filter(k=>/^(energy|perc|ghost)$/.test(k)), up=ak.length&&ak.every(k=>k==='energy'?over.energy>e0:k==='perc'?over.perc>(+t.recipe.perc||0):+over.ghost>(+t.recipe.ghost||0));
  if(ak.length){ const o={}; ak.forEach(k=>o[k]=over[k]); const r=up?ownBusier(t,o):null;
    if(r) out.push(`${over.energy!==undefined?`Drums busier (energy ${t.recipe.energy} of 5)`:'More percussion'}: ${r.n} ${r.n===1?'hit':'hits'} added on empty steps (${r.kinds.join(', ')}), every hit you drew or kept stays`);
    else kept=true; }
  if(keys.some(k=>k!=='swing'&&!HAT_KEYS[k]&&!/^(energy|perc|ghost)$/.test(k))) kept=true;
  if(!out.length) return ownKept(t);
  if(kept) songNote('The rest stays as you edited it. Say “new drums” for a fresh groove.');
  return out.join('; '); }
function sameHats(t,kind){ const n=t.events.filter(e=>drumPiece(e.n)===(kind==='open'?'hatO':'hatP')||kind==='shaker'&&e.n===44).length;
  songNote(kind==='open'?`There are open hats in the beat already (${n} ${n===1?'hit':'hits'}), so nothing changed. Say “louder open hats” to bring them up, or “new drums” for another pattern.`:'There’s a shaker in the beat already, so nothing changed.'); BATCH.declined=true; }
/* every hat hit (closed, pedal, open) about 4 dB by velocity: "the hats are too loud", "louder hats" (AI-16 fix 1). Every other drum note stays identical. */
function hatsLevelEdit(t,op){ const H=t.events.filter(e=>/^hat[COP]$/.test(drumPiece(e.n))), n=H.length, up=op==='louder';
  if(!n){ songNote(up?'There are no hi-hats in the drums to turn up. Say “add hats” for some.':'There are no hi-hats in the drums, so nothing changed.'); BATCH.declined=true; return; }
  const vmax=Math.max(...H.map(e=>e.v||0)), vmin=Math.min(...H.map(e=>e.v||0));
  if(up&&vmin>=0.99||!up&&vmax<=0.1){ songNote(up?'The hats are already at full level. Want the kick and clap a little quieter so they stand out?':'The hats are already almost silent. Say “no hats” to take them out.'); BATCH.declined=true; return; }
  const k=up?1.6:0.55, s0=H.reduce((x,e)=>x+(e.v||0),0); H.forEach(e=>{ e.v=Math.round(clamp((e.v||0)*k,0.05,1)*1000)/1000; });
  /* what the drum strip gives back of the velocity change in dB (x0.55 measured -2.6 to -3.7 dB on three beats); hits already near full go up less */
  const db=Math.round(Math.abs((up?0.35:0.6)*20*Math.log10(H.reduce((x,e)=>x+e.v,0)/Math.max(1e-6,s0)))); /* louder measured +0.8 to +1.4 dB, quieter -2.6 to -3.7 */
  return `Hi-hats about ${Math.max(1,db)} dB ${up?'louder':'quieter'} (${n} hits${up&&db<3?', most were already near full':''}), every other drum hit as it was`; }
/* the open hats inside the drums, edited in place (AI-16): "quieter" / "louder" about 4 dB (velocity x0.55 / x1.6), "fewer" keeps every
   other hit, false removes them. Every other drum note stays identical (positions, velocities, micro-timing). */
function openHatsEdit(t,op){ const isO=e=>drumPiece(e.n)==='hatO', O=t.events.filter(isO), n=O.length, pl=k=>k===1?'1 hit':k+' hits';
  if(!n){ songNote(op==='louder'?'There are no open hats in the drums to turn up. Say “add open hats” for some.':'There are no open hats in the drums, so nothing changed.'); BATCH.declined=true; return; }
  if(op===false){ t.events=t.events.filter(e=>!isO(e)); if(t.recipe) t.recipe.open=false; if(t.desc) t.desc=t.desc.replace(/,? open hats/,''); return `Took out the open hats (${pl(n)}); the rest of the drums plays exactly as before`; }
  if(op==='fewer'){ if(n<2){ songNote('There’s only one open hat left. Say “no open hats” to take it out.'); BATCH.declined=true; return; }
    let i=0; const drop=new Set(O.filter(()=>(i++)%2===1)); t.events=t.events.filter(e=>!drop.has(e)); return `Fewer open hats: ${n-drop.size} of ${n} kept, every other drum hit as it was`; }
  const up=op==='louder', k=up?1.6:0.55, vmax=Math.max(...O.map(e=>e.v||0)), vmin=Math.min(...O.map(e=>e.v||0));
  if(up&&vmin>=0.99||!up&&vmax<=0.1){ songNote(up?'The open hats are already at full level. Want the closed hats quieter so they stand out?':'The open hats are already almost silent. Say “no open hats” to take them out.'); BATCH.declined=true; return; }
  O.forEach(e=>{ e.v=Math.round(clamp((e.v||0)*k,0.05,1)*1000)/1000; }); /* x0.55 measured about -4 dB on the drum strip (its compressor takes some back) */
  return `Open hats about 4 dB ${up?'louder':'quieter'} (${pl(n)}), every other drum hit as it was`; }
function freshEvents(t){ if(!t||!t.gen) return null; const keep={events:t.events,seed:t.seed,desc:t.desc,recipe:t.recipe}; let ev=null; try{ if(regenTrack(t)) ev=t.events; } finally{ Object.assign(t,keep); } return ev; }
/* transitions: the end of a section into the next one */
function endFor(to,bars,o={}){ to=String(to||'').toLowerCase().replace(/[\s_-]+/g,'');
  const k=/riser|rise|uplift|whoosh|noise/.test(to)?'riser':/filter|sweep/.test(to)?'fill':/roll|snare|buildup/.test(to)?'snareroll':/kick|gap|silen|pause|stop|dropout|breath/.test(to)?'kickdrop':/fill|tom/.test(to)?'fill':/crash|cymbal|impact/.test(to)?'crash':/none|off|no|remove|nothing/.test(to)?'none':null;
  if(!k) return null; if(k==='none') return {to:'none'};
  const max=o.max||64, def=k==='snareroll'||k==='riser'?(o.club?8:4):1, lim=k==='snareroll'||k==='riser'?[2,8]:k==='fill'?[1,2]:[1,1];
  const want=Math.round(+bars||def), b=Math.min(max,clamp(want,lim[0],lim[1])); const e={to:k,bars:Math.max(1,b)}; if(o.gap) e.gap=true; if(o.crash===false) e.crash=false; e.asked=want; return e; }
const END_WORD={snareroll:'snare roll',riser:'snare roll and crash (a stand-in for a riser)',fill:'drum fill',kickdrop:'kick drop and a beat of silence',crash:'crash'};
function setEnd(s,e,why){ songEdit(()=>{ if(!e||e.to==='none') s.end=null; else { const c=Object.assign({},e); delete c.asked; s.end=c; } }); SONG.view.sel=s.id;
  const S=songSections(), nx=S[S.indexOf(s)+1]; if(!e||e.to==='none') return `${s.name}: no transition`;
  if(e.asked&&e.asked!==e.bars&&e.to!=='crash') songNote(`The ${END_WORD[e.to].split(' (')[0]} is ${e.bars} bar${e.bars>1?'s':''}${e.to==='kickdrop'?', so the drop still hits':''}.`);
  if(why==='riser') songNote('Risers aren’t in the studio yet, so it’s a snare roll with a crash.',/roll/i);
  if(why==='filter') songNote('Filter sweeps aren’t in the studio yet, so it’s a drum fill.',/fill/i);
  return `${s.name}: ${e.to==='kickdrop'?'kick drop':END_WORD[e.to].split(' (')[0]}${e.to==='snareroll'||e.to==='riser'?' '+e.bars+' bars':''}${e.gap?' + a beat of silence':''}${nx?' into '+nx.name:''}`; }
/* default transitions for a whole layout (family, artist hint, club length) */
function songAutoEnds(S,fam,hint,club){ hint=hint||{};
  S.forEach((s,i)=>{ const nx=S[i+1]; if(!nx){ s.end=null; return; } let e=null;
    if(fam==='electronic'||fam==='dnb'){
      if(nx.kind==='drop'){ const into=hint.into||'snareroll'; e=endFor(into,/fill|kick/.test(into)?1:hint.roll||(s.kind==='break'&&club?8:4),{gap:hint.gap||s.kind==='break',max:s.bars,club}); }
      else if(s.kind==='drop'||s.kind==='intro') e=endFor('fill',1);
      else if(nx.kind==='build') e=endFor('fill',1); }
    else if(fam==='pop'){ if(nx.kind==='chorus') e=endFor(s.kind==='bridge'?'snareroll':'fill',2,{max:s.bars}); else if(s.kind==='chorus') e=endFor('crash',1); }
    else if(fam==='hiphop'){ if(nx.kind==='hook'||nx.kind==='chorus') e=endFor('kickdrop',1,{crash:false}); }
    if(e){ delete e.asked; s.end=e; } else s.end=null; }); }
/* the artist's way of arranging (ARTISTS[].arr): which parts play in the intro, build and break, longer intros and breaks */
function songShape(S,hint,club){ if(!hint) return; const roleIn=(list,t)=>{ const r=songRole(t), base=['drums','hats','perc'].includes(r)?'drums':r; for(const w of list){ const [k,wo]=w.split('-'); if(k===base) return {on:true,without:base==='drums'&&wo?[wo]:null}; } return {on:false}; };
  const apply=(kind,list)=>{ if(!list) return; S.filter(s=>s.kind===kind).forEach(s=>PROJ.tracks.forEach(t=>{ const r=roleIn(list,t), p=s.parts[t.id]||{variant:'A'}; s.parts[t.id]=Object.assign({},p,{on:r.on}); if(r.without) s.parts[t.id].without=r.without; else if(!r.on||!p.on) delete s.parts[t.id].without; })); };
  apply('intro',hint.intro); apply('build',hint.build); apply('break',hint.brk);
  if(hint.leadDrops) S.forEach(s=>PROJ.tracks.filter(t=>songRole(t)==='melody').forEach(t=>{ if(s.parts[t.id]) s.parts[t.id].on=s.kind==='drop'; }));
  S.forEach(s=>{ if(s.kind==='intro'&&hint.introX) s.bars=snapBars(s.bars*hint.introX,8); if(s.kind==='break'){ if(hint.breakBars) s.bars=snapBars(hint.breakBars*(club?2:1)); else if(hint.breakX) s.bars=snapBars(s.bars*hint.breakX,8); } });
  /* nothing would play (say a drums-only intro in a song with no drums): play what the template chose instead */
  S.forEach(s=>{ if(PROJ.tracks.length&&!PROJ.tracks.some(t=>s.parts[t.id]&&s.parts[t.id].on)) PROJ.tracks.forEach(t=>s.parts[t.id]=songDefaultPart(t,s.kind)); if(!PROJ.tracks.some(t=>s.parts[t.id].on)) PROJ.tracks.forEach(t=>s.parts[t.id]={on:true,variant:'A'}); }); }
/* the whole song to about N minutes: every section stays an 8, 16 or 32-bar phrase (64 only for very long ones), the way DJs count; never under about a minute
   unless the user asked for seconds or a reel (QA fix 2: "shorter" gave 12-bar drops and a 0.5-minute song). Each section can take the phrase just under or
   just over its share; of those layouts the one closest to the time asked wins ("shorter" lands at or under it, "longer" at or over), keeping each section
   near its share, the drops matched and longest, and builds at 16 bars or less */
const PHRASES=[8,16,32,64];
function songScaleTo(minutes){ const S=songSections(), have=songBars(); if(!have) return null; let mins=clamp(+minutes||0,0.25,12);
  if(mins<1&&!/\b(\d+ ?sec\w*|seconds?|reels?|teaser|short version)\b/.test(said())){ mins=1; if(songSecs(have)<=75) songNote('It’s about a minute already, the shortest a full song goes here.'); }
  const want=Math.round(mins*60*CTRL.bpm/240), f=want/have, dir=want<have?-1:1, ideal=S.map(s=>Math.max(4,s.bars*f));
  const opts=ideal.map(x=>{ const P=PHRASES.filter(p=>p<64||x>=48), lo=[...P].reverse().find(p=>p<=x)||P[0], hi=P.find(p=>p>=x)||P[P.length-1]; return lo===hi?[lo]:[lo,hi]; });
  const score=B=>{ const tot=B.reduce((a,b)=>a+b,0), err=Math.abs(tot-want)/want, wrong=Math.max(0,dir*(want-tot))/want; let shape=0, pen=0;
    const drops=B.filter((b,i)=>S[i].kind==='drop'), dmin=drops.length?Math.min(...drops):0;
    B.forEach((b,i)=>{ shape+=Math.abs(Math.log2(b/ideal[i])); if(S[i].kind==='build'&&b>16) pen+=0.1; if(S[i].kind!=='drop'&&dmin&&b>dmin) pen+=0.05; });
    if(drops.length>1&&drops.some(b=>b!==drops[0])) pen+=0.1; return 3*err+3*wrong+shape/B.length+pen; };
  let best=opts.map(o=>o[0]), bs=Infinity;
  if(opts.length<=12){ const n=opts.length, walk=(i,B)=>{ if(i===n){ const v=score(B); if(v<bs-1e-9){ bs=v; best=B.slice(); } return; } for(const b of opts[i]){ B.push(b); walk(i+1,B); B.pop(); } }; walk(0,[]); }
  else best=ideal.map(x=>PHRASES.filter(p=>p<64||x>=48).reduce((a,p)=>Math.abs(p-x)<Math.abs(a-x)?p:a,8));
  const tot=best.reduce((a,b)=>a+b,0);
  if(dir<0&&tot>want*1.15&&best.every(b=>b===8)&&S.length>3) songNote('Every part is already 8 bars, so it can’t get shorter without losing one. Say “remove the break” to cut a part.');
  songEdit(S=>{ S.forEach((s,i)=>{ s.bars=best[i]; if(s.end&&s.end.bars>s.bars) s.end.bars=Math.max(1,Math.min(s.end.bars,s.bars/2)); }); },{structure:true});
  const mm=Math.round(songSecs(songBars())/30)/2; return `About ${mm} minute${mm===1?'':'s'}: ${S.map(s=>s.name+' '+s.bars).join(' · ')} · ${songLenText()}`; }
function songMainSel(){ const S=songSections(), m=S.find(s=>s.kind==='drop')||S.find(s=>s.kind==='chorus'||s.kind==='hook')||S[0]; if(m){ SONG.view.sel=m.id; songViewSave(); } }
/* the instrument guard: with a known artist, an instrument the user didn't say is the AI's guess; the artist's sound wins */
function instSaid(a){ if(!a.instrument||!LAST_TEXT.text||!findArtist(a.ref||a.artist||a.like)) return a.instrument; const t=' '+LAST_TEXT.text.toLowerCase()+' ', id=resolveInst(a.instrument), I=id&&INST.get(id);
  if(t.includes(String(a.instrument).toLowerCase())||(I&&t.includes(I.name.toLowerCase()))||INST_WORDS.some(([k,re])=>k===id&&re.test(t))) return a.instrument; return undefined; }

/* drum notes for a transition, in beats from the start of the section (song.js songFlat adds them; up to 4 beats past the end for the crash) */
function transitionEvents(s,t){ const e=s.end; if(!e||!e.to||e.to==='none') return []; if(PROJ.tracks.find(x=>songRole(x)==='drums')!==t) return []; /* one drums track plays the transition */ const len=s.bars*4, S=songSections(), last=S[S.length-1]===s, out=[];
  const has=n=>[t.events].concat(Object.values(t.patterns||{}).map(p=>p.events)).some(ev=>ev&&ev.some(x=>x.n===n)), sn=has(38)?38:has(39)?39:has(40)?40:38;
  if(e.to==='snareroll'||e.to==='riser'){ const B=Math.min(s.bars,clamp(Math.round(+e.bars||4),1,8)), st=len-B*4, R=e.to==='riser';
    for(let b=st;b<len-1e-6;){ const f=(b-st)/(B*4), step=len-b<=1+1e-6?0.125:(R?(f<0.3?0.5:0.25):(f<0.25?1:f<0.5?0.5:0.25)); out.push({b,d:Math.min(0.2,step),n:sn,v:+(0.3+0.68*Math.min(1,f+step/(B*4))).toFixed(3)}); b=+(b+step).toFixed(4); }
    if(R) for(let b=len-4;b<len-1e-6;b+=0.5) out.push({b,d:0.4,n:46,v:+(0.35+0.5*(b-len+4)/4).toFixed(3)}); }
  else if(e.to==='fill'){ const B=clamp(Math.round(+e.bars||1),1,2), st=len-2-(B-1)*2;
    for(let b=st;b<len-1-1e-6;b+=0.25) out.push({b,d:0.2,n:sn,v:+(0.5+0.25*(b-st)/(len-1-st)).toFixed(3)});
    [50,48,47,45].forEach((n,i)=>out.push({b:len-1+i*0.25,d:0.25,n,v:0.85})); }
  if(!last&&e.crash!==false) out.push({b:len,d:2,n:49,v:0.9});
  return out; }
/* which notes stop for a transition: [{from, only}] in beats from the section start; only = drum pieces (drums tracks), none = every note of the track. songFlat starts each cut 1/16 beat early (SONG_EARLY) so hits the drummer pushes early stay out */
function transitionCut(s,t){ const e=s.end; if(!e||!e.to||e.to==='none') return null; const len=s.bars*4, drum=t.role==='drums'||!!(INST.get(t.inst)||{}).drums, out=[];
  if(e.to==='kickdrop'){ if(drum) out.push({from:len-4,only:['kick']}); else if(songRole(t)==='bass') out.push({from:len-4}); out.push({from:len-1}); }
  /* a beat of silence after a roll: the kick also sits out the beat before it, because deep kicks ring for about 3 beats (kitDeepTechno 1.4 s) and would fill the gap */
  else if(e.gap){ if(drum) out.push({from:len-2,only:['kick']}); out.push({from:len-1}); }
  return out; }

Object.assign(ACT,{
  arrange(a){
    if(!PROJ.tracks.length){ songNote('There’s nothing to arrange yet. Start with a beat: say “make a house beat” or name an artist.'); return; }
    BATCH.arranged=true;
    const t=said(), named=a.ref&&findArtist(a.ref)&&(!t||findArtist(a.ref).names.some(n=>t.includes(normName(n)))), artist=named?findArtist(a.ref):findArtist(PROJ.ref);
    const style=(named&&artist.style)||PROJ.style||(artist&&artist.style)||'house', fam=songFamily(style), hint=fam==='electronic'?(artist&&artist.arr)||null:null;
    if(a.minutes&&songArranged()&&!(a.sections&&a.sections.length)){ const r=songScaleTo(a.minutes); return r; }
    let kind=String(a.template||'').toLowerCase(); if(Array.isArray(a.sections)&&a.sections.length) kind='custom';
    if(kind!=='custom'){ const club=t?CLUB_WORDS.test(t):/club|extended|dj|long/.test(kind), short=t?SHORT_WORDS.test(t)&&!/\b(full|whole|complete)\b/.test(t):/short|reel|sketch/.test(kind); kind=club?'club':short?'short':'full'; }
    let secs, label;
    if(kind==='custom'){ const list=[]; let gapAfter=-1;
      a.sections.forEach(x=>{ const nm=typeof x==='string'?x:(x&&(x.name||x.kind))||''; if(isGap(nm)){ gapAfter=list.length-1; return; } const k=songKindOf(nm);
        list.push({name:secName(nm),kind:k,bars:snapBars((x&&x.bars)||SEC_BARS[k])}); });
      if(!list.length) return; secs=list; secs.gapAfter=gapAfter; label='Your song'; }
    else if(kind==='short'){ secs=SONG_TEMPLATES.short.secs.map(([name,k,bars])=>({name,kind:k,bars})); label='Short version'; }
    else { const base=fam==='dnb'&&kind==='club'?SONG_FAM.dnbClub:SONG_FAM[fam]; secs=base.map(([name,k,bars])=>({name,kind:k,bars:kind==='club'&&fam==='electronic'?32:bars})); label=kind==='club'?'Club track':'Full track'; }
    songTemplate(secs);
    const S=songSections(), club=kind==='club';
    songEdit(S=>{ if(kind!=='short') songShape(S,hint,club);
      songAutoEnds(S,fam,hint,club); if(kind==='short') S.forEach(s=>s.end=null);
      if(secs.gapAfter>=0&&S[secs.gapAfter]){ const e=endFor('kickdrop',1); delete e.asked; S[secs.gapAfter].end=e; } },{structure:true});
    if(kind==='club'&&fam!=='electronic'&&fam!=='dnb') songScaleTo(6);
    if(a.minutes) songScaleTo(a.minutes);
    songMainSel(); SONG.cursor=0;
    const miss=[!PROJ.tracks.some(t=>songRole(t)==='bass')&&'a bassline',!PROJ.tracks.some(t=>songRole(t)==='chords')&&'chords'].filter(Boolean);
    if(miss.length) songNote(miss.length>1?'There’s no bassline or chords yet: want them? Say “add a bassline”.':miss[0]==='chords'?'There are no chords yet: want some? Say “add chords”.':'There’s no bassline yet: want one? Say “add a bassline”.',/bass|chord/i);
    return `${label}${hint&&named?' like '+artist.name:''}: ${S.map(s=>s.name+' '+s.bars).join(' · ')} · ${songLenText()}`; },
  section(a){ const d=String(a.do||a.action||a.value||'').toLowerCase();
    if(/^(add|insert|new|create)/.test(d)) return songAddSec(a);
    if(!songArranged()&&!/rename/.test(d)){ songNote('There’s no song layout yet. Say “make it a full track” first.'); return; }
    const s=findSec(a.section||a.name); if(!s){ songNote(`I couldn’t find ${a.section?'“'+a.section+'”':'that section'} in the song.`); return; }
    if(/^(remove|delete|cut|drop|kill)/.test(d)){ if(songSections().length<2) return; songRemove(s.id); return `Removed ${s.name}`; }
    if(/^(dup|copy|repeat|clone)/.test(d)){ const S=songSections(), tg=a.after?findSec(a.after):null, at=tg?S.indexOf(tg)+1:S.indexOf(s)+1; const c=songAdd({copyOf:s.id,at,chip:false}); songAutoAround(c); songRenumber([c.kind]); return `Copied ${s.name} to ${c.name}`; }
    if(/^(move)/.test(d)){ const S=songSections(), tg=findSec(a.after||a.before); if(!tg||tg===s) return; const rest=S.filter(x=>x!==s); const at=rest.indexOf(tg)+(a.after?1:0); if(!songMove(s.id,at)){ songNote(`${s.name} is already ${a.after?'after':'before'} ${tg.name}.`); return; } SONG.view.sel=s.id; return `Moved ${s.name} ${a.after?'after':'before'} ${tg.name}`; }
    if(/^(rename|name)/.test(d)){ const was=s.name; if(!a.name||!songRename(s.id,a.name)) return; return `Renamed ${was} to ${s.name}`; }
    /* length: bars (an exact number) or change (+8, -8); "longer" with no number = 8 more bars */
    const was=s.bars; let want=a.bars!=null&&a.bars!==''?+a.bars:a.change!=null&&a.change!==''?was+(+String(a.change).replace(/[^\d.-]/g,'')||0):was+(/short|less|cut|trim|minus/.test(d)?-8:8);
    if(a.bars!=null&&/longer|more|add|extend/.test(d)&&+a.bars<=16&&+a.bars<was) want=was+(+a.bars); /* "8 bars longer" sent as bars:8 */
    const b=snapBars(want); if(b===was){ return `${s.name} stays ${was} bars`; }
    if(Math.abs(b-want)>=1) songNote(`${s.name} is now ${b} bars.`);
    songResize(s.id,b); SONG.view.sel=s.id; return `${s.name}: ${was} → ${b} bars`; },
  parts(a){ if(!songArranged()){ songNote('There’s no song layout yet. Say “make it a full track” first.'); return; }
    const all=/^(all|every|everywhere|whole|song)/i.test(String(a.section||'')), list=all?songSections():[findSec(a.section||'this')].filter(Boolean);
    if(!list.length){ songNote(`I couldn’t find ${a.section?'“'+a.section+'”':'that section'} in the song.`); return; }
    const arr=x=>(Array.isArray(x)?x:x==null?[]:[x]).map(String), said_=[]; const missing=[];
    for(const s of list){
      const only=arr(a.only); if(only.length){ const keep=new Map(); only.forEach(w=>{ const tg=partTargets(w); if(!tg.length) missing.push(w); tg.forEach(x=>{ const k=keep.get(x.t)||{pieces:[]}; if(x.piece) k.pieces.push(x.piece); else k.whole=true; keep.set(x.t,k); }); });
        if(keep.size){ PROJ.tracks.forEach(t=>{ const k=keep.get(t); if(!k){ partSet(s,t,false); return; } if(k.whole) partSet(s,t,true); else { songSetPart(s.id,t.id,{on:true,without:PIECES.filter(p=>!k.pieces.includes(p))}); } }); said_.push('only '+only.join(', ')); } }
      arr(a.out).forEach(w=>{ const tg=partTargets(w); if(!tg.length){ missing.push(w); return; } tg.forEach(x=>partSet(s,x.t,false,x.piece)); said_.push(w+' out'); });
      arr(a.in).forEach(w=>{ const tg=partTargets(w); if(!tg.length){ missing.push(w); return; } tg.forEach(x=>partSet(s,x.t,true,x.piece)); said_.push(w+' in'); });
      arr(a.vary).forEach(w=>{ const tg=partTargets(w).filter(x=>x.t.kind==='notes'); if(!tg.length){ missing.push(w); return; }
        tg.forEach(({t})=>{ const L=songMakeUnique(s.id,t.id); if(!L) return; const ev=freshEvents(t); if(ev) songEdit(()=>{ t.patterns[L].events=ev; }); });
        said_.push(`its own ${tg.map(x=>x.t.name.toLowerCase()).join(', ')}${tg.some(x=>x.t.gen)?'':' (a copy to edit; your own part isn’t regenerated)'}`); });
      SONG.view.sel=s.id; }
    if(missing.length) songNote(`There’s no ${[...new Set(missing)].join(' or ')} in this song yet.`);
    if(!said_.length) return; const nm=all?'Whole song':list[0].name; return `${nm}: ${[...new Set(said_)].join(', ')}`; },
  transition(a){ if(!songArranged()){ songNote('There’s no song layout yet. Say “make it a full track” first.'); return; }
    /* a new layout already has its transitions (a roll and a beat of silence into each drop); a transition the AI adds next to it, when the user didn't ask for one, would replace them (QA fix 2) */
    if(BATCH.arranged&&said()&&!TRANS_WORDS.test(said())) return;
    const S=songSections(); let s=a.section!=null&&a.section!==''?findSec(a.section):null;
    if(!s&&a.before){ const n=findSec(a.before); s=n?S[S.indexOf(n)-1]||null:null; }
    if(!s&&(a.into||a.before)){ const n=findSec(a.into||a.before); s=n?S[S.indexOf(n)-1]||null:null; }
    if(!s){ const d=S.find((x,i)=>i&&x.kind==='drop'); s=d?S[S.indexOf(d)-1]:null; }
    if(!s){ songNote('I couldn’t tell which part that transition goes on.'); return; }
    const w=String(a.to||a.kind||'snareroll').toLowerCase(), e=endFor(w,a.bars,{max:s.bars}), was=s.end;
    /* a roll with no length keeps the roll that is there; a roll with no gap field keeps the beat of silence that is there (QA fix 2: Llama's bare "snareroll" wiped it) */
    if(e&&(e.to==='snareroll'||e.to==='riser')&&was){ const hadRoll=was.to==='snareroll'||was.to==='riser';
      if((a.bars==null||a.bars==='')&&hadRoll){ e.bars=Math.min(s.bars,was.bars||e.bars); delete e.asked; }
      if(a.gap==null&&(was.gap||was.to==='kickdrop')&&!noGapSaid()) e.gap=true; }
    if(!e){ songNote(`I can do a snare roll, a drum fill, a kick drop with a gap, or a crash.`); return; }
    /* Llama sometimes sends a roll and then a crash for the same section ("riser" = roll + crash): the roll already ends on a crash, so keep it */
    BATCH.ends=BATCH.ends||{}; const prev=BATCH.ends[s.id]; if(prev&&(e.to==='crash'||a.gap===true&&e.to===prev)){ if(a.gap===true&&s.end){ songEdit(()=>{ s.end.gap=true; }); } return; } BATCH.ends[s.id]=e.to;
    if(a.gap===true&&e.to!=='kickdrop') e.gap=true;
    const sd=said(); return setEnd(s,e,/riser|rise|uplift/.test(w)||(e.to==='snareroll'&&/\b(risers?|uplifters?)\b/.test(sd))?'riser':/filter|sweep/.test(w)||(e.to==='fill'&&/\bsweeps?\b/.test(sd))?'filter':null); },
  loop_section(a){ const r=String(a.section==null?a.value||'':a.section);
    if(!songArranged()||/^(song|whole|all|full|none|off|stop|everything|entire)/i.test(r)||!r){ songLoop(null); if(songArranged()){ if(!songOn()) songMode('song',{noPlay:true}); songPlay({from:1}); return 'Playing the whole song'; } if(!TR.running) loopPlay(); return 'Playing the loop'; }
    const s=findSec(r); if(!s){ songNote(`I couldn’t find “${r}” in the song.`); return; } songLoop(s.id); if(!TR.running) songPlay(); return `Looping ${s.name}`; }
});
/* "add a second drop": copies the first drop, with a break before it when there isn't one, placed before the outro */
function songAddSec(a){ const raw=String(a.name||a.section||'Section'); const S=songSections();
  if(isGap(raw)){ let s=a.after?findSec(a.after):null; if(!s&&a.before){ const n=findSec(a.before); s=n?S[S.indexOf(n)-1]:null; } return ACT.transition({section:s?s.id:undefined,to:'kickdrop'}); } /* "add a silence before the drop" is a gap, not a section */
  const kind=songKindOf(raw.replace(/\d+/g,'')), name=secName(raw), same=S.filter(s=>s.kind===kind&&kind!=='other');
  const tgA=a.after?findSec(a.after):null, tgB=a.before?findSec(a.before):null, outro=[...S].reverse().find(s=>s.kind==='outro');
  let at=tgA?S.indexOf(tgA)+1:tgB?S.indexOf(tgB):kind==='intro'?0:kind==='outro'||!outro?S.length:S.indexOf(outro);
  if(!songArranged()&&(kind==='intro'||kind==='build')) at=0;
  /* a break next to a break is one long break, not two (QA, 22 Nov bug 6): say so and offer to make it longer */
  if(kind==='break'&&songArranged()){ const nb=[S[at-1],S[at]].find(x=>x&&x.kind==='break'); if(nb){ const pr=S[S.indexOf(nb)-1]; songNote(`There’s already a ${nb.bars}-bar break there (${nb.name}${pr?', after '+pr.name:''}). Say “make the break longer” to stretch it.`); BATCH.declined=true; return; } }
  const made=[]; const bars=a.bars?snapBars(a.bars):null;
  if(kind==='drop'&&same.length&&!(S[at-1]&&(S[at-1].kind==='break'||S[at-1].kind==='build'))){ const br=S.find(s=>s.kind==='break'); made.push(songAdd(br?{copyOf:br.id,name:'Break',at,chip:false}:{name:'Break',kind:'break',bars:16,at,chip:false})); at++; }
  made.push(same.length&&['drop','chorus','hook','verse','break','build'].includes(kind)?songAdd({copyOf:same[0].id,name,at,chip:false,bars:bars||undefined}):songAdd({name,kind,bars:bars||SEC_BARS[kind],at,chip:false}));
  if(bars) songEdit(()=>{ made[made.length-1].bars=bars; },{structure:true});
  made.forEach(songAutoAround); songRenumber(made.map(s=>s.kind)); const S2=songSections(), last=made[made.length-1], nx=S2[S2.indexOf(last)+1];
  return `Added ${made.map(s=>s.name+' ('+s.bars+' bars)').join(' and ')}${nx?' before '+nx.name:''}`; }
/* sections of one kind are numbered in song order (Drop, Drop 2, Drop 3), as long as they all still have their plain names */
function songRenumber(kinds){ if(BATCH.acting){ (BATCH.renum=BATCH.renum||[]).push(...kinds); return; } const S=songSections(), was=new Map(S.map(s=>[s.id,s.name]));
  songEdit(()=>{ [...new Set(kinds)].forEach(k=>{ const base=SONG_KIND_NAME[k]; if(!base||k==='other') return; const all=S.filter(s=>s.kind===k), re=new RegExp('^'+base+'(?: \\d+)?$','i');
    if(all.length<2||!all.every(s=>re.test(s.name))) return; all.forEach((s,i)=>{ s.name=i?base+' '+(i+1):base; }); }); });
  const ren=new Map(); S.forEach(s=>{ if(was.get(s.id)!==s.name) ren.set(was.get(s.id),s.name); }); return ren; }
/* the replies were written with the names before renumbering: swap old names for new ones in one pass (Drop 3 ↔ Drop 2) */
function songRenamed(list,ren){ if(!ren||!ren.size) return list; const keys=[...ren.keys()].sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  const re=new RegExp('\\b('+keys.join('|')+')\\b(?! ?\\d)','g'); return list.map(x=>typeof x==='string'?x.replace(re,m=>ren.get(m)||m):x); }
/* after a section is added or copied: the section before it and the new one get the usual transition if they have none */
function songAutoAround(s){ const S=songSections(), i=S.indexOf(s); if(i<0) return; const fam=songFamily(), art=findArtist(PROJ.ref), hint=fam==='electronic'&&art?art.arr:null;
  songEdit(()=>{ const tmp=S.map(x=>Object.assign({},x)); songAutoEnds(tmp,fam,hint,false); [i-1,i].forEach(j=>{ if(j>=0&&S[j]&&!S[j].end&&tmp[j].end) S[j].end=tmp[j].end; }); }); }
/* one request = one undo step: song edits wait in memory (SONG.batch) and everything is saved once at the end.
   Arrangement actions run after the parts they arrange, and playback after both */
function orderActions(list){ const rank=a=>{ const t=a.type; return t==='arrange'?1:t==='section'||t==='parts'||t==='transition'?2:t==='loop_section'||t==='transport'||t==='export'||t==='sing'||t==='again'?3:0; };
  return list.map((a,i)=>({a,i,r:rank(a)})).sort((x,y)=>x.r-y.r||x.i-y.i).map(x=>x.a); }
/* actions whose whole effect is in the song (PROJ and the tempo), so "the undo history didn't move" means "nothing changed"; neutral ones (play, loop) never change it */
const NOOP_PURE=new Set(['arrange','section','parts','transition','groove','hats','tempo','bars','key','style','instrument','quantize','transpose']), NOOP_NEUTRAL=new Set(['transport','loop_section']);
/* which part of what the user said is about effect k: "set the chords reverb to 20 and add some delay" → "add some delay" for the delay.
   A half without a verb of its own ("…and delay to the chords") reads with the half before it. null when the effect isn't named. */
const FX_WORDS={hp:/\b(low ?cut|high ?pass|rumble)\b/,lp:/\b(high ?cut|low ?pass)\b/,rev:/\b(reverb|verb|room|hall|space|wet|wetter|dry|drier)\b/,dly:/\b(delay|echo(es)?)\b/,duck:/\b(sidechain|side chain|pump\w*|duck\w*)\b/,drive:/\b(drive|saturat\w*|distort\w*|grit\w*|warm\w*)\b/,comp:/\b(compress\w*|glue|punch\w*)\b/,width:/\b(width|wide\w*|stereo|spread)\b/};
const FX_VERB=/\d|\b(add|more|some|set|make|put|turn|give|less|lower|reduce|raise|boost|increase|cut|remove|kill|drop|take|no|too|bring|push|pull|want|need|use|dry|wet)\b/;
function fxClause(text,k,tr){ const re=FX_WORDS[k]; if(!re) return null; const s=String(text||'').toLowerCase().replace(/\bmor\b/g,'more');
  const parts=s.split(/\s*(?:[,;.]|\band then\b|\bthen\b|\band\b|\bbut\b|\bplus\b|\balso\b)\s*/).filter(x=>x.trim());
  /* "more reverb on the chords and less on the melody": the melody's half is the one that names the melody */
  const RW=typeof ROLE_WORDS!=='undefined'?ROLE_WORDS:[], rre=tr&&(RW.find(([r])=>r===tr.role)||[])[1], nm=tr&&tr.name&&tr.name.length>2?tr.name.toLowerCase():null;
  const names=c=>!!tr&&(rre&&rre.test(' '+c+' ')||!!nm&&c.includes(nm)), pick=i=>{ let c=parts[i]; for(let j=i-1;j>=0&&!FX_VERB.test(c.replace(re,' '));j--) c=parts[j]+' '+c; return c; };
  let i=parts.findIndex(c=>re.test(c)&&names(c)); if(i<0&&tr) i=parts.findIndex(c=>names(c)&&FX_VERB.test(c)&&!Object.values(FX_WORDS).some(r=>r!==re&&r.test(c)));
  if(i<0) i=parts.findIndex(c=>re.test(c)); return i<0?null:pick(i); }
/* "add some reverb" / "more delay": raise it, never lower it. Not when a number, set, less, too wet or dry was said for it. */
function fxAddOnly(c){ return !!c&&/\b(add|more|some|extra|boost|increase|zyada|jyada)\b/.test(c)&&!/\d|\b(set|less|lower|reduce|down|remove|no|cut|kam|too|dry|drier|off|kill|drop)\b/.test(c); }
/* "remove the reverb from the chords", "take the delay off the bass", "kill the reverb", "no reverb on the chords": the effect word, else null */
function fxOffSaid(text,t){ const r=fxPartSaid(text,t); return r&&r.fx||null; }
/* a clause aims remove/delete/get rid of at part t itself ("remove the melody and turn off the reverb"): the part goes, the effect clause doesn't stop it */
function removesPart(text,t){ const r=fxPartSaid(text,t); return !!(r&&r.aimed); }
function fxPartSaid(text,t){ const FXW='reverb|verb|delay|echo|sidechain|side chain|compression|compressor|drive|saturation|distortion|width|low ?cut|high ?cut|effects?|fx';
  const R1=new RegExp('\\b(?:remove|take off|take out|kill|lose|drop|get rid of|turn off|switch off|delete|no|without)(?: the| any| all the| all| my| that)? ('+FXW+')\\b'), R2=new RegExp('\\btake (?:the |all the |that )?('+FXW+') (?:off|out)\\b');
  const RW=typeof ROLE_WORDS!=='undefined'?ROLE_WORDS:[], part=c=>RW.find(([k,re])=>re.test(c)), off=c=>{ const m=(' '+c+' ').match(R1)||(' '+c+' ').match(R2); return m?(m[1]==='verb'?'reverb':m[1]):null; };
  const cl=String(text||'').toLowerCase().split(/\s*(?:[,;.]|\band then\b|\bthen\b|\band\b|\bbut\b|\balso\b)\s*/).filter(x=>x.trim());
  /* the clause that names THIS part decides (QA, 16 Nov: "remove the melody and turn off the reverb" kept the melody):
     "remove/delete/get rid of the melody" removes it; "remove the reverb from the chords" turns the effect off. A half with no verb ("…and the bass") reads with the half before it. */
  if(t){ const rre=(RW.find(([r])=>r===t.role)||[])[1], nm=t.name&&t.name.length>2?t.name.toLowerCase():null, names=c=>!!(rre&&rre.test(' '+c+' ')||nm&&c.includes(nm));
    const VERB=/\b(remove|delete|kill|lose|drop|get rid|take|turn|switch|no|without|cut|mute|add|make|put|give|set)\b/, RM=/\b(remove|delete|kill|lose|drop|get rid of|take out|take off|take away|bin|scrap|ditch|clear|erase)\b/;
    let named=false;
    for(let i=0;i<cl.length;i++){ if(!names(cl[i])) continue; named=true; let c=cl[i];
      /* "delete the drums and the bass": the verbless half borrows the verb of the half before it */
      if(!VERB.test(c)) for(let j=i-1;j>=0;j--){ const v=cl[j].match(/\b(remove|delete|kill|lose|drop|get rid of|take out|take off|turn off|switch off|no|without|mute)\b/); if(v){ c=v[1]+' '+c; break; } if(VERB.test(cl[j])) break; }
      const fw=off(c), p=part(' '+c+' ');
      /* the remove verb is aimed at the part itself ("remove the melody", "delete the bass", "remove the melody without the reverb"), not at an effect on it */
      const aimed=[...c.matchAll(new RegExp(RM.source,'g'))].some(m=>{ const after=c.slice(m.index+m[0].length).replace(/^\s*((the|my|that|this|those|these|all|whole|entire|current|new)\s+)*/,'');
        const pm=rre&&after.match(new RegExp('^'+rre.source.replace(/^\\b/,'')))||nm&&after.startsWith(nm)&&[nm]; if(!pm) return false;
        /* "remove the chords reverb", "remove the melody's reverb": the effect is the object, not the part */
        return !new RegExp("^(['’]s|s['’])?\\s*("+FXW+")\\b").test(after.slice(pm[0].length)); });
      if(aimed) return {aimed:true}; if(fw&&(!p||p[0]===t.role||names(c))) return {fx:fw};
      const fx2=RM.test(c)&&(c.match(new RegExp('\\b('+FXW+')\\b'))||[])[1]; if(fx2) return {fx:fx2==='verb'?'reverb':fx2}; }
    if(named) return null; }
  /* no clause names this part: an effect-off clause that names no part at all ("remove the reverb") */
  for(const c of cl){ const fw=off(c); if(fw&&!part(' '+c+' ')) return {fx:fw}; }
  return null; }
function runActions(list){
  const done=[], songDone=[], kinds=[]; let changed=false; BATCH={startBpm:CTRL.bpm,notes:[]}; if(typeof undoBoundary==='function') undoBoundary(); const last0=typeof UNDO!=='undefined'?UNDO.last:null;
  /* done.segs[i]: which half of a two-part sentence each result came from (offline "mute the drums and solo the bass") */
  done.segs=[]; const u0=typeof UNDO!=='undefined'?(UNDO.pushes||0):-1;
  const raw=(list||[]).map(normAction).filter(a=>a&&ACT[a.type]); BATCH.aiActs=raw; let acts=orderActions(onePart(raw)); const before=songSnapshot();
  /* the beat half of the request is refused (drums the user played or edited are kept): its style, vibe and tempo never come along, so
     "new techno drums" over a played take keeps the tempo and the reply never says a beat was made (AI-17 fix 3) */
  { const ad=acts.find(a=>a.type==='add_drums'); if(ad){ const pl=drumsPlan(ad); if(pl&&pl.kind==='keep'){ const off=acts.filter(a=>/^(style|vibe|tempo)$/.test(a.type)); if(off.length){ acts=acts.filter(a=>!off.includes(a)); BATCH.guardActs=(BATCH.guardActs||[]).concat(off); } } } }
  BATCH.ran=acts;
  /* each part as it is now, so its earlier version can come back later, and so the log knows which parts this request changed (AI-9) */
  const pre=new Map(PROJ.tracks.map(t=>[t.id,{sig:partSig(t),mix:partMix(t),copy:null,t}])), prog0={prog:PROJ.prog?PROJ.prog.slice():PROJ.prog,locked:PROJ.progLocked};
  pre.forEach(x=>{ if(x.t.kind==='notes') x.copy=partCopy(x.t); });
  SONG.batch=true; SONG.batchChip=null; BATCH.acting=true;
  try{ for(const a of acts){ try{ const r=ACT[a.type](a); if(r){ done.push(r); done.segs.push(a.seg); kinds.push([a.type,r]); changed=true; if(SONG_ACTS.has(a.type)||(a.type==='transport'&&a.from!=null)) songDone.push(r); } }catch(e){ console.warn('action failed',a,e); } } }
  finally{ BATCH.acting=false; }
  /* a level, EQ, effect or groove change said about one section ("the melody is too loud in the drop") is for the whole song: there is no
     per-section mix yet, so the reply says so plainly (QA, 22 Nov bug 3) */
  try{ const sec=LAST_TEXT.text&&songArranged()?secSaid():null;
    if(sec&&kinds.some(([t],i)=>WHOLE_MIX.has(t)&&!(t==='mix'&&acts.some(a=>a.type==='mix'&&(a.mute!=null||a.solo!=null))))) songNote(`That’s in the whole song, not only the ${sec}: one section can’t be mixed on its own yet.`,/whole song|every section/i); }catch(e){}
  /* new sections are numbered in song order once every action has run, so the AI's later actions still find "Drop 3" by the name it gave */
  try{ if(BATCH.renum){ const ren=songRenumber(BATCH.renum); if(ren&&ren.size){ const d2=songRenamed(done,ren), s2=songRenamed(songDone,ren); done.splice(0,done.length,...d2); songDone.splice(0,songDone.length,...s2); BATCH.notes.forEach(n=>{ n.text=songRenamed([n.text],ren)[0]; }); } } }
  finally{ SONG.batch=false; }
  if(changed){ saveProject(); renderTracks(); uiLoop(); }
  /* what changed, part by part: kept versions for "go back to the previous …", and the change log the AI reads as "recent" */
  try{ const ver={tracks:{},prog:prog0.prog,locked:prog0.locked,follow:BATCH.follow?[...BATCH.follow]:[]}, touched=new Set();
    PROJ.tracks.forEach(t=>{ const x=pre.get(t.id); if(!x){ touched.add(t.role); return; } if(x.sig!==partSig(t)){ touched.add(t.role); if(x.copy) ver.tracks[t.id]=x.copy; } else if(x.mix!==partMix(t)) touched.add(t.role); });
    pre.forEach((x,id)=>{ if(!PROJ.tracks.some(t=>t.id===id)) touched.add(x.t.role); });
    if(Object.keys(ver.tracks).length){ VERSIONS.push(ver); if(VERSIONS.length>24) VERSIONS.shift(); }
    BATCH.touched=[...touched]; if(typeof noteChange==='function') noteChange(LAST_TEXT.text,acts,done,BATCH.touched); }catch(e){ console.warn('change log',e); }
  /* one request is one Undo step, even when a slow machine saves the parts more than 120 ms apart (QA, 16 Nov: "add a melody" left 2 steps).
     Count the steps this request pushed (the history drops its oldest step at 120, so its length can stay the same): keep the first, drop the rest. */
  const n=u0>=0?(UNDO.pushes||0)-u0:0; if(n>1&&UNDO.stack.length>1){ UNDO.stack.splice(Math.max(1,UNDO.stack.length-(n-1))); if(typeof undoButtons==='function') undoButtons(); }
  /* a request whose edits changed nothing (it was already like that): the reply must not say "Done" or claim changes (QA fix 2) */
  const edits=kinds.filter(([t])=>!NOOP_NEUTRAL.has(t));
  if(changed&&last0!=null&&typeof UNDO!=='undefined'&&UNDO.last===last0&&edits.length&&edits.every(([t])=>NOOP_PURE.has(t))) BATCH.same=edits.filter(([t,r])=>/^(transition|parts)$/.test(t)&&!/\bstays\b/.test(r)).map(x=>x[1]).slice(0,2);
  /* the song view flashes what changed and shows one Undo chip for the whole request; the reply bubble gets a small song map */
  if(songDone.length){ const text=songDone.join(' · ').slice(0,180), after=songSnapshot(); let ch={sections:[],parts:[]};
    if(after!==before) ch=songFlashDiff(before,text)||ch; else songChip(text,{undo:false});
    BATCH.song={changed:[...new Set(ch.sections.concat(ch.parts.map(p=>p[0])))]}; }
  return done;
}
