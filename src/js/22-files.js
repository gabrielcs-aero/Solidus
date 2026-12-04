/* ================= Dialogs & files ================= */
function dlg(title,body,onMount){ $('.dlg').classList.remove('wide'); $('#dlgT').textContent=title; { const o=$('#dlgB'), n=o.cloneNode(false); o.replaceWith(n); }   /* a fresh element: listeners of the previous dialog go away */ $('#dlgB').innerHTML=body; $('#ov').hidden=false; if(onMount) onMount($('#dlgB')); const f=$('#dlgB').querySelector('input,select,textarea,button'); if(f) f.focus(); }
function closeDlg(){ $('#ov').hidden=true; }
$('#ov').addEventListener('click',e=>{ if(e.target===$('#ov')||e.target.closest('[data-close]')) closeDlg(); });
// Credits, laid out like Ftool's: name, version, credits, link, date, disclaimer; Close and a language button.
const ABOUT_TXT={en:{lang:'Portuguese',sub:'Open-source, browser-based edition',cred:'An independent, open-source program that follows the interface and workflow of Ftool (PUC-Rio), extended with Mechanics of Solids content for UnB (FGA0154, FGA0179).\n\nDeveloped by: gabrielcs-aero, with Claude (Anthropic)\n\nMIT License. Runs offline in any modern browser, with nothing to install.',
  disc:'Disclaimer: Solidus is not affiliated with or endorsed by Ftool, Tecgraf/PUC-Rio or Marlin. Neither the authors nor any related institution are responsible for any use or misuse of the program and its results. The user is responsible for all conclusions made while using the program. There is no warranty and no guarantee.'},
 pt:{lang:'English',sub:'Edição de código aberto, no navegador',cred:'Um programa independente e de código aberto que segue a interface e o fluxo de trabalho do Ftool (PUC-Rio), ampliado com o conteúdo de Mecânica dos Sólidos da UnB (FGA0154, FGA0179).\n\nDesenvolvido por: gabrielcs-aero, com Claude (Anthropic)\n\nLicença MIT. Funciona offline em qualquer navegador moderno, sem instalar nada.',
  disc:'Aviso: o Solidus não tem vínculo com o Ftool, o Tecgraf/PUC-Rio ou a Marlin, nem é endossado por eles. Nem os autores nem qualquer instituição relacionada são responsáveis por qualquer uso ou mau uso do programa e de seus resultados. O usuário é responsável por todas as conclusões tiradas com o programa. Não há garantia de nenhum tipo.'}};
const APP_VERSION='0.3', APP_DATE='November 2026';
function dlgAbout(){ let lg='en'; const body=()=>{ const t=ABOUT_TXT[lg]; return `<p class="ctr" style="font-size:15px;font-weight:700">Solidus - Two-Dimensional Frame Analysis Tool</p><p class="ctr">Version ${APP_VERSION}<br>${t.sub}</p>
   <p class="ctr" style="white-space:pre-line;max-width:470px">${t.cred}</p><p class="ctr" style="color:var(--muted)">${APP_DATE}</p><p style="margin:0;max-width:520px;font-size:11.5px">${t.disc}</p>
   <div class="btnrow" style="gap:120px"><button class="pb def" data-close>Close</button><button class="pb" id="abLang">${t.lang}</button></div>`; };
  const mount=b=>{ b.querySelector('#abLang').onclick=()=>{ lg=lg==='en'?'pt':'en'; b.innerHTML=body(); mount(b); }; };
  dlg('Credits',body(),mount); }
// Ftool shows a plain message with the two counts; the determinacy line is Solidus's addition.
function dlgTotals(){ const c=M.members.length?classify(M,analyze(M)):null;
  dlg('Message',`<p style="margin:0">Number of Nodes: ${M.nodes.length}<br>Number of Members: ${M.members.length}</p>
  ${c?`<p style="margin:0;color:var(--muted);max-width:360px">${c.cls}: ${c.formula}</p>`:''}<div class="btnrow"><button class="pb def" data-close>OK</button></div>`); }
// Ftool: "Window limits input", the limits of the visible drawing area, editable.
function dlgLimits(){ const [x0,y1]=toW(0,0), [x1,y0]=toW(W,H), v={x0,x1,y0,y1};
  const f=(l,k)=>`<label>${l}</label><input data-lim="${k}" value="${fq('len',v[k])}"><span>${U('len')}</span>`;
  dlg('Window limits input',`<fieldset class="fs"><legend>Enter with visualization window limits:</legend><div class="kd-g" style="display:grid;grid-template-columns:auto 84px auto;gap:6px 4px;align-items:center">${f('X minimum:','x0')}${f('X maximum:','x1')}${f('Y minimum:','y0')}${f('Y maximum:','y1')}</div></fieldset>
   <div class="btnrow"><button class="pb def" id="limOk">OK</button><button class="pb" data-close>Cancel</button></div>`,b=>{ b.querySelectorAll('input').forEach(i=>{ i.style.cssText='height:21px;border:1px solid var(--chrome-line);text-align:right;padding:0 4px;width:84px'; });
    b.querySelector('#limOk').onclick=()=>{ const g=k=>fromD('len',pnum(b.querySelector(`[data-lim="${k}"]`).value)); const a=g('x0'),c=g('x1'),d=g('y0'),e=g('y1');
      if(!(c>a)||!(e>d)){ ui.msg='The maximum must be larger than the minimum.'; renderTop(); return; }
      view.s=Math.min(W/(c-a),H/(e-d)); view.ox=W/2-(a+c)/2*view.s; view.oy=H/2+(d+e)/2*view.s; closeDlg(); draw(); }; }); }
// Ftool's "Internal Force Sign and Diagram Display Conventions" dialog, with sketches drawn for this app.
function signSketch(kind){ const bar=`<path d="M4 9h94M142 9h94" stroke="#808080" stroke-width="7"/><path d="M4 15h94M142 15h94" stroke="#E00000" stroke-width="1.6"/><path d="M120 4v12" stroke="#808080" stroke-width="5"/><path d="M117 17h6" stroke="#E00000" stroke-width="1.6"/>`;
  const g={M:['↺','↻','↺','↻'],V:['↓','↑','↓','↑'],N:['→','←','→','←']}[kind];
  return `<svg class="sk" viewBox="0 0 240 22" width="380" height="30" aria-hidden="true">${bar}${g.map((c,i)=>`<text x="${[103,112,128,137][i]}" y="13" font-size="${kind==='M'?9:10}" font-weight="700" text-anchor="middle" fill="#00008B" font-family="Arial">${c}</text>`).join('')}</svg>`; }
function dlgSign(){ const o={m:M.opt.mPos,il:M.opt.ilPos};
  const frame=`<svg class="sk" viewBox="0 0 220 122" width="216" height="120" aria-hidden="true"><g stroke="#808080" stroke-width="4" fill="none" stroke-linecap="square"><path d="M14 118V62H206V118M110 118V12M14 62L110 12 206 62"/></g>
   <g stroke="#E00000" stroke-width="1.6" fill="none"><path d="M20 118V68H104M116 118V68H200M212 118V64M22 58L104 15.5M116 20.5L198 63"/></g></svg>`;
  dlg('Internal Force Sign and Diagram Display Conventions',`<p class="ctr" style="font-size:15px;font-weight:700">Conventions for Internal Force Sign and Diagram Display</p>${frame}<p class="ctr"><b>Member bottom side</b></p>
   ${signSketch('M')}<p class="ctr"><b>Positive bending moment</b></p>
   <label class="ck" style="justify-content:center"><input type="checkbox" data-sg="m" value="tension" ${o.m==='tension'?'checked':''}> Plot diagram values on the tension side of member</label>
   <label class="ck" style="justify-content:center"><input type="checkbox" data-sg="m" value="compression" ${o.m!=='tension'?'checked':''}> Plot diagram values on the compression side of member</label>
   ${signSketch('V')}<p class="ctr"><b>Positive shear force</b><br><b>Positive diagram values are plotted on the top side of member</b></p>
   ${signSketch('N')}<p class="ctr"><b>Positive axial force</b><br><b>Positive diagram values are plotted on the top side of member</b></p>
   <hr style="width:100%;border:0;border-top:1px solid var(--chrome-dark)"><p class="ctr"><b>Influence line display</b></p>
   <label class="ck"><input type="checkbox" data-sg="il" value="lower" ${o.il==='lower'?'checked':''}> Plot positive influence line values on the bottom side of member</label>
   <label class="ck"><input type="checkbox" data-sg="il" value="diagram" ${o.il!=='lower'?'checked':''}> Influence line plot convention follows internal force diagram convention</label>
   <div class="btnrow" style="gap:60px"><button class="pb" id="sgApply" disabled>Apply</button><button class="pb" id="sgAcc" disabled>Accept</button><button class="pb def" data-close>Close</button></div>`,b=>{
    const dirty=()=>{ const d=o.m!==M.opt.mPos||o.il!==M.opt.ilPos; b.querySelector('#sgApply').disabled=!d; b.querySelector('#sgAcc').disabled=!d; };
    b.querySelectorAll('[data-sg]').forEach(c=>c.onchange=()=>{ o[c.dataset.sg]=c.value; b.querySelectorAll(`[data-sg="${c.dataset.sg}"]`).forEach(x=>x.checked=x.value===c.value); dirty(); });
    const apply=()=>{ M.opt.mPos=o.m; M.opt.ilPos=o.il; save(); draw(); dirty(); };
    b.querySelector('#sgApply').onclick=apply; b.querySelector('#sgAcc').onclick=()=>{ apply(); closeDlg(); }; }); }
// Same layout as Ftool: SI / kN-m / US buttons, then one frame per group with a unit box and a Format box on each row.
// Ftool's US button changes nothing in version 4.01; it is kept for the same layout.
function dlgUnits(){ const fmtOpts=k=>FMTS.map(([f,d],i)=>`<option value="${i}" ${M.units[k].f===f&&M.units[k].d===d?'selected':''}>${fmtName(f,d)}</option>`).join('');
  const row=k=>{ const fixed=k==='ilF'||k==='ilM', cur=k==='ilM'?M.units.len.u:M.units[k].u;
    return `<label for="uk_${k}">${UC[k][0]}:</label><select id="uk_${k}" data-uk="${k}" ${fixed?'disabled':''}>${Object.keys(UC[k][1]).map(u=>`<option value="${u}" ${u===cur?'selected':''}>${esc(uName(u))}</option>`).join('')}</select>
      <label for="uf_${k}">Format:</label><select id="uf_${k}" data-uf="${k}">${fmtOpts(k)}</select>`; };
  dlg('Units & Number Formatting',`<div class="ugrid-top"><button class="pb" id="uSI">SI</button><button class="pb" id="uKNM">kN-m</button><button class="pb" id="uUS">US</button></div>
   ${UC_GROUPS.map(g=>`<fieldset class="ufs">${g.map(row).join('')}</fieldset>`).join('')}
   <div class="btnrow" style="gap:60px"><button class="pb def" id="uOk">OK</button><button class="pb" data-close>Cancel</button></div>`,b=>{
    const fill=u=>{ for(const k in u){ const s=b.querySelector(`[data-uk="${k}"]`); if(!s) continue; if(k!=='ilM'&&k!=='ilF') s.value=u[k].u; b.querySelector(`[data-uf="${k}"]`).value=FMTS.findIndex(([f,d])=>f===u[k].f&&d===u[k].d); } };
    b.querySelector('#uSI').onclick=()=>fill(defUnits('SI')); b.querySelector('#uKNM').onclick=()=>fill(defUnits('kNm')); b.querySelector('#uUS').onclick=()=>{};
    b.querySelector('[data-uk="len"]').onchange=e=>{ b.querySelector('[data-uk="ilM"]').value=e.target.value; };
    b.querySelector('#uOk').onclick=()=>{ b.querySelectorAll('[data-uk]').forEach(s=>{ const k=s.dataset.uk, [f,d]=FMTS[+b.querySelector(`[data-uf="${k}"]`).value]||['f',2]; M.units[k]={u:s.value,f,d}; }); ui.scaleVal={}; save(); closeDlg(); renderAll(); }; }); }
/* New: a new tab (or the current one if it is an empty untitled model), keeping units, display options and grid */
function fileNew(){ const keep={units:M.units,disp:M.disp,opt:M.opt,grid:M.grid}, m=newModel(); Object.assign(m,JSON.parse(JSON.stringify(keep))); ui.panel='mat'; ui.tool='select'; tabOpenNew(m); ui.msg='New model.'; renderAll(); }
function fileOpen(){ dlg('Open',`<p style="margin:0">Open an Ftool model (.ftl) or a Solidus model (.json), or paste its text below.</p><textarea id="opTxt" spellcheck="false" aria-label="Model text"></textarea>
  <div class="btnrow"><button class="pb" id="opFile">Choose file...</button><button class="pb def" id="opLoad">Open</button><button class="pb" data-close>Cancel</button></div><p id="opMsg" style="margin:0;color:var(--msg)"></p>`,b=>{ b.querySelector('#opFile').onclick=()=>$('#fOpen').click(); b.querySelector('#opLoad').onclick=()=>loadText(b.querySelector('#opTxt').value); }); }
$('#fOpen').onchange=e=>{ const f=e.target.files[0]; if(!f) return; const mode=e.target.dataset.mode; e.target.dataset.mode=''; if(mode!=='import') tabs.openName=f.name.replace(/(\.ftl)?\.(ftl|json|txt)$/i,''); const r=new FileReader(); r.onload=()=>mode==='import'?importProps(r.result):loadText(r.result); r.readAsText(f,'latin1'); e.target.value=''; };
/* Ftool .ftl reader (format version 401, decoded from real files). Lists, sections, materials, dimension lines,
   supports and member attributes are read; anything not understood is reported instead of guessed silently. */
const FTL_SEC={0:'integral',1:'rect',2:'I',3:'angle',4:'T',5:'C',6:'Z',7:'circle',8:'ring',9:'dangle',10:'girder',11:'box',12:'welded',13:'ewelded',14:'gerdau',15:'aisc',16:'mills',17:'vallourec'};
const FTL_MAT={0:'generic',1:'steel',2:'concrete',3:'aluminium'};
/* Units in .ftl (lines 10-13), decoded in session 3. A unit code is a base code for the quantity plus flags:
   force N 0x4000, tf 0x8000; length cm 0x10000, mm 0x20000; angle deg 0x40000.
   Line 10: len disp rot force moment dist E gamma (temp) (alpha); line 11: sec area inertia spring rspring (?) (?).
   Formats (lines 12-13): code = 2·digits, +1 for exponential. Line 12: len disp rot force ilF moment ilM dist E gamma; line 13: alpha temp sec area inertia spring rspring (?) (?) (?). */
const FTL_U10=['len','disp','rot','force','moment','dist','E','gamma',null,null], FTL_U11=['sec','area','inertia','spring','rspring',null,null];
const FTL_F12=['len','disp','rot','force','ilF','moment','ilM','dist','E','gamma'], FTL_F13=['alpha','temp','sec','area','inertia','spring','rspring',null,null,null];
const FTL_BASE={len:3,disp:3,sec:3,area:9,inertia:17,rot:4,force:33,moment:65,dist:129,E:513,gamma:1025,spring:4097,rspring:8193};
const FTL_DEF={u10:[3,131075,4,33,65,129,147969,1025,2049,257],u11:[131075,131081,131089,4097,8193,65545,131075],f12:[4,7,7,2,8,2,8,4,0,2],f13:[12,0,0,9,9,7,7,4,2,6]};
const FTL_LEN=['m','cm','mm'], FTL_FORCE=['kN','N','tf'];
const FTL_ENAME={'kN,m':'kN/m²','N,m':'Pa','tf,m':'tf/m²','kN,cm':'kN/cm²','N,cm':'N/cm²','tf,cm':'tf/cm²','kN,mm':'GPa','N,mm':'MPa','tf,mm':'tf/mm²'};
function ftlUnitName(cat,code){ const L=FTL_LEN[(code>>16)&3]||'m', F=FTL_FORCE[(code>>14)&3]||'kN', A=(code>>18)&1?'deg':'rad';
  switch(cat){ case 'len': case 'disp': case 'sec': return L; case 'area': return L+'²'; case 'inertia': return L+'⁴'; case 'rot': return A; case 'force': return F;
    case 'moment': return F+L; case 'dist': case 'spring': return F+'/'+L; case 'E': return FTL_ENAME[F+','+L]; case 'gamma': return `${F}/${L}³`; case 'rspring': return `${F}${L}/${A}`; } return null; }
function ftlUnitCode(cat,u){ const b=FTL_BASE[cat]; let L=0,F=0,A=0;
  if(['len','disp','sec','area','inertia'].includes(cat)) L=FTL_LEN.indexOf(u.replace(/[²⁴]/,''));
  else if(cat==='rot') A=u==='deg'?1:0;
  else if(cat==='E'){ const k=Object.entries(FTL_ENAME).find(([,v])=>v===u); if(k){ const [f,l]=k[0].split(','); F=FTL_FORCE.indexOf(f); L=FTL_LEN.indexOf(l); } }
  else { const f=/^(kN|N|tf)/.exec(u); F=f?FTL_FORCE.indexOf(f[1]):0; const l=/(?:^(?:kN|N|tf)|\/)(mm|cm|m)/.exec(u); L=l?FTL_LEN.indexOf(l[1]):0; if(/deg$/.test(u)) A=1; }
  return b+(Math.max(0,F)<<14)+(Math.max(0,L)<<16)+(A<<18); }
const ftlFmt=(f,d)=>2*d+(f==='e'?1:0), ftlFmtDec=c=>[c%2?'e':'f',Math.min(6,c>>1)];
/* Ftool .ftl reader (format version 401, decoded from real files and from files saved by Ftool in session 3; see DEVNOTES.md). */
function parseFtl(txt){
  const L=txt.split(/\r?\n/), warn=[]; let i=0;
  const tk=s=>{ const out=[], re=/'([^']*)'|(\S+)/g; let m; while((m=re.exec(s||''))) out.push(m[1]!=null?{q:m[1]}:m[2]); return out; };
  const nums=s=>tk(s).filter(t=>typeof t==='string').map(Number), name=s=>(tk(s).find(t=>typeof t!=='string')||{q:'?'}).q, int=()=>parseInt(L[i++],10);
  if(!/^\s*\d+\s+\d+/.test(L[0])) throw new Error('not ftl');
  if(!/^\s*401\b/.test(L[0])) warn.push(`This file uses format ${L[0].trim().split(/\s+/)[0]}; Solidus was built for format 401 (Ftool 4.x).`);
  const Md=newModel(); Md.units=defUnits('SI');
  const g=nums(L[6]); if(g[0]>0&&g[1]>0){ Md.grid.dx=g[0]; Md.grid.dy=g[1]; }
  Md.ftl9=(L[8]||'0 0').trim();   /* line 9: '0 0' in files without load trains, '1 0' seen with them (meaning unknown, kept as read) */
  // line 8: the 15 Display menu flags, all confirmed against Ftool
  const df=nums(L[7]); if(df.length>=15) ['dims','orient','sups','loadRes','loadEdit','loadVal','resVal','stepLines','stepVal','transv','reac','reacVal','mSign','nodeNum','memNum'].forEach((k,j)=>{ Md.disp[k]=df[j]===1; });
  // lines 10-13: units and number formats; line 16: support/hinge, load and text display sizes
  const setU=(slots,v)=>slots.forEach((c,j)=>{ if(!c||v[j]==null) return; const u=ftlUnitName(c,v[j]); if(u&&UC[c][1][u]!=null) Md.units[c].u=u; });
  const setF=(slots,v)=>slots.forEach((c,j)=>{ if(!c||v[j]==null||!isFinite(v[j])) return; const [f,d]=ftlFmtDec(v[j]); Md.units[c].f=f; Md.units[c].d=d; });
  setU(FTL_U10,nums(L[9])); setU(FTL_U11,nums(L[10])); setF(FTL_F12,nums(L[11])); setF(FTL_F13,nums(L[12]));
  const sz=nums(L[15]); if(sz.length>=3){ const S=['S','M','L']; Md.opt.sup=Md.opt.hinge=S[sz[0]]||'M'; Md.opt.load=S[sz[1]]||'M'; Md.opt.text=S[sz[2]]||'S'; }
  i=16; const nCases=int(); i+=nCases; i++;                                     // load cases, then one reserved line
  const lst=(k,fn)=>{ const n=int(); for(let c=0;c<n;c++){ const s=L[i++]; Md.lists[k].push({id:'i'+(Md.next.i++),name:name(s),...fn(nums(s),s)}); } };
  lst('nodal',v=>({fx:v[0]||0,fy:v[1]||0,mz:v[2]||0}));
  lst('endm',v=>({ma:v[0]||0,mb:v[1]||0}));
  lst('unif',v=>({dir:v[0]?'local':'global',qx:v[1]||0,qy:v[2]||0}));
  lst('lin',v=>({dir:v[0]?'local':'global',pxi:v[1]||0,pyi:v[2]||0,pxj:v[3]||0,pyj:v[4]||0}));
  lst('therm',v=>({tt:v[0]||0,tb:v[1]||0}));
  const nMat=int(); for(let c=0;c<nMat;c++){ const h=tk(L[i++]), v=nums(L[i++]); Md.lists.mat.push({id:'i'+(Md.next.i++),name:h[0].q,type:FTL_MAT[+h[1]]||'generic',E:v[0],nu:v[1],gamma:v[2],alpha:v[3]}); }
  /* Section: 'name' type orientation / parameters in Ftool's order (SEC_TYPES[t].ftl or .p). Integral: A As I (unknown, kept) d ȳ. */
  const nSec=int(); for(let c=0;c<nSec;c++){ const h=tk(L[i++]), v=nums(L[i++]), nm=h[0].q; let t=FTL_SEC[+h[1]], p;
    if(!t){ warn.push(`Section "${nm}" uses a type Solidus cannot read yet; it was replaced by a rectangle.`); t='rect'; p={d:.1,b:.1}; }
    else if(t==='integral') p={A:v[0]||0,As:v[1]||0,I:v[2]||0,x4:v[3]||0,d:v[4]||0,yb:v[5]||0};
    else if(PROF_DEF[t]) p=profFromFtl(t,v);
    else p=Object.fromEntries((SEC_TYPES[t].ftl||SEC_TYPES[t].p).map((k,j)=>[k,v[j]||0]));
    Md.lists.sec.push({id:'i'+(Md.next.i++),name:nm,type:t,orient:+h[2]||0,p}); }
  /* Load trains (decoded in session 4): 'name' / impact / "nConc " + "x  P" lines / "nDist " + "xa  xb  q' q" lines / exterior / interior / length / car mode / one more integer (kept) */
  const nTrain=int(); for(let c=0;c<nTrain;c++){ const nm=name(L[i++]), impact=+L[i++], conc=[], dist=[]; const nc=int(); for(let k=0;k<nc;k++){ const v=nums(L[i++]); conc.push([v[0],v[1]]); }
    const ndl=int(); for(let k=0;k<ndl;k++){ const v=nums(L[i++]); dist.push([v[0],v[1],v[3],v[2]]); }
    const ext=+L[i++], inn=+L[i++], len=+L[i++], full=int()===1, x8=int();
    Md.lists.train.push({id:'i'+(Md.next.i++),name:nm,impact,len,conc,dist,full,ext,int:inn,x8:isFinite(x8)?x8:1}); }
  Md.cur.train=Md.lists.train[0]?.id??null;
  const nDim=int(); for(let c=0;c<nDim;c++){ const v=nums(L[i++]); const d={id:Md.next.d++,ax:v[0],ay:v[1],bx:v[2],by:v[3],off:0}; const n=dimN(d); d.off=(v[4]-v[0])*n[0]+(v[5]-v[1])*n[1]; Md.dims.push(d); }
  const byId=(k,ix)=>ix>0?Md.lists[k][ix-1]?.id??null:null;
  const tol=1e-9, nodeAt=(x,y)=>Md.nodes.find(n=>Math.hypot(n.x-x,n.y-y)<tol)||(()=>{ const n={id:Md.next.n++,x,y,sup:null,hinge:false,load:null}; Md.nodes.push(n); return n; })();
  /* Topology: a sequence of Euler operations on Ftool's half-edge structure (decoded in session 3):
     first a node record for the starting vertex (its id is field 4 of line 4, its coordinates are line 5); then entities separated by "1" lines, ended by " 0".
     Type 2, make edge + vertex: "2 1 f f v1 v2 v2 vnew start 1 edge", new-vertex x y, 0, member bounding box (xmin xmax ymin ymax), attributes, 6 list indices, node record of the new vertex.
     Type 4, make edge + face: "4 1 f v1 v2 v3 v4 fnew start 1 edge", a 4-number line, 0, bounding box, attributes, 6 list indices (no node record).
     Type 10, lone vertex: "10 1 f v 0 0 0 0 0 0 0", x y, node record.
     The member runs from vertex "start" to the other end. Node record: id sx sy sz angle (0 free, 1 fixed, 2 spring) / kx ky kz / nodal-load index / prescribed-flag dx dy rz. */
  const readNode=()=>{ const a=nums(L[i]), k=nums(L[i+1]), ld=parseInt(L[i+2],10)||0, pr=nums(L[i+3]); i+=4; return {s:[a[1]|0,a[2]|0,a[3]|0],ang:a[4]||0,k,load:ld,pr}; };
  const applyNode=(n,a)=>{ if(a.s.some(Boolean)){
      n.sup={x:a.s[0],y:a.s[1],r:a.s[2],ang:a.ang,pr:a.pr[0]===1,dx:a.pr[1]||0,dy:a.pr[2]||0,rz:a.pr[3]||0,kx:a.k[0]||0,ky:a.k[1]||0,kz:a.k[2]||0}; }
    if(a.load) n.load=byId('nodal',a.load); };
  const V=new Map(), vtx=(id,x,y)=>{ let n=V.get(id); if(!n){ n=nodeAt(x,y); V.set(id,n); } return n; };
  const h4=nums(L[3]), h5=nums(L[4]); let started=false;
  const member=(a,b,startId,ia,at,ix)=>{ const [ni,nj]=startId===ia?[a,b]:[b,a];
    Md.members.push({id:Md.next.m++,i:ni.id,j:nj.id,mat:byId('mat',ix[0]),sec:byId('sec',ix[1]),hi:!!at[1],hj:!!at[2],rigid:!!at[3],axial:at[5]!==0,shear:!!at[4],ld:{e:byId('endm',ix[2]),u:byId('unif',ix[3]),l:byId('lin',ix[4]),t:byId('therm',ix[5])}}); };
  while(i<L.length){ const ts=tk(L[i]).filter(x=>typeof x==='string');
    if(!started&&ts.length===5&&/e/i.test(ts[4])){ applyNode(vtx(h4[3],h5[0]||0,h5[1]||0),readNode()); started=true; continue; }
    if(ts.length===11){ const h=ts.map(Number); i++; started=true;
      if(h[0]===10){ const c=nums(L[i++]); applyNode(vtx(h[3],c[0],c[1]),readNode()); continue; }
      if(h[0]===2){ const c=nums(L[i++]), vn=vtx(h[7],c[0],c[1]), va=V.get(h[4]); i+=2; const at=nums(L[i++]), ix=[0,1,2,3,4,5].map(()=>parseInt(L[i++],10)||0);
        if(va) member(va,vn,h[8],h[4],at,ix); else warn.push('A member in this file refers to an unknown node and was skipped.'); applyNode(vn,readNode()); continue; }
      if(h[0]===4){ i+=3; const at=nums(L[i++]), ix=[0,1,2,3,4,5].map(()=>parseInt(L[i++],10)||0), va=V.get(h[3]), vb=V.get(h[5]);
        if(va&&vb) member(va,vb,h[8],h[3],at,ix); else warn.push('A member in this file refers to an unknown node and was skipped.'); continue; }
      warn.push(`Unknown record type ${h[0]} in the file; it was skipped.`); continue; }
    i++; }
  // Ftool stores a node hinge as hinges at every member end there; show it as a node hinge
  for(const n of Md.nodes){ const ends=Md.members.flatMap(m=>[m.i===n.id?[m,'hi']:null,m.j===n.id?[m,'hj']:null].filter(Boolean));
    if(ends.length>=2&&ends.every(([m,k])=>m[k])){ n.hinge=true; ends.forEach(([m,k])=>m[k]=false); } }
  if(!Md.members.length) warn.push('No members were found in this file.');
  Md.cur.mat=Md.lists.mat[0]?.id??null; Md.cur.sec=Md.lists.sec[0]?.id??null;
  return {model:Md,warn}; }
/* Ftool .ftl writer. Numbers are written the way Ftool's C library writes them (%g with 3-digit exponents, and %+.5e for coordinates). */
function cExp(v,d){ const s=v.toExponential(d), [m,e]=s.split('e'), n=+e; return `${m}e${n<0?'-':'+'}${String(Math.abs(n)).padStart(3,'0')}`; }
function gFmt(v){ v=+v||0; if(v===0) return '0'; const e=+v.toExponential(5).split('e')[1];
  if(e<-4||e>=6){ let [m]=v.toExponential(5).split('e'); if(m.includes('.')) m=m.replace(/\.?0+$/,''); return `${m}e${e<0?'-':'+'}${String(Math.abs(e)).padStart(3,'0')}`; }
  return v.toFixed(Math.max(0,5-e)).replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,''); }
const pE=(v,d=5)=>{ v=+v||0; const s=cExp(Math.abs(v),d); return (v<0?'-':'+')+s; };
function writeFtl(Md){ const o=[], P=s=>o.push(s), U=Md.units, lists=Md.lists;
  const ix=(k,id)=>id==null?0:lists[k].findIndex(x=>x.id===id)+1;
  const used=new Set(Md.members.flatMap(m=>[m.i,m.j])), nodes=Md.nodes, vid=new Map(nodes.map((n,k)=>[n.id,k+1]));
  P('401 0'); P('206'); P('1'); const H4=o.length; P(''); P('');
  P('-1.00000e+030 +1.00000e+030 -1.00000e+030 +1.00000e+030'); P(`${gFmt(Md.grid.dx)} ${gFmt(Md.grid.dy)}`);
  P(['dims','orient','sups','loadRes','loadEdit','loadVal','resVal','stepLines','stepVal','transv','reac','reacVal','mSign','nodeNum','memNum'].map(k=>Md.disp[k]?1:0).join(' '));
  P(/^\d+ \d+$/.test(Md.ftl9||'')?Md.ftl9:'0 0');
  P(FTL_U10.map((c,j)=>c?ftlUnitCode(c,U[c].u):FTL_DEF.u10[j]).join(' ')); P(FTL_U11.map((c,j)=>c?ftlUnitCode(c,U[c].u):FTL_DEF.u11[j]).join(' '));
  P(FTL_F12.map((c,j)=>c?ftlFmt(U[c].f,U[c].d):FTL_DEF.f12[j]).join(' ')); P(FTL_F13.map((c,j)=>c?ftlFmt(U[c].f,U[c].d):FTL_DEF.f13[j]).join(' '));
  P('1 1'); P('0 1 1 1 1 0'); const S={S:0,M:1,L:2}; P(`${S[Md.opt.sup]??1} ${S[Md.opt.load]??1} ${S[Md.opt.text]??0}`);
  P('1'); P("'Load Case 01' 1"); P('0');
  const q=s=>`'${String(s).replace(/'/g,'`')}'`, G=gFmt;
  P(String(lists.nodal.length)); lists.nodal.forEach(x=>P(`${q(x.name)} ${G(x.fx)} ${G(x.fy)} ${G(x.mz)}`));
  P(String(lists.endm.length)); lists.endm.forEach(x=>P(`${q(x.name)} ${G(x.ma)} ${G(x.mb)}`));
  P(String(lists.unif.length)); lists.unif.forEach(x=>P(`${x.dir==='local'?1:0} ${q(x.name)} ${G(x.qx)} ${G(x.qy)}`));
  P(String(lists.lin.length)); lists.lin.forEach(x=>P(`${x.dir==='local'?1:0} ${q(x.name)} ${G(x.pxi)} ${G(x.pyi)} ${G(x.pxj)} ${G(x.pyj)}`));
  P(String(lists.therm.length)); lists.therm.forEach(x=>P(`${q(x.name)} ${G(x.tt)} ${G(x.tb)}`));
  const MAT_C={generic:0,steel:1,concrete:2,aluminium:3}; P(String(lists.mat.length)); lists.mat.forEach(x=>{ P(`${q(x.name)} ${MAT_C[x.type]??0}`); P(` ${G(x.E)} ${G(x.nu)} ${G(x.gamma??0)} ${G(x.alpha)}`); });
  const SEC_C=Object.fromEntries(Object.entries(FTL_SEC).map(([k,v])=>[v,+k])); P(String(lists.sec.length));
  lists.sec.forEach(x=>{ const p=x.p, t=x.type; P(`${q(x.name)} ${SEC_C[t]??0} ${x.orient|0}`);
    const v=t==='integral'?[p.A,p.As,p.I,p.x4||0,p.d,p.yb]:PROF_DEF[t]?profToFtl(t,p):(SEC_TYPES[t].ftl||SEC_TYPES[t].p).map(k=>p[k]); P(' '+v.map(G).join(' ')); });
  P(String(lists.train.length)); lists.train.forEach(t=>{ P(q(t.name)); P(G(t.impact??1)); P(`${(t.conc||[]).length} `); (t.conc||[]).forEach(c=>P(`${G(c[0])}  ${G(c[1])}`));
    P(`${(t.dist||[]).length} `); (t.dist||[]).forEach(c=>P(`${G(c[0])}  ${G(c[1])}  ${G(t.full?c[3]:c[2])} ${G(c[2])}`)); P(G(t.ext||0)); P(G(t.int||0)); P(G(t.len||0)); P(t.full?'1':'0'); P(String(t.x8??1)); });
  P(String(Md.dims.length)); Md.dims.forEach(d=>{ const n=dimN(d); P([d.ax,d.ay,d.bx,d.by,d.ax+n[0]*d.off,d.ay+n[1]*d.off,d.bx+n[0]*d.off,d.by+n[1]*d.off].map(G).join(' ')); });
  // node hinges are written as hinges at every member end there, as Ftool does
  const hingeAt=(m,end)=>{ const nid=end==='i'?m.i:m.j; return !!(end==='i'?m.hi:m.hj)||!!nodes.find(n=>n.id===nid)?.hinge; };
  const nodeRec=n=>{ const s=n.sup, st=s?[s.x,s.y,s.r]:[0,0,0], spr=k=>st[k]===2;
    P(`${vid.get(n.id)} ${st.join(' ')} ${pE(s?.ang||0,8)}`); P(`${spr(0)?G(s.kx):0} ${spr(1)?G(s.ky):0} ${spr(2)?G(s.kz):0}`); P(String(ix('nodal',n.load)));
    P(s&&s.pr&&st.includes(1)?`1 ${G(st[0]===1?s.dx:0)} ${G(st[1]===1?s.dy:0)} ${G(st[2]===1?s.rz:0)}`:'0 0 0 0'); };
  /* Topology, written as Ftool writes it: Euler operations on a half-edge structure, simulated here so faces and neighbours stay consistent.
     Faces lie to the right of their half-edges: at a vertex the face corner runs counterclockwise from the incoming edge to the outgoing one,
     so a new edge leaving v1 in direction t goes before the half-edge from v1 to the first neighbour counterclockwise from t. */
  const byN=new Map(nodes.map(n=>[n.id,n])), ang=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x), TAU=2*Math.PI;
  const out=new Map();   // node id -> list of half-edges leaving it {v, to, face, nxt, prv}
  const lone=new Map();  // node id -> lone half-edge of an isolated vertex
  let nFaces=1, firstV=null, eid=0;
  const bbox=(a,b)=>`${pE(Math.min(a.x,b.x))} ${pE(Math.max(a.x,b.x))} ${pE(Math.min(a.y,b.y))} ${pE(Math.max(a.y,b.y))}`;
  const corner=(v,t)=>{ const hs=out.get(v.id)||[]; if(!hs.length) return lone.get(v.id); let best=null, bd=Infinity;
    for(const h of hs){ let d=(ang(v,byN.get(h.to))-t)%TAU; if(d<=1e-12) d+=TAU; if(d<bd){ bd=d; best=h; } } return best; };
  const link=(h,where)=>{ h.nxt=where; h.prv=where.prv; where.prv.nxt=h; where.prv=h; };
  const addOut=h=>{ if(!out.has(h.v)) out.set(h.v,[]); out.get(h.v).push(h); };
  const memBody=m=>{ P(`${m.id} ${hingeAt(m,'i')?1:0} ${hingeAt(m,'j')?1:0} ${m.rigid?1:0} ${m.rigid||m.shear?1:0} ${m.rigid||m.axial?1:0}`);
    P(String(ix('mat',m.mat))); P(String(ix('sec',m.sec))); P(String(ix('endm',m.ld.e))); P(String(ix('unif',m.ld.u))); P(String(ix('lin',m.ld.l))); P(String(ix('therm',m.ld.t))); };
  const mvfs=n=>{ const h={v:n.id,to:null,face:1}; h.nxt=h.prv=h; lone.set(n.id,h); };
  const mev=(m,v1,vn)=>{ const he1=corner(v1,ang(v1,vn)), f=he1.face, v2=he1.to??v1.id; eid++;
    let a, b={v:vn.id,to:v1.id,face:f};
    if(he1.to==null){ a=he1; a.to=vn.id; lone.delete(v1.id); link(b,a); } else { a={v:v1.id,to:vn.id,face:f}; link(a,he1); link(b,he1); }
    addOut(a); addOut(b);
    P('1'); P(`2 1 ${f} ${f} ${vid.get(v1.id)} ${vid.get(v2)} ${vid.get(v2)} ${vid.get(vn.id)} ${vid.get(m.i)} 1 ${eid}`); P(`${pE(vn.x)} ${pE(vn.y)}`); P('0'); P(bbox(v1,vn)); memBody(m); nodeRec(vn); };
  const mef=(m,v1,v3)=>{ const he1=corner(v1,ang(v1,v3)), he2=corner(v3,ang(v3,v1)), f=he1.face, nf=++nFaces; eid++;
    for(let h=he1;h!==he2;h=h.nxt){ h.face=nf; if(h.nxt===he1) break; }
    const n1={v:v3.id,to:v1.id,face:nf}, n2={v:v1.id,to:v3.id,face:f}; link(n1,he1); link(n2,he2);
    const p1=n1.prv, p2=n2.prv; p1.nxt=n2; n2.prv=p1; p2.nxt=n1; n1.prv=p2;   // splice: the loop is cut in two
    addOut(n1); addOut(n2);
    const comp=[...byN.values()].filter(n=>created.has(n.id)), X=comp.map(n=>n.x), Y=comp.map(n=>n.y);
    P('1'); P(`4 1 ${f} ${vid.get(v1.id)} ${vid.get(he1.to)} ${vid.get(v3.id)} ${vid.get(he2.to)} ${nf} ${vid.get(m.i)} 1 ${eid}`);
    P(`${pE(Math.min(...X))} ${pE(Math.max(...X))} ${pE(Math.min(...Y))} ${pE(Math.max(...Y))}`); P('0'); P(bbox(v1,v3)); memBody(m); };
  const created=new Set(), done=new Set();
  const order=[...nodes.filter(n=>used.has(n.id)),...nodes.filter(n=>!used.has(n.id))];
  for(const n0 of order){ if(created.has(n0.id)) continue;
    if(firstV==null){ firstV=n0; nodeRec(n0); } else { P('1'); P(`10 1 1 ${vid.get(n0.id)} 0 0 0 0 0 0 0`); P(`${pE(n0.x)} ${pE(n0.y)}`); nodeRec(n0); }
    mvfs(n0); created.add(n0.id);
    for(;;){ let m=Md.members.find(m=>!done.has(m.id)&&created.has(m.i)!==created.has(m.j)), mode='mev';
      if(!m){ m=Md.members.find(m=>!done.has(m.id)&&created.has(m.i)&&created.has(m.j)); mode='mef'; } if(!m) break; done.add(m.id);
      const a=byN.get(m.i), b=byN.get(m.j);
      if(mode==='mev'){ const [v1,vn]=created.has(a.id)?[a,b]:[b,a]; mev(m,v1,vn); created.add(vn.id); } else mef(m,a,b); } }
  if(firstV==null){ P('0 0 0 0 +0.00000000e+000'); P('0 0 0'); P('0'); P('0 0 0 0'); }
  o[H4]=`0 1 1 ${firstV?vid.get(firstV.id):1} ${nFaces} ${nodes.length} ${eid} 0 0 0 0`; o[H4+1]=firstV?`${pE(firstV.x)} ${pE(firstV.y)}`:'+0.00000e+000 +0.00000e+000';
  P(' 0'); return o.join('\r\n')+'\r\n'; }
// Section parameters were renamed in session 4 to Ftool's (rectangle d b, circle/ring d, box tw tf, angle and Z t, double angle t e).
function migrateSec(s){ const p=s.p||(s.p={}), mv=(a,b)=>{ if(p[a]!=null&&p[b]==null){ p[b]=p[a]; delete p[a]; } };
  if(s.type==='rect') mv('h','d'); if(s.type==='circle'||s.type==='ring') mv('D','d');
  if(s.type==='box'&&p.t!=null&&p.tw==null){ p.tw=p.tf=p.t; delete p.t; }
  if((s.type==='angle'||s.type==='Z'||s.type==='dangle')&&p.tw!=null&&p.t==null){ p.t=p.tw; delete p.tw; delete p.tf; if(s.type==='dangle') p.e=0; }
  if(s.orient==null) s.orient=0; return s; }
function migrate(o){ for(const [k,v] of Object.entries(UC)) if(!o.units[k]) o.units[k]={u:v[2],f:v[3][0],d:v[3][1]}; o.opt={...newModel().opt,...o.opt}; (o.lists?.sec||[]).forEach(migrateSec); if(o.lists&&!o.lists.train) o.lists.train=[]; if(o.cur&&o.cur.train===undefined) o.cur.train=null; return o; }
function readModel(t){ if(/^\s*\d+\s+\d+\s*\r?\n/.test(t)){ const r=parseFtl(t); return r; } const o=JSON.parse(t); if(!o||o.v!==2||!Array.isArray(o.nodes)||!Array.isArray(o.members)||!o.lists) throw 0; return {model:migrate(o),warn:[]}; }
function fileImport(){ dlg('Import Properties',`<p style="margin:0;max-width:440px">Import the materials, sections and loads of another model (.ftl or .json). Items whose names already exist here are skipped.</p><div class="btnrow"><button class="pb def" id="imFile">Choose file...</button><button class="pb" data-close>Cancel</button></div><p id="imMsg" style="margin:0;color:var(--msg)"></p>`,b=>{ b.querySelector('#imFile').onclick=()=>{ const f=$('#fOpen'); f.dataset.mode='import'; f.click(); }; }); }
function importProps(t){ try{ const {model}=readModel(t); let n=0; pushUndo();
    for(const k of Object.keys(M.lists)) for(const it of model.lists[k]||[]){ if(L_(k).some(x=>x.name===it.name)) continue; L_(k).push({...JSON.parse(JSON.stringify(it)),id:'i'+(M.next.i++)}); n++; }
    closeDlg(); changed(); ui.msg=`${n} propert${n===1?'y':'ies'} imported.`; renderTop(); }
  catch(e){ const m=$('#imMsg'); if(m) m.textContent='That file could not be read.'; } }
function loadText(t){ try{ if(/^\s*\d+\s+\d+\s*\r?\n/.test(t)){ const {model,warn}=parseFtl(t); closeDlg(); ui.tool='select'; tabOpenNew(model,tabs.openName||undefined); tabs.openName=null; ui.msg=warn.length?warn.join(' '):'Ftool file opened.'; renderTop(); return; }
  const o=JSON.parse(t); if(!o||o.v!==2||!Array.isArray(o.nodes)||!Array.isArray(o.members)||!o.lists) throw 0; closeDlg(); ui.tool='select'; tabOpenNew(migrate(o),tabs.openName||undefined); tabs.openName=null; renderAll(); }
  catch(e){ const m=$('#opMsg'); if(m) m.textContent='That is not a Solidus model file.'; } }
// Save: Ftool's .ftl (default, opens in Ftool 4.x) or Solidus's .json (keeps everything, including Solidus-only settings).
// Downloads are blocked inside some embedded pages, so the text is also shown for copying.
let fileName='model';
function fileSave(){ let fmt='ftl'; const text=()=>fmt==='ftl'?writeFtl(M):JSON.stringify(M);
  dlg('Save',`<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><label class="ck"><input type="radio" name="svf" value="ftl" checked> Ftool model (.ftl)</label><label class="ck"><input type="radio" name="svf" value="json"> Solidus model (.json)</label></div>
   <label style="display:flex;gap:6px;align-items:center">File name: <input id="svName" value="${esc(fileName)}" style="flex:1;height:22px;border:1px solid var(--chrome-line);padding:0 4px"><span id="svExt">.ftl</span></label>
   <p id="svNote" style="margin:0;max-width:480px;color:var(--muted)"></p><textarea readonly id="svTxt" aria-label="Model text"></textarea>
   <div class="btnrow"><button class="pb def" id="svDown">Download</button><button class="pb" id="svCopy">Copy</button><button class="pb" data-close>Close</button></div>`,b=>{
    const ta=b.querySelector('#svTxt'), upd=()=>{ ta.value=text(); b.querySelector('#svExt').textContent='.'+fmt;
      b.querySelector('#svNote').textContent=fmt==='ftl'?'Ftool 4.x opens this file. Solidus-only settings (truss mode, stress units, step mode) are not part of the .ftl format.':'Keeps everything, including Solidus-only settings. Open it later with File > Open.'; };
    b.querySelectorAll('[name=svf]').forEach(r=>r.onchange=()=>{ fmt=r.value; upd(); }); upd();
    b.querySelector('#svCopy').onclick=e=>copyText(ta.value,e.target,ta);
    b.querySelector('#svDown').onclick=async()=>{ fileName=(b.querySelector('#svName').value.trim()||'model').replace(/\.(ftl|json)$/i,''); const t=ta.value;
      const data=fmt==='ftl'?Uint8Array.from(t,c=>{ const k=c.charCodeAt(0); return k<256?k:63; }):t;   /* Ftool reads Latin-1 */
      /* inside the claude.ai viewer, files go through its downloads capability, which allows .txt but not .ftl */
      const dl=window.claude&&window.claude.use?await window.claude.use('downloads').catch(()=>null):null;
      if(dl){ try{ await dl.save({filename:fileName+(fmt==='ftl'?'.ftl.txt':'.json'),data}); ui.msg=fmt==='ftl'?'Saved. Rename the file to end in .ftl before opening it in Ftool.':'Saved.'; tabDirty(false); renderTabs(); save(); }
        catch(e){ ui.msg=e&&e.code==='declined'?'':'This page cannot save files here. Use Copy and save the text yourself.'; } renderTop(); return; }
      try{ const u=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'})), el=document.createElement('a'); el.href=u; el.download=fileName+'.'+fmt; document.body.appendChild(el); el.click(); el.remove(); setTimeout(()=>URL.revokeObjectURL(u),2000); tabDirty(false); renderTabs(); save(); }
      catch(e){ ui.msg='This page cannot download files here. Use Copy and save the text yourself.'; renderTop(); } }; }); }
function copyText(t,btn,ta){ const ok=()=>{ btn.textContent='Copied'; setTimeout(()=>btn.textContent='Copy',1200); }; const fb=()=>{ if(ta){ ta.focus(); ta.select(); } btn.textContent='Press Ctrl+C'; };
  try{ navigator.clipboard.writeText(t).then(ok,fb); }catch(e){ fb(); } }
function exportClip(){ try{ cv.toBlob(b=>{ navigator.clipboard.write([new ClipboardItem({'image/png':b})]).then(()=>{ ui.msg='Screen image copied to the clipboard.'; renderTop(); },()=>{ ui.msg='The browser did not allow copying the image.'; renderTop(); }); }); }catch(e){ ui.msg='The browser did not allow copying the image.'; renderTop(); } }
function printModel(){ draw(); try{ window.print(); }catch(e){} }
