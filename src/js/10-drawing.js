/* ================= Drawing ================= */
function resize(){ const r=$('#stage').getBoundingClientRect(); dpr=window.devicePixelRatio||1; const first=!W; W=r.width; H=r.height; cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); if(first) fit(); else draw(); if(!$('#ssv').hidden) drawSectionView(); }
function line(x1,y1,x2,y2){ ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke(); }
function head(x,y,dx,dy,s=6){ const L=Math.hypot(dx,dy)||1; dx/=L; dy/=L; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x-s*dx+s*.38*dy,y-s*dy-s*.38*dx); ctx.lineTo(x-s*dx-s*.38*dy,y-s*dy+s*.38*dx); ctx.closePath(); ctx.fill(); }
function arrowTo(x1,y1,x2,y2,col,s){ ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=1.2; line(x1,y1,x2,y2); head(x2,y2,x2-x1,y2-y1,s||6*sz('load')); }
function text(t,x,y,col,ang=0,al='center',bl='middle',bg){ ctx.save(); ctx.translate(x,y); ctx.rotate(ang); ctx.font=FONT(); ctx.textAlign=al; ctx.textBaseline=bl;
  if(bg){ const w=ctx.measureText(t).width, h=parseInt(FONT()); const x0=al==='center'?-w/2:al==='left'?0:-w; ctx.fillStyle=bg; ctx.fillRect(x0-2,-h/2-1,w+4,h+2); }
  ctx.fillStyle=col; ctx.fillText(t,0,0); ctx.restore(); }
function readAng(dx,dy){ let a=Math.atan2(dy,dx); if(a>Math.PI/2) a-=Math.PI; if(a<=-Math.PI/2) a+=Math.PI; return a; }
function arc(x,y,r,val,col){ ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=1.2; const a=.25*Math.PI,b=1.75*Math.PI; ctx.beginPath();
  if(val<0){ ctx.arc(x,y,r,a,b,false); ctx.stroke(); head(x+r*Math.cos(b),y+r*Math.sin(b),-Math.sin(b),Math.cos(b)); }
  else { ctx.arc(x,y,r,b,a,true); ctx.stroke(); head(x+r*Math.cos(a),y+r*Math.sin(a),Math.sin(a),-Math.cos(a)); } }

function drawGrid(){ if(!M.grid.on||!(M.grid.dx>0)||!(M.grid.dy>0)) return; const P=C(); let kx=1,ky=1; while(M.grid.dx*kx*view.s<7) kx*=2; while(M.grid.dy*ky*view.s<7) ky*=2;
  const sx=M.grid.dx*kx, sy=M.grid.dy*ky, [wx0,wy1]=toW(0,0),[wx1,wy0]=toW(W,H); if((wx1-wx0)/sx*(wy1-wy0)/sy>60000) return;
  ctx.fillStyle=P.grid; for(let i=Math.floor(wx0/sx);i<=Math.ceil(wx1/sx);i++) for(let j=Math.floor(wy0/sy);j<=Math.ceil(wy1/sy);j++){ const [x,y]=toS(i*sx,j*sy); ctx.fillRect(Math.round(x),Math.round(y),1,1); } }
function drawDims(){ if(!M.disp.dims) return; const P=C();
  for(const d of M.dims){ const sel=ui.sel.t==='d'&&ui.sel.ids.has(d.id)||!!ui.sel.dims?.has(d.id), col=sel?P.sel:P.dim, n=dimN(d), o=d.off;
    const [ax,ay]=toS(d.ax,d.ay),[bx,by]=toS(d.bx,d.by),[cx,cy]=toS(d.ax+n[0]*o,d.ay+n[1]*o),[ex,ey]=toS(d.bx+n[0]*o,d.by+n[1]*o);
    const nsx=n[0]*Math.sign(o||1), nsy=-n[1]*Math.sign(o||1); ctx.strokeStyle=col; ctx.lineWidth=1;
    line(ax+nsx*3,ay+nsy*3,cx+nsx*5,cy+nsy*5); line(bx+nsx*3,by+nsy*3,ex+nsx*5,ey+nsy*5);
    const L=Math.hypot(d.bx-d.ax,d.by-d.ay), t=fqu('len',L); ctx.font=FONT(); const tw=ctx.measureText(t).width+8, len=Math.hypot(ex-cx,ey-cy), ux=(ex-cx)/len, uy=(ey-cy)/len;
    const mx=(cx+ex)/2, my=(cy+ey)/2;
    if(len>tw+16){ line(cx,cy,mx-ux*tw/2,my-uy*tw/2); line(mx+ux*tw/2,my+uy*tw/2,ex,ey); } else line(cx,cy,ex,ey);
    ctx.fillStyle=col; head(cx,cy,-ux,-uy,6); head(ex,ey,ux,uy,6); text(t,mx,my,col,readAng(ux,uy)); } }
/* Support glyphs exactly as Ftool 4.01 draws them (read from Ftool's own SVG export, session 6). Sizes are screen pixels at the Medium
   support size, in the glyph frame of a vertical (Y) restraint: y points to the ground. An X restraint is the same glyph turned +90°
   (on the left of the node); the support angle turns everything. Fixed: ground line ±11 hatched. Pinned: legs to (±7.3, 12.7), hatched base.
   Roller: legs, base and a second line 4.4 below. Y and rotation fixed (guide): two lines 5.5 apart with two rollers between, hatched.
   Rotation fixed alone: a square ±8.3 (springs then start at 8.5). Spring: zigzag 22 long with a hatched base. Rotation spring: a spiral of
   half-circles (radii 2.75 to 11) ending in a small hatched base. Spring values (Load/Spring Values) are written just past the base. */
function supSq(n){ const s=n&&n.sup; return !!(s&&M.disp.sups&&s.r===1&&s.x!==1&&s.y!==1); }
function sqReach(n,ux,uy){ if(!supSq(n)) return 0; const a=-(n.sup.ang||0)*Math.PI/180, c=Math.cos(a), s=Math.sin(a), lx=ux*c+uy*s, ly=-ux*s+uy*c;
  return 8.5*sz('sup')/Math.max(Math.abs(lx),Math.abs(ly),1e-9); }
// Visible part of a member, as Ftool draws it: it stops at a member-end hinge (circle of diameter 8 touching the node), a node hinge (radius 5.5)
// and the square of a support that fixes only the rotation. Thermal symbols use the same part. Returns the cut-backs [at i, at j] in pixels.
// Segment p0-p1 clipped to a convex polygon (Cyrus-Beck), or null. Used instead of ctx.clip(), which the vector export cannot record.
function clipSeg(p0,p1,poly){ let t0=0,t1=1; const dx=p1[0]-p0[0], dy=p1[1]-p0[1]; let ar=0; for(let i=0;i<poly.length;i++){ const a=poly[i], b=poly[(i+1)%poly.length]; ar+=a[0]*b[1]-b[0]*a[1]; }
  for(let i=0;i<poly.length;i++){ const a=poly[i], b=poly[(i+1)%poly.length], nx=(b[1]-a[1])*Math.sign(ar), ny=-(b[0]-a[0])*Math.sign(ar);   /* outward normal */
    const num=nx*(p0[0]-a[0])+ny*(p0[1]-a[1]), den=nx*dx+ny*dy; if(Math.abs(den)<1e-12){ if(num>0) return null; continue; }
    const t=-num/den; if(den<0) t0=Math.max(t0,t); else t1=Math.min(t1,t); if(t0>t1) return null; }
  return [[p0[0]+dx*t0,p0[1]+dy*t0],[p0[0]+dx*t1,p0[1]+dy*t1]]; }
function memTrim(m,ux,uy,nh){ if(M.opt.truss) return [0,0]; const hr=4*sz('hinge');
  const t=(n,h,dx,dy)=>sqReach(n,dx,dy)+(nh.has(n.id)?5.5*sz('hinge'):h?2*hr:0);
  return [t(nodeById(m.i),m.hi,ux,uy),t(nodeById(m.j),m.hj,-ux,-uy)]; }
function drawSupport(n){ const P=C(), sp=n.sup; if(!sp||!M.disp.sups) return; const [x,y]=toS(n.x,n.y), k=sz('sup'), col=P.sup, base=-(sp.ang||0)*Math.PI/180;
  ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=1;
  const F=r=>{ const c=Math.cos(r), s=Math.sin(r); return (a,b)=>[x+k*(a*c-b*s),y+k*(a*s+b*c)]; };
  const fy=F(base), fx=F(base+Math.PI/2);
  const pl=(f,pts)=>{ ctx.beginPath(); pts.forEach(([a,b],i)=>{ const [u,v]=f(a,b); i?ctx.lineTo(u,v):ctx.moveTo(u,v); }); ctx.stroke(); };
  const circ=(f,a,b,r)=>{ const [u,v]=f(a,b); ctx.beginPath(); ctx.arc(u,v,r*k,0,7); ctx.stroke(); };
  const hatch=(f,y0)=>{ pl(f,[[-11,y0],[11,y0]]); for(let i=1;i<=5;i++){ const a=-11+4.4*i; pl(f,[[a,y0],[a-4.4,y0+4.4]]); } };
  const legs=f=>pl(f,[[-7.3,12.7],[0,0],[7.3,12.7]]);
  const label=(f,t,a0,top)=>{ if(!M.disp.loadVal||!(ui.res&&RES&&RES.ok?M.disp.loadRes:M.disp.loadEdit)) return;   /* spring values follow the load display, as in Ftool */ ctx.font=FONT(); const w=ctx.measureText(t).width/k, h=5.5;   /* box after a0 along the glyph's x, top at "top" */
    const [cx,cy]=f(a0+w/2,top+h/2), [ex,ey]=f(1,0), [ox,oy]=f(0,0); text(t,cx,cy,col,readAng(ex-ox,ey-oy),'center','middle'); };
  const spring=(f,o,kv)=>{ const z=[[0,o],[0,o+2.2]]; for(let i=0;i<8;i++) z.push([i%2?-4.4:4.4,o+3.3+2.2*i]); z.push([0,o+19.8],[0,o+22]); pl(f,z); hatch(f,o+22);
    label(f,fqu('spring',kv),12.5,o+24.7); };
  const {x:sx,y:sy,r:sr}=sp, sq=supSq(n), off=sq?8.5:0;
  if(sx===1&&sy===1&&sr===1) hatch(fy,0);
  else if(sx===1&&sy===1){ legs(fy); hatch(fy,12.7); }
  else if(sr===1&&(sx===1||sy===1)){ const f=sy===1?fy:fx; pl(f,[[-11,0],[11,0]]); circ(f,-5.5,2.75,2.75); circ(f,5.5,2.75,2.75); hatch(f,5.5); }
  else { const roller=f=>{ legs(f); pl(f,[[-11,12.7],[11,12.7]]); pl(f,[[-11,17.1],[11,17.1]]); };
    if(sy===1) roller(fy); if(sx===1) roller(fx);
    if(sq) pl(fy,[[-8.3,-8.3],[8.3,-8.3],[8.3,8.3],[-8.3,8.3],[-8.3,-8.3]]); }
  if(sy===2) spring(fy,off,sp.ky||0); if(sx===2) spring(fx,off,sp.kx||0);
  if(sr===2){ const arcs=[[0,2.75,.5,1],[2.75,5.5,1,2],[0,8.25,0,1],[2.75,11,1,2]];   /* half-circles about (0|2.75, -2.75), angles in units of pi */
    ctx.beginPath(); for(const [c,r,a0,a1] of arcs){ const [u,v]=fy(c,-2.75); ctx.arc(u,v,r*k,base+a0*Math.PI,base+a1*Math.PI); } ctx.stroke();
    pl(fy,[[13.75,-2.75],[13.75,5.5]]); pl(fy,[[6.9,5.5],[20.6,5.5]]); for(let i=0;i<4;i++){ const a=10.2+3.3*i; pl(fy,[[a,5.5],[a-3.3,8.8]]); }
    label(fy,fqu('rspring',sp.kz||0),21.3,5.0); }
}
/* Thermal load as Ftool draws it (from its SVG export): on each side with a nonzero temperature change, flames (heating) or snowflakes
   (cooling) standing on a line 6 px from the member, spread evenly over the member's visible part (between hinges and support squares):
   n symbols at pitch len/(n+1), n = floor(len/c) - 1 with c = 17.7 px (flames) or 21 px (snowflakes); the line runs from half a pitch
   to half a pitch from the ends. The value ("20 °C") is right-aligned 27 px before the middle of that part, 27 px from the member. */
const FLAME_O=[[-5.19,0],[-5.73,2.51],[-6.43,3.68],[-6.59,6.19],[-5.19,8.94],[-3.69,11.69],[-1.96,13.88],[.22,16.06],[2.34,18.03],[3.59,16.53],[4.62,14.96],[5.62,12.31],[6.49,9.56],[6.56,6.68],[5.32,4.01],[4.22,2.11],[2.49,0]],
  FLAME_I=[[-4.32,0],[-4.56,2.58],[-4.25,5.18],[-2.75,7.38],[-1.02,9.49],[.78,11.45],[2.42,13.02],[3.21,10.98],[3.91,9.02],[3.82,6.44],[2.49,4.24],[1.64,2.04],[0,0]],
  SNOW=[[-4.69,6.32,-4.69,-6.29],[-7.81,-.89,3.11,-7.19],[-3.13,-7.19,7.79,-.89],[4.67,-6.29,4.67,6.32],[7.79,.92,-3.13,7.22],[3.11,7.22,-7.81,.92],
    [-7.81,-4.49,-4.69,-2.69],[0,-8.99,0,-5.39],[7.79,-4.49,4.67,-2.69],[7.79,4.52,4.67,2.72],[0,9.03,0,5.42],[-7.81,4.52,-4.69,2.72]];
function drawThermal(m,x1,y1,ux,uy,L,lt,vals){ const P=C(), col=P.therm, k=sz('load'), nh=new Set(M.nodes.filter(n=>n.hinge).map(n=>n.id)), [ta,tb]=memTrim(m,ux,uy,nh), len=L-ta-tb;
  if(len<4) return;
  for(const [T,side] of [[lt.tt||0,1],[lt.tb||0,-1]]){ if(!T) continue;
    const dx=uy*side, dy=-ux*side;   /* away from the member: local +y (upper side) or -y */
    const P_=(s,v)=>[x1+ux*s+dx*v,y1+uy*s+dy*v], hot=T>0, c=(hot?17.7:21)*k, n=Math.max(1,Math.floor(len/c)-1), p=len/(n+1);
    ctx.strokeStyle=col; ctx.lineWidth=1;
    line(...P_(ta+p/2,6*k),...P_(ta+len-p/2,6*k));
    for(let i=1;i<=n;i++){ const s=ta+i*p;
      if(hot){ for(const [pts,fill] of [[FLAME_O,'#FFFF00'],[FLAME_I,'#FF0000']]){ ctx.beginPath(); pts.forEach(([a,v],j)=>{ const q=P_(s+a*k,(6+v)*k); j?ctx.lineTo(...q):ctx.moveTo(...q); }); ctx.closePath(); ctx.fillStyle=fill; ctx.fill(); ctx.stroke(); } }
      else for(const [a1,v1,a2,v2] of SNOW) line(...P_(s+a1*k,(15+v1)*k),...P_(s+a2*k,(15+v2)*k)); }
    if(vals){ ctx.font=FONT(); const t=fqu('temp',T), w=ctx.measureText(t).width, h=5.5*sz('text')/.75; const [cx,cy]=P_(ta+len/2-28*k-w/2,27*k+h/2); text(t,cx,cy,col,readAng(ux,uy),'center','middle'); } } }
function drawLoads(){ const P=C(), col=P.load, Lz=34*sz('load'), vals=M.disp.loadVal;
  for(const n of M.nodes){ const ld=item('nodal',n.load); if(!ld) continue; const [x,y]=toS(n.x,n.y);
    if(ld.fy){ const d=Math.sign(ld.fy); arrowTo(x,y+d*Lz,x,y+d*2,col); if(vals) text(fqu('force',Math.abs(ld.fy)),x-4,y+d*(Lz*.55),col,-Math.PI/2,'center','bottom'); }
    if(ld.fx){ const d=Math.sign(ld.fx); arrowTo(x-d*Lz,y,x-d*2,y,col); if(vals) text(fqu('force',Math.abs(ld.fx)),x-d*Lz*.55,y-4,col,0,'center','bottom'); }
    if(ld.mz){ arc(x,y,14*sz('load'),ld.mz,col); if(vals) text(fqu('moment',Math.abs(ld.mz)),x+16*sz('load'),y-16*sz('load'),col,0,'left','bottom'); } }
  for(const m of M.members){ const a=nodeById(m.i),b=nodeById(m.j),[x1,y1]=toS(a.x,a.y),[x2,y2]=toS(b.x,b.y),L=Math.hypot(x2-x1,y2-y1); if(L<2) continue;
    const ux=(x2-x1)/L, uy=(y2-y1)/L, nl=[-uy,ux]; // screen normal (points to local -y)
    const dl=(gx,gy,dir)=>{ if(dir==='local'){ const sx=gx*ux+gy*(-nl[0]), sy=gx*uy+gy*(-nl[1]); return [sx,sy]; } return [gx,-gy]; };
    const lu=item('unif',m.ld.u), ll=item('lin',m.ld.l), lt=item('therm',m.ld.t), le=item('endm',m.ld.e);
    const drawDist=(f1,f2,dir,label1,label2)=>{ // f: [x,y] load vector at ends in model units (global or local)
      const v1=dl(f1[0],f1[1],dir), v2=dl(f2[0],f2[1],dir), m1=Math.hypot(...v1), m2=Math.hypot(...v2), mx=Math.max(m1,m2); if(mx<1e-12) return;
      const dref=m1>=m2?v1:v2, dx=dref[0]/mx, dy=dref[1]/mx, n=Math.max(2,Math.round(L/9)); ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=1;
      const tails=[];
      for(let i=0;i<=n;i++){ const t=i/n, mag=(m1+(m2-m1)*t)/mx*Lz*.75, px=x1+(x2-x1)*t, py=y1+(y2-y1)*t, tx=px-dx*mag, ty=py-dy*mag; tails.push([tx,ty]); if(mag>3){ line(tx,ty,px-dx*2,py-dy*2); head(px-dx*1,py-dy*1,dx,dy,5*sz('load')); } }
      ctx.beginPath(); tails.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p)); ctx.stroke();
      if(vals){ const ang=readAng(ux,uy), off=-6;
        if(label2==null){ const mid=tails[Math.floor(tails.length/2)]; text(label1,mid[0]-dx*6,mid[1]-dy*6,col,ang,'center','bottom'); }
        else { text(label1,tails[0][0]-dx*6,tails[0][1]-dy*6,col,ang,'left','bottom'); text(label2,tails[tails.length-1][0]-dx*6,tails[tails.length-1][1]-dy*6,col,ang,'right','bottom'); } } };
    if(lu) drawDist([lu.qx||0,lu.qy||0],[lu.qx||0,lu.qy||0],lu.dir,fqu('dist',Math.hypot(lu.qx||0,lu.qy||0)));
    if(ll) drawDist([ll.pxi||0,ll.pyi||0],[ll.pxj||0,ll.pyj||0],ll.dir,fqu('dist',Math.hypot(ll.pxi||0,ll.pyi||0)),fqu('dist',Math.hypot(ll.pxj||0,ll.pyj||0)));
    if(lt) drawThermal(m,x1,y1,ux,uy,L,lt,vals);
    if(le){ const r=12*sz('load'); if(le.ma){ arc(x1+ux*r*1.4,y1+uy*r*1.4,r,le.ma,col); if(vals) text(fqu('moment',Math.abs(le.ma)),x1+ux*r*1.4,y1+uy*r*1.4-r-4,col,0,'center','bottom'); }
      if(le.mb){ arc(x2-ux*r*1.4,y2-uy*r*1.4,r,le.mb,col); if(vals) text(fqu('moment',Math.abs(le.mb)),x2-ux*r*1.4,y2-uy*r*1.4-r-4,col,0,'center','bottom'); } }
  } }
function drawModel(resMode){ const P=C();
  const nh=new Set(M.nodes.filter(n=>n.hinge).map(n=>n.id)), hr=4*sz('hinge');   /* as in Ftool: end hinges (r 4) touch the node or the support square, node hinges (r 5.5) circle it; neither is filled */
  for(const m of M.members){ const a=nodeById(m.i),b=nodeById(m.j),[x1,y1]=toS(a.x,a.y),[x2,y2]=toS(b.x,b.y), sel=ui.sel.t==='m'&&ui.sel.ids.has(m.id);
    const L=Math.hypot(x2-x1,y2-y1)||1, ux=(x2-x1)/L, uy=(y2-y1)/L, [ta,tb]=L>1?memTrim(m,ux,uy,nh):[0,0], ok=ta+tb<L;
    const bad=RES&&RES.bad===m.id&&!RES.ok, pq=resMode&&ui.pq&&ui.pq.mid===m.id; ctx.strokeStyle=(sel&&!(resMode&&ui.res==='il'&&ui.panel!=='trf'))||bad||pq?P.sel:(resMode?P.rmem:P.mem); ctx.lineWidth=resMode?1:1.4;
    const ax=x1+ux*ta, ay=y1+uy*ta, bx=x2-ux*tb, by=y2-uy*tb;
    if(m.rigid&&!resMode&&ok){ /* Ftool: a rectangle 5 px wide, outlined twice as thick, hatched at 45° every 7 px */ const w=2.5, nx=-uy*w, ny=ux*w;
      const q=[[ax+nx,ay+ny],[bx+nx,by+ny],[bx-nx,by-ny],[ax-nx,ay-ny]]; ctx.beginPath(); q.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p)); ctx.closePath(); ctx.lineWidth=2; ctx.stroke();
      const x0=Math.min(ax,bx)-w, x1b=Math.max(ax,bx)+w, y0=Math.min(ay,by)-w, y1b=Math.max(ay,by)+w; ctx.lineWidth=1;
      for(let c=Math.floor((x0+y0)/7)*7;c<=x1b+y1b;c+=7){ const s=clipSeg([c-y0,y0],[c-y1b,y1b],q); if(s) line(...s[0],...s[1]); } }
    else if(ok) line(ax,ay,bx,by);
    ctx.lineWidth=1.2;
    if(m.hi&&!nh.has(m.i)&&!M.opt.truss){ const r=sqReach(a,ux,uy)+hr; ctx.beginPath(); ctx.arc(x1+ux*r,y1+uy*r,hr,0,7); ctx.stroke(); }
    if(m.hj&&!nh.has(m.j)&&!M.opt.truss){ const r=sqReach(b,-ux,-uy)+hr; ctx.beginPath(); ctx.arc(x2-ux*r,y2-uy*r,hr,0,7); ctx.stroke(); }
    if(M.disp.orient){ const mx=(x1+x2)/2,my=(y1+y2)/2; ctx.fillStyle=ctx.strokeStyle; head(mx+ux*5,my+uy*5,ux,uy,8); }
    if(M.disp.memNum){ text(String(m.id),(x1+x2)/2+uy*9,(y1+y2)/2-ux*9,P.dim,0,'center','middle',P.bg); } }
  for(const n of M.nodes){ const [x,y]=toS(n.x,n.y), sel=ui.sel.t==='n'&&ui.sel.ids.has(n.id), bad=RES&&!RES.ok&&RES.badNode===n.id;
    if(M.opt.truss){ ctx.strokeStyle=sel||bad?P.sel:P.node; ctx.fillStyle=P.bg; ctx.lineWidth=1.3; ctx.beginPath(); ctx.arc(x,y,3.2,0,7); ctx.fill(); ctx.stroke(); }
    else { if(n.hinge){ ctx.strokeStyle=sel?P.sel:(resMode?P.rmem:P.mem); ctx.lineWidth=1.2; ctx.beginPath(); ctx.arc(x,y,5.5*sz('hinge'),0,7); ctx.stroke(); } ctx.fillStyle=sel||bad?P.sel:P.node; ctx.beginPath(); ctx.arc(x,y,sel||bad?3.4:2.4,0,7); ctx.fill(); }
    if(M.disp.nodeNum) text(String(n.id),x+6,y-6,P.dim,0,'left','bottom'); }
  if(!fbdOn()) M.nodes.forEach(drawSupport);   /* a free-body diagram replaces the supports by their reactions */
}
/* ---- results drawing ---- */
const QN={N:['Axial Force','force'],V:['Shear Force','force'],M:['Bending Moment','moment'],D:['Deformed Factor',null],S:['Section Stresses',null]};
function baseScale(){ if(!RES||!RES.ok||ui.q==='S'||ui.q==='F') return 1; const ext=extent();
  if(ui.res==='il'){ return ui.il&&ui.il.ext>0?0.1*ext/ui.il.ext:1; }   // Ftool: 0.1 x model size / largest ordinate
  if(ui.res==='env'){ let mx=0; ui.env?.mem.forEach(p=>p.forEach(o=>mx=Math.max(mx,Math.abs(o.max),Math.abs(o.min)))); if(!(mx>0)) return 1; return +(toD(QN[ui.q][1],mx)/toD('len',0.1*ext)).toPrecision(4); }
  if(ui.q==='D'){ let dm=0; for(const r of RES.recs) for(let i=0;i<=8;i++){ const d=r.defl(r.L*i/8); dm=Math.max(dm,Math.hypot(d[0],d[1])); } return dm>0?0.1*ext/dm:1; }
  let mx=0; for(const r of RES.recs) for(const x of samplesX(r,0)) mx=Math.max(mx,Math.abs(r.val(ui.q,x)));
  const cat=QN[ui.q][1]; if(!(mx>0)) return 1; const v=toD(cat,mx)/(toD('len',0.1*ext)); return +v.toPrecision(3); }
function curScale(){ const k=ui.res==='il'?'IL'+ui.q:ui.res==='env'?'E'+ui.q:ui.q; if(ui.scaleVal[k]==null) ui.scaleVal[k]=baseScale(); const f=10**(ui.pot/50); return ui.q==='D'||ui.res==='il'?ui.scaleVal[k]*f:ui.scaleVal[k]/f; }
function offWorld(v){ // value in internal units -> drawn offset in metres
  if(ui.res==='il') return v*curScale();
  const cat=QN[ui.q][1]; return fromD('len',toD(cat,v)/curScale()); }
function drawDiagram(){ const P=C(), q=ui.q, step=M.step, mpos=M.opt.mPos==='tension'?1:-1;
  let gmax=0; for(const r of RES.recs) for(const x of [0,r.L/2,r.L]) gmax=Math.max(gmax,Math.abs(r.val(q,x)));
  for(const r of RES.recs){ const a=nodeById(r.m.i), xs=samplesX(r,step);
    const side=q==='M'?r.low.map(v=>v*mpos):r.up; // positive drawn toward this side
    const pts=xs.map(x=>{ const v=r.val(q,x), o=offWorld(v); const bx=a.x+r.c*x, by=a.y+r.s*x; return {x,v,b:toS(bx,by),o:toS(bx+side[0]*o,by+side[1]*o)}; });
    ctx.strokeStyle=P.diag; ctx.lineWidth=1.1; ctx.beginPath(); pts.forEach((p,i)=>i?ctx.lineTo(...p.o):ctx.moveTo(...p.o)); ctx.stroke();
    line(...pts[0].b,...pts[0].o); line(...pts[pts.length-1].b,...pts[pts.length-1].o);
    const vmax=pts.reduce((m,p)=>Math.max(m,Math.abs(p.v)),0), tol=1e-9*Math.max(1,vmax), cat=QN[q][1];
    if(M.opt.truss&&q==='N'&&vmax<=gmax*1e-9){ const b=nodeById(r.m.j), [x1,y1]=toS(a.x,a.y), [x2,y2]=toS(b.x,b.y); ctx.strokeStyle=P.bg; ctx.lineWidth=2; line(x1,y1,x2,y2); ctx.strokeStyle=P.rmem; ctx.lineWidth=1; ctx.setLineDash([5,4]); line(x1,y1,x2,y2); ctx.setLineDash([]); if(M.disp.resVal) text('0',(x1+x2)/2-r.s*8,(y1+y2)/2-r.c*8,P.val); continue; }
    const lbl=v=>{ const s=q==='M'&&!M.disp.mSign?Math.abs(v):v; return fq(cat,s); };
    const ang=M.disp.transv?readAng(r.s,r.c)+Math.PI/2:readAng(r.c,-r.s);
    const put=(p,off)=>{ if(Math.abs(p.v)<=tol) return; /* Ftool never writes zero values, not even at steps */ const dx=p.o[0]-p.b[0], dy=p.o[1]-p.b[1], d=Math.hypot(dx,dy)||1; text(lbl(p.v),p.o[0]+dx/d*(off||8),p.o[1]+dy/d*(off||8),P.val,ang); };
    const atSteps=step>0?stepXs(r.L,step).map(sx=>pts.reduce((b,p)=>Math.abs(p.x-sx)<Math.abs(b.x-sx)?p:b,pts[0])):[];
    if(M.disp.stepLines&&step>0){ ctx.strokeStyle=P.diag; ctx.lineWidth=.8; atSteps.slice(1,-1).forEach(p=>line(...p.b,...p.o)); }
    if(M.disp.resVal){
      if(M.disp.stepVal&&step>0){ atSteps.forEach(p=>put(p)); }
      else { const p0=pts[0], pL=pts[pts.length-1]; let ex=null;
        for(let i=1;i<pts.length-1;i++){ const p=pts[i]; if(Math.abs(p.v)>Math.abs(pts[i-1].v)&&Math.abs(p.v)>=Math.abs(pts[i+1].v)&&Math.abs(p.v)>Math.max(Math.abs(p0.v),Math.abs(pL.v))*1.001+tol) ex=p; }
        if(Math.abs(p0.v-pL.v)<=tol*10&&!ex){ const mid=pts[Math.floor(pts.length/2)]; put(mid); }
        else { put(pts[1]?{...p0,o:p0.o}:p0); put(pL); if(ex){ put(ex); ctx.strokeStyle=P.diag; ctx.lineWidth=.8; line(...ex.b,...ex.o); } } } }
  } }
function cutRec(){ if(!ui.cut||!RES||!RES.ok) return null; const r=RES.rm.get(ui.cut.mid); return r||null; }
function drawCut(){ const r=cutRec(), P=C(); if(!r) return; const a=nodeById(r.m.i), x=ui.cut.xi*r.L, [sx,sy]=toS(a.x+r.c*x,a.y+r.s*x), nx=-r.s, ny=-r.c;
  ctx.strokeStyle=P.sel; ctx.lineWidth=2; line(sx+nx*14,sy+ny*14,sx-nx*14,sy-ny*14); text('S',sx+nx*22,sy+ny*22,P.sel); }
/* Section Stresses, along the members (ui.sAlong): 'nl' draws each member as a strip of its depth (upper fibers on the upper side), red where
   the fibers are in tension and blue where they are compressed, with the neutral line σ = 0 at y₀ = N·I/(M·A) from the centroid wherever it
   falls inside the section; 'fib' draws the extreme fiber stresses σ = N/A ∓ M·c/I along each member, the upper fiber's on the upper side and
   the lower fiber's on the lower side, with the largest tension and compression of each member written. */
const SA_COL={t:'#F2B4B4',c:'#B4C6F2',tl:'#C00000',cl:'#0000C0'};
function stressAt(r,x){ const P=r.P, A=P.A, I=P.I, d=P.d, sg=r.sg, cUp=sg>0?d-P.yb:P.yb, cLow=sg>0?P.yb:d-P.yb, N=r.N(x), Mf=sg*r.Mf(x);
  return {A,I,d,cUp,cLow,N,Mf,sUp:N/A-Mf*cUp/I,sLow:N/A+Mf*cLow/I,y0:Math.abs(Mf)>1e-12*Math.max(1,Math.abs(N)*d)?N*I/(Mf*A):null}; }
function drawStressAlong(){ const mode=ui.sAlong??'nl'; if(!mode||mode==='none'||!RES||!RES.ok) return;
  const recs=RES.recs.filter(r=>!r.m.rigid&&r.P&&r.P.A>0&&r.P.I>0&&r.P.d>0), geo=r=>{ const a=nodeById(r.m.i), A=toS(a.x,a.y), B=toS(a.x+r.c*r.L,a.y+r.s*r.L), up=fiber(r.c,r.s).up, us=[up[0],-up[1]];
    return (x,o)=>[A[0]+(B[0]-A[0])*x/r.L+us[0]*o,A[1]+(B[1]-A[1])*x/r.L+us[1]*o]; };
  const quad=(p,x0,x1,o0a,o0b,o1a,o1b,col)=>{ const a=p(x0,o0a), b=p(x1,o1a), c=p(x1,o1b), d=p(x0,o0b); ctx.fillStyle=col; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.lineTo(c[0],c[1]); ctx.lineTo(d[0],d[1]); ctx.closePath(); ctx.fill(); };
  const xsOf=r=>{ const s=new Set(samplesX(r,0)); for(let k=0;k<=96;k++) s.add(r.L*k/96); return [...s].sort((a,b)=>a-b); };
  ctx.save();
  if(mode==='nl'){ const h=9;
    for(const r of recs){ const p=geo(r), xs=xsOf(r), off=(s,yf)=>-h+(yf+s.cLow)/s.d*2*h;
      for(let k=0;k<xs.length-1;k++){ const x0=xs[k], x1=xs[k+1], s=stressAt(r,(x0+x1)/2);
        let tl, th;   /* tension interval of yf */
        if(s.y0==null){ [tl,th]=s.N>0?[-s.cLow,s.cUp]:[0,0]; } else if(s.Mf>0){ tl=-s.cLow; th=Math.min(Math.max(s.y0,-s.cLow),s.cUp); } else { tl=Math.min(Math.max(s.y0,-s.cLow),s.cUp); th=s.cUp; }
        if(s.y0==null&&!(s.N>0)){ quad(p,x0,x1,-h,h,-h,h,Math.abs(s.N)>1e-12?SA_COL.c:'#E4E4E4'); continue; }
        const oa=off(s,tl), ob=off(s,th); if(ob>oa+1e-9) quad(p,x0,x1,oa,ob,oa,ob,SA_COL.t);
        if(oa>-h+1e-9) quad(p,x0,x1,-h,oa,-h,oa,SA_COL.c); if(ob<h-1e-9) quad(p,x0,x1,ob,h,ob,h,SA_COL.c); }
      ctx.strokeStyle='#808080'; ctx.lineWidth=.8; for(const o of [-h,h]){ const a=p(0,o), b=p(r.L,o); line(a[0],a[1],b[0],b[1]); }
      ctx.strokeStyle='#000'; ctx.lineWidth=1.6; ctx.beginPath(); let on=false;
      for(const x of xs){ const s=stressAt(r,x); if(s.y0!=null&&s.y0>-s.cLow&&s.y0<s.cUp){ const q=p(x,off(s,s.y0)); on?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]); on=true; } else on=false; }
      ctx.stroke(); } }
  else { let mx=0; const data=recs.map(r=>{ const xs=xsOf(r), ss=xs.map(x=>stressAt(r,x)); ss.forEach(s=>{ mx=Math.max(mx,Math.abs(s.sUp),Math.abs(s.sLow)); }); return {r,xs,ss}; });
    if(!(mx>0)){ ctx.restore(); return; } const k=Math.min(W,H)*.07/mx*Math.pow(10,(ui.pot||0)/50);
    for(const {r,xs,ss} of data){ const p=geo(r);
      for(const side of [1,-1]){ const v=i=>side>0?ss[i].sUp:ss[i].sLow, o=i=>side*Math.abs(v(i))*k;
        for(let i=0;i<xs.length-1;i++){ const vm=(v(i)+v(i+1))/2; if(Math.abs(v(i))+Math.abs(v(i+1))<1e-12*mx) continue;
          if(v(i)*v(i+1)<0){ const t=v(i)/(v(i)-v(i+1)), xm=xs[i]+(xs[i+1]-xs[i])*t; quad(p,xs[i],xm,0,o(i),0,0,v(i)>0?SA_COL.t:SA_COL.c); quad(p,xm,xs[i+1],0,0,0,o(i+1),v(i+1)>0?SA_COL.t:SA_COL.c); }
          else quad(p,xs[i],xs[i+1],0,o(i),0,o(i+1),vm>0?SA_COL.t:SA_COL.c); }
        ctx.strokeStyle='#404040'; ctx.lineWidth=1; ctx.beginPath(); xs.forEach((x,i)=>{ const q=p(x,o(i)); i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]); }); ctx.stroke(); }
      let bt=null, bc=null; ss.forEach((s,i)=>{ for(const [v,sd] of [[s.sUp,1],[s.sLow,-1]]){ if(v>0&&(!bt||v>bt.v)) bt={v,x:xs[i],sd}; if(v<0&&(!bc||v<bc.v)) bc={v,x:xs[i],sd}; } });
      for(const b of [bt,bc]){ if(!b||Math.abs(b.v)<1e-6*mx) continue; const q=p(b.x,b.sd*(Math.abs(b.v)*k+10)); text(fq('stress',b.v),q[0],q[1],b.v>0?SA_COL.tl:SA_COL.cl,0,'center','middle','rgba(255,255,255,.75)'); } } }
  ctx.restore(); }
function drawSectionView(){ const ov=$('#ssv'), r=cutRec(), on=!!(ui.res==='diag'&&ui.q==='S'&&r); ov.hidden=!on; if(!on) return;
  const s=sectionStress(r,ui.cut.xi*r.L), cvs=$('#scv'), Wc=cvs.clientWidth, Hc=cvs.clientHeight, dp=window.devicePixelRatio||1; cvs.width=Math.round(Wc*dp); cvs.height=Math.round(Hc*dp);
  const g=cvs.getContext('2d'); g.setTransform(dp,0,0,dp,0,0); g.fillStyle='#FFFFFF'; g.fillRect(0,0,Wc,Hc);
  const top=30, bot=Hc-26, ph=bot-top, Y=yf=>top+(s.cUp-yf)/s.d*ph, c1=Wc*.28, c2=Wc*.64;
  const T=(t,x,y,col='#000',al='center',bl='middle',font='11px Arial')=>{ g.font=font; g.fillStyle=col; g.textAlign=al; g.textBaseline=bl; g.fillText(t,x,y); };
  const ln=(x1,y1,x2,y2)=>{ g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); };
  T('Section',c1/2,12,'#000','center','middle','bold 11px Arial'); T(`σ (${U('stress')}), + tension`,(c1+c2)/2,12,'#000','center','middle','bold 11px Arial'); T(`τ (${U('stress')})`,(c2+Wc)/2,12,'#000','center','middle','bold 11px Arial');
  // cross-section, upper fibers on top
  const cx=c1/2;
  if(s.taus){ const hs=Math.min(ph/s.d,(c1-24)/s.bmax); g.beginPath(); s.taus.forEach((p,i)=>{ const X=cx+p.b/2*hs, yy=Y(p.yf); i?g.lineTo(X,yy):g.moveTo(X,yy); }); for(let i=s.taus.length-1;i>=0;i--){ const p=s.taus[i]; g.lineTo(cx-p.b/2*hs,Y(p.yf)); } g.closePath();
    g.fillStyle='#E6ECFF'; g.fill(); g.strokeStyle='#0000FF'; g.lineWidth=1.3; g.stroke(); }
  else { g.setLineDash([4,3]); g.strokeStyle='#0000FF'; g.strokeRect(cx-18,top,36,ph); g.setLineDash([]); T('A, I only',cx,top+ph/2,'#555'); }
  g.strokeStyle='#999'; g.setLineDash([3,3]); g.lineWidth=1; ln(6,Y(0),Wc-6,Y(0)); g.setLineDash([]); T('CG',8,Y(0)-7,'#777','left');
  T('upper fibers',cx,top-8,'#777','center','middle','10px Arial'); T('lower fibers',cx,bot+10,'#777','center','middle','10px Arial');
  // normal stress
  const sx0=(c1+c2)/2, smax=Math.max(Math.abs(s.sTop),Math.abs(s.sBot),1e-12), ss=((c2-c1)/2-10)/smax;
  const poly=()=>{ g.beginPath(); g.moveTo(sx0,Y(s.cUp)); g.lineTo(sx0+s.sTop*ss,Y(s.cUp)); g.lineTo(sx0+s.sBot*ss,Y(-s.cLow)); g.lineTo(sx0,Y(-s.cLow)); g.closePath(); };
  for(const [side,col] of [[1,'rgba(255,0,0,.16)'],[-1,'rgba(0,0,255,.16)']]){ g.save(); g.beginPath(); side>0?g.rect(sx0,0,Wc,Hc):g.rect(0,0,sx0,Hc); g.clip(); poly(); g.fillStyle=col; g.fill(); g.restore(); }
  poly(); g.strokeStyle='#0000FF'; g.lineWidth=1.3; g.stroke(); g.strokeStyle='#000'; g.lineWidth=1; ln(sx0,top-4,sx0,bot+4);
  const vx=v=>Math.max(c1+18,Math.min(c2-18,sx0+v*ss));
  T(fq('stress',s.sTop),vx(s.sTop),top-8,'#E00000'); T(fq('stress',s.sBot),vx(s.sBot),bot+10,'#E00000');
  if(s.y0in){ g.strokeStyle='#E00000'; g.setLineDash([6,3]); g.lineWidth=1.4; ln(4,Y(s.y0),c2,Y(s.y0)); g.setLineDash([]); T('NL',c1+2,Y(s.y0)+8,'#E00000','left','middle','bold 10px Arial'); }
  // shear stress
  const tx0=c2+10;
  if(s.taus&&Math.abs(s.tauMax)>1e-12){ const ts=(Wc-c2-34)/Math.abs(s.tauMax); g.beginPath(); g.moveTo(tx0,Y(s.cUp)); s.taus.forEach(p=>g.lineTo(tx0+Math.abs(p.tau)*ts,Y(p.yf))); g.lineTo(tx0,Y(-s.cLow)); g.closePath();
    g.fillStyle='rgba(0,0,255,.12)'; g.fill(); g.strokeStyle='#0000FF'; g.lineWidth=1.3; g.stroke(); T(fq('stress',s.tauMax),Math.min(Wc-20,tx0+Math.abs(s.tauMax)*ts+2),Y(s.tauAt)-8,'#E00000'); }
  else T(s.taus?'0':'average only',tx0+30,top+ph/2,'#555');
  g.strokeStyle='#000'; g.lineWidth=1; ln(tx0,top-4,tx0,bot+4); }
function panelSection(){ const r=cutRec(), sal=`<div style="display:flex;gap:4px;align-items:center;margin:2px 0 6px"><span>Along the members:</span><select id="sAlong" style="flex:1;min-width:0;height:22px">${[['none','Nothing'],['nl','Neutral line, tension and compression zones'],['fib','Extreme fiber stresses']].map(([v,t])=>`<option value="${v}"${(ui.sAlong??'nl')===v?' selected':''}>${t}</option>`).join('')}</select></div>`;
  if(!r) return `<div class="pt">Section Stresses</div><div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin:2px 0 6px"><span style="flex-basis:100%">Go to the largest normal stress:</span><button class="pb" style="flex:1;min-width:0;padding:0 4px;white-space:nowrap" data-act="smax:t" title="Move the cut to the largest tensile normal stress in the structure">Tension</button><button class="pb" style="flex:1;min-width:0;padding:0 4px;white-space:nowrap" data-act="smax:c" title="Move the cut to the largest compressive normal stress in the structure">Compression</button></div>${sal}<p style="text-align:center;color:var(--muted)">Click a point on a member to cut it there. This panel shows the internal forces at the cut, the normal stress σ = N/A − M·y/I, the neutral line and the shear stress τ = V·Q/(I·b).</p>`;
  return `<div class="pt">Section Stresses</div><div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin:2px 0 6px"><span style="flex-basis:100%">Go to the largest normal stress:</span><button class="pb" style="flex:1;min-width:0;padding:0 4px;white-space:nowrap" data-act="smax:t" title="Move the cut to the largest tensile normal stress in the structure">Tension</button><button class="pb" style="flex:1;min-width:0;padding:0 4px;white-space:nowrap" data-act="smax:c" title="Move the cut to the largest compressive normal stress in the structure">Compression</button></div>${sal}<label class="fl" style="grid-template-columns:1fr"><span>Cut position along member ${r.m.id} (start → end)</span></label><input type="range" id="cutX" min="0" max="1" step="0.0025" value="${ui.cut.xi}" style="width:100%" aria-label="Cut position"><div class="ssn" id="ssNums"></div>`; }
function updateSectionView(){ const r=cutRec(), box=$('#ssNums'), sa=$('#sAlong'); if(sa) sa.onchange=()=>{ ui.sAlong=sa.value; draw(); }; drawSectionView(); if(!r||!box) return;
  const s=sectionStress(r,ui.cut.xi*r.L), rg=memberStressRange(r), sec=r.sec, f=v=>fq('stress',v), su=U('stress');
  const row=(a,b)=>`<tr><td>${a}</td><td>${b}</td></tr>`;
  let h=`<table>${row('Member',r.m.id)}${row('Cut at',`x = ${fqu('len',s.x)} (L = ${fqu('len',r.L)})`)}${row('Section',`${esc(sec.name)} (${SEC_TYPES[sec.type]?.label||sec.type})`)}</table>
  <h5>Internal forces at the cut</h5><table>${row('N',fqu('force',s.N)+(s.N>1e-9?' (tension)':s.N<-1e-9?' (compression)':''))}${row('V',fqu('force',s.V))}${row('M',fqu('moment',s.M)+(Math.abs(s.M)>1e-12?(s.M>0?' (tension below)':' (tension above)'):''))}</table>
  <h5>Section properties</h5><table>${row('A',fqu('area',s.A))}${row('I',fqu('inertia',s.I))}${row('d',fqu('sec',s.d))}${row('Centroid to upper fiber',fqu('sec',s.cUp))}${row('Centroid to lower fiber',fqu('sec',s.cLow))}</table>
  <h5>Normal stress</h5><p class="f">σ(y) = N/A − M·y/I</p><p style="margin:0;color:var(--muted)">y from the centroid, positive toward the upper fibers. Tension positive.</p>
  <table>${row('N/A',`${f(s.sigN)} ${su}`)}${row('Upper fiber, y = +'+fq('sec',s.cUp),`<b>${f(s.sTop)} ${su}</b>`)}${row('Lower fiber, y = −'+fq('sec',s.cLow),`<b>${f(s.sBot)} ${su}</b>`)}</table>
  <h5>Neutral line</h5>`;
  if(s.y0==null) h+=`<p style="margin:0">M = 0, so σ is uniform (${f(s.sigN)} ${su}) and there is no neutral line.</p>`;
  else { const y0=s.y0, fromLow=s.cLow+y0; h+=`<p class="f">y₀ = N·I/(M·A) = ${fqu('sec',y0)}</p>`;
    h+=s.y0in?`<p style="margin:0">It crosses the section ${fqu('sec',fromLow)} above the lower fiber${Math.abs(s.N)<1e-12?' (through the centroid, since N = 0)':''}.</p>`:`<p style="margin:0">It falls outside the section, so the whole section is in ${s.sTop>0?'tension':'compression'}.</p>`; }
  h+=`<h5>Shear stress</h5>`;
  if(s.taus) h+=`<p class="f">τ(y) = V·Q(y)/(I·b(y))</p><table>${row('Maximum',`<b>${f(s.tauMax)} ${su}</b>`)}${row('At y',fqu('sec',s.tauAt))}${row('Average V/A',`${f(s.V/s.A)} ${su}`)}</table>`;
  else h+=`<p style="margin:0">Integral-properties sections have no shape, so only the average is shown: τ = V/As = ${s.tauMax==null?'—':f(s.tauMax)+' '+su}.</p>`;
  const go=(a,v,lbl)=>`<tr data-act="${a}" title="Move the cut here"><td>${lbl}</td><td>${v}</td></tr>`, mt=maxStress('t'), mc=maxStress('c');
  h+=`<h5>Stress at a point</h5><div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap"><label>y = <input id="mohrY" value="${fq('sec',0)}" style="width:60px;text-align:right"> ${U('sec')}</label><button class="pb" data-act="smohr" title="Plane stress (σx, τxy) at this fiber and its Mohr's circle">Mohr's circle</button></div><p style="margin:0;color:var(--muted)">y from the centroid toward the upper fibers (${fq('sec',-s.cLow)} to ${fq('sec',s.cUp)}).</p>`;
  if(s.taus) h+=`<h5>Shear flow at y (built-up sections)</h5><div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap"><label>Connector capacity F = <input id="conF" value="${fq('force',10)}" style="width:54px;text-align:right"> ${U('force')}</label></div><div id="sfOut"></div>`;
  { const kU=s.I/(s.A*s.cLow), kL=s.I/(s.A*s.cUp), e=Math.abs(s.N)>1e-12?-s.M/s.N:null;   /* σ = N/A·(1 + e·A·y/I) with e = −M/N: one sign while −I/(A·cUp) ≤ e ≤ I/(A·cLow) */
    h+=`<h5>Kern (core) in the plane of bending</h5><p class="f">−I/(A·c<sub>up</sub>) ≤ e ≤ I/(A·c<sub>low</sub>)</p><table>${row('Toward the upper fibers',fqu('sec',kU))}${row('Toward the lower fibers',fqu('sec',kL))}${row('Eccentricity e = −M/N',e==null?'— (N = 0)':`${fqu('sec',e)}, ${e<=kU+1e-12&&e>=-kL-1e-12?'inside: the whole section has one sign':'outside: the section has tension and compression'}`)}</table><p style="margin:0;color:var(--muted)">A normal force N applied within the kern keeps the whole section in tension or in compression (for a rectangle: d/6 each way).</p>`; }
  h+=`<h5>Along this member</h5><table class="mt">${go('scut:'+rg.tx/r.L,`${f(rg.tMax)} ${su} at x = ${fqu('len',rg.tx)}`,'Largest tension')}${go('scut:'+rg.cx/r.L,`${f(rg.cMin)} ${su} at x = ${fqu('len',rg.cx)}`,'Largest compression')}</table>`;
  h+=`<h5>In the whole structure</h5><table class="mt">${go('smax:t',`${f(mt.v)} ${su}, member ${mt.r.m.id}, x = ${fqu('len',mt.x)}, ${mt.fiber} fiber`,'Largest tension')}${go('smax:c',`${f(mc.v)} ${su}, member ${mc.r.m.id}, x = ${fqu('len',mc.x)}, ${mc.fiber} fiber`,'Largest compression')}</table>`;
  box.innerHTML=h; shearFlowOut(); }
// Shear flow q = V·Q/I = τ·b at the fiber typed in "y", and the connector spacing s = F/q (e.g. nails or bolts joining the parts of a built-up beam)
function shearFlowOut(){ const r=cutRec(), out=$('#sfOut'); if(!r||!out) return; const s=sectionStress(r,ui.cut.xi*r.L); if(!s.taus) return;
  const y=Math.max(-s.cLow,Math.min(s.cUp,fromD('sec',pnum($('#mohrY')?.value)??0))), F=fromD('force',pnum($('#conF')?.value)??0);
  let best=s.taus[0]; s.taus.forEach(p=>{ if(Math.abs(p.yf-y)<Math.abs(best.yf-y)) best=p; });
  const q=Math.abs(best.tau)*best.b, Q=Math.abs(s.V)>1e-12?q*s.I/Math.abs(s.V):0, qu=`${U('force')}/${U('len')}`, qd=toD('force',q)/toD('len',1);
  out.innerHTML=`<p class="f">q = V·Q/I = τ·b</p><table><tr><td>Q of the part beyond y</td><td>${fmtNum(toD('sec',1)**3*Q,'e',4)} ${U('sec')}³</td></tr><tr><td>Width b(y)</td><td>${fqu('sec',best.b)}</td></tr><tr><td>q = ${fqu('force',Math.abs(s.V))}·Q/I</td><td><b>${fmtNum(qd,'f',2)} ${qu}</b></td></tr><tr><td>Spacing s = F/q</td><td><b>${q>1e-12?fqu('sec',F/q):'— (q = 0)'}</b></td></tr></table>`; }
function panelResults(){ const c=classify(M,RES); let h=`<div class="pt">Structure</div><p style="margin:0 0 4px"><b>${c.cls}</b></p><p class="f" style="font-family:'Cambria Math','Times New Roman',serif;margin:0">${c.formula}</p><p style="margin:2px 0 0;color:var(--muted)">${c.legend}. ${c.note}</p>`;
  if(!RES||!RES.ok) return h;
  if(M.opt.truss){ let mx=0; RES.recs.forEach(r=>mx=Math.max(mx,Math.abs(r.N(0)))); const tol=1e-9*Math.max(mx,1e-9);
    h+=`<div class="pt" style="margin-top:10px">Member Forces</div><table class="mt"><tr><th>Member</th><th>N (${U('force')})</th><th>State</th></tr>${RES.recs.map(r=>{ const N=r.N(r.L/2), st=Math.abs(N)<=tol?['zero','tZ']:N>0?['tension','tT']:['compression','tC']; return `<tr data-act="minfo:${r.m.id}"><td>${r.m.id}</td><td class="${st[1]}">${Math.abs(N)<=tol?fq('force',0):fq('force',N)}</td><td class="${st[1]}">${st[0]}</td></tr>`; }).join('')}</table>
    <p style="margin:4px 0 0;color:var(--muted)">Right-click a node to see its equilibrium (method of joints).</p>`; }
  const rows=M.nodes.filter(n=>n.sup&&RES.idx.has(n.id)&&RES.used[RES.idx.get(n.id)]).map(n=>{ const k=RES.idx.get(n.id), R=supReac(n); const v=d=>RES.hasR(3*k+d)?fq(d===2?'moment':'force',R[d]):'—'; return `<tr data-act="ninfo:${n.id}"><td>${n.id}</td><td>${v(0)}</td><td>${v(1)}</td>${M.opt.truss?'':`<td>${v(2)}</td>`}</tr>`; }).join('');
  h+=`<div class="pt" style="margin-top:10px">Support Reactions</div><table class="mt"><tr><th>Node</th><th>Fx</th><th>Fy</th>${M.opt.truss?'':'<th>Mz</th>'}</tr>${rows}</table><p style="margin:2px 0 0;color:var(--muted)">${U('force')}${M.opt.truss?'':', '+U('moment')}. Inclined supports use their own axes.</p>`;
  return h; }
function jointEquilibrium(n){ if(!RES||!RES.ok||!M.opt.truss) return ''; const k=RES.idx.get(n.id); if(k==null||!RES.used[k]) return '';
  const rows=[]; let sx=0, sy=0;
  RES.recs.filter(r=>r.m.i===n.id||r.m.j===n.id).forEach(r=>{ const N=r.N(r.L/2), o=nodeById(r.m.i===n.id?r.m.j:r.m.i), L=Math.hypot(o.x-n.x,o.y-n.y), ux=(o.x-n.x)/L, uy=(o.y-n.y)/L, th=Math.atan2(uy,ux)*180/Math.PI;
    sx+=N*ux; sy+=N*uy; rows.push([`Member ${r.m.id} (θ = ${fmtNum(th,'f',1)}°)`,N*ux,N*uy]); });
  const ld=item('nodal',n.load); if(ld&&(ld.fx||ld.fy)){ sx+=ld.fx||0; sy+=ld.fy||0; rows.push(['Applied load',ld.fx||0,ld.fy||0]); }
  if(n.sup){ const th=(n.sup.x===1&&n.sup.y===1&&n.sup.r===1?0:n.sup.ang||0)*Math.PI/180, c=Math.cos(th), s=Math.sin(th), R=RES.R, rx=RES.hasR(3*k)?R[3*k]:0, ry=RES.hasR(3*k+1)?R[3*k+1]:0; if(rx||ry){ const gx=c*rx-s*ry, gy=s*rx+c*ry; sx+=gx; sy+=gy; rows.push(['Support reaction',gx,gy]); } }
  const z=v=>Math.abs(v)<1e-9*Math.max(1,...rows.map(r=>Math.max(Math.abs(r[1]),Math.abs(r[2]))))?0:v;
  return `<div class="pt" style="margin-top:8px">Joint Equilibrium</div><p style="margin:0;color:var(--muted)">Method of joints. A member in tension pulls on the joint, so its force on the joint is N along the member, pointing away from the joint: (N·cosθ, N·sinθ).</p>
   <table class="mt"><tr><th>Force on joint</th><th>Fx</th><th>Fy</th></tr>${rows.map(r=>`<tr><td>${r[0]}</td><td>${fq('force',z(r[1]))}</td><td>${fq('force',z(r[2]))}</td></tr>`).join('')}
   <tr><td><b>ΣFx, ΣFy</b></td><td><b>${fq('force',z(sx))}</b></td><td><b>${fq('force',z(sy))}</b></td></tr></table><p style="margin:2px 0 0;color:var(--muted)">${U('force')}. Both sums are zero, so the joint is in equilibrium.</p>`; }
