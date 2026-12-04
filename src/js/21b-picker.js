
/* ================= Shared point picker (Solidus): ties the stress tools to a point of the analyzed model =================
   A point is member + position x + fiber height y (from the centroid toward the upper fibers). Its plane stress is the one Section
   Stresses uses: σx = N/A − M·y/I along the member, σy = 0, τxy = −V·Q/(I·b). The state lives in ui.pp = {mid, xi, eta} (eta = 0 at the
   lower fiber, 1 at the upper fiber), so every tool opens on the point picked last. Used by Plane Stress and Mohr's Circle, Failure
   Criteria, Stress Tensor, Strain Rosette and Unsymmetrical Bending (without the fiber slider). */
function ppRes(){ if(!M.members.length) return null; const S=ensureRes(); return S&&S.ok&&S.recs&&S.recs.length?S:null; }
const ppCut=()=>ui.res==='diag'&&ui.q==='S'&&!!ui.cut&&!!RES&&RES.ok;
function ppState(S){ let p=ui.pp;
  if(ppCut()&&S.rm.get(ui.cut.mid)&&(!p||p.cutKey!==ui.cut.mid+':'+ui.cut.xi)) p=ui.pp={mid:ui.cut.mid,xi:ui.cut.xi,eta:p?p.eta:1,cutKey:ui.cut.mid+':'+ui.cut.xi};
  if(!p||!S.rm.get(p.mid)) p=ui.pp={mid:S.recs[0].m.id,xi:.5,eta:1}; return p; }
function ppSnapX(r,x){ if(!(M.step>0)) return x; return stepXs(r.L,M.step).reduce((a,b)=>Math.abs(b-x)<Math.abs(a-x)?b:a); }
/* τxy at fiber y, as action smohr: τ = V·Q/(I·b) from the section's shear distribution (sign −V), or V/As at the centroid without a width law */
function ppTau(s,y){ if(s.taus){ let best=s.taus[0]; for(const q of s.taus) if(Math.abs(q.yf-y)<Math.abs(best.yf-y)) best=q; return -Math.sign(s.V)*Math.abs(best.tau); }
  return s.As>0&&Math.abs(y)<1e-12*Math.max(s.d,1e-9)?-s.V/s.As:0; }
function ppAt(r,x,y){ const s=sectionStress(r,x), yy=Math.max(-s.cLow,Math.min(s.cUp,y)), sx=s.sig(yy), t=ppTau(s,yy), c=sx/2, R=Math.hypot(c,t);
  return {r,x,y:yy,s,sx,sy:0,txy:t,s1:c+R,s2:c-R,tmax:R,mat:item('mat',r.m.mat),sec:r.sec}; }
function ppPoint(S,p){ const r=S.rm.get(p.mid), x=ppSnapX(r,p.xi*r.L), s=sectionStress(r,x); return ppAt(r,x,-s.cLow+p.eta*(s.cUp+s.cLow)); }
/* the point of the member with the largest σ1 ('s1'), the smallest σ2 ('s2') or the largest τmax ('t'): stations × fibers */
function ppSearch(S,mid,kind){ const r=S.rm.get(mid); let best=null;
  const xs=M.step>0?stepXs(r.L,M.step):[...new Set([...samplesX(r,0),...Array.from({length:81},(_,i)=>r.L*i/80)])];
  for(const x of xs){ const s=sectionStress(r,x), sv=-Math.sign(s.V);   /* one section per station; τ of each fiber straight from its shear table */
    const fy=s.taus?s.taus.map(q=>[q.yf,sv*Math.abs(q.tau)]):[[-s.cLow,0],[0,ppTau(s,0)],[s.cUp,0]];
    for(const [y,t] of fy){ const sx=s.sig(y), R=Math.hypot(sx/2,t), v=kind==='s1'?sx/2+R:kind==='s2'?R-sx/2:R; if(!best||v>best.v+1e-9*Math.max(1,Math.abs(v))) best={v,x,y,s}; } }
  return {mid,xi:best.x/r.L,eta:(best.y+best.s.cLow)/(best.s.cUp+best.s.cLow)}; }
function ppHTML(opt){ const S=ppRes(); if(!S) return '<p class="tnote">The model cannot be analyzed yet (it needs members with a material and a section, and supports).</p>';
  return `<div class="ppick"><label class="ck">Member <select data-pp="m">${S.recs.map(r=>`<option value="${r.m.id}">${r.m.id} (node ${r.m.i} → node ${r.m.j}, L = ${fqu('len',r.L)})</option>`).join('')}</select></label>
   <label class="pprow" title="Position along the member, from its start node${M.step>0?' (snapped to the Step stations)':''}"><span>x</span><input type="range" data-pp="x" min="0" max="1" step="0.001"><span data-pp="xv"></span></label>
   ${opt.fiber===false?'':`<label class="pprow" title="Fiber height across the section, from the lower to the upper fiber"><span>y</span><input type="range" data-pp="y" min="0" max="1" step="0.0025"><span data-pp="yv"></span></label>
   <div class="btnrow" style="justify-content:flex-start;gap:4px">Go to the member's <button class="pb" data-ppj="s1" title="Point of the member with the largest principal stress σ1">largest σ1</button><button class="pb" data-ppj="s2" title="Point of the member with the smallest principal stress σ2">smallest σ2</button><button class="pb" data-ppj="t" title="Point of the member with the largest in-plane shear stress">largest τmax</button></div>`}
   <p class="tnote ppline" data-pp="line"></p></div>`; }
function ppMount(w,onPick,opt){ const S=ppRes(); if(!S) return; const p=ppState(S), q=k=>w.querySelector(`[data-pp="${k}"]`), fib=opt.fiber!==false;
  const upd=()=>{ q('m').value=p.mid; q('x').value=p.xi; if(q('y')) q('y').value=p.eta; const pt=ppPoint(S,p), s=pt.s, F=TL.sig;
    q('xv').textContent=`${fqu('len',pt.x)} of ${fqu('len',pt.r.L)}`;
    const wh=pt.y>=s.cUp-1e-9*s.d?'upper fiber':pt.y<=-s.cLow+1e-9*s.d?'lower fiber':Math.abs(pt.y)<1e-9*s.d?'centroid':'';
    if(q('yv')) q('yv').textContent=`${fqu('sec',pt.y)}${wh?' ('+wh+')':''}`;
    q('line').innerHTML=`Member ${pt.r.m.id} at x = ${fqu('len',pt.x)} from node ${pt.r.m.i}${fib?`, fiber y = ${fqu('sec',pt.y)} from the centroid toward the upper fibers`:''}: N = ${fqu('force',s.N)}, V = ${fqu('force',s.V)}, M = ${fqu('moment',s.M)}.`
      +(fib?` σx = N/A − M·y/I = ${F(pt.sx)}, σy = 0, τxy = −V·Q/(I·b) = ${F(pt.txy)}.`:'');
    onPick(pt); };
  w.addEventListener('input',e=>{ const k=e.target.dataset.pp; if(!k) return; e.stopPropagation(); if(k==='x') p.xi=+e.target.value; else if(k==='y') p.eta=+e.target.value; upd(); });
  w.addEventListener('change',e=>{ if(e.target.dataset.pp!=='m') return; e.stopPropagation(); p.mid=+e.target.value; upd(); });
  w.addEventListener('click',e=>{ const b=e.target.closest('[data-ppj]'); if(!b) return; Object.assign(p,ppSearch(S,p.mid,b.dataset.ppj)); upd(); });
  upd(); }
/* "Typed values / From the model" switch of a tool: el holds ppSrcHTML(); onPick(point) fills the tool, onTyped() gives the inputs back */
function ppSrcHTML(on){ const ok=!!ppRes(); return `<div class="btnrow ppsrc" style="justify-content:flex-start"><label class="ck"><input type="radio" name="ppsrc" value="t" ${on&&ok?'':'checked'}> Typed values</label><label class="ck"${ok?'':' title="Needs a model that can be analyzed"'}><input type="radio" name="ppsrc" value="m" ${on&&ok?'checked':''} ${ok?'':'disabled'}> From the model</label></div><div class="ppwrap"></div>`; }
function ppSource(el,opt,onPick,onTyped){ const w=el.querySelector('.ppwrap');
  const set=m=>{ if(m){ w.innerHTML=ppHTML(opt); ppMount(w,onPick,opt); } else { w.innerHTML=''; onTyped(); } };
  el.querySelectorAll('[name=ppsrc]').forEach(r=>r.addEventListener('change',e=>{ e.stopPropagation(); set(r.value==='m'); }));
  set(el.querySelector('[name=ppsrc]:checked').value==='m'); }
const ppLock=(el,keys,on)=>keys.forEach(k=>{ const i=el.querySelector(`[data-k="${k}"]`); if(i){ i.readOnly=on; i.style.background=on?'#F4F4F4':''; } });
const ppVal=(el,k,v,d=3)=>{ const i=el.querySelector(`[data-k="${k}"]`); if(i) i.value=fmtNum(v,'f',d); };
