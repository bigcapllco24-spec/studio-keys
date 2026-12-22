/* ---------- DJ view (UX-27): two decks, a mixer and a crate ----------
   Each deck is one AudioWorklet that owns its samples, so play, loops, hot cues, scratching and beat sync are exact to the sample.
   Songs added to the crate stay in this browser (IndexedDB). Nothing is uploaded. */
const DJ_LOOPS=[1/32,1/16,1/8,1/4,1/2,1,2,4,8,16,32,64], DJ_ROLL=[1/16,1/8,1/4,1/2,1,2,4,8], DJ_JUMP=[-32,-16,-4,-1,1,4,16,32], djFrac=n=>n<1?'1/'+Math.round(1/n):String(n);
const DJ_MODES=[['cue','Cues'],['stem','Stems'],['roll','Roll'],['jump','Jump'],['grid','Grid']], DJ_BEATS=[1/4,1/2,3/4,1,2], djBeatTxt=b=>b===0.75?'3/4':djFrac(b);

/* ----- the player. Its source text is what runs in the audio thread, so it uses nothing from outside ----- */
function djProcessorMain(){
  class DeckProc extends AudioWorkletProcessor{
    constructor(){ super(); this.st=null; this.pos=0; this.on=false; this.amp=0; this.rate=1; this.bend=1; this.loop=null; this.key=false; this.hold=false; this.tgt=0; this.v=0; this.q=0; this.tick=0; this.xo=0; this.xn=0; this.gr=false; this.gi=0; this.ga=0; this.gb=0; this.a=0; this.b=0; this.pf=1; this.gs=1; this.gp=1; this.slip=null; this.keep=null; this.se=false; this.e=[0,0,0,0]; this.sa=0; this.sb=0; this.gate=0; this.gn=2; this.gv=1; this.bt=0; this.b0=0;
      this.H=1024; this.w=new Float32Array(this.H); for(let i=0;i<this.H;i++) this.w[i]=0.5-0.5*Math.cos(Math.PI*(i+0.5)/this.H);
      this.port.onmessage=e=>this.msg(e.data); }
    msg(d){ if(d.q) this.q=d.q;
      if(d.t==='load'){ this.st=d.st; this.len=d.st[0].l.length; this.step=d.sr/sampleRate; this.g=d.st.map(s=>s.g); this.gt=this.g.slice(); this.pos=0; this.on=false; this.amp=0; this.loop=null; this.hold=false; this.gr=false; this.xn=0; this.v=0; this.slip=null; this.keep=null; this.se=false; this.e.fill(0); }
      else if(!this.st) return;
      else if(d.t==='play'){ const tv=this.rate*this.bend*this.step; if(d.p!=null) this.jump(d.p*this.sr()+(d.f!=null?(currentFrame-d.f)*tv:0)); this.on=true; if(!this.hold){ this.v=tv; this.spin=false; } }
      else if(d.t==='pause'){ this.on=false; if(d.p!=null) this.back=d.p*this.sr(); }
      else if(d.t==='seek') this.jump(d.p*this.sr()+(d.f!=null&&this.on?(currentFrame-d.f)*this.rate*this.bend*this.step:0));
      else if(d.t==='rate') this.rate=d.v; else if(d.t==='bend') this.bend=d.v; else if(d.t==='key') this.key=d.v; else if(d.t==='pitch') this.pf=d.v; else if(d.t==='grid'){ this.bt=d.b; this.b0=d.t0; } else if(d.t==='gate'){ this.gate=d.v; this.gn=d.n; }
      else if(d.t==='send'){ this.e=d.v; this.se=d.v.some(x=>x>0); }
      else if(d.t==='swap'){ /* the same song, now in parts: carry on from the same moment */ const k=d.sr/this.sr(); this.st=d.st; this.len=d.st[0].l.length; this.step=d.sr/sampleRate; this.g=d.st.map(x=>x.g); this.gt=this.g.slice(); this.pos=Math.min(this.pos*k,this.len-3); this.tgt*=k; if(this.slip!=null) this.slip*=k; if(this.back!=null) this.back*=k; for(const l of [this.loop,this.keep]) if(l){ l[0]*=k; l[1]*=k; } this.xn=0; if(this.gr) this.grain(this.pos); }
      else if(d.t==='roll'){ if(this.slip==null){ this.slip=this.pos; this.keep=this.loop; } this.loop=[d.v[0]*this.sr(),d.v[1]*this.sr()]; }
      else if(d.t==='unroll'){ if(this.slip!=null){ const p=this.slip; this.slip=null; this.loop=this.keep; this.keep=null; this.jump(p); } }
      else if(d.t==='loop'){ this.loop=d.v?[d.v[0]*this.sr(),d.v[1]*this.sr()]:null; }
      else if(d.t==='stem') this.gt[d.i]=d.v;
      else if(d.t==='hold'){ this.hold=true; this.tgt=this.pos; } else if(d.t==='drag') this.tgt=Math.max(0,Math.min(this.len-2,this.tgt+d.v*this.sr())); else if(d.t==='drop'){ this.hold=false; this.spin=true; } }
    sr(){ return this.step*sampleRate; }
    jump(p){ this.back=null; p=Math.max(0,Math.min(this.len-2,p)); if(this.amp>0.001){ this.xo=this.gr?this.gb+this.gi*this.step*this.gs:this.pos; this.xn=192; } this.pos=p; if(this.gr) this.grain(p); }
    grain(p){ this.gs=this.gp=this.speed(); this.ga=p-this.H*this.step*this.gs; this.gb=p; this.gi=0; }
    speed(){ return (this.key?1:this.rate*this.bend)*this.pf; } /* how fast the sound itself plays, which sets its pitch */
    read(p){ /* four-point interpolation over every part */
      const i=Math.floor(p), f=p-i; let L=0, R=0, U=0, V=0; if(i<1||i>this.len-3){ this.a=0; this.b=0; this.sa=0; this.sb=0; return; }
      for(let s=0;s<this.st.length;s++){ const S=this.st[s], g=this.g[s]*S.k, q=this.se?this.e[s]*S.k:0; if(g<1e-7&&q<1e-7) continue;
        for(let c=0;c<2;c++){ const x=c?S.r:S.l, m=x[i-1], z=x[i], o=x[i+1], t=x[i+2], c1=(o-m)*0.5, c2=m-2.5*z+2*o-0.5*t, c3=0.5*(t-m)+1.5*(z-o), v=((c3*f+c2)*f+c1)*f+z; if(c){ R+=v*g; V+=v*q; } else { L+=v*g; U+=v*q; } } }
      this.a=L; this.b=R; this.sa=U; this.sb=V; }
    near(i){ let v=0; for(let s=0;s<this.st.length;s++){ const S=this.st[s]; v+=(S.l[i]+S.r[i])*S.k*this.g[s]; } return v; }
    /* key lock: play overlapping slices at normal speed while the position moves at the deck's speed; each slice starts where it best continues the last one */
    next(){ const st=this.step, want=Math.round(this.gb+this.H*st*this.gs), p=Math.round(this.pos); this.ga=this.gb; this.gp=this.gs; this.gs=this.speed(); let bi=0;
      if(p>700&&p<this.len-2000&&want>0&&want<this.len-1200){ let bs=-1e9; const K=[]; let ke=1e-6; for(let i=0;i<512;i+=8){ const x=this.near(want+i); K.push(x); ke+=x*x; }
        for(let d=-400;d<=400;d+=5){ let s=0, e=1e-6; for(let i=0,q=0;i<512;i+=8,q++){ const x=this.near(p+d+i); s+=x*K[q]; e+=x*x; } s=s/Math.sqrt(e*ke)-0.7*Math.abs(d)/400; /* staying on time counts as much as a smooth join, or hits drift 15 ms off the beat */ if(s>bs){ bs=s; bi=d; } } }
      this.gb=p+bi; this.gi=0; }
    process(_,outs){ const L=outs[0][0], R=outs[0][1]||L, n=L.length, X=outs[1]&&outs[1][0], Y=outs[1]&&outs[1][1]; if(!this.st) return true;
      const target=this.rate*this.bend*this.step, slide=1-Math.exp(-1/(0.006*sampleRate));
      const lock=!this.hold&&this.on&&Math.abs(this.rate*this.bend-this.speed())>0.0015&&Math.abs(this.v-target)<0.02*this.step;
      if(lock&&!this.gr){ this.gr=true; this.grain(this.pos); } else if(!lock&&this.gr){ this.xo=this.gb+this.gi*this.step*this.gs; this.xn=192; this.gr=false; }
      for(let i=0;i<n;i++){
        for(let s=0;s<this.g.length;s++) this.g[s]+=(this.gt[s]-this.g[s])*0.004;
        const goal=this.hold?Math.max(-12,Math.min(12,(this.tgt-this.pos)/(0.012*sampleRate))):this.on||this.amp>0.002?target:0;
        if(this.hold) this.v+=(goal-this.v)*slide; else if(!this.spin||Math.abs(this.v-goal)<0.02){ this.v=goal; this.spin=false; } else this.v+=(goal-this.v)*slide*0.4; /* a released record spins back up; everything else is instant, so decks never drift */
        const A=this.on||this.hold?1:0; this.amp+=(A-this.amp)*0.012; if(!A&&this.amp<0.002){ this.amp=0; if(this.back!=null){ this.pos=this.back; this.back=null; } L[i]=0; if(R!==L) R[i]=0; continue; }
        let l, r;
        if(this.gr){ if(this.gi>=this.H) this.next(); const w=this.w[this.gi]; this.read(this.ga+(this.H+this.gi)*this.step*this.gp); l=this.a*(1-w); r=this.b*(1-w); this.read(this.gb+this.gi*this.step*this.gs); l+=this.a*w; r+=this.b*w; this.gi++; }
        else { this.read(this.pos); l=this.a; r=this.b; if(this.hold){ const q=Math.min(1,Math.abs(this.v)*8); l*=q; r*=q; } }
        if(this.se&&X){ X[i]=this.sa*this.amp; if(Y) Y[i]=this.sb*this.amp; }
        if(this.xn>0){ const w=this.xn/192; this.read(this.xo); l=l*(1-w)+this.a*w; r=r*(1-w)+this.b*w; this.xo+=target; this.xn--; }
        if(this.gate>0&&this.bt>0){ const u=(this.pos/this.sr()-this.b0)/this.bt*this.gn; this.gv+=((u-Math.floor(u)<0.5?1:1-this.gate)-this.gv)*0.012; } else if(this.gv<1) this.gv+=(1-this.gv)*0.012;
        const A2=this.amp*this.gv; L[i]=l*A2; if(R!==L) R[i]=r*A2;
        if(this.slip!=null) this.slip+=target;
        this.pos+=this.v; if(this.loop&&!this.hold&&this.pos>=this.loop[1]&&this.v>0){ const z=this.loop[1]-this.loop[0]; this.jump(this.pos-z*Math.ceil((this.pos-this.loop[1]+1e-6)/z)); }
        if(this.pos<0){ this.pos=0; this.v=0; } else if(this.pos>=this.len-2){ this.pos=this.len-2; if(this.on&&!this.hold){ this.on=false; this.port.postMessage({end:true}); } } }
      if(++this.tick%6===0) this.port.postMessage({s:this.slip!=null,p:this.pos/this.sr(),f:currentFrame+n,v:this.v/this.step,q:this.q});
      return true; }
  }
  registerProcessor('sk-deck',DeckProc);
}

/* ----- state ----- */
const djDeck=id=>({id,meta:null,dur:0,bpm:0,t0:0,tempo:1,range:0.08,on:false,p:0,f:0,v:0,q:0,cue:0,key:true,sync:false,loop:null,loopN:4,hot:[],stems:null,node:null,peaks:null,busy:false,vol:85,trim:50,hi:50,mid:50,lo:50,flt:50,preview:false,mode:'cue',semi:0,pfl:false,split:null,fx:[{type:'echo',on:false,amt:50,beat:0.75},{type:'reverb',on:false,amt:40,beat:1}],inAt:null});
const DJ={open:false,ready:null,d:{A:djDeck('A'),B:djDeck('B')},x:50,master:80,quant:true,auto:store.get('djAutoStems',false),phones:store.get('djPhones',null),crate:store.get('djCrate',[]),zoom:6,rec:null,raf:0,why:''};
const djOther=d=>DJ.d[d.id==='A'?'B':'A'], djSay=t=>{ $('#djStatus').textContent=t; }, djBeat=d=>60/d.bpm, djEff=d=>d.bpm*d.tempo;
const djSaveCrate=()=>store.set('djCrate',DJ.crate);
const djNow=d=>{ if(!d.meta) return 0; let p=d.p; if(A.ctx&&(d.on||d.v)){ p+=(A.ctx.currentTime*A.ctx.sampleRate-d.f)/A.ctx.sampleRate*(d.v||0); const lp=d.rl||d.loop; if(lp&&p>=lp[1]&&d.p<lp[1]) p=lp[0]+(p-lp[0])%(lp[1]-lp[0]); } return clamp(p,0,d.dur); };
const djSend=(d,m,o)=>{ if(d.node){ if(m.t==='seek'||m.t==='play'||m.t==='pause'||m.t==='load') m.q=++d.q; d.node.port.postMessage(m,o||[]); } };
const djMark=(d,p,v)=>{ d.p=p; d.f=A.ctx.currentTime*A.ctx.sampleRate; d.v=v; };

/* a page opened as a local file can't load worklets from blob: addresses, only from data: ones */
const djModule=()=>{ const t='('+djProcessorMain.toString()+')()'; return location.protocol==='file:'?'data:text/javascript;charset=utf-8,'+encodeURIComponent(t):URL.createObjectURL(new Blob([t],{type:'text/javascript'})); };
async function djAudio(){
  const c=ensureAudio(); if(!c) return false; if(DJ.ready) return DJ.ready;
  return DJ.ready=(async()=>{ if(!c.audioWorklet) throw new Error('This browser can’t run the decks. Use a current Chrome, Edge, Firefox or Safari on an https page.');
    await c.audioWorklet.addModule(djModule());
    DJ.out=c.createGain(); DJ.cueOut=c.createGain(); DJ.out.connect(A.comp); /* into the studio's limiter, past the glue compressor and the studio's own volume */
    for(const d of Object.values(DJ.d)){ const n=d.node=new AudioWorkletNode(c,'sk-deck',{numberOfInputs:0,numberOfOutputs:2,outputChannelCount:[2,2]}), bq=(t,f,q)=>{ const b=c.createBiquadFilter(); b.type=t; b.frequency.value=f; if(q) b.Q.value=q; return b; }, G=v=>{ const g=c.createGain(); g.gain.value=v; return g; };
      const N=d.n={trim:G(1),lo:bq('lowshelf',220),mid:bq('peaking',1000,0.6),hi:bq('highshelf',3500),lp:bq('lowpass',20000,0.9),hp:bq('highpass',10,0.9),an:c.createAnalyser(),vol:G(0),x:G(1),pfl:G(0),sd:c.createDelay(2),sf:G(0.6)};
      N.an.fftSize=1024; const F=[0,1].map(()=>({in:G(1),out:G(1)})); N.fx=F; n.connect(N.trim).connect(N.lo).connect(N.mid).connect(N.hi).connect(N.lp).connect(N.hp).connect(F[0].in); F[0].out.connect(F[1].in); F[1].out.connect(N.vol).connect(N.x).connect(DJ.out); N.hp.connect(N.an); N.hp.connect(N.pfl).connect(DJ.cueOut);
      n.connect(N.sd,1); N.sd.connect(N.sf).connect(N.sd); N.sd.connect(N.vol); /* parts sent here ring out as an echo */ d.fx.forEach((_,i)=>djFxBuild(d,i));
      n.port.onmessage=e=>{ const m=e.data; if(m.end){ d.on=false; d.v=0; d.p=d.dur; djDeckUI(d); return; } if(m.q<d.q) return; d.p=m.p; d.f=m.f; d.v=m.v; }; djMix(d); }
    djMix(); return true; })().catch(e=>{ DJ.ready=null; djSay(e.message); return false; });
}
function djMix(d){ if(!A.ctx||!DJ.out) return; const t=A.ctx.currentTime, S=(p,v,k=0.015)=>p.setTargetAtTime(v,t,k);
  if(!d){ const x=DJ.x/100; S(DJ.d.A.n.x.gain,x<=0.5?1:Math.cos((x-0.5)*Math.PI)); S(DJ.d.B.n.x.gain,x>=0.5?1:Math.sin(x*Math.PI)); S(DJ.out.gain,Math.pow(DJ.master/100,2)*1.25); return; }
  const N=d.n; if(!N) return; const eq=v=>v>=50?(v-50)/50*8:v<=1?-60:-(1-v/50)*(1-v/50)*34;
  S(N.trim.gain,Math.pow(10,(d.trim-50)/50*12/20)); S(N.lo.gain,eq(d.lo)); S(N.mid.gain,Math.max(-40,eq(d.mid))); S(N.hi.gain,eq(d.hi)); S(N.vol.gain,Math.pow(d.vol/100,1.6));
  const f=(d.flt-50)/50, k=Math.abs(f)<0.04?0:f; S(N.lp.frequency,k<0?20000*Math.pow(90/20000,-k):20000); S(N.hp.frequency,k>0?10*Math.pow(900,k):10); S(N.pfl.gain,d.pfl?1:0); if(d.bpm) S(N.sd.delayTime,Math.min(1.9,0.75*60/djEff(d)),0.05); d.fx.forEach((_,i)=>djFxSet(d,i)); }

/* ----- effects: two slots a deck, in the channel after the filter. Echo and reverb keep ringing when they're switched off ----- */
const DJ_FX={echo:['Echo',1],reverb:['Reverb',0],flanger:['Flanger',0],phaser:['Phaser',0],gate:['Beat gate',1],crush:['Crush',0]};
function djFxBuild(d,i){ const c=A.ctx, S=d.n.fx[i], x=d.fx[i], G=v=>{ const g=c.createGain(); g.gain.value=v; return g; }; try{ S.in.disconnect(); }catch(e){} (S.stop||[]).forEach(o=>{ try{ o.stop(); }catch(e){} }); if(S.wet) S.wet.disconnect(); S.stop=[]; S.dry=G(1); S.send=G(0); S.wet=G(0); S.in.connect(S.dry).connect(S.out); S.in.connect(S.send); S.wet.connect(S.out); const lfo=(f,a,p)=>{ const o=c.createOscillator(), g=G(a); o.frequency.value=f; o.connect(g).connect(p); o.start(); S.stop.push(o); return [o,g]; };
  if(x.type==='echo'){ S.dl=c.createDelay(2); S.fb=G(0.4); const h=c.createBiquadFilter(); h.type='highpass'; h.frequency.value=220; S.send.connect(S.dl).connect(h).connect(S.wet); h.connect(S.fb).connect(S.dl); }
  else if(x.type==='reverb'){ const v=c.createConvolver(); v.buffer=DJ.ir||(DJ.ir=makeImpulse(c,2.8,2.6)); const h=c.createBiquadFilter(); h.type='highpass'; h.frequency.value=180; S.send.connect(h).connect(v).connect(S.wet); }
  else if(x.type==='flanger'){ const dl=c.createDelay(0.05); dl.delayTime.value=0.0045; S.fb=G(0.5); S.send.connect(dl).connect(S.wet); dl.connect(S.fb).connect(dl); S.lfo=lfo(0.2,0.0035,dl.delayTime); }
  else if(x.type==='phaser'){ let p=S.send; const [o,g]=lfo(0.25,900,c.createGain().gain); for(let k=0;k<6;k++){ const b=c.createBiquadFilter(); b.type='allpass'; b.frequency.value=1100; b.Q.value=0.6; g.connect(b.frequency); p.connect(b); p=b; } p.connect(S.wet); S.lfo=[o,g]; }
  else if(x.type==='crush'){ S.sh=c.createWaveShaper(); S.send.connect(S.sh).connect(S.wet); }
  djFxSet(d,i); }
function djFxSet(d,i){ const S=d.n&&d.n.fx&&d.n.fx[i], x=d.fx[i]; if(!S||!S.dry) return; const t=A.ctx.currentTime, P=(p,v,k=0.02)=>p.setTargetAtTime(v,t,k), a=x.amt/100, on=x.on, b=d.bpm?60/djEff(d):0.5; let dry=1, send=on?1:0, wet=0;
  if(x.type==='echo'){ wet=0.25+a*0.75; P(S.fb.gain,0.25+a*0.55); P(S.dl.delayTime,Math.min(1.95,x.beat*b),0.05); } else if(x.type==='reverb'){ wet=a*2.2; dry=on?1-a*0.35:1; } else if(x.type==='flanger'){ wet=on?0.3+a*0.7:0; P(S.fb.gain,0.2+a*0.65); } else if(x.type==='phaser'){ wet=on?0.4+a*0.6:0; dry=on?1-a*0.3:1; } else if(x.type==='crush'){ dry=on?0:1; wet=on?1:0; const q=Math.round(a*20); if(S.q!==q){ S.q=q; const n=2048, c=new Float32Array(n), st=Math.pow(2,7.5-a*5.2); for(let k=0;k<n;k++){ const v=k/(n-1)*2-1; c[k]=Math.round(v*st)/st; } S.sh.curve=c; } }
  P(S.dry.gain,dry); P(S.send.gain,send); P(S.wet.gain,wet); const g=d.fx.find(y=>y.type==='gate'&&y.on); djSend(d,{t:'gate',v:g?0.25+g.amt/100*0.75:0,n:g?1/g.beat/2:2}); }

/* ----- keys ----- */
const djKeyEff=d=>d.meta&&d.meta.key!=null?mod(d.meta.key%12+d.semi,12)+(d.meta.key>11?12:0):null;
function djSemi(d,v){ if(!d.meta) return; d.semi=clamp(v,-12,12); djSend(d,{t:'pitch',v:Math.pow(2,d.semi/12)}); djDeckUI(d); libDraw(); }
function djKeyMatch(d){ const o=djOther(d); if(!d.meta||!o.meta){ djSay('Load a song on both decks to match their keys.'); return; } const a=djKeyEff(o), k=d.meta.key; if(a==null||k==null){ djSay('The key of one of these songs isn’t known yet.'); return; } let best=null; for(let i=0;i<=6&&best==null;i++) for(const v of i?[i,-i]:[0]) if(djKeyFits(a,mod(k%12+v,12)+(k>11?12:0))){ best=v; break; } djSemi(d,best||0); djSay(best?`Deck ${d.id} moved ${best>0?'up':'down'} ${Math.abs(best)} semitone${Math.abs(best)>1?'s':''} to ${djKeyName(djKeyEff(d))}, which fits ${djKeyName(a)}.`:`${djKeyName(k)} already fits ${djKeyName(a)}.`); }

/* ----- headphones: hear a deck before the crowd does, on another output ----- */
async function djPhones(id){ if(!await djAudio()) return; try{ if(!DJ.hpEl){ DJ.hpEl=new Audio(); const m=A.ctx.createMediaStreamDestination(); DJ.cueOut.connect(m); DJ.hpEl.srcObject=m.stream; } if(!DJ.hpEl.setSinkId) throw new Error('This browser can’t send sound to a second output. Use Chrome or Edge.'); if(id) await DJ.hpEl.setSinkId(id); await DJ.hpEl.play(); DJ.phones=id; store.set('djPhones',id); djSay('Headphones are ready. Press the headphone button on a channel to listen to it there.'); return true; }catch(e){ djSay(e.name==='NotFoundError'?'That output isn’t connected any more. Choose another.':e.message); DJ.phones=null; store.set('djPhones',null); return false; } }
async function djPhonesList(){ const s=$('#djHp'); try{ let L=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='audiooutput'); if(!L.some(x=>x.label)){ djSay('Your browser asks for the microphone only so it can show the names of your speakers and headphones. Nothing is recorded.'); const m=await navigator.mediaDevices.getUserMedia({audio:true}); m.getTracks().forEach(t=>t.stop()); L=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='audiooutput'); } s.innerHTML='<option value="">Off</option>'+L.filter(x=>x.deviceId&&x.deviceId!=='communications').map(x=>`<option value="${esc(x.deviceId)}">${esc(x.label||'Output')}</option>`).join(''); s.value=DJ.phones||''; if(L.length<2) djSay('Only one output found. Plug in headphones or a second sound card, then try again.'); return L.length; }catch(e){ djSay('Without that permission the browser hides your outputs, so headphones can’t be chosen.'); return 0; } }
async function djPfl(d){ if(!d.pfl&&!DJ.phones){ if(!await djPhonesList()) return; $('#djHp').focus(); djSay('Choose your headphones in the menu at the top, then press the headphone button again.'); return; } if(!d.pfl&&(!DJ.hpEl||DJ.hpEl.paused)&&!await djPhones(DJ.phones)) return; d.pfl=!d.pfl; djMix(d); djDeckUI(d); }

/* ----- stems on a deck ----- */
const djStemRec=(rec)=>STEM_KEYS.map(k=>({l:rec.d[k][0].slice(),r:rec.d[k][1].slice(),k:1/16384,g:1}));
function djSwap(d,rec){ const st=djStemRec(rec); d.stems=[1,1,1,1]; djSend(d,{t:'swap',st,sr:rec.sr},st.flatMap(s=>[s.l.buffer,s.r.buffer])); djDeckUI(d); libDraw(); }
async function djSplit(d){ const m=d.meta; if(!m||d.stems||d.split) return; const ab=new AbortController(), S=d.split={ab,t:'Starting…',p:0}, here=()=>d.meta===m; djDeckUI(d);
  const prog=(t,p)=>{ S.t=t; S.p=p; if(here()&&d.split===S){ const e=djQ(d,'.dj-sp span'), b=djQ(d,'.dj-sp i'); if(e) e.textContent=t; if(b) b.style.width=(p*100).toFixed(1)+'%'; } };
  try{ if(d.dur>STEM_MAX) throw new Error(`songs over ${STEM_MAX/60} minutes can’t be split`); const b=await new OfflineAudioContext(2,1,STEM_SR).decodeAudioData(await (await djBlob(m)).arrayBuffer()), l=b.getChannelData(0).slice(), q=(b.numberOfChannels>1?b.getChannelData(1):l).slice(); const x=await stemRun(l,q,prog,ab.signal), rec={sr:STEM_SR,d:{}}; for(const k of STEM_KEYS){ rec.d[k]=x.stems[k].map(stemTo16); await yieldMain(); }
    d.split=null; if(here()){ djSwap(d,rec); djSay(`${m.t||m.name} is split. Turn its parts on and off with the Stems pads.`); } await stemCachePut(m.id,rec); libDraw(); }
  catch(e){ if(e.name!=='AbortError'){ console.error(e); djSay('Splitting didn’t work: '+e.message+'.'); } } finally{ if(d.split===S) d.split=null; djDeckUI(d); } }
function djStemSet(d,v){ d.stems=v; v.forEach((x,i)=>djSend(d,{t:'stem',i,v:x})); djDeckUI(d); }
/* cut parts but let their last beat ring out */
function djStemOut(d,ix){ const s=[0,1,2,3].map(i=>ix.includes(i)&&d.stems[i]?0.9:0); if(!s.some(Boolean)){ const v=d.stems.slice(); ix.forEach(i=>{ v[i]=1; }); djStemSet(d,v); return; } djSend(d,{t:'send',v:s}); const m=d.meta; djStemSet(d,d.stems.map((x,i)=>ix.includes(i)?0:x)); setTimeout(()=>{ if(d.meta===m) djSend(d,{t:'send',v:[0,0,0,0]}); },Math.min(900,60000/djEff(d))); }

/* ----- the crate ----- */
async function djAdd(blob,name,known){
  djSay(`Reading ${name}…`); await nextFrame();
  let b; try{ b=blob instanceof AudioBuffer?blob:await new OfflineAudioContext(2,1,STEM_SR).decodeAudioData(await blob.arrayBuffer()); }catch(e){ djSay(`${name} couldn’t be opened. Try MP3, WAV, FLAC, OGG or M4A.`); return null; }
  if(b.duration<2||b.duration>1200){ djSay(b.duration<2?`${name} is too short.`:`${name} is longer than 20 minutes.`); return null; }
  djSay(`Finding the beat in ${name}…`); await nextFrame();
  const l=b.getChannelData(0), r=b.numberOfChannels>1?b.getChannelData(1):l, t=known||stemTempo([l,r],b.sampleRate), id='dj'+Date.now().toString(36)+Math.floor(Math.random()*1e4);
  const m={id,name:name.replace(/\.[a-z0-9]{2,5}$/i,'').slice(0,70),dur:b.duration,bpm:t?t.bpm:120,t0:t?t.t0:0,cue:null,hot:[],stems:false,sure:!!t,key:null}; if(blob instanceof Blob&&!(blob instanceof AudioBuffer)){ const T=await djTags(blob.name?blob:new File([blob],name)); if(T.a){ m.a=T.a; m.name=T.t.slice(0,70); } }
  try{ await IDB.put('dj:'+id,blob instanceof AudioBuffer?new Blob([wavBytes([l,r],b.sampleRate)],{type:'audio/wav'}):new Blob([blob],{type:blob.type}),'audio'); }catch(e){ djSay('This browser is out of space for more songs. Delete some from the crate.'); return null; }
  DJ.crate.push(m); djSaveCrate(); djCrateUI(); libAnalyse(l.slice(),b.sampleRate,{key:1}).then(a=>{ if(a.key!=null){ m.key=a.key; djSaveCrate(); libDraw(); Object.values(DJ.d).forEach(d=>{ if(d.meta===m) djDeckUI(d); }); } }); djSay(t?`Added ${m.name} · ${m.bpm} BPM`:`Added ${m.name}. No clear beat, so set the tempo by tapping.`); return m;
}
async function djAddFiles(fs,deck){ let first=null; if(fs.length>1) LIB.sel='crate'; for(const f of fs){ if(!/^audio\/|^$/.test(f.type)&&!/\.(mp3|wav|flac|ogg|m4a|aac|opus|webm)$/i.test(f.name)) continue; const m=await djAdd(f,f.name); if(m&&!first) first=m; } if(first&&deck) djLoad(DJ.d[deck],first.id); }
/* what's on the Tracks screen as a song for the decks: the whole song in Song mode, else the loop repeated for about two minutes */
async function djAddProject(){
  const tr=PROJ.tracks.filter(trackAudible); if(!tr.length){ djSay('Your studio song is empty. Make something first, or add files.'); return; }
  if(!ensureAudio()) return; const bpm=CTRL.bpm, s=60/bpm; let L, R; djSay('Rendering your song…'); await nextFrame();
  if(songOn()){ const E=songBeats(), N=Math.round(E*s*44100); L=new Float32Array(N); R=new Float32Array(N); for(let a=0;a<E;a+=64){ const z=Math.min(E,a+64), [l,r]=await renderSongSpan(tr,bpm,a,z,{context:PROJ.tracks}), o=Math.round(a*s*44100); L.set(l.subarray(0,N-o),o); R.set(r.subarray(0,N-o),o); djSay(`Rendering your song… ${Math.round(z/E*100)}%`); await yieldMain(); } }
  else { const [l,r]=await renderAudio(tr,bpm,PROJ.bars*4), k=Math.max(1,Math.round(120/(PROJ.bars*4*s))); L=new Float32Array(l.length*k); R=new Float32Array(L.length); for(let i=0;i<k;i++){ L.set(l,i*l.length); R.set(r,i*l.length); } }
  await djAdd(stemBuf2(L,R,44100),PROJ.name||'My song',{bpm,t0:0});
}
async function djAddStems(){
  if(!STEM.stems){ toast('Split a song first.'); return; } const id='dj'+Date.now().toString(36), rec={sr:STEM_SR,d:{}};
  for(const k of STEM_KEYS){ rec.d[k]=[0,1].map(c=>stemTo16(STEM.stems[k].getChannelData(c))); await yieldMain(); }
  try{ await IDB.put('dj:'+id,rec,'audio'); }catch(e){ toast('This browser is out of space for that.'); return; }
  DJ.crate.push({id,name:stemShort(),dur:stemDur(),bpm:STEM.bpm,t0:STEM.t0,cue:null,hot:[],stems:true,sure:true}); djSaveCrate(); djCrateUI(); djOpen(true); djSay(`Added ${stemShort()} with its four parts. Load it on a deck to switch parts on and off.`);
}
function djDrop(id){ const i=DJ.crate.findIndex(x=>x.id===id); if(i<0) return; if(Object.values(DJ.d).some(d=>d.meta&&d.meta.id===id)){ djSay('That song is on a deck. Load another one there first.'); return; } const [m]=DJ.crate.splice(i,1); IDB.del('dj:'+id,'audio').catch(()=>{}); djSaveCrate(); djCrateUI(); djSay(`Removed ${m.name}.`); }

/* ----- loading a deck ----- */
async function djBlob(m){ if(m.kind==='file') return libFile(m); const r=await IDB.get('dj:'+m.id,'audio'); if(!r) throw new Error('its audio is no longer in this browser. Add the file again'); return r; }
const djSaveMeta=m=>m&&m.kind==='file'?libSave():djSaveCrate();
async function djLoad(d,id){
  const m=libItem(id); if(!m||d.busy) return; if(d.on){ djSay(`Deck ${d.id} is playing. Pause it before loading another song.`); return; } if(m.name==null) m.name=m.t; const nm=m.t||m.name;
  if(m.kind==='file'&&!m.file&&m.root&&!m.root.ok&&!await libConnect(m.root)) return; /* needs the click, so it comes first */
  if(!await djAudio()) return; d.busy=true; if(d.split){ d.split.ab.abort(); d.split=null; } $('#djDeck'+d.id).classList.add('loading'); djSay(`Loading ${nm} on deck ${d.id}…`);
  try{ let st, sr, mono, tags=null; const cached=m.stems?await IDB.get('dj:'+id,'audio'):await stemCacheGet(id);
    if(m.stems&&!cached) throw new Error('its audio is no longer in this browser. Add it again');
    if(cached){ sr=cached.sr; st=djStemRec(cached); const n=st[0].l.length; mono=new Float32Array(n); for(const s of st){ const a=s.l, b=s.r, k=s.k*0.5; for(let i=0;i<n;i++) mono[i]+=(a[i]+b[i])*k; } if(!m.stems) tags=djBlob(m).then(f=>djTags(f.name?f:new File([f],nm),true)); }
    else { const f=await djBlob(m); tags=djTags(f.name?f:new File([f],nm),true); const b=await new OfflineAudioContext(2,1,A.ctx.sampleRate).decodeAudioData(await f.arrayBuffer()); sr=b.sampleRate; const l=b.getChannelData(0).slice(), r=b.numberOfChannels>1?b.getChannelData(1).slice():l.slice(); st=[{l,r,k:1,g:1}]; mono=libMono(b); }
    const want={peaks:1,beat:m.bpm===undefined,key:m.key===undefined||(m.kind==='crate'&&m.key==null)}, dur=mono.length/sr, known=m.bpm>0;
    Object.assign(d,{meta:m,dur,bpm:m.bpm||120,t0:m.t0||0,cue:m.cue!=null?m.cue:m.t0||0,hot:(m.hot||[]).slice(),loop:null,inAt:null,on:false,stems:cached?[1,1,1,1]:null,tempo:1,semi:0,sync:false,preview:false,peaks:null,over:null}); if(d.art){ URL.revokeObjectURL(d.art); d.art=null; } if(tags) tags.then(T=>djArt(d,m,T.art)).catch(()=>{});
    djSend(d,{t:'load',st,sr},st.flatMap(s=>[s.l.buffer,s.r.buffer])); djSend(d,{t:'rate',v:1}); djSend(d,{t:'bend',v:1}); djSend(d,{t:'pitch',v:1}); djSend(d,{t:'key',v:d.key}); djGridSend(d); djSend(d,{t:'seek',p:d.cue}); djMark(d,d.cue,0); djMix(d); djDeckUI(d);
    /* playable from here; the wave, and a tempo or key that isn't known yet, follow a moment later */
    libAnalyse(mono,sr,want).then(a=>{ if(a.peaks&&d.meta===m){ d.peaks=a.peaks; d.over=null; } if(want.beat&&a.beat){ m.bpm=a.beat.bpm; m.t0=a.beat.t0; } else if(want.beat) m.bpm=0; if(want.key) m.key=a.key==null?null:a.key; if(!m.dur) m.dur=dur; djSaveMeta(m);
      if(d.meta===m){ if(want.beat&&a.beat){ const same=!d.on&&d.cue===0; d.bpm=m.bpm; d.t0=m.t0; djGridSend(d); if(same){ d.cue=d.t0; djSeek(d,d.cue); } } if((known||m.bpm)&&djOther(d).on&&!d.on) djSync(d,true); djDeckUI(d); djSay(m.bpm?`${nm} is on deck ${d.id}.`:`${nm} is on deck ${d.id}. No clear beat found: tap the tempo in Grid.`); if(DJ.auto&&!d.stems) djSplit(d); } libDraw(); });
  }catch(e){ console.error(e); djSay(e.name==='NotAllowedError'?'The browser needs permission for that folder again. Press Reconnect next to it.':e.name==='NotFoundError'?`${nm} isn’t in that folder any more.`:/decod/i.test(e.message)||e.name==='EncodingError'?`${nm} is in a format this browser can’t play.`:`${nm} couldn’t be loaded: ${e.message}.`); }
  d.busy=false; $('#djDeck'+d.id).classList.remove('loading'); djDeckUI(d); libDraw(); libPump();
}
const djGridSend=d=>djSend(d,{t:'grid',b:d.bpm?60/d.bpm:0.5,t0:d.t0});
function djArt(d,m,b){ if(d.meta!==m||!b) return; if(d.art) URL.revokeObjectURL(d.art); d.art=URL.createObjectURL(b); djDeckUI(d); }
/* 150 columns a second, three bands: the wave shows kicks, body and hats apart */
function djPeaks(l,r,sr){ const hop=Math.round(sr/150), n=Math.ceil(l.length/hop), P=[0,1,2].map(()=>new Uint8Array(n)), a=1-Math.exp(-2*Math.PI*160/sr), b=1-Math.exp(-2*Math.PI*2500/sr); let lp=0, lm=0; const M=[0,1,2].map(()=>new Float32Array(n)); let mx=0.05;
  for(let i=0;i<n;i++){ let x0=0, x1=0, x2=0; const e=Math.min(l.length,(i+1)*hop); for(let j=i*hop;j<e;j++){ const x=(l[j]+r[j])*0.5; lp+=a*(x-lp); lm+=b*(x-lm); const u=Math.abs(lp), v=Math.abs(lm-lp), w=Math.abs(x-lm); if(u>x0) x0=u; if(v>x1) x1=v; if(w>x2) x2=w; } M[0][i]=x0; M[1][i]=x1; M[2][i]=x2; mx=Math.max(mx,x0,x1,x2); }
  for(let k=0;k<3;k++) for(let i=0;i<n;i++) P[k][i]=Math.min(255,M[k][i]/mx*255); return {P,n,rate:sr/hop}; }

/* ----- playing ----- */
/* where deck d should be so its beat falls together with the other deck's, moving at most half a beat */
function djAligned(d,p){ const o=djOther(d); if(!o.on||!o.bpm||!d.bpm) return p; const bd=djBeat(d), k=djEff(o)/djEff(d), u=djNow(o)-o.t0, phase=mod(u/djBeat(o)/(k>1.4?2:k<0.7?0.5:1),1), x=(p-d.t0)/bd; let q=Math.round(x-phase)+phase; if(d.t0+q*bd<0) q++; return d.t0+q*bd; }
function djPlay(d,from){ if(!d.meta) { djSay('Load a song from the crate first.'); return; } let p=from!=null?from:djNow(d); if(p>=d.dur-0.05) p=d.cue; if(d.sync) p=djAligned(d,p); if(PLAYING.has(LOOP.state)) loopStop(); stemStop(); d.on=true; djSend(d,{t:'play',p,f:A.ctx.currentTime*A.ctx.sampleRate}); djMark(d,p,d.tempo); djDeckUI(d); }
function djPause(d,p){ const at=p!=null?p:djNow(d); d.on=false; djSend(d,{t:'pause',p:at}); djMark(d,at,0); djDeckUI(d); }
function djSeek(d,p,free){ if(!d.meta) return; p=clamp(p,0,d.dur-0.01); if(d.loop&&(p<d.loop[0]||p>=d.loop[1])) djLoopSet(d,null); if(d.on&&DJ.quant&&!free&&d.bpm){ /* land on the same part of the beat, so a jump never breaks the mix */ const b=djBeat(d), u=mod((djNow(d)-d.t0)/b,1); let q=Math.round((p-d.t0)/b-u)+u; if(d.t0+q*b<0) q++; p=clamp(d.t0+q*b,0,d.dur-0.01); } djSend(d,{t:'seek',p,f:A.ctx.currentTime*A.ctx.sampleRate}); djMark(d,p,d.on?d.tempo:0); }
const djSnap=(d,p)=>DJ.quant&&d.bpm?Math.max(0,d.t0+Math.round((p-d.t0)/djBeat(d))*djBeat(d)):p;
function djTempo(d,v,from){ d.tempo=clamp(v,0.5,2); djSend(d,{t:'rate',v:d.tempo}); if(d.on) djMark(d,djNow(d),d.tempo); djMix(d); const o=djOther(d); if(!from&&d.sync){ d.sync=false; djDeckUI(d); } if(!from&&o.sync&&o.meta) djMatch(o); djTempoUI(d); }
/* the same speed as the other deck; half or double time when that's closer */
function djMatch(d){ const o=djOther(d); if(!o.meta||!d.meta) return false; let r=djEff(o)/d.bpm; while(r>1.42) r/=2; while(r<0.71) r*=2; djTempo(d,r,'sync'); return true; }
function djSync(d,on){ const o=djOther(d); if(!d.meta||!o.meta){ djSay('Load a song on both decks to sync them.'); return; } d.sync=on; if(on){ o.sync=false; djMatch(d); if(d.on&&o.on){ const p=djAligned(d,djNow(d)); djSend(d,{t:'seek',p,f:A.ctx.currentTime*A.ctx.sampleRate}); djMark(d,p,d.tempo); } } djDeckUI(d); djDeckUI(o); }
function djCueDown(d){ if(!d.meta) return; if(d.on&&!d.preview){ if(d.loop) djLoopSet(d,null); djPause(d,d.cue); return; } const p=djNow(d); if(Math.abs(p-d.cue)<0.02){ d.preview=true; const s=d.sync; d.sync=false; djPlay(d,d.cue); d.sync=s; djDeckUI(d); } else { d.cue=djSnap(d,p); d.meta.cue=d.cue; djSaveMeta(d.meta); djSeek(d,d.cue); djSay(`Cue point set on deck ${d.id}.`); djDeckUI(d); } }
function djCueUp(d){ if(d.preview){ d.preview=false; djPause(d,d.cue); } }
function djHot(d,i,clear){ if(!d.meta) return; if(clear){ d.hot[i]=null; } else if(d.hot[i]!=null){ if(d.on) djSeek(d,d.hot[i]); else djPlay(d,d.hot[i]); return; } else d.hot[i]=djSnap(d,djNow(d)); d.meta.hot=d.hot.slice(); djSaveMeta(d.meta); d.over=null; djDeckUI(d); }
function djLoopSet(d,v){ const o=djOther(d), was=d.loop;
  /* leaving a loop that isn't whole beats long can land off the beat; if the decks were matched, step back into time */
  if(!v&&was&&d.on&&o.on&&DJ.quant&&Math.abs(djEff(d)/djEff(o)-1)<0.002){ const n=(was[1]-was[0])/djBeat(d); if(Math.abs(n-Math.round(n))>0.01) setTimeout(()=>{ if(d.on&&o.on&&!d.loop){ const p=djAligned(d,djNow(d)); djSend(d,{t:'seek',p,f:A.ctx.currentTime*A.ctx.sampleRate}); djMark(d,p,d.tempo); } },0); }
  d.loop=v; djSend(d,{t:'loop',v}); djDeckUI(d); }
function djLoop(d,n){ if(!d.meta) return; if(d.loop&&d.loopN===n){ djLoopSet(d,null); return; } const p=djNow(d), b=djBeat(d), a=d.loop?d.loop[0]:Math.max(0,DJ.quant?d.t0+Math.floor((p-d.t0)/b+0.08)*b:p), z=a+n*b; if(z>d.dur) return; d.loopN=n; d.inAt=null; djLoopSet(d,[a,z]); if(d.on&&p>=z){ const q=a+(p-a)%(z-a); djSend(d,{t:'seek',p:q,f:A.ctx.currentTime*A.ctx.sampleRate}); djMark(d,q,d.tempo); } }
const djLoopSize=(d,n)=>{ n=clamp(n,DJ_LOOPS[0],DJ_LOOPS[DJ_LOOPS.length-1]); if(d.loop) djLoop(d,n); else { d.loopN=n; djDeckUI(d); } };
function djLoopIn(d){ if(!d.meta) return; if(d.loop) djLoopSet(d,null); d.inAt=djSnap(d,djNow(d)); djSay(`Loop start set on deck ${d.id}. Press Out where it should end.`); djDeckUI(d); }
function djLoopOut(d){ if(!d.meta) return; if(d.loop){ djLoopSet(d,null); return; } if(d.inAt==null){ djSay('Press In first.'); return; } const a=d.inAt; let z=djSnap(d,djNow(d)); if(z<=a) z=a+(DJ.quant?djBeat(d):0.05); d.last=[a,z]; d.inAt=null; d.loopN=(z-a)/djBeat(d); djLoopSet(d,[a,z]); if(d.on){ const p=djNow(d); if(p>=z){ const q=a+(p-a)%(z-a); djSend(d,{t:'seek',p:q,f:A.ctx.currentTime*A.ctx.sampleRate}); djMark(d,q,d.tempo); } } }
function djRoll(d,n){ if(!d.meta||!d.on) return; const b=djBeat(d), p=djNow(d), len=n*b, g=Math.min(len,b), a=Math.max(0,DJ.quant?d.t0+Math.floor((p-d.t0)/g+0.02)*g:p); d.rolling=n; d.rl=[a,a+len]; djSend(d,{t:'roll',v:d.rl}); }
function djUnroll(d){ if(d.rolling==null) return; d.rolling=null; d.rl=null; djSend(d,{t:'unroll'}); }
function djJump(d,n){ if(!d.meta) return; const b=n*djBeat(d), p=djNow(d); if(d.loop){ const L=[d.loop[0]+b,d.loop[1]+b]; if(L[0]<0||L[1]>d.dur) return; djLoopSet(d,L); djSend(d,{t:'seek',p:p+b,f:A.ctx.currentTime*A.ctx.sampleRate}); djMark(d,p+b,d.on?d.tempo:0); } else djSeek(d,p+b,true); }
function djBend(d,v){ if(d.meta&&d.on) djSend(d,{t:'bend',v}); }
/* the beat grid: the tempo and where beat 1 is, kept with the song */
function djGrid(d,bpm,t0){ if(!d.meta) return; d.bpm=Math.round(clamp(bpm,40,240)*100)/100; const bar=4*djBeat(d); d.t0=mod(t0,bar); if(bar-d.t0<0.002) d.t0=0; Object.assign(d.meta,{bpm:d.bpm,t0:d.t0,sure:true}); djSaveMeta(d.meta); djGridSend(d); if(d.sync) djMatch(d); else if(djOther(d).sync) djMatch(djOther(d)); djDeckUI(d); libDraw(); }
const djTaps={A:[],B:[]};
function djTap(d){ if(!d.meta||!d.on){ djSay('Play the deck, then tap along with the beat.'); return; } const T=djTaps[d.id], t=djNow(d); if(T.length&&(t-T[T.length-1]>2||t<T[T.length-1])) T.length=0; T.push(t); if(T.length>16) T.shift(); djSay(`Tap ${T.length}${T.length<4?' (keep going)':''}`); if(T.length>=4){ const n=T.length, mx=(n-1)/2, mt=T.reduce((a,b)=>a+b)/n; let u=0, v=0; T.forEach((y,i)=>{ u+=(i-mx)*(y-mt); v+=(i-mx)**2; }); const b=u/v; djGrid(d,60/b,mt-mx*b); } }

/* ----- recording the mix ----- */
function djRecord(){ if(DJ.rec){ DJ.rec.stop(); return; } if(!DJ.out){ djSay('Load a song first.'); return; } if(typeof MediaRecorder==='undefined'){ djSay('This browser can’t record.'); return; }
  const dest=A.ctx.createMediaStreamDestination(); A.comp.connect(dest); const mt=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t)), r=new MediaRecorder(dest.stream,mt?{mimeType:mt,audioBitsPerSecond:256000}:{}), parts=[]; r.ondataavailable=e=>{ if(e.data.size) parts.push(e.data); };
  r.onstop=async()=>{ A.comp.disconnect(dest); DJ.rec=null; $('#djRec').setAttribute('aria-pressed','false'); $('#djRec').textContent='● Record mix'; const ty=(r.mimeType||mt||'audio/webm').split(';')[0], ext=ty.includes('mp4')?'m4a':ty.includes('ogg')?'ogg':'webm'; try{ const x=await saveFile(`DJ mix ${new Date().toISOString().slice(0,10)}.${ext}`,new Blob(parts,{type:ty})); djSay(x==='declined'?'Recording not saved.':'Your mix was saved to your downloads.'); }catch(e){ djSay('The recording couldn’t be saved: '+e.message); } };
  r.start(1000); DJ.rec=r; DJ.recT=performance.now(); $('#djRec').setAttribute('aria-pressed','true'); djSay('Recording what you hear.'); }

/* ----- the screen ----- */
const djKnob=(d,k,l,def=50)=>`<div class="dj-k"><div class="dial" data-djk="${d}:${k}" data-def="${def}" role="slider" tabindex="0" aria-label="${l}, deck ${d}" aria-valuemin="0" aria-valuemax="100" title="${l}: drag up or down, double-click to reset"><span class="cap"></span></div><span>${l}</span></div>`;
function djDeckHTML(d){ const i=d.id, B=(a,l,t,c='')=>`<button class="btn small ${c}" type="button" data-dj="${a}" data-d="${i}" title="${t}">${l}</button>`, k=i==='A'?['Q','W','E']:['I','O','P'];
  return `<section class="dj-deck" id="djDeck${i}" data-deck="${i}" aria-label="Deck ${i}">
    <div class="dj-hd"><b class="dj-id">${i}</b><img class="dj-art" data-o="art" alt="" hidden><div class="dj-ti"><strong data-o="name">Drop a song here</strong><span data-o="artist"></span></div>
      <div class="dj-ky"><div class="dj-row"><button class="ib" type="button" data-dj="kd" data-d="${i}" title="Down one semitone" aria-label="Key down, deck ${i}">−</button><strong class="mono" data-o="key">–</strong><button class="ib" type="button" data-dj="ku" data-d="${i}" title="Up one semitone" aria-label="Key up, deck ${i}">+</button></div><button class="lk" type="button" data-dj="km" data-d="${i}" title="Move this song to the nearest key that fits the other deck">Match key</button></div>
      <div class="dj-bpm mono"><strong data-o="bpm">–</strong><span data-o="pct">0.0%</span></div></div>
    <div class="dj-ov" data-ov="${i}"><canvas aria-label="Whole song on deck ${i}. Click to jump."></canvas><i></i><span class="mono" data-o="time">0:00.0</span></div>
    <div class="dj-body">
      <div class="dj-pads">
        <div class="dj-fx">${[0,1].map(n=>`<div class="dj-f1"><button class="dj-fo" type="button" data-fxon="${i}:${n}" aria-pressed="false" title="Effect on or off">FX${n+1}</button><select data-fxt="${i}:${n}" aria-label="Effect ${n+1}, deck ${i}">${Object.entries(DJ_FX).map(([v,x])=>`<option value="${v}">${x[0]}</option>`).join('')}</select><button class="dj-fb mono" type="button" data-fxb="${i}:${n}" title="Beat length"></button><input type="range" min="0" max="100" data-fxa="${i}:${n}" aria-label="Effect ${n+1} amount, deck ${i}"></div>`).join('')}</div>
        <div class="dj-tabs" role="tablist">${DJ_MODES.map(([m,l])=>`<button type="button" role="tab" data-mode="${m}" data-d="${i}">${l}</button>`).join('')}</div>
        <div class="dj-grid" data-o="pads"></div>
        <div class="dj-row dj-loops"><button class="dj-lp" type="button" data-dj="lh" data-d="${i}" title="Half the loop" aria-label="Halve the loop, deck ${i}">◀</button><button class="dj-lp big mono" type="button" data-dj="loop" data-d="${i}" title="Loop this many beats, on or off"><span data-o="ln">4</span></button><button class="dj-lp" type="button" data-dj="ld" data-d="${i}" title="Double the loop" aria-label="Double the loop, deck ${i}">▶</button><button class="dj-lp" type="button" data-dj="lin" data-d="${i}" title="Start a loop here">In</button><button class="dj-lp" type="button" data-dj="lout" data-d="${i}" title="End the loop here, or leave it">Out</button></div>
      </div>
      <div class="dj-mid"><div class="dj-jog" data-jog="${i}" role="img" aria-label="Jog wheel: drag to scratch or find a spot"><span class="dj-pl"></span><small data-o="beat">–</small></div>
        <div class="dj-row dj-main"><button class="dj-cue" type="button" data-cue="${i}" title="Cue (${k[0]}): paused, sets the cue point; hold to listen; playing, goes back to it">CUE</button><button class="dj-play" type="button" data-dj="play" data-d="${i}" title="Play or pause (${k[1]})">▶</button>${B('sync','Sync',`Match the other deck’s tempo and beat (${k[2]})`,'dj-sync')}</div></div>
      <div class="dj-tp"><input type="range" min="-1000" max="1000" value="0" step="1" data-tempo="${i}" aria-label="Tempo, deck ${i}" title="Tempo: double-click for the original speed"><button class="lk" type="button" data-dj="range" data-d="${i}" title="How far the tempo slider reaches" data-o="range">±8%</button><button class="dj-kl" type="button" data-dj="key" data-d="${i}" title="Key lock: keep the pitch when the tempo changes">Key lock</button><span class="dj-nd"><button class="ib" type="button" data-bend="${i}:0.96" title="Hold to slow down a little" aria-label="Nudge back, deck ${i}">−</button><button class="ib" type="button" data-bend="${i}:1.04" title="Hold to speed up a little" aria-label="Nudge forward, deck ${i}">+</button></span></div>
    </div></section>`; }
/* what the eight pads do in each mode: [label, lit, colour-free hint] */
function djPadHTML(d){ const P=(n,l,on,t)=>`<button class="dj-pad${on?' on':''}" type="button" data-pad="${n}" data-d="${d.id}" title="${t}">${l}</button>`, m=d.mode;
  if(m==='cue') return [0,1,2,3,4,5,6,7].map(n=>P(n,`${n+1}${d.hot[n]!=null?`<small>${fmtT(d.hot[n]).replace(/\.\d$/,'')}</small>`:''}`,d.hot[n]!=null,`Hot cue ${n+1}: press to set, press again to jump, Shift+click to clear`)).join('');
  if(m==='roll') return DJ_ROLL.map((b,n)=>P(n,djFrac(b),d.rolling===b,`Hold to repeat ${djFrac(b)} beat; let go and the song is where it would have been`)).join('');
  if(m==='jump') return DJ_JUMP.map((b,n)=>P(n,(b>0?'+':'−')+Math.abs(b),false,`Jump ${Math.abs(b)} beat${Math.abs(b)>1?'s':''} ${b>0?'forward':'back'}`)).join('');
  if(m==='grid') return [['Tap','Play and tap with the beat'],['Beat 1 here','The playhead is on the first beat of a bar'],['◀ 5 ms','Move the grid earlier'],['5 ms ▶','Move the grid later'],['½ beat','Move the grid by half a beat'],['1 beat','Move the grid by one beat'],['÷2','Half the tempo'],['×2','Double the tempo']].map(([l,t],n)=>P(n,l,false,t)).join('');
  if(d.split) return `<div class="dj-sp"><span>${esc(d.split.t)}</span><b><i style="width:${(d.split.p*100).toFixed(1)}%"></i></b><button class="lk" type="button" data-dj="nosplit" data-d="${d.id}">Cancel</button></div>`;
  if(!d.stems) return `<div class="dj-sp"><button class="btn small primary" type="button" data-dj="split" data-d="${d.id}" ${d.meta?'':'disabled'}>Split this song</button><label><input type="checkbox" data-auto ${DJ.auto?'checked':''}> Split every song I load</label><span class="hint">Runs on your computer. First time: about 200 MB.</span></div>`;
  const s=d.stems, eq=v=>v.every((x,i)=>!!s[i]===!!x); return STEM_KEYS.map((k,n)=>P(n,k==='other'?'Melody':STEM_NAME[k],s[n],`${k==='other'?'Everything that isn’t vocals, drums or bass':STEM_NAME[k]} on or off`)).join('')+P(4,'Acapella',eq([1,0,0,0]),'Only the vocals; press again for everything')+P(5,'Instrumental',eq([0,1,1,1]),'Everything but the vocals; press again for everything')+P(6,'Vocal echo',false,'Take the vocals out and let them echo away; press again to bring them back')+P(7,'Beat echo',false,'Take the music out and let it echo away; press again to bring it back'); }
function djPad(d,n,e){ if(!d.meta){ djSay('Load a song first.'); return; } const m=d.mode; if(m==='cue') djHot(d,n,e&&e.shiftKey); else if(m==='jump') djJump(d,DJ_JUMP[n]); else if(m==='grid'){ if(n===0) djTap(d); else if(n===1) djGrid(d,d.bpm,djNow(d)); else if(n===2) djGrid(d,d.bpm,d.t0-0.005); else if(n===3) djGrid(d,d.bpm,d.t0+0.005); else if(n===4) djGrid(d,d.bpm,d.t0+djBeat(d)/2); else if(n===5) djGrid(d,d.bpm,d.t0+djBeat(d)); else if(n===6&&d.bpm>=80) djGrid(d,d.bpm/2,d.t0); else if(n===7&&d.bpm<=120) djGrid(d,d.bpm*2,d.t0); }
  else if(m==='stem'&&d.stems){ const s=d.stems.slice(), all=[1,1,1,1]; if(n<4){ s[n]=s[n]?0:1; djStemSet(d,s); } else if(n<6){ const t=n===4?[1,0,0,0]:[0,1,1,1]; djStemSet(d,t.every((x,i)=>!!s[i]===!!x)?all:t); } else djStemOut(d,n===6?[0]:[1,2,3]); } }
function djBuild(){ const el=$('#dj'); $('#djDecks').innerHTML=djDeckHTML(DJ.d.A)+`<section class="dj-mix" aria-label="Mixer"><div class="dj-chs">${['A','B'].map(i=>`<div class="dj-ch" data-ch="${i}">${djKnob(i,'trim','Gain')}${djKnob(i,'hi','High')}${djKnob(i,'mid','Mid')}${djKnob(i,'lo','Low')}${djKnob(i,'flt','Filter')}<button class="dj-hp" type="button" data-pfl="${i}" aria-pressed="false" aria-label="Hear deck ${i} in the headphones" title="Hear this deck in your headphones"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="2.5" y="14" width="5" height="7" rx="2"/><rect x="16.5" y="14" width="5" height="7" rx="2"/></svg></button></div>`).join('')}
      <div class="dj-fd">${['A','B'].map(i=>`<div class="dj-f"><span class="dj-vu" data-vu="${i}"><i></i></span><input type="range" min="0" max="100" value="85" data-vol="${i}" aria-label="Volume, deck ${i}"><b>${i}</b></div>`).join('')}</div></div>
    <div class="dj-x"><b>A</b><input type="range" min="0" max="100" value="50" id="djX" aria-label="Crossfader" title="Crossfader: double-click for the middle"><b>B</b></div></section>`+djDeckHTML(DJ.d.B);
  Object.values(DJ.d).forEach(djDeckUI); el.querySelectorAll('[data-djk]').forEach(k=>djKnobUI(k)); djCrateUI(); }
const djQ=(d,s)=>$(`#djDeck${d.id} ${s}`), djO=(d,k)=>djQ(d,`[data-o="${k}"]`);
function djDeckUI(d){ const el=$('#djDeck'+d.id); if(!el) return; const has=!!d.meta, m=d.meta||{}; el.classList.toggle('empty',!has); djO(d,'name').textContent=has?m.t||m.name:'Drop a song here, or load one below'; djO(d,'artist').textContent=has?m.a||'':''; const im=djO(d,'art'); im.hidden=!d.art; if(d.art&&im.src!==d.art) im.src=d.art;
  const pl=djQ(d,'[data-dj="play"]'); pl.textContent=d.on&&!d.preview?'❚❚':'▶'; pl.classList.toggle('on',d.on); pl.setAttribute('aria-label',(d.on?'Pause':'Play')+' deck '+d.id); djQ(d,'[data-dj="sync"]').setAttribute('aria-pressed',d.sync); djQ(d,'[data-dj="key"]').setAttribute('aria-pressed',d.key);
  const k=djKeyEff(d), o=djKeyEff(djOther(d)), ke=djO(d,'key'); ke.innerHTML=k==null?'–':`${djKeyName(k)} <i>${djKeyCode(k)}</i>${d.semi?`<small>${d.semi>0?'+':'−'}${Math.abs(d.semi)}</small>`:''}`; ke.classList.toggle('fit',djKeyFits(k,o));
  el.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-selected',b.dataset.mode===d.mode)); const h=djPadHTML(d), pb=djO(d,'pads'); if(d.padH!==h||!pb.firstChild){ d.padH=h; pb.innerHTML=h; }
  djO(d,'ln').textContent=djFrac(DJ_LOOPS.includes(d.loopN)?d.loopN:Math.round(d.loopN*10)/10); djQ(d,'[data-dj="loop"]').classList.toggle('on',!!d.loop); djQ(d,'[data-dj="lin"]').classList.toggle('on',d.inAt!=null); djQ(d,'[data-dj="lout"]').classList.toggle('on',!!d.loop);
  d.fx.forEach((x,i)=>{ const q=a=>djQ(d,`[data-${a}="${d.id}:${i}"]`); q('fxon').setAttribute('aria-pressed',x.on); q('fxt').value=x.type; q('fxa').value=x.amt; const b=q('fxb'); b.textContent=djBeatTxt(x.beat); b.style.visibility=DJ_FX[x.type][1]?'':'hidden'; }); const hp=$(`[data-pfl="${d.id}"]`); if(hp) hp.setAttribute('aria-pressed',d.pfl); djTempoUI(d); }
function djTempoUI(d){ const el=$('#djDeck'+d.id); if(!el) return; djO(d,'bpm').textContent=d.bpm?djEff(d).toFixed(1):'–'; const pc=(d.tempo-1)*100; djO(d,'pct').textContent=(pc>0.04?'+':'')+pc.toFixed(1).replace('-0.0','0.0')+'%'; djQ(d,'[data-tempo]').value=clamp(-(d.tempo-1)/d.range*1000,-1000,1000); djO(d,'range').textContent='±'+Math.round(d.range*100)+'%'; }
function djKnobUI(k){ const [i,n]=k.dataset.djk.split(':'), v=DJ.d[i][n]; k.style.setProperty('--v',v/100); k.setAttribute('aria-valuenow',Math.round(v)); k.classList.toggle('kill',v<=1&&/^(hi|mid|lo)$/.test(n)); }
function djKnobSet(k,v){ const [i,n]=k.dataset.djk.split(':'); DJ.d[i][n]=clamp(v,0,100); djKnobUI(k); djMix(DJ.d[i]); }
const djCrateUI=()=>{ if($('#djCrate')) libRefresh(); };

/* ----- drawing: a scrolling wave for each deck (same time scale, so matched beats line up) and the whole song ----- */
const djCv=cv=>{ const r=devicePixelRatio||1, w=cv.clientWidth, h=cv.clientHeight; if(cv.width!==Math.round(w*r)||cv.height!==Math.round(h*r)){ cv.width=Math.round(w*r); cv.height=Math.round(h*r); } const g=cv.getContext('2d'); g.setTransform(r,0,0,r,0,0); g.clearRect(0,0,w,h); return {g,w,h}; };
let djCol=null; const djColours=()=>djCol||(djCol={A:cssVar('--accent'),B:cssVar('--dj-b'),ink:cssVar('--ink'),mut:cssVar('--muted'),line:cssVar('--t8'),bg:cssVar('--t1')});
function djWave(d){ const cv=$('#djWave'+d.id), {g,w,h}=djCv(cv), C=djColours(), col=C[d.id], mid=h/2, sec=DJ.zoom; if(!d.meta){ g.fillStyle=C.mut; g.font='13px '+cssVar('--body'); g.fillText('Deck '+d.id+' is empty',14,mid+4); return; }
  if(!d.peaks){ g.fillStyle=C.mut; g.font='13px '+cssVar('--body'); g.fillText('Drawing the wave…',14,mid+4); return; } const t=djNow(d), pps=w/(sec*(d.tempo||1)), x0=w/2, K=d.peaks, sx=s=>x0+(s-t)*pps, a=t-x0/pps, z=t+x0/pps;
  if(d.loop){ g.fillStyle=col; g.globalAlpha=0.16; g.fillRect(sx(d.loop[0]),0,(d.loop[1]-d.loop[0])*pps,h); g.globalAlpha=1; }
  const q=K.rate/pps; /* columns are tied to the song, not the screen, so the wave glides without shimmer */
  const st=Math.max(1,Math.round(q)), i0=Math.floor(a*K.rate/st)*st; const lay=[[0,1,0.5],[1,0.72,1],[2,0.45,1]];
  lay.forEach(([k,sc,al])=>{ g.globalAlpha=al; g.fillStyle=k===2?C.ink:col; const P=K.P[k], cw=Math.max(1,st/K.rate*pps); g.beginPath(); for(let i=Math.max(0,i0);i<K.n&&i/K.rate<z;i+=st){ let v=0; for(let j=i;j<i+st&&j<K.n;j++) if(P[j]>v) v=P[j]; const y=v/255*mid*sc; if(y>0.4) g.rect(sx(i/K.rate),mid-y,cw+0.3,y*2); } g.fill(); }); g.globalAlpha=1;
  const b=djBeat(d); for(let n=Math.ceil((a-d.t0)/b);;n++){ const s=d.t0+n*b; if(s>z) break; if(s<0) continue; const bar=mod(n,4)===0, x=sx(s); g.fillStyle=bar?C.ink:C.line; g.fillRect(x,0,1,bar?h:7); if(!bar) g.fillRect(x,h-7,1,7); }
  g.font='600 11px '+cssVar('--mono'); [[d.cue,'C'],...d.hot.map((p,i)=>[p,String(i+1)])].forEach(([p,l])=>{ if(p==null||p<a||p>z) return; const x=sx(p); g.fillStyle=C.ink; g.fillRect(x-1,0,2,h); g.fillRect(x-1,0,14,14); g.fillStyle=C.bg; g.fillText(l,x+3,11); }); }
function djOver(d){ const cv=djQ(d,'.dj-ov canvas'); if(!cv||!cv.clientWidth) return; const key=cv.clientWidth+':'+(d.meta&&d.peaks?d.meta.id:'')+':'+d.hot.join()+':'+d.cue; if(d.over===key) return; d.over=key; const {g,w,h}=djCv(cv); if(!d.meta||!d.peaks) return; const C=djColours(), K=d.peaks; g.fillStyle=C[d.id];
  for(let x=0;x<w;x++){ let v=0; const e=Math.max(1,(x+1)/w*K.n); for(let i=Math.floor(x/w*K.n);i<e&&i<K.n;i++) v=Math.max(v,K.P[0][i],K.P[1][i]); const y=Math.max(1,v/255*(h-4)); g.fillRect(x,(h-y)/2,1,y); } g.fillStyle=C.ink; [d.cue,...d.hot].forEach(p=>{ if(p!=null) g.fillRect(p/d.dur*w-1,0,2,h); }); }
const djVu=new Float32Array(1024);
function djFrame(){ if(!DJ.open) return; DJ.raf=requestAnimationFrame(djFrame);
  for(const d of Object.values(DJ.d)){ djWave(d); djOver(d); const p=djNow(d); djQ(d,'.dj-ov i').style.left=(d.dur?p/d.dur*100:0)+'%'; djQ(d,'.dj-pl').style.transform=`rotate(${(p/1.8*360)%360}deg)`;
    const t=djO(d,'time'), s=d.meta?`${fmtT(p)}  −${fmtT(Math.max(0,d.dur-p)/(d.tempo||1))}`:'0:00.0'; if(t.textContent!==s) t.textContent=s; $('#djDeck'+d.id).classList.toggle('ending',d.on&&(d.dur-p)/d.tempo<20&&!d.loop); const n=d.bpm?Math.floor((p-d.t0)/djBeat(d)+0.02):0, bt=d.meta?(n<0?'–':`${Math.floor(n/4)+1}.${n%4+1}`):'–', be=djO(d,'beat'); if(be.textContent!==bt) be.textContent=bt;
    let v=0; if(d.n){ d.n.an.getFloatTimeDomainData(djVu); for(const x of djVu){ const y=Math.abs(x); if(y>v) v=y; } v*=Math.pow(d.vol/100,1.6); } d.vu=Math.max(v,(d.vu||0)*0.88); const vu=$(`[data-vu="${d.id}"]`); vu.firstChild.style.height=clamp(100+20*Math.log10(d.vu+1e-5)*2.2,0,100)+'%'; vu.classList.toggle('hot',d.vu>0.98); }
  if(DJ.rec){ const s='■ Stop '+fmtT((performance.now()-DJ.recT)/1000).replace(/\.\d$/,''); if($('#djRec').textContent!==s) $('#djRec').textContent=s; } }
function djOpen(on){ if(on===DJ.open) return; DJ.open=on; $('#dj').hidden=!on; document.documentElement.classList.toggle('dj-on',on); document.querySelector('main').inert=on; document.querySelector('header.top').inert=on; if(on){ if(!$('#djDecks').firstChild) djBuild(); djCol=null; Object.values(DJ.d).forEach(d=>{ d.over=null; }); djCrateUI(); ensureAudio(); djAudio(); libBoot().then(libQueue); libDraw(); panic(); $('#djCrate').focus({preventScroll:true}); djFrame(); } else { cancelAnimationFrame(DJ.raf); if(location.hash==='#dj') history.replaceState(null,'',location.pathname+location.search); $('#djOpen').focus({preventScroll:true}); } }

(function(){
  const el=$('#dj'); $('#djOpen').addEventListener('click',e=>{ e.preventDefault(); djOpen(true); }); $('#djClose').onclick=()=>{ if(DJ.d.A.on||DJ.d.B.on) toast('The decks keep playing. Open DJ to stop them.'); djOpen(false); };
  $('#djFiles').addEventListener('change',async e=>{ const f=[...e.target.files]; e.target.value=''; await djAddFiles(f); }); $('#djMine').onclick=()=>djAddProject().catch(e=>djSay('Your song couldn’t be rendered: '+e.message));
  $('#djDemo').onclick=async()=>{ djSay('Making the demo loop…'); const b=await makeDemo(), n=b.length, L=new Float32Array(n*10), R=new Float32Array(n*10); for(let i=0;i<10;i++){ L.set(b.getChannelData(0),i*n); R.set(b.getChannelData(1),i*n); } await djAdd(stemBuf2(L,R,44100),'Demo loop',{bpm:120,t0:0}); };
  $('#djRec').onclick=djRecord; $('#djQuant').onclick=e=>{ DJ.quant=!DJ.quant; e.currentTarget.setAttribute('aria-pressed',DJ.quant); }; $('#djMaster').addEventListener('input',e=>{ DJ.master=+e.target.value; djMix(); }); $('#djZoom').addEventListener('input',e=>{ DJ.zoom=18-(+e.target.value); });
  $('#stDj').onclick=djAddStems;
  const act=(a,d,n,e)=>{ if(a==='play') d.on&&!d.preview?djPause(d):(d.preview?(d.preview=false,djDeckUI(d)):djPlay(d)); else if(a==='sync') djSync(d,!d.sync); else if(a==='key'){ d.key=!d.key; djSend(d,{t:'key',v:d.key}); djDeckUI(d); } else if(a==='hot') djHot(d,n,e&&e.shiftKey); else if(a==='loop') djLoop(d,d.loopN); else if(a==='lh') djLoopSize(d,d.loopN/2); else if(a==='ld') djLoopSize(d,d.loopN*2); else if(a==='lin') djLoopIn(d); else if(a==='lout') djLoopOut(d);
    else if(a==='ku') djSemi(d,d.semi+1); else if(a==='kd') djSemi(d,d.semi-1); else if(a==='km') djKeyMatch(d); else if(a==='split') djSplit(d); else if(a==='nosplit'){ if(d.split) d.split.ab.abort(); } else if(a==='range'){ d.range=d.range===0.08?0.16:d.range===0.16?0.5:0.08; djTempoUI(d); } };
  const slot=s=>{ const [i,n]=s.split(':'); return [DJ.d[i],+n]; }, free=()=>DJ.d.A.on&&!DJ.d.B.on?'B':DJ.d.B.on&&!DJ.d.A.on?'A':!DJ.d.A.meta?'A':!DJ.d.B.meta?'B':DJ.d.A.on?null:'A', loadFree=id=>{ const f=free(); if(f) djLoad(DJ.d[f],id); else djSay('Both decks are playing. Pause one first.'); };
  el.addEventListener('click',e=>{ const b=e.target.closest('button'), row=e.target.closest('[data-row]'); if(row&&!b){ const n=+row.dataset.row; LIB.cur=n; if(e.detail>1&&e.detail%2===0) loadFree(LIB.rows[n].id); else libDraw(); return; } if(!b) return; const s=b.dataset;
    if(s.dj) act(s.dj,DJ.d[s.d],+s.n,e); else if(s.pad!==undefined){ const d=DJ.d[s.d]; if(d.mode!=='roll') djPad(d,+s.pad,e); else if(!d.on) djSay('Rolls work while the deck is playing.'); } else if(s.mode){ const d=DJ.d[s.d]; d.mode=s.mode; djDeckUI(d); } else if(s.pfl) djPfl(DJ.d[s.pfl]);
    else if(s.fxon){ const [d,n]=slot(s.fxon); d.fx[n].on=!d.fx[n].on; djFxSet(d,n); djDeckUI(d); } else if(s.fxb){ const [d,n]=slot(s.fxb); d.fx[n].beat=DJ_BEATS[(DJ_BEATS.indexOf(d.fx[n].beat)+1)%DJ_BEATS.length]; djFxSet(d,n); djDeckUI(d); }
    else if(s.load) djLoad(DJ.d[s.load[0]],s.load.slice(2)); else if(s.dir){ LIB.sel=s.dir; LIB.cur=-1; $('#djCrate').scrollTop=0; if(LIB.q){ LIB.q=''; $('#djFind').value=''; } libRefresh(); } else if(s.tw){ LIB.open.has(s.tw)?LIB.open.delete(s.tw):LIB.open.add(s.tw); libTree(); } else if(s.conn){ const r=LIB.roots.find(x=>x.id===s.conn); libConnect(r).then(()=>libRefresh()); } else if(s.sort){ LIB.sorted=true; LIB.sort=[s.sort,LIB.sort[0]===s.sort?-LIB.sort[1]:1]; el.querySelectorAll('[data-sort]').forEach(x=>x.dataset.dir=x.dataset.sort===LIB.sort[0]?(LIB.sort[1]>0?'▲':'▼'):''); libRefresh(); }
    else if(s.rm||s.forget){ if(!s.armed){ s.armed='1'; const o=b.textContent; b.textContent='Sure?'; setTimeout(()=>{ if(b.isConnected){ delete s.armed; b.textContent=o; } },2500); } else if(s.rm) djDrop(s.rm); else libForget(LIB.roots.find(x=>x.id===s.forget)); } });
  $('#djCrate').addEventListener('scroll',()=>{ libDraw(); }); $('#djFind').addEventListener('input',e=>{ LIB.q=e.target.value; LIB.cur=-1; $('#djCrate').scrollTop=0; libRefresh(); }); $('#djDirSel').addEventListener('change',e=>{ LIB.sel=e.target.value; LIB.cur=-1; libRefresh(); }); $('#djAddDir').onclick=libAdd; $('#djDirIn').addEventListener('change',e=>{ const f=[...e.target.files]; e.target.value=''; libAddList(f); });
  $('#djHp').addEventListener('change',e=>{ if(e.target.value) djPhones(e.target.value); else { DJ.phones=null; store.set('djPhones',null); if(DJ.hpEl) DJ.hpEl.pause(); Object.values(DJ.d).forEach(d=>{ d.pfl=false; djMix(d); djDeckUI(d); }); } }); $('#djHp').addEventListener('pointerdown',e=>{ if($('#djHp').options.length<2){ e.preventDefault(); djPhonesList(); } });
  el.addEventListener('change',e=>{ const t=e.target, s=t.dataset; if(s.fxt){ const [d,n]=slot(s.fxt); d.fx[n].type=t.value; if(d.n) djFxBuild(d,n); djDeckUI(d); } else if(t.hasAttribute('data-auto')){ DJ.auto=t.checked; store.set('djAutoStems',DJ.auto); Object.values(DJ.d).forEach(djDeckUI); } });
  el.addEventListener('dragstart',e=>{ const row=e.target.closest&&e.target.closest('[data-row]'); if(row){ e.dataTransfer.setData('text/x-song',LIB.rows[+row.dataset.row].id); e.dataTransfer.effectAllowed='copy'; } });
  /* buttons that work while held */
  const held=new Map(); el.addEventListener('pointerdown',e=>{ const c=e.target.closest('[data-cue],[data-bend],[data-pad]'); if(!c||e.button||(c.dataset.pad!==undefined&&DJ.d[c.dataset.d].mode!=='roll')) return; try{ c.setPointerCapture(e.pointerId); }catch(_){} held.set(e.pointerId,c); if(c.dataset.cue) djCueDown(DJ.d[c.dataset.cue]); else if(c.dataset.pad){ const d=DJ.d[c.dataset.d]; djRoll(d,DJ_ROLL[+c.dataset.pad]); c.classList.add('on'); } else { const [i,v]=c.dataset.bend.split(':'); djBend(DJ.d[i],+v); } });
  const rel=e=>{ const c=held.get(e.pointerId); if(!c) return; held.delete(e.pointerId); if(c.dataset.cue) djCueUp(DJ.d[c.dataset.cue]); else if(c.dataset.pad){ djUnroll(DJ.d[c.dataset.d]); c.classList.remove('on'); } else djBend(DJ.d[c.dataset.bend[0]],1); }; ['pointerup','pointercancel','lostpointercapture'].forEach(t=>el.addEventListener(t,rel));
  el.addEventListener('keydown',e=>{ const c=e.target.closest('[data-cue]'); if(c&&(e.key==='Enter'||e.key===' ')&&!e.repeat){ e.preventDefault(); djCueDown(DJ.d[c.dataset.cue]); } }); el.addEventListener('keyup',e=>{ const c=e.target.closest('[data-cue]'); if(c&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); djCueUp(DJ.d[c.dataset.cue]); } });
  /* sliders and knobs */
  el.addEventListener('input',e=>{ const s=e.target.dataset; if(s.vol){ DJ.d[s.vol].vol=+e.target.value; djMix(DJ.d[s.vol]); } else if(s.tempo){ const d=DJ.d[s.tempo]; if(d.meta) djTempo(d,1-(+e.target.value)/1000*d.range); else e.target.value=0; } else if(s.fxa){ const [d,n]=slot(s.fxa); d.fx[n].amt=+e.target.value; djFxSet(d,n); } else if(e.target.id==='djX'){ DJ.x=+e.target.value; djMix(); } });
  el.addEventListener('dblclick',e=>{ const k=e.target.closest('[data-djk]'), s=e.target.dataset; if(k) djKnobSet(k,+k.dataset.def); else if(s.tempo&&DJ.d[s.tempo].meta) djTempo(DJ.d[s.tempo],1); else if(e.target.id==='djX'){ DJ.x=50; e.target.value=50; djMix(); } });
  let K=null; el.addEventListener('pointerdown',e=>{ const k=e.target.closest('[data-djk]'); if(!k||e.button) return; e.preventDefault(); k.focus({preventScroll:true}); try{ k.setPointerCapture(e.pointerId); }catch(_){} const [i,n]=k.dataset.djk.split(':'); K={k,y:e.clientY,v:DJ.d[i][n]}; });
  el.addEventListener('pointermove',e=>{ if(K){ let v=K.v+(K.y-e.clientY)*(e.shiftKey?0.15:0.6); if(+K.k.dataset.def===50&&Math.abs(v-50)<2.5) v=50; djKnobSet(K.k,v); } }); ['pointerup','pointercancel'].forEach(t=>el.addEventListener(t,()=>{ K=null; }));
  el.addEventListener('keydown',e=>{ const k=e.target.closest('[data-djk]'); if(!k) return; const [i,n]=k.dataset.djk.split(':'), v=DJ.d[i][n], x={ArrowUp:2,ArrowRight:2,ArrowDown:-2,ArrowLeft:-2,PageUp:10,PageDown:-10}[e.key]; if(x){ e.preventDefault(); djKnobSet(k,v+x); } else if(e.key==='Home'){ e.preventDefault(); djKnobSet(k,0); } else if(e.key==='End'){ e.preventDefault(); djKnobSet(k,100); } });
  /* jog wheel: turning it moves the record; the big waves can be dragged the same way */
  let J=null; const ang=(e,b)=>Math.atan2(e.clientY-b.top-b.height/2,e.clientX-b.left-b.width/2);
  el.addEventListener('pointerdown',e=>{ const j=e.target.closest('[data-jog]'), w=e.target.closest('[data-wave]'), o=e.target.closest('[data-ov]'); if(e.button||!(j||w||o)) return; const d=DJ.d[(j&&j.dataset.jog)||(w&&w.dataset.wave)||o.dataset.ov]; if(!d.meta) return; const t=j||w||o; try{ t.setPointerCapture(e.pointerId); }catch(_){} 
    if(o){ const r=o.getBoundingClientRect(); djSeek(d,(e.clientX-r.left)/r.width*d.dur); return; } const b=t.getBoundingClientRect(); J={d,j:!!j,b,a:ang(e,b),x:e.clientX,id:e.pointerId}; if(d.loop) djLoopSet(d,null); djSend(d,{t:'hold'}); });
  el.addEventListener('pointermove',e=>{ if(!J||e.pointerId!==J.id) return; let s; if(J.j){ const a=ang(e,J.b); let q=a-J.a; if(q>Math.PI) q-=2*Math.PI; else if(q<-Math.PI) q+=2*Math.PI; J.a=a; s=q/(2*Math.PI)*1.8; } else { s=-(e.clientX-J.x)/J.b.width*DJ.zoom*J.d.tempo; J.x=e.clientX; } djSend(J.d,{t:'drag',v:s}); });
  ['pointerup','pointercancel'].forEach(t=>el.addEventListener(t,e=>{ if(J&&e.pointerId===J.id){ const d=J.d; J=null; djSend(d,{t:'drop'}); if(d.sync&&d.on) setTimeout(()=>{ if(d.sync&&d.on&&djOther(d).on&&!(J&&J.d===d)){ const p=djAligned(d,djNow(d)); djSend(d,{t:'seek',p,f:A.ctx.currentTime*A.ctx.sampleRate}); djMark(d,p,d.tempo); } },180); } }));
  /* files dropped on a deck load there; anywhere else they go to the crate */
  const isF=e=>e.dataTransfer&&([...e.dataTransfer.types].includes('Files')||[...e.dataTransfer.types].includes('text/x-song')), clr=()=>el.querySelectorAll('.over').forEach(x=>x.classList.remove('over')); el.addEventListener('dragover',e=>{ if(!isF(e)) return; e.preventDefault(); clr(); (e.target.closest('.dj-deck')||$('#djCrate')).classList.add('over'); }); el.addEventListener('dragleave',e=>{ if(!el.contains(e.relatedTarget)) clr(); }); el.addEventListener('drop',e=>{ if(!isF(e)) return; e.preventDefault(); clr(); const k=e.target.closest('.dj-deck'), id=e.dataTransfer.getData('text/x-song'); if(id){ if(k) djLoad(DJ.d[k.dataset.deck],id); return; } const it=e.dataTransfer.items&&e.dataTransfer.items[0]; if(it&&it.getAsFileSystemHandle&&it.webkitGetAsEntry&&it.webkitGetAsEntry()&&it.webkitGetAsEntry().isDirectory){ it.getAsFileSystemHandle().then(libAddHandle); return; } djAddFiles([...e.dataTransfer.files],k&&k.dataset.deck); });
  /* keyboard: caught before the studio's own keys, so letters don't play notes in here */
  const KEYS={q:['cue','A'],w:['play','A'],e:['sync','A'],i:['cue','B'],o:['play','B'],p:['sync','B']}, HOT={Digit1:['A',0],Digit2:['A',1],Digit3:['A',2],Digit4:['A',3],Digit7:['B',0],Digit8:['B',1],Digit9:['B',2],Digit0:['B',3]};
  const key=e=>{ if(!DJ.open) return; const tg=e.target, ty=tg&&/^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName)&&tg.type!=='range'&&tg.type!=='checkbox', up=e.type==='keyup'; if(ty){ if(!up&&e.key==='Escape'&&tg.id==='djFind'){ e.stopImmediatePropagation(); tg.value=''; LIB.q=''; libRefresh(); $('#djCrate').focus(); } else if(!up&&tg.id==='djFind'&&(e.key==='ArrowDown'||e.key==='Enter')){ e.preventDefault(); $('#djCrate').focus(); libMove(LIB.cur<0?1:0); } return; } if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='f'){ e.preventDefault(); e.stopImmediatePropagation(); if(!up) $('#djFind').focus(); return; } if(!e.metaKey&&!e.ctrlKey&&!e.altKey){ const k=KEYS[e.key.toLowerCase()], h=HOT[e.code];
      if(k||h){ e.preventDefault(); if(!e.repeat){ if(k&&k[0]==='cue') (up?djCueUp:djCueDown)(DJ.d[k[1]]); else if(!up) k?act(k[0],DJ.d[k[1]]):act('hot',DJ.d[h[0]],h[1],e); } e.stopImmediatePropagation(); return; }
      if(!up&&tg&&tg.id==='djCrate'){ const mv={ArrowDown:1,ArrowUp:-1,PageDown:12,PageUp:-12}[e.key]; if(mv){ e.preventDefault(); e.stopImmediatePropagation(); libMove(mv); return; } if(e.key==='Enter'&&LIB.rows[LIB.cur]){ e.preventDefault(); e.stopImmediatePropagation(); loadFree(LIB.rows[LIB.cur].id); return; } }
      if(!up&&e.key==='Escape'){ e.stopImmediatePropagation(); $('#djClose').click(); return; } if(/^[a-z]$/i.test(e.key)||/^Digit/.test(e.code)) e.stopImmediatePropagation(); } else if(/^[zydcv]$/i.test(e.key)) e.stopImmediatePropagation(); };
  window.addEventListener('keydown',key,true); window.addEventListener('keyup',key,true);
  new MutationObserver(()=>{ djCol=null; Object.values(DJ.d).forEach(d=>{ d.over=null; }); }).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  let rz=0; new ResizeObserver(()=>{ cancelAnimationFrame(rz); rz=requestAnimationFrame(()=>{ Object.values(DJ.d).forEach(d=>{ d.over=null; }); libDraw(); }); }).observe($('#djCrate'));
  addEventListener('hashchange',()=>{ if(location.hash==='#dj') djOpen(true); }); if(location.hash==='#dj') setTimeout(()=>djOpen(true),0);
})();
