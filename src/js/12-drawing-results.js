// Chosen deformed-configuration component at local position x: DX, DY (global), DU, DV (member axes) or RZ
function defVal(r,x){ const d=r.defl(x), k=ui.defComp; if(k==='none') return null;
  const v=k==='Dx'?d[0]:k==='Dy'?d[1]:k==='Du'?d[0]*r.c+d[1]*r.s:k==='Dv'?-d[0]*r.s+d[1]*r.c:r.rotAt(x);
  return {v, txt:fmtNum(toD(k==='Rz'?'rot':'disp',v),'e',3)}; }
function drawDeformed(){ const P=C(), f=curScale()*(ui.anim?ui.animK:1);
  ctx.strokeStyle=P.diag; ctx.lineWidth=1.4;
  for(const r of RES.recs){ const a=nodeById(r.m.i); ctx.beginPath(); for(let i=0;i<=30;i++){ const x=r.L*i/30, d=r.defl(x), [sx,sy]=toS(a.x+r.c*x+f*d[0],a.y+r.s*x+f*d[1]); i?ctx.lineTo(sx,sy):ctx.moveTo(sx,sy); } ctx.stroke(); }
  // As in Ftool: the chosen component is written in red at every node, centered under the displaced node ("DY = -1.356e+00").
  // Zero values (supports) are left out; a node whose members disagree (hinge, DU/DV on members at an angle) gets one line per value.
  if(ui.defComp==='none') return; const byNode=new Map(), tiny=1e-12;
  for(const r of RES.recs) for(const [nid,x] of [[r.m.i,0],[r.m.j,r.L]]){ const dv=defVal(r,x); if(Math.abs(dv.v)<tiny) continue; const n=nodeById(nid), d=r.defl(x);
    let e=byNode.get(nid); if(!e) byNode.set(nid,e={p:toS(n.x+f*d[0],n.y+f*d[1]),t:[]}); if(!e.t.includes(dv.txt)) e.t.push(dv.txt); }
  ctx.font=FONT(); const nm=ui.defComp.toUpperCase();
  for(const e of byNode.values()) e.t.forEach((t,i)=>{ const s=`${nm} = ${t}`, w=ctx.measureText(s).width; const x=Math.min(Math.max(e.p[0],w/2+3),W-w/2-3); text(s,x,e.p[1]+12+i*13,P.sel); });
}
// Influence-line values: dimensionless for N and V, length (the Length unit) for M, each with its own format from the Units dialog.
function fmtIL(q,v){ if(q==='D') return fmtNum(toD(ui.il&&ui.il.comp==='Rz'?'rot':'disp',v),'e',3); return q==='M'?fmtNum(toD('len',v),M.units.ilM.f,M.units.ilM.d):fmtNum(v,M.units.ilF.f,M.units.ilF.d); }
const IL_NAME={N:'axial force',V:'shear force',M:'bending moment'};
// As in Ftool: the line is cut at the section; each straight piece gets its end ordinates and values (one value in the middle when it is constant). The section is a red dot.
function drawIL(){ const P=C(), il=ui.il; if(!il) return; const f=curScale(), q=ui.q;
  for(const {r,pts} of il.lines){ const a=nodeById(r.m.i);
    const side=M.opt.ilPos==='lower'?r.low:(q==='M'?r.low.map(v=>v*(M.opt.mPos==='tension'?1:-1)):r.up);
    const ps=pts.map(p=>{ const bx=a.x+r.c*p.a, by=a.y+r.s*p.a, o=p.v*f; return {a:p.a,v:p.v,b:toS(bx,by),o:toS(bx+side[0]*o,by+side[1]*o)}; });
    ctx.strokeStyle=P.diag; ctx.lineWidth=1.2; ctx.beginPath(); ps.forEach((p,i)=>i?ctx.lineTo(...p.o):ctx.moveTo(...p.o)); ctx.stroke();
    const own=r.m.id===il.tid, cut=own?ps.findIndex(p=>p.a>=il.xs-1e-8*r.L):-1;
    const pieces=own&&cut>0?[ps.slice(0,cut),ps.slice(cut)]:[ps], tol=il.ext*1e-6;
    for(const pc of pieces){ if(pc.length<2) continue; const p0=pc[0], p1=pc[pc.length-1];
      ctx.strokeStyle=P.diag; ctx.lineWidth=1; for(const p of [p0,p1]) if(Math.abs(p.v)>tol) line(...p.b,...p.o);
      if(!M.disp.resVal) continue;
      const put=p=>{ if(Math.abs(p.v)<=tol) return; const dx=p.o[0]-p.b[0], dy=p.o[1]-p.b[1], d=Math.hypot(dx,dy)||1; text(fmtIL(q,p.v),p.o[0]+dx/d*8,p.o[1]+dy/d*8,P.val,readAng(r.c,-r.s)); };
      if(Math.abs(p0.v-p1.v)<=tol) put(pc[Math.floor(pc.length/2)]); else { put(p0); put(p1); } } }
  const T=RES.rm.get(il.tid); if(T){ const a=nodeById(T.m.i), [sx,sy]=toS(a.x+T.c*il.xs,a.y+T.s*il.xs); ctx.fillStyle=P.sel; ctx.beginPath(); ctx.arc(sx,sy,3,0,7); ctx.fill(); } }
/* A load train drawn standing on a horizontal screen line Ly, as Ftool draws it: concentrated loads as arrows ending on the line with the
   value written vertically to their left, distributed loads as a comb of arrows (height proportional to the intensity) with the value
   written vertically above the middle of each piece. X: world x of the path origin; lay: trainLayout() result (path coordinates). */
function drawTrainOn(lay,X,Ly){ const P=C(), col=P.load, k=sz('load'), sx=u=>toS(X+u,0)[0];
  ctx.save(); ctx.beginPath(); ctx.rect(0,0,W,H); ctx.clip();
  // distributed: sum overlapping pieces into intervals of constant intensity
  const bp=[...new Set(lay.dist.flatMap(p=>[p[0],p[1]]))].sort((a,b)=>a-b), iv=[];
  for(let i=1;i<bp.length;i++){ const a=bp[i-1], b=bp[i], m=(a+b)/2, q=lay.dist.reduce((s,p)=>s+(p[0]<=m&&m<=p[1]?p[2]:0),0);
    if(Math.abs(q)<1e-12) continue; const l=iv[iv.length-1]; if(l&&Math.abs(l[1]-a)<1e-12&&Math.abs(l[2]-q)<1e-9*Math.abs(q)) l[1]=b; else iv.push([a,b,q]); }
  const qm=Math.max(1e-12,...iv.map(v=>Math.abs(v[2])));
  for(const [a,b,q] of iv){ const x1=sx(a), x2=sx(b), h=Math.max(4,22*k*Math.abs(q)/qm); ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=1;
    line(x1,Ly-h,x2,Ly-h); const n=Math.max(1,Math.round((x2-x1)/8)); for(let i=0;i<=n;i++){ const x=x1+(x2-x1)*i/n; line(x,Ly-h,x,Ly-2); head(x,Ly-1,0,1,4*k); }
    if(M.disp.loadVal) text(fqu('dist',Math.abs(q)),(x1+x2)/2,Ly-h-3,col,-Math.PI/2,'left','top'); }
  for(const [u,Pv] of lay.conc){ const x=sx(u); arrowTo(x,Ly-22*k,x,Ly-1,col,6*k); if(M.disp.loadVal) text(fqu('force',Math.abs(Pv)),x+1,Ly-22*k-2,col,-Math.PI/2,'left','bottom'); }
  ctx.restore(); }
// Influence-line mode with a load train: two lines along the path, the train at its maximum position on the side where positive
// ordinates are drawn and at its minimum position on the other side (Ftool: 15 px beyond the largest ordinate on top, 84 px below).
function drawILTrain(){ const t=ui.ilTr, il=ui.il; if(!t||!il||!RES) return; const P=C(), segs=t.path.segs, ys=[];
  segs.forEach(g=>{ const a=nodeById(g.r.m.i), b=nodeById(g.r.m.j); ys.push(a.y,b.y); });
  const X=t.path.x0, ext=il.ext*curScale()*view.s, yTop=toS(0,Math.max(...ys))[1]-ext-15, yBot=toS(0,Math.min(...ys))[1]+ext+15+69*sz('load');
  const xa=toS(X,0)[0], xb=toS(X+t.Lp,0)[0]; ctx.strokeStyle=P.diag; ctx.lineWidth=1.2; line(xa,yTop,xb,yTop); line(xa,yBot,xb,yBot);
  const posBelow=M.opt.ilPos==='lower'||(ui.q==='M'&&M.opt.mPos==='tension');
  drawTrainOn(t.layout(t.pmax,1),X,posBelow?yBot:yTop); drawTrainOn(t.layout(t.pmin,-1),X,posBelow?yTop:yBot); }
// Editing mode with a current load train (Ftool): the train drawn centered above the model, standing on a gray line, with its length dimensioned.
function drawTrainPreview(){ const tr=item('train',M.cur.train), b=bbox(); if(!tr||!b||!M.nodes.length) return; const P=C(), Lt=tr.len||0;
  const xs=M.nodes.map(n=>n.x), x0=Math.min(...xs), x1=Math.max(...xs), yTop=Math.min(...M.nodes.map(n=>toS(n.x,n.y)[1]));
  const Y0=yTop-8, t=(x0+x1)/2-Lt/2, lay={conc:(tr.conc||[]).map(([x,Pv])=>[x,-Pv]),dist:(tr.dist||[]).map(([xa,xb,q])=>[Math.min(xa,xb),Math.max(xa,xb),-q])};
  ctx.strokeStyle='#A0A0A0'; ctx.lineWidth=1; line(toS(x0,0)[0],Y0,toS(x1,0)[0],Y0);
  if(Lt>0){ const a=toS(t,0)[0], c=toS(t+Lt,0)[0], y=Y0-6, lbl=fqu('len',Lt); ctx.strokeStyle=P.dim; ctx.fillStyle=P.dim; ctx.lineWidth=1; line(a,y-5,a,y+5); line(c,y-5,c,y+5);
    ctx.font=FONT(); const w=ctx.measureText(lbl).width+8, m=(a+c)/2; if(c-a>w+12){ line(a,y,m-w/2,y); line(m+w/2,y,c,y); head(a,y,-1,0,5); head(c,y,1,0,5); } text(lbl,m,y,P.dim); }
  drawTrainOn(lay,t,Y0-13); }
// Point query marker, as in Ftool: a red ordinate from the member to the diagram (or to the deformed shape) with the value at its end
function drawQuery(){ const pq=ui.pq, r=pq&&RES.rm.get(pq.mid); if(!r||pq.x>r.L+1e-9||ui.q==='S'||ui.q==='F') return; const P=C(), a=nodeById(r.m.i), x=pq.x, bx=a.x+r.c*x, by=a.y+r.s*x, b=toS(bx,by); let o, lbl;
  if(ui.res==='il'){ const il=ui.il, ln=il&&il.lines.find(l=>l.r===r); if(!ln) return; let best=ln.pts[0]; ln.pts.forEach(p=>{ if(Math.abs(p.a-x)<Math.abs(best.a-x)) best=p; });
    const q=ui.q, side=M.opt.ilPos==='lower'?r.low:(q==='M'?r.low.map(v=>v*(M.opt.mPos==='tension'?1:-1)):r.up), w=best.v*curScale(); o=toS(bx+side[0]*w,by+side[1]*w); lbl=fmtIL(q,best.v); }
  else if(ui.q==='D'){ const f=curScale(), d=r.defl(x); o=toS(bx+f*d[0],by+f*d[1]); if(ui.defComp==='none') lbl=null; else lbl=defVal(r,x).txt; }
  else { const q=ui.q, v=r.val(q,x), side=q==='M'?r.low.map(t=>t*(M.opt.mPos==='tension'?1:-1)):r.up, w=offWorld(v); o=toS(bx+side[0]*w,by+side[1]*w); lbl=fq(QN[q][1],q==='M'&&!M.disp.mSign?Math.abs(v):v); }
  ctx.strokeStyle=P.sel; ctx.lineWidth=1; line(...b,...o);
  if(lbl==null) return; const dx=o[0]-b[0], dy=o[1]-b[1], d=Math.hypot(dx,dy);
  if(d<2){ text(lbl,o[0],o[1]-8,P.sel); return; }
  text(lbl,o[0]+dx/d*9,o[1]+dy/d*9,P.sel,ui.q==='D'?0:(M.disp.transv?readAng(r.s,r.c)+Math.PI/2:readAng(r.c,-r.s))); }
// Reactions of a supported node in the support's axes, as Ftool reports and draws them. The solver keeps a fully fixed support in global
// axes (its angle only turns the drawing), so those are turned here; other inclined supports are solved in their own axes already.
function supReac(n){ const k=RES.idx.get(n.id), R=RES.R, s=n.sup; if(k==null||!s) return null; let rx=R[3*k], ry=R[3*k+1]; const mz=R[3*k+2];
  if(s.x===1&&s.y===1&&s.r===1&&s.ang){ const a=s.ang*Math.PI/180, c=Math.cos(a), si=Math.sin(a); [rx,ry]=[c*rx+si*ry,-si*rx+c*ry]; }
  return [rx,ry,mz,k]; }
/* Reaction arrows exactly as Ftool 4.01 draws them (from its SVG export, session 6), in the glyph frame of drawSupport (y toward the ground):
   each restrained direction (fixed or spring, even when the value is zero) gets a 32 px arrow on the support's side of the node (X: to the
   left, Y: below), its head 8 px long at the node end when the reaction pushes toward the node (positive), at the far end otherwise, and a
   small tick across the middle of the shaft. The arrow starts past the support glyph: X 8 px (pinned), 13.5 (fixed), 19 (roller), 24 (guide),
   30 (spring); Y 19 (pinned, roller), 24 (with a moment reaction), 30 (spring); +8.5 after a support square. The value is centered 12.8 px
   beside the tail (X: below the arrow, Y: to its left), along it. The moment is a half-circle of radius 20 on the ground side, centered 3 px
   below the node, with its head at the +x end when positive (counterclockwise). Color #660000. */
function drawReactions(){ if(!M.disp.reac) return; const P=C(), col=P.react, k=sz('sup');
  M.nodes.forEach(n=>{ const sp=n.sup, rr=sp&&supReac(n); if(!rr) return; const [rx,ry,mz,i]=rr; if(!RES.used||!RES.used[i]) return;
    const [x,y]=toS(n.x,n.y), base=-(sp.ang||0)*Math.PI/180, c=Math.cos(base), s=Math.sin(base), f=(a,b)=>[x+k*(a*c-b*s),y+k*(a*s+b*c)];
    const toff=8.2+4.6*sz('text')/.75; ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=1;
    const {x:sx,y:sy,r:sr}=sp, sq=sp.r===1&&sx!==1&&sy!==1?8.5:0, mom=sr===1||sr===2;
    const arrow=(v,d,ox,oy,tx,ty,cat)=>{ /* shaft from d to d+32 along (ox,oy) in the glyph frame; positive v points back toward the node */
      const p0=f(ox*d,oy*d), p1=f(ox*(d+32),oy*(d+32)), [hx,hy]=v>=0?p0:p1, [bx,by]=v>=0?p1:p0, L=Math.hypot(bx-hx,by-hy)||1, ux=(hx-bx)/L, uy=(hy-by)/L;
      line(...p0,...p1); const hb=8*k, hw=4*k; ctx.beginPath(); ctx.moveTo(hx,hy); ctx.lineTo(hx-ux*hb-uy*hw,hy-uy*hb+ux*hw); ctx.lineTo(hx-ux*hb+uy*hw,hy-uy*hb-ux*hw); ctx.closePath(); ctx.fill();
      const [mx,my]=f(ox*(d+16),oy*(d+16)); line(mx-uy*4*k,my+ux*4*k,mx+uy*4*k,my-ux*4*k);
      if(M.disp.reacVal){ const [ex,ey]=f(ox*(d+32)+tx*toff/k,oy*(d+32)+ty*toff/k); text(fqu(cat,Math.abs(v)),ex,ey,col,readAng(ux,uy),'center','middle'); } };
    if(sx===1||sx===2){ const d=sx===2?30+sq:sy===1&&sr===1?13.5:sy===1?8:sr===1?24:19; arrow(rx,d,-1,0,0,1,'force'); }
    if(sy===1||sy===2){ const d=sy===2?30+sq:mom?24:19; arrow(ry,d,0,1,-1,0,'force'); }
    if(mom){ const r=20*k, cx=x, cy=y+3*k, pos=mz>=0, ae=pos?base:base+Math.PI, sg=pos?1:-1;   /* motion runs from the other end through the ground side to the head */
      ctx.beginPath(); ctx.arc(cx,cy,r,base+Math.PI,base,true); ctx.stroke();
      const tip=[cx+r*Math.cos(ae),cy+r*Math.sin(ae)], ab=ae+sg*8/20, bm=[cx+r*Math.cos(ab),cy+r*Math.sin(ab)], L=Math.hypot(tip[0]-bm[0],tip[1]-bm[1])||1, ux=(tip[0]-bm[0])/L, uy=(tip[1]-bm[1])/L, hw=4*k;
      ctx.beginPath(); ctx.moveTo(...tip); ctx.lineTo(bm[0]-uy*hw,bm[1]+ux*hw); ctx.lineTo(bm[0]+uy*hw,bm[1]-ux*hw); ctx.closePath(); ctx.fill();
      const at=ae+sg*1.27; line(cx+(r-4*k)*Math.cos(at),cy+(r-4*k)*Math.sin(at),cx+(r+4*k)*Math.cos(at),cy+(r+4*k)*Math.sin(at));
      if(M.disp.reacVal){ const tx=cx+k*(31.45*c-20*s), ty=cy+k*(31.45*s+20*c); text(fqu('moment',Math.abs(mz)),tx,ty,col,readAng(c,s),'center','middle'); } }
  }); }
function drawTool(){ const P=C(), h=ui.hover; if(!h) return;
  if(trfMouse()&&ui.trfPts.length&&h.snap) drawTrfFeedback(h.snap);
  if((['member','node','dim'].includes(ui.tool)||trfMouse())&&h.snap){ const [sx,sy]=toS(h.snap.x,h.snap.y); ctx.strokeStyle=P.hint; ctx.lineWidth=1;
    if(h.snap.k==='node'||h.snap.k==='member') ctx.strokeRect(sx-5,sy-5,10,10); else { line(sx-6,sy,sx+6,sy); line(sx,sy-6,sx,sy+6); }
    if(ui.pts.length){ const p0=ui.pts[0], [x0,y0]=toS(p0.x,p0.y); ctx.strokeStyle=ui.tool==='member'?P.mem:P.dim; ctx.setLineDash(ui.tool==='member'?[]:[4,3]);
      if(ui.tool==='dim'&&ui.pts.length===2){ const d={ax:p0.x,ay:p0.y,bx:ui.pts[1].x,by:ui.pts[1].y,off:0}, n=dimN(d); d.off=(h.snap.x-p0.x)*n[0]+(h.snap.y-p0.y)*n[1];
        const [a2,b2]=toS(d.ax+n[0]*d.off,d.ay+n[1]*d.off),[c2,e2]=toS(d.bx+n[0]*d.off,d.by+n[1]*d.off); line(a2,b2,c2,e2); }
      else line(x0,y0,sx,sy); ctx.setLineDash([]); } }
  if(ui.fence){ const f=ui.fence, lr=f.ex>=f.sx; ctx.strokeStyle=lr?P.fence:P.cross; ctx.setLineDash(lr?[]:[5,3]); ctx.lineWidth=1; ctx.strokeRect(f.sx,f.sy,f.ex-f.sx,f.ey-f.sy); ctx.setLineDash([]); }
  if(ui.zoomBox){ const z=ui.zoomBox; ctx.strokeStyle=P.dim; ctx.setLineDash([3,3]); ctx.strokeRect(z.sx,z.sy,z.ex-z.sx,z.ey-z.sy); ctx.setLineDash([]); } }
function draw(){ if(!W) return; ctx.setTransform(dpr,0,0,dpr,0,0); const P=C(); ctx.fillStyle=P.bg; ctx.fillRect(0,0,W,H);
  $('#stage').style.background=P.bg; drawGrid(); drawDims();
  const res=ui.res&&RES&&RES.ok;
  drawModel(res);
  if(res){ const fb=fbdOn(); if(ui.res==='diag'){ if(ui.q==='D') drawDeformed(); else if(ui.q==='S'){ drawStressAlong(); drawCut(); } else if(fb){ drawLoads(); drawFBD(); } else drawDiagram(); } else if(ui.res==='il'){ drawIL(); drawILTrain(); } else if(ui.res==='env') drawEnv(); if(ui.res==='env') drawEnvQuery(); else drawQuery(); if(!fb){ drawReactions(); if(M.disp.loadRes&&!ui.lcView) drawLoads(); } }
  else if(M.disp.loadEdit){ drawLoads(); drawTrainPreview(); }
  drawTool(); updateStatus(); }

