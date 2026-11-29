/* ================= Load trains and envelopes =================
   Rules copied from Ftool 4.01 and checked value by value in session 4 (DEVNOTES "Load trains"):
   - the train moves along a path of selected members, in both directions, and may stand partly (or wholly) off the path; loads off the path do nothing;
   - concentrated loads are always present; a "single load car" applies q over [xa, xb] whatever the sign of the influence line;
     a "full/empty car" applies q where the influence line has the favorable sign and q' where it has the other sign;
   - live loads act only where the influence line has the favorable sign: Interior inside the train length, Exterior everywhere else;
   - the impact factor multiplies every train load; the envelope adds the static results when "Add static load results to load-train envelope" is checked.
   Loads are stored as Ftool stores them (negative = downward) and act vertically. */
const Z6=[0,0,0,0,0,0];
/* Order the selected members into one continuous path. As in Ftool, the path coordinate is the horizontal projection (an inclined
   path of 8 m span is "Total path length: 8.00 m"), so the path must run left to right without turning back and with no vertical member.
   Returns {segs:[{r,dir,s0}], Lp, x0, sOf(r,a)} or null. */
function trainPath(S,ids){ const recs=ids.map(id=>S.rm.get(id)).filter(Boolean); if(!recs.length||recs.length!==ids.length) return null;
  const deg=new Map(); recs.forEach(r=>{ for(const n of [r.m.i,r.m.j]) deg.set(n,(deg.get(n)||0)+1); });
  if([...deg.values()].some(d=>d>2)) return null; const ends=[...deg.keys()].filter(n=>deg.get(n)===1); if(ends.length!==2) return null;
  const xy=id=>S.nodes[S.idx.get(id)]; ends.sort((a,b)=>xy(a).x-xy(b).x||xy(a).y-xy(b).y);
  const segs=[], used=new Set(), x0=xy(ends[0]).x; let cur=ends[0];
  while(segs.length<recs.length){ const r=recs.find(r=>!used.has(r)&&(r.m.i===cur||r.m.j===cur)); if(!r) return null; used.add(r);
    const dir=r.m.i===cur?1:-1, dx=dir*r.c*r.L; if(!(dx>1e-9*r.L)) return null;   /* vertical, or turning back */
    segs.push({r,dir,s0:xy(cur).x-x0}); cur=dir>0?r.m.j:r.m.i; }
  const Lp=xy(cur).x-x0, sOf=(r,a)=>xy(r.m.i).x+r.c*a-x0;
  return {segs,Lp,x0,sOf}; }
// Default path of the influence-line mode when nothing is selected (Ftool): the horizontal members, if they form a path.
function defaultTrainPath(S){ return trainPath(S,S.recs.filter(r=>Math.abs(r.s)<1e-9).map(r=>r.m.id)); }
// Unit vertical downward load at local position a of member r (path coordinate s): solve once, keep each member's end forces.
function unitLoad(S,r,a,s){ const L=r.L,b=L-a,Pa=-r.s,Pw=-r.c, nd=S.nd;
  const qf=[-Pa*b/L,-Pw*b*b*(3*a+b)/L**3,-Pw*a*b*b/L**2,-Pa*a/L,-Pw*a*a*(a+3*b)/L**3,Pw*a*a*b/L**2];
  const qfc=condense(r.k,r.C,r.Ci,qf), F=new Float64Array(nd);
  for(let i=0;i<6;i++){ let v=0; for(let t=0;t<6;t++) v+=r.T[t][i]*qfc[t]; F[r.dofs[i]]-=v; }
  for(const [k,c,sn] of S.rot){ const fa=F[3*k],fb=F[3*k+1]; F[3*k]=c*fa+sn*fb; F[3*k+1]=-sn*fa+c*fb; }
  const saved=S.pres; S.pres=new Float64Array(nd); const {D}=solveFor(S,F); S.pres=saved;
  const qs=new Map(); for(const T of S.recs){ const own=T===r; qs.set(T.m.id,memberEnd(T,D,own?qf:Z6,own?qf:Z6).q); }
  return {s,r,a,Pa,Pw,qs}; }
// Influence value at section x of member T for a unit load ld; 'left' puts a load that sits exactly on the section just before it.
function ilVal(ld,T,x,qn,left){ const q=ld.qs.get(T.m.id), own=ld.r===T, on=own&&(left?ld.a<=x+1e-12*T.L:ld.a<x-1e-12*T.L);
  if(qn==='N') return -q[0]-(on?ld.Pa:0); if(qn==='V') return T.sg*(q[1]+(on?ld.Pw:0)); return T.sg*(-q[2]+q[1]*x+(on?ld.Pw*(x-ld.a):0)); }
// Unit-load solutions at points along the path (about 120 in all, every member end included).
function envSetup(S,ids,path0){ const path=path0||trainPath(S,ids); if(!path) return null; const h=path.Lp/120, loads=[];
  for(const g of path.segs){ const r=g.r, n=Math.max(4,Math.ceil(Math.abs(r.c)*r.L/h-1e-9)); g.n=n; for(let k=0;k<=n;k++){ const a=r.L*k/n; loads.push(unitLoad(S,r,a,path.sOf(r,a))); } }
  loads.sort((p,q)=>p.s-q.s); const out=[]; for(const ld of loads) if(!out.length||ld.s-out[out.length-1].s>1e-9*path.Lp) out.push(ld);
  return {S,path,loads}; }
// Influence line of section (T,x) along the path: arrays s[], f[] (a jump appears as two points at the same s).
function envIL(E,T,x,qn){ const seg=E.path.segs.find(g=>g.r===T), s=[], f=[]; let extra=null;
  if(seg&&!E.loads.some(ld=>ld.r===T&&Math.abs(ld.a-x)<1e-9*T.L)) extra=unitLoad(E.S,T,x,E.path.sOf(T,x));
  const lds=extra?[...E.loads,extra].sort((p,q)=>p.s-q.s):E.loads;
  for(const ld of lds){ if(ld.r===T&&Math.abs(ld.a-x)<1e-9*T.L&&seg){ const vl=ilVal(ld,T,x,qn,true), vr=ilVal(ld,T,x,qn,false), pair=seg.dir>0?[vl,vr]:[vr,vl]; s.push(ld.s,ld.s); f.push(...pair); }
    else { s.push(ld.s); f.push(ilVal(ld,T,x,qn,false)); } }
  return {s,f}; }
// Max and min train effect for one influence line (impact applied). Exact: the effect is piecewise quadratic in the train position, so it is
// evaluated at every position where a load, car end or train end meets a node of the line, and at the vertex of each piece.
function envTrain(il,tr){ const {s:s0,f:f0}=il, n0=s0.length; if(n0<2) return {max:0,min:0};
  const s=[s0[0]], f=[f0[0]];   // insert zero crossings so f+ and f- are linear on every piece
  for(let k=1;k<n0;k++){ const a=f0[k-1], b=f0[k]; if(s0[k]>s0[k-1]&&a*b<0){ const z=s0[k-1]+(s0[k]-s0[k-1])*a/(a-b); s.push(z); f.push(0); } s.push(s0[k]); f.push(b); }
  const n=s.length, C=[0], Cp=[0], Cn=[0];
  for(let k=1;k<n;k++){ const d=s[k]-s[k-1], a=f[k-1], b=f[k]; C.push(C[k-1]+d*(a+b)/2); Cp.push(Cp[k-1]+d*(Math.max(a,0)+Math.max(b,0))/2); Cn.push(Cn[k-1]+d*(Math.min(a,0)+Math.min(b,0))/2); }
  const Lp=s[n-1], seg=u=>{ let lo=0,hi=n-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(s[m]<=u) lo=m; else hi=m; } return lo; };
  const fAt=u=>{ if(u<s[0]||u>Lp) return 0; const k=seg(u), d=s[k+1]-s[k]; return d>0?f[k]+(f[k+1]-f[k])*(u-s[k])/d:f[k+1]; };
  const cum=(A,sgn,u)=>{ if(u<=s[0]) return 0; if(u>=Lp) return A[n-1]; const k=seg(u), d=s[k+1]-s[k], g=v=>sgn>0?Math.max(v,0):sgn<0?Math.min(v,0):v; if(!(d>0)) return A[k]; const fu=f[k]+(f[k+1]-f[k])*(u-s[k])/d; return A[k]+(u-s[k])*(g(f[k])+g(fu))/2; };
  const I=(u,v,sgn)=>{ const A=sgn>0?Cp:sgn<0?Cn:C; return cum(A,sgn,v)-cum(A,sgn,u); };
  const conc=(tr.conc||[]).map(([x,P])=>[x,-P]), cars=(tr.dist||[]).map(([xa,xb,q,qp])=>[Math.min(xa,xb),Math.max(xa,xb),-q,-(tr.full?qp:q)]);
  const ext=-(tr.ext||0), int=-(tr.int||0), Lt=tr.len||0, imp=tr.impact??1, allP=Cp[n-1], allN=Cn[n-1];
  // effect of the train at position t (its x = 0 point) running in direction d; returns [for the max envelope, for the min envelope]
  const G=(t,d)=>{ let c=0; for(const [x,P] of conc) c+=P*fAt(t+d*x); let gx=c, gn=c;
    for(const [xa,xb,q,qp] of cars){ const u=Math.min(t+d*xa,t+d*xb), v=Math.max(t+d*xa,t+d*xb);
      if(!tr.full){ const w=q*I(u,v,0); gx+=w; gn+=w; } else { const ip=I(u,v,1), im=I(u,v,-1); gx+=q*ip+qp*im; gn+=q*im+qp*ip; } }
    if(ext||int){ const u=Math.min(t,t+d*Lt), v=Math.max(t,t+d*Lt), wp=I(u,v,1), wn=I(u,v,-1); gx+=int*wp+ext*(allP-wp); gn+=int*wn+ext*(allN-wn); }
    return [gx,gn]; };
  // train off the path: only the exterior live load. Ftool reports that position as the train standing just before the path (left end at -length).
  let mx=ext*allP, mn=ext*allN, px={t:s[0]-Lt,d:1}, pn={t:s[0]-Lt,d:1};
  const eps=v=>1e-10*Math.max(1,Math.abs(v));
  const upd=(t,d,g)=>{ if(g[0]>mx+eps(mx)){ mx=g[0]; px={t,d}; } if(g[1]<mn-eps(mn)){ mn=g[1]; pn={t,d}; } };
  const offs=[...new Set([0,Lt,...conc.map(c=>c[0]),...cars.flatMap(c=>[c[0],c[1]])])], quad=cars.length>0||!!(ext||int);
  const jumps=[]; for(let k=1;k<n;k++) if(s[k]===s[k-1]) jumps.push(s[k]);
  // forward first, then reversed, each scanned left to right; ties keep the first position found (as Ftool does)
  for(const d of [1,-1]){ const ts=[]; for(const o of offs) for(let k=0;k<n;k++) ts.push(s[k]-d*o);
    for(const j of jumps) for(const [x] of conc){ const t=j-d*x, e=1e-9*Math.max(1,Lp); ts.push(t-e,t+e); }
    ts.sort((p,q)=>p-q); let prev=null, gp=null;
    for(const t of ts){ if(prev!=null&&t-prev<1e-12*Math.max(1,Lp)) continue; const g=G(t,d);
      if(quad&&prev!=null){ const tm=(prev+t)/2, gm=G(tm,d), cand=[];
        for(const j of [0,1]){ const a=gp[j], b=gm[j], c=g[j], den=a-2*b+c;
          if(Math.abs(den)>1e-14*(Math.abs(a)+Math.abs(c)+1)){ const u=-(c-a)/(2*den); if(Math.abs(u)<1) cand.push(tm+u*(t-prev)/2); } }
        cand.push(tm); cand.sort((p,q)=>p-q).forEach(tc=>upd(tc,d,G(tc,d))); }
      upd(t,d,g); prev=t; gp=g; } }
  const left=p=>p.d>0?p.t:p.t-Lt;
  return {max:imp*mx,min:imp*mn,pmax:{...px,loc:left(px)},pmin:{...pn,loc:left(pn)},Lp:Lp-s[0],
    layout:(p,kind)=>trainLayout(tr,p.t,p.d,kind,fAt,s[0],Lp)}; }
/* What the train applies at position t, direction d, for the max (kind 1) or min (kind -1) envelope, as Ftool draws it:
   concentrated loads where they stand; distributed loads as pieces [u,v,q] (path coordinates), a full/empty car giving q where the
   influence line has the favorable sign and q' elsewhere (also off the path), live loads only on the path where the sign is favorable. */
function trainLayout(tr,t,d,kind,fAt,s0,s1){ const conc=(tr.conc||[]).map(([x,P])=>[t+d*x,-P]), pcs=[], Lt=tr.len||0;
  const fav=u=>kind*fAt(u)>0;
  const split=(u,v)=>{ const pts=new Set([u,v]); const N=200; for(let k=1;k<N;k++){ const a=u+(v-u)*(k-1)/N, b=u+(v-u)*k/N; if(fav(a)!==fav(b)){ let lo=a,hi=b; for(let it=0;it<40;it++){ const m=(lo+hi)/2; if(fav(m)===fav(lo)) lo=m; else hi=m; } pts.add((lo+hi)/2); } }
    const xs=[...pts].sort((p,q)=>p-q), out=[]; for(let k=1;k<xs.length;k++) if(xs[k]-xs[k-1]>1e-12) out.push([xs[k-1],xs[k],fav((xs[k-1]+xs[k])/2)]); return out; };
  for(const [xa,xb,q,qp] of (tr.dist||[])){ const u=Math.min(t+d*xa,t+d*xb), v=Math.max(t+d*xa,t+d*xb);
    if(!tr.full) pcs.push([u,v,-q]); else split(u,v).forEach(([a,b,f])=>pcs.push([a,b,-(f?q:qp)])); }
  const inner=[Math.min(t,t+d*Lt),Math.max(t,t+d*Lt)];
  const live=(a,b,q)=>{ if(!q||b<=a) return; split(a,b).forEach(([u,v,f])=>{ if(f) pcs.push([u,v,-q]); }); };
  live(Math.max(s0,inner[0]),Math.min(s1,inner[1]),tr.int||0); live(s0,Math.min(s1,inner[0]),tr.ext||0); live(Math.max(s0,inner[1]),s1,tr.ext||0);
  return {conc,dist:pcs,span:[Math.min(t,t+d*Lt),Math.max(t,t+d*Lt)]}; }
/* Influence-line mode with a load train (Ftool): after a section is picked, the train's critical positions on the path are drawn and
   reported ("Max. value: ... at path loc.: ...  -  Min. value: ...  -  Total path length: ..."). The path is the selected members or,
   with nothing selected, the horizontal members. Static loads are not added here. */
const IL_TRAIN_ALERT='It is not possible to get load-train critical positions.\n\nSelect members forming a continuous load-train path.\nPress button (axial, shear, or bending) for target internal\nforce result.  Then select section to get influence line and\ncritical load-train positions.';
function ilTrainPath(S){ return ui.ilPath&&ui.ilPath.length?trainPath(S,ui.ilPath):defaultTrainPath(S); }
function ilTrainCalc(){ ui.ilTr=null; const tr=item('train',M.cur.train), il=ui.il; if(!tr||!il||!RES||!RES.ok) return;
  const T=RES.rm.get(il.tid), path=ilTrainPath(RES); if(!T||!path) return;
  const E=envSetup(RES,null,path), r=envTrain(envIL(E,T,il.xs,ui.q),tr); ui.ilTr={...r,path,tr:tr.id}; }
function ilTrainMsg(){ const t=ui.ilTr, cat=QN[ui.q][1]; return `Max. value: ${fqu(cat,t.max)} at path loc.: ${fqu('len',t.pmax.loc)}  -  Min. value: ${fqu(cat,t.min)} at path loc.: ${fqu('len',t.pmin.loc)}  -  Total path length: ${fqu('len',t.Lp)}`; }
// Envelope at one section: static (if the option is on) plus the train's max and min.
function envAt(E,T,x,qn,tr){ const e=envTrain(envIL(E,T,x,qn),tr), st=M.opt.envStatic?T.val(qn,x):0; return {max:st+e.max,min:st+e.min}; }
// Envelopes on every member: stations at the path's load points (exact at the peaks) or about 120 per model length elsewhere.
function computeEnv(S,ids,tr,qn){ const E=envSetup(S,ids); if(!E) return null; const h=E.path.Lp/120, mem=new Map();
  for(const T of S.recs){ const seg=E.path.segs.find(g=>g.r===T), n=seg?seg.n:Math.max(4,Math.ceil(T.L/h-1e-9)), pts=[];
    for(let k=0;k<=n;k++){ const x=T.L*k/n, e=envAt(E,T,x,qn,tr); pts.push({x,max:e.max,min:e.min}); } mem.set(T.m.id,pts); }
  return {E,mem,q:qn,tr:tr.id,ids}; }


/* Section stresses. Section coordinate y is measured from the bottom face of the (oriented) section. */
function secWidth(s){ s=geomSec(s); if(!s) return null; const P=s.p||{};
  if(s.type==='circle'){ const r=P.d/2; return y=>2*Math.sqrt(Math.max(0,r*r-(y-r)**2)); }
  if(s.type==='ring'){ const r=P.d/2, ri=r-P.t; return y=>{ const u=y-r; return 2*Math.sqrt(Math.max(0,r*r-u*u))-2*Math.sqrt(Math.max(0,ri*ri-u*u)); }; }
  const g=secGeom(s); if(!g) return null; const top=Math.max(...g.flat().map(p=>p[1]));
  // sum of the chords at height y; each polygon counts on [ymin, ymax) so stacked parts are not counted twice at their joint
  return y=>{ let w=0; for(const p of g){ const ys=p.map(q=>q[1]), y0=Math.min(...ys), y1=Math.max(...ys); if(y<y0||y>y1||(y===y1&&y1<top)) continue;
      let lo=Infinity,hi=-Infinity; for(let k=0;k<p.length;k++){ const [xa,ya]=p[k],[xb,yb]=p[(k+1)%p.length];
        if(ya===yb){ if(ya===y){ lo=Math.min(lo,xa,xb); hi=Math.max(hi,xa,xb); } continue; }
        if((ya-y)*(yb-y)<=0){ const x=xa+(xb-xa)*(y-ya)/(yb-ya); lo=Math.min(lo,x); hi=Math.max(hi,x); } }
      if(hi>lo) w+=hi-lo; } return w; }; }
function secBreaks(s){ s=geomSec(s); if(!s) return []; const P=s.p||{}; if(s.type==='ring') return [P.t,P.d-P.t]; const g=secGeom(s); if(!g) return [];
  return [...new Set(g.flat().map(p=>+p[1].toPrecision(12)))].sort((a,b)=>a-b); }
// Stresses at distance x along member r. Fiber coordinate yf: from the centroid, positive toward the upper fibers (Ftool convention).
function sectionStress(r,x){
  const P=r.P, A=P.A, I=P.I, d=P.d, yb=P.yb, sg=r.sg, wid=secWidth(r.sec);
  const N=r.N(x), V=r.V(x), Mloc=r.Mf(x), Mf=sg*Mloc, Vf=sg*V;
  const cUp=sg>0?d-yb:yb, cLow=sg>0?yb:d-yb;            // distances from centroid to upper and lower fibers
  const sig=yf=>N/A-Mf*yf/I;
  const out={x,N,V:Vf,M:Mf,A,I,As:P.As,d,yb,cUp,cLow,sg,sTop:sig(cUp),sBot:sig(-cLow),sigN:N/A,sigM:Math.abs(Mf)*Math.max(cUp,cLow)/I,wid,sig};
  out.y0=Math.abs(Mf)>1e-12?N*I/(Mf*A):null; out.y0in=out.y0!=null&&out.y0<cUp&&out.y0>-cLow;
  if(wid&&d>0){ const n=400, pts=[], ys=new Set(), e=1e-9*d;
    for(let k=0;k<=n;k++) ys.add(d*k/n);
    for(const yb_ of secBreaks(r.sec)) if(yb_>0&&yb_<d){ ys.add(yb_+e); ys.add(yb_-e); }   // both sides of each width jump
    const yl=[...ys].sort((p,q)=>q-p); let Q=0;
    yl.forEach((y,i)=>{ if(i){ const y1=yl[i-1], ym=(y1+y)/2; Q+=wid(ym)*(ym-yb)*(y1-y); }   // midpoint rule: exact where the width is constant
      const b=wid(y), tau=b>1e-12?V*Q/(I*b):0; pts.push({yf:sg*(y-yb),b,tau}); });
    out.taus=pts; let mx=pts[0]; pts.forEach(p=>{ if(Math.abs(p.tau)>Math.abs(mx.tau)) mx=p; }); out.tauMax=mx.tau; out.tauAt=mx.yf; out.bmax=Math.max(...pts.map(p=>p.b)); }
  else { out.tauMax=P.As>0?V/P.As:null; out.tauAvg=true; }
  return out; }
function memberStressRange(r){ let tMax=-Infinity,tx=0,cMin=Infinity,cx=0;
  for(const x of samplesX(r,0)){ const s=sectionStress(r,x), hi=Math.max(s.sTop,s.sBot), lo=Math.min(s.sTop,s.sBot); if(hi>tMax){tMax=hi;tx=x;} if(lo<cMin){cMin=lo;cx=x;} }
  return {tMax,tx,cMin,cx}; }
// Largest normal stress over the whole structure: tension (kind 't') or compression ('c'), with member, position and fiber
function maxStress(kind){ let best=null;
  for(const r of RES.recs){ const g=memberStressRange(r), v=kind==='t'?g.tMax:g.cMin, x=kind==='t'?g.tx:g.cx;
    if(!best||(kind==='t'?v>best.v:v<best.v)) best={r,v,x}; }
  if(!best) return null; const st=sectionStress(best.r,best.x); best.fiber=(kind==='t'?st.sTop>=st.sBot:st.sTop<=st.sBot)?'upper':'lower'; return best; }

/* Static determinacy: compare unknowns with independent equilibrium equations */
function classify(Md,S){ const truss=!!Md.opt.truss, used=new Set(); Md.members.forEach(m=>{used.add(m.i);used.add(m.j);});
  const j=used.size, m=Md.members.length; let r=0;
  Md.nodes.forEach(n=>{ if(!used.has(n.id)||!n.sup) return; r+=(n.sup.x?1:0)+(n.sup.y?1:0)+(!truss&&n.sup.r?1:0); });
  let g,c=0,formula;
  if(truss){ g=m+r-2*j; formula=`m + r − 2j = ${m} + ${r} − 2·${j} = ${g}`; }
  else { const ends=new Map();
    Md.members.forEach(mm=>{ for(const [nid,rel] of [[mm.i,mm.hi],[mm.j,mm.hj]]){ const nd=Md.nodes.find(n=>n.id===nid), e=ends.get(nid)||{n:0,rel:0,node:nd}; e.n++; if(rel||nd.hinge) e.rel++; ends.set(nid,e); } });
    ends.forEach(e=>{ const rotFixed=e.node.sup&&e.node.sup.r; c+=(e.rel===e.n&&!rotFixed)?Math.max(0,e.n-1):e.rel; });
    g=3*m+r-3*j-c; formula=`3m + r − 3j − c = 3·${m} + ${r} − 3·${j} − ${c} = ${g}`; }
  const unstable=!!(S&&!S.ok&&S.error&&/nstable|mechanism|free to move/i.test(S.error));
  let cls; if(unstable||g<0) cls='Hypostatic (unstable)'; else if(g===0) cls='Isostatic (statically determinate)'; else cls=`Hyperstatic (statically indeterminate), degree ${g}`;
  const note=unstable&&g>=0?'The count alone would allow equilibrium, but the supports or hinges are arranged so the structure can move.':'';
  return {cls,formula,g,m,r,j,c,truss,note,legend:truss?'m = members, r = support reactions, j = joints':'m = members, r = support reactions, j = nodes, c = internal releases (hinges)'}; }

