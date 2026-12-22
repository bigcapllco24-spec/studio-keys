/* ---------- Stems (SE-6): split a song into drums, bass, vocals and the rest, listen with parts off, use a part on a track ----------
   Model: HTDemucs (Meta), run by ONNX Runtime Web in a Web Worker, on the graphics chip (WebGPU) when there is one, else on the processor.
   Nothing is fetched until the player presses Split. Every file is pinned to one version and checked against its SHA-256 before it runs,
   then kept in this browser. The song itself never leaves the device. */
const STEM_NET={
  ort:{url:'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.webgpu.min.js',size:70811,sha:'03f4423bd12fdbf5eb4ffcf6c1a3c471c760e10c2a1533f1ca64f5a7619c7731'},
  mjs:{url:'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort-wasm-simd-threaded.asyncify.mjs',size:53457,sha:'59cf781530e1a16df2a291d78798e3ec1152467edaec402d6f9599d85047c302'},
  wasm:{url:'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort-wasm-simd-threaded.asyncify.wasm',size:28747738,sha:'ca319e9539cd0f1e291cf56074760121eaf39650f5dbf84b6e52c07f4b2944ec'},
  model:{url:'https://huggingface.co/Ghilda/htdemucs-onnx/resolve/850cd89461d0817276337061c29e6abceb86d75f/htdemucs.onnx',size:174266088,sha:'e528a932a7d091e15938369135569884b62c2193fb11044c3d4a0d4c7b9221af'}
};
const STEM_KEYS=['vocals','drums','bass','other'], STEM_NAME={vocals:'Vocals',drums:'Drums',bass:'Bass',other:'Everything else'};
const STEM_SR=44100, STEM_MAX=480, STEM_BARS=[1,2,4,8,16];

/* ----- the worker: plain functions only, because its source text is what runs ----- */
function stemWorkerMain(){
  const SR=44100, SEG=343980, NF=4096, HOP=1024, BINS=2048, FR=336, H0=-1536; /* frame t covers samples t*1024-1536 … +4096 (the model's own padding) */
  const cosT=new Float64Array(NF/2), sinT=new Float64Array(NF/2), rev=new Uint16Array(NF), win=new Float64Array(NF);
  for(let i=0;i<NF/2;i++){ cosT[i]=Math.cos(2*Math.PI*i/NF); sinT[i]=Math.sin(2*Math.PI*i/NF); }
  for(let i=0;i<NF;i++){ let r=0; for(let b=0;b<12;b++) if(i&(1<<b)) r|=1<<(11-b); rev[i]=r; win[i]=0.5*(1-Math.cos(2*Math.PI*i/NF)); }
  function fft(re,im,inv){
    for(let i=0;i<NF;i++){ const j=rev[i]; if(j>i){ let x=re[i]; re[i]=re[j]; re[j]=x; x=im[i]; im[i]=im[j]; im[j]=x; } }
    for(let len=2;len<=NF;len<<=1){ const h=len>>1, st=NF/len;
      for(let i=0;i<NF;i+=len) for(let k=0,w=0;k<h;k++,w+=st){ const c=cosT[w], s=inv?sinT[w]:-sinT[w], a=i+k, b=a+h, tr=c*re[b]-s*im[b], ti=c*im[b]+s*re[b]; re[b]=re[a]-tr; im[b]=im[a]-ti; re[a]+=tr; im[a]+=ti; } }
  }
  const re=new Float64Array(NF), im=new Float64Array(NF);
  const refl=i=>i<0?-i:i>=SEG?2*SEG-2-i:i;
  /* left and right go through one FFT together (left as the real part, right as the imaginary part) */
  function analyse(mix,mag){
    const P=BINS*FR;
    for(let t=0;t<FR;t++){ const o=t*HOP+H0;
      for(let i=0;i<NF;i++){ const p=refl(o+i), w=win[i]/64; re[i]=mix[p]*w; im[i]=mix[SEG+p]*w; }
      fft(re,im,false);
      for(let k=0;k<BINS;k++){ const m=(NF-k)&(NF-1), q=k*FR+t; mag[q]=(re[k]+re[m])/2; mag[P+q]=(im[k]-im[m])/2; mag[2*P+q]=(im[k]+im[m])/2; mag[3*P+q]=(re[m]-re[k])/2; } }
  }
  function synth(f,base,oL,oR){
    const P=BINS*FR; oL.fill(0); oR.fill(0);
    for(let t=0;t<FR;t++){ re[BINS]=0; im[BINS]=0;
      for(let k=0;k<BINS;k++){ const q=base+k*FR+t, lr=f[q], li=k?f[q+P]:0, rr=f[q+2*P], ri=k?f[q+3*P]:0; re[k]=lr-ri; im[k]=li+rr; if(k){ re[NF-k]=lr+ri; im[NF-k]=rr-li; } }
      fft(re,im,true); const o=t*HOP+H0, a=Math.max(0,-o), b=Math.min(NF,SEG-o);
      for(let i=a;i<b;i++){ const w=win[i]/96; oL[o+i]+=re[i]*w; oR[o+i]+=im[i]*w; } } /* 64/4096 for the FFT scale, 1.5 for the summed squared window */
  }
  let S=null, files=null, dev='';
  async function open(gpu){
    ort.env.wasm.numThreads=1;
    S=await ort.InferenceSession.create(new Uint8Array(files.model),{executionProviders:gpu?['webgpu','wasm']:['wasm'],graphOptimizationLevel:'all',logSeverityLevel:3}); dev=gpu?'gpu':'cpu';
  }
  async function run(mix,mag){
    const n=S.inputNames, meta=S.inputMetadata||[], wave=meta[0]&&meta[0].shape&&meta[0].shape.length===4?1:0, feeds={};
    feeds[n[wave]]=new ort.Tensor('float32',mix,[1,2,SEG]); feeds[n[1-wave]]=new ort.Tensor('float32',mag,[1,4,BINS,FR]);
    const r=await S.run(feeds), v=Object.values(r), f=v.find(x=>x.dims.length===5), t=v.find(x=>x.dims.length===4), out={f:await f.getData(),t:await t.getData()};
    v.forEach(x=>{ if(x.dispose) x.dispose(); });
    for(let i=0;i<out.t.length;i+=9973) if(!Number.isFinite(out.t[i])) throw new Error('the graphics chip gave a broken result');
    return out;
  }
  async function split(L,R){
    const n=L.length, step=Math.floor(SEG*0.75), total=Math.ceil(n/step), mix=new Float32Array(2*SEG), mag=new Float32Array(4*BINS*FR), sL=new Float32Array(SEG), sR=new Float32Array(SEG), sum=new Float32Array(n);
    const out=[]; for(let i=0;i<8;i++) out.push(new Float32Array(n));
    for(let c=0;c<total;c++){ const off=c*step, len=Math.min(SEG,n-off), pad=(SEG-len)>>1;
      for(let i=0;i<SEG;i++){ const p=off-pad+i, ok=p>=0&&p<n; mix[i]=ok?L[p]:0; mix[SEG+i]=ok?R[p]:0; }
      analyse(mix,mag); let r;
      try{ r=await run(mix,mag); }catch(e){ if(dev!=='gpu') throw e; self.postMessage({type:'device',dev:'cpu',why:String(e.message||e)}); await open(false); r=await run(mix,mag); }
      for(let i=0;i<len;i++) sum[off+i]+=Math.min(i+1,len-i);
      for(let s=0;s<4;s++){ synth(r.f,s*4*BINS*FR,sL,sR); const oL=out[2*s], oR=out[2*s+1], b=2*s*SEG;
        for(let i=0;i<len;i++){ const w=Math.min(i+1,len-i), p=pad+i; oL[off+i]+=w*(sL[p]+r.t[b+p]); oR[off+i]+=w*(sR[p]+r.t[b+SEG+p]); } }
      self.postMessage({type:'step',done:c+1,total,dev}); }
    for(const o of out) for(let i=0;i<n;i++) o[i]/=sum[i];
    return {drums:[out[0],out[1]],bass:[out[2],out[3]],other:[out[4],out[5]],vocals:[out[6],out[7]]};
  }
  self.onmessage=async e=>{ const d=e.data;
    try{
      files=d.files; const url=(b,t)=>URL.createObjectURL(new Blob([b],{type:t}));
      importScripts(url(files.ort,'text/javascript')); ort.env.wasm.wasmPaths={mjs:url(files.mjs,'text/javascript'),wasm:url(files.wasm,'application/wasm')};
      let gpu=false; try{ gpu=!!(self.navigator.gpu&&await self.navigator.gpu.requestAdapter()); }catch(x){}
      if(gpu){ try{ await open(true); }catch(x){ await open(false); } } else await open(false);
      self.postMessage({type:'device',dev}); const t=performance.now(), st=await split(d.L,d.R);
      self.postMessage({type:'done',stems:st,dev,ms:performance.now()-t},Object.values(st).flat().map(a=>a.buffer));
    }catch(err){ self.postMessage({type:'error',err:String(err&&err.message||err)}); } };
}

/* ----- the splitter files: fetched once, checked, kept in this browser ----- */
const stemHex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function stemFile(k,onBytes,signal){
  const f=STEM_NET[k], key='stemnet:'+f.sha;
  try{ const r=await IDB.get(key,'audio'); if(r&&r.size===f.size){ onBytes(f.size); return await r.arrayBuffer(); } }catch(e){}
  if(!(window.crypto&&crypto.subtle)) throw new Error('this page needs a secure (https) address to load the splitter');
  let res; try{ res=await fetch(f.url,{signal,credentials:'omit',referrerPolicy:'no-referrer'}); }catch(e){ if(e.name==='AbortError') throw e; throw new Error('couldn’t download the splitter. Check your internet connection and try again'); }
  if(!res.ok) throw new Error(`the splitter download failed (${res.status})`);
  const out=new Uint8Array(f.size), rd=res.body.getReader(); let n=0;
  for(;;){ const {done,value}=await rd.read(); if(done) break; if(n+value.length>f.size) throw new Error('a splitter file has the wrong size, so it was not used'); out.set(value,n); n+=value.length; onBytes(n); }
  if(n!==f.size||stemHex(await crypto.subtle.digest('SHA-256',out))!==f.sha) throw new Error('a splitter file didn’t match its checksum, so it was not used');
  await IDB.put(key,new Blob([out]),'audio').catch(()=>{}); return out.buffer;
}
async function stemHave(){ try{ const ks=await IDB.tx('audio','readonly',s=>s.getAllKeys()); return Object.values(STEM_NET).every(f=>ks.includes('stemnet:'+f.sha)); }catch(e){ return false; } }

/* ----- tempo and beat 1, from a song or its drums. Three bands (kick, body, hats) each count the same whatever their loudness ----- */
function stemTempo(chs,sr){
  const hop=Math.round(sr/100), n=Math.floor(chs[0].length/hop), a=1-Math.exp(-2*Math.PI*140/sr), b2=1-Math.exp(-2*Math.PI*2500/sr); if(n<300) return null;
  const E=[0,1,2].map(()=>new Float32Array(n)); let lp=0, lm=0, tot=0;
  for(let i=0;i<n;i++){ let x0=0, x1=0, x2=0; for(let j=i*hop,e=j+hop;j<e;j++){ const x=chs.length>1?(chs[0][j]+chs[1][j])/2:chs[0][j]; lp+=a*(x-lp); lm+=b2*(x-lm); const m=lm-lp, h=x-lm; x0+=lp*lp; x1+=m*m; x2+=h*h; } E[0][i]=x0/hop; E[1][i]=x1/hop; E[2][i]=x2/hop; tot+=x0+x1+x2; }
  if(tot/n/hop<1e-8) return null;
  /* how much each band rises, frame by frame; the low band is averaged over 30 ms, or a held sub note's own ripple looks like beats */
  const F=E.map((e,k)=>{ const w=k?1:3, o=new Float32Array(n); let p=0, s=0; for(let i=0;i<n;i++){ let v=0, c=0; for(let q=0;q<w&&i+q<n;q++){ v+=e[i+q]; c++; } v=Math.log(1+300*v/c); o[i]=Math.max(0,v-p); p=v; s+=o[i]; } if(s>0) for(let i=0;i<n;i++) o[i]*=n/s; return o; });
  const env=new Float32Array(n); for(let i=0;i<n;i++) env[i]=2*F[0][i]+F[1][i]+0.3*F[2][i]; let m=0; for(const v of env) m+=v; m/=n; const d=env.map(v=>v-m);
  const ds=new Float32Array(n); for(let i=2;i<n-2;i++) ds[i]=(d[i-2]+2*d[i-1]+3*d[i]+2*d[i+1]+d[i+2])/9;
  const ac=l=>{ const i=Math.floor(l), f=l-i, N=Math.min(n-i-1,12000); if(N<200) return 0; let s=0; for(let k=0;k<N;k++) s+=ds[k]*(ds[k+i]*(1-f)+ds[k+i+1]*f); return s/N; };
  let best=120, bs=-Infinity;
  for(let b=68;b<=180;b+=0.5){ const l=6000/b, pr=Math.exp(-0.5*(Math.log2(b/122)/0.55)**2), s=(ac(l)+0.7*ac(2*l)+0.6*ac(4*l))*pr; if(s>bs){ bs=s; best=b; } }
  const comb=b=>{ let s=0; for(const h of [1,2,4]){ const w=2*Math.PI*b*h/6000, cw=Math.cos(w), sw=Math.sin(w); let c=1, q=0, x=0, y=0; for(let k=0;k<n;k++){ x+=d[k]*c; y+=d[k]*q; const t=c*cw-q*sw; q=c*sw+q*cw; c=t; } s+=Math.hypot(x,y); } return s; };
  let fb=best, fs=0; for(let b=best-1.2;b<=best+1.2;b+=0.05){ const s=comb(b); if(s>fs){ fs=s; fb=b; } } for(let b=fb-0.05,e=fb+0.05;b<=e;b+=0.01){ const s=comb(b); if(s>fs){ fs=s; fb=b; } }
  if(comb(Math.round(fb))>=fs*(n<4000?0.94:0.985)) fb=Math.round(fb); fb=Math.round(fb*100)/100;
  const T=6000/fb, at=(v,x)=>{ const i=Math.floor(x); return i<0||i+1>=n?0:v[i]*(1-x+i)+v[i+1]*(x-i); };
  let p0=0, ps=-1; for(let p=0;p<T;p+=0.25){ let s=0; for(let x=p;x<n;x+=T) s+=at(env,x); if(s>ps+1e-6){ ps=s; p0=p; } } if(T-p0<2) p0=0;
  /* which beat is beat 1: the first strong hit of the track, unless the kick and body clearly say another one */
  const sum=[0,0,0,0]; let first=-1, pk=0; for(let x=p0;x<n;x+=T) pk=Math.max(pk,at(env,x)); for(let x=p0,k=0;x<n;x+=T,k++){ const v=at(env,x); sum[k%4]+=at(F[0],x)+at(F[1],x); if(first<0&&v>pk*0.3) first=k; }
  let k0=Math.max(0,first)%4; const top=sum.indexOf(Math.max(...sum)); if(sum[top]>sum[k0]*1.6) k0=top;
  return {bpm:fb,t0:Math.max(0,(p0+k0*T)/100-0.015)}; /* the rise is seen about 15 ms after a hit starts; being early never clips a kick */
}

/* ----- change a clip's length without changing its pitch (WSOLA); every channel moves together so the parts stay in phase ----- */
function stemStretch(chs,ratio){
  const n=chs[0].length, N=2048, H=1024, R=480, out=Math.round(n*ratio), res=chs.map(()=>new Float32Array(out+N)), nrm=new Float32Array(out+N), key=new Float32Array(n+N+R*2+H);
  for(const c of chs) for(let i=0;i<n;i++) key[i]+=c[i];
  const w=new Float32Array(N); for(let i=0;i<N;i++) w[i]=0.5-0.5*Math.cos(2*Math.PI*(i+0.5)/N); let prev=0;
  for(let o=0;o<out;o+=H){ let p=Math.round(o/ratio);
    if(o){ const want=prev+H; let bi=0, bs=-Infinity; for(let d=-R;d<=R;d+=4){ const q=p+d; if(q<0||q>n) continue; let s=0, e=1e-9; for(let i=0;i<H;i+=8){ const x=key[q+i]; s+=x*key[want+i]; e+=x*x; } s/=Math.sqrt(e); if(s>bs){ bs=s; bi=d; } } p=Math.max(0,p+bi); }
    for(let c=0;c<chs.length;c++){ const a=chs[c], b=res[c]; for(let i=0;i<N;i++) if(p+i<n) b[o+i]+=a[p+i]*w[i]; } for(let i=0;i<N;i++) nrm[o+i]+=w[i]; prev=p; }
  return res.map(b=>{ const x=b.slice(0,out); for(let i=0;i<out;i++) if(nrm[i]>1e-3) x[i]/=nrm[i]; return x; });
}

/* ----- the section ----- */
const STEM={buf:null,name:'',stems:null,peaks:{},bpm:120,t0:0,bar:0,n:4,loop:false,mix:{},play:null,pos:0,busy:null,worker:null,abort:null,job:0};
const stemMixReset=()=>STEM_KEYS.forEach(k=>{ STEM.mix[k]={mute:false,solo:false,vol:100}; }); stemMixReset();
const stemSay=t=>{ $('#stStatus').textContent=t; };
const stemHeard=k=>{ const any=STEM_KEYS.some(x=>STEM.mix[x].solo); return !STEM.mix[k].mute&&(!any||STEM.mix[k].solo); };
const stemGain=k=>stemHeard(k)?STEM.mix[k].vol/100:0;
const stemDur=()=>STEM.buf?STEM.buf.duration:0, stemBarSec=()=>240/STEM.bpm;
const stemLastBar=()=>Math.max(0,Math.floor((stemDur()-STEM.t0)/stemBarSec()+0.02)-1);
const stemSpan=()=>{ const a=STEM.t0+STEM.bar*stemBarSec(); return [a,a+STEM.n*stemBarSec()]; };
const stemShort=()=>STEM.name.replace(/\.[a-z0-9]{2,5}$/i,'').slice(0,24)||'Song';
const stemBuf2=(l,r,sr=STEM_SR)=>{ const b=new AudioBuffer({length:l.length,numberOfChannels:2,sampleRate:sr}); b.copyToChannel(l,0); b.copyToChannel(r,1); return b; };

async function stemLoad(src,name){
  if(STEM.busy){ toast('Still splitting. Cancel first to load another song.'); return; }
  stemStop(); stemSay('Opening '+name+'…');
  let b; try{ b=src instanceof AudioBuffer?src:await new OfflineAudioContext(2,1,STEM_SR).decodeAudioData(await src.arrayBuffer()); }catch(e){ stemSay('That file couldn’t be opened. Try MP3, WAV, FLAC, OGG or M4A.'); return; }
  if(b.duration>STEM_MAX){ stemSay(`That file is ${Math.round(b.duration/60)} minutes long. The splitter takes songs up to ${STEM_MAX/60} minutes.`); return; }
  if(b.duration<1){ stemSay('That file is shorter than a second.'); return; }
  const l=b.getChannelData(0); STEM.buf=b.numberOfChannels===2&&b.sampleRate===STEM_SR?b:stemBuf2(l,b.numberOfChannels>1?b.getChannelData(1):l,b.sampleRate);
  STEM.name=name; STEM.stems=null; STEM.pos=0; STEM.loop=false; stemMixReset(); stemBeat([STEM.buf.getChannelData(0),STEM.buf.getChannelData(1)]); stemPeaks(); stemUI();
  stemSay('Loaded. Press Split into parts.');
}
function stemBeat(chs){ const t=stemTempo(chs,STEM_SR); STEM.bpm=t?t.bpm:120; STEM.t0=t?t.t0:0; STEM.n=4; while(STEM.n>1&&STEM.n*stemBarSec()>stemDur()-STEM.t0+0.05) STEM.n/=2; STEM.bar=0; }
function stemPeaks(){
  STEM.peaks={}; const W=1600, one=b=>{ const l=b.getChannelData(0), r=b.getChannelData(1), st=b.length/W, o=new Float32Array(W); for(let x=0;x<W;x++){ let m=0; const e=Math.min(b.length,Math.ceil((x+1)*st)), inc=Math.max(1,Math.floor(st/240)); for(let i=Math.floor(x*st);i<e;i+=inc){ const v=Math.max(Math.abs(l[i]),Math.abs(r[i])); if(v>m) m=v; } o[x]=m; } return o; };
  if(STEM.stems) STEM_KEYS.forEach(k=>{ STEM.peaks[k]=one(STEM.stems[k]); }); else if(STEM.buf) STEM.peaks.song=one(STEM.buf);
}

/* one split at a time, whoever asks (the Stems section or a DJ deck). prog(text,0-1) */
let stemJob=null;
async function stemRun(L,R,prog,signal){
  while(stemJob){ prog('Waiting for the other split to finish…',0); await stemJob.catch(()=>{}); if(signal.aborted) throw new DOMException('','AbortError'); }
  let done; stemJob=new Promise(r=>{ done=r; }); let w=null;
  try{
    const ks=Object.keys(STEM_NET), all=ks.reduce((a,k)=>a+STEM_NET[k].size,0), got={}, files={}, had=await stemHave();
    for(const k of ks) files[k]=await stemFile(k,n=>{ got[k]=n; const s=Object.values(got).reduce((a,b)=>a+b,0); if(!had) prog(`Downloading the splitter, first time only: ${Math.round(s/1e6)} of ${Math.round(all/1e6)} MB`,s/all*0.3); },signal);
    if(signal.aborted) throw new DOMException('','AbortError'); const p0=had?0:0.3; prog('Starting the splitter…',p0);
    w=STEM.worker=new Worker(URL.createObjectURL(new Blob(['('+stemWorkerMain.toString()+')()'],{type:'text/javascript'}))); let t1=0;
    return await new Promise((res,rej)=>{ signal.addEventListener('abort',()=>rej(new DOMException('','AbortError')));
      w.onerror=e=>{ e.preventDefault(); rej(new Error(e.message||'the splitter stopped. This device may be out of memory; close other tabs or try a shorter file')); };
      w.onmessage=e=>{ const d=e.data;
        if(d.type==='done') res(d); else if(d.type==='error') rej(new Error(d.err));
        else if(d.type==='device'){ t1=performance.now(); prog(d.dev==='gpu'?'Splitting on your graphics chip…':'Splitting on your processor. This takes a few minutes; you can keep working.',p0); }
        else if(d.type==='step'){ const s=(performance.now()-t1)/1000/d.done*(d.total-d.done), left=s>=90?`about ${Math.round(s/60)} min left`:s>=1?`about ${Math.ceil(s)} s left`:'almost done'; prog(`Splitting: ${Math.round(d.done/d.total*100)}% · ${left}`,p0+(1-p0)*d.done/d.total); } };
      w.postMessage({files,L,R},[files.ort,files.mjs,files.wasm,files.model,L.buffer,R.buffer]); });
  } finally{ if(w){ w.terminate(); if(STEM.worker===w) STEM.worker=null; } stemJob=null; done(); }
}
async function stemSplit(){
  if(STEM.busy||!STEM.buf) return; const job=++STEM.job, live=()=>STEM.job===job; stemStop(); STEM.busy={p:0}; stemUI();
  STEM.abort=new AbortController(); const prog=(t,p)=>{ if(!live()) return; stemSay(t); STEM.busy={p}; $('#stBar').style.width=(p*100).toFixed(1)+'%'; };
  try{
    const r=await stemRun(STEM.buf.getChannelData(0).slice(),STEM.buf.getChannelData(1).slice(),prog,STEM.abort.signal);
    if(!live()) return; STEM.stems={}; STEM_KEYS.forEach(k=>{ STEM.stems[k]=stemBuf2(r.stems[k][0],r.stems[k][1]); });
    stemBeat([STEM.stems.drums.getChannelData(0),STEM.stems.drums.getChannelData(1)]); STEM.peakV=0; stemPeaks();
    stemSay(`Split in ${Math.round(r.ms/1000)} s. Press Play, then turn parts off with M.`); stemKeep();
  }catch(e){ if(live()){ if(e.name==='AbortError') stemSay('Cancelled.'); else { console.error(e); stemSay('Splitting didn’t work: '+e.message+'.'); } } }
  finally{ if(live()){ STEM.busy=null; stemUI(); } }
}
/* the last split is kept (16-bit), so a reload doesn't cost another split */
const stemTo16=f=>{ const o=new Int16Array(f.length); for(let i=0;i<f.length;i++) o[i]=clamp(Math.round(f[i]*16384),-32768,32767); return o; }, stemFrom16=a=>{ const o=new Float32Array(a.length); for(let i=0;i<a.length;i++) o[i]=a[i]/16384; return o; };
async function stemKeep(){ try{ const d={}; for(const k of STEM_KEYS){ d[k]=[0,1].map(c=>stemTo16(STEM.stems[k].getChannelData(c))); await yieldMain(); }
  await IDB.put('stems:last',{name:STEM.name,bpm:STEM.bpm,t0:STEM.t0,d},'audio'); store.set('stemsLast',STEM.name); }catch(e){ console.warn('stems not kept',e); } }
async function stemReopen(){
  if(STEM.busy) return; stemStop(); stemSay('Opening your last split…'); let r=null; try{ r=await IDB.get('stems:last','audio'); }catch(e){}
  if(!r){ store.set('stemsLast',null); stemUI(); stemSay('That split is no longer saved in this browser.'); return; }
  STEM.stems={}; for(const k of STEM_KEYS){ STEM.stems[k]=stemBuf2(stemFrom16(r.d[k][0]),stemFrom16(r.d[k][1])); await yieldMain(); }
  const n=STEM.stems.drums.length, m=[new Float32Array(n),new Float32Array(n)]; STEM_KEYS.forEach(k=>m.forEach((o,c)=>{ const s=STEM.stems[k].getChannelData(c); for(let i=0;i<n;i++) o[i]+=s[i]; }));
  STEM.buf=stemBuf2(m[0],m[1]); STEM.name=r.name; STEM.pos=0; stemMixReset(); STEM.bpm=r.bpm; STEM.t0=r.t0; STEM.bar=0; STEM.n=4; while(STEM.n>1&&STEM.n>stemLastBar()+1) STEM.n/=2; stemPeaks(); stemUI(); stemSay('Opened your last split.');
}

/* ----- listening ----- */
function stemNow(){ const P=STEM.play; if(!P||!A.ctx) return STEM.pos; let t=P.from+Math.max(0,A.ctx.currentTime-P.t); if(P.loop){ const [a,b]=P.loop; if(t>=b) t=a+(t-a)%(b-a); } return Math.min(t,stemDur()); }
function stemStop(){ const P=STEM.play; if(!P) return; STEM.pos=stemNow(); STEM.play=null; P.src.forEach(s=>{ s.onended=null; try{ s.stop(); }catch(e){} }); setTimeout(()=>P.bus.disconnect(),50); stemPlayUI(); }
function stemPlay(at){
  if(!STEM.buf) return; const c=ensureAudio(); if(!c) return; stemStop(); stopLab(); if(PLAYING.has(LOOP.state)) loopStop();
  let from=at!=null?at:STEM.pos, loop=null; if(STEM.loop){ loop=stemSpan(); loop[1]=Math.min(loop[1],stemDur()); if(from<loop[0]||from>=loop[1]-0.01) from=loop[0]; } else if(from>=stemDur()-0.05) from=0;
  const bus=c.createGain(); bus.connect(A.master); const t=c.currentTime+0.05, P={src:[],g:{},bus,t,from,loop};
  (STEM.stems?STEM_KEYS.map(k=>[k,STEM.stems[k]]):[['song',STEM.buf]]).forEach(([k,b])=>{ const s=c.createBufferSource(), g=c.createGain(); s.buffer=b; g.gain.value=k==='song'?1:stemGain(k); s.connect(g).connect(bus); if(loop){ s.loop=true; s.loopStart=loop[0]; s.loopEnd=loop[1]; } s.start(t,from); P.src.push(s); P.g[k]=g; });
  P.src[0].onended=()=>{ if(STEM.play===P){ stemStop(); STEM.pos=0; stemHead(); } }; STEM.play=P; stemPlayUI(); requestAnimationFrame(stemTick);
}
function stemTick(){ if(!STEM.play) return; stemHead(); requestAnimationFrame(stemTick); }
function stemGains(){ if(STEM.play&&STEM.stems) STEM_KEYS.forEach(k=>STEM.play.g[k].gain.setTargetAtTime(stemGain(k),A.ctx.currentTime,0.012)); }

/* ----- using a part ----- */
function stemClip(keys,bpmTo){
  const [a]=stemSpan(), i0=Math.round(a*STEM_SR), len=Math.round(STEM.n*stemBarSec()*STEM_SR);
  let chs=keys.flatMap(k=>[0,1].map(c=>{ const o=new Float32Array(len), d=STEM.stems[k].getChannelData(c); for(let i=Math.max(0,-i0);i<len&&i0+i<d.length;i++) o[i]=d[i0+i]; return o; }));
  const r=STEM.bpm/bpmTo, want=Math.round(STEM.n*240/bpmTo*STEM_SR); if(Math.abs(r-1)>0.001) chs=stemStretch(chs,r);
  chs=chs.map(x=>{ const o=new Float32Array(want); o.set(x.subarray(0,want)); const f=Math.min(132,want>>1); for(let i=0;i<f;i++){ o[i]*=i/f; o[want-1-i]*=i/f; } return o; });
  return keys.map((k,i)=>[k,chs[2*i],chs[2*i+1]]);
}
async function stemToTracks(keys,joined){
  if(!STEM.stems||!keys.length){ toast('No part is on. Turn one on first.'); return; }
  if(LOOP.capturing()||LOOP.state==='take'){ toast('Finish recording first.'); return; }
  const empty=!PROJ.tracks.length, to=empty?Math.round(clamp(STEM.bpm,40,240)*10)/10:CTRL.bpm, ratio=STEM.bpm/to;
  if(ratio<0.6||ratio>1.67){ toast(`This song is ${STEM.bpm} BPM and your project is ${to}. That’s too far apart to stretch cleanly.`); return; }
  stemSay('Adding to your tracks…'); await nextFrame();
  let clips=stemClip(keys,to);
  if(joined&&clips.length>1){ const n=clips[0][1].length, m=[new Float32Array(n),new Float32Array(n)]; clips.forEach(([k,l,r])=>{ const g=STEM.mix[k].vol/100; for(let i=0;i<n;i++){ m[0][i]+=l[i]*g; m[1][i]+=r[i]*g; } }); clips=[['mix',m[0],m[1]]]; }
  const bars=empty?STEM.n:Math.max(PROJ.bars,STEM.n), rep=bars/STEM.n, ids=[];
  undoGroup(()=>{
    if(empty) setTempo(to); if(PROJ.bars!==bars) setBars(bars);
    clips.forEach(([k,l,r])=>{ if(rep>1){ const tile=x=>{ const o=new Float32Array(x.length*rep); for(let i=0;i<rep;i++) o.set(x,i*x.length); return o; }; l=tile(l); r=tile(r); }
      const nm=k==='mix'?keys.map(x=>x==='other'?'Rest':STEM_NAME[x]).join(' + '):STEM_NAME[k];
      const t=makeTrack({kind:'audio',role:'voice',stem:k,inst:null,name:`${nm} · ${stemShort()}`.slice(0,40),events:[],start:0,trim:0,lo:0,mid:0,hi:0,vol:k==='mix'?1:STEM.mix[k].vol/100});
      PROJ.tracks.push(t); AUD.set(t.id,stemBuf2(l,r)); IDB.put('aud:'+t.id,{sr:STEM_SR,data:l,dataR:r},'audio').catch(()=>toast('This browser is out of space, so that part won’t survive a reload.')); ids.push(t.id); });
    if(LOOP.state==='empty') LOOP.state='stopped'; saveProject(); renderTracks(); uiLoop(); });
  const msg=`Added ${clips.length===1?'“'+PROJ.tracks.find(t=>t.id===ids[0]).name+'”':clips.length+' parts'} to your tracks${empty?` at ${to} BPM`:Math.abs(ratio-1)>0.001?`, stretched from ${STEM.bpm} to ${to} BPM`:''}.`; stemSay(msg); toast(msg);
}
function stemWav(k){ const b=STEM.stems[k]; saveFile(`${stemShort()} - ${STEM_NAME[k]}.wav`.replace(/[^\p{L}\p{N} ._-]/gu,''),new Blob([wavBytes([b.getChannelData(0),b.getChannelData(1)],STEM_SR)],{type:'audio/wav'})).catch(e=>toast(e.message)); }
function stemToLab(k){ const [a,b]=stemSpan(); setSong(STEM.stems[k],`${stemShort()} (${STEM_NAME[k]})`,[a,Math.min(b,a+20,stemDur())]); $('#isStem').checked=true; labStatus('This is the split part. Pick the element, then Extract.'); $('#lab').scrollIntoView({behavior:'smooth',block:'start'}); }

/* ----- drawing ----- */
function stemUI(){
  const has=!!STEM.buf, sp=!!STEM.stems, busy=!!STEM.busy, last=store.get('stemsLast',null);
  $('#stMeta').textContent=has?`${STEM.name} · ${fmtT(stemDur())}`:'No song loaded'; $('#stSplit').hidden=sp||busy; $('#stSplit').disabled=!has; $('#stCancel').hidden=!busy; $('#stProg').hidden=!busy; $('#stUse').hidden=!sp; $('#stMain').hidden=!has;
  $('#stLast').hidden=!last||(sp&&STEM.name===last)||busy; $('#stLast').textContent='Open last split'+(last?`: ${String(last).slice(0,28)}`:''); $('#stNote').hidden=sp;
  $('#stLanes').innerHTML=(sp?STEM_KEYS:['song']).map(k=>`<div class="st-lane" data-lane="${k}"><div class="st-h">${sp?`<b>${STEM_NAME[k]}</b><div class="row"><button class="ib ms" type="button" data-stm="${k}" title="Turn this part off" aria-label="Mute ${STEM_NAME[k]}">M</button><button class="ib ms" type="button" data-sts="${k}" title="Hear only this part" aria-label="Solo ${STEM_NAME[k]}">S</button><input type="range" min="0" max="100" value="${STEM.mix[k].vol}" data-stv="${k}" aria-label="${STEM_NAME[k]} volume"></div>
    <div class="row"><button class="btn small" type="button" data-stadd="${k}" title="Put the marked bars of this part on a new track">+ Track</button><button class="lk" type="button" data-stlab="${k}" title="Make a playable instrument from this part">Sound Lab</button><button class="lk" type="button" data-stwav="${k}" title="Download the whole part as WAV">WAV</button></div>`:'<b>Full song</b>'}</div><div class="st-cv"><canvas aria-hidden="true"></canvas><i class="st-sel"></i><i class="st-ph"></i></div></div>`).join('');
  $('#stBpm').value=STEM.bpm; $('#stLen').value=String(STEM.n); stemMixUI(); stemPlayUI(); stemDraw();
}
function stemMixUI(){ STEM_KEYS.forEach(k=>{ const m=$(`[data-stm="${k}"]`), s=$(`[data-sts="${k}"]`); if(!m) return; const x=STEM.mix[k]; m.classList.toggle('on',x.mute); m.setAttribute('aria-pressed',x.mute); s.classList.toggle('on',x.solo); s.setAttribute('aria-pressed',x.solo); m.closest('.st-lane').classList.toggle('off',!stemHeard(k)); });
  if(STEM.stems){ const on=STEM_KEYS.filter(stemHeard); $('#stAddAll').textContent=on.length===4?'Add all four parts to Tracks':on.length?`Add ${on.map(k=>k==='other'?'the rest':STEM_NAME[k].toLowerCase()).join(' + ')} to Tracks`:'No part is on'; $('#stAddAll').disabled=!on.length; $('#stJoin').disabled=on.length<2; } }
function stemPlayUI(){ $('#stPlay').textContent=STEM.play?'■ Stop':'▶ Play'; $('#stLoop').setAttribute('aria-pressed',String(STEM.loop)); stemHead(); }
function stemHead(){ const t=stemNow(), x=stemDur()?t/stemDur()*100:0; document.querySelectorAll('.st-ph').forEach(e=>{ e.style.left=x+'%'; }); const s=fmtT(t)+' / '+fmtT(stemDur()); if($('#stTime').textContent!==s) $('#stTime').textContent=s; }
function stemSelUI(){ const [a,b]=stemSpan(), d=stemDur()||1; document.querySelectorAll('.st-sel').forEach(e=>{ e.style.left=a/d*100+'%'; e.style.width=Math.min(1-a/d,(b-a)/d)*100+'%'; e.hidden=!STEM.stems; }); $('#stSel').textContent=STEM.n>1?`Bars ${STEM.bar+1}–${STEM.bar+STEM.n}`:`Bar ${STEM.bar+1}`; $('#stLen').value=String(STEM.n); }
function stemDraw(){
  if(!STEM.buf) return; const d=stemDur(), bs=stemBarSec();
  document.querySelectorAll('.st-lane').forEach(el=>{ const k=el.dataset.lane, cv=$('canvas',el), pk=STEM.peaks[k]; if(!cv.clientWidth||!pk) return; const {g,w,h}=prepCanvas(cv);
    const px=bs/d*w, every=[1,2,4,8,16,32].find(x=>x*px>=26)||64; g.fillStyle=cssVar('--line'); for(let b=0,t=STEM.t0;t<d;b+=every,t+=every*bs) g.fillRect(Math.round(t/d*w),0,1,h);
    g.fillStyle=cssVar(k!=='song'&&!stemHeard(k)?'--t8':'--accent'); let mx=0.05; for(const o of Object.values(STEM.peaks)) for(const v of o) if(v>mx) mx=v;
    for(let x=0;x<w;x++){ const a=Math.floor(x/w*pk.length), b=Math.max(a+1,Math.floor((x+1)/w*pk.length)); let v=0; for(let i=a;i<b;i++) if(pk[i]>v) v=pk[i]; const y=Math.max(1,v/mx*(h-6)); g.fillRect(x,(h-y)/2,1,y); } });
  stemSelUI(); stemHead();
}
function stemMark(bar,n){ const last=stemLastBar(); if(n) STEM.n=n; while(STEM.n>1&&STEM.n>last+1) STEM.n/=2; STEM.bar=clamp(bar,0,Math.max(0,last+1-STEM.n)); stemSelUI(); if(STEM.play&&STEM.loop) stemPlay(); }
/* nudging the grid keeps playback going; it only moves where the bars are drawn and cut */
function stemGrid(dt){ const bs=stemBarSec(); STEM.t0=((STEM.t0+dt)%bs+bs)%bs; if(bs-STEM.t0<0.002) STEM.t0=0; stemMark(STEM.bar); stemDraw(); }

(function(){
  const dz=$('#stDrop'), first=fs=>{ if(fs&&fs[0]) stemLoad(fs[0],fs[0].name); };
  $('#stFile').addEventListener('change',e=>{ first(e.target.files); e.target.value=''; });
  ['dragenter','dragover'].forEach(t=>dz.addEventListener(t,e=>{ e.preventDefault(); dz.classList.add('over'); })); ['dragleave','drop'].forEach(t=>dz.addEventListener(t,e=>{ e.preventDefault(); dz.classList.remove('over'); })); dz.addEventListener('drop',e=>first(e.dataTransfer.files));
  $('#stDemo').onclick=async()=>{ if(STEM.busy) return; stemSay('Making the demo loop…'); stemLoad(await makeDemo(),'Demo loop'); };
  $('#stLast').onclick=stemReopen; $('#stSplit').onclick=stemSplit; $('#stCancel').onclick=()=>{ if(STEM.abort) STEM.abort.abort(); };
  $('#stPlay').onclick=()=>STEM.play?stemStop():stemPlay();
  $('#stLoop').onclick=()=>{ STEM.loop=!STEM.loop; if(STEM.play) stemPlay(stemNow()); stemPlayUI(); };
  $('#stBpm').addEventListener('change',e=>{ const b=+e.target.value; if(b>=40&&b<=240){ STEM.bpm=Math.round(b*100)/100; stemMark(STEM.bar); stemDraw(); } e.target.value=STEM.bpm; });
  $('#stHalf').onclick=()=>{ if(STEM.bpm/2>=40){ STEM.bpm/=2; $('#stBpm').value=STEM.bpm; stemMark(0); stemDraw(); } }; $('#stDouble').onclick=()=>{ if(STEM.bpm*2<=240){ STEM.bpm*=2; $('#stBpm').value=STEM.bpm; stemMark(0); stemDraw(); } };
  $('#stBeatL').onclick=()=>stemGrid(-stemBarSec()/8); $('#stBeatR').onclick=()=>stemGrid(stemBarSec()/8); $('#stBarHere').onclick=()=>stemGrid(stemNow()-STEM.t0);
  $('#stLen').addEventListener('change',e=>stemMark(STEM.bar,+e.target.value)); $('#stPrev').onclick=()=>stemMark(STEM.bar-STEM.n); $('#stNext').onclick=()=>stemMark(STEM.bar+STEM.n);
  $('#stAddAll').onclick=()=>stemToTracks(STEM_KEYS.filter(stemHeard),$('#stJoin').checked);
  const box=$('#stLanes'); let D=null;
  box.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const d=b.dataset;
    if(d.stm||d.sts){ const m=STEM.mix[d.stm||d.sts]; if(d.stm) m.mute=!m.mute; else m.solo=!m.solo; stemMixUI(); stemGains(); stemDraw(); } else if(d.stadd) stemToTracks([d.stadd]); else if(d.stlab) stemToLab(d.stlab); else if(d.stwav) stemWav(d.stwav); });
  box.addEventListener('input',e=>{ const k=e.target.dataset.stv; if(k){ STEM.mix[k].vol=+e.target.value; stemGains(); } });
  /* click = play from there; drag = mark bars */
  const tAt=e=>{ const r=D.el.getBoundingClientRect(); return clamp((e.clientX-r.left)/r.width,0,1)*stemDur(); }, barAt=t=>clamp(Math.floor((t-STEM.t0)/stemBarSec()),0,stemLastBar());
  box.addEventListener('pointerdown',e=>{ const el=e.target.closest('.st-cv'); if(!el||e.button) return; D={el,x:e.clientX,moved:false}; D.t=tAt(e); try{ el.setPointerCapture(e.pointerId); }catch(_){} });
  box.addEventListener('pointermove',e=>{ if(!D||!STEM.stems) return; if(Math.abs(e.clientX-D.x)>5) D.moved=true; if(!D.moved) return; const a=barAt(D.t), b=barAt(tAt(e)), lo=Math.min(a,b), len=Math.abs(a-b)+1, n=STEM_BARS.filter(x=>x<=len).pop(); STEM.n=n; STEM.bar=b<a?a-n+1:lo; stemSelUI(); });
  box.addEventListener('pointerup',e=>{ const d=D; if(!d) return; const t=tAt(e); D=null; if(d.moved&&STEM.stems){ stemMark(STEM.bar); } else { STEM.pos=t; if(STEM.play) stemPlay(t); else stemHead(); } }); box.addEventListener('pointercancel',()=>{ D=null; });
  let rs=0; new ResizeObserver(()=>{ clearTimeout(rs); rs=setTimeout(stemDraw,80); }).observe(box); new MutationObserver(stemDraw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  stemUI();
})();
