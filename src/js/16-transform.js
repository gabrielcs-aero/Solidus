/* ================= Transformations ================= */
function transform(back){ if(!ui.sel.t){ ui.msg='Select members or nodes to transform.'; renderTop(); return; }
  const t=ui.trf, s=back?-1:1; if(!t.on) return;
  if(t.tab==='scale'&&!(t.f>0)){ ui.msg='The scale factor must be greater than zero.'; renderTop(); return; }
  let fn;
  if(t.tab==='move') fn=(x,y)=>[x+s*fromD('len',t.dx),y+s*fromD('len',t.dy)];
  else if(t.tab==='rotate'){ const ox=fromD('len',t.x),oy=fromD('len',t.y),a=s*t.ang*Math.PI/180,c=Math.cos(a),sn=Math.sin(a); fn=(x,y)=>[ox+(x-ox)*c-(y-oy)*sn,oy+(x-ox)*sn+(y-oy)*c]; }
  else if(t.tab==='scale'){ const ox=fromD('len',t.x),oy=fromD('len',t.y),f=back?1/t.f:t.f; if(!(f>0)) return; fn=(x,y)=>[ox+(x-ox)*f,oy+(y-oy)*f]; }
  else { const x1=fromD('len',t.x1),y1=fromD('len',t.y1),x2=fromD('len',t.x2),y2=fromD('len',t.y2),dx=x2-x1,dy=y2-y1,L2=dx*dx+dy*dy; if(!L2) return; fn=(x,y)=>{ const k=((x-x1)*dx+(y-y1)*dy)/L2, px=x1+k*dx, py=y1+k*dy; return [2*px-x,2*py-y]; }; }
  trfApply(fn,t.tab==='mirror',Math.max(fromD('len',t.tol||0),tolG())); }
function trfApply(fn,mirror,tol){ const t=ui.trf;
  commit(()=>{
    if(ui.sel.t==='d'){ M.dims.filter(d=>ui.sel.ids.has(d.id)).forEach(d=>{ const tgt=t.leave?(()=>{ const c={...d,id:M.next.d++}; M.dims.push(c); return c; })():d; [tgt.ax,tgt.ay]=fn(d.ax,d.ay); [tgt.bx,tgt.by]=fn(d.bx,d.by); if(mirror) tgt.off=-d.off; }); }
    else { const ms=ui.sel.t==='m'?selMembers():[], nodeIds=new Set(ui.sel.t==='n'?[...ui.sel.ids]:ms.flatMap(m=>[m.i,m.j]));
      if(t.leave&&!trfInRes()){ const map=new Map();
        nodeIds.forEach(id=>{ const n=nodeById(id), [x,y]=fn(n.x,n.y); let e=M.nodes.find(o=>Math.hypot(o.x-x,o.y-y)<tol); if(!e){ e=addNode(x,y); e.sup=n.sup?JSON.parse(JSON.stringify(n.sup)):null; e.hinge=n.hinge; e.load=n.load; } map.set(id,e.id); });
        const newIds=[]; ms.forEach(m=>{ const i=map.get(m.i), j=map.get(m.j); if(i===j||M.members.some(o=>(o.i===i&&o.j===j)||(o.i===j&&o.j===i))) return; const c=addMember(i,j,m); c.hi=m.hi; c.hj=m.hj; c.ld={...m.ld}; newIds.push(c.id); });
        if(!t.desel) ui.sel={t:ui.sel.t,ids:new Set(ui.sel.t==='m'?newIds:[...map.values()])}; }
      else { // Without "Maintain topology" the selected members are detached from the members that stay: shared nodes are duplicated.
        if(ui.sel.t==='m'&&!t.keep&&!trfInRes()){ const selIds=new Set(ms.map(m=>m.id));
          for(const id of [...nodeIds]){ if(!M.members.some(m=>!selIds.has(m.id)&&(m.i===id||m.j===id))) continue; const n=nodeById(id), c=addNode(n.x,n.y); c.hinge=n.hinge;
            ms.forEach(m=>{ if(m.i===id) m.i=c.id; if(m.j===id) m.j=c.id; }); nodeIds.delete(id); nodeIds.add(c.id); } }
        nodeIds.forEach(id=>{ const n=nodeById(id); [n.x,n.y]=fn(n.x,n.y); });
        for(const id of nodeIds){ const n=nodeById(id), o=M.nodes.find(o=>o.id!==id&&!nodeIds.has(o.id)&&Math.hypot(o.x-n.x,o.y-n.y)<tol); if(o){ M.members.forEach(m=>{ if(m.i===id) m.i=o.id; if(m.j===id) m.j=o.id; }); M.nodes=M.nodes.filter(x=>x.id!==id); } }
        M.members=M.members.filter((m,i,a)=>m.i!==m.j&&a.findIndex(o=>(o.i===m.i&&o.j===m.j)||(o.i===m.j&&o.j===m.i))===i); }
    }
    if(t.desel) clearSel();
  }); }
/* Transformations with the mouse (Ftool manual, section 2.7), while "Enable transform" is on: Move: origin, then end; Rotate: center,
   start of the arc, end of the arc; Scale: origin, reference vector, transformed vector (factor = ratio of their lengths); Mirror: two
   points of the line. A dashed feedback shows the result until the last click. The Tolerance box is ignored (8 pixels at the current zoom). */
const TRF_CLICKS={move:2,rotate:3,scale:3,mirror:2};
/* Ftool also allows transformations while showing diagrams, the deformed shape or influence lines (not envelopes); there the
   topology is always kept and the results follow at once. */
const trfInRes=()=>ui.res==='diag'||ui.res==='il';
const trfMouse=()=>ui.panel==='trf'&&ui.trf.on&&!!ui.sel.t&&(!ui.res||trfInRes());
function trfMouseFn(pts){ const t=ui.trf.tab, [o,a,b]=pts, L=v=>toD('len',v); if(!a) return null;
  if(t==='move'){ const dx=a.x-o.x, dy=a.y-o.y; return {fn:(x,y)=>[x+dx,y+dy],set:{dx:L(dx),dy:L(dy)}}; }
  if(t==='mirror'){ const dx=a.x-o.x, dy=a.y-o.y, L2=dx*dx+dy*dy; if(!(L2>0)) return null;
    return {fn:(x,y)=>{ const k=((x-o.x)*dx+(y-o.y)*dy)/L2, px=o.x+k*dx, py=o.y+k*dy; return [2*px-x,2*py-y]; },set:{x1:L(o.x),y1:L(o.y),x2:L(a.x),y2:L(a.y)}}; }
  if(!b) return null;
  if(t==='rotate'){ let an=Math.atan2(b.y-o.y,b.x-o.x)-Math.atan2(a.y-o.y,a.x-o.x); if(an>Math.PI) an-=2*Math.PI; if(an<=-Math.PI) an+=2*Math.PI; const c=Math.cos(an), s=Math.sin(an);
    return {fn:(x,y)=>[o.x+(x-o.x)*c-(y-o.y)*s,o.y+(x-o.x)*s+(y-o.y)*c],set:{x:L(o.x),y:L(o.y),ang:an*180/Math.PI}}; }
  const r0=Math.hypot(a.x-o.x,a.y-o.y), f=Math.hypot(b.x-o.x,b.y-o.y)/r0; if(!(r0>0)||!(f>0)) return null;
  return {fn:(x,y)=>[o.x+(x-o.x)*f,o.y+(y-o.y)*f],set:{x:L(o.x),y:L(o.y),f}}; }
function trfClick(p){ ui.trfPts.push(p); if(ui.trfPts.length<TRF_CLICKS[ui.trf.tab]){ draw(); return; }
  const T=trfMouseFn(ui.trfPts); ui.trfPts=[]; if(!T){ draw(); return; } Object.assign(ui.trf,T.set); trfApply(T.fn,ui.trf.tab==='mirror',8/view.s); }
// Feedback: construction lines from the picked points to the cursor, and the selection where it would go (members attached to moved
// nodes stretch with them when "Maintain topology" is on).
function drawTrfFeedback(cur){ const P=C(), pts=[...ui.trfPts,cur]; ctx.save(); ctx.strokeStyle=P.hint; ctx.lineWidth=1; ctx.setLineDash([4,3]);
  for(let i=1;i<pts.length;i++){ const [a,b]=[toS(pts[i-1].x,pts[i-1].y),toS(pts[i].x,pts[i].y)]; line(...a,...b); }
  const T=trfMouseFn(pts); if(T){ const moved=new Set(ui.sel.t==='n'?[...ui.sel.ids]:ui.sel.t==='m'?selMembers().flatMap(m=>[m.i,m.j]):[]), selM=new Set(ui.sel.t==='m'?[...ui.sel.ids]:[]);
    const at=id=>{ const n=nodeById(id); return moved.has(id)?T.fn(n.x,n.y):[n.x,n.y]; };
    ctx.setLineDash([6,3]); ctx.lineWidth=1.4;
    for(const m of M.members){ const inSel=selM.has(m.id)||(ui.sel.t==='n'&&moved.has(m.i)&&moved.has(m.j)), touch=moved.has(m.i)||moved.has(m.j);
      if(!inSel&&!(ui.trf.keep&&touch)) continue; const a=toS(...at(m.i)), b=toS(...at(m.j)); line(...a,...b); }
    if(ui.sel.t==='n') for(const id of moved){ const [x,y]=toS(...at(id)); ctx.strokeRect(x-3,y-3,6,6); }
    if(ui.sel.t==='d') for(const d of M.dims.filter(d=>ui.sel.ids.has(d.id))){ line(...toS(...T.fn(d.ax,d.ay)),...toS(...T.fn(d.bx,d.by))); } }
  ctx.restore(); }

