/* ================= Canvas interaction ================= */
let drag=null, pan=null, spaceDown=false;
function sp(e){ const r=cv.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; }
cv.addEventListener('contextmenu',e=>e.preventDefault());
// Right click without dragging: info on the node or member under the cursor (and a point query in results)
function rightClick(sx,sy){
    const hn=hitNode(sx,sy), hm=hn?null:hitMember(sx,sy);
    if(hn){ ui.info={t:'n',id:hn.id}; ui.sel={t:'n',ids:new Set([hn.id]),dims:new Set()}; }
    else if(hm){ ui.info={t:'m',id:hm.m.id}; ui.sel={t:'m',ids:new Set([hm.m.id]),dims:new Set()}; if(ui.res&&RES&&RES.ok&&!(ui.res==='il'&&ui.ilPick)&&ui.q!=='S'){ pointQuery(hm); } }
    else ui.info=null;
    renderAll(); }
cv.addEventListener('mousedown',e=>{ if(e.button===1) e.preventDefault(); });   // keep Chrome's autoscroll off the middle button
cv.addEventListener('pointerdown',e=>{ closeMenu(); const [sx,sy]=sp(e); cv.setPointerCapture(e.pointerId);
  const startPan=click=>{ pan={sx,sy,ox:view.ox,oy:view.oy,moved:!click,click}; };
  if(e.button===1){ startPan(null); cv.style.cursor='grabbing'; return; }
  if(e.button===2){ // right button: cancel input; a click shows info, a drag pans
    if(ui.pts.length){ ui.pts=[]; ui.msg=''; renderAll(); return; }
    if(ui.trfPts.length){ ui.trfPts=[]; draw(); return; }
    if(ui.zoomStart){ ui.zoomStart=null; ui.zoomBox=null; draw(); return; }
    startPan(()=>rightClick(sx,sy)); return; }
  if(spaceDown){ startPan(null); cv.style.cursor='grabbing'; return; }
  if(ui.res&&e.shiftKey&&fbdOn()&&M.opt.truss){ startPan(()=>{ const hm=hitMember(sx,sy,8); if(!hm) return; const id=hm.m.id, f=ui.fbd&&ui.fbd.t==='tc'?ui.fbd:{t:'tc',ids:[],side:null};   /* truss method of sections: Shift+click members to cut */
      f.ids=f.ids.includes(id)?f.ids.filter(x=>x!==id):[...f.ids,id]; f.side=null; ui.fbd=f.ids.length?f:null; renderAll(); }); return; }
  if(ui.res&&e.shiftKey){ startPan(()=>{ const hm=hitMember(sx,sy,8); if(!hm) return; const id=hm.m.id;   // Shift+click in results: add or remove members from the selection
      if(ui.sel.t==='m'){ ui.sel.ids.has(id)?ui.sel.ids.delete(id):ui.sel.ids.add(id); if(!ui.sel.ids.size) ui.sel.t=null; } else ui.sel={t:'m',ids:new Set([id]),dims:new Set()}; renderAll(); }); return; }
  if(ui.res&&ui.panel==='trf'&&trfInRes()){ if(trfMouse()){ trfClick(snapPt(sx,sy)); return; } startPan(()=>clickSelect(sx,sy,e.shiftKey)); return; }   /* transform panel open: clicks select */
  if(ui.res){ startPan(()=>resultClick(sx,sy)); return; }
  if(ui.tool==='none'){ startPan(()=>{}); return; }
  if(ui.tool==='zoom'){ if(!ui.zoomStart){ ui.zoomStart=[sx,sy]; ui.zoomBox={sx,sy,ex:sx,ey:sy}; } else { const [x0,y0]=ui.zoomStart; ui.zoomStart=null; ui.zoomBox=null;
      if(Math.hypot(sx-x0,sy-y0)<4) zoomAt(sx,sy,1.6); else { const [wa,wb]=toW(Math.min(x0,sx),Math.min(y0,sy)), [wc,wd]=toW(Math.max(x0,sx),Math.max(y0,sy)); const s=Math.min(W/(wc-wa),H/(wb-wd)); view.s=s; view.ox=W/2-(wa+wc)/2*s; view.oy=H/2+(wb+wd)/2*s; draw(); } } return; }
  if(ui.kbd&&['member','node','dim'].includes(ui.tool)) return;
  if(['member','node','dim'].includes(ui.tool)){ const p=snapPt(sx,sy); ui.pts.push(p);
    const need={member:2,node:1,dim:3}[ui.tool];
    if(ui.pts.length>=need){ const pts=ui.pts; ui.pts=[]; if(ui.tool==='member') insertMember(pts[0],pts[1]); else if(ui.tool==='node') insertNode(pts[0]); else insertDim(pts[0],pts[1],pts[2]); }
    draw(); return; }
  if(trfMouse()){ trfClick(snapPt(sx,sy)); return; }   /* transformation with the mouse */
  // select mode
  drag={sx,sy,shift:e.shiftKey,moved:false};
});
cv.addEventListener('pointermove',e=>{ const [sx,sy]=sp(e);
  if(pan){ if(!pan.moved&&Math.hypot(sx-pan.sx,sy-pan.sy)>4){ pan.moved=true; cv.style.cursor='grabbing'; } if(pan.moved){ view.ox=pan.ox+sx-pan.sx; view.oy=pan.oy+sy-pan.sy; draw(); return; } }
  const snap=(['member','node','dim'].includes(ui.tool)||trfMouse())&&!ui.res?snapPt(sx,sy):null; ui.hover={sx,sy,snap};
  const [wx,wy]=snap?[snap.x,snap.y]:toW(sx,sy); $('#cX').textContent='X: '+fqu('len',wx); $('#cY').textContent='Y: '+fqu('len',wy);
  if(ui.zoomStart){ ui.zoomBox={sx:ui.zoomStart[0],sy:ui.zoomStart[1],ex:sx,ey:sy}; }
  if(ui.tool==='member'&&ui.pts.length&&snap){ const p=ui.pts[0], L=Math.hypot(snap.x-p.x,snap.y-p.y); ui.msg=`Member length: ${fqu('len',L)}`; $('#msg').textContent=ui.msg; }
  if(drag){ if(!drag.moved&&Math.hypot(sx-drag.sx,sy-drag.sy)>4) drag.moved=true; if(drag.moved){ ui.fence={sx:drag.sx,sy:drag.sy,ex:sx,ey:sy}; } }
  draw(); });
cv.addEventListener('pointerup',e=>{ const [sx,sy]=sp(e); if(pan){ const p=pan; pan=null; cv.style.cursor=''; if(!p.moved&&p.click) p.click(); return; } if(!drag) return; const d=drag; drag=null; const f=ui.fence; ui.fence=null;
  if(!d.moved){ clickSelect(sx,sy,d.shift); return; }
  const x0=Math.min(f.sx,f.ex),x1=Math.max(f.sx,f.ex),y0=Math.min(f.sy,f.ey),y1=Math.max(f.sy,f.ey), window_=f.ex>=f.sx;
  const inside=(x,y)=>x>=x0&&x<=x1&&y>=y0&&y<=y1;
  const crossesSeg=(ax,ay,bx,by)=>{ if(inside(ax,ay)||inside(bx,by)) return true; const E=[[x0,y0,x1,y0],[x1,y0,x1,y1],[x1,y1,x0,y1],[x0,y1,x0,y0]]; return E.some(([p,q,r,s])=>{ const t=segInter({x:ax,y:ay},{x:bx,y:by},{x:p,y:q},{x:r,y:s}); return t&&t.t>=0&&t.t<=1&&t.u>=0&&t.u<=1; }); };
  const want=d.shift&&ui.sel.t?ui.sel.t:null;
  let mids=[], nids=[];
  if(!want||want==='m') mids=M.members.filter(m=>{ const a=nodeById(m.i),b=nodeById(m.j),[ax,ay]=toS(a.x,a.y),[bx,by]=toS(b.x,b.y); return window_?inside(ax,ay)&&inside(bx,by):crossesSeg(ax,ay,bx,by); }).map(m=>m.id);
  if((!want&&!mids.length)||want==='n') nids=M.nodes.filter(n=>inside(...toS(n.x,n.y))).map(n=>n.id);
  const dids=!M.disp.dims||(want&&want!=='d'&&!ui.sel.dims)?[]:M.dims.filter(dm=>{ const n=dimN(dm),o=dm.off, P=[toS(dm.ax,dm.ay),toS(dm.bx,dm.by),toS(dm.ax+n[0]*o,dm.ay+n[1]*o),toS(dm.bx+n[0]*o,dm.by+n[1]*o)];
    return window_?P.every(p=>inside(...p)):crossesSeg(...P[2],...P[3])||crossesSeg(...P[0],...P[2])||crossesSeg(...P[1],...P[3]); }).map(dm=>dm.id);
  const t=mids.length?'m':nids.length?'n':dids.length?'d':want, ids=mids.length?mids:nids.length?nids:dids, extra=t==='d'?[]:dids;
  if(d.shift&&ui.sel.t===t){ ids.forEach(i=>ui.sel.ids.add(i)); ui.sel.dims=new Set([...(ui.sel.dims||[]),...extra]); }
  else ui.sel={t:ids.length?t:null,ids:new Set(ids),dims:new Set(extra)};
  renderAll(); });
function clickSelect(sx,sy,shift){ const hm=hitMember(sx,sy), hn=hitNode(sx,sy), hd=!hm&&!hn?hitDim(sx,sy):null;
  // Shift-adding to a member selection prefers the member over a node at its end, so clicks near the ends still add members
  const pick=shift&&ui.sel.t==='m'&&hm?['m',hm.m.id]:hn?['n',hn.id]:hm?['m',hm.m.id]:hd?['d',hd.id]:null;
  if(!pick){ if(!shift) clearSel(); renderAll(); return; }
  const [t,id]=pick;
  if(shift&&ui.sel.t===t){ ui.sel.ids.has(id)?ui.sel.ids.delete(id):ui.sel.ids.add(id); if(!ui.sel.ids.size) ui.sel.t=null; }
  else ui.sel={t,ids:new Set([id])};
  renderAll(); }
function resultClick(sx,sy){ if(!RES||!RES.ok) return; const hm=hitMember(sx,sy,8);
  if(fbdOn()){ const hn=hitNode(sx,sy); const side=ui.fbd&&ui.fbd.t==='m'&&hm&&ui.fbd.id===hm.m.id?ui.fbd.side:'i'; ui.fbd=hn&&RES.idx.has(hn.id)?{t:'n',id:hn.id}:hm?{t:'m',id:hm.m.id,x:hm.t*RES.rm.get(hm.m.id).L,side}:null; ui.info=null; renderAll(); return; } if(!hm){ ui.msg=''; ui.pq=null; renderTop(); draw(); return; } const r=RES.rm.get(hm.m.id); if(!r) return; const x=hm.t*r.L;
  if(ui.res==='il'){ if(ui.ilPick){ ui.pq=null; ui.il=influence(RES,r.m.id,x,ui.q); ilTrainCalc(); ui.scaleVal={}; ui.pot=0; $('#pot').value=0; ui.msg=''; renderAll(); return; }
    pointQuery(hm); renderTop(); draw(); return; }
  if(ui.res==='env'){ envQuery(hm); renderTop(); draw(); return; }
  if(ui.q==='S'){ ui.cut={mid:r.m.id,xi:hm.t}; ui.info=null; ui.msg=''; renderAll(); return; }
  pointQuery(hm); renderTop(); draw(); }
// Value at a point, written to the message line in Ftool's wording
function pointQuery(hm){ if(ui.res==='env'){ envQuery(hm); return; } const r=RES.rm.get(hm.m.id); if(!r) return; const x=hm.t*r.L; ui.pq={mid:r.m.id,x}; const pos=`at local pos.: x = ${fqu('len',x)}  L = ${fqu('len',r.L)}  -  `;
  if(ui.res==='il'){ if(!ui.il) return; const line=ui.il.lines.find(l=>l.r===r); if(!line) return; let best=line.pts[0]; line.pts.forEach(p=>{ if(Math.abs(p.a-x)<Math.abs(best.a-x)) best=p; });
    ui.msg=`Influence line${ui.q==='D'?` of ${ui.il.comp}`:''} ${pos}Value: ${fmtIL(ui.q,best.v)}${ui.q==='M'?' '+U('len'):ui.q==='D'?` ${U(ui.il.comp==='Rz'?'rot':'disp')}/${U('force')}`:''}`; return; }
  if(ui.q==='D'){ const d=r.defl(x); ui.msg=`Displ./rotat. ${pos}Dx: ${fmtNum(toD('disp',d[0]),'e',3)} ${U('disp')}  Dy: ${fmtNum(toD('disp',d[1]),'e',3)} ${U('disp')}  Rz: ${fmtNum(toD('rot',r.rotAt(x)),'e',3)} ${U('rot')}`; return; }
  const v=r.val(ui.q,x), nm={N:'Axial force',V:'Shear force',M:'Bending moment'}[ui.q];
  ui.msg=`${nm} ${pos}Value: ${fqu(QN[ui.q][1],v)}${ui.q==='N'?(v>1e-9?' - Tension':v<-1e-9?' - Compression':''):''}`; }
cv.addEventListener('wheel',e=>{ e.preventDefault(); const [sx,sy]=sp(e); zoomAt(sx,sy,Math.exp(-e.deltaY*.0015)); },{passive:false});
(()=>{ const d=$('#dial'); let y0=null; d.addEventListener('pointerdown',e=>{ y0=e.clientY; d.setPointerCapture(e.pointerId); });
  d.addEventListener('pointermove',e=>{ if(y0==null) return; zoomAt(W/2,H/2,Math.exp((y0-e.clientY)*.01)); y0=e.clientY; }); d.addEventListener('pointerup',()=>y0=null); })();

