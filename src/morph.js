
/* ---------- Morph synth: wavetables, patches, sounds and the link to the rest of Studio Keys ---------- */
const MIX_={}; MDEF.forEach((d,i)=>{ MIX_[d[0]]=i; });
const morphDec=(id,x)=>{ const [, ,k,a,b]=MDEF[MIX_[id]]; x=clamp(x,0,1); return k==='e'?a*Math.pow(b/a,x):k==='t'?b*x*x*x:a+(b-a)*x; };
/* real units → 0..1 (cutoffs are written in Hz) */
const morphEnc=(id,v)=>{ const [, ,k,a,b]=MDEF[MIX_[id]]; if(k==='m') v=ftom(v); return clamp(k==='e'?Math.log(v/a)/Math.log(b/a):k==='t'?Math.cbrt(v/b):(v-a)/(b-a),0,1); };
const MORPH_SYNC=['off','4 bars','2 bars','1 bar','1/2','1/2t','1/4d','1/4','1/4t','1/8d','1/8','1/8t','1/16d','1/16','1/16t','1/32'];
const MSHAPES={
  sine:Array.from({length:17},(_,i)=>[i/16,0.5-0.5*Math.cos(i/16*2*Math.PI)]), triangle:[[0,0],[0.5,1],[1,0]], 'saw up':[[0,0],[1,1]], 'saw down':[[0,1],[1,0]], square:[[0,1],[0.5,1],[0.5,0],[1,0]],
  pump:[[0,0],[0.08,0],[0.55,0.9,-0.45],[1,1]], pluck:[[0,1],[0.35,0.18,0.6],[1,0,0.3]], steps:[[0,0.2],[0.25,0.2],[0.25,0.8],[0.5,0.8],[0.5,0.45],[0.75,0.45],[0.75,1],[1,1]],
  gate:[[0,1],[0.18,1],[0.18,0],[0.25,0],[0.25,1],[0.43,1],[0.43,0],[0.5,0],[0.5,1],[0.68,1],[0.68,0],[0.75,0],[0.75,1],[0.93,1],[0.93,0],[1,0]], wobble:[[0,0],[0.25,1,0.4],[0.5,0.1,0.4],[0.75,0.7,0.4],[1,0,0.4]] };
/* a curve through points; the third number bends the line that arrives at the point (−1..1) */
function morphCurve(pts){ const T=new Float32Array(257); let k=0; for(let i=0;i<=256;i++){ const x=i/256; while(k<pts.length-2&&x>=pts[k+1][0]) k++; const a=pts[k], b=pts[Math.min(k+1,pts.length-1)], w=b[0]-a[0]; let u=w>1e-6?clamp((x-a[0])/w,0,1):1; const c=(b[2]||0)*6; if(Math.abs(c)>0.05) u=(1-Math.exp(-c*u))/(1-Math.exp(-c)); T[i]=a[1]+(b[1]-a[1])*u; } return T; }

/* ----- wavetables: every frame is built or imported at 2048 samples, then band-limited once per octave so high notes stay clean ----- */
const MN=2048, MFR=32;
const mCos=new Float64Array(MN/2), mSin=new Float64Array(MN/2); for(let i=0;i<MN/2;i++){ mCos[i]=Math.cos(2*Math.PI*i/MN); mSin[i]=Math.sin(2*Math.PI*i/MN); }
function mFFT(re,im,inv){ const n=MN; for(let i=1,j=0;i<n;i++){ let b=n>>1; for(;j&b;b>>=1) j^=b; j^=b; if(i<j){ let t=re[i]; re[i]=re[j]; re[j]=t; t=im[i]; im[i]=im[j]; im[j]=t; } }
  for(let len=2;len<=n;len<<=1){ const h=len>>1, st=n/len; for(let i=0;i<n;i+=len) for(let k=0;k<h;k++){ const wr=mCos[k*st], wi=inv?mSin[k*st]:-mSin[k*st], a=i+k, b=a+h, xr=re[b]*wr-im[b]*wi, xi=re[b]*wi+im[b]*wr; re[b]=re[a]-xr; im[b]=im[a]-xi; re[a]+=xr; im[a]+=xi; } } }
const mRnd=s=>()=>{ s=(s*1664525+1013904223)>>>0; return s/4294967296; };
/* spec(h,x) → amplitude of harmonic h at position x (or [amp, phase]); wave(p,x) → sample at phase p */
const mSpec=f=>x=>{ const re=new Float64Array(MN), im=new Float64Array(MN); for(let h=1;h<900;h++){ const v=f(h,x), a=Array.isArray(v)?v[0]:v, ph=Array.isArray(v)?v[1]:0; if(Math.abs(a)<1e-6) continue; re[h]=a*Math.sin(ph); im[h]=-a*Math.cos(ph); re[MN-h]=re[h]; im[MN-h]=-im[h]; } mFFT(re,im,true); return Float32Array.from(re); };
const mWave=f=>x=>{ const o=new Float32Array(MN); for(let i=0;i<MN;i++) o[i]=f(i/MN,x); return o; };
const mBump=(h,c,w)=>Math.exp(-Math.pow((h-c)/w,2)), mSawH=(h,t)=>Math.pow(h,-t);
const mVow=[[6.1,9.1,20.3],[4.4,15.3,20.7],[2.3,19.1,25],[4.8,7,20],[2.5,7.3,18.7]];
const mPh=(()=>{ const r=mRnd(77), a=[]; for(let i=0;i<1024;i++) a.push(r()*6.283); return a; })(), mAm=(()=>{ const r=mRnd(991), a=[]; for(let i=0;i<4096;i++) a.push(r()); return a; })();
const MTABLES={
  basic:['Classic shapes','Sine → triangle → saw → square',mSpec((h,x)=>{ const k=x*3, i=Math.min(2,k|0), f=k-i, sh=[h===1?1:0, h&1?(h%4===1?1:-1)*0.81/(h*h):0, 0.6/h, h&1?0.9/h:0]; return sh[i]*(1-f)+sh[i+1]*f; })],
  pulse:['Pulse width','Wide to needle-thin pulses',mWave((p,x)=>p<0.5-x*0.47?1:-1)],
  open:['Opening saw','A saw that opens from dull to bright',mSpec((h,x)=>1/h/(1+Math.pow(h/(1.5*Math.pow(300,x)),4)))],
  reso:['Resonant sweep','A saw with a ringing peak that climbs',mSpec((h,x)=>{ const c=2*Math.pow(32,x); return (1/h+mBump(h,c,0.8+c*0.09)*0.75)/(1+Math.pow(h/(c*1.6),4)); })],
  odd:['Hollow','Woody odd harmonics with a moving notch',mSpec((h,x)=>(h&1?1:0.12)/Math.pow(h,1.05)*(1-0.92*mBump(h,2+x*22,2.5+x*4)))],
  sweep:['Harmonic climb','One harmonic at a time, like overtone singing',mSpec((h,x)=>{ const c=1+x*23; return (h===1?0.35:0)+mBump(h,c,0.9)+mBump(h,c*2,1)*0.25; })],
  vowel:['Vowels','Ah, eh, ee, oh, oo',mSpec((h,x)=>{ const k=x*4, i=Math.min(3,k|0), f=k-i; let a=0; for(let q=0;q<3;q++){ const c=mVow[i][q]*Math.pow(mVow[i+1][q]/mVow[i][q],f); a+=mBump(h,c,0.9+c*0.09)*[1,0.65,0.4][q]; } return a+0.12/h; })],
  choir:['Breath choir','Soft voices with drifting colour',mSpec((h,x)=>{ const c=2.2+x*5; return [(mBump(h,c,2)+0.45*mBump(h,c*3,3)+0.5/(h*h))*(0.6+0.4*mAm[h&1023]),mPh[h&1023]]; })],
  organ:['Drawbars','Organ stops pulled out one by one',mSpec((h,x)=>{ const o=[1,2,3,4,6,8,10,12,16], i=o.indexOf(h); return i<0?0:clamp(x*8-i+1.4,0,1)*(0.9-i*0.07); })],
  bell:['Glass bells','Sparse, ringing overtones',mSpec((h,x)=>{ const s=[1,3,7,11,16,22,29,37,46], i=s.indexOf(h); return i<0?0:[Math.pow(0.45+x*0.45,i)*(i&1?0.8:1),mPh[h]]; })],
  metal:['Metal','Dense clanging partials',mSpec((h,x)=>[(h===1||mAm[(h*7)&1023]>0.72-x*0.3?1:0)*Math.pow(h,-0.7)*(h<8+x*90?1:0),mPh[h&1023]])],
  fm:['FM ratio 2','Smooth sine to bright FM',mWave((p,x)=>Math.sin(6.28318*p+x*5.5*Math.sin(12.56637*p)))],
  growl:['Growl','FM and vowels fighting: made for basses',mWave((p,x)=>Math.sin(6.28318*p+(0.6+x*4.5)*Math.sin(6.28318*p*(1)+x*3*Math.sin(18.8496*p)))*0.8+0.35*Math.sin(6.28318*p*(3+Math.floor(x*6))+x*4)*x)],
  fold:['Folded sine','A sine folded over and over',mWave((p,x)=>Math.sin((1+x*7)*1.5708*Math.sin(6.28318*p)))],
  sync:['Hard sync','The classic tearing sync sweep',mWave((p,x)=>{ const q=(p*(1+x*6))%1; return (2*q-1)*Math.min(1,(1-p)*24); })],
  digital:['Digital steps','Crunchy early-digital shapes',mWave((p,x)=>{ const n=Math.round(64*Math.pow(0.08,x)); return Math.round(Math.sin(6.28318*Math.floor(p*n)/n+x*2)*Math.max(2,8-x*5))/Math.max(2,8-x*5); })],
  grit:['Grit','Rough harmonics that keep changing',mSpec((h,x)=>{ const k=x*7, i=k|0, f=k-i; return [((mAm[(h*13+i*211)&4095])*(1-f)+(mAm[(h*13+(i+1)*211)&4095])*f)*Math.pow(h,-0.85),mPh[(h*3)&1023]]; })],
  formant:['Moving formant','A nasal peak that slides',mWave((p,x)=>{ const w=Math.exp(-p*(3+x*4)); return w*Math.sin(6.28318*p*(1.5+x*14)); })],
  strings:['Bowed','Bright bowed-string body',mSpec((h,x)=>[(1/h)*(0.45+0.55*mAm[(h*5)&1023])*(1+1.3*mBump(h,3+x*9,2)+0.8*mBump(h,14+x*10,5))/(1+Math.pow(h/(18+x*80),3)),h*0.35])],
  chip:['Chip','8-bit console tones',mWave((p,x)=>{ const k=x*3; const a=p<0.125?1:-1, b=p<0.25?1:-1, c=p<0.5?1:-1, d=Math.round((1-4*Math.abs(p-0.5))*7.5)/7.5, s=[d,c,b,a], i=Math.min(2,k|0), f=k-i; return s[i]*(1-f)+s[i+1]*f; })]
};
const MBANK=new Map(), MUSER=new Map(); let MUSERL=store.get('morphTables',[]);
function morphBand(id,frames){ const F=frames.length, lev=[], disp=[]; for(let l=0;l<11;l++) lev.push(new Float32Array(F*(MN+1)));
  for(let f=0;f<F;f++){ const re=Float64Array.from(frames[f]), im=new Float64Array(MN); mFFT(re,im); re[0]=im[0]=0; re[MN/2]=im[MN/2]=0; let k=1;
    for(let l=0;l<11;l++){ const H=1024>>l, r=new Float64Array(MN), q=new Float64Array(MN); for(let h=1;h<=H&&h<MN/2;h++){ const w=h>H*0.9&&l<10&&H>8?0.6:1; r[h]=re[h]*w; q[h]=im[h]*w; r[MN-h]=re[MN-h]*w; q[MN-h]=im[MN-h]*w; } mFFT(r,q,true);
      if(l===0){ let pk=0, e=0; for(let i=0;i<MN;i++){ const a=Math.abs(r[i]); if(a>pk) pk=a; e+=r[i]*r[i]; } const rms=Math.sqrt(e/MN); k=pk>1e-9?Math.min(1/pk*1.25,0.58/Math.max(rms,1e-9)):0; }
      const o=f*(MN+1), L=lev[l]; for(let i=0;i<MN;i++) L[o+i]=r[i]*k; L[o+MN]=L[o]; }
    const d=new Float32Array(97); for(let i=0;i<=96;i++) d[i]=lev[0][f*(MN+1)+Math.min(MN,Math.round(i/96*MN))]; disp.push(d); }
  return {id,F,lev,disp}; }
function morphTable(id){ let t=MBANK.get(id); if(t) return t; if(id.startsWith('u:')){ const fr=MUSER.get(id); if(!fr) return morphTable('basic'); t=morphBand(id,fr); } else { const d=MTABLES[id]||MTABLES.basic, fr=[]; for(let i=0;i<MFR;i++) fr.push(d[2](i/(MFR-1))); t=morphBand(id,fr); } MBANK.set(id,t); return t; }
const morphTableName=id=>id.startsWith('u:')?(MUSERL.find(u=>u.id===id)||{name:'Missing wave'}).name:(MTABLES[id]||MTABLES.basic)[0];
/* make a wavetable from any sound: a ready-made table file is read frame by frame, anything else is cut into single cycles of its own pitch */
async function morphTableFromFile(file){
  const ab=await file.arrayBuffer(), v=new DataView(ab); let sr=44100, isWav=ab.byteLength>44&&v.getUint32(0)===0x52494646; if(isWav) sr=clamp(v.getUint32(24,true),8000,96000);
  const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext, buf=await new OAC(1,1,sr).decodeAudioData(ab), n=buf.length, x=new Float32Array(n); for(let c=0;c<buf.numberOfChannels;c++){ const d=buf.getChannelData(c); for(let i=0;i<n;i++) x[i]+=d[i]/buf.numberOfChannels; }
  const frames=morphSlice(x,sr,isWav); return morphAddTable(file.name.replace(/\.[a-z0-9]+$/i,'').slice(0,28)||'My wave',frames); }
function morphSlice(x,sr,isWav){ const n=x.length, frames=[];
  if(isWav&&n>=MN&&n%MN===0&&n/MN<=256){ const F=n/MN, m=Math.min(F,64); for(let i=0;i<m;i++){ const k=m>1?Math.round(i*(F-1)/(m-1)):0; frames.push(x.slice(k*MN,k*MN+MN)); } return frames; }
  let pk=0; for(let i=0;i<n;i++) pk=Math.max(pk,Math.abs(x[i])); if(!(pk>0.001)) throw new Error('That file is silent.');
  let a=0, b=n-1; while(a<b&&Math.abs(x[a])<pk*0.05) a++; while(b>a&&Math.abs(x[b])<pk*0.05) b--; const len=Math.min(b-a,sr*8); if(len<sr*0.03) throw new Error('That sound is too short. Use at least a twentieth of a second.');
  const W=2048, per=i=>{ const lo=Math.floor(sr/1200), hi=Math.min(Math.floor(sr/35),W); if(i+W+hi>=n) i=Math.max(0,n-W-hi-1); if(i<0||n<W+lo+2) return 0; let best=0, bl=0; const S=[]; for(let l=lo;l<hi&&i+W+l<n;l++){ let s=0, e=0; for(let j=0;j<W;j+=2){ const p=x[i+j], q=x[i+j+l]; s+=p*q; e+=p*p+q*q; } const r=e>0?2*s/e:0; S.push(r); if(r>best){ best=r; bl=l; } } if(best<0.4) return 0; for(let k=1;k<S.length-1;k++) if(S[k]>best*0.93&&S[k]>=S[k-1]&&S[k]>=S[k+1]) return k+lo; return bl; };
  let last=0; for(let k=0;k<4&&!last;k++) last=per(Math.floor(a+len*(0.1+k*0.2))); if(!last) last=Math.round(sr/110);
  for(let f=0;f<MFR;f++){ const at=Math.floor(a+f/(MFR-1)*Math.max(0,len-last*2)), p=per(at); if(p&&Math.abs(Math.log2(p/last))<0.2) last=p; let s=Math.min(at,n-last-2); if(s<0) s=0; const o=new Float32Array(MN); for(let i=0;i<MN;i++){ const u=s+i/MN*last, j=u|0, z=u-j; let y=(x[j]||0)+((x[j+1]||0)-(x[j]||0))*z; const t=i/MN; if(t>0.9){ const u2=s-last*0.1+(t-0.9)*last, j2=Math.max(0,u2|0), w=(t-0.9)/0.1; y=y*(1-w)+(x[j2]||0)*w; } o[i]=y; }
    /* line up the cycles so moving between them morphs instead of cancelling */
    const re=Float64Array.from(o), im=new Float64Array(MN); mFFT(re,im); const ph=Math.atan2(im[1],re[1])+Math.PI/2, sh=Math.round(ph/(2*Math.PI)*MN), q=new Float32Array(MN); for(let i=0;i<MN;i++) q[i]=o[mod(i-sh,MN)]; frames.push(q); }
  return frames; }
async function morphAddTable(name,frames){ const id='u:'+Date.now().toString(36)+Math.floor(Math.random()*999).toString(36), flat=new Float32Array(frames.length*MN); frames.forEach((f,i)=>flat.set(f,i*MN)); MUSER.set(id,frames); MUSERL.push({id,name}); store.set('morphTables',MUSERL); try{ await IDB.put('morph-'+id,{data:flat}); }catch(e){ toast('This browser couldn’t save the wave, so it lasts until you close the page.'); } return id; }
async function morphLoadTables(){ for(const u of MUSERL){ if(MUSER.has(u.id)) continue; try{ const r=await IDB.get('morph-'+u.id); if(r&&r.data){ const fr=[]; for(let i=0;i<r.data.length/MN;i++) fr.push(r.data.subarray(i*MN,i*MN+MN)); MUSER.set(u.id,fr); MBANK.delete(u.id); } }catch(e){} } morphTouchAll(); }

/* ----- patches ----- */
const MSET=(()=>{ const s={voice:'poly',poly:16,sOn:0,sSh:'sine',sOct:-1,sR:'0',nOn:0,nR:'1',f1On:1,f1T:'l24',f2On:0,f2T:'h12',fPar:0,r1Ty:'smooth',r2Ty:'hold',dsOn:0,dsTy:'soft',eqOn:0,chOn:0,phOn:0,cpOn:0,dlOn:0,dlSync:'1/8d',dlPing:1,rvOn:0};
  for(const x of ['a','b','c']){ s[x+'On']=x==='a'?1:0; s[x+'T']='basic'; s[x+'Oct']=0; s[x+'Uni']=1; s[x+'R']='1'; s[x+'X1']='off'; s[x+'X2']='off'; } for(let i=1;i<=8;i++){ s['l'+i+'Sync']=i===1?'1/4':'off'; s['l'+i+'Mode']='loop'; } return s; })();
const morphInit=()=>({p:{aPos:0.6667},s:{},l:{},m:[],mn:['Macro 1','Macro 2','Macro 3','Macro 4']});
const MVAL=(P,id)=>P.p[id]!=null?P.p[id]:MDEF[MIX_[id]][5], MS=(P,k)=>P.s[k]!=null?P.s[k]:MSET[k];
/* flatten a patch into what the audio thread wants */
function morphComp(P){ const B=new Float32Array(MDEF.length); MDEF.forEach((d,i)=>B[i]=P.p[d[0]]!=null?P.p[d[0]]:d[5]); const s=Object.assign({},MSET,P.s);
  const L=[]; for(let i=1;i<=8;i++) L.push(morphCurve(P.l[i]||MSHAPES.sine));
  return {B,s,L,m:P.m.filter(m=>MIX_[m.d]!=null&&MSRC.includes(m.s)&&!m.off).map(m=>[MSRC.indexOf(m.s),MIX_[m.d],m.a,m.b?1:0,m.v?MSRC.indexOf(m.v):-1,m.c||1])}; }
const morphTabs=C=>['a','b','c'].filter(x=>C.s[x+'On']).map(x=>C.s[x+'T']);
const MORPH={ctx:new WeakMap(),url:null,sounds:new Map(),chains:new WeakMap(),live:new Set(),watch:null,onWatch:null};
const morphModule=()=>{ const t='('+morphProcessorMain.toString()+')('+JSON.stringify(MDEF)+','+JSON.stringify(MSRC)+')'; if(!MORPH.url) MORPH.url=location.protocol==='file:'?'data:text/javascript;charset=utf-8,'+encodeURIComponent(t):URL.createObjectURL(new Blob([t],{type:'text/javascript'})); return MORPH.url; };
function morphReady(c){ let r=MORPH.ctx.get(c); if(!r){ r={ok:false,sent:new Set()}; MORPH.ctx.set(c,r); r.p=c.audioWorklet?c.audioWorklet.addModule(morphModule()).then(()=>{ r.ok=true; }).catch(e=>{ console.warn('Morph engine',e); r.bad=true; }):Promise.resolve(r.bad=true); } return r; }
function morphSend(c,r,ids){ const need=ids.filter(id=>!r.sent.has(id)&&!(id.startsWith('u:')&&!MUSER.has(id))); if(!need.length) return; need.forEach(id=>r.sent.add(id)); new AudioWorkletNode(c,'sk-morph-bank',{numberOfInputs:0,numberOfOutputs:1,processorOptions:{tables:need.map(id=>{ const t=morphTable(id); return {id,F:t.F,lev:t.lev}; })}}); }
const morphC=S=>S.C||(S.C=morphComp(S.patch));
const MFALL={Bass:(...a)=>playMoog(...a),Pluck:(...a)=>playMHPluck(...a),Pad:(...a)=>playPad(...a),Lead:(...a)=>playLead(...a),Keys:(...a)=>playEP(...a),FX:(...a)=>playPad(...a)};
function morphChain(c,S,dest){ let m=MORPH.chains.get(dest); if(!m) MORPH.chains.set(dest,m=new Map()); let h=m.get(S.id);
  if(!h){ h={vs:[],last:null,inp:c.createGain()}; h.fx=new AudioWorkletNode(c,'sk-morph-fx',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,processorOptions:{C:morphC(S),bpm:CTRL.bpm}}); h.inp.connect(h.fx).connect(dest); h.C=morphC(S); h.bpm=CTRL.bpm; m.set(S.id,h); (S.chains||(S.chains=new Set())).add(new WeakRef(h)); }
  if(h.C!==morphC(S)||h.bpm!==CTRL.bpm){ h.C=morphC(S); h.bpm=CTRL.bpm; h.fx.port.postMessage({C:h.C,bpm:h.bpm}); } return h; }
const morphLegato=(S,h,n,t)=>{ const p=h.last, over=p&&p.t<=t&&t<p.r-0.001, mode=MS(S.patch,'voice'), gl=morphDec('glide',MVAL(S.patch,'glide'))>0.001; return {from:gl&&p&&(mode!=='legato'||over)?p.n:n,legato:mode==='legato'&&!!over,cut:mode!=='poly'&&p}; };
function playMorph(S,c,dest,n,v,t){
  const C=morphC(S);
  if(c!==A.ctx) return morphQueue(S,C,c,dest,n,v,t);
  const r=morphReady(c); if(!r.ok) return (MFALL[S.type]||MFALL.Lead)(c,dest,n,v,t);
  morphSend(c,r,morphTabs(C)); const h=morphChain(c,S,dest), g=morphLegato(S,h,n,t);
  if(g.cut&&g.cut.V&&!g.cut.V.done) g.cut.V.kill(t);
  const V=new Voice(c,h.inp), node=new AudioWorkletNode(c,'sk-morph',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],processorOptions:{C,n,v,t0:t,bpm:CTRL.bpm,from:g.from,legato:g.legato,watch:MORPH.watch===S.id}}), pr=node.parameters;
  if(S.gainFix) V.amp.gain.value=S.gainFix; node.connect(V.amp);
  const ck=V.src(c.createConstantSource()), z=gainN(c,0); ck.connect(z).connect(V.amp); ck.start(t);
  const wh=P=>P.m.some(m=>(m.s==='wheel'||m.v==='wheel')&&!m.off), usesWheel=wh(S.patch); A.bend.connect(pr.get('bend')); if(!usesWheel) A.vibGain.connect(pr.get('bend')); if(A.wheel) A.wheel.connect(pr.get('wheel'));
  V.node=node; const me=h.last={n,t,r:Infinity,V}; h.vs=h.vs.filter(x=>!x.done); h.vs.push(V); const mx=MS(S.patch,'poly')|0||16; if(h.vs.length>mx){ const o=h.vs.find(x=>x.released)||h.vs[0]; if(o!==V) o.kill(t); }
  V.release=tt=>{ if(V.released) return; V.released=true; me.r=tt; pr.get('gate').setValueAtTime(0,Math.max(tt,c.currentTime)); const R=S.patch.m.some(m=>m.d==='e1R')?10:morphDec('e1R',MVAL(S.patch,'e1R')); V.stopAt(tt+R*1.15+0.12); };
  const clean=V.cleanup; V.cleanup=()=>{ if(V.done) return; clean.call(V); MORPH.live.delete(V); try{ node.port.postMessage({stop:1}); A.bend.disconnect(pr.get('bend')); if(!usesWheel) A.vibGain.disconnect(pr.get('bend')); if(A.wheel) A.wheel.disconnect(pr.get('wheel')); node.disconnect(); z.disconnect(); }catch(e){} };
  node.port.onmessage=e=>{ if(e.data.done) V.cleanup(); else if(MORPH.onWatch&&MORPH.watch===S.id&&h.last&&h.last.V===V) MORPH.onWatch(e.data); };
  V.sid=S.id; MORPH.live.add(V); return V; }
/* exports: collect the notes, then play them all from one node per sound and track */
const morphQ=new WeakMap();
function morphQueue(S,C,c,dest,n,v,t){ let q=morphQ.get(c); if(!q) morphQ.set(c,q=[]); let e=q.find(x=>x.S===S&&x.dest===dest); if(!e) q.push(e={S,C,dest,notes:[]}); const g=morphLegato(S,e,n,t), o={n,v,t,from:g.from,legato:g.legato,r:1e9,x:1e9}; if(g.cut&&g.cut.t<=t) g.cut.o.x=Math.min(g.cut.o.x,t); const me=e.last={n,t,r:Infinity,o}; e.notes.push(o);
  return {oneShot:false,release(tt){ if(tt<o.r){ o.r=tt; me.r=tt; } },kill(tt){ o.x=Math.min(o.x,tt); },stopAt(tt){ o.x=Math.min(o.x,tt); }}; }
async function morphFlush(c,bpm){ const q=morphQ.get(c); if(!q) return; morphQ.delete(c); const r=morphReady(c); await r.p; if(!r.ok) throw new Error('the Morph synth didn’t load');
  for(const e of q){ e.notes.sort((a,b)=>a.t-b.t); const ids=[...new Set(morphTabs(e.C))], node=new AudioWorkletNode(c,'sk-morph-poly',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],processorOptions:{C:e.C,bpm:bpm||CTRL.bpm,notes:e.notes,tables:ids.map(id=>{ const t=morphTable(id); return {id,F:t.F,lev:t.lev}; })}}), g=gainN(c,e.S.gainFix||1), fx=new AudioWorkletNode(c,'sk-morph-fx',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,processorOptions:{C:e.C,bpm:bpm||CTRL.bpm}}); node.connect(g).connect(fx).connect(e.dest); } }
/* a change to a sound reaches notes that are already ringing */
function morphTouch(S){ S.C=null; const C=morphC(S), c=A.ctx; if(!c) return; const r=MORPH.ctx.get(c); if(r&&r.ok) morphSend(c,r,morphTabs(C)); MORPH.live.forEach(V=>{ if(V.sid===S.id&&!V.done) V.node.port.postMessage({C}); }); (S.chains||[]).forEach(w=>{ const h=w.deref(); if(h){ h.C=C; h.fx.port.postMessage({C}); } else S.chains.delete(w); }); }
function morphTouchAll(){ const r=A.ctx&&MORPH.ctx.get(A.ctx); MORPH.sounds.forEach(S=>{ if(morphTabs(morphC(S)).some(t=>t.startsWith('u:'))) morphTouch(S); }); }

/* ----- the sounds that ship with it (values in real units: Hz, seconds, semitones) ----- */
const MPRE=[]; const mp=(id,name,type,desc,p,s,o={})=>{ const P={p:{},s:s||{},l:{},m:(o.m||[]).map(([S,d,a,b,v,c])=>Object.assign({s:S,d,a},b?{b:1}:{},v?{v}:{},c?{c}:{})),mn:o.mn||['Macro 1','Macro 2','Macro 3','Macro 4']}; for(const k in p) P.p[k]=morphEnc(k,p[k]); for(const k in o.l||{}) P.l[k]=MSHAPES[o.l[k]]||o.l[k]; MPRE.push({id:'mx'+id,name,type,desc,patch:P}); };
const M4=(a,b,c,d)=>[a,b||'Macro 2',c||'Macro 3',d||'Macro 4'];
/* basses */
mp('roll','Tidal Roller','Bass','Rolling melodic-techno bass that opens as you turn Macro 1',{aPos:0.62,bPos:1,bLvl:0.45,bFine:7,sLvl:0.62,f1Cut:300,f1Res:0.32,f1Drv:0.35,e1A:0.002,e1D:0.35,e1S:0.55,e1R:0.09,e2A:0.001,e2D:0.17,e2S:0,drift:0.25,vol:0.72},{bOn:1,sOn:1,f1T:'ladder',voice:'mono'},{m:[['e2','f1Cut',0.3],['m1','f1Cut',0.32],['m2','f1Res',0.45],['m3','f1Drv',0.6],['vel','f1Cut',0.08]],mn:M4('Open','Squelch','Dirt')});
mp('growl','Undertow Growl','Bass','Talking bass: the LFO walks through a growling wave',{aPos:0.15,aW1:0.12,aLvl:0.8,sLvl:0.75,f1Cut:1400,f1Res:0.2,f1Drv:0.4,e1A:0.003,e1D:0.6,e1S:0.9,e1R:0.12,dsDrv:0.35,dsMix:0.6,cpAmt:0.45,vol:0.33},{aT:'growl',aX1:'sync',sOn:1,f1T:'ota',dsOn:1,cpOn:1,voice:'mono',l1Sync:'1/8d'},{l:{1:'wobble'},m:[['l1','aPos',0.6],['l1','f1Cut',0.18],['m1','aW1',0.6],['m2','l1Sm',0.5],['m3','dsDrv',0.5]],mn:M4('Tear','Soften','Dirt')});
mp('reese','Deep Reese','Bass','Wide, slowly rubbing saws over a clean sub',{aPos:0.667,aDet:0.38,aWid:1,bPos:0.667,bTune:0,bFine:-13,bDet:0.3,bLvl:0.6,sLvl:0.62,f1Cut:1000,f1Res:0.12,f1Drv:0.3,e1A:0.01,e1S:1,e1D:0.5,e1R:0.18,l1Rate:0.18,vol:0.50},{aUni:5,bOn:1,bUni:3,sOn:1,f1T:'l24',l1Sync:'off',voice:'mono'},{m:[['l1','f1Cut',0.1,1],['m1','f1Cut',0.35],['m2','aDet',0.4]],mn:M4('Open','Rub')});
mp('acidm','Neon Acid','Bass','Squelching resonant line; play it short and slide',{aPos:0.667,f1Cut:240,f1Res:0.78,f1Drv:0.45,e1A:0.001,e1D:0.3,e1S:0.35,e1R:0.05,e2A:0.001,e2D:0.2,e2S:0,glide:0.06,dsDrv:0.3,dsMix:0.5,velA:0.4,vol:0.74},{f1T:'ladder',dsOn:1,dsTy:'tube',voice:'legato'},{m:[['e2','f1Cut',0.32],['vel','f1Cut',0.16],['m1','f1Cut',0.35],['m2','e2D',0.25],['m3','aPos',0.33]],mn:M4('Open','Decay','Square')});
mp('subk','Sub Pressure','Bass','Pure weight with a soft knock at the front',{aLvl:0.42,aPos:0.2,sLvl:0.95,f1Cut:420,f1Drv:0.25,e1A:0.003,e1D:0.8,e1S:0.8,e1R:0.12,e2A:0.001,e2D:0.05,e2S:0,vol:0.70},{sOn:1,voice:'mono'},{m:[['e2','tune',0.35],['m1','aLvl',0.5],['m1','f1Cut',0.3]],mn:M4('Bite')});
mp('fmb','Glass Knuckle','Bass','Metallic FM bass with a hard front edge',{aPos:0,aW1:0.45,bPos:0,bTune:12,bLvl:0,sLvl:0.6,f1Cut:4200,e1A:0.001,e1D:0.5,e1S:0.5,e1R:0.1,e2A:0.001,e2D:0.22,e2S:0.15,vol:0.81},{aX1:'fmb',bOn:1,sOn:1,voice:'mono'},{m:[['e2','aW1',0.35],['m1','aW1',0.4],['m2','bTune',0.146]],mn:M4('Metal','Ratio')});
/* leads */
mp('sky','Skyline Lead','Lead','Big, wide saw lead with echo: made for the drop',{aPos:0.667,aDet:0.42,aWid:0.9,bPos:0.667,bTune:12,bLvl:0.42,bDet:0.35,nLvl:0.12,f1Cut:5200,f1Res:0.12,f1Key:0.3,e1A:0.008,e1S:0.85,e1D:0.6,e1R:0.28,dlMix:0.22,dlFb:0.38,rvMix:0.24,rvDec:3,vol:0.57},{aUni:7,bOn:1,bUni:5,nOn:1,chOn:0,dlOn:1,rvOn:1},{m:[['m1','f1Cut',-0.35],['m2','dlMix',0.4],['m2','rvMix',0.35],['wheel','f1Res',0.4]],mn:M4('Darken','Space')});
mp('siren','Solar Whistle','Lead','Gliding solo lead with late vibrato',{aPos:0.1,bPos:0.33,bLvl:0.4,bTune:12,f1Cut:3800,e1A:0.02,e1S:0.9,e1D:0.5,e1R:0.2,glide:0.09,l1Rate:5.4,l1Fade:0.7,dlMix:0.26,rvMix:0.3,rvDec:4,vol:0.45},{bOn:1,voice:'legato',l1Sync:'off',dlOn:1,rvOn:1},{m:[['l1','tune',0.02,1],['m1','aPos',0.6],['m2','dlMix',0.35]],mn:M4('Brighter','Echo')});
mp('hook','Vowel Hook','Lead','A synth that says ah-oh in time',{aPos:0.05,aDet:0.25,aLvl:0.8,sLvl:0.35,f1Cut:7000,e1A:0.006,e1D:0.4,e1S:0.75,e1R:0.16,dlMix:0.2,rvMix:0.2,chMix:0.4,vol:0.78},{aT:'vowel',aUni:4,sOn:1,sOct:0,l1Sync:'1/2',chOn:1,dlOn:1,rvOn:1},{l:{1:'triangle'},m:[['l1','aPos',0.7],['m1','aFine',0.1],['m2','aDet',0.35]],mn:M4('Bend','Thicker')});
mp('sync','Ripcord','Lead','Tearing sync lead driven by the second envelope',{aPos:0.667,aW1:0.12,aDet:0.22,f1Cut:9000,e1A:0.003,e1D:0.5,e1S:0.8,e1R:0.18,e2A:0.004,e2D:0.7,e2S:0.2,dsDrv:0.25,dsMix:0.5,dlMix:0.2,vol:0.48},{aX1:'sync',aUni:3,dsOn:1,dlOn:1},{m:[['e2','aW1',0.55],['m1','aW1',0.5],['m2','e2D',0.25]],mn:M4('Tear','Longer')});
/* plucks */
mp('dew','Morning Dew','Pluck','Soft detuned pluck for melodic house arps',{aPos:0.55,aDet:0.3,bPos:0.33,bTune:12,bLvl:0.4,f1Cut:420,f1Res:0.18,f1Key:0.4,e1A:0.001,e1D:0.65,e1S:0,e1R:0.45,e2A:0.001,e2D:0.32,e2S:0,dlMix:0.32,dlFb:0.45,rvMix:0.32,rvDec:3.5,vol:0.73},{aUni:3,bOn:1,dlOn:1,rvOn:1},{m:[['e2','f1Cut',0.4],['vel','f1Cut',0.12],['m1','f1Cut',0.3],['m2','e1D',0.25],['m2','e2D',0.2],['m3','dlMix',0.4]],mn:M4('Open','Longer','Echo')});
mp('ember','Ember Keys','Pluck','Analogue-style pluck with a wooden body',{aPos:0.2,bPos:0.1,bLvl:0.5,bFine:6,f1Cut:900,f1Res:0.25,f1Drv:0.25,e1A:0.001,e1D:0.8,e1S:0,e1R:0.3,e2A:0.001,e2D:0.18,e2S:0,drift:0.35,chMix:0.35,rvMix:0.25,vol:0.81},{aT:'odd',bOn:1,bT:'pulse',f1T:'ladder',chOn:1,rvOn:1},{m:[['e2','f1Cut',0.3],['m1','f1Cut',0.3],['r1','bPos',0.3]],mn:M4('Open')});
mp('pearl','String of Pearls','Pluck','Glassy bells with a long shimmer',{aPos:0.35,bPos:0.2,bTune:12,bLvl:0.35,f1Cut:9000,e1A:0.001,e1D:1.6,e1S:0,e1R:1.4,e2A:0.001,e2D:0.5,e2S:0,dlMix:0.3,rvMix:0.42,rvDec:6,vol:0.80},{aT:'bell',bOn:1,dlOn:1,rvOn:1},{m:[['e2','aPos',0.45],['vel','aPos',0.15],['m1','aPos',0.4],['m2','rvMix',0.4]],mn:M4('Sparkle','Space')});
mp('stabm','Warehouse Stab','Pluck','Dark techno chord stab: one finger is enough',{aPos:0.667,aDet:0.25,bPos:0.667,bTune:7,bLvl:0.6,cPos:0.667,cTune:15,cLvl:0.5,f1Cut:520,f1Res:0.35,f1Drv:0.35,e1A:0.001,e1D:0.32,e1S:0,e1R:0.2,e2A:0.001,e2D:0.2,e2S:0,dlMix:0.34,dlFb:0.55,rvMix:0.3,rvDec:3,vol:0.64},{aUni:3,bOn:1,cOn:1,f1T:'ota',dlOn:1,rvOn:1},{m:[['e2','f1Cut',0.28],['m1','f1Cut',0.32],['m2','dlFb',0.35],['m2','dlMix',0.3]],mn:M4('Open','Dub')});
/* pads */
mp('halo','Slow Halo','Pad','Wide, warm pad whose wave keeps drifting',{aPos:0.35,aDet:0.4,aWid:1,bPos:0.4,bLvl:0.5,bDet:0.35,bTune:-12,f1Cut:1500,f1Res:0.1,e1A:0.9,e1D:1,e1S:0.9,e1R:2,l1Rate:0.09,l2Rate:0.13,chMix:0.5,rvMix:0.42,rvDec:6,velA:0.3,drift:0.4,vol:0.48},{aT:'open',aUni:5,bOn:1,bT:'choir',bUni:3,l1Sync:'off',l1Mode:'free',l2Sync:'off',l2Mode:'free',chOn:1,rvOn:1},{m:[['l1','aPos',0.35],['l2','bPos',0.5],['l2','f1Cut',0.1,1],['m1','f1Cut',0.35],['m2','rvMix',0.4]],mn:M4('Open','Space')});
mp('choirm','Paper Choir','Pad','Breathy voices that change vowel as they hold',{aPos:0.3,aDet:0.32,aWid:1,nLvl:0.16,nCol:0.75,f1Cut:4500,e1A:0.5,e1S:0.9,e1D:1,e1R:1.6,l1Rate:0.07,rvMix:0.45,rvDec:7,chMix:0.4,velA:0.3,vol:0.53},{aT:'choir',aUni:7,nOn:1,l1Sync:'off',l1Mode:'free',chOn:1,rvOn:1},{m:[['l1','aPos',0.6],['m1','aPos',0.4],['m2','nLvl',0.4]],mn:M4('Vowel','Breath')});
mp('polar','Polar Night','Pad','Dark techno pad breathing in time with the song',{aPos:0.3,aDet:0.35,bPos:0.5,bLvl:0.45,bTune:-12,f1Cut:700,f1Res:0.3,f1Drv:0.2,e1A:0.6,e1S:1,e1D:1,e1R:1.8,phMix:0.5,phRate:0.1,rvMix:0.4,rvDec:5,velA:0.3,vol:0.59},{aT:'reso',aUni:4,bOn:1,f1T:'ota',l1Sync:'2 bars',phOn:1,rvOn:1},{l:{1:'triangle'},m:[['l1','f1Cut',0.22],['l1','aPos',0.3],['m1','f1Cut',0.3],['m2','f1Res',0.4]],mn:M4('Open','Edge')});
mp('pumpm','Breathing Chords','Pad','Saw chords that duck on every beat by themselves',{aPos:0.667,aDet:0.4,aWid:1,bPos:0.667,bTune:12,bLvl:0.3,bDet:0.3,f1Cut:2600,e1A:0.02,e1S:1,e1D:1,e1R:0.5,rvMix:0.28,rvDec:3,velA:0.3,vol:0.48},{aUni:7,bOn:1,bUni:3,l1Sync:'1/4',rvOn:1},{l:{1:[[0,1],[0.08,1],[0.6,0.1,0.45],[1,0]]},m:[['l1','vol',-0.55],['m1','f1Cut',0.3]],mn:M4('Open')});
/* keys */
mp('velvet','Velvet Tines','Keys','Soft electric-piano tone; harder playing barks',{aPos:0.02,aW1:0.18,bPos:0,bTune:24,bLvl:0,cPos:0,cTune:12,cLvl:0.2,f1Cut:5000,e1A:0.002,e1D:2.2,e1S:0.15,e1R:0.35,e2A:0.001,e2D:0.5,e2S:0.1,chMix:0.4,rvMix:0.18,velA:0.7,vol:0.67},{aX1:'fmb',bOn:1,cOn:1,chOn:1,rvOn:1},{m:[['e2','aW1',0.3,0,'vel'],['m1','aW1',0.35],['m2','chMix',0.5]],mn:M4('Bark','Swirl')});
mp('chapel','Chapel Organ','Keys','Drawbar organ; Macro 1 pulls the stops',{aPos:0.4,aDet:0.1,f1Cut:6000,e1A:0.006,e1S:1,e1D:0.3,e1R:0.12,chRate:5.2,chDep:0.25,chMix:0.45,rvMix:0.3,rvDec:4,velA:0,vol:0.52},{aT:'organ',aUni:2,chOn:1,rvOn:1},{m:[['m1','aPos',0.6]],mn:M4('Stops')});
/* effects */
mp('riser','Lift Off','FX','Hold it for eight seconds: a riser for your build',{aPos:0.4,aDet:0.5,aTune:-12,nLvl:0.5,nCol:0.7,f1Cut:260,f1Res:0.35,e1A:1.2,e1S:1,e1D:1,e1R:0.5,e2A:8,e2D:0.1,e2S:1,e2Cv:0,rvMix:0.35,dlMix:0.2,velA:0,vol:0.51},{aUni:7,nOn:1,dlOn:1,rvOn:1},{m:[['e2','f1Cut',0.6],['e2','aTune',0.5],['e2','aPos',0.3],['e2','nLvl',0.3]]});
mp('drop','Gravity Drop','FX','A falling boom for the first beat of a drop',{aPos:0,aLvl:0.9,nLvl:0.35,nCol:0.5,f1Cut:2400,e1A:0.002,e1D:2.8,e1S:0,e1R:1.5,e2A:0.001,e2D:1.6,e2S:0,dsDrv:0.35,rvMix:0.35,rvDec:7,velA:0.2,vol:0.32},{nOn:1,dsOn:1,rvOn:1,voice:'mono'},{m:[['e2','tune',0.5],['e2','aTune',0.4],['e2','f1Cut',0.2]]});
mp('dust','Vinyl Clouds','FX','Random grains and hiss for texture under a break',{aPos:0.5,aLvl:0.5,nLvl:0.3,nCol:0.85,f1Cut:1800,f1Res:0.5,e1A:0.8,e1S:0.9,e1D:1,e1R:2,r1Rate:3,r2Rate:9,dlMix:0.4,dlFb:0.6,rvMix:0.5,rvDec:8,velA:0.2,vol:1.00},{aT:'grit',nOn:1,f1T:'b12',r1Ty:'hold',dlOn:1,rvOn:1,dlSync:'1/8t'},{m:[['r1','aPos',0.7,1],['r2','f1Cut',0.3,1],['r2','nLvl',0.35]]});

function morphInst(S){ const bass=S.type==='Bass'; return {id:S.id,name:S.name,cat:S.custom?'Mine':'Morph',desc:S.desc,morph:true,custom:!!S.custom,bass,fxp:'morph',gm:bass?38:S.type==='Pad'?89:S.type==='Keys'?4:81,play:(c,d,n,v,t)=>playMorph(S,c,d,n,v,t)}; }
function morphReg(S){ MORPH.sounds.set(S.id,S); const I=morphInst(S); registerInst(I); return I; }
CAT_ORDER.splice(CAT_ORDER.indexOf('Bass'),0,'Morph'); CAT_COLOR.Morph='var(--accent)';
MPRE.forEach(S=>BUILTIN.push(morphReg(S)));
let MCUST=store.get('morph',[]); MCUST.forEach(S=>{ if(S&&S.id&&S.patch) morphReg(Object.assign({desc:`Morph · your ${String(S.type||'sound').toLowerCase()}`},S,{custom:true})); });
const morphSave=()=>store.set('morph',[...MORPH.sounds.values()].filter(S=>S.custom).map(({id,name,type,patch,orig,desc})=>({id,name,type,patch,orig,desc})));
