/* ================= Free-body diagrams and equilibrium equations (MecSol 1, item 1) =================
   Results quantity 'F' (button after Section Stresses). Whole structure: every external action in global axes (nodal loads, member loads
   as resultants, member end moments, support reactions) and ΣFx, ΣFy, ΣM about a chosen point written out with the numbers. When the
   supports have exactly three unknown components (no springs), the three equations are also solved for them, as done by hand. Clicking a
   member or a node isolates it: the forces the rest of the structure exerts on it (from the stiffness analysis) become external forces and
   its own equations are written out. State: ui.fbd (null | {t:'m'|'n', id}), ui.fbdO (node id or 'o' for the origin). */
const fbdOn=()=>ui.res==='diag'&&ui.q==='F'&&RES&&RES.ok;
const fbdTol=v=>1e-9*Math.max(1,v);
// Resultant of a member's distributed load: local P (along x'), W (along y'), the moment of W about end i, and the point where it acts
function memLoadRes(r){ const L=r.L, P=L*(r.pi+r.pj)/2, W=L*(r.wi+r.wj)/2, Mi=L*L*(r.wi+2*r.wj)/6, sc=Math.max(Math.abs(P),Math.abs(W),Math.abs(Mi)/L);
  if(!(sc>1e-12)) return null; const xr=Math.abs(W)>1e-9*sc?Mi/W:L/2, couple=Math.abs(W)>1e-9*sc?0:Mi;
  const a=nodeById(r.m.i); return {P,W,Mi,xr,couple,x:a.x+r.c*xr,y:a.y+r.s*xr,fx:P*r.c-W*r.s,fy:P*r.s+W*r.c}; }
function memLoadName(r){ if(RES&&RES.combo) return `of ${RES.combo.name}`; const lu=item('unif',r.m.ld.u), ll=item('lin',r.m.ld.l); return [lu,ll].filter(Boolean).map(x=>x.name).join(' + '); }
/* Nodal loads and member end moments of what is shown: the current load case, or for a combination Σ f·(each case's loads), named after
   the combination. (Distributed loads already come combined in the analysis: r.pi, r.pj, r.wi, r.wj.) */
function fbdCombLoads(){ if(RES._cl) return RES._cl; const c=RES.combo, cl={nodal:new Map(),endm:new Map()};
  for(const k of M.lcases||[]){ const f=+(c.f[k.id]||0); if(!f) continue; const Md=k.id===M.lcur?M:lcModel(k.id);
    for(const n of Md.nodes){ const ld=item('nodal',n.load); if(!ld) continue; const o=cl.nodal.get(n.id)||{name:c.name,fx:0,fy:0,mz:0}; o.fx+=f*(ld.fx||0); o.fy+=f*(ld.fy||0); o.mz+=f*(ld.mz||0); cl.nodal.set(n.id,o); }
    for(const m of Md.members){ const le=item('endm',m.ld.e); if(!le) continue; const o=cl.endm.get(m.id)||{name:c.name,ma:0,mb:0}; o.ma+=f*(le.ma||0); o.mb+=f*(le.mb||0); cl.endm.set(m.id,o); } }
  return RES._cl=cl; }
function fbdNodal(n){ if(!(RES&&RES.combo)) return item('nodal',n.load); const o=fbdCombLoads().nodal.get(n.id); return o&&(o.fx||o.fy||o.mz)?o:null; }
function fbdEndm(m){ if(!(RES&&RES.combo)) return item('endm',m.ld.e); const o=fbdCombLoads().endm.get(m.id); return o&&(o.ma||o.mb)?o:null; }
// External actions on the whole structure (global axes). kind: 'P' point load, 'Q' resultant of a distributed load, 'C' applied couple, 'R' reaction force, 'RM' reaction moment
function fbdActions(){ const out=[], truss=!!M.opt.truss;
  for(const n of M.nodes){ const k=RES.idx.get(n.id); if(k==null||!RES.used[k]) continue; const ld=fbdNodal(n);
    if(ld&&(ld.fx||ld.fy)) out.push({kind:'P',lbl:`P${n.id}`,desc:`Load ${ld.name}, node ${n.id}`,x:n.x,y:n.y,fx:ld.fx||0,fy:ld.fy||0,node:n});
    if(ld&&ld.mz&&RES.fixed[3*k+2]!==2) out.push({kind:'C',lbl:`C${n.id}`,desc:`Moment ${ld.name}, node ${n.id}`,x:n.x,y:n.y,m:ld.mz,node:n}); }
  for(const r of RES.recs){ const q=memLoadRes(r); if(q){ out.push({kind:'Q',lbl:`Q${r.m.id}`,desc:`Distributed load ${memLoadName(r)}, member ${r.m.id}`,x:q.x,y:q.y,fx:q.fx,fy:q.fy,r,res:q});
      if(q.couple) out.push({kind:'C',lbl:`Cq${r.m.id}`,desc:`Couple of the distributed load, member ${r.m.id}`,x:q.x,y:q.y,m:q.couple,r}); }
    const le=fbdEndm(r.m); if(le&&!truss){ const a=nodeById(r.m.i), b=nodeById(r.m.j);
      if(le.ma) out.push({kind:'C',lbl:`Ma${r.m.id}`,desc:`End moment ${le.name}, member ${r.m.id} start`,x:a.x,y:a.y,m:le.ma});
      if(le.mb) out.push({kind:'C',lbl:`Mb${r.m.id}`,desc:`End moment ${le.name}, member ${r.m.id} end`,x:b.x,y:b.y,m:le.mb}); } }
  return out.concat(fbdReactions()); }
// Support reactions: a fully fixed support in global axes, other supports in their own axes (as the solver keeps them); springs included (R = −k·D)
function fbdReactions(){ const out=[], R=RES.R;
  for(const n of M.nodes){ const sp=n.sup; if(!sp) continue; const k=RES.idx.get(n.id); if(k==null||!RES.used[k]) continue;
    const full=sp.x===1&&sp.y===1&&sp.r===1, a=full?0:(sp.ang||0), th=a*Math.PI/180, c=Math.cos(th), s=Math.sin(th), pr=a?'′':'';
    for(const [st,v,e,ax] of [[sp.x,R[3*k],[c,s],'x'],[sp.y,R[3*k+1],[-s,c],'y']]) if(st===1||st===2)
      out.push({kind:'R',lbl:`R${n.id}${ax}${pr}`,desc:`${st===2?'Spring':'Support'} reaction, node ${n.id}${a?`, axis ${ax}′ at ${fmtNum(a,'f',1)}°`:''}`,x:n.x,y:n.y,e,v,fx:v*e[0],fy:v*e[1],ang:a,ax,spring:st===2,node:n});
    if((sp.r===1||sp.r===2)&&!M.opt.truss) out.push({kind:'RM',lbl:`M${n.id}`,desc:`${sp.r===2?'Spring':'Support'} moment, node ${n.id}`,x:n.x,y:n.y,m:R[3*k+2],spring:sp.r===2,node:n}); }
  return out; }
const isCouple=a=>a.kind==='C'||a.kind==='RM';
function fbdPoint(){ const o=ui.fbdO; if(o==='o') return {x:0,y:0,name:'O (origin)'}; let n=o!=null&&nodeById(o);
  if(!n){ /* default: the support with the most unknown force components, so ΣM there has the fewest unknowns */
    let best=null, bs=-1; for(const nd of M.nodes){ const s=nd.sup; if(!s||!RES.idx.has(nd.id)||!RES.used[RES.idx.get(nd.id)]) continue; const sc=(s.x===1)+(s.y===1)+(s.r===1)*.5; if(sc>bs){ bs=sc; best=nd; } }
    n=best||M.nodes.find(nd=>RES.idx.has(nd.id)&&RES.used[RES.idx.get(nd.id)]); if(!n) return {x:0,y:0,name:'O (origin)'}; }
  return {x:n.x,y:n.y,name:`node ${n.id}`,id:n.id}; }
const momOf=(a,O)=>isCouple(a)?a.m:(a.x-O.x)*a.fy-(a.y-O.y)*a.fx;
// "a + b − c" from signed values, with a formatter for the magnitudes
function sumText(vals,fmt){ const v=vals.filter(t=>t!=null); if(!v.length) return 'no terms'; return v.map((t,i)=>{ const neg=t<0&&fmt(Math.abs(t))!==fmt(0); return (i?(neg?' − ':' + '):(neg?'−':''))+fmt(Math.abs(t)); }).join(''); }
const fF=v=>fq('force',v), fMo=v=>fq('moment',v), fL=v=>fq('len',v);
const zf=(v,cat)=>{ const s=fq(cat,v); return /^-?0?\.?0*$/.test(s.replace(/[e][-+]\d+$/,''))?0:v; };
// Solve the three equilibrium equations for three unknown reaction components (Gaussian elimination with pivoting). Returns null if singular.
function solve3(A,b){ const n=A.length, a=A.map((r,i)=>[...r,b[i]]);
  for(let c=0;c<n;c++){ let p=c; for(let r=c+1;r<n;r++) if(Math.abs(a[r][c])>Math.abs(a[p][c])) p=r; if(Math.abs(a[p][c])<1e-10) return null; [a[c],a[p]]=[a[p],a[c]];
    for(let r=0;r<n;r++) if(r!==c){ const f=a[r][c]/a[c][c]; for(let k=c;k<=n;k++) a[r][k]-=f*a[c][k]; } }
  return a.map((r,i)=>r[n]/r[i]); }
function coefText(c,name){ if(Math.abs(c)<1e-12) return null; const s=Math.abs(Math.abs(c)-1)<1e-12?name:`${fmtNum(Math.abs(c),'f',3).replace(/\.?0+$/,'')}·${name}`; return [c<0,s]; }
function eqnText(terms,known,fmtK){ const parts=[]; terms.forEach(t=>{ if(t) parts.push(t); }); if(fmtK(Math.abs(known))!==fmtK(0)) parts.push([known<0,fmtK(Math.abs(known))]);
  if(!parts.length) return '0 = 0'; return parts.map(([neg,s],i)=>(i?(neg?' − ':' + '):(neg?'−':''))+s).join('')+' = 0'; }
function panelFBD(){ return panelFBD0().replace(/ = no terms = /g,' = '); }
function panelFBD0(){ const f=ui.fbd, h=['<div class="pt">Free-Body Diagram</div>']; if(RES&&RES.combo){ const c=RES.combo; h.push(`<p style="margin:0 0 4px">Load combination <b>${esc(c.name)}</b> = ${(M.lcases||[]).filter(k=>+(c.f[k.id]||0)).map(k=>`${fmtNum(+c.f[k.id],'f',2)}·(${esc(k.name)})`).join(' + ')}: every load is the sum of the cases' loads times their factors.</p>`); }
  if(f&&f.t==='m') return h.join('')+fbdMemberPanel(memById(f.id));
  if(f&&f.t==='tc') return h.join('')+trussCutHTML(f.ids,f.side);
  if(f&&f.t==='n') return h.join('')+fbdNodePanel(nodeById(f.id));
  const O=fbdPoint(), acts=fbdActions(), su=`${U('force')}, ${U('moment')}`;
  const opts=[...M.nodes.filter(n=>RES.idx.has(n.id)&&RES.used[RES.idx.get(n.id)]).map(n=>`<option value="${n.id}"${O.id===n.id?' selected':''}>node ${n.id} (${fL(n.x)}, ${fL(n.y)})${n.sup?' support':''}</option>`),`<option value="o"${O.id==null?' selected':''}>origin (0, 0)</option>`].join('');
  h.push(`<p style="margin:0 0 4px"><b>Whole structure.</b> Supports are replaced by their reactions. Click a member or a node to isolate it.</p>`);
  h.push(`<label class="ck" style="margin:4px 0">Moments about <select id="fbdO" style="flex:1;min-width:0">${opts}</select></label>`);
  const pv=(v,f)=>{ const t=f(Math.abs(v)); return v<0&&t!==f(0)?`(−${t})`:t; }, nz=(v,c)=>zf(v,c)!==0;
  const armOf=a=>{ if(isCouple(a)) return 'couple'; const dx=a.x-O.x, dy=a.y-O.y, t=[]; if(nz(a.fy,'force')&&nz(dx,'len')) t.push(`${pv(a.fy,fF)}·${pv(dx,fL)}`); if(nz(a.fx,'force')&&nz(dy,'len')) t.push(`${t.length?'− ':'−'}${pv(a.fx,fF)}·${pv(dy,fL)}`); return t.length?t.join(' '):'passes through the point'; };
  const row=a=>{ const mo=momOf(a,O), arm=armOf(a);
    return `<tr title="${esc(a.desc)}"><td><b class="${a.kind[0]==='R'?'tR':'tL'}">${a.lbl}</b><br><span style="color:var(--muted);font-size:10.5px">${isCouple(a)?'':`at (${fL(a.x)}, ${fL(a.y)})`}</span></td><td>${isCouple(a)?'':fF(zf(a.fx,'force'))}</td><td>${isCouple(a)?'':fF(zf(a.fy,'force'))}</td><td>${fMo(zf(mo,'moment'))}<br><span style="color:var(--muted);font-size:10.5px">${arm}</span></td></tr>`; };
  h.push(`<table class="mt fbt"><tr><th>Action</th><th>Fx</th><th>Fy</th><th>M about ${O.name.split(' (')[0]}</th></tr>${acts.map(row).join('')}</table><p style="margin:2px 0 6px;color:var(--muted)">${su}; moments counterclockwise positive, M = Fy·Δx − Fx·Δy. Point (x, y) is where the force acts; a distributed load acts through its centroid.</p>`);
  const sx=acts.filter(a=>!isCouple(a)).map(a=>zf(a.fx,'force')).filter(v=>v), sy=acts.filter(a=>!isCouple(a)).map(a=>zf(a.fy,'force')).filter(v=>v), sm=acts.map(a=>zf(momOf(a,O),'moment')).filter(v=>v);
  const tot=(arr)=>arr.reduce((p,q)=>p+q,0);
  h.push(`<h5 class="fbh">Equilibrium equations</h5><div class="feq"><div>ΣF<sub>x</sub> = ${sumText(sx,fF)} = ${fF(zf(tot(acts.filter(a=>!isCouple(a)).map(a=>a.fx)),'force'))} ${U('force')}</div><div>ΣF<sub>y</sub> = ${sumText(sy,fF)} = ${fF(zf(tot(acts.filter(a=>!isCouple(a)).map(a=>a.fy)),'force'))} ${U('force')}</div><div>ΣM<sub>${O.id!=null?O.id:'O'}</sub> = ${sumText(sm,fMo)} = ${fMo(zf(tot(acts.map(a=>momOf(a,O))),'moment'))} ${U('moment')}</div></div>
    <p style="margin:2px 0 0;color:var(--muted)">All three sums are zero (to the digits shown), so the structure is in equilibrium.</p>`);
  h.push(fbdStatics(acts,O)); return h.join(''); }
// The reactions as unknowns: with exactly three unknown components and no springs, write the three equations and solve them
function fbdStatics(acts,O){ const unk=acts.filter(a=>(a.kind==='R'||a.kind==='RM')&&!a.spring), known=acts.filter(a=>!unk.includes(a)), c=classify(M,RES);
  const n=unk.length, hasSpring=acts.some(a=>a.spring); let h=`<h5 class="fbh">Reactions from statics</h5>`;
  const kx=known.filter(a=>!isCouple(a)).reduce((p,a)=>p+a.fx,0), ky=known.filter(a=>!isCouple(a)).reduce((p,a)=>p+a.fy,0), km=known.reduce((p,a)=>p+momOf(a,O),0);
  if(n===3&&!hasSpring){ const A=[unk.map(a=>isCouple(a)?0:a.e[0]),unk.map(a=>isCouple(a)?0:a.e[1]),unk.map(a=>isCouple(a)?1:(a.x-O.x)*a.e[1]-(a.y-O.y)*a.e[0])], b=[-kx,-ky,-km], x=solve3(A,b);
    const names=unk.map(a=>a.lbl);
    h+=`<p style="margin:0">Three unknown reaction components (${names.join(', ')}) and three equations: the structure is externally isostatic and statics alone gives the reactions. Unknowns taken positive along +x, +y${unk.some(a=>a.ang)?' (or the support axes)':''} and counterclockwise.</p><div class="feq">`;
    const lab=['ΣF<sub>x</sub> = 0:','ΣF<sub>y</sub> = 0:',`ΣM<sub>${O.id!=null?O.id:'O'}</sub> = 0:`], kf=[fF,fF,fMo];
    A.forEach((row,i)=>{ h+=`<div>${lab[i]} ${eqnText(row.map((cf,j)=>coefText(cf,names[j])),-b[i],kf[i])}</div>`; });
    h+='</div>';
    if(x){ h+=`<p style="margin:2px 0 0">Solving:</p><div class="feq">${unk.map((a,j)=>`<div><b>${names[j]} = ${(isCouple(a)?fMo:fF)(zf(x[j],isCouple(a)?'moment':'force'))} ${U(isCouple(a)?'moment':'force')}</b></div>`).join('')}</div><p style="margin:2px 0 0;color:var(--muted)">Same values as the stiffness analysis (table above).</p>`; }
    else h+=`<p style="margin:2px 0 0">These equations are not independent: the supports cannot prevent every rigid-body motion (the structure is unstable).</p>`; }
  else if(hasSpring) h+=`<p style="margin:0">Spring reactions depend on the displacements (R = −k·D), so they come from the stiffness analysis; the equations above check them.</p>`;
  else if(n<3) h+=`<p style="margin:0">Only ${n} unknown reaction component${n===1?'':'s'}: fewer than the three equations, so the supports cannot hold every load case (${c.cls.toLowerCase()}).</p>`;
  else h+=`<p style="margin:0">${n} unknown reaction components and three equations of the whole structure.${c.g===0?` The ${n-3} extra equation${n-3>1?'s':''} come from the internal hinges (M = 0 there): isolate the parts by clicking a member or a node.`:` ${c.cls}: equilibrium alone does not give the reactions; the values above come from the stiffness analysis and satisfy the three equations.`}</p>`;
  return h; }
// Member: forces the nodes exert on it (r.q, local axes, from the analysis), its loads, and its equations in member axes
function fbdMemberPanel(m){ const r=m&&RES.rm.get(m.id); if(!r) return ''; const a=nodeById(m.i), b=nodeById(m.j), q=r.q, L=r.L, th=Math.atan2(r.s,r.c)*180/Math.PI, ld=memLoadRes(r), le=fbdEndm(m), su=U('force');
  const ma=le&&!M.opt.truss?le.ma||0:0, mb=le&&!M.opt.truss?le.mb||0:0, P=ld?ld.P:0, Wv=ld?ld.W:0, Mi=ld?ld.Mi:0, mE=[q[2]-ma,q[5]-mb];   /* r.q includes the applied end moments; the node's own moment is the rest */
  let h=`<p style="margin:0 0 4px"><b>Member ${m.id}</b>, node ${m.i} → node ${m.j}, L = ${fqu('len',L)}, θ = ${fmtNum(th,'f',2)}°. Member axes: x′ from node ${m.i} to node ${m.j}, y′ = x′ turned 90° counterclockwise.</p>`;
  const g=(fx,fy)=>[fx*r.c-fy*r.s,fx*r.s+fy*r.c];
  h+=`<h5 class="fbh">Forces on the member at its ends</h5><table class="mt fbt"><tr><th>End</th><th>F<sub>x′</sub></th><th>F<sub>y′</sub></th><th>M</th></tr>`;
  for(const [lab,o] of [[`i (node ${m.i})`,0],[`j (node ${m.j})`,3]]) h+=`<tr><td>${lab}</td><td>${fF(zf(q[o],'force'))}</td><td>${fF(zf(q[o+1],'force'))}</td><td>${fMo(zf(mE[o/3],'moment'))}</td></tr>`;
  h+=`</table><p style="margin:2px 0 0;color:var(--muted)">${su}, ${U('moment')}; exerted by the nodes on the member, from the stiffness analysis. Global components: i (${fF(zf(g(q[0],q[1])[0],'force'))}, ${fF(zf(g(q[0],q[1])[1],'force'))}), j (${fF(zf(g(q[3],q[4])[0],'force'))}, ${fF(zf(g(q[3],q[4])[1],'force'))}).${(m.hi||m.hj)&&!M.opt.truss?' A hinged end carries no moment.':''}</p>`;
  h+=`<h5 class="fbh">Loads on the member</h5>`;
  const loads=[]; if(ld){ loads.push(`Distributed load ${esc(memLoadName(r))}: resultant P = ${fqu('force',zf(P,'force'))} along x′, W = ${fqu('force',zf(Wv,'force'))} along y′${Math.abs(Wv)>0?`, acting at x′ = ${fqu('len',ld.xr)}${ld.xr<-1e-9||ld.xr>L+1e-9?', outside the member because the load changes sign':''}`:''} (moment about i: ${fqu('moment',zf(Mi,'moment'))}).`); }
  if(ma) loads.push(`End moment at i: ${fqu('moment',ma)}.`); if(mb) loads.push(`End moment at j: ${fqu('moment',mb)}.`);
  const lt=item('therm',m.ld.t); if(lt) loads.push(`Thermal load ${esc(lt.name)}: no external force (only self-equilibrated end forces).`);
  h+=loads.length?`<ul style="margin:0;padding-left:16px">${loads.map(x=>`<li>${x}</li>`).join('')}</ul>`:`<p style="margin:0">None.</p>`;
  const ex=[q[0],q[3],P].map(v=>zf(v,'force')).filter(v=>v), ey=[q[1],q[4],Wv].map(v=>zf(v,'force')).filter(v=>v), em=[mE[0],mE[1],ma,mb,zf(q[4]*L,'moment'),Mi].map(v=>zf(v,'moment')).filter(v=>v);
  h+=`<h5 class="fbh">Equilibrium of the member</h5><div class="feq"><div>ΣF<sub>x′</sub> = ${sumText(ex,fF)} = ${fF(zf(q[0]+q[3]+P,'force'))}</div><div>ΣF<sub>y′</sub> = ${sumText(ey,fF)} = ${fF(zf(q[1]+q[4]+Wv,'force'))}</div><div>ΣM<sub>i</sub> = ${sumText(em,fMo)} = ${fMo(zf(mE[0]+mE[1]+ma+mb+q[4]*L+Mi,'moment'))}</div></div>
    <p style="margin:2px 0 0;color:var(--muted)">ΣM<sub>i</sub> = M<sub>i</sub> + M<sub>j</sub> + F<sub>y′j</sub>·L + (moment of the loads about i)${ma||mb?' + end moments':''}; F<sub>y′j</sub>·L = ${q[4]<0&&fF(-q[4])!==fF(0)?`(−${fF(-q[4])})`:fF(q[4])}·${fL(L)}.</p>`;
  h+=`<h5 class="fbh">Internal forces at the ends</h5><p style="margin:0">The end forces are the diagram values at the ends (Ftool's convention): N = ${fqu('force',zf(r.N(0),'force'))} → ${fqu('force',zf(r.N(L),'force'))}, V = ${fqu('force',zf(r.val('V',0),'force'))} → ${fqu('force',zf(r.val('V',L),'force'))}, M = ${fqu('moment',zf(r.val('M',0),'moment'))} → ${fqu('moment',zf(r.val('M',L),'moment'))}.</p>
    `;
  h+=memEqHTML(r);
  const f=ui.fbd; if(f&&f.x!=null){ h+=`<label class="fl" style="grid-template-columns:1fr;margin-top:6px"><span>Cut position x (drag, or click the member)</span></label><input type="range" id="fbdX" min="0" max="${L}" step="${L/400}" value="${f.x}" style="width:100%" aria-label="Cut position">`; h+=cutHTML(r,f.x,f.side||'i'); }
  h+=`<p style="margin:6px 0 0"><button class="pb" data-act="fbd:whole">Whole structure</button></p>`;
  return h; }
// Node: forces from the member ends (opposite of the forces on the members), applied load and reaction, all in global axes at the node
function fbdNodeActs(n){ const out=[], k=RES.idx.get(n.id);
  for(const r of RES.recs){ if(r.m.i!==n.id&&r.m.j!==n.id) continue; const o=r.m.i===n.id?0:3, q=r.q, fx=-(q[o]*r.c-q[o+1]*r.s), fy=-(q[o]*r.s+q[o+1]*r.c);
    const le=fbdEndm(r.m), mm=le&&!M.opt.truss?(o?le.mb:le.ma)||0:0; out.push({lbl:`member ${r.m.id}`,fx,fy,m:-(q[o+2]-mm)}); }
  const ld=fbdNodal(n); if(ld&&(ld.fx||ld.fy||ld.mz)) out.push({lbl:`load ${ld.name}`,fx:ld.fx||0,fy:ld.fy||0,m:RES.fixed[3*k+2]===2?0:ld.mz||0});
  for(const a of fbdReactions().filter(a=>a.node===n)) out.push({lbl:a.lbl,fx:isCouple(a)?0:a.fx,fy:isCouple(a)?0:a.fy,m:isCouple(a)?a.m:0});
  return out; }
function fbdNodePanel(n){ if(!n) return ''; const k=RES.idx.get(n.id); if(k==null||!RES.used[k]) return ''; const acts=fbdNodeActs(n);
  let h=`<p style="margin:0 0 4px"><b>Node ${n.id}</b> at (${fL(n.x)}, ${fL(n.y)}). Each member pushes on the node with the opposite of the force the node exerts on it.</p>`;
  h+=`<table class="mt fbt"><tr><th>Action on the node</th><th>Fx</th><th>Fy</th><th>M</th></tr>${acts.map(a=>`<tr><td>${esc(a.lbl)}</td><td>${fF(zf(a.fx,'force'))}</td><td>${fF(zf(a.fy,'force'))}</td><td>${M.opt.truss?'—':fMo(zf(a.m,'moment'))}</td></tr>`).join('')}</table>`;
  const s=(key,cat)=>acts.map(a=>zf(a[key],cat)).filter(v=>v), t=key=>acts.reduce((p,a)=>p+a[key],0);
  h+=`<h5 class="fbh">Equilibrium of the node</h5><div class="feq"><div>ΣF<sub>x</sub> = ${sumText(s('fx','force'),fF)} = ${fF(zf(t('fx'),'force'))}</div><div>ΣF<sub>y</sub> = ${sumText(s('fy','force'),fF)} = ${fF(zf(t('fy'),'force'))}</div>${M.opt.truss?'':`<div>ΣM = ${sumText(s('m','moment'),fMo)} = ${fMo(zf(t('m'),'moment'))}</div>`}</div>
    <p style="margin:2px 0 0;color:var(--muted)">${U('force')}, ${U('moment')}. All forces act at the node, so only the moments of couples enter ΣM.</p><p style="margin:6px 0 0"><button class="pb" data-act="fbd:whole">Whole structure</button></p>`;
  return h; }
/* Drawing: forces as arrows with their head at the point where they act (loads blue, reactions and end forces dark red), couples as arcs,
   distributed loads with their resultant dashed through the centroid, the moment point O as a circled cross. Values are magnitudes;
   the arrow shows the sense. */
function fbdArrow(px,py,fx,fy,lbl,col,opt={}){ const L=Math.hypot(fx,fy); if(!(L>0)) return; const ux=fx/L, uy=-fy/L, len=(opt.len||42), gap=opt.gap||0;
  let hx=px-ux*gap, hy=py-uy*gap, tx=hx-ux*len, ty=hy-uy*len; if(opt.tail){ tx=px+ux*gap; ty=py+uy*gap; hx=tx+ux*len; hy=ty+uy*len; }   /* tail: the arrow starts at the point (a pull) */ ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=1.3; if(opt.dash) ctx.setLineDash([5,3]); line(tx,ty,hx,hy); ctx.setLineDash([]); head(hx,hy,ux,uy,8);
  if(lbl){ const [lx,ly,s]=opt.tail?[hx+ux*4,hy+uy*4,-1]:[tx-ux*4,ty-uy*4,1]; text(lbl,lx,ly,col,0,s*ux>.5?'right':s*ux<-.5?'left':'center',s*uy>.5?'bottom':s*uy<-.5?'top':'middle',C().bg); } }
function fbdCouple(px,py,m,lbl,col,r=17){ if(!m) return; arc(px,py,r,m,col); if(lbl) text(lbl,px+r+3,py-r-2,col,0,'left','bottom',C().bg); }
function drawFBD(){ if(!fbdOn()) return; const P=C(), cL=P.load, cR=P.react, f=ui.fbd, val=(v,cat)=>fqu(cat,Math.abs(v));
  if(f&&f.t==='m'){ const r=RES.rm.get(f.id); if(!r) return; const q=r.q, a=nodeById(r.m.i), b=nodeById(r.m.j), [x1,y1]=toS(a.x,a.y), [x2,y2]=toS(b.x,b.y);
    ctx.strokeStyle=P.sel; ctx.lineWidth=3; line(x1,y1,x2,y2);
    const le=fbdEndm(r.m); for(const [o,[sx,sy],nm] of [[0,[x1,y1],'i'],[3,[x2,y2],'j']]){ const ax=zf(q[o],'force'), tr=zf(q[o+1],'force'), mo=zf(q[o+2]-(le&&!M.opt.truss?(o?le.mb:le.ma)||0:0),'moment');
      if(ax) fbdArrow(sx,sy,ax*r.c,ax*r.s,`${val(ax,'force')}`,cR,{gap:3});
      if(tr) fbdArrow(sx,sy,-tr*r.s,tr*r.c,`${val(tr,'force')}`,cR,{gap:3});
      if(mo) fbdCouple(sx,sy,mo,val(mo,'moment'),cR,15); }
    const ld=memLoadRes(r); if(ld&&(ld.fx||ld.fy)){ const [px,py]=toS(ld.x,ld.y); fbdArrow(px,py,ld.fx,ld.fy,`${fqu('force',Math.hypot(ld.fx,ld.fy))}`,cL,{dash:true,len:52}); }
    drawCutFBD(); return; }
  if(f&&f.t==='tc'){ drawCutFBD(); return; }
  if(f&&f.t==='n'){ const n=nodeById(f.id); if(!n) return; const [sx,sy]=toS(n.x,n.y); ctx.strokeStyle=P.sel; ctx.beginPath(); ctx.arc(sx,sy,5,0,7); ctx.stroke();
    let ang=0; for(const a of fbdNodeActs(n)){ const fx=zf(a.fx,'force'), fy=zf(a.fy,'force'), mo=zf(a.m,'moment');
      if(fx||fy) fbdArrow(sx,sy,fx,fy,`${fqu('force',Math.hypot(fx,fy))}`,a.lbl.startsWith('member')?cR:a.lbl.startsWith('R')?cR:cL,{gap:4,len:46});
      if(mo&&!M.opt.truss){ fbdCouple(sx,sy,mo,val(mo,'moment'),a.lbl.startsWith('M')?cR:cL,14+ang); ang+=7; } }
    return; }
  const O=fbdPoint(), [ox,oy]=toS(O.x,O.y); ctx.strokeStyle='#C00000'; ctx.lineWidth=1.2; ctx.beginPath(); ctx.arc(ox,oy,6,0,7); ctx.stroke(); line(ox-6,oy,ox+6,oy); line(ox,oy-6,ox,oy+6); text(O.id!=null?`O = ${O.id}`:'O',ox+8,oy+8,'#C00000',0,'left','top',P.bg);
  for(const a of fbdActions()){ const [px,py]=toS(a.x,a.y);
    if(a.kind==='Q') fbdArrow(px,py,a.fx,a.fy,`${a.lbl} = ${fqu('force',Math.hypot(a.fx,a.fy))}`,cL,{dash:true,len:52});
    else if(a.kind==='R'){ const v=zf(a.v,'force'); fbdArrow(px,py,(v||1e-30)*a.e[0],(v||1e-30)*a.e[1],`${a.lbl} = ${val(v,'force')}`,cR,{gap:3}); }
    else if(a.kind==='RM') fbdCouple(px,py,zf(a.m,'moment')||1e-30,`${a.lbl} = ${val(a.m,'moment')}`,cR,22);
    else if(a.kind==='C'&&a.lbl.startsWith('Cq')) fbdCouple(px,py,a.m,`${a.lbl} = ${val(a.m,'moment')}`,cL,15); } }

/* ---- Internal forces at a cut, N(x) V(x) M(x) equations, method of sections (MecSol 1, item 2) ----
   In free-body mode a click on a member sets a cut at that point (ui.fbd = {t:'m', id, x, side}). The member panel then gives the
   member's equations N(x), V(x), M(x) with dV/dx and dM/dx, and the method of sections: one side of the cut as a free body (the whole
   part of the structure on that side when the member is the only link between the parts, else the member segment), with N, V and M at the
   cut as unknowns solved from ΣF along x′, ΣF along y′ and ΣM about the cut. Trusses: Shift+click members to cut several; the part on
   one side gives the member forces from its three equations (ui.fbd = {t:'tc', ids:[...], side}). */
// Parts of the structure after removing some members: map node id -> component index
function partsWithout(cutIds){ const used=new Set(), adj=new Map(); for(const r of RES.recs){ used.add(r.m.i); used.add(r.m.j); }
  for(const r of RES.recs){ if(cutIds.includes(r.m.id)) continue; for(const [a,b] of [[r.m.i,r.m.j],[r.m.j,r.m.i]]){ if(!adj.has(a)) adj.set(a,[]); adj.get(a).push(b); } }
  const comp=new Map(); let k=0; for(const id of used){ if(comp.has(id)) continue; const st=[id]; comp.set(id,k); while(st.length){ const u=st.pop(); for(const v of adj.get(u)||[]) if(!comp.has(v)){ comp.set(v,k); st.push(v); } } k++; }
  return {comp,n:k}; }
// Polynomial text "a + b·x − c·x²" from coefficients in internal units; cat = result category; x in display length units
function polyText(cs,cat,L=1,ref=0){ const fl=cat?fac('len'):1, fc=cat?fac(cat):1, vals=cs.map((a,k)=>a*fl**k/fc), mx=Math.max(...vals.map(Math.abs),1e-300), parts=[];
  vals.forEach((v,k)=>{ if(Math.abs(v)<=1e-9*mx||!isFinite(v)||Math.abs(cs[k])*L**k<=1e-9*ref) return;   /* ref: the member's force scale, so round-off is not printed */ const t=Number(Math.abs(v).toPrecision(4)).toString(), xs=k===0?'':k===1?'x':`x${'²³⁴⁵⁶'[k-2]}`;
    parts.push([v<0,k===0?t:(t==='1'?xs:`${t}·${xs}`)]); });
  return parts.length?parts.map(([n,s],i)=>(i?(n?' − ':' + '):(n?'−':''))+s).join(''):'0'; }
const polyD=cs=>cs.slice(1).map((a,k)=>a*(k+1));
// Member polynomials in Ftool's sign convention (V and M with the member's fiber sign), x from node i
function memPolys(r){ const q=r.q, L=r.L, sg=r.sg;
  return {N:[-q[0],-r.pi,-(r.pj-r.pi)/(2*L)], V:[sg*q[1],sg*r.wi,sg*(r.wj-r.wi)/(2*L)], M:[-sg*q[2],sg*q[1],sg*r.wi/2,sg*(r.wj-r.wi)/(6*L)], w:[sg*r.wi,sg*(r.wj-r.wi)/L], p:[r.pi,(r.pj-r.pi)/L]}; }
function memEqHTML(r){ const P=memPolys(r), L=r.L, lu=U('len'), ref=Math.max(...r.q.map(Math.abs),Math.abs(r.wi)*L,Math.abs(r.wj)*L,Math.abs(r.pi)*L,Math.abs(r.pj)*L,1e-12), pp=(cs,cat)=>polyText(cs,cat,L,cat==='moment'?ref*L:cat==='dist'?ref/L:ref);
  let h=`<h5 class="fbh">Equations along the member</h5><p style="margin:0;color:var(--muted)">x from node ${r.m.i} (0 ≤ x ≤ ${fqu('len',L)}), x in ${lu}; Ftool's sign convention (lower fibers ${r.sg>0?'below':'on the other side'}).</p><div class="feq">`;
  h+=`<div>N(x) = ${pp(P.N,'force')} ${U('force')}</div><div>V(x) = ${pp(P.V,'force')} ${U('force')}</div><div>M(x) = ${pp(P.M,'moment')} ${U('moment')}</div></div>`;
  const hasW=P.w.some(v=>Math.abs(v)>1e-12), hasP=P.p.some(v=>Math.abs(v)>1e-12);
  h+=`<p style="margin:2px 0 0">Load along y′ toward the upper fibers: q<sub>y</sub>(x) = ${pp(P.w,'dist')} ${U('dist')}${hasP?`; along x′: q<sub>x</sub>(x) = ${pp(P.p,'dist')} ${U('dist')}`:''}.</p>`;
  h+=`<div class="feq"><div>dN/dx = ${pp(polyD(P.N),'dist')} = −q<sub>x</sub></div><div>dV/dx = ${pp(polyD(P.V),'dist')} = q<sub>y</sub></div><div>dM/dx = ${pp(polyD(P.M),'force')} = V(x)</div></div>`;
  // where V = 0 inside the member: extreme of M
  const [a0,a1,a2]=P.V, xs=[]; if(Math.abs(a2)>1e-14){ const D=a1*a1-4*a2*a0; if(D>=0) for(const s of [1,-1]) xs.push((-a1+s*Math.sqrt(D))/(2*a2)); } else if(Math.abs(a1)>1e-14) xs.push(-a0/a1);
  const ins=xs.filter(x=>x>1e-9*L&&x<L*(1-1e-9)); if(ins.length) h+=`<p style="margin:2px 0 0">V = 0 at ${ins.map(x=>`x = ${fqu('len',x)} (M = ${fqu('moment',r.val('M',x))})`).join(', ')}: an extreme of M(x).</p>`;
  else if(!hasW) h+=`<p style="margin:2px 0 0;color:var(--muted)">No transverse load: V is constant and M is linear.</p>`;
  return h; }
// One side of a cut at x on member r: the known external actions on it (global axes), the cut point and its member axes
function cutSide(r,x,side){ const m=r.m, br=partsWithout([m.id]), bridge=br.comp.get(m.i)!==br.comp.get(m.j), a=nodeById(m.i), c=r.c, s=r.s, L=r.L, pt={x:a.x+c*x,y:a.y+s*x};
  const acts=[], kx=side==='i'?br.comp.get(m.i):br.comp.get(m.j);
  // segment of the cut member on this side: its loads (exact resultant over the segment) and, without a bridge, the force from its end node
  const x0=side==='i'?0:x, x1=side==='i'?x:L, pI=r.pi, pJ=r.pj, wI=r.wi, wJ=r.wj, lin=(v0,v1,t)=>v0+(v1-v0)*t/L;
  const Ps=(lin(pI,pJ,x0)+lin(pI,pJ,x1))/2*(x1-x0), Ws=(lin(wI,wJ,x0)+lin(wI,wJ,x1))/2*(x1-x0);
  const Mw=wI*(x1*x1-x0*x0)/2+(wJ-wI)*(x1**3-x0**3)/(3*L);   /* ∫ w(t)·t dt over the segment: moment of the transverse load about node i */
  const Mwx=Math.abs(Ws)>1e-12?Mw/Ws:(x0+x1)/2;
  if(Math.abs(Ps)>1e-12||Math.abs(Ws)>1e-12) acts.push({lbl:`q on segment`,desc:`Distributed load on the part ${fL(x0)}…${fL(x1)} of member ${m.id}`,x:a.x+c*Mwx,y:a.y+s*Mwx,fx:Ps*c-Ws*s,fy:Ps*s+Ws*c});
  if(Math.abs(Ws)<=1e-12&&Math.abs(Mw)>1e-12) acts.push({lbl:'couple of q',x:pt.x,y:pt.y,m:Mw,kind:'C'});
  const le=fbdEndm(m), q=r.q;
  if(bridge){ /* the whole part on this side: nodal loads, reactions, member loads and end moments of its members */
    for(const ac of fbdActions()){ const nn=ac.node; if(nn&&br.comp.get(nn.id)===kx) acts.push(ac); else if(ac.r&&ac.r!==r&&br.comp.get(ac.r.m.i)===kx) acts.push(ac);
      else if(ac.kind==='C'&&/^M[ab]\d/.test(ac.lbl)){ const mid=+ac.lbl.slice(2), mm=memById(mid); if(mm&&mm.id!==m.id&&br.comp.get(mm.i)===kx) acts.push(ac); } }
    if(le&&!M.opt.truss){ if(side==='i'&&le.ma) acts.push({lbl:`Ma${m.id}`,kind:'C',m:le.ma,x:a.x,y:a.y}); if(side==='j'&&le.mb){ const b=nodeById(m.j); acts.push({lbl:`Mb${m.id}`,kind:'C',m:le.mb,x:b.x,y:b.y}); } } }
  else { const o=side==='i'?0:3, n=nodeById(side==='i'?m.i:m.j); /* force from the end node on the member (includes the end moment applied there) */
    acts.push({lbl:`end ${side} (node ${n.id})`,x:n.x,y:n.y,fx:q[o]*c-q[o+1]*s,fy:q[o]*s+q[o+1]*c}); acts.push({lbl:`end ${side} moment`,kind:'C',m:q[o+2],x:n.x,y:n.y}); }
  return {acts,pt,bridge,side,x0,x1}; }
function cutHTML(r,x,side){ const cs=cutSide(r,x,side), c=r.c, s=r.s, sg=r.sg, P=cs.pt, other=side==='i'?'j':'i';
  // unknowns on this side: N along the outward normal of the cut face (tension positive), the transverse force and the moment at the cut
  const out=side==='i'?1:-1, ux=c*out, uy=s*out;   /* outward normal of this part's cut face */
  let kx=0, ky=0, km=0; for(const a of cs.acts){ if(a.kind==='C'||a.kind==='RM'){ km+=a.m; continue; } kx+=a.fx; ky+=a.fy; km+=(a.x-P.x)*a.fy-(a.y-P.y)*a.fx; }
  const kn=kx*ux+ky*uy, kt=-kx*uy+ky*ux;   /* known forces projected on the outward normal and on its left normal */
  const N=-kn, T=-kt, Mc=-km;   /* N along the outward normal, T along its left normal, Mc counterclockwise, acting on this part */
  const Vd=-sg*T, Md=side==='i'?sg*Mc:-sg*Mc;   /* Ftool's V and M from the forces on the left (i) or right (j) part */
  const nm=side==='i'?`node ${r.m.i} side`:`node ${r.m.j} side`;
  let h=`<h5 class="fbh">Method of sections at x = ${fqu('len',x)}</h5><div class="btnrow" style="justify-content:flex-start;margin:2px 0 4px"><button class="pb${side==='i'?' def':''}" data-act="fbdside:i">Part on the node ${r.m.i} side</button><button class="pb${side==='j'?' def':''}" data-act="fbdside:j">Part on the node ${r.m.j} side</button></div>`;
  h+=`<p style="margin:0">${cs.bridge?`Cutting member ${r.m.id} splits the structure in two. Free body: the part on the ${nm}, with its loads and reactions`:`Member ${r.m.id} is not the only link between the two parts, so the free body is the member segment ${fL(cs.x0)}…${fL(cs.x1)} with the force from its end node (from the analysis)`}; at the cut the other part acts with N (along x′, tension positive), V and M.</p>`;
  h+=`<table class="mt fbt"><tr><th>Known action</th><th>Fx</th><th>Fy</th><th>M about the cut</th></tr>${cs.acts.map(a=>{ const cpl=a.kind==='C'||a.kind==='RM', mo=cpl?a.m:(a.x-P.x)*a.fy-(a.y-P.y)*a.fx; return `<tr><td>${esc(a.lbl)}</td><td>${cpl?'':fF(zf(a.fx,'force'))}</td><td>${cpl?'':fF(zf(a.fy,'force'))}</td><td>${fMo(zf(mo,'moment'))}</td></tr>`; }).join('')}</table>`;
  const dir=side==='i'?'+x′':'−x′';
  h+=`<div class="feq"><div>ΣF along ${dir}: N ${zf(kn,'force')<0?'−':'+'} ${fF(Math.abs(kn))} = 0 → <b>N = ${fqu('force',zf(N,'force'))}</b></div>`;
  h+=`<div>ΣF across (${side==='i'?'+y′':'−y′'}): F<sub>t</sub> ${zf(kt,'force')<0?'−':'+'} ${fF(Math.abs(kt))} = 0 → F<sub>t</sub> = ${fqu('force',zf(T,'force'))}, so <b>V = ${fqu('force',zf(Vd,'force'))}</b></div>`;
  h+=`<div>ΣM<sub>cut</sub>: M<sub>c</sub> ${zf(km,'moment')<0?'−':'+'} ${fMo(Math.abs(km))} = 0 → M<sub>c</sub> = ${fqu('moment',zf(Mc,'moment'))}, so <b>M = ${fqu('moment',zf(Md,'moment'))}</b></div></div>`;
  h+=`<p style="margin:2px 0 0;color:var(--muted)">F<sub>t</sub> and M<sub>c</sub> act on this part (${side==='i'?'+y′':'−y′'} and counterclockwise). V is positive when the forces on the left part point toward its upper fibers, M when the lower fibers are in tension. Diagram values at the cut: N = ${fqu('force',zf(r.N(x),'force'))}, V = ${fqu('force',zf(r.val('V',x),'force'))}, M = ${fqu('moment',zf(r.val('M',x),'moment'))}.</p>`;
  return h; }
// Truss method of sections: member forces of the cut members from the equilibrium of one part
function trussCut(ids,side){ const pw=partsWithout(ids), cut=ids.map(id=>RES.rm.get(id)).filter(Boolean); if(cut.length!==ids.length) return null;
  const sides=new Set(cut.flatMap(r=>[pw.comp.get(r.m.i),pw.comp.get(r.m.j)])), ok=pw.n===2&&cut.every(r=>pw.comp.get(r.m.i)!==pw.comp.get(r.m.j));
  if(!ok) return {ok:false};
  const cnt=c=>[...pw.comp.values()].filter(v=>v===c).length, k=side!=null?side:(cnt(1)<cnt(0)?1:0);   /* default: the smaller part */
  const acts=fbdActions().filter(a=>a.node&&pw.comp.get(a.node.id)===k);
  const unk=cut.map(r=>{ const inI=pw.comp.get(r.m.i)===k, n=nodeById(inI?r.m.i:r.m.j), o=nodeById(inI?r.m.j:r.m.i), L=Math.hypot(o.x-n.x,o.y-n.y); return {r,n,e:[(o.x-n.x)/L,(o.y-n.y)/L],N:r.N(r.L/2)}; });
  return {ok:true,k,acts,unk,pw}; }
function lineX(p1,e1,p2,e2){ const d=e1[0]*e2[1]-e1[1]*e2[0]; if(Math.abs(d)<1e-9) return null; const t=((p2.x-p1.x)*e2[1]-(p2.y-p1.y)*e2[0])/d; return {x:p1.x+e1[0]*t,y:p1.y+e1[1]*t}; }
function trussCutHTML(ids,side){ const tc=trussCut(ids,side); let h=`<p style="margin:0 0 4px"><b>Method of sections</b>: members ${ids.join(', ')} cut. Shift+click members to add or remove them from the cut; click empty space for the whole structure.</p>`;
  if(!tc) return h; if(!tc.ok) return h+`<p style="margin:0">These members do not split the truss into two parts: add the other members the section line crosses.</p>`;
  const {k,acts,unk}=tc, n=unk.length;
  h+=`<div class="btnrow" style="justify-content:flex-start;margin:2px 0 4px"><button class="pb${k===0?' def':''}" data-act="fbdtc:0">Part A</button><button class="pb${k===1?' def':''}" data-act="fbdtc:1">Part B</button></div>`;
  h+=`<p style="margin:0">Free body: part ${'AB'[k]} (nodes ${[...tc.pw.comp].filter(([,c])=>c===k).map(([id])=>id).join(', ')}). Each cut member pulls on it with its force N (tension positive), along the member, away from the part.</p>`;
  // moment point: intersection of two cut members' lines, so the moment equation gives the third force directly
  let O=null, pair=null; if(n===3){ for(const [a,b] of [[0,1],[0,2],[1,2]]){ const X=lineX(unk[a].n,unk[a].e,unk[b].n,unk[b].e); if(X){ O=X; pair=[a,b]; break; } } }
  if(!O) O={x:unk[0].n.x,y:unk[0].n.y};
  const kx=acts.reduce((p,a)=>p+(isCouple(a)?0:a.fx),0), ky=acts.reduce((p,a)=>p+(isCouple(a)?0:a.fy),0), km=acts.reduce((p,a)=>p+momOf(a,O),0);
  const names=unk.map(u=>`N${u.r.m.id}`), A=[unk.map(u=>u.e[0]),unk.map(u=>u.e[1]),unk.map(u=>(u.n.x-O.x)*u.e[1]-(u.n.y-O.y)*u.e[0])], b=[-kx,-ky,-km];
  h+=`<table class="mt fbt"><tr><th>Known action</th><th>Fx</th><th>Fy</th></tr>${acts.filter(a=>!isCouple(a)).map(a=>`<tr><td>${a.lbl}</td><td>${fF(zf(a.fx,'force'))}</td><td>${fF(zf(a.fy,'force'))}</td></tr>`).join('')||'<tr><td colspan="3">none</td></tr>'}</table>`;
  h+=`<p style="margin:2px 0 0">Moments about ${pair?`the point where members ${unk[pair[0]].r.m.id} and ${unk[pair[1]].r.m.id} meet`:`node ${unk[0].n.id}`}, (${fL(O.x)}, ${fL(O.y)}).</p><div class="feq">`;
  const lab=['ΣF<sub>x</sub> = 0:','ΣF<sub>y</sub> = 0:','ΣM = 0:'], kf=[fF,fF,fMo];
  A.forEach((row,i)=>{ if(i<2||n===3) h+=`<div>${lab[i]} ${eqnText(row.map((cf,j)=>coefText(cf,names[j])),-b[i],kf[i])}</div>`; }); h+='</div>';
  if(n===3||n===2){ const x=n===3?solve3(A,b):solve3(A.slice(0,2),b.slice(0,2));
    h+=x?`<p style="margin:2px 0 0">Solving:</p><div class="feq">${unk.map((u,j)=>{ const v=zf(x[j],'force'); return `<div><b>${names[j]} = ${fqu('force',v)}</b> ${Math.abs(v)<1e-12?'(zero force)':v>0?'(tension)':'(compression)'}</div>`; }).join('')}</div><p style="margin:2px 0 0;color:var(--muted)">Same as the analysis: ${unk.map((u,j)=>`${names[j]} = ${fq('force',zf(u.N,'force'))}`).join(', ')}.</p>`:`<p style="margin:2px 0 0">The equations are not independent for these members (parallel or concurrent): choose another section.</p>`; }
  else h+=`<p style="margin:2px 0 0">${n} unknown member forces and three equations: cut at most three members whose forces are not all concurrent or parallel.</p>`;
  return h; }
function drawSideReactions(acts){ const cR=C().react; for(const a of acts){ const [px,py]=toS(a.x,a.y); if(a.kind==='R'){ const v=zf(a.v,'force'); fbdArrow(px,py,(v||1e-30)*a.e[0],(v||1e-30)*a.e[1],`${a.lbl} = ${fqu('force',Math.abs(v))}`,cR,{gap:3}); } else if(a.kind==='RM') fbdCouple(px,py,zf(a.m,'moment')||1e-30,`${a.lbl} = ${fqu('moment',Math.abs(a.m))}`,cR,22); } }
function drawCutFBD(){ const f=ui.fbd, P=C(); if(!f) return;
  if(f.t==='m'&&f.x!=null){ const r=RES.rm.get(f.id); if(!r) return; const cs=cutSide(r,f.x,f.side||'i'), [px,py]=toS(cs.pt.x,cs.pt.y), ux=r.c, uy=-r.s;
    if(cs.bridge){ const pw=partsWithout([r.m.id]), k=pw.comp.get(f.side==='j'?r.m.j:r.m.i); ctx.strokeStyle='rgba(255,0,0,.35)'; ctx.lineWidth=5;
      for(const rr of RES.recs){ if(rr===r||pw.comp.get(rr.m.i)!==k) continue; const a=nodeById(rr.m.i), b=nodeById(rr.m.j); line(...toS(a.x,a.y),...toS(b.x,b.y)); }
      const e=nodeById(f.side==='j'?r.m.j:r.m.i); line(...toS(e.x,e.y),px,py); drawSideReactions(cs.acts); }
    ctx.strokeStyle='#C000C0'; ctx.lineWidth=2; line(px+uy*12,py-ux*12,px-uy*12,py+ux*12);
    const out=(f.side||'i')==='i'?1:-1, N=r.N(f.x), Vl=r.V(f.x)*out*-1, Mf=r.Mf(f.x)*out, col='#C000C0';   /* forces of the other part on this one */
    if(Math.abs(zf(N,'force'))) fbdArrow(px,py,N*r.c*out,N*r.s*out,`N = ${fqu('force',Math.abs(N))}`,col,{gap:N>0?4:0,len:38,tail:N>0});   /* tension pulls away from the cut face */
    if(Math.abs(zf(Vl,'force'))) fbdArrow(px,py,-Vl*r.s,Vl*r.c,`${fqu('force',Math.abs(r.V(f.x)))}`,col,{gap:2});
    if(Math.abs(zf(Mf,'moment'))) fbdCouple(px,py,Mf,`${fqu('moment',Math.abs(Mf))}`,col,13); }
  if(f.t==='tc'){ const tc=trussCut(f.ids,f.side); for(const id of f.ids){ const r=RES.rm.get(id); if(!r) continue; const a=nodeById(r.m.i), b=nodeById(r.m.j), [x1,y1]=toS(a.x,a.y), [x2,y2]=toS(b.x,b.y), mx=(x1+x2)/2, my=(y1+y2)/2, L=Math.hypot(x2-x1,y2-y1)||1, nx=-(y2-y1)/L, ny=(x2-x1)/L;
      ctx.strokeStyle='#C000C0'; ctx.lineWidth=2; line(mx+nx*12,my+ny*12,mx-nx*12,my-ny*12); }
    if(tc&&tc.ok){ ctx.strokeStyle='rgba(255,0,0,.35)'; ctx.lineWidth=5; for(const rr of RES.recs){ if(f.ids.includes(rr.m.id)||tc.pw.comp.get(rr.m.i)!==tc.k) continue; const a=nodeById(rr.m.i), b=nodeById(rr.m.j); line(...toS(a.x,a.y),...toS(b.x,b.y)); }
      drawSideReactions(tc.acts);
      for(const u of tc.unk){ const [sx,sy]=toS(u.n.x,u.n.y); const N=zf(u.N,'force'); if(N) fbdArrow(sx+u.e[0]*10,sy-u.e[1]*10,u.e[0]*N,u.e[1]*N,`N${u.r.m.id} = ${fqu('force',Math.abs(N))}`,'#C000C0',{gap:0,len:30,tail:N>0}); } } } }

