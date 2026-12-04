
/* ================= Help menu: Getting Started walkthrough (Solidus; Ftool has no Help menu) =================
   A floating card, not a modal dialog: the program stays usable while it is open. Each step has a body text, a function that tells
   which control to press next (highlighted by an orange ring) and whether the step is done, and "Do it for me", which performs the
   step through the same model functions the panels use. TUTORIAL.md in the repository has the same steps with screenshots. */
const GUIDE_URL='https://github.com/gabrielcs-aero/Solidus/blob/main/TUTORIAL.md', ISSUES_URL='https://github.com/gabrielcs-aero/Solidus/issues';
const tour={on:false,k:0,timer:null,key:'',pos:null};
const tFix=(v,d)=>(+v).toFixed(d).replace(/^-(0\.?0*)$/,'$1');
const tBeam=()=>M.members[0]||null;
function tEnds(){ const m=tBeam(); if(!m) return []; const a=nodeById(m.i), b=nodeById(m.j); return a.x<b.x||(a.x===b.x&&a.y<b.y)?[a,b]:[b,a]; }
const tLen=()=>{ const m=tBeam(); if(!m) return 6; const a=nodeById(m.i), b=nodeById(m.j); return Math.hypot(b.x-a.x,b.y-a.y); };
const tLoad=()=>{ const m=tBeam(); return m&&item('unif',m.ld.u)||null; };
const tQ=()=>{ const u=tLoad(); return u&&u.qy<0?-u.qy:10; };
const tEI=()=>{ const m=tBeam(), mt=m&&item('mat',m.mat), sc=m&&item('sec',m.sec), c=sc?secCalc(sc):null; return {E:mt?mt.E:2.5e7,I:c&&c.I>0?c.I:.2*.5**3/12}; };
const tSel=(t,id)=>ui.sel.t===t&&ui.sel.ids.has(id);
const tPanel=p=>ui.panel!==p?['[data-panel="'+p+'"]',`Open the ${PANEL_T[p]} panel (toolbar button)`]:null;
/* next control of a list panel (Material, Section, Uniform Loading): New, label, Done */
function tList(p,label){ if(ui.creating!==p) return null; const n=$('#newName'); if(n&&!n.value.trim()) return ['#newName',`Type a label, e.g. ${label}`];
  if(p==='sec'&&ui.newSecType!=='rect') return ['[data-st="rect"]','Tick Rectangle (under Parameterized)'];
  if(p==='mat'&&$('#newType')?.value!=='concrete') return ['#newType','Pick Concrete Isotropic'];
  return ['[data-act="new-ok"]','Press Done']; }
function tSupOk(n,full){ const s=n&&n.sup; return !!s&&s.y===1&&(full?s.x===1:true)&&s.r!==1; }
const T_SUP_PIN={x:1,y:1,r:0,ang:0,pr:false,dx:0,dy:0,rz:0,kx:0,ky:0,kz:0};
function tResults(q){ if(!M.members.length) return; const b=$(`[data-q="${q}"]`); if(ui.res!=='diag'||ui.q!==q) b.click(); }

const TOUR=[
 {t:'Welcome',
  b:()=>`<p>This walkthrough builds a <b>simply supported beam</b> 6 m long under a uniform load of 10 kN/m, then reads its diagrams, its deflection and the value at a point, checking each result against the hand calculation.</p>
   <p>The control to use next is circled in orange. Do each step yourself, or press <b>Do it for me</b>. Next and Back move between steps at any time.</p>
   <p>Start from an empty model: press <b>New</b>. It opens in a new tab; your current model stays in its own tab.</p>`,
  tgt:()=>M.members.length?['#bNew','Press New']:null, done:()=>!M.members.length,
  doIt:()=>{ if(M.members.length) fileNew(); }},
 {t:'1. Draw the member',
  b:()=>`<p>Turn on <b>Grid</b> and <b>Snap</b> in the bar at the bottom (spacing X = Y = 1 m), choose <b>Insert member</b> in the left toolbar, then click at one grid point and at a second point 6 m to its right. The X and Y boxes at the bottom show the cursor position.</p>
   <p>Or press <b>K</b> (keyboard mode) and type the coordinates of the two ends: (0, 0) and (6, 0).</p><p class="tnote">Press Fit (F) if the beam is out of view.</p>`,
  tgt:()=>{ if(M.members.length) return null; if(!M.grid.on) return ['#gOn','Turn on the Grid']; if(!M.grid.snap) return ['#gSnap','Turn on Snap'];
    if(ui.tool!=='member'&&!ui.kbd) return ['[data-tool="member"]','Choose Insert member']; return [null,ui.pts&&ui.pts.length?'Click the second end, 6 m to the right':'Click the first end of the beam on the canvas']; },
  done:()=>M.members.length>0,
  doIt:()=>{ if(M.members.length) return; commit(()=>{ Object.assign(M.grid,{on:true,snap:true,dx:1,dy:1}); const a=addNode(0,0), b=addNode(6,0); addMember(a.id,b.id); }); setTool('select'); fit(); }},
 {t:'2. Material',
  b:()=>`<p>Open <b>Material Parameters</b> (first button of the attributes toolbar). Press <b>Create new</b>, type a label (Concrete) and pick <b>Concrete Isotropic</b> in the type list: the material is created.</p>
   <p>The panel shows E = 25000 MPa. Press <b>Apply current to all members</b> to give it to the beam.</p>`,
  tgt:()=>{ const m=tBeam(); if(!m) return [null,'Draw the member first (step 1)']; if(m.mat&&item('mat',m.mat)) return null; return tPanel('mat')||tList('mat','Concrete','Pick Concrete Isotropic in the list, then press Done')||(!M.cur.mat?['[data-act="l-new"]','Press Create new']:['[data-act="a-all"]','Press Apply current to all members']); },
  done:()=>!!tBeam()&&M.members.every(m=>item('mat',m.mat)),
  doIt:()=>{ if(!M.members.length) return; commit(()=>{ let mt=L_('mat').find(x=>x.type==='concrete'); if(!mt){ const t=MAT_TYPES.concrete; mt=newItem('mat',{name:'Concrete',type:'concrete',E:t[1],nu:t[2],alpha:t[3],gamma:t[4]}); }
    M.cur.mat=mt.id; M.members.forEach(m=>m.mat=mt.id); ui.panel='mat'; ui.creating=null; }); }},
 {t:'3. Cross-section',
  b:()=>`<p>Open <b>Section Properties</b>, press <b>Create new</b>, type a label (Beam 20x50) and tick <b>Rectangle</b> under Parameterized: the section is created.</p>
   <p>Type <b>d = 500</b> and <b>b = 200</b> (mm), pressing Enter after each: the panel computes A = 1.0e+05 mm² and I = b·d³/12 = 2.083e+09 mm⁴. Press <b>Apply current to all members</b>.</p>`,
  tgt:()=>{ const m=tBeam(); if(!m) return [null,'Draw the member first (step 1)']; const s=item('sec',m.sec); if(s&&secCalc(s).I>0) return null;
    const p=tPanel('sec')||tList('sec','Beam 20x50','Tick Rectangle, then press Done'); if(p) return p; const c=item('sec',M.cur.sec);
    if(!c) return ['[data-act="l-new"]','Press Create new'];
    if(c.type==='rect'&&!(c.p.d>0)) return ['#f_p.d','Type 500 in d and press Enter']; if(c.type==='rect'&&!(c.p.b>0)) return ['#f_p.b','Type 200 in b and press Enter'];
    if(!(secCalc(c).I>0)) return [null,'Fill in the section dimensions']; return ['[data-act="a-all"]','Press Apply current to all members']; },
  done:()=>!!tBeam()&&M.members.every(m=>{ const s=item('sec',m.sec); return s&&secCalc(s).I>0; }),
  doIt:()=>{ if(!M.members.length) return; commit(()=>{ let sc=L_('sec').find(x=>x.type==='rect'&&x.p.d>0&&x.p.b>0); if(!sc) sc=newItem('sec',{name:'Beam 20x50',type:'rect',orient:0,p:{d:.5,b:.2}});
    M.cur.sec=sc.id; M.members.forEach(m=>m.sec=sc.id); ui.panel='sec'; ui.creating=null; ui.newSecType=null; }); }},
 {t:'4. Supports',
  b:()=>`<p>Choose <b>Select</b> (left toolbar) and click the <b>left node</b>. Open <b>Support Conditions</b>, tick <b>Fix</b> for X and Y and <b>Free</b> for rotation, and press <b>Apply current support conditions to selected nodes</b>: a pinned support.</p>
   <p>Then click the <b>right node</b>, tick <b>Free</b> for X (Fix stays for Y) and apply again: a roller. The beam is now isostatic.</p>`,
  tgt:()=>{ const [a,b]=tEnds(); if(!a) return [null,'Draw the member first (step 1)']; const pin=tSupOk(a,true), rol=tSupOk(b,false); if(pin&&rol) return null;
    const n=pin?b:a, want=pin?{x:0,y:1}:{x:1,y:1}, side=pin?'right':'left';
    if(ui.res) return ['[data-tool="select"]','Choose Select to leave the results']; if(!tSel('n',n.id)) return ui.tool!=='select'?['[data-tool="select"]','Choose Select']:[null,`Click the ${side} node to select it`];
    const p=tPanel('sup'); if(p) return p; const s=M.cur.sup;
    if(s.x!==want.x) return [`[data-k="sup.x"][value="${want.x}"]`,`Tick ${want.x?'Fix':'Free'} for X`]; if(s.y!==1) return ['[data-k="sup.y"][value="1"]','Tick Fix for Y'];
    if(s.r===1) return ['[data-k="sup.r"][value="0"]','Tick Free for rotation']; return ['[data-act="a-app"]','Press Apply current support conditions to selected nodes']; },
  done:()=>{ const [a,b]=tEnds(); return !!a&&tSupOk(a,true)&&tSupOk(b,false); },
  doIt:()=>{ const [a,b]=tEnds(); if(!a) return; if(ui.res) exitResults(); commit(()=>{ a.sup={...T_SUP_PIN}; b.sup={...T_SUP_PIN,x:0}; M.cur.sup={...T_SUP_PIN,x:0}; ui.panel='sup'; }); clearSel(); ui.sel={t:'n',ids:new Set([b.id])}; renderAll(); }},
 {t:'5. Load',
  b:()=>`<p>Open <b>Uniform Loading</b>, press <b>Create new</b>, type a label (q) and press <b>Done</b>. Type <b>Qy = −10</b> kN/m and press Enter (negative: downward, in global axes).</p>
   <p>Click the <b>beam</b> to select it and press <b>Apply current to selected members</b>.</p>`,
  tgt:()=>{ const m=tBeam(); if(!m) return [null,'Draw the member first (step 1)']; const u=tLoad(); if(u&&u.qy<0) return null;
    if(ui.res) return ['[data-tool="select"]','Choose Select to leave the results']; const p=tPanel('unif')||tList('unif','q'); if(p) return p; const c=item('unif',M.cur.unif);
    if(!c) return ['[data-act="l-new"]','Press Create new']; if(!(c.qy<0)) return ['#f_qy','Type −10 in Qy and press Enter'];
    if(!tSel('m',m.id)) return ui.tool!=='select'?['[data-tool="select"]','Choose Select']:[null,'Click the beam to select it']; return ['[data-act="a-app"]','Press Apply current to selected members']; },
  done:()=>{ const u=tLoad(); return !!u&&u.qy<0; },
  doIt:()=>{ const m=tBeam(); if(!m) return; if(ui.res) exitResults(); commit(()=>{ let u=L_('unif').find(x=>x.qy<0&&x.qx===0); if(!u) u=newItem('unif',{name:'q',dir:'global',qx:0,qy:-10});
    M.cur.unif=u.id; M.members.forEach(r=>r.ld.u=u.id); ui.panel='unif'; ui.creating=null; }); ui.sel={t:'m',ids:new Set([m.id])}; renderAll(); }},
 {t:'6. Diagrams N, V, M',
  b:()=>{ const L=tLen(), q=tQ(); return `<p>Press <b>Axial Force</b>, <b>Shear Force</b> and <b>Bending Moment</b> (results toolbar, top right). The program analyzes the model and draws each diagram.</p>
   <p>Check them by hand: reactions R = qL/2 = ${tFix(q,1)}·${tFix(L,2)}/2 = <b>${tFix(q*L/2,1)} kN</b> each; N = 0; V goes linearly from +${tFix(q*L/2,1)} to −${tFix(q*L/2,1)} kN; M is a parabola with its maximum at mid-span, qL²/8 = ${tFix(q,1)}·${tFix(L,2)}²/8 = <b>${tFix(q*L*L/8,1)} kNm</b>.</p>
   <p class="tnote">Display &gt; Reactions draws the support reactions; the slider at the top right changes the diagram scale.</p>`; },
  tgt:()=>{ if(!M.members.length) return [null,'Build the beam first (steps 1 to 5)']; if(ui.res==='diag'&&ui.q==='M') return null; if(ui.res==='diag'&&ui.q==='N') return ['[data-q="V"]','Press Shear Force']; if(ui.res==='diag'&&ui.q==='V') return ['[data-q="M"]','Press Bending Moment']; return ['[data-q="N"]','Press Axial Force']; },
  done:()=>ui.res==='diag'&&ui.q==='M',
  doIt:()=>tResults('M')},
 {t:'7. Deformed shape',
  b:()=>{ const L=tLen(), q=tQ(), {E,I}=tEI(), v=5*q*L**4/(384*E*I); return `<p>Press <b>Deformed Configuration</b>. The shape is drawn magnified; the box beside the button (DY) writes the vertical displacement at the nodes, which is zero at both supports.</p>
   <p>Click the <b>middle of the beam</b>: the message line gives the displacement there. By hand, v = 5qL⁴/(384EI) = 5·${tFix(q,1)}·${tFix(L,2)}⁴/(384·${E.toExponential(3)}·${I.toExponential(4)}) = <b>${tFix(v*1e3,3)} mm</b> (kN and m; E·I from the material and the section).</p>`; },
  tgt:()=>{ if(!M.members.length) return [null,'Build the beam first (steps 1 to 5)']; if(!(ui.res==='diag'&&ui.q==='D')) return ['[data-q="D"]','Press Deformed Configuration']; if(!ui.pq) return [null,'Click the middle of the beam']; return ['#msg','Read the displacement in the message line']; },
  done:()=>ui.res==='diag'&&ui.q==='D'&&!!ui.pq,
  doIt:()=>{ const m=tBeam(); if(!m) return; tResults('D'); if(RES&&RES.ok&&RES.rm.get(m.id)){ pointQuery({m,t:.5}); renderTop(); draw(); } }},
 {t:'8. Value at a point',
  b:()=>{ const L=tLen(), q=tQ(), x=Math.min(2,L/2); return `<p>Back in <b>Bending Moment</b>, click the beam at <b>x = ${tFix(x,2)} m</b> from the left support (the X box at the bottom helps). The point is marked in red on the diagram and the message line writes the value, as Ftool does.</p>
   <p>By hand: M(x) = qx(L − x)/2 = ${tFix(q,1)}·${tFix(x,2)}·(${tFix(L,2)} − ${tFix(x,2)})/2 = <b>${tFix(q*x*(L-x)/2,1)} kNm</b>. Set Step (top bar) to 0.5 m to snap the queries to half metres.</p>`; },
  tgt:()=>{ if(!M.members.length) return [null,'Build the beam first (steps 1 to 5)']; if(!(ui.res==='diag'&&ui.q==='M')) return ['[data-q="M"]','Press Bending Moment']; if(!ui.pq) return [null,'Click the beam near x = 2 m']; return ['#msg','Read the value in the message line']; },
  done:()=>ui.res==='diag'&&ui.q==='M'&&!!ui.pq,
  doIt:()=>{ const m=tBeam(); if(!m) return; tResults('M'); const r=RES&&RES.ok&&RES.rm.get(m.id); if(!r) return; const [a]=tEnds(), x=Math.min(2,r.L/2), t=a.id===m.i?x/r.L:1-x/r.L; pointQuery({m,t}); renderTop(); draw(); }},
 {t:'Where to go next',
  b:()=>`<p>That is the whole cycle: geometry, attributes, loads, results. Save the model with <b>File &gt; Save</b> (Ftool .ftl format).</p>
   <p>Try next: right-click a member or node for its report; <b>Section Stresses</b> and <b>Free-Body Diagram</b> (last results buttons); the <b>Tools</b> menu, with the Mechanics of Solids calculators of FGA0154 and FGA0179.</p>
   <p>The <a href="${GUIDE_URL}" target="_blank" rel="noopener">full guide</a> has these steps with pictures and a section on every calculator.</p>`,
  tgt:()=>['[data-menu="tools"]','Open the Tools menu'], done:()=>false, doIt:null},
];

function tourEl(){ let c=$('#tour'); if(c) return c;
  c=document.createElement('div'); c.id='tour'; c.className='tour'; c.setAttribute('role','dialog'); c.setAttribute('aria-label','Getting Started'); document.body.appendChild(c);
  const hi=document.createElement('div'); hi.id='tourHi'; hi.className='tourhi'; hi.hidden=true; document.body.appendChild(hi);
  c.addEventListener('click',e=>{ const b=e.target.closest('[data-tour]'); if(!b) return; const a=b.dataset.tour;
    if(a==='x') tourClose(); else if(a==='back') tourGo(tour.k-1); else if(a==='next') tourGo(tour.k+1); else if(a==='do'){ TOUR[tour.k].doIt?.(); tourTick(true); } });
  c.addEventListener('pointerdown',e=>{ if(!e.target.closest('.tt')||e.target.closest('button')) return; const r=c.getBoundingClientRect(), ox=e.clientX-r.left, oy=e.clientY-r.top;
    const mv=ev=>{ tour.pos=[Math.max(0,Math.min(innerWidth-r.width,ev.clientX-ox)),Math.max(0,Math.min(innerHeight-40,ev.clientY-oy))]; c.style.left=tour.pos[0]+'px'; c.style.top=tour.pos[1]+'px'; };
    const up=()=>{ removeEventListener('pointermove',mv); removeEventListener('pointerup',up); }; addEventListener('pointermove',mv); addEventListener('pointerup',up); e.preventDefault(); });
  return c; }
function tourOpen(k){ tourEl(); tour.on=true; tour.pos=null; tourGo(k|0); clearInterval(tour.timer); tour.timer=setInterval(()=>tourTick(false),250); }
function tourClose(){ tour.on=false; clearInterval(tour.timer); const c=$('#tour'), hi=$('#tourHi'); if(c) c.hidden=true; if(hi) hi.hidden=true; }
function tourGo(k){ tour.k=Math.max(0,Math.min(TOUR.length-1,k)); tour.key=''; const c=tourEl(), s=TOUR[tour.k], last=tour.k===TOUR.length-1;
  c.innerHTML=`<div class="tt"><b>Getting Started${/^\d/.test(s.t)?` · step ${parseInt(s.t)} of ${TOUR.filter(x=>/^\d/.test(x.t)).length}`:''}</b><button class="x" data-tour="x" aria-label="Close the walkthrough">✕</button></div>
   <div class="bd"><h4>${s.t}</h4><div class="tbody"></div><p class="tnext" role="status"></p>
   <div class="btnrow"><button class="pb" data-tour="back" ${tour.k?'':'disabled'}>&lt; Back</button>${s.doIt?'<button class="pb" data-tour="do">Do it for me</button>':''}<button class="pb def" data-tour="${last?'x':'next'}">${last?'Finish':'Next &gt;'}</button></div>
   <p class="tlink"><a href="${GUIDE_URL}" target="_blank" rel="noopener">Full guide with pictures (TUTORIAL.md)</a></p></div>`;
  c.hidden=false; tourTick(true);
  if(tour.pos){ c.style.left=tour.pos[0]+'px'; c.style.top=tour.pos[1]+'px'; }
  else { const r=$('#stage').getBoundingClientRect(), h=c.offsetHeight; c.style.left=(r.left+10)+'px'; c.style.top=Math.max(4,r.bottom-h-10)+'px'; } }
/* every 250 ms: the body (its numbers follow the model), the next-control hint and the ring around that control */
function tourTick(force){ if(!tour.on) return; const c=$('#tour'), hi=$('#tourHi'), s=TOUR[tour.k]; if(!c||c.hidden) return;
  let done=false, tg=null; try{ done=s.done(); tg=done?null:s.tgt(); }catch(e){ tg=null; }
  const body=s.b(), key=body+'|'+done+'|'+(tg?tg.join('|'):'');
  if(force||key!==tour.key){ tour.key=key; c.querySelector('.tbody').innerHTML=body;
    c.querySelector('.tnext').innerHTML=done?'<span class="tok">✓ Done. Press Next.</span>':tg&&tg[1]?`➜ ${tg[1]}`:''; }
  const el=tg&&tg[0]?document.querySelector(tg[0]):null, r=el?el.getBoundingClientRect():null;
  if(!r||!r.width||el.closest('[hidden]')){ hi.hidden=true; return; }
  Object.assign(hi.style,{left:(r.left-4)+'px',top:(r.top-4)+'px',width:(r.width+8)+'px',height:(r.height+8)+'px'}); hi.hidden=false; }
addEventListener('resize',()=>{ if(tour.on&&!tour.pos) tourGo(tour.k); });
