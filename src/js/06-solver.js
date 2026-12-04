/* ================= Solver: direct stiffness method ================= */
function kLoc(EA,EI,L,phi){ const a=EA/L,f=1/(1+phi),b=12*EI/L**3*f,c=6*EI/L**2*f,d=(4+phi)*EI/L*f,e=(2-phi)*EI/L*f;
  return [[a,0,0,-a,0,0],[0,b,c,0,-b,c],[0,c,d,0,-c,e],[-a,0,0,a,0,0],[0,-b,-c,0,b,-c],[0,c,e,0,-c,d]]; }
function inv12(a){ if(a.length===1) return [[1/a[0][0]]]; const [[p,q],[r,s]]=a, d=p*s-q*r; return [[s/d,-q/d],[-r/d,p/d]]; }
function tMat(c,s){ const T=[...Array(6)].map(()=>new Array(6).fill(0)); for(const o of [0,3]){ T[o][o]=c;T[o][o+1]=s;T[o+1][o]=-s;T[o+1][o+1]=c;T[o+2][o+2]=1; } return T; }
function condense(k,C,Ci,qf){ const qfc=qf.slice(); if(!C.length) return qfc;
  for(let r=0;r<6;r++){ let sf=0; for(let x=0;x<C.length;x++) for(let y=0;y<C.length;y++) sf+=k[r][C[x]]*Ci[x][y]*qf[C[y]]; qfc[r]=qf[r]-sf; } return qfc; }
function fiber(c,s){ const low=Math.abs(c)<1e-9?[1,0]:(c>0?[s,-c]:[-s,c]); const up=[-low[0],-low[1]]; const sg=(-s*up[0]+c*up[1])>=0?1:-1; return {low,up,sg}; }

function buildSystem(Md){
  const S={error:null,warn:[]}, nodes=Md.nodes, idx=new Map(nodes.map((n,k)=>[n.id,k])); S.idx=idx; S.nodes=nodes;
  const nd=3*nodes.length; S.nd=nd;
  if(!Md.members.length){ S.error='There are no members in the model.'; return S; }
  const K=[...Array(nd)].map(()=>new Float64Array(nd)), F=new Float64Array(nd), used=new Uint8Array(nodes.length);
  const it=(k,id)=>id==null?null:Md.lists[k].find(x=>x.id===id)||null;
  const nh=new Set(nodes.filter(n=>n.hinge).map(n=>n.id)); const recs=[]; const truss=!!Md.opt.truss; let trussWarn=false;
  for(const m of Md.members){
    const a=idx.get(m.i),b=idx.get(m.j); if(a==null||b==null) continue;
    const ni=nodes[a],nj=nodes[b],dx=nj.x-ni.x,dy=nj.y-ni.y,L=Math.hypot(dx,dy); if(L<1e-12) continue;
    const mat=it('mat',m.mat), sec=it('sec',m.sec);
    if(!mat){ S.error='You must define materials to all members!'; S.bad=m.id; return S; }
    if(!sec){ S.error='You must define sections to all members!'; S.bad=m.id; return S; }
    const P=secCalc(sec); if(!P.ok){ S.error=`Section "${sec.name}" has invalid properties. I must be non-zero.`; S.bad=m.id; return S; }
    const c=dx/L,s=dy/L,E=mat.E,G=E/(2*(1+(mat.nu||0)));
    let EA=E*P.A, EI=E*P.I, phi=0;
    if(m.rigid){ EA=Math.max(EA,EI/(L*L))*1e6; EI*=1e6; }
    else { if(!m.axial||!(EA>0)) EA=Math.max(EA,EI/(L*L))*1e5;
      if(m.shear){ if(!(P.As>0)){ S.error=`Section "${sec.name}" needs a non-zero As for shear deformation.`; S.bad=m.id; return S; } phi=12*EI/(G*P.As*L*L); } }
    const k=kLoc(EA,EI,L,phi);
    let lu=it('unif',m.ld.u), ll=it('lin',m.ld.l), lt=it('therm',m.ld.t), le=it('endm',m.ld.e);
    const loc=(gx,gy,g)=>g?[gx*c+gy*s,-gx*s+gy*c]:[gx,gy];
    let pi=0,pj=0,wi=0,wj=0;
    if(truss&&(lu||ll||le)){ trussWarn=true; } if(truss){ lu=ll=le=null; }
    if(lu){ const [p,w]=loc(lu.qx||0,lu.qy||0,lu.dir!=='local'); pi+=p;pj+=p;wi+=w;wj+=w; }
    if(ll){ const g=ll.dir!=='local', [p1,w1]=loc(ll.pxi||0,ll.pyi||0,g), [p2,w2]=loc(ll.pxj||0,ll.pyj||0,g); pi+=p1;pj+=p2;wi+=w1;wj+=w2; }
    const qf=[-L*(2*pi+pj)/6,-L*(7*wi+3*wj)/20,-L*L*(3*wi+2*wj)/60,-L*(pi+2*pj)/6,-L*(3*wi+7*wj)/20,L*L*(2*wi+3*wj)/60];
    if(lt){ if(!(P.d>0)){ S.error=`Section "${sec.name}" needs a height d for thermal loads.`; S.bad=m.id; return S; }
      const al=mat.alpha||0, tt=lt.tt||0, tb=lt.tb||0, Tcg=tb+(tt-tb)*(P.yb/P.d), thN=EA*al*Tcg, thM=truss?0:EI*al*(tt-tb)/P.d;
      qf[0]+=thN; qf[3]-=thN; qf[2]-=thM; qf[5]+=thM; }
    const qfAll=qf.slice(); if(le){ qfAll[2]-=le.ma||0; qfAll[5]-=le.mb||0; }
    const C=truss?[2,5]:[]; if(!truss){ if(m.hi||nh.has(m.i)) C.push(2); if(m.hj||nh.has(m.j)) C.push(5); }
    const kc=k.map(r=>r.slice()); let Ci=null;
    if(C.length){ Ci=inv12(C.map(r=>C.map(q=>k[r][q])));
      for(let r=0;r<6;r++) for(let q=0;q<6;q++){ let sm=0; for(let x=0;x<C.length;x++) for(let y=0;y<C.length;y++) sm+=k[r][C[x]]*Ci[x][y]*k[C[y]][q]; kc[r][q]=k[r][q]-sm; } }
    const qfc=condense(k,C,Ci,qfAll), T=tMat(c,s), dofs=[3*a,3*a+1,3*a+2,3*b,3*b+1,3*b+2];
    const kT=kc.map(row=>T[0].map((_,j)=>row.reduce((acc,v,t)=>acc+v*T[t][j],0)));
    for(let r=0;r<6;r++){ for(let q=0;q<6;q++){ let v=0; for(let t=0;t<6;t++) v+=T[t][r]*kT[t][q]; K[dofs[r]][dofs[q]]+=v; }
      let v=0; for(let t=0;t<6;t++) v+=T[t][r]*qfc[t]; F[dofs[r]]-=v; }
    used[a]=used[b]=1;
    recs.push({m,a,b,L,c,s,E,EA,EI,phi,P,mat,sec,k,qf,qfAll,C,Ci,T,dofs,pi,pj,wi,wj,...fiber(c,s)});
  }
  if(!recs.length){ S.error='Every member has zero length.'; return S; }
  if(trussWarn) S.warn.push('Truss analysis: member loads (distributed loads and end moments) are ignored. Apply loads at the nodes.');
  S.recs=recs;
  const fixed=new Uint8Array(nd), pres=new Float64Array(nd), rot=[], spr=[];
  nodes.forEach((n,k)=>{
    if(!used[k]){ fixed[3*k]=fixed[3*k+1]=fixed[3*k+2]=3; return; }
    const ld=it('nodal',n.load); if(ld){ F[3*k]+=ld.fx||0; F[3*k+1]+=ld.fy||0; F[3*k+2]+=ld.mz||0; }
  });
  nodes.forEach((n,k)=>{ const sp=n.sup; if(!used[k]||!sp) return;
    if(sp.ang&&!(sp.x===1&&sp.y===1&&sp.r===1)){ const th=sp.ang*Math.PI/180, c=Math.cos(th), s=Math.sin(th), a=3*k, b=3*k+1; rot.push([k,c,s]);
      for(let j=0;j<nd;j++){ const ka=K[a][j],kb=K[b][j]; K[a][j]=c*ka+s*kb; K[b][j]=-s*ka+c*kb; }
      for(let i=0;i<nd;i++){ const ka=K[i][a],kb=K[i][b]; K[i][a]=c*ka+s*kb; K[i][b]=-s*ka+c*kb; }
      const fa=F[a],fb=F[b]; F[a]=c*fa+s*fb; F[b]=-s*fa+c*fb; }
    const st=[sp.x,sp.y,sp.r], kk=[sp.kx,sp.ky,sp.kz], pv=[sp.dx,sp.dy,sp.rz];
    for(let d=0;d<3;d++){ if(st[d]===2){ K[3*k+d][3*k+d]+=(kk[d]||0); spr.push([3*k+d,kk[d]||0]); } if(st[d]===1){ fixed[3*k+d]=1; if(sp.pr) pres[3*k+d]=pv[d]||0; } }
  });
  let maxD=0; for(let i=0;i<nd;i++) maxD=Math.max(maxD,Math.abs(K[i][i]));
  nodes.forEach((n,k)=>{ const i=3*k+2; if(used[k]&&!fixed[i]&&Math.abs(K[i][i])<=1e-12*maxD){ fixed[i]=2; const ld=it('nodal',n.load); if(ld&&ld.mz) S.warn.push(`The moment at node ${n.id} is ignored because all members there are hinged.`); } });
  const free=[]; for(let i=0;i<nd;i++) if(!fixed[i]) free.push(i);
  const nf=free.length, sc=new Float64Array(nf);
  for(let i=0;i<nf;i++){ const d=K[free[i]][free[i]]; if(!(d>0)){ const n=nodes[Math.floor(free[i]/3)]; S.error=`Unstable structure: node ${n.id} is free to move. Check supports and hinges.`; S.badNode=n.id; return S; } sc[i]=1/Math.sqrt(d); }
  const A=[]; for(let i=0;i<nf;i++){ const row=new Float64Array(nf); for(let j=0;j<nf;j++) row[j]=K[free[i]][free[j]]*sc[i]*sc[j]; A.push(row); }
  const perm=new Int32Array(nf); for(let i=0;i<nf;i++) perm[i]=i;
  for(let col=0;col<nf;col++){
    let p=col,best=Math.abs(A[col][col]); for(let r=col+1;r<nf;r++){ const v=Math.abs(A[r][col]); if(v>best){best=v;p=r;} }
    if(best<1e-11){ const n=nodes[Math.floor(free[col]/3)]; S.error=`Unstable structure (mechanism). Check the supports and hinges near node ${n.id}.`; S.badNode=n.id; return S; }
    if(p!==col){ [A[p],A[col]]=[A[col],A[p]]; [perm[p],perm[col]]=[perm[col],perm[p]]; }
    const pr=A[col], pv=pr[col];
    for(let r=col+1;r<nf;r++){ const rr=A[r], f=rr[col]/pv; rr[col]=f; if(f===0) continue; for(let c2=col+1;c2<nf;c2++) rr[c2]-=f*pr[c2]; }
  }
  Object.assign(S,{K,F,fixed,pres,free,sc,LU:A,perm,rot,used,spr});
  return S;
}
function luSolve(S,b){ // b: rhs on free dofs (unscaled) -> x (unscaled)
  const nf=S.free.length, A=S.LU, y=new Float64Array(nf);
  for(let i=0;i<nf;i++) y[i]=b[S.perm[i]]*S.sc[S.perm[i]];
  for(let i=0;i<nf;i++){ let s=y[i]; const r=A[i]; for(let j=0;j<i;j++) s-=r[j]*y[j]; y[i]=s; }
  for(let i=nf-1;i>=0;i--){ let s=y[i]; const r=A[i]; for(let j=i+1;j<nf;j++) s-=r[j]*y[j]; y[i]=s/r[i]; }
  for(let i=0;i<nf;i++) y[i]*=S.sc[i]; return y; }
function solveFor(S,F){ // F in rotated (support) coordinates; returns D' (rotated) and D global
  const nd=S.nd, Dp=new Float64Array(nd);
  for(let i=0;i<nd;i++) if(S.fixed[i]===1) Dp[i]=S.pres[i];
  const rhs=S.free.map(f=>{ let v=F[f]; for(let i=0;i<nd;i++) if(S.fixed[i]===1&&Dp[i]) v-=S.K[f][i]*Dp[i]; return v; });
  const x=luSolve(S,rhs); S.free.forEach((g,i)=>Dp[g]=x[i]);
  const D=Float64Array.from(Dp); for(const [k,c,s] of S.rot){ const a=Dp[3*k],b=Dp[3*k+1]; D[3*k]=c*a-s*b; D[3*k+1]=s*a+c*b; }
  return {Dp,D};
}
function memberEnd(r,D,qfAll,qfSpan){ const ue=r.dofs.map(d=>D[d]), ul=r.T.map(row=>row.reduce((a,v,t)=>a+v*ue[t],0));
  if(r.C.length){ const rhs=r.C.map(ci=>{ let s=qfAll[ci]; for(let q=0;q<6;q++) if(!r.C.includes(q)) s+=r.k[ci][q]*ul[q]; return s; });
    r.C.forEach((ci,x)=>{ let v=0; for(let y=0;y<r.C.length;y++) v-=r.Ci[x][y]*rhs[y]; ul[ci]=v; }); }
  const q=r.k.map((row,i)=>row.reduce((a,v,t)=>a+v*ul[t],0)+qfSpan[i]); return {ul,q}; }
/* Result functions of a member from its end displacements r.ul, end forces r.q and member loads (pi, pj, wi, wj); also used for load combinations */
function memberFns(r){ const ul=r.ul, q=r.q, L=r.L;
    r.N=x=>-q[0]-(r.pi*x+(r.pj-r.pi)*x*x/(2*L));
    r.V=x=>q[1]+r.wi*x+(r.wj-r.wi)*x*x/(2*L);
    r.Mf=x=>-q[2]+q[1]*x+r.wi*x*x/2+(r.wj-r.wi)*x**3/(6*L);
    r.defl=x=>{ const xi=x/L, EA=r.EA, EI=r.EI;
      const u=ul[0]*(1-xi)+ul[3]*xi+r.pi*x*(L-x)/(2*EA)+(r.pj-r.pi)*x*(L*L-x*x)/(6*L*EA);
      const v=(1-3*xi*xi+2*xi**3)*ul[1]+L*(xi-2*xi*xi+xi**3)*ul[2]+(3*xi*xi-2*xi**3)*ul[4]+L*(-xi*xi+xi**3)*ul[5]
        +r.wi*x*x*(L-x)**2/(24*EI)+(r.wj-r.wi)*x*x*(L-x)**2*(L+x)/(120*L*EI);
      return [u*r.c-v*r.s,u*r.s+v*r.c]; };
    r.rotAt=x=>{ const xi=x/L, EI=r.EI;   // exact dv/dx of the transverse deflection used in defl
      return (-6*xi+6*xi*xi)/L*ul[1]+(1-4*xi+3*xi*xi)*ul[2]+(6*xi-6*xi*xi)/L*ul[4]+(-2*xi+3*xi*xi)*ul[5]
        +r.wi*2*x*(L-x)*(L-2*x)/(24*EI)+(r.wj-r.wi)*(2*x*(L-x)*(L-2*x)*(L+x)+x*x*(L-x)**2)/(120*L*EI); };
    r.val=(qn,x)=>qn==='N'?r.N(x):qn==='V'?r.sg*r.V(x):r.sg*r.Mf(x);
  return r; }
function analyze(Md){
  const S=buildSystem(Md); if(S.error) return S;
  const {Dp,D}=solveFor(S,S.F); const nd=S.nd, R=new Float64Array(nd);
  for(let i=0;i<nd;i++) if(S.fixed[i]===1){ let s=-S.F[i]; for(let j=0;j<nd;j++) s+=S.K[i][j]*Dp[j]; R[i]=s; }
  for(const [i,k] of S.spr) R[i]=-k*Dp[i];   /* spring reactions, in the support axes, as Ftool reports them */
  S.hasR=i=>S.fixed[i]===1||S.spr.some(s=>s[0]===i);
  S.D=D; S.R=R; S.rm=new Map();
  for(const r of S.recs){ const {ul,q}=memberEnd(r,D,r.qfAll,r.qf); r.ul=ul; r.q=q; memberFns(r);
    S.rm.set(r.m.id,r); }
  S.ok=true; return S;
}
// Step stations along a member, as Ftool does: 'div' splits the member into ceil(L/step) equal parts (Ftool's default), 'start' steps from the member start.
function stepXs(L,step){ if(!(step>0)) return [0,L]; const out=[];
  if(M.opt.stepMode==='start'){ for(let k=0;k*step<L-1e-9*L;k++) out.push(k*step); out.push(L); }
  else { const n=Math.max(1,Math.ceil(L/step-1e-9)); for(let k=0;k<=n;k++) out.push(L*k/n); } return out; }
const isStepX=(r,x)=>M.step>0&&stepXs(r.L,M.step).some(s=>Math.abs(s-x)<=1e-9*Math.max(1,r.L));
function samplesX(r,step){ const xs=new Set();
  for(let i=0;i<=40;i++) xs.add(r.L*i/40); if(step>0) stepXs(r.L,step).forEach(x=>xs.add(x));
  const dw=r.wj-r.wi, a=dw/(2*r.L), b=r.wi, c=r.q[1];
  if(Math.abs(a)>1e-14){ const D=b*b-4*a*c; if(D>=0){ for(const sgn of [1,-1]){ const x=(-b+sgn*Math.sqrt(D))/(2*a); if(x>0&&x<r.L) xs.add(x); } } }
  else if(Math.abs(b)>1e-14){ const x=-c/b; if(x>0&&x<r.L) xs.add(x); }
  return [...xs].sort((p,q)=>p-q); }

/* Influence line: unit downward load travelling over all members */
/* Influence line of a displacement (Solidus): by Maxwell's reciprocity, the displacement at section A (component f = Dx, Dy, Du, Dv or Rz of
   the Deformed box) under a unit downward load at x equals −v_y(x) of the structure loaded only by a unit force (couple) f at A. The virtual
   model is the unit-load method's (the member is split at A); values in length (or radians) per unit force. */
function influenceD(S,tid,xs){ const T=S.rm.get(tid); if(!T) return null; const comp=ui.defComp&&ui.defComp!=='none'?ui.defComp:'Dy', c=T.c, s=T.s;
  const f=comp==='Dx'?[1,0,0]:comp==='Dy'?[0,1,0]:comp==='Du'?[c,s,0]:comp==='Dv'?[-s,c,0]:[0,0,1], tol=1e-9*T.L, atI=xs<=tol, atJ=xs>=T.L-tol;
  const Vm=unitLoadModel(atI?T.m.i:atJ?T.m.j:null,0,atI||atJ?null:{mid:tid,a:xs}), it=Vm.lists.nodal.find(o=>o.id==='ul_1'); [it.fx,it.fy,it.mz]=f;
  const Su=analyze(Vm); if(!Su.ok) return null; const sp=Vm.ulSplit, out=[]; let ext=0;
  for(const r of S.recs){ const n=Math.max(12,Math.round(24*r.L/Math.max(1e-9,maxLen(S)))), as=new Set(); for(let i=0;i<=n;i++) as.add(r.L*i/n); if(r===T) as.add(xs);
    const vy=a=>sp&&r.m.id===sp.m1?(a<=xs?Su.rm.get(sp.m1).defl(a)[1]:Su.rm.get(sp.m2).defl(a-xs)[1]):Su.rm.get(r.m.id).defl(a)[1];
    const pts=[...as].sort((p,q)=>p-q).map(a=>({a,v:-vy(a)})); pts.forEach(p=>ext=Math.max(ext,Math.abs(p.v))); out.push({r,pts}); }
  return {lines:out,ext,tid,xs,qn:'D',comp}; }
function influence(S,tid,xs,qn){ if(qn==='D') return influenceD(S,tid,xs);
  const T=S.rm.get(tid); if(!T) return null; const out=[]; const nd=S.nd; let ext=0;
  const ilAt=(r,a)=>{
    const L=r.L,b=L-a,Pa=-r.s,Pw=-r.c;
    const qf=[-Pa*b/L,-Pw*b*b*(3*a+b)/L**3,-Pw*a*b*b/L**2,-Pa*a/L,-Pw*a*a*(a+3*b)/L**3,Pw*a*a*b/L**2];
    const qfc=condense(r.k,r.C,r.Ci,qf), F=new Float64Array(nd);
    for(let i=0;i<6;i++){ let v=0; for(let t=0;t<6;t++) v+=r.T[t][i]*qfc[t]; F[r.dofs[i]]-=v; }
    for(const [k,c,s] of S.rot){ const fa=F[3*k],fb=F[3*k+1]; F[3*k]=c*fa+s*fb; F[3*k+1]=-s*fa+c*fb; }
    const saved=S.pres; S.pres=new Float64Array(nd); const {D}=solveFor(S,F); S.pres=saved;
    const own=r===T, z=[0,0,0,0,0,0], {q}=memberEnd(T,D,own?qf:z,own?qf:z), on=own&&a<xs;
    if(qn==='N') return -q[0]-(on?Pa:0);
    if(qn==='V') return T.sg*(q[1]+(on?Pw:0));
    return T.sg*(-q[2]+q[1]*xs+(on?Pw*(xs-a):0));
  };
  for(const r of S.recs){ const n=Math.max(12,Math.round(24*r.L/Math.max(1e-9,maxLen(S)))); const as=new Set(); for(let i=0;i<=n;i++) as.add(r.L*i/n);
    if(r===T){ as.add(Math.max(0,xs-1e-7*r.L)); as.add(Math.min(r.L,xs+1e-7*r.L)); }
    const pts=[...as].sort((p,q)=>p-q).map(a=>({a,v:ilAt(r,a)})); pts.forEach(p=>ext=Math.max(ext,Math.abs(p.v))); out.push({r,pts}); }
  return {lines:out,ext,tid,xs,qn};
}
const maxLen=S=>S.recs.reduce((m,r)=>Math.max(m,r.L),0);
