
/* ---------- Morph synth: the sound engine (runs on the audio thread) ----------
   Original code. A voice = 3 wavetable oscillators + sub + noise → 2 filters → amp, with 6 envelopes, 8 LFOs, 2 random sources and a
   connection list where any source can move any knob. Every knob is stored 0..1 and decoded by MDEF, so movement adds up the same way everywhere.
   Live: one 'sk-morph' node per note. Exports: one 'sk-morph-poly' node plays every note. 'sk-morph-fx' is the synth's own effects. */
const MDEF=(()=>{ const d=[], P=(id,name,k,a,b,def)=>d.push([id,name,k,a,b,def]);
  for(const [x,X] of [['a','A'],['b','B'],['c','C']]){ P(x+'Pos',X+' wave position','l',0,1,0); P(x+'Lvl',X+' level','l',0,1,0.7); P(x+'Pan',X+' pan','l',-1,1,0.5); P(x+'Tune',X+' semitones','l',-24,24,0.5); P(x+'Fine',X+' fine tune','l',-100,100,0.5);
    P(x+'Det',X+' detune','l',0,1,0.3); P(x+'Wid',X+' width','l',0,1,0.8); P(x+'Bl',X+' stack blend','l',0,1,0.85); P(x+'W1',X+' warp 1','l',0,1,0); P(x+'W2',X+' warp 2','l',0,1,0); P(x+'Ph',X+' start phase','l',0,1,0); P(x+'PhR',X+' random phase','l',0,1,1); }
  P('sLvl','Sub level','l',0,1,0.6); P('nLvl','Noise level','l',0,1,0.3); P('nCol','Noise colour','l',0,1,0.7);
  for(const f of ['f1','f2']){ const F='Filter '+f[1]; P(f+'Cut',F+' cutoff','m',16,136,1); P(f+'Res',F+' resonance','l',0,1,0.15); P(f+'Drv',F+' drive','l',0,1,0); P(f+'Key',F+' key follow','l',0,1,0); P(f+'Mix',F+' mix','l',0,1,1); }
  for(let i=1;i<=6;i++){ const e='e'+i, E='Env '+i; P(e+'Del',E+' delay','t',0,4,0); P(e+'A',E+' attack','t',0,10,0.08); P(e+'H',E+' hold','t',0,4,0); P(e+'D',E+' decay','t',0,10,0.4); P(e+'S',E+' sustain','l',0,1,i===1?0.8:0); P(e+'R',E+' release','t',0,10,0.3); P(e+'Cv',E+' curve','l',-1,1,0.8); }
  for(let i=1;i<=8;i++){ const l='l'+i, L='LFO '+i; P(l+'Rate',L+' speed','e',0.02,40,0.6); P(l+'Fade',L+' fade in','t',0,8,0); P(l+'Ph',L+' start point','l',0,1,0); P(l+'Sm',L+' smooth','l',0,1,0); }
  P('r1Rate','Random 1 speed','e',0.05,40,0.55); P('r2Rate','Random 2 speed','e',0.05,40,0.3);
  for(let i=1;i<=4;i++) P('m'+i,'Macro '+i,'l',0,1,0);
  P('vol','Volume','l',0,1,0.6); P('pan','Pan','l',-1,1,0.5); P('tune','Pitch','l',-12,12,0.5); P('glide','Glide','t',0,2,0); P('drift','Analogue drift','l',0,1,0.15); P('velA','Velocity to volume','l',0,1,0.6);
  P('dsDrv','Distortion drive','l',0,1,0.3); P('dsMix','Distortion mix','l',0,1,1);
  P('chRate','Chorus speed','e',0.05,8,0.4); P('chDep','Chorus depth','l',0,1,0.5); P('chMix','Chorus mix','l',0,1,0.5);
  P('phRate','Phaser speed','e',0.02,8,0.35); P('phDep','Phaser depth','l',0,1,0.6); P('phFb','Phaser feedback','l',0,1,0.5); P('phMix','Phaser mix','l',0,1,0.5);
  P('dlTime','Delay time','e',0.02,2,0.6); P('dlFb','Delay feedback','l',0,1,0.4); P('dlTone','Delay tone','l',0,1,0.6); P('dlMix','Delay mix','l',0,1,0.25);
  P('rvSize','Reverb size','l',0,1,0.6); P('rvDec','Reverb length','e',0.3,20,0.5); P('rvTone','Reverb tone','l',0,1,0.5); P('rvMix','Reverb mix','l',0,1,0.25);
  P('cpAmt','Squash amount','l',0,1,0.4); P('eqLo','EQ low','l',-18,18,0.5); P('eqHi','EQ high','l',-18,18,0.5);
  return d; })();
const MSRC=['e1','e2','e3','e4','e5','e6','l1','l2','l3','l4','l5','l6','l7','l8','r1','r2','vel','note','wheel','rand','m1','m2','m3','m4'];
function morphProcessorMain(DEFS,SRC){
  const TICK=16, N=2048, LV=11, SR=sampleRate, IX={}, KD=[], KA=[], KB=[]; DEFS.forEach((d,i)=>{ IX[d[0]]=i; KD.push(d[2]); KA.push(d[3]); KB.push(d[4]); });
  const SI={}; SRC.forEach((s,i)=>SI[s]=i); const BANK=new Map(), NP=DEFS.length;
  const cl=(x,a,b)=>x<a?a:x>b?b:x, sat=x=>x>3?1:x<-3?-1:x*(27+x*x)/(27+9*x*x), p2=x=>Math.pow(2,x), hz=m=>440*p2((m-69)/12);
  const dec=(i,x)=>{ x=x<0?0:x>1?1:x; switch(KD[i]){ case 'e': return KA[i]*Math.pow(KB[i]/KA[i],x); case 't': return KB[i]*x*x*x; default: return KA[i]+(KB[i]-KA[i])*x; } };
  const DIV={'4 bars':16,'2 bars':8,'1 bar':4,'1/2':2,'1/2t':4/3,'1/4d':1.5,'1/4':1,'1/4t':2/3,'1/8d':0.75,'1/8':0.5,'1/8t':1/3,'1/16d':0.375,'1/16':0.25,'1/16t':1/6,'1/32':0.125};
  const WARP=['off','sync','bend+','bend-','pinch','squeeze','mirror','quantize','fold','crush','fmb','fmc','fms','fmn','ringb','ringc'];
  const FT=['l12','l24','h12','h24','b12','b24','notch','peak','ladder','ota','bite','comb+','comb-','phase','vowel'];
  const seg=()=>new Float32Array(TICK);
  const BUF={a:[seg(),seg()],b:[seg(),seg()],c:[seg(),seg()]}, SU=seg(), NO=seg(), B1=[seg(),seg()], B2=[seg(),seg()], DR=[seg(),seg()], ZERO=seg();
  const VOW=[[730,1090,2440],[530,1840,2480],[270,2290,3010],[570,840,2410],[300,870,2240]];

  class Filt{
    constructor(t){ this.t=Math.max(0,FT.indexOf(t)); this.s=[new Float64Array(12),new Float64Array(12)]; this.w=0; if(this.t===11||this.t===12) this.d=[new Float32Array(4096),new Float32Array(4096)]; this.lc=-1; }
    run(X,k,cut,res,drv,mix){
      const t=this.t, f=cl(cut,16,SR*0.46), pre=1+drv*drv*11, post=1/(1+drv*1.6), os=t>=8&&t<=10; let g;
      if(os) g=Math.tan(Math.PI*f/(2*SR)); else g=Math.tan(Math.PI*f/SR);
      const w0=this.w;
      for(let ch=0;ch<2;ch++){ const x=X[ch], s=this.s[ch];
        if(t<=7){ const kq=2-1.96*res, a1=1/(1+g*(g+kq)), two=t===1||t===3||t===5, k2=two?1.6-0.5*res:0, c1=1/(1+g*(g+k2));
          for(let i=0;i<k;i++){ const d=x[i]; let v=drv>0?sat(d*pre)*post*1.6:d;
            let v3=v-s[1], v1=a1*(s[0]+g*v3), v2=s[1]+g*v1; s[0]=2*v1-s[0]; s[1]=2*v2-s[1]; const H=v-kq*v1-v2;
            let y; switch(t){ case 0: case 1: y=v2; break; case 2: case 3: y=H; break; case 4: case 5: y=v1*(kq*0.55+0.4); break; case 6: y=v2+H; break; default: y=v+v1*res*(0.35+kq)*1.6; }
            if(two){ v3=y-s[3]; v1=c1*(s[2]+g*v3); v2=s[3]+g*v1; s[2]=2*v1-s[2]; s[3]=2*v2-s[3]; y=t===1?v2:t===3?y-k2*v1-v2:v1*k2; }
            x[i]=d+(y-d)*mix; } }
        else if(t===8||t===9){ /* 4-pole: 8 = transistor ladder (thick, saturates at the input), 9 = OTA style (each stage softens) */
          const G=g/(1+g), G2=G*G, G4=G2*G2, kr=res*(t===8?4.15:4.05), i1=1/(1+g), comp=1+kr*(t===8?0.28:0.45), pr=pre*(t===8?0.9:0.7), po=t===8?1.25:1.45;
          for(let i=0;i<k;i++){ const d=x[i]; let y=0;
            for(let o=0;o<2;o++){ const S=(G2*G*s[0]+G2*s[1]+G*s[2]+s[3])*i1, inp=d*pr*comp; let u=sat((inp-kr*S)/(1+kr*G4));
              for(let q=0;q<4;q++){ const v=(u-s[q])*G, l=v+s[q]; s[q]=l+v; u=l; if(t===9) s[q]=s[q]*0.98+sat(s[q])*0.02; } y+=u*0.5; }
            x[i]=d+(y*po*(drv>0?post*1.3:1)-d)*mix; } }
        else if(t===10){ /* dirty two-pole: the resonance itself is clipped, so it barks instead of whistling */
          const kq=2-2.06*res; for(let i=0;i<k;i++){ const d=x[i], v=d*pre*1.2; let y=0;
            for(let o=0;o<2;o++){ const bp=sat(s[0]*1.4)/1.4, fb=bp*kq, h=(v-fb-g*s[0]-s[1])/(1+g*g), v1=g*h+s[0], v2=g*v1+s[1]; s[0]=cl(g*h+v1,-6,6); s[1]=cl(g*v1+v2,-6,6); y+=v2*0.5; }
            x[i]=d+(sat(y*1.1)*(0.6+0.6*post)-d)*mix; } }
        else if(t<=12){ const D=this.d[ch], len=cl(SR/f,2,4090), fb=(t===11?1:-1)*res*0.985; let w=w0;
          for(let i=0;i<k;i++){ const d=x[i]; let r=w-len; if(r<0) r+=4096; const r0=r|0, fr=r-r0, z=D[r0]+(D[(r0+1)&4095]-D[r0])*fr; s[0]+=(z-s[0])*(0.85-0.5*drv); const y=d+s[0]*fb; D[w]=sat(y*0.5)*2; w=(w+1)&4095; x[i]=d+((y+s[0]*(t===11?0.5:-0.5))*(1-0.35*res)-d)*mix; } this.w=ch?w:w0; }
        else if(t===13){ const a=(g-1)/(g+1); for(let i=0;i<k;i++){ const d=x[i]; let u=sat((d*(drv>0?pre*0.5+0.5:1)+s[8]*res*0.9)); for(let q=0;q<6;q++){ const y=a*u+s[q]; s[q]=u-a*y; u=y; } s[8]=u; x[i]=d+((d+u)*0.7-d)*mix; } }
        else { const pos=cl((Math.log2(f/80))/7,0,0.999)*4, vi=pos|0, vf=pos-vi, q=0.32-0.24*res; let gs=this.vg||(this.vg=new Float64Array(9));
          if(ch===0) for(let q3=0;q3<3;q3++){ const ff=VOW[vi][q3]*Math.pow(VOW[vi+1][q3]/VOW[vi][q3],vf), G=Math.tan(Math.PI*Math.min(ff,SR*0.45)/SR); gs[q3*3]=G; gs[q3*3+1]=1/(1+G*(G+q)); }
          for(let i=0;i<k;i++){ const d=x[i], v=drv>0?sat(d*pre)*post*1.6:d; let y=0; for(let q3=0;q3<3;q3++){ const G=gs[q3*3], v3=v-s[q3*2+1], v1=gs[q3*3+1]*(s[q3*2]+G*v3), v2=s[q3*2+1]+G*v1; s[q3*2]=2*v1-s[q3*2]; s[q3*2+1]=2*v2-s[q3*2+1]; y+=v1*q*(q3===0?1.6:q3===1?1.2:0.8); } x[i]=d+(y*1.7-d)*mix; } }
      }
      for(const s of this.s) for(let i=0;i<9;i++) if(!(Math.abs(s[i])<1e3)) s[i]=0;
    }
  }

  class Osc{
    constructor(x,s,D,note){ this.x=x; const n=this.n=cl(s[x+'Uni']|0||1,1,16); this.ph=new Float64Array(n); this.rt=new Float64Array(n).fill(1); this.gl=new Float32Array(n); this.gr=new Float32Array(n);
      const r=D[IX[x+'PhR']], p0=D[IX[x+'Ph']]; for(let u=0;u<n;u++) this.ph[u]=(p0+Math.random()*r)%1; this.w1=Math.max(0,WARP.indexOf(s[x+'X1'])); this.w2=Math.max(0,WARP.indexOf(s[x+'X2'])); this.key=''; this.ff=-1; this.oct=(s[x+'Oct']|0)*12; this.route=+s[x+'R']; this.lv=-1; this.pl=0; this.pr=0; this.dr=0; }
    set(D){ const x=this.x, d=D[IX[x+'Det']], w=D[IX[x+'Wid']], b=D[IX[x+'Bl']]; if(d===this.d&&w===this.w&&b===this.b) return; this.d=d; this.w=w; this.b=b; const n=this.n; let sum=0;
      for(let u=0;u<n;u++){ const t=n>1?2*u/(n-1)-1:0, a=Math.abs(t), g=(a<0.35?1:b); this.rt[u]=p2(d*d*110*t/1200); const pan=n>1?(u&1?1:-1)*Math.max(a,0.25)*w*(n===2?(1):1):0, q=(pan+1)*Math.PI/4; this.gl[u]=g*Math.cos(q)*1.4142; this.gr[u]=g*Math.sin(q)*1.4142; sum+=g*g; }
      const k=1/Math.sqrt(sum); for(let u=0;u<n;u++){ this.gl[u]*=k; this.gr[u]*=k; } }
    run(T,f,pos,a1,a2,k,out,fmA,fmB){
      const L=out[0], R=out[1]; for(let i=0;i<k;i++) L[i]=R[i]=0; if(!T) return;
      const w1=this.w1, w2=this.w2, W=w1||w2; let mult=1; for(const [w,a] of [[w1,a1],[w2,a2]]) if(w===1) mult*=1+a*7; else if(w>=2&&w<=5) mult*=1+a*3; else if(w===8) mult*=1+a*1.5;
      let l=Math.ceil(Math.log2(1024*f*mult/(0.6*SR))); l=l<0?0:l>LV-1?LV-1:l; const TB=T.lev[l], F=T.F, pf=cl(pos,0,1)*(F-1); let fi=pf|0; if(fi>F-2) fi=Math.max(0,F-2); const ft=F>1?pf-fi:0; let f0=ft, st=0; if(this.fi===fi&&this.ff>=0){ f0=this.ff; st=(ft-f0)/k; } this.fi=fi; this.ff=ft;
      const o0=fi*(N+1), o1=F>1?o0+N+1:o0, inc0=f/SR;
      for(let u=0;u<this.n;u++){ let ph=this.ph[u]; const inc=inc0*this.rt[u], gl=this.gl[u], gr=this.gr[u]; let fr=f0;
        if(!W){ for(let i=0;i<k;i++){ const x=ph*N, j=x|0, z=x-j, p=o0+j, q=o1+j, a=TB[p]+(TB[p+1]-TB[p])*z, b=TB[q]+(TB[q+1]-TB[q])*z, s=a+(b-a)*fr; L[i]+=s*gl; R[i]+=s*gr; fr+=st; ph+=inc; if(ph>=1) ph-=1; } }
        else for(let i=0;i<k;i++){ let p=ph, am=1;
          for(let e=0;e<2;e++){ const w=e?w2:w1; if(!w) continue; const a=e?a2:a1;
            switch(w){ case 1: { const m=1+a*7, e0=Math.min(ph,1-ph)/(2*inc); if(e0<1&&a>0.002) am*=e0; p=p*m; p-=Math.floor(p); break; }
              case 2: { const g=1+a*a*24; p=p/(p+(1-p)*g); break; } case 3: { const g=1/(1+a*a*24); p=p/(p+(1-p)*g); break; }
              case 4: { const d=0.5+a*0.47; p=p<d?p*0.5/d:0.5+(p-d)*0.5/(1-d); break; } case 5: { p=p/(1-a*0.92); if(p>=1) p=0; break; }
              case 6: p+=a*((p<0.5?2*p:2-2*p)-p); if(p>=1) p=0.999999; break; case 7: { const q=p2(8-6*a); if(a>0.002) p=Math.floor(p*q)/q; break; }
              case 10: case 11: case 12: case 13: p+=(e?fmB:fmA)[i]*a*a*4; p-=Math.floor(p); break; } }
          const x=p*N, j=x|0, z=x-j, P=o0+j, Q=o1+j, A=TB[P]+(TB[P+1]-TB[P])*z, B=TB[Q]+(TB[Q+1]-TB[Q])*z; let s=(A+(B-A)*fr)*am;
          for(let e=0;e<2;e++){ const w=e?w2:w1, a=e?a2:a1; if(w===8) s=a>0.002?Math.sin(s*(1+a*5)*1.5708):s; else if(w===9){ const q=p2(7-6*a); s=a>0.002?Math.round(s*q)/q:s; } else if(w>=14) s*=1-a+a*(e?fmB:fmA)[i]*1.4; }
          L[i]+=s*gl; R[i]+=s*gr; fr+=st; ph+=inc; if(ph>=1) ph-=1; }
        this.ph[u]=ph; }
    }
  }

  class MV{ /* one note */
    constructor(C,note,vel,o){ this.note=note; this.vel=vel; this.bpm=o.bpm||120; this.S=new Float32Array(SRC.length); this.V=new Float32Array(SRC.length).fill(1); this.left=0; this.done=false; this.rel=false; this.bend=0; this.wheel=o.wheel||0; this.cut=-1;
      this.S[SI.vel]=vel; this.S[SI.note]=cl((note-60)/96+0.5,0,1); this.S[SI.rand]=Math.random(); this.vr=[0,0,0,0].map(()=>Math.random()*2-1); this.walk=new Float64Array(3); this.wt=new Float64Array(3); this.wn=0;
      this.es=new Int8Array(6); this.ep=new Float64Array(6); this.ev=new Float64Array(6); this.er=new Float64Array(6); if(o.legato){ this.es[0]=3; this.ev[0]=1; } this.lt=0; this.lp=new Float64Array(8); this.ls=new Float64Array(8).fill(-1);
      this.rp=[1,1]; this.ra=[Math.random(),Math.random()]; this.rb=[Math.random(),Math.random()]; this.from=o.from!=null?o.from:note; this.gt=0; this.amp=0; this.da=0; this.sph=0; this.nz=new Float64Array(4); this.load(C,true); }
    load(C,first){ this.C=C; this.s=C.s; const s=C.s, M=this.M=Float32Array.from(C.B), D=this.D=new Float64Array(NP); for(let i=0;i<NP;i++) D[i]=dec(i,M[i]); this.dst=[...new Set(C.m.map(m=>m[1]))]; this.use=new Set([0]); C.m.forEach(m=>{ this.use.add(m[0]); if(m[4]>=0) this.use.add(m[4]); });
      const old=this.o||{}; this.o={}; for(const x of ['a','b','c']) if(s[x+'On']){ const n=new Osc(x,s,D,this.note), p=old[x]; if(p){ for(let u=0;u<n.n;u++) if(u<p.n) n.ph[u]=p.ph[u]; n.pl=p.pl; n.pr=p.pr; } this.o[x]=n; }
      const F=this.f||[]; this.f=[1,2].map(i=>{ if(!s['f'+i+'On']) return null; const t=s['f'+i+'T'], p=F[i-1]; return p&&FT[p.t]===t?p:new Filt(t); });
      if(first) for(let i=0;i<8;i++){ this.lp[i]=s['l'+(i+1)+'Mode']==='free'?Math.random():0; }
      this.sr=+s.sR; this.nr=+s.nR; this.sg=this.sg||0; this.ng=this.ng||0; }
    off(){ if(!this.rel){ this.rel=true; for(let i=0;i<6;i++) if(this.es[i]<5){ this.er[i]=this.ev[i]; this.es[i]=5; this.ep[i]=0; } } }
    env(i,dt){ const b=IX['e'+(i+1)+'Del'], D=this.D, k=D[b+6]*5, var1=1+this.vr[0]*D[IX.drift]*0.12, cv=x=>Math.abs(k)<0.05?x:(1-Math.exp(-k*x))/(1-Math.exp(-k)); let g=0;
      while(dt>0&&g++<8){ const st=this.es[i]; if(st===4){ this.ev[i]=D[b+4]; return; } if(st===6){ this.ev[i]=0; return; }
        const T=(st===0?D[b]:st===1?D[b+1]:st===2?D[b+2]:st===3?D[b+3]:D[b+5])*var1; let rem=T*(1-this.ep[i]); if(st===5&&T<0.004) rem=0.004*(1-this.ep[i]);
        if(rem<=dt||T<=0&&st!==5){ dt-=Math.max(0,rem); this.ep[i]=0; this.es[i]=st===5?6:st+1; this.ev[i]=st===0?0:st===3?D[b+4]:st===5?0:1; if(st===5) return; }
        else { this.ep[i]+=dt/Math.max(T,st===5?0.004:1e-6); dt=0; const p=this.ep[i], S=D[b+4]; this.ev[i]=st===0?0:st===1?cv(p):st===2?1:st===3?1-(1-S)*cv(p):this.er[i]*(1-cv(p)); } } }
    tick(){ const dt=TICK/SR, S=this.S, D=this.D, C=this.C, s=this.s; this.lt+=dt;
      for(let i=0;i<6;i++) if(this.use.has(i)){ this.env(i,dt); S[i]=this.ev[i]; }
      for(let i=0;i<8;i++) if(this.use.has(6+i)){ const l='l'+(i+1), b=IX[l+'Rate'], sy=s[l+'Sync'], r=DIV[sy]?this.bpm/60/DIV[sy]:D[b]; let p=this.lp[i]+r*dt; if(s[l+'Mode']==='once') p=Math.min(p,1); else p-=Math.floor(p); this.lp[i]=p;
          let q=p+D[b+2]; q=s[l+'Mode']==='once'?Math.min(q,1):q-Math.floor(q); const T=C.L[i], x=q*256, j=x|0; let v=j>=256?T[256]:T[j]+(T[j+1]-T[j])*(x-j); const sm=D[b+3]; if(sm>0.001){ if(this.ls[i]<0) this.ls[i]=v; this.ls[i]+=(v-this.ls[i])*(1-Math.exp(-dt/(sm*sm*0.4))); v=this.ls[i]; }
          S[6+i]=v; const fd=D[b+1]; this.V[6+i]=fd>0.001?Math.min(1,this.lt/fd):1; }
      for(let i=0;i<2;i++) if(this.use.has(14+i)){ this.rp[i]+=D[IX['r'+(i+1)+'Rate']]*dt; if(this.rp[i]>=1){ this.rp[i]-=Math.floor(this.rp[i]); this.ra[i]=this.rb[i]; this.rb[i]=Math.random(); } const p=this.rp[i]; S[14+i]=s['r'+(i+1)+'Ty']==='hold'?this.rb[i]:this.ra[i]+(this.rb[i]-this.ra[i])*p*p*(3-2*p); }
      S[SI.wheel]=this.wheel; for(let i=0;i<4;i++) S[SI.m1+i]=C.B[IX.m1+i];
      const M=this.M, B=C.B; for(const d of this.dst) M[d]=B[d];
      for(const m of C.m){ let v=S[m[0]]; if(m[5]!==1) v=Math.pow(v,m[5]); if(m[3]) v=v*2-1; v*=m[2]*this.V[m[0]]; if(m[4]>=0) v*=S[m[4]]*this.V[m[4]]; M[m[1]]+=v; }
      for(const d of this.dst) D[d]=dec(d,M[d]);
      /* drift: each voice is built slightly differently and wanders a little */
      const dr=D[IX.drift]; if(--this.wn<=0){ this.wn=(0.15+Math.random()*0.35)/dt|0; for(let i=0;i<3;i++) this.wt[i]=Math.random()*2-1; } for(let i=0;i<3;i++) this.walk[i]+=(this.wt[i]-this.walk[i])*0.0015;
      const gl=D[IX.glide]; let pn=this.note; if(this.from!==this.note&&gl>0.001&&this.gt<1){ this.gt+=dt/gl; const x=Math.min(1,this.gt); pn=this.from+(this.note-this.from)*(1-(1-x)*(1-x)); }
      this.pn=pn+D[IX.tune]+this.bend/100;
      let k=0; for(const x in this.o){ const o=this.o[x], b=IX[x+'Pos']; o.set(D); o.f=hz(this.pn+o.oct+D[b+3]+D[b+4]/100+dr*(this.vr[1+k]*0.09+this.walk[k]*0.16)); if(o.f>SR*0.45) o.f=SR*0.45; const g=D[b+1]*D[b+1]*0.5, q=(D[b+2]+1)*Math.PI/4; o.gl1=g*Math.cos(q)*1.4142; o.gr1=g*Math.sin(q)*1.4142; if(this.lt<=dt*1.5){ o.pl=o.gl1; o.pr=o.gr1; } o.dl=(o.gl1-o.pl)/TICK; o.dr=(o.gr1-o.pr)/TICK; k++; }
      for(let i=0;i<2;i++) if(this.f[i]){ const b=IX['f'+(i+1)+'Cut']; this['fc'+i]=hz(D[b]+(this.pn-60)*D[b+3]+dr*this.vr[3]*3.5); }
      const vg=1-D[IX.velA]*(1-Math.pow(this.vel,1.25)), v=D[IX.vol], tgt=this.ev[0]*vg*v*v*2.4; this.da=(tgt-this.amp)/TICK; const q=(D[IX.pan]+1)*Math.PI/4; this.gL=Math.cos(q)*1.4142; this.gR=Math.sin(q)*1.4142;
      this.sgt=s.sOn?D[IX.sLvl]*D[IX.sLvl]*0.55:0; this.ngt=s.nOn?D[IX.nLvl]*D[IX.nLvl]*0.5:0; if(this.lt<=dt*1.5){ this.sg=this.sgt; this.ng=this.ngt; } this.dsg=(this.sgt-this.sg)/TICK; this.dng=(this.ngt-this.ng)/TICK;
      if(this.es[0]===6) this.end=true; }
    fmSrc(w,x){ const k=(w===10||w===14)?'b':(w===11||w===15)?'c':w===12?'s':w===13?'n':''; if(k==='s') return SU; if(k==='n') return NO; if(k&&k!==x&&this.o[k]&&(x==='a'||(x==='b'&&k==='c'))) return BUF[k][0]; return ZERO; }
    render(L,R,i0,n){ let i=i0; const e=i0+n;
      while(i<e){ if(this.end){ this.done=true; return; } if(this.left===0){ this.tick(); this.left=TICK; } const k=Math.min(e-i,this.left), D=this.D, s=this.s;
        for(let c=0;c<2;c++) for(let j=0;j<k;j++) B1[c][j]=B2[c][j]=DR[c][j]=0;
        if(s.sOn){ const f=hz(this.pn+(s.sOct|0)*12)/SR; let p=this.sph; const t=s.sSh; for(let j=0;j<k;j++){ let v; if(t==='sine') v=Math.sin(p*6.283185); else if(t==='tri') v=1-4*Math.abs(((p+0.75)%1)-0.5); else { const bl=(x)=>x<f?(x/=f,x+x-x*x-1):x>1-f?(x=(x-1)/f,x*x+x+x+1):0; if(t==='saw') v=2*p-1-bl(p); else v=(p<0.5?1:-1)+bl(p)-bl((p+0.5)%1); v*=0.7; } SU[j]=v; p+=f; if(p>=1) p-=1; } this.sph=p; } else SU.fill(0);
        if(s.nOn){ const z=this.nz, col=D[IX.nCol], lp=col<0.7?1-Math.exp(-6.283*200*p2(col/0.7*6.5)/SR):1, hp=col>0.7?1-Math.exp(-6.283*100*p2((col-0.7)/0.3*6)/SR):0; for(let j=0;j<k;j++){ let v=Math.random()*2-1; z[0]+=(v-z[0])*lp; v=lp<1?z[0]*(1+(1-lp)*1.5):v; if(hp){ z[1]+=(v-z[1])*hp; v-=z[1]; } NO[j]=v; } } else NO.fill(0);
        for(const x of ['c','b','a']){ const o=this.o[x]; if(!o) continue; const b=IX[x+'Pos'], T=BANK.get(s[x+'T']); o.run(T,o.f,D[b],D[b+8],D[b+9],k,BUF[x],this.fmSrc(o.w1,x),this.fmSrc(o.w2,x)); }
        for(const x in this.o){ const o=this.o[x], bl=BUF[x][0], br=BUF[x][1], r=o.route; for(let j=0;j<k;j++){ const l=bl[j]*o.pl, q=br[j]*o.pr; o.pl+=o.dl; o.pr+=o.dr; if(r===0){ DR[0][j]+=l; DR[1][j]+=q; } if(r&1){ B1[0][j]+=l; B1[1][j]+=q; } if(r&2){ B2[0][j]+=l; B2[1][j]+=q; } } }
        for(let j=0;j<k;j++){ const a=SU[j]*this.sg, b=NO[j]*this.ng; this.sg+=this.dsg; this.ng+=this.dng; if(a){ if(this.sr===0){ DR[0][j]+=a; DR[1][j]+=a; } if(this.sr&1){ B1[0][j]+=a; B1[1][j]+=a; } if(this.sr&2){ B2[0][j]+=a; B2[1][j]+=a; } } if(b){ if(this.nr===0){ DR[0][j]+=b; DR[1][j]+=b; } if(this.nr&1){ B1[0][j]+=b; B1[1][j]+=b; } if(this.nr&2){ B2[0][j]+=b; B2[1][j]+=b; } } }
        const f1=IX.f1Cut, f2=IX.f2Cut; if(this.f[0]) this.f[0].run(B1,k,this.fc0,D[f1+1],D[f1+2],D[f1+4]); if(!s.fPar) for(let c=0;c<2;c++) for(let j=0;j<k;j++){ B2[c][j]+=B1[c][j]; B1[c][j]=0; } if(this.f[1]) this.f[1].run(B2,k,this.fc1,D[f2+1],D[f2+2],D[f2+4]);
        for(let j=0;j<k;j++){ let a=this.amp; this.amp+=this.da; if(this.cut>=0){ this.cut-=1/(0.006*SR); if(this.cut<=0){ this.done=true; return; } a*=this.cut; } L[i+j]+=(B1[0][j]+B2[0][j]+DR[0][j])*a*this.gL; R[i+j]+=(B1[1][j]+B2[1][j]+DR[1][j])*a*this.gR; }
        this.left-=k; i+=k; } }
  }

  class Bank extends AudioWorkletProcessor{ constructor(o){ super(); for(const t of o.processorOptions.tables) BANK.set(t.id,t); } process(){ return false; } }
  registerProcessor('sk-morph-bank',Bank);

  class Live extends AudioWorkletProcessor{
    static get parameterDescriptors(){ return [{name:'gate',defaultValue:1,automationRate:'k-rate'},{name:'bend',defaultValue:0,automationRate:'k-rate'},{name:'wheel',defaultValue:0,automationRate:'k-rate'}]; }
    constructor(o){ super(); const p=this.p=o.processorOptions; this.v=null; this.C=p.C; this.watch=p.watch; this.wc=0; this.dead=false; this.port.onmessage=e=>{ const m=e.data; if(m.stop){ this.dead=true; return; } if(m.C){ this.C=m.C; if(this.v) this.v.load(m.C); } if(m.watch!=null) this.watch=m.watch; }; }
    process(_,out,par){ if(this.dead||par.gate[0]<0) return false; const L=out[0][0], R=out[0][1]||L; let i=0; const end=currentTime+L.length/SR;
      if(!this.v){ if(this.p.t0>=end) return true; i=cl(Math.round((this.p.t0-currentTime)*SR),0,L.length-1); this.v=new MV(this.C,this.p.n,this.p.v,Object.assign({wheel:par.wheel[0]},this.p)); }
      const v=this.v; v.bend=par.bend[0]; v.wheel=cl(par.wheel[0],0,1); if(par.gate[0]<0.5) v.off(); v.render(L,R,i,L.length-i);
      if(this.watch&&(this.wc-=L.length)<=0){ this.wc=SR/40; this.port.postMessage({S:v.S.slice(),M:v.M.slice(),lp:Array.from(v.lp),es:Array.from(v.es),ep:Array.from(v.ep)}); }
      if(v.done){ this.port.postMessage({done:1}); return false; } return true; }
  }
  registerProcessor('sk-morph',Live);

  class Poly extends AudioWorkletProcessor{ constructor(o){ super(); const p=o.processorOptions; for(const t of p.tables) BANK.set(t.id,t); this.C=p.C; this.q=p.notes; this.i=0; this.v=[]; this.bpm=p.bpm; }
    process(_,out){ const L=out[0][0], R=out[0][1], n=L.length, end=currentTime+n/SR, at=t=>cl(Math.round((t-currentTime)*SR),0,n);
      while(this.i<this.q.length&&this.q[this.i].t<end){ const e=this.q[this.i++], v=new MV(this.C,e.n,e.v,{bpm:this.bpm,from:e.from,legato:e.legato}); v.e=e; v.i0=at(e.t); this.v.push(v); }
      for(const v of this.v){ let a=v.i0||0; v.i0=0; const e=v.e, evs=[]; if(!v.rel&&e.r<end) evs.push([Math.max(a,at(e.r)),0]); if(v.cut<0&&e.x<end) evs.push([Math.max(a,at(e.x)),1]); evs.sort((x,y)=>x[0]-y[0]); for(const [j,k] of evs){ if(j>a){ v.render(L,R,a,j-a); a=j; } if(k) v.cut=1; else v.off(); } if(!v.done&&a<n) v.render(L,R,a,n-a); }
      this.v=this.v.filter(v=>!v.done); return this.v.length>0||this.i<this.q.length; } }
  registerProcessor('sk-morph-poly',Poly);

  /* the synth's own effects, shared by all of its notes */
  class Fx extends AudioWorkletProcessor{
    constructor(o){ super(); this.bpm=o.processorOptions.bpm; const ms=s=>Math.ceil(s*SR); this.ch=[new Float32Array(ms(0.06)),new Float32Array(ms(0.06))]; this.cw=0; this.cp=0; this.dl=[new Float32Array(ms(4.2)),new Float32Array(ms(4.2))]; this.dw=0; this.dt=0; this.dz=[0,0];
      this.ap=[new Float64Array(6),new Float64Array(6)]; this.pf=[0,0]; this.pp=0; this.pre=[0,1].map(c=>[0.0047,0.0113].map(t=>({b:new Float32Array(ms(t*(c?1.07:1))),i:0})));
      this.rl=[0.0297,0.0371,0.0411,0.0437,0.0533,0.0617,0.0683,0.0791].map(t=>({b:new Float32Array(ms(t*2.2)+40),t,i:0,z:0,h:0})); this.rp=0; this.cb=[0,1,2].map(()=>0); this.xo=[new Float64Array(4),new Float64Array(4)]; this.eq=[new Float64Array(2),new Float64Array(2)]; this.dc=new Float64Array(4); this.cr=[[0,0],[0,0]]; this.rm=0; this.quiet=1e9; this.load(o.processorOptions.C); this.port.onmessage=e=>{ if(e.data.stop) this.dead=true; if(e.data.bpm) this.bpm=e.data.bpm; if(e.data.C) this.load(e.data.C); }; }
    load(C){ this.s=C.s; const M=Float32Array.from(C.B); for(const m of C.m) if(m[0]>=SI.m1){ let v=Math.pow(C.B[IX.m1+m[0]-SI.m1],m[5]); if(m[3]) v=v*2-1; M[m[1]]+=v*m[2]; } const D={}; for(let i=IX.dsDrv;i<NP;i++) D[DEFS[i][0]]=dec(i,M[i]); this.D=D; }
    process(inp,out){ if(this.dead) return false; const I=inp[0], L=out[0][0], R=out[0][1], n=L.length, s=this.s, D=this.D; let pk=0;
      if(I&&I.length){ const a=I[0], b=I[1]||I[0]; for(let i=0;i<n;i++){ L[i]=a[i]; R[i]=b[i]; const q=Math.abs(a[i])+Math.abs(b[i]); if(q>pk) pk=q; } }
      if(pk<1e-6&&this.quiet>SR*1.5) return true;
      const X=[L,R];
      if(s.dsOn){ const g=1+D.dsDrv*D.dsDrv*30, mx=D.dsMix, ty=s.dsTy, po=1/Math.pow(g,0.45); for(let c=0;c<2;c++){ const x=X[c]; for(let i=0;i<n;i++){ const d=x[i]; let v=d*g; if(ty==='hard') v=v>0.8?0.8:v<-0.8?-0.8:v; else if(ty==='fold') v=Math.sin(v*1.5); else if(ty==='tube'){ v+=0.25; v=(v>0?1-Math.exp(-v):-1.4*(1-Math.exp(v/1.4)))-0.2212; const y=v-this.dc[c]+0.999*this.dc[c+2]; this.dc[c]=v; this.dc[c+2]=y; v=y; } else if(ty==='crush'){ const q=p2(9-7*D.dsDrv); v=Math.round(d*q*2)/(q*2); x[i]=d+(v-d)*mx; continue; } else v=sat(v); x[i]=d+(v*po*1.3-d)*mx; } } }
      if(s.eqOn){ const lo=Math.pow(10,D.eqLo/20)-1, hi=Math.pow(10,D.eqHi/20)-1, a=1-Math.exp(-6.283*180/SR), b=1-Math.exp(-6.283*4200/SR); for(let c=0;c<2;c++){ const x=X[c], z=this.eq[c]; for(let i=0;i<n;i++){ const d=x[i]; z[0]+=(d-z[0])*a; z[1]+=(d-z[1])*b; x[i]=d+z[0]*lo+(d-z[1])*hi; } } }
      if(s.chOn){ const len=this.ch[0].length, dp=D.chDep*0.005*SR, base=0.009*SR, m=D.chMix; let w=this.cw, p=this.cp; for(let i=0;i<n;i++){ const l=L[i], r=R[i]; this.ch[0][w]=l; this.ch[1][w]=r; let yl=0, yr=0; for(let q=0;q<3;q++){ const a=6.283185*(p+q/3), t1=base*(1+q*0.35)+dp*(1+Math.sin(a)), t2=base*(1+q*0.35)+dp*(1+Math.sin(a+1.9)); let u=w-t1; if(u<0) u+=len; let j=u|0, f=u-j; yl+=this.ch[0][j]+(this.ch[0][(j+1)%len]-this.ch[0][j])*f; u=w-t2; if(u<0) u+=len; j=u|0; f=u-j; yr+=this.ch[1][j]+(this.ch[1][(j+1)%len]-this.ch[1][j])*f; } L[i]=l*(1-m*0.5)+yl*0.5*m; R[i]=r*(1-m*0.5)+yr*0.5*m; if(++w>=len) w=0; p+=D.chRate/SR; } this.cw=w; this.cp=p%1; }
      if(s.phOn){ const m=D.phMix; for(let i=0;i<n;i+=16){ this.pp+=D.phRate*16/SR; for(let c=0;c<2;c++){ const f=300*p2((0.5+0.5*Math.sin(6.283185*(this.pp+c*0.18)))*D.phDep*4.5), g=Math.tan(Math.PI*Math.min(f,SR*0.4)/SR), a=(g-1)/(g+1), z=this.ap[c], x=X[c]; for(let j=i;j<Math.min(n,i+16);j++){ const d=x[j]; let u=d+this.pf[c]*D.phFb*0.85; for(let q=0;q<6;q++){ const y=a*u+z[q]; z[q]=u-a*y; u=y; } this.pf[c]=u; x[j]=d*(1-m*0.5)+u*m*0.5*1.4; } } } this.pp%=1; }
      if(s.cpOn){ const am=D.cpAmt, a1=1-Math.exp(-6.283*140/SR), a2=1-Math.exp(-6.283*2600/SR), at=1-Math.exp(-1/(0.004*SR)), re=1-Math.exp(-1/(0.09*SR)), G=[1,1,1]; for(let i=0;i<n;i++){ const b=[0,0,0,0,0,0]; for(let c=0;c<2;c++){ const z=this.xo[c], d=X[c][i]; z[0]+=(d-z[0])*a1; const h=d-z[0]; z[1]+=(h-z[1])*a2; b[c]=z[0]; b[2+c]=z[1]; b[4+c]=h-z[1]; } let l=0, r=0; for(let q=0;q<3;q++){ const e=Math.max(Math.abs(b[q*2]),Math.abs(b[q*2+1])); this.cb[q]+=(e-this.cb[q])*(e>this.cb[q]?at:re); const th=q===2?0.07:0.14, x=this.cb[q]+0.004; let g=Math.pow(th/x,x>th?0.7:0.42); g=g>6?6:g; g=1+(g-1)*am; l+=b[q*2]*g; r+=b[q*2+1]*g; } const mk=1+am*0.5; L[i]=l*mk; R[i]=r*mk; } }
      if(s.dlOn){ const len=this.dl[0].length, tt=cl((DIV[s.dlSync]?DIV[s.dlSync]*60/this.bpm:D.dlTime),0.005,4)*SR, fb=D.dlFb*0.95, a=1-Math.exp(-6.283*500*p2(D.dlTone*5)/SR), m=D.dlMix; if(!this.dt) this.dt=tt; let w=this.dw; const pp=s.dlPing; for(let i=0;i<n;i++){ this.dt+=(tt-this.dt)*0.0004; let u=w-this.dt; if(u<0) u+=len; const j=u|0, f=u-j, j1=(j+1)%len, yl=this.dl[0][j]+(this.dl[0][j1]-this.dl[0][j])*f, yr=this.dl[1][j]+(this.dl[1][j1]-this.dl[1][j])*f; this.dz[0]+=(yl-this.dz[0])*a; this.dz[1]+=(yr-this.dz[1])*a; if(pp){ this.dl[0][w]=(L[i]+R[i])*0.5+this.dz[1]*fb; this.dl[1][w]=this.dz[0]*(fb||1); } else { this.dl[0][w]=L[i]+this.dz[0]*fb; this.dl[1][w]=R[i]+this.dz[1]*fb; } L[i]+=yl*m*1.1; R[i]+=yr*m*1.1; if(++w>=len) w=0; } this.dw=w; }
      if(s.rvOn){ const m=D.rvMix, sz=0.45+D.rvSize*1.55, a=1-Math.exp(-6.283*900*p2(D.rvTone*4)/SR), ln=this.rl, k=ln.map(l=>Math.pow(10,-3*l.t*sz/D.rvDec)); this.rm+=n/SR*0.6; const T=ln.map((l,q)=>Math.min(l.b.length-2,l.t*sz*SR+(1+Math.sin(6.283*(this.rm+q/8)))*7)); if(!this.rT) this.rT=T; const st=T.map((t,q)=>(t-this.rT[q])/n), tm=this.rT.slice(); this.rT=T; const y=this.ry||(this.ry=new Float64Array(8));
        for(let i=0;i<n;i++){ const inS=[L[i],R[i]]; for(let c=0;c<2;c++) for(const p of this.pre[c]){ const z=p.b[p.i], v=inS[c]-z*0.6; p.b[p.i]=v; inS[c]=z+v*0.6; if(++p.i>=p.b.length) p.i=0; } let sum=0; for(let q=0;q<8;q++){ const l=ln[q], B=l.b; tm[q]+=st[q]; let u=l.i-tm[q]; if(u<0) u+=B.length; const j=u|0, f=u-j, v=B[j]+(B[j+1>=B.length?0:j+1]-B[j])*f; l.z+=(v-l.z)*a; y[q]=l.z*k[q]; sum+=y[q]; } sum*=0.25; for(let q=0;q<8;q++){ const l=ln[q]; let v=inS[q&1]*0.5+y[q]-sum; l.h+=(v-l.h)*0.006; l.b[l.i]=v-l.h+1e-20; if(++l.i>=l.b.length) l.i=0; } const wl=(y[0]-y[2]+y[4]-y[6]+y[1]*0.3)*0.9, wr=(y[1]-y[3]+y[5]-y[7]+y[0]*0.3)*0.9; L[i]=L[i]*(1-m*0.45)+wl*m*1.3; R[i]=R[i]*(1-m*0.45)+wr*m*1.3; } }
      let op=0; for(let i=0;i<n;i++){ if(!(Math.abs(L[i])<50)) L[i]=0; if(!(Math.abs(R[i])<50)) R[i]=0; const q=Math.abs(L[i])+Math.abs(R[i]); if(q>op) op=q; } this.quiet=op<2e-5&&pk<1e-6?this.quiet+n:0; return true; }
  }
  registerProcessor('sk-morph-fx',Fx);
}
