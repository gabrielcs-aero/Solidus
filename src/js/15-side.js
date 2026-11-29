/* ================= Side panel ================= */
const side=$('#side');
const PANEL_T={train:'Load Train',mat:'Material Parameters',sec:'Section Properties',sup:'Support Conditions',hinge:'Rotation Release',dc:'Deformation Constraints',nodal:'Nodal Loading',endm:'Member End Moments',unif:'Uniform Loading',lin:'Linear Loading',therm:'Thermal Loading',trf:'Transform'};
const LIST_PANELS=['mat','sec','nodal','endm','unif','lin','therm'];
const ib=(act,ic,title,dis)=>`<button class="ib" data-act="${act}" title="${title}" ${dis?'disabled':''}>${svg(ic)}</button>`;
function fld(lab,key,cat,val,ro){ return `<div class="fl"><label for="f_${key}">${lab}:</label><input id="f_${key}" data-k="${key}" data-cat="${cat}" value="${val==null?'':fq(cat,val)}" ${ro?'readonly tabindex="-1"':''}><span class="u">${U(cat)}</span></div>`; }
function listHead(k){ const cur=item(k,M.cur[k]), lst=L_(k), isLoad=!['mat','sec'].includes(k);
  let h=`<div class="pt">${PANEL_T[k]}</div>`;
  if(ui.creating===k) return h+createForm(k);
  if(ui.renaming===k&&cur) h+=`<div class="newf"><label>New Label:<input id="renIn" value="${esc(cur.name)}"></label><div class="btnrow"><button class="pb def" data-act="ren-ok">OK</button><button class="pb" data-act="cancel">Cancel</button></div></div>`;
  else h+=`<select class="lst" data-k="cur" aria-label="${PANEL_T[k]} list">${isLoad?`<option value="">NONE</option>`:(lst.length?'':'<option value="">—</option>')}${lst.map(x=>`<option value="${x.id}" ${x.id===M.cur[k]?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`;
  const nodeL=k==='nodal';
  h+=`<div class="grp"><div class="row">${ib('l-new','lnew','Create new')}${ib('l-imp','limp','Import list from file (not available)',true)}${ib('l-ren','lren','Rename current',!cur)}${ib('l-del','ldel','Delete current',!cur)}${ib('l-con','lcon','Condense list (remove unused)')}</div>
    <div class="row">${ib('a-sel','asel',`Select ${nodeL?'nodes':'members'} with current`)}${['mat','sec'].includes(k)?ib('a-all','aall','Apply current to all members',!cur):''}${ib('a-un','aun',`Unapply from selected ${nodeL?'nodes':'members'}`)}${ib('a-app','aapp',`Apply current to selected ${nodeL?'nodes':'members'}`)}</div>${k==='sec'?secOrientRow(cur):''}</div>`;
  return h; }
// Third row of the section panel, as in Ftool: mirror left-right, mirror up-down, rotate counterclockwise, rotate clockwise (enabled per shape).
function secOrientRow(cur){ const ops=cur?orientOps(cur.type,cur.orient,cur):[null,null,null,null];
  return `<div class="row">${[['mirH','Mirror section horizontally'],['mirV','Mirror section vertically'],['rotL','Rotate section counterclockwise'],['rotR','Rotate section clockwise']].map(([ic,t],i)=>ib('sec-or:'+i,ic,t,ops[i]==null)).join('')}</div>`; }
// As in Ftool: type a label, then press Enter or pick a type. Esc cancels.
function createForm(k){ let sel='';
  if(k==='mat') sel=`<label class="nl" for="newType">Material type:</label><select id="newType" size="4">${Object.entries(MAT_TYPES).map(([t,v])=>`<option value="${t}" ${t==='generic'?'selected':''}>${v[0]}</option>`).join('')}</select><label class="nl" for="newPreset" title="Solidus: E, ν, α and strengths from the literature">Preset (literature):</label><select id="newPreset"><option value="">None (type defaults)</option>${MAT_PRESETS.map(p=>`<option value="${p.k}">${p.name}</option>`).join('')}</select>`;
  if(k==='sec'){ const cur=ui.newSecType||'integral';
    sel=`<div class="tree">${SEC_TREE.map(([g,items])=>`<details open><summary>${g}</summary>${items.map(([t,l])=>`<label class="ck${t?'':' na'}" ${t?'':'title="Not available yet"'}><input type="checkbox" data-st="${t||''}" ${t===cur?'checked':''} ${t?'':'disabled'}> ${l}</label>`).join('')}</details>`).join('')}</div>`; }
  return `<div class="newf"><label class="nl" for="newName">New Label:</label><input id="newName" autocomplete="off">${sel}</div><div class="btnrow" style="flex-direction:column;align-items:center;margin-top:14px"><button class="pb" data-act="new-ok">Done</button><button class="pb" data-act="cancel">Cancel</button></div>`; }
function createItem(P,type){ const inp=$('#newName'), name=inp?inp.value.trim():'';
  if(!name){ ui.msg=`Type a label for the new ${P==='sec'?'section':P==='mat'?'material':'load'}, then press Enter.`; renderTop(); if(inp) inp.focus(); return; }
  if(L_(P).some(x=>x.name===name)){ ui.msg='Use a label different from the existing ones.'; renderTop(); inp.focus(); return; }
  ui.msg=''; commit(()=>{ let o={name};
    if(P==='mat'){ const pr=MAT_PRESETS.find(p=>p.k===$('#newPreset')?.value); if(pr) o={...o,type:pr.type,E:pr.E,nu:pr.nu,alpha:pr.alpha,gamma:pr.gamma,fail:{sy:pr.sy,st:pr.st,sc:pr.sc},preset:pr.name};
      else { const t=MAT_TYPES[type]; o={...o,type,E:t[1],nu:t[2],alpha:t[3],gamma:t[4]}; } }
    if(P==='sec') o={...o,type,orient:0,p:PROF_DEF[type]?{ty:0,di:0,ii:0,pref:type==='vallourec'}:Object.fromEntries((type==='integral'?['A','As','I','d','yb']:SEC_TYPES[type].p).map(k=>[k,0]))};   /* Ftool starts every field at 0 */
    if(P==='nodal') o={...o,fx:0,fy:0,mz:0}; if(P==='endm') o={...o,ma:0,mb:0}; if(P==='unif') o={...o,dir:'global',qx:0,qy:0};
    if(P==='lin') o={...o,dir:'global',pxi:0,pyi:0,pxj:0,pyj:0}; if(P==='therm') o={...o,tt:0,tb:0};
    if(P==='train'){ const src=ui.copyFrom&&item('train',ui.copyFrom); o=src?{...JSON.parse(JSON.stringify(src)),name}:{...o,impact:1,len:0,conc:[],dist:[],full:false,ext:0,int:0,x8:1}; ui.copyFrom=null; }
    M.cur[P]=newItem(P,o).id; ui.creating=null; ui.newSecType=null; }); }
/* Panel sketch of a section, drawn from its own polygons at fixed proportions and turned with its orientation, as Ftool does.
   Dimension marks: [x1,y1,x2,y2,nx,ny,label,gap]: a line between two points of the normal-orientation shape, moved along (nx,ny) by gap pixels, label beyond it. */
const SEC_DIMS={
  rect:P=>[[-P.b/2,0,P.b/2,0,0,-1,'b'],[P.b/2,0,P.b/2,P.d,1,0,'d']],
  I:P=>[[-P.b/2,0,P.b/2,0,0,-1,'b'],[P.b/2,0,P.b/2,P.d,1,0,'d'],[-P.tw/2,P.d,P.tw/2,P.d,0,1,'tw'],[-P.b/2,P.d-P.tf,-P.b/2,P.d,-1,0,'tf']],
  T:P=>[[-P.b/2,P.d,P.b/2,P.d,0,1,'b'],[P.b/2,0,P.b/2,P.d,1,0,'d'],[-P.tw/2,0,P.tw/2,0,0,-1,'tw'],[-P.b/2,P.d-P.tf,-P.b/2,P.d,-1,0,'tf']],
  C:P=>[[0,0,0,P.d,-1,0,'d'],[0,0,P.b,0,0,-1,'b'],[0,P.d,P.tw,P.d,0,1,'tw'],[P.b,P.d-P.tf,P.b,P.d,1,0,'tf']],
  angle:P=>[[0,0,0,P.d,-1,0,'d'],[0,0,P.b,0,0,-1,'b'],[0,P.d,P.t,P.d,0,1,'t']],
  Z:P=>[[-P.t/2,P.d,P.b-P.t/2,P.d,0,1,'b'],[P.b-P.t/2,0,P.b-P.t/2,P.d,1,0,'d'],[-P.b+P.t/2,0,-P.b+P.t/2,P.t,-1,0,'t']],
  dangle:P=>[[P.e/2,0,P.e/2+P.b,0,0,-1,'b'],[P.e/2+P.b,0,P.e/2+P.b,P.d,1,0,'d'],[P.e/2,P.d,P.e/2+P.t,P.d,0,1,'t'],[-P.e/2,0,P.e/2,0,0,-1,'e']],
  girder:P=>{ const y1=P.d5,y2=y1+P.d4,y3=y2+P.d3,y4=y3+P.d2,y5=y4+P.d1, x=P.b1/2;
    return [[-P.b1/2,y5,P.b1/2,y5,0,1,'b1'],[-P.b2/2,0,P.b2/2,0,0,-1,'b2'],[-P.tw/2,(y2+y3)/2,P.tw/2,(y2+y3)/2,-1,0,'tw',0],
      [x,y4,x,y5,1,0,'d1'],[x,y3,x,y4,1,0,'d2'],[x,y2,x,y3,1,0,'d3'],[x,y1,x,y2,1,0,'d4'],[x,0,x,y1,1,0,'d5']]; },
  box:P=>[[-P.b/2,0,P.b/2,0,0,-1,'b'],[P.b/2,0,P.b/2,P.d,1,0,'d'],[-P.b/2,P.d,-P.b/2+P.tw,P.d,0,1,'tw'],[P.b/2,P.d-P.tf,P.b/2,P.d,1,0,'tf']],
  circle:P=>[[-P.d/2,0,P.d/2,0,0,-1,'d']],
  ring:P=>[[-P.d/2,0,P.d/2,0,0,-1,'d'],[P.d/2-P.t,P.d/2,P.d/2,P.d/2,1,0,'t',0]],
};
const subLbl=t=>{ const m=/^([a-z])([a-z0-9]+)$/.exec(t); return m?`${m[1]}<tspan dy="3" font-size="8">${m[2]}</tspan>`:t; };
function secSketch(sec){ if(PROF_DEF[sec.type]){ const g=profGeomSec(sec)||{type:'I',orient:0}; return secSketch({type:g.type,orient:g.orient}); }
  const type=sec.type, T=SEC_TYPES[type], col='#1414E6';
  if(type==='integral') return `<svg class="shape" width="104" height="92" viewBox="0 0 100 90" aria-hidden="true"><path d="M30 8h40v66H30z" stroke="${col}" stroke-width="1.6" fill="#fff" stroke-dasharray="4 3"/><path d="M22 59h56" stroke="#D00000" stroke-dasharray="3 2"/><text x="50" y="87" font-size="11" font-family="Arial" text-anchor="middle">A, As, I</text><text x="86" y="68" font-size="11" font-family="Arial">ȳ</text><text x="76" y="42" font-size="11" font-family="Arial">d</text></svg>`;
  const P=T.sk, f=orientFn(type,sec.orient);
  let polys; if(type==='circle'||type==='ring'){ const c=(r,n=48)=>[...Array(n)].map((_,k)=>[r*Math.cos(2*Math.PI*k/n),P.d/2+r*Math.sin(2*Math.PI*k/n)]); polys=type==='ring'?[c(P.d/2),c(P.d/2-P.t)]:[c(P.d/2)]; }
  else polys=secPolys(type,P);
  const tp=([x,y])=>{ const [u,v]=f(x,y); return [u,-v]; };       // to screen (y down), before scaling
  const sp=polys.map(p=>p.map(tp)), all=sp.flat(), x0=Math.min(...all.map(p=>p[0])), x1=Math.max(...all.map(p=>p[0])), y0=Math.min(...all.map(p=>p[1])), y1=Math.max(...all.map(p=>p[1]));
  const s=Math.min(64/(x1-x0||1),64/(y1-y0||1)), X=([x,y])=>[(x-x0)*s,(y-y0)*s];
  const r2=v=>Math.round(v*10)/10, ext=[[0,0],[(x1-x0)*s,(y1-y0)*s]];
  let body='';
  if(type==='circle'||type==='ring'){ const c=X(tp([0,P.d/2])), r=P.d/2*s; body+=`<circle cx="${r2(c[0])}" cy="${r2(c[1])}" r="${r2(r)}" fill="#fff" stroke="${col}" stroke-width="1.6"/>`; if(type==='ring') body+=`<circle cx="${r2(c[0])}" cy="${r2(c[1])}" r="${r2(r-P.t*s)}" fill="none" stroke="${col}" stroke-width="1.6"/>`; }
  else { // outline of the union: each polygon filled white, then only the edge pieces that belong to one polygon (joints between parts are not drawn)
    body+=sp.map(p=>`<path d="M${p.map(q=>X(q).map(r2).join(' ')).join('L')}Z" fill="#fff" stroke="none"/>`).join('');
    const segs=[]; sp.forEach(p=>p.forEach((a,k)=>segs.push([X(a),X(p[(k+1)%p.length])])));
    const onSeg=(q,[a,b])=>{ const L=Math.hypot(b[0]-a[0],b[1]-a[1]); if(L<1e-9) return false; const t=((q[0]-a[0])*(b[0]-a[0])+(q[1]-a[1])*(b[1]-a[1]))/L/L; return t>-1e-6&&t<1+1e-6&&Math.abs((q[0]-a[0])*(b[1]-a[1])-(q[1]-a[1])*(b[0]-a[0]))/L<1e-6; };
    const pieces=[]; segs.forEach(([a,b])=>{ const ts=[0,1], L2=(b[0]-a[0])**2+(b[1]-a[1])**2; segs.forEach(sg=>sg.forEach(q=>{ if(onSeg(q,[a,b])) ts.push(((q[0]-a[0])*(b[0]-a[0])+(q[1]-a[1])*(b[1]-a[1]))/L2); }));
      const u=[...new Set(ts.map(t=>Math.round(t*1e6)/1e6))].sort((p,q)=>p-q); for(let k=0;k<u.length-1;k++){ if(u[k+1]-u[k]<1e-6) continue; pieces.push([[a[0]+(b[0]-a[0])*u[k],a[1]+(b[1]-a[1])*u[k]],[a[0]+(b[0]-a[0])*u[k+1],a[1]+(b[1]-a[1])*u[k+1]]]); } });
    const key=([p,q])=>{ const a=p.map(v=>Math.round(v*100)), b=q.map(v=>Math.round(v*100)); return (a[0]<b[0]||a[0]===b[0]&&a[1]<=b[1])?a.concat(b).join(','):b.concat(a).join(','); };
    const cnt=new Map(); pieces.forEach(pc=>cnt.set(key(pc),(cnt.get(key(pc))||0)+1));
    body+=`<path d="${pieces.filter(pc=>cnt.get(key(pc))===1).map(([p,q])=>`M${r2(p[0])} ${r2(p[1])}L${r2(q[0])} ${r2(q[1])}`).join('')}" stroke="${col}" stroke-width="1.6" fill="none" stroke-linecap="square"/>`; }
  // dimension marks
  const lin=(nx,ny)=>{ const [u,v]=f(nx,ny); return [u,-v]; };
  for(const [ax,ay,bx,by,nx,ny,lab,gap] of (SEC_DIMS[type]?SEC_DIMS[type](P):[])){ const n=lin(nx,ny), g=gap??5, a=X(tp([ax,ay])), b=X(tp([bx,by]));
    const A=[a[0]+n[0]*g,a[1]+n[1]*g], B=[b[0]+n[0]*g,b[1]+n[1]*g], dx=B[0]-A[0], dy=B[1]-A[1], L=Math.hypot(dx,dy)||1, tx=-dy/L*2.5, ty=dx/L*2.5;
    if(L>1) body+=`<path d="M${r2(A[0])} ${r2(A[1])}L${r2(B[0])} ${r2(B[1])}M${r2(A[0]-tx)} ${r2(A[1]-ty)}L${r2(A[0]+tx)} ${r2(A[1]+ty)}M${r2(B[0]-tx)} ${r2(B[1]-ty)}L${r2(B[0]+tx)} ${r2(B[1]+ty)}" stroke="#000" stroke-width=".8" fill="none"/>`;
    const w=lab.length>1?9:5, lx=(A[0]+B[0])/2+n[0]*(w+4), ly=(A[1]+B[1])/2+n[1]*9+4; body+=`<text x="${r2(lx)}" y="${r2(ly)}" font-size="11" font-family="Arial" text-anchor="middle">${subLbl(lab)}</text>`;
    ext.push([lx-w-3,ly-12],[lx+w+3,ly+4]); }
  const ex0=Math.min(...ext.map(p=>p[0])), ex1=Math.max(...ext.map(p=>p[0])), ey0=Math.min(...ext.map(p=>p[1])), ey1=Math.max(...ext.map(p=>p[1]));
  return `<svg class="shape" width="${r2(ex1-ex0+4)}" height="${r2(ey1-ey0+4)}" viewBox="${r2(ex0-2)} ${r2(ey0-2)} ${r2(ex1-ex0+4)} ${r2(ey1-ey0+4)}" aria-hidden="true">${body}</svg>`; }
function panelBody(k){ let cur=item(k,M.cur[k]); if(!cur){ if(k==='mat'||k==='sec') return `<p class="note" style="text-align:center;color:var(--muted)">Create a ${k==='mat'?'material':'section'} with the first button.</p>`;
    // as in Ftool: with NONE selected the fields stay visible, empty and disabled
    return panelBody._fields(k,{dir:'global'}).replace(/<input /g,'<input disabled '); }
  return panelBody._fields(k,cur); }
panelBody._fields=function(k,cur){
  switch(k){
    case 'mat': { const st=matStrength(cur); return `<p class="sh">${MAT_TYPES[cur.type]?.[0]||''}</p>${fld('E','E','E',cur.E)}${fld('ν','nu','nu',cur.nu)}${fld('α','alpha','alpha',cur.alpha)}
      <p class="sh" style="margin-top:10px" title="Solidus: used by Tools > Failure Criteria">Strength</p>${fld('σY','fail.sy','stress',st?.sy)}${fld('σt','fail.st','stress',st?.st)}${fld('σc','fail.sc','stress',st?.sc)}${cur.type?`<p class="tnote" style="margin:2px 0 0;text-align:center">${st?esc(st.src):'Generic material: type the strengths.'}</p>`:''}`; }
    case 'sec': { if(PROF_DEF[cur.type]) return profPanel(cur); const P=secCalc(cur), T=SEC_TYPES[cur.type], ro=cur.type!=='integral';
      let h=`<p class="sh">${T.label}</p>${secSketch(cur)}`;
      if(cur.type==='girder'){ // Ftool lays the girder's eight sizes out in two columns, the unit at the end of each row
        const c=k=>`<label for="f_p.${k}">${k}:</label><input id="f_p.${k}" data-k="p.${k}" data-cat="sec" value="${fq('sec',cur.p[k])}">`;
        h+=`<div class="fl2">${[['b1','b2'],['tw','d1'],['d2','d3'],['d4','d5']].map(([a,b])=>c(a)+c(b)+`<span class="u">${U('sec')}</span>`).join('')}</div>`; }
      else h+=T.p.map(p=>fld(p,'p.'+p,'sec',cur.p[p])).join('');
      if(cur.type==='I') h+=fld('h','calc.h','sec',cur.p.d-2*cur.p.tf,true);
      if(ro) h+=fld('ȳ','calc.yb','sec',P.yb,true)+fld('A','calc.A','area',P.A,true)+fld('As','calc.As','area',P.As,true)+fld('I','calc.I','inertia',P.I,true);
      else h+=fld('A','p.A','area',cur.p.A)+fld('As','p.As','area',cur.p.As)+fld('I','p.I','inertia',cur.p.I)+fld('d','p.d','sec',cur.p.d)+fld('ȳ','p.yb','sec',cur.p.yb);
      return h; }
    case 'nodal': return fld('Fx','fx','force',cur.fx)+fld('Fy','fy','force',cur.fy)+fld('Mz','mz','moment',cur.mz);
    case 'endm': return `<svg class="shape" width="120" height="34" viewBox="0 0 120 34" aria-hidden="true"><path d="M14 22h92" stroke="#1414E6" stroke-width="2"/><path d="M14 8a10 10 0 1 0 0 28" fill="none" stroke="#1414E6"/><path d="M106 8a10 10 0 1 1 0 28" fill="none" stroke="#1414E6"/><text x="30" y="14" font-size="11" font-family="Arial">Ma</text><text x="78" y="14" font-size="11" font-family="Arial">Mb</text></svg>`+fld('Ma','ma','moment',cur.ma)+fld('Mb','mb','moment',cur.mb);
    case 'unif': return dirBox(cur)+fld('Qx','qx','dist',cur.qx)+fld('Qy','qy','dist',cur.qy);
    case 'lin': return dirBox(cur)+fld('Pxi','pxi','dist',cur.pxi)+fld('Pyi','pyi','dist',cur.pyi)+fld('Pxj','pxj','dist',cur.pxj)+fld('Pyj','pyj','dist',cur.pyj);
    case 'therm': return fld('Ty+','tt','temp',cur.tt)+fld('Ty-','tb','temp',cur.tb);
  } return ''; };
function dirBox(cur){ return `<fieldset class="fs" style="width:fit-content;margin:6px auto"><legend>Direction</legend><label class="ck"><input type="checkbox" data-k="dir" value="global" ${cur.dir!=='local'?'checked':''}> Global</label><label class="ck"><input type="checkbox" data-k="dir" value="local" ${cur.dir==='local'?'checked':''}> Local</label></fieldset>`; }
function panelSup(){ const s=M.cur.sup;
  // as in Ftool: each direction has Free/Fix and, beside it, a Spring box; the stiffness box appears only when a spring is chosen
  const d=(lab,key,sk)=>`<div style="display:flex;gap:4px"><fieldset class="fs" style="flex:1;min-width:0"><legend>${lab}</legend><div style="display:flex;gap:6px;align-items:center">
  <label class="ck"><input type="checkbox" data-k="sup.${key}" value="0" ${s[key]===0?'checked':''}> Free</label><label class="ck"><input type="checkbox" data-k="sup.${key}" value="1" ${s[key]===1?'checked':''}> Fix</label></div></fieldset>
  <fieldset class="fs"><legend>Spring</legend><label class="ck"><input type="checkbox" data-k="sup.${key}" value="2" ${s[key]===2?'checked':''}> ${sk}</label></fieldset></div>`;
  const th=s.ang*Math.PI/180, anyFix=[s.x,s.y,s.r].includes(1), anySpr=[s.x,s.y,s.r].includes(2);
  const pic=`<svg width="110" height="66" viewBox="0 0 110 66" aria-hidden="true" style="display:block;margin:2px auto"><g stroke="#000" fill="none" stroke-width="1"><path d="M30 52 L92 16"/><path d="M30 52 L18 26"/><path d="M30 52 H70 V30"/><path d="M84 16l8 0-4 7"/><path d="M15 32l3-6 4 5"/><path d="M52 40l8-5 1 7z"/></g>
    <text x="96" y="18" font-size="11" font-family="Arial">x</text><text x="10" y="26" font-size="11" font-family="Arial">y</text><text x="74" y="44" font-size="11" font-family="Arial">V</text><text x="44" y="64" font-size="11" font-family="Arial">H</text><text x="6" y="64" font-size="11" font-family="Arial">Angle</text></svg>`;
  return `<div class="pt">Support Conditions</div><div class="grp"><div class="row">${ib('s-free','sfree','Free node supports (remove)')}${ib('a-sel','asel','Select nodes with current support conditions')}${ib('a-un','aun','Unapply from selected nodes')}${ib('a-app','aapp','Apply current support conditions to selected nodes')}</div></div>
   ${d('Displac. X','x','Kx')}${d('Displac. Y','y','Ky')}${d('Rotation Z','r','Kz')}
   <fieldset class="fs"><div class="fl"><label>Angle:</label><input data-k="sup.ang" data-cat="none" value="${fmtNum(s.ang,'f',2)}"><span class="u">deg</span></div>
   <div class="fl"><label>H:</label><input data-k="sup.H" data-cat="none" value="${fmtNum(Math.cos(th),'f',2)}"><span class="u">${U('len')}</span></div>
   <div class="fl"><label>V:</label><input data-k="sup.V" data-cat="none" value="${fmtNum(Math.sin(th),'f',2)}"><span class="u">${U('len')}</span></div>${pic}</fieldset>
   <fieldset class="fs"><legend><label class="ck"><input type="checkbox" data-k="sup.pr" ${s.pr&&anyFix?'checked':''} ${anyFix?'':'disabled'}> Prescribed Displ./Rot.</label></legend>
    ${fld('Dx','sup.dx','disp',s.dx)}${fld('Dy','sup.dy','disp',s.dy)}${fld('Rz','sup.rz','rot',s.rz)}</fieldset>
   ${anySpr?`<fieldset class="fs"><legend>Spring Stiffness Values</legend>${fld('Kx','sup.kx','spring',s.kx)}${fld('Ky','sup.ky','spring',s.ky)}${fld('Kz','sup.kz','rspring',s.kz)}</fieldset>`:''}`; }
function panelHinge(){ const h=M.cur.hinge, o=(v,lbl,icon)=>`<button class="ib" data-act="hinge:${v}" aria-pressed="${h===v}" title="${lbl}" style="width:46px">${icon}</button>`;
  const bar=(a,b)=>`<svg viewBox="0 0 40 14" width="38" height="14" aria-hidden="true"><path d="M${a?7:2} 7H${b?33:38}" stroke="#1414E6" stroke-width="1.6"/>${a?'<circle cx="4.5" cy="7" r="2.6" fill="#fff" stroke="#1414E6" stroke-width="1.3"/>':'<path d="M2 3v8" stroke="#1414E6" stroke-width="1.6"/>'}${b?'<circle cx="35.5" cy="7" r="2.6" fill="#fff" stroke="#1414E6" stroke-width="1.3"/>':'<path d="M38 3v8" stroke="#1414E6" stroke-width="1.6"/>'}</svg>`;
  return `<div class="pt">Rotation Release</div><div class="grp"><div class="row">${ib('a-sel','asel','Select elements with current hinge')}${ib('a-un','aun','Unapply hinges from selected')}${ib('a-app','aapp','Apply current hinge to selected')}</div></div>
   <div class="grp"><div class="row">${o('node','Node with hinge',svg('hinge'))}${o('nonode','Node without hinge','<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 16L18 4" stroke="#1414E6" stroke-width="1.6"/><circle cx="10" cy="10" r="1.8" fill="#1414E6"/></svg>')}</div>
   <div class="row">${o('both','Member with hinges at both ends',bar(1,1))}</div><div class="row">${o('start','Member with hinge at start',bar(1,0))}</div><div class="row">${o('end','Member with hinge at end',bar(0,1))}</div><div class="row">${o('none','Member without hinges',bar(0,0))}</div></div>
   <p style="color:var(--muted);text-align:center;margin:4px 0">Node options apply to selected nodes. Member options apply to selected members.</p>`; }
function panelDC(){ const d=M.cur.dc; return `<div class="pt">Deformation Constraints</div><div class="grp"><div class="row">${ib('a-sel','asel','Select members with current constraints')}${ib('a-app','aapp','Apply current constraints to selected members')}</div></div>
  <fieldset class="fs"><label class="ck"><input type="checkbox" data-k="dc.flex" ${d.flex?'checked':''}> Flexible Member</label>
   <label class="ck" style="padding-left:16px"><input type="checkbox" data-k="dc.axial" ${d.axial?'checked':''} ${d.flex?'':'disabled'}> Axial Deformation</label>
   <label class="ck" style="padding-left:16px"><input type="checkbox" data-k="dc.shear" ${d.shear?'checked':''} ${d.flex?'':'disabled'}> Shear Deformation</label></fieldset>
  <fieldset class="fs"><label class="ck"><input type="checkbox" data-k="dc.rigid" ${!d.flex?'checked':''}> Rigid Member</label></fieldset>`; }
// Same controls as Ftool's Transform panel. "Enable transform" is available once something is selected and unlocks the rest.
function panelTrf(){ const t=ui.trf, has=!!ui.sel.t, on=has&&t.on, dis=on?'':'disabled';
  const tab=(k,l)=>`<button role="tab" aria-selected="${t.tab===k}" data-act="ttab:${k}">${l}</button>`, num=v=>fmtNum(v,'f',2);
  const f=(l,k,u,v)=>`<div class="fl"><label>${l}:</label><input data-k="t.${k}" data-cat="none" value="${v??num(t[k])}" ${dis}><span class="u">${u}</span></div>`, L=U('len');
  const ctr=`<p style="margin:2px 0 4px 12px">Center coordinates:</p>`;
  const body={move:f('DX','dx',L)+f('DY','dy',L),rotate:ctr+f('X','x',L)+f('Y','y',L)+f('Angle','ang','deg'),scale:ctr+f('X','x',L)+f('Y','y',L)+f('Factor','f',''),mirror:f('X1','x1',L)+f('Y1','y1',L)+f('X2','x2',L)+f('Y2','y2',L)}[t.tab];
  return `<div class="pt">Transform</div><label class="ck" style="justify-content:center;margin:6px 0"><input type="checkbox" data-k="t.on" ${on?'checked':''} ${has?'':'disabled'}> Enable transform</label>
   <fieldset class="fs" style="width:fit-content;margin:4px auto" ${dis}><legend>Options</legend><label class="ck"><input type="checkbox" data-k="t.keep" ${t.keep||trfInRes()?'checked':''} ${trfInRes()?'disabled':''}> Maintain topology</label><label class="ck"><input type="checkbox" data-k="t.leave" ${t.leave&&!trfInRes()?'checked':''} ${trfInRes()?'disabled':''}> Leave original</label><hr style="width:100%;border:0;border-top:1px solid var(--chrome-dark);margin:2px 0"><label class="ck"><input type="checkbox" data-k="t.desel" ${t.desel?'checked':''}> Deselect after transform</label></fieldset>
   <div class="tabs" role="tablist" style="margin-top:8px">${tab('move','Move')}${tab('rotate','Rotate')}${tab('scale','Scale')}${tab('mirror','Mirror')}</div><div style="min-height:118px;background:var(--field);padding:4px 0">${body}</div>
   <div style="margin-top:8px">${f('Tolerance','tol',L)}</div>
   <div class="btnrow" style="margin-top:6px"><button class="pb" data-act="t-fwd" ${dis}>Forward</button><button class="pb" data-act="t-back" ${dis}>Back</button></div>
   <div class="btnrow" style="margin-top:8px"><button class="pb" data-act="t-inv" ${ui.sel.t==='m'?'':'disabled'} style="width:176px">Invert member orientation</button></div>`; }
/* Right-click reports, in the same text layout as Ftool */
const SEC_INFO={integral:'Integral properties',rect:'Rectangle',I:'I shape',T:'T shape',C:'C shape',Z:'Z shape',angle:'Angle',dangle:'Double Angle',circle:'Circle',ring:'Ring',box:'Box',girder:'Girder section'};
// Orientation line of the member report, worded as Ftool words it for each shape and code (rectangle, box, circle and ring print none)
function secOrientName(sec){ const c=sec.orient|0;
  if(sec.type==='mills') return '(null)';   /* sic: Ftool prints this for Mills shapes */
  if(PROF_DEF[sec.type]) return c&1?'Rotated orientation':'Normal orientation';
  switch(sec.type){
    case 'I': return c&1?'Rotated orientation':'Normal orientation';
    case 'Z': return ['Normal orientation','Rotated orientation'][c&1].replace(/^(Normal|Rotated) orientation$/,c&4?(c&1?'Rotated and Flipped orient.':'Flipped orientation'):'$&');
    case 'angle': return [['Normal orientation','Horizontal flip orient.'],['Vertical flip orient.','Vert. and Horiz. flip orient.']][c&4?1:0][(c&3)?1:0];
    case 'T': case 'C': case 'dangle': case 'girder': return ['Normal orientation','Rotated left','Rotated south','Rotated right'][c&3];
  } return null; }
function infoText(i){ const o=[], P2=(s='')=>o.push(s);
  const supW=v=>v===1?'Fixed':v===2?'Spring':'Free';
  if(i.t==='n'){ const n=nodeById(i.id); if(!n) return '';
    if(ui.res&&RES&&RES.ok){ const k=RES.idx.get(n.id), D=RES.D, R=RES.R, fx=RES.fixed; const r=RES.recs.find(r=>r.m.i===n.id||r.m.j===n.id); const rz=fx[3*k+2]===2&&r?r.rotAt(r.m.i===n.id?0:r.L):D[3*k+2];
      P2(); P2(' Node'); P2(' Results'); P2(); P2(' Support'); P2(' Reactions:');
      if(n.sup&&[n.sup.x,n.sup.y,n.sup.r].some(Boolean)){ const [rx,ry]=supReac(n); P2(`  Fx = ${fqu('force',rx)}`); P2(`  Fy = ${fqu('force',ry)}`); P2(`  Mz = ${fqu('moment',R[3*k+2])}`); } else P2('  None');
      P2(); P2(' Nodal'); P2(' Displacements:'); P2(`  Dx = ${fmtNum(toD('disp',D[3*k]),'e',3)} ${U('disp')}`); P2(`  Dy = ${fmtNum(toD('disp',D[3*k+1]),'e',3)} ${U('disp')}`); P2(`  Rz = ${fmtNum(toD('rot',rz),'e',3)} ${U('rot')}`); }
    else { P2(' Node'); P2(' Attributes'); P2(); P2(' Coordinates:'); P2(`  x = ${fqu('len',n.x)}`); P2(`  y = ${fqu('len',n.y)}`); P2(); P2(' Support'); P2(' Conditions:');
      const s=n.sup||{x:0,y:0,r:0}, sup=!!n.sup&&[s.x,s.y,s.r].some(Boolean); P2(`  Dx:    ${supW(s.x)}`); P2(`  Dy:    ${supW(s.y)}`); P2(`  Rz:    ${supW(s.r)}`);
      if(sup){ P2(' Inclination'); P2(`  Angle: ${fmtNum(s.ang||0,'f',2)} deg`); P2();
        if(s.pr&&[s.x,s.y,s.r].includes(1)){ const v=(d,val)=>[s.x,s.y,s.r][d]===1?val:0; P2(' Prescribed'); P2(' Displacements:'); P2(`  Dx = ${fmtNum(toD('disp',v(0,s.dx)),'e',3)} ${U('disp')}`); P2(`  Dy = ${fmtNum(toD('disp',v(1,s.dy)),'e',3)} ${U('disp')}`); P2(`  Rz = ${fmtNum(toD('rot',v(2,s.rz)),'e',3)} ${U('rot')}`); }
        else { P2(' No Prescribed'); P2(' Displacement'); }
        if([s.x,s.y,s.r].includes(2)){ const k=(d,val)=>[s.x,s.y,s.r][d]===2?val:0; P2(); P2(' Spring'); P2(' Stiffness:'); P2(`  KDx = ${fmtNum(toD('spring',k(0,s.kx)),'e',3)} ${U('spring')}`); P2(`  KDy = ${fmtNum(toD('spring',k(1,s.ky)),'e',3)} ${U('spring')}`); P2(`  KRz = ${fmtNum(toD('rspring',k(2,s.kz)),'e',3)} ${U('rspring')}`); } }
      const ld=item('nodal',n.load); P2(); if(ld){ P2(` Nodal Forces: ${ld.name}`); P2(`  Fx = ${fqu('force',ld.fx)}`); P2(`  Fy = ${fqu('force',ld.fy)}`); P2(`  Mz = ${fqu('moment',ld.mz)}`); } else { P2(' Nodal Forces:'); P2('  None.'); } } }
  if(i.t==='m'){ const m=memById(i.id); if(!m) return ''; const a=nodeById(m.i), b=nodeById(m.j), L=Math.hypot(b.x-a.x,b.y-a.y);
    if(ui.res&&RES&&RES.ok){ const r=RES.rm.get(m.id); if(!r) return '';
      if(ui.res==='diag'&&ui.q==='D'){ P2('Member'); P2(' Deformed'); P2(' Configuration'); P2(); P2(ui.lcView&&ui.lcView.t==='k'?' Load Combination:':' Load Case:'); P2(`  ${lcViewName()}`); P2();
        for(const [lab,x] of [['Init:',0],['End:',r.L]]){ const d=r.defl(x); P2(` ${lab}`); P2(`  Dx = ${fmtNum(toD('disp',d[0]),'e',3)} ${U('disp')}`); P2(`  Dy = ${fmtNum(toD('disp',d[1]),'e',3)} ${U('disp')}`); P2(`  Rz = ${fmtNum(toD('rot',r.rotAt(x)),'e',3)} ${U('rot')}`); } }
      else if(ui.res==='diag'&&ui.q!=='S'){ const nm=QN[ui.q][0], cat=QN[ui.q][1]; P2('Member'); P2(` ${nm}`); P2(' Diagram Results'); P2(); P2(' Load Case:'); P2('  Load Case 01'); P2();
        P2(' Init:'); P2(`  ${fqu(cat,r.val(ui.q,0))}`); P2(' End:'); P2(`  ${fqu(cat,r.val(ui.q,r.L))}`);
        if(M.step>0){ const [w1,w2]=nm.split(' '); P2(' Results Along Member:'); P2(` ${`x [${U('len')}]`.padEnd(7)}${w1}`); P2(` ${''.padEnd(7)}${w2} [${U(cat)}]`);
          stepXs(r.L,M.step).forEach(x=>P2(` ${fq('len',x).padEnd(7)}${fq(cat,r.val(ui.q,x))}`)); }
        else { P2(); P2(' Define a reasonable'); P2(' step value to get'); P2(' results along member.'); } }
      else if(ui.res==='env'){ envReport(r,P2); }
      else if(ui.res==='il'){ P2('Member'); P2(' Influence Line'); P2(); P2(' Select a section on a'); P2(' member to draw the'); P2(' influence line.'); } }
    else { const mat=item('mat',m.mat), sec=item('sec',m.sec);
      /* layout copied from Ftool 4.01 (session 4). Ftool writes the inertia unit as mm^4 here. */
      P2(' Member'); P2(' Attributes'); P2(); P2(` Length = ${fqu('len',L)}`); P2();
      if(mat){ P2(` Material: ${mat.name}`); P2('  Type: Isotropic'); P2(`  E       = ${fqu('E',mat.E)}`); P2(`  Poisson = ${fmtNum(mat.nu,'f',2)}`); P2(`  gama    = ${fqu('gamma',mat.gamma??0)}`); P2(`  alpha   = ${fqu('alpha',mat.alpha)}`); } else { P2(' Material:'); P2('  Not defined.'); }
      P2();
      if(sec){ const S=secCalc(sec), on=secOrientName(sec), pr=PROF_DEF[sec.type]?profRec(sec):null; P2(` Section: ${sec.name}`); P2(`  Type: ${pr?pr.n:SEC_INFO[sec.type]||sec.type}`); if(on) P2(`  ${on}`);
        if(pr) for(const [k,v] of profFields(sec).report) P2(`  ${k.padEnd(5)} = ${fqu('sec',v)}`);
        const keys=sec.type==='integral'||pr?[]:SEC_TYPES[sec.type].p; for(const p of keys) P2(`  ${p.padEnd(5)} = ${fqu('sec',sec.p[p])}`);
        P2(`  A     = ${fqu('area',S.A)}`); P2(`  As    = ${fqu('area',S.As)}`); P2(`  I     = ${fq('inertia',S.I)} ${U('inertia').replace('⁴','^4')}`); P2(`  depth = ${fqu('sec',S.d)}`); P2(`  ygc   = ${fqu('sec',S.yb)}`); } else { P2(' Section:'); P2('  Not defined.'); }
      P2(); if(m.rigid){ P2(' Rigid member.'); } else { P2(' Flexible member:'); P2(m.axial?'  Axial deformation.':'  No axial deformation.'); P2(m.shear?'  Shear deformation.':'  No shear deformation.'); }
      P2(); P2(' Load Case:'); P2('  Load Case 01'); P2();
      const le=item('endm',m.ld.e), lu=item('unif',m.ld.u), ll=item('lin',m.ld.l), lt=item('therm',m.ld.t);
      if(le){ P2(` End Moments: ${le.name}`); P2(`  Ma = ${fqu('moment',le.ma)}`); P2(`  Mb = ${fqu('moment',le.mb)}`); } else { P2(' End Moments:'); P2('  None.'); } P2();
      /* Ftool shows one distributed-load block: "Linear Load" when the member has one, otherwise "Uniform Load", or "Distributed Load: None." (templates in Ftool.exe). Hinges are not listed. */
      if(lu||!ll){ if(lu){ P2(` Uniform Load: ${lu.name}`); P2(`  Dir: ${lu.dir==='local'?'Local':'Global'}`); P2(`  Qx = ${fqu('dist',lu.qx)}`); P2(`  Qy = ${fqu('dist',lu.qy)}`); } else { P2(' Distributed Load:'); P2('  None.'); } P2(); }
      if(ll){ P2(` Linear Load: ${ll.name}`); P2(`  Dir: ${ll.dir==='local'?'Local':'Global'}`); for(const k of ['pxi','pyi','pxj','pyj']) P2(`  ${k[0].toUpperCase()+k.slice(1)} = ${fqu('dist',ll[k])}`); P2(); }
      if(lt){ P2(` Thermal Load: ${lt.name}`); P2(`  Ty+ = ${fqu('temp',lt.tt)}`); P2(`  Ty- = ${fqu('temp',lt.tb)}`); } else { P2(' Thermal Load:'); P2('  None.'); } } }
  return `<pre class="ftxt">\n${esc(o.join('\n'))}</pre>`; }   /* HTML drops the first newline after <pre>; the extra one keeps Ftool's leading empty line */
function panelInfo(){ const i=ui.info; if(!i) return ''; let h=infoText(i);
  if(i.t==='n'&&RES&&RES.ok&&ui.res){ const n=nodeById(i.id); if(n) h+=jointEquilibrium(n); }
  return h; }
function renderSide(){ const fk=document.activeElement&&side.contains(document.activeElement)?document.activeElement.dataset.k:null;
  let h=''; if(ui.info) h=panelInfo(); else if(ui.res==='diag'&&ui.q==='S') h=panelSection(); else if(fbdOn()&&ui.panel!=='trf') h=panelFBD(); else if(ui.res&&ui.panel!=='trf') h=panelResults(); else if(ui.panel==='sup') h=panelSup(); else if(ui.panel==='hinge') h=panelHinge(); else if(ui.panel==='dc') h=panelDC(); else if(ui.panel==='trf') h=panelTrf(); else if(ui.panel==='train') h=panelTrain();
  else { h=listHead(ui.panel); if(ui.creating!==ui.panel&&ui.renaming!==ui.panel) h+=panelBody(ui.panel); }
  { const mn=$('.main'), wide=fbdOn()&&!ui.info; if(mn.classList.contains('wide')!==wide){ mn.classList.toggle('wide',wide); requestAnimationFrame(()=>{ resize(); fit(); }); } }   /* the equations need a wider panel; refit the view to the new canvas */
  side.innerHTML=h; side.classList.remove('off'); if(ui.res==='diag'&&ui.q==='S') updateSectionView(); else drawSectionView();
  if(fk){ const el=side.querySelector(`[data-k="${fk}"]`); if(el&&el.tagName==='INPUT'&&el.type!=='checkbox') el.focus(); }
  const ni=$('#newName')||$('#renIn'); if(ni){ ni.focus(); ni.select(); } }

side.addEventListener('change',e=>{ const el=e.target, P0=ui.panel;
  if(el.dataset.st!=null){ ui.newSecType=el.dataset.st; side.querySelectorAll('[data-st]').forEach(c=>c.checked=c.dataset.st===ui.newSecType); if($('#newName').value.trim()) createItem('sec',ui.newSecType); else $('#newName').focus(); return; }
  if(el.id==='newType'){ if($('#newName').value.trim()) createItem(P0,el.value); else $('#newName').focus(); return; } });
side.addEventListener('change',e=>{ const el=e.target, k=el.dataset.k; if(!k) return; const P=ui.panel;
  if(k==='cur'){ M.cur[P]=el.value||null; save(); renderAll(); return; }
  if(k.startsWith('tr.')){ trainEdit(k,el); return; }
  if(k.startsWith('sup.')){ const f=k.slice(4), s=M.cur.sup;
    if(['x','y','r'].includes(f)) s[f]=el.checked?+el.value:0; else if(f==='pr') s.pr=el.checked;
    else if(f==='ang'){ const v=pnum(el.value); if(v!=null) s.ang=v; } else if(f==='H'||f==='V'){ const th=s.ang*Math.PI/180; let H=Math.cos(th),V=Math.sin(th); const v=pnum(el.value); if(v==null) return; if(f==='H') H=v; else V=v; s.ang=Math.atan2(V,H)*180/Math.PI; }
    else { const v=pnum(el.value); if(v!=null) s[f]=fromD(el.dataset.cat,v); }
    save(); renderSide(); return; }
  if(k.startsWith('dc.')){ const d=M.cur.dc, f=k.slice(3); if(f==='rigid') d.flex=!el.checked; else if(f==='flex') d.flex=el.checked; else d[f]=el.checked; save(); renderSide(); return; }
  if(k.startsWith('t.')){ const f=k.slice(2); ui.trfPts=[]; if(el.type==='checkbox'){ ui.trf[f]=el.checked; if(f==='on') renderSide(); } else { const v=pnum(el.value); if(v!=null) ui.trf[f]=v; } return; }
  const cur=item(P,M.cur[P]); if(!cur) return;
  if(k.startsWith('prof.')){ profEdit(cur,k.slice(5),el); return; }
  if(k==='dir'){ commit(()=>{ cur.dir=el.value; }); return; }
  const v=pnum(el.value); if(v==null){ renderSide(); return; }
  commit(()=>{ const val=fromD(el.dataset.cat,v); if(k.startsWith('p.')) cur.p[k.slice(2)]=val; else if(k.startsWith('fail.')){ const s0=matStrength(cur)||{}; cur.fail={sy:s0.sy??0,st:s0.st??0,sc:s0.sc??0,[k.slice(5)]:Math.abs(val)}; delete cur.preset; } else cur[k]=val; });
});
side.addEventListener('input',e=>{ if(e.target.id==='fbdX'&&ui.fbd){ ui.fbd.x=+e.target.value; const sc=side.scrollTop; renderSide(); side.scrollTop=sc; draw(); const el=$('#fbdX'); if(el) el.focus(); } });
side.addEventListener('change',e=>{ if(e.target.id==='fbdO'){ ui.fbdO=e.target.value==='o'?'o':+e.target.value; renderSide(); draw(); } });
side.addEventListener('input',e=>{ if(e.target.id==='mohrY'||e.target.id==='conF') shearFlowOut(); });
side.addEventListener('input',e=>{ if(e.target.id==='cutX'&&ui.cut){ ui.cut.xi=+e.target.value; updateSectionView(); draw(); } });
side.addEventListener('keydown',e=>{ if(e.key==='Enter'){ if($('#newName')) { e.preventDefault(); act('new-ok'); } else if($('#renIn')){ e.preventDefault(); act('ren-ok'); } else if(e.target.dataset.k&&e.target.dataset.k.startsWith('t.')){ e.target.dispatchEvent(new Event('change',{bubbles:true})); act(e.ctrlKey?'t-back':'t-fwd'); } } if(e.key==='Escape'&&($('#newName')||$('#renIn'))) act('cancel'); });
side.addEventListener('click',e=>{ const b=e.target.closest('[data-act]'); if(!b||b.disabled) return; act(b.dataset.act); });
function needSel(t){ if(ui.sel.t!==t||!ui.sel.ids.size){ ui.msg=t==='m'?'Select one or more members first.':'Select one or more nodes first.'; renderTop(); return false; } return true; }
const MEMBER_LOAD={unif:'u',lin:'l',therm:'t',endm:'e'};
function act(a){ const P=ui.panel, [cmd,arg]=a.split(':'); ui.msg='';
  if(cmd==='cancel'){ ui.creating=null; ui.renaming=null; renderSide(); return; }
  if(cmd==='info-close'){ ui.info=null; renderSide(); return; }
  if(cmd==='fbd'){ ui.fbd=null; renderAll(); return; }
  if(cmd==='fbdside'&&ui.fbd){ ui.fbd.side=arg; renderAll(); return; }
  if(cmd==='fbdtc'&&ui.fbd){ ui.fbd.side=+arg; renderAll(); return; }
  if(cmd==='smohr'){ const r=cutRec(); if(!r) return; const s=sectionStress(r,ui.cut.xi*r.L), yv=pnum($('#mohrY')?.value), y=Math.max(-s.cLow,Math.min(s.cUp,fromD('sec',yv??0)));
    let tau=0; if(s.taus){ let best=s.taus[0]; s.taus.forEach(p=>{ if(Math.abs(p.yf-y)<Math.abs(best.yf-y)) best=p; }); tau=-Math.sign(s.V)*Math.abs(best.tau); } else if(s.As>0) tau=-s.V/s.As*(Math.abs(y)<1e-12?1:0);
    toolMohr({sx:s.sig(y),sy:0,txy:tau,th:0,note:`From member ${r.m.id} at x = ${fqu('len',s.x)}, fiber y = ${fqu('sec',y)}: σx = N/A − M·y/I along the member, σy = 0, τxy = −V·Q/(I·b) (x along the member from node ${r.m.i}, y toward the upper fibers).`}); return; }
  if(cmd==='scut'&&ui.cut){ ui.cut.xi=Math.min(1,Math.max(0,+arg)); renderAll(); return; }
  if(cmd==='smax'&&RES&&RES.ok){ const b=maxStress(arg), nm=arg==='t'?'tension':'compression';
    if(!b||(arg==='t'?b.v<=0:b.v>=0)){ ui.msg=`No fiber is in ${nm}.`; renderAll(); return; }
    ui.cut={mid:b.r.m.id,xi:b.x/b.r.L}; ui.info=null; ui.msg=`Largest ${nm}: ${fqu('stress',b.v)} at the ${b.fiber} fiber of member ${b.r.m.id}, x = ${fqu('len',b.x)}`; renderAll(); return; }
  if(cmd==='minfo'||cmd==='ninfo'){ ui.info={t:cmd==='minfo'?'m':'n',id:+arg}; renderSide(); return; }
  if(cmd==='l-new'){ ui.creating=P; ui.renaming=null; ui.copyFrom=null; renderSide(); return; }
  if(cmd==='l-copy'){ ui.creating=P; ui.renaming=null; ui.copyFrom=M.cur[P]; renderSide(); return; }
  if(cmd==='new-ok'){ createItem(P,P==='sec'?(ui.newSecType||'integral'):$('#newType')?.value); return; }
  if(cmd==='l-ren'){ ui.renaming=P; renderSide(); return; }
  if(cmd==='ren-ok'){ const name=$('#renIn').value.trim(), cur=item(P,M.cur[P]); if(!name||L_(P).some(x=>x.name===name&&x!==cur)){ ui.msg='Use a name different from the existing ones.'; renderTop(); return; } commit(()=>{ cur.name=name; ui.renaming=null; }); return; }
  if(cmd==='l-del'){ const id=M.cur[P]; commit(()=>{ M.lists[P]=L_(P).filter(x=>x.id!==id); unassign(P,id); M.cur[P]=L_(P)[0]?.id??null; }); return; }
  if(cmd==='l-con'){ commit(()=>{ const used=usedIds(P); M.lists[P]=L_(P).filter(x=>used.has(x.id)||x.id===M.cur[P]); }); return; }
  if(cmd==='hinge'){ M.cur.hinge=arg; save(); renderSide(); return; }
  if(cmd==='sec-or'){ const cur=item('sec',M.cur.sec); if(!cur) return; const c=orientOps(cur.type,cur.orient,cur)[+arg]; if(c==null) return; commit(()=>{ cur.orient=c; }); return; }
  if(cmd==='pnav'){ profNav(+arg); return; }
  if(cmd==='ttab'){ ui.trfPts=[]; ui.trf.tab=arg; renderSide(); return; }
  if(cmd==='t-fwd'||cmd==='t-back'){ transform(cmd==='t-back'); return; }
  if(cmd==='t-inv'){ if(!needSel('m')) return; commit(()=>selMembers().forEach(m=>{ [m.i,m.j]=[m.j,m.i]; [m.hi,m.hj]=[m.hj,m.hi]; })); return; }
  if(cmd==='s-free'){ if(!needSel('n')) return; commit(()=>selNodes().forEach(n=>n.sup=null)); return; }
  if(cmd==='a-sel'){ selectWithCurrent(P); return; }
  if(cmd==='a-all'){ commit(()=>M.members.forEach(m=>m[P]=M.cur[P])); return; }
  if(cmd==='a-app'||cmd==='a-un'){ applyCurrent(P,cmd==='a-un'); return; }
}
function usedIds(P){ const s=new Set(); if(P==='mat'||P==='sec') M.members.forEach(m=>s.add(m[P])); else if(P==='nodal') M.nodes.forEach(n=>s.add(n.load)); else M.members.forEach(m=>s.add(m.ld[MEMBER_LOAD[P]])); return s; }
function unassign(P,id){ if(P==='mat'||P==='sec') M.members.forEach(m=>{ if(m[P]===id) m[P]=null; }); else if(P==='nodal') M.nodes.forEach(n=>{ if(n.load===id) n.load=null; }); else M.members.forEach(m=>{ if(m.ld[MEMBER_LOAD[P]]===id) m.ld[MEMBER_LOAD[P]]=null; }); }
function applyCurrent(P,un){
  if(P==='sup'){ if(!needSel('n')) return; commit(()=>selNodes().forEach(n=>n.sup=un?null:JSON.parse(JSON.stringify(M.cur.sup)))); return; }
  if(P==='hinge'){ const h=M.cur.hinge;
    if(h==='node'||h==='nonode'){ if(!needSel('n')) return; commit(()=>selNodes().forEach(n=>n.hinge=un?false:h==='node')); return; }
    if(!needSel('m')) return; commit(()=>selMembers().forEach(m=>{ if(un){ m.hi=m.hj=false; } else { m.hi=h==='both'||h==='start'; m.hj=h==='both'||h==='end'; } })); return; }
  if(P==='dc'){ if(!needSel('m')) return; const d=M.cur.dc; commit(()=>selMembers().forEach(m=>{ m.rigid=!d.flex; m.axial=d.axial; m.shear=d.shear; })); return; }
  if(P==='nodal'){ if(!needSel('n')) return; commit(()=>selNodes().forEach(n=>n.load=un?null:M.cur.nodal)); return; }
  if(!needSel('m')) return;
  commit(()=>selMembers().forEach(m=>{ if(P==='mat'||P==='sec') m[P]=un?null:M.cur[P]; else m.ld[MEMBER_LOAD[P]]=un?null:M.cur[P]; }));
}
function selectWithCurrent(P){ let t='m', ids=[];
  if(P==='sup'){ t='n'; const s=JSON.stringify(M.cur.sup); ids=M.nodes.filter(n=>n.sup&&JSON.stringify(n.sup)===s).map(n=>n.id); }
  else if(P==='nodal'){ t='n'; ids=M.nodes.filter(n=>n.load&&n.load===M.cur.nodal).map(n=>n.id); }
  else if(P==='hinge'){ const h=M.cur.hinge; if(h==='node'||h==='nonode'){ t='n'; ids=M.nodes.filter(n=>!!n.hinge===(h==='node')).map(n=>n.id); } else ids=M.members.filter(m=>(m.hi===(h==='both'||h==='start'))&&(m.hj===(h==='both'||h==='end'))).map(m=>m.id); }
  else if(P==='dc'){ const d=M.cur.dc; ids=M.members.filter(m=>m.rigid===!d.flex&&(m.rigid||m.axial===d.axial&&m.shear===d.shear)).map(m=>m.id); }
  else if(P==='mat'||P==='sec') ids=M.members.filter(m=>m[P]&&m[P]===M.cur[P]).map(m=>m.id);
  else ids=M.members.filter(m=>m.ld[MEMBER_LOAD[P]]&&m.ld[MEMBER_LOAD[P]]===M.cur[P]).map(m=>m.id);
  ui.sel={t:ids.length?t:null,ids:new Set(ids)}; renderAll(); }

