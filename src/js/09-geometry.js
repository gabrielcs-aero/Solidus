/* ================= Geometry & editing ================= */
function bbox(){ const xs=[],ys=[]; M.nodes.forEach(n=>{xs.push(n.x);ys.push(n.y);}); if(M.disp.dims) M.dims.forEach(d=>{ const n=dimN(d); xs.push(d.ax+n[0]*d.off,d.bx+n[0]*d.off); ys.push(d.ay+n[1]*d.off,d.by+n[1]*d.off); });
  if(!xs.length) return null; return {x0:Math.min(...xs),y0:Math.min(...ys),x1:Math.max(...xs),y1:Math.max(...ys)}; }
function extent(){ const b=bbox(); return b?Math.max(b.x1-b.x0,b.y1-b.y0,1e-3):10; }
const tolG=()=>1e-6*Math.max(1,extent());
function fit(){ if(!W) return; const b=bbox(); if(!b){ view.s=Math.min(W,H)/12; view.ox=W/2; view.oy=H/2; draw(); return; }
  const w=Math.max(b.x1-b.x0,extent()*.25), h=Math.max(b.y1-b.y0,extent()*.25), m=.12;
  view.s=Math.min(W*(1-2*m)/w,H*(1-2*m)/h); view.ox=W/2-(b.x0+b.x1)/2*view.s; view.oy=H/2+(b.y0+b.y1)/2*view.s; draw(); }
function zoomAt(sx,sy,f){ view.ox=sx-(sx-view.ox)*f; view.oy=sy-(sy-view.oy)*f; view.s*=f; draw(); }
function segDist(px,py,x1,y1,x2,y2){ const dx=x2-x1,dy=y2-y1,L2=dx*dx+dy*dy; let t=L2?((px-x1)*dx+(py-y1)*dy)/L2:0; t=Math.max(0,Math.min(1,t)); return [Math.hypot(px-(x1+t*dx),py-(y1+t*dy)),t]; }
function hitNode(sx,sy,r=8){ let best=null,bd=r; for(const n of M.nodes){ const [x,y]=toS(n.x,n.y),d=Math.hypot(x-sx,y-sy); if(d<bd){bd=d;best=n;} } return best; }
function hitMember(sx,sy,r=6){ let best=null,bd=r; for(const m of M.members){ const a=nodeById(m.i),b=nodeById(m.j); const [x1,y1]=toS(a.x,a.y),[x2,y2]=toS(b.x,b.y),[d,t]=segDist(sx,sy,x1,y1,x2,y2); if(d<bd){bd=d;best={m,t};} } return best; }
function dimN(d){ const L=Math.hypot(d.bx-d.ax,d.by-d.ay)||1; return [-(d.by-d.ay)/L,(d.bx-d.ax)/L]; }
function hitDim(sx,sy){ if(!M.disp.dims) return null; for(const d of M.dims){ const n=dimN(d); const [x1,y1]=toS(d.ax+n[0]*d.off,d.ay+n[1]*d.off),[x2,y2]=toS(d.bx+n[0]*d.off,d.by+n[1]*d.off); if(segDist(sx,sy,x1,y1,x2,y2)[0]<6) return d; } return null; }
function snapPt(sx,sy){
  const hn=hitNode(sx,sy,9); if(hn) return {x:hn.x,y:hn.y,k:'node'};
  const hm=hitMember(sx,sy,6); if(hm){ const a=nodeById(hm.m.i),b=nodeById(hm.m.j); return {x:a.x+(b.x-a.x)*hm.t,y:a.y+(b.y-a.y)*hm.t,k:'member'}; }
  let [x,y]=toW(sx,sy); if(M.grid.on&&M.grid.snap&&M.grid.dx>0&&M.grid.dy>0){ x=Math.round(x/M.grid.dx)*M.grid.dx; y=Math.round(y/M.grid.dy)*M.grid.dy; return {x,y,k:'grid'}; }
  return {x,y,k:'free'};
}
function splitMember(m,t){ const a=nodeById(m.i),b=nodeById(m.j); const n=addNode(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
  const oldJ=m.j, oldHj=m.hj, hadL=m.ld.l||m.ld.e; m.j=n.id; m.hj=false;
  const m2=addMember(n.id,oldJ,m); m2.hj=oldHj; if(hadL){ m.ld.l=null; m.ld.e=null; ui.msg='Linear loads and end moments were removed from the divided member.'; } return n.id; }
function resolvePoint(p,tl){ const tol=tl||tolG()*10;
  for(const n of M.nodes) if(Math.hypot(n.x-p.x,n.y-p.y)<tol) return n.id;
  for(const m of [...M.members]){ const a=nodeById(m.i),b=nodeById(m.j),[d,t]=segDist(p.x,p.y,a.x,a.y,b.x,b.y); if(d<tol&&t>1e-6&&t<1-1e-6) return splitMember(m,t); }
  return addNode(p.x,p.y).id; }
function segInter(p1,p2,p3,p4){ const d=(p2.x-p1.x)*(p4.y-p3.y)-(p2.y-p1.y)*(p4.x-p3.x); if(Math.abs(d)<1e-14) return null;
  const t=((p3.x-p1.x)*(p4.y-p3.y)-(p3.y-p1.y)*(p4.x-p3.x))/d, u=((p3.x-p1.x)*(p2.y-p1.y)-(p3.y-p1.y)*(p2.x-p1.x))/d; return {t,u}; }
function insertMember(A,B,tl){ const tol=tl||tolG()*10;
  if(Math.hypot(A.x-B.x,A.y-B.y)<tol) return;
  pushUndo(); const eps=1e-9;
  for(const m of [...M.members]){ const a=nodeById(m.i),b=nodeById(m.j), r=segInter(A,B,a,b); if(r&&r.t>eps&&r.t<1-eps&&r.u>eps&&r.u<1-eps) splitMember(m,r.u); }
  const ia=resolvePoint(A,tl), ib=resolvePoint(B,tl), na=nodeById(ia), nb=nodeById(ib);
  const ts=[{t:0,id:ia},{t:1,id:ib}], L2=(nb.x-na.x)**2+(nb.y-na.y)**2;
  for(const n of M.nodes){ if(n.id===ia||n.id===ib) continue; const [d,t]=segDist(n.x,n.y,na.x,na.y,nb.x,nb.y); if(d<tol&&t>eps&&t<1-eps) ts.push({t,id:n.id}); }
  ts.sort((p,q)=>p.t-q.t);
  for(let k=0;k<ts.length-1;k++){ const i=ts[k].id,j=ts[k+1].id; if(i===j||M.members.some(m=>(m.i===i&&m.j===j)||(m.i===j&&m.j===i))) continue; addMember(i,j); }
  changed();
}
function insertNode(p,tl){ pushUndo(); resolvePoint(p,tl); changed(); }
function insertDim(a,b,c){ const d={id:M.next.d++,ax:a.x,ay:a.y,bx:b.x,by:b.y,off:0}; const n=dimN(d); d.off=(c.x-a.x)*n[0]+(c.y-a.y)*n[1]; if(Math.hypot(b.x-a.x,b.y-a.y)<1e-9) return; pushUndo(); M.dims.push(d); changed(); }
function deleteSel(){ if(!ui.sel.t) return; commit(()=>{
  const gone=ui.sel.t==='m'?M.members.filter(m=>ui.sel.ids.has(m.id)):ui.sel.t==='n'?M.members.filter(m=>ui.sel.ids.has(m.i)||ui.sel.ids.has(m.j)):[];
  const touched=new Set(gone.flatMap(m=>[m.i,m.j]));
  M.members=M.members.filter(m=>!gone.includes(m));
  const dims=new Set([...(ui.sel.t==='d'?ui.sel.ids:[]),...(ui.sel.dims||[])]); M.dims=M.dims.filter(d=>!dims.has(d.id));
  const used=new Set(); M.members.forEach(m=>{used.add(m.i);used.add(m.j);});
  // nodes left without members by this deletion go too (with their supports and loads); standalone nodes inserted on purpose stay
  M.nodes=M.nodes.filter(n=>!(ui.sel.t==='n'&&ui.sel.ids.has(n.id))&&(used.has(n.id)||!touched.has(n.id)));
  clearSel(); }); }

