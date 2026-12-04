/* ================= Menus ================= */
let openMenu=null;
// Menu tree mirrors Ftool 4.01: [label, action, shortcut, disabled, mark, children]
function menuItems(name){ const d=M.disp, o=M.opt, ck=(on)=>on?'chk':'';
  const sizes=(k,cur)=>['S','M','L'].map(s=>[{S:'Small',M:'Medium',L:'Large'}[s],`size:${k}:${s}`,'',false,cur===s?'chk':'']);
  const noRes=!ui.res||ui.res!=='diag'||ui.q==='S'||ui.q==='F'||!RES?.ok;
  if(name==='file') return [['About Solidus','about'],['Upgrade...',null,'',true],['Sign Convention','sign'],'-',
    ['New...','new','Ctrl+N'],['Open...','open','Ctrl+O'],['Save','save','Ctrl+S'],['Save as...','save'],'-',['Import Properties...','import'],'-',
    ['Export Line Results',null,'',false,'',[['Step Values...','lines:step','',noRes||!(M.step>0)],['Display Resolution...','lines:disp','',noRes]]],'-',
    ['Export Model Screen',null,'',false,'',[['Clipboard','clip','Ctrl+C'],['Print...','print','Ctrl+P'],...['CGM Metafile...','DGN...','DXF...','Enhanced Metafile (EMF)...','Encapsulated PostScript...','PDF...','PostScript...','SVG...','PNG Image...'].map(l=>{ const f={'DXF...':'dxf','SVG...':'svg','PDF...':'pdf','Encapsulated PostScript...':'eps','PostScript...':'ps','PNG Image...':'png'}[l]; return f?[l,'vexp:'+f]:[l,null,'',true]; })]],
    ['Totals','totals'],['Model View Limits','limits'],'-',['Exit',null,'',true]];
  if(name==='help') return [['Getting Started...','help:tour'],['User Guide (online)...','help:guide'],'-',['Report a Problem (online)...','help:issue']];   /* Solidus: Ftool 4.01 has no Help menu */
  if(name==='tools'){ const sub=(l,k)=>[l,null,'',false,null,k]; return [
    sub('Stress and Strain',[["Plane Stress and Mohr's Circle...",'tool:mohr'],['Stress Tensor (3D)...','tool:tensor'],['Strain Rosette...','tool:ros'],['Failure Criteria...','tool:fail']]),
    sub('Cross-Sections',[['Composite Section...','tool:comp'],['Unsymmetrical Bending...','tool:obl'],['Shear Center...','tool:sc']]),'-',
    ['Axial Deformation...','tool:axial'],
    sub('Deflection',[['Double Integration...','tool:defl'],['Singularity Functions...','tool:sing'],['Superposition...','tool:sup']]),
    sub('Energy Methods',[['Unit-Load Method and Strain Energy...','tool:ulm'],['Force Method...','tool:fm']]),
    sub('Buckling',[['Euler Buckling of Members...','tool:buck'],['Frame Buckling...','tool:fbuck'],['Second-Order Analysis (P-Delta)...','tool:pdelta']]),
    sub('Dynamics',[['Vibration Modes...','tool:vib']]),'-',
    ['Torsion...','tool:tors'],['Pressure Vessels...','tool:pv'],['Curved Beams...','tool:cb']]; }
  if(name==='options') return [['Analysis',null,'',false,'',[['Linear Elastic','noop','',true,'chk']]],'-',
    ['Support and Hinge Display Size',null,'',false,'',sizes('suphinge',o.sup)],['Load Display Size',null,'',false,'',sizes('load',o.load)],['Text Display Size',null,'',false,'',sizes('text',o.text)],'-',
    ['Add static load results to load-train envelope','opt:envStatic','',false,o.envStatic?'chk':''],'-',['Save analysis result neutral file',null,'',true],'-',
    ['Structure Type (Solidus)',null,'',false,'',[['Frame: members carry N, V and M','struct:frame','',false,o.truss?'':'chk'],['Truss: pinned joints, axial force only','struct:truss','',false,o.truss?'chk':'']]],'-',
    ['Units & Number Formatting...','units']];
  return [['White Background','bg:white','',false,d.bg==='white'?'chk':''],['Gray Background','bg:gray','',false,d.bg==='gray'?'chk':''],['Black Background','bg:black','',false,d.bg==='black'?'chk':''],['Black Foreground','bg:mono','',false,d.bg==='mono'?'chk':''],'-',
    ...[['Dimension Lines','dims'],['Member Orientation','orient'],['Supports','sups'],'-',['Loading while Editing','loadEdit'],['Loading with Results','loadRes'],['Load/Spring Values','loadVal'],'-',['Result Values','resVal'],'-',['Step Lines','stepLines'],['Step Values','stepVal'],'-',['Transversal Values','transv'],['Bending Moment Sign','mSign'],'-',['Reactions','reac'],['Reaction Values','reacVal'],'-',['Node Numbers','nodeNum'],['Member Numbers','memNum']]
      .map(x=>x==='-'?'-':[x[0],'disp:'+x[1],'',false,ck(d[x[1]])])]; }
let menuData=null;
const menuHTML=items=>items.map((x,i)=>{ if(x==='-') return '<hr>'; const [l,a,kb,dis,cls,kids]=x; return `<button role="menuitem" data-mact="${a||''}" ${kids?`data-kids="${i}" aria-haspopup="true"`:''} ${(!a&&!kids)||dis?'disabled':''}><span class="${cls||''}"></span><span>${l}</span><span>${kids?'▸':(kb||'')}</span></button>`; }).join('');
function place(m,x,y){ m.style.left=x+'px'; m.style.top=y+'px'; m.hidden=false; const r=m.getBoundingClientRect(); if(r.bottom>innerHeight) m.style.top=Math.max(0,innerHeight-r.height)+'px'; if(r.right>innerWidth) m.style.left=Math.max(0,innerWidth-r.width)+'px'; }
function showMenu(btn){ const name=btn.dataset.menu, m=$('#menu'); menuData=menuItems(name); m.innerHTML=menuHTML(menuData); $('#menu2').hidden=true;
  const r=btn.getBoundingClientRect(); place(m,r.left,r.bottom); $$('.menubar>button').forEach(b=>b.setAttribute('aria-expanded',b===btn)); openMenu=name; }
function showSub(b){ const kids=menuData[+b.dataset.kids][5], m2=$('#menu2'); m2.innerHTML=menuHTML(kids); const r=b.getBoundingClientRect(); place(m2,r.right-2,r.top-3); }
function closeMenu(){ $('#menu').hidden=true; $('#menu2').hidden=true; openMenu=null; $$('.menubar>button').forEach(b=>b.setAttribute('aria-expanded','false')); }
$$('.menubar>button').forEach(b=>{ b.onclick=e=>{ e.stopPropagation(); openMenu===b.dataset.menu?closeMenu():showMenu(b); }; b.onmouseenter=()=>{ if(openMenu&&openMenu!==b.dataset.menu) showMenu(b); }; });
$('#menu').addEventListener('mouseover',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.kids!=null) showSub(b); else $('#menu2').hidden=true; });
document.addEventListener('pointerdown',e=>{ if(!e.target.closest('.menu')&&!e.target.closest('.menubar')) closeMenu(); });
function menuClick(e){ const b=e.target.closest('[data-mact]'); if(!b||b.disabled) return; if(b.dataset.kids!=null){ showSub(b); return; } const [a,p,q]=b.dataset.mact.split(':'); if(!a) return; closeMenu();
  if(a==='disp'){ M.disp[p]=!M.disp[p]; save(); renderTop(); draw(); }
  else if(a==='opt'){ M.opt[p]=!M.opt[p]; save(); }
  else if(a==='bg'){ M.disp.bg=p; save(); draw(); }
  else if(a==='size'){ if(p==='suphinge'){ M.opt.sup=q; M.opt.hinge=q; } else M.opt[p]=q; save(); draw(); }
  else if(a==='import') fileImport(); else if(a==='print') printModel();
  else if(a==='struct'){ commit(()=>{ M.opt.truss=p==='truss'; }); ui.msg=M.opt.truss?'Truss analysis: every joint is pinned and members carry axial force only. Apply loads at the nodes.':'Frame analysis.'; renderTop(); }
  else if(a==='help'){ if(p==='tour') tourOpen(0); else window.open(p==='guide'?GUIDE_URL:ISSUES_URL,'_blank','noopener'); }
  else if(a==='tool') ({mohr:()=>toolMohr(),tensor:toolTensor,ros:toolRosette,fail:toolFailure,comp:toolComposite,obl:toolOblique,sc:toolShearCenter,axial:toolAxial,defl:toolDeflection,sing:toolSingular,sup:toolSuperpose,ulm:toolUnitLoad,fm:toolForceMethod,tors:toolTorsion,pv:toolVessel,cb:toolCurved,buck:toolBuckling,fbuck:toolFrameBuckling,pdelta:toolPDelta,vib:toolVibration})[p]?.();
  else if(a==='units') dlgUnits(); else if(a==='sign') dlgSign(); else if(a==='about') dlgAbout(); else if(a==='totals') dlgTotals(); else if(a==='limits') dlgLimits();
  else if(a==='new') fileNew(); else if(a==='open') fileOpen(); else if(a==='save') fileSave(); else if(a==='clip') exportClip(); else if(a==='vexp'){ if(p==='png') savePNG($('#cv'),(fileName||'model')+'.png'); else exportVector(p); } else if(a==='lines') exportLines(p); }
$('#menu').addEventListener('click',menuClick); $('#menu2').addEventListener('click',menuClick);

