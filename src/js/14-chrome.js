/* ================= Chrome rendering ================= */
const MODE_NAMES={none:'None',select:'Selection',member:'Insert Member',node:'Insert Node',dim:'Insert Dimension Line',zoom:'Zoom Window',trf:'Transform'};
function renderTop(){
  $$('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',!ui.res&&b.dataset.tool===ui.tool));
  $$('[data-panel]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.panel===ui.panel));
  $$('[data-rmode]').forEach(b=>b.setAttribute('aria-pressed',ui.res===b.dataset.rmode));
  $$('[data-q]').forEach(b=>{ b.setAttribute('aria-pressed',!!ui.res&&ui.q===b.dataset.q); b.disabled=(ui.res==='il'&&'SF'.includes(b.dataset.q))||(ui.res==='env'&&'DSF'.includes(b.dataset.q))||!!ui.lcView&&ui.lcView.t!=='k'&&b.dataset.q==='F'; });
  renderLcSel(); { const on=ui.res==='diag'&&ui.q==='D'; if(!on) ui.anim=false; $('#bAnim').disabled=!on; $('#bAnim').setAttribute('aria-pressed',!!ui.anim); }
  $('#bIlPick').hidden=ui.res!=='il'; $('#bIlPick').setAttribute('aria-pressed',ui.ilPick);
  { const ts=$('#trainSel'), opts=`<option value="">NONE</option>`+L_('train').map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join(''); if(ts.dataset.o!==opts){ ts.innerHTML=opts; ts.dataset.o=opts; } ts.value=M.cur.train||''; ts.disabled=!!ui.res&&ui.res!=='il'; $('#bTrain').setAttribute('aria-pressed',ui.panel==='train'); }
  $('#bKbd').setAttribute('aria-pressed',ui.kbd); $('#bTrf').setAttribute('aria-pressed',ui.panel==='trf');
  $('#bUndo').disabled=!ui.undo.length||!!ui.res; $('#bRedo').disabled=!ui.redo.length||!!ui.res;
  $('#bDel').disabled=!ui.sel.t||!!ui.res; $('#pot').disabled=!ui.res; $('#defComp').value=ui.defComp;
  $('#bStepDiv').setAttribute('aria-pressed',M.opt.stepMode!=='start'); $('#bStepStart').setAttribute('aria-pressed',M.opt.stepMode==='start');
  const mb=$('#modeBox');
  if(ui.res==='diag'&&(ui.q==='S'||ui.q==='F')&&RES&&RES.ok){ mb.innerHTML=`<span class="lbl">Results:</span><span class="box">${ui.q==='S'?'Section Stresses':'Free-Body Diagram'}</span>`; $('#pot').disabled=true; }
  else if(ui.res&&RES&&RES.ok){ const il=ui.res==='il', [lab,cat]=il?['Infl. Line Factor',null]:QN[ui.q];
    const unit=cat?`${U(cat)}:1${U('len')}`:'', val=il&&!ui.il?'':fmtNum(curScale(),'f',il?2:1);
    mb.innerHTML=`<span class="lbl">${lab}:</span><input class="num" id="scaleIn" value="${val}" aria-label="Scale"><span>${unit}</span>`; }
  else mb.innerHTML=`<span class="lbl">Editing Mode:</span><span class="box">${ui.panel==='trf'?'Transform':(MODE_NAMES[ui.tool]||'Selection')}</span>`;
  $('#msg').textContent=ui.msg||(ui.res?resMsg():'');
  $('#step').value=fq('len',M.step); $('#stepU').textContent=U('len');
  $$('.uL').forEach(e=>e.textContent=U('len'));
  $('#gOn').checked=M.grid.on; $('#gSnap').checked=M.grid.snap; $('#gSnap').disabled=!M.grid.on; $('#gSnap').parentElement.style.color=M.grid.on?'':'var(--disabled)';
  if(document.activeElement!==$('#gX')) $('#gX').value=fq('len',M.grid.dx); if(document.activeElement!==$('#gY')) $('#gY').value=fq('len',M.grid.dy);
  $('#cv').style.cursor=ui.res?'default':ui.tool==='select'?'default':'crosshair';
}
function updateStatus(){ if(document.activeElement!==$('#vH')) $('#vH').value=fq('len',W/view.s); if(document.activeElement!==$('#vV')) $('#vV').value=fq('len',H/view.s); }
// Solidus (not Ftool): the Material and Section panels follow the selection. When the selected members (or the member cut
// for section stresses) all share a material or section, it becomes the current one, so the panel shows what the stresses use.
function syncCurFromSel(){ const ms=ui.res==='diag'&&ui.q==='S'&&ui.cut?[memById(ui.cut.mid)].filter(Boolean):selMembers();
  const key=ms.map(m=>m.id).join(','); if(key===ui._selKey) return; ui._selKey=key; if(!ms.length) return;
  for(const k of ['mat','sec']){ const v=ms[0][k]; if(v!=null&&ms.every(m=>m[k]===v)&&item(k,v)) M.cur[k]=v; } }
function renderAll(){ syncCurFromSel(); renderTop(); renderSide(); renderKbd(); renderTabs(); draw(); }

/* ---- load train panel (same fields as Ftool's) ---- */
function panelTrain(){ const lst=L_('train'), cur=item('train',M.cur.train); let h=`<div class="pt">Load Train</div>`;
  if(ui.creating==='train') return h+createForm('train');
  if(ui.renaming==='train'&&cur) h+=`<div class="newf"><label>New Label:<input id="renIn" value="${esc(cur.name)}"></label><div class="btnrow"><button class="pb def" data-act="ren-ok">OK</button><button class="pb" data-act="cancel">Cancel</button></div></div>`;
  else h+=`<select class="lst" data-k="cur" aria-label="Load train list"><option value="">NONE</option>${lst.map(x=>`<option value="${x.id}" ${x.id===M.cur.train?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`;
  h+=`<div class="grp"><div class="row">${ib('l-new','lnew','Create new load-train')}${ib('l-imp','limp','Import list of load-trains (not available)',true)}${ib('l-ren','lren','Rename load-train block',!cur)}${ib('l-copy','lcon','Copy load-train',!cur)}${ib('l-del','ldel','Remove load-train from list',!cur)}</div></div>`;
  const t=cur||{conc:[],dist:[]}, dis=cur?'':'disabled', v=(cat,x)=>cur&&x!=null?fq(cat,x):'';
  const inp=(k,val,w)=>`<input data-k="${k}" value="${val}" ${dis} style="width:${w||54}px">`;
  h+=`<div class="fl" style="grid-template-columns:auto 52px 20px"><label>Impact Factor:</label>${inp('tr.impact',cur?fmtNum(t.impact,'f',2):'',52)}<span></span><label>Length:</label>${inp('tr.len',v('len',t.len),52)}<span class="u">${U('len')}</span></div>`;
  const nc=Math.max(5,(t.conc||[]).length+1); h+=`<p style="margin:8px 0 2px;text-align:center">Concentrated Loads:</p><table class="ttb"><tr><th></th><th>x[${U('len')}]</th><th>P[${U('force')}]</th></tr>`;
  for(let i=0;i<nc;i++){ const c=(t.conc||[])[i]; h+=`<tr><th>${i+1}</th><td>${inp('tr.c.'+i+'.0',c?fq('len',c[0]):'')}</td><td>${inp('tr.c.'+i+'.1',c?fq('force',c[1]):'')}</td></tr>`; }
  h+=`</table><p style="margin:8px 0 2px;text-align:center">Distrib. Loads [${U('dist')}]:</p><label class="ck" style="padding-left:14px"><input type="checkbox" data-k="tr.full" value="0" ${t.full?'':'checked'} ${dis}> Single load car (q)</label><label class="ck" style="padding-left:14px"><input type="checkbox" data-k="tr.full" value="1" ${t.full?'checked':''} ${dis}> Full/empty car (q/q')</label>`;
  const nd=Math.max(3,(t.dist||[]).length+1); h+=`<table class="ttb"><tr><th></th><th>xa</th><th>xb</th><th>q</th>${t.full?"<th>q'</th>":''}</tr>`;
  for(let i=0;i<nd;i++){ const c=(t.dist||[])[i]; h+=`<tr><th>${i+1}</th><td>${inp('tr.d.'+i+'.0',c?fq('len',c[0]):'',44)}</td><td>${inp('tr.d.'+i+'.1',c?fq('len',c[1]):'',44)}</td><td>${inp('tr.d.'+i+'.2',c?fq('dist',c[2]):'',44)}</td>${t.full?`<td>${inp('tr.d.'+i+'.3',c?fq('dist',c[3]):'',44)}</td>`:''}</tr>`; }
  h+=`</table><p style="margin:8px 0 2px;text-align:center">Live Load [${U('dist')}]:</p><table class="ttb"><tr><th>Exterior</th><td>${inp('tr.ext',v('dist',t.ext),60)}</td></tr><tr><th>Interior</th><td>${inp('tr.int',v('dist',t.int),60)}</td></tr></table>`;
  return h; }
// Editing a train field. Loads are stored negative (downward), as Ftool stores them: typing 100 or -100 gives -100.
function trainEdit(k,el){ const tr=item('train',M.cur.train); if(!tr) return; const f=k.split('.'), raw=String(el.value).trim(), val=pnum(raw);
  if(f[1]==='full'){ commit(()=>{ tr.full=el.value==='1'&&el.checked||el.value==='0'&&!el.checked; }); return; }
  if(f[1]==='impact'){ if(val!=null&&val>0) commit(()=>{ tr.impact=val; }); else renderSide(); return; }
  if(f[1]==='len'){ if(val!=null&&val>=0) commit(()=>{ tr.len=fromD('len',val); }); else renderSide(); return; }
  if(f[1]==='ext'||f[1]==='int'){ if(val!=null) commit(()=>{ tr[f[1]]=-Math.abs(fromD('dist',val)); }); else renderSide(); return; }
  const row=+f[2], col=+f[3];
  if(f[1]==='c'){ const list=tr.conc||(tr.conc=[]);
    if(raw===''&&row<list.length){ commit(()=>{ list.splice(row,1); }); return; } if(val==null){ renderSide(); return; }
    const c=list[row]?list[row].slice():[0,0]; c[col]=col===0?fromD('len',val):-Math.abs(fromD('force',val));
    if(c[0]<-1e-9||c[0]>(tr.len||0)+1e-9){ ui.msg='Enter location of concentrated load within load-train length.'; renderTop(); renderSide(); return; }
    if(list.some((o,j)=>j!==row&&Math.abs(o[0]-c[0])<1e-9)){ ui.msg='There already exists a concentrated load at this location.'; renderTop(); renderSide(); return; }
    commit(()=>{ list[row<list.length?row:list.length]=c; list.sort((a,b)=>a[0]-b[0]); }); return; }
  if(f[1]==='d'){ const list=tr.dist||(tr.dist=[]);
    if(raw===''&&row<list.length){ commit(()=>{ list.splice(row,1); }); return; } if(val==null){ renderSide(); return; }
    const c=list[row]?list[row].slice():[0,0,0,0]; c[col]=col<2?fromD('len',val):-Math.abs(fromD('dist',val)); if(!tr.full&&col===2) c[3]=c[2];
    if(c[0]<-1e-9||c[1]<-1e-9||c[0]>(tr.len||0)+1e-9||c[1]>(tr.len||0)+1e-9){ ui.msg='Enter coordinates of distributed load within load-train length.'; renderTop(); renderSide(); return; }
    commit(()=>{ list[row<list.length?row:list.length]=c; }); return; } }
function msgBox(t){ dlg('Message',`<p style="margin:0;white-space:pre-line;max-width:420px">${esc(t)}</p><div class="btnrow"><button class="pb def" data-close>OK</button></div>`); }
/* ---- envelope drawing, as Ftool draws it: the max and min curves, the extremes labeled ---- */
function drawEnv(){ const env=ui.env; if(!env) return; const P=C(), q=env.q, mpos=M.opt.mPos==='tension'?1:-1, cat=QN[q][1];
  let gx=0; env.mem.forEach(p=>p.forEach(o=>gx=Math.max(gx,Math.abs(o.max),Math.abs(o.min)))); const tol=1e-9*Math.max(1,gx);
  for(const r of RES.recs){ const pts=env.mem.get(r.m.id); if(!pts) continue; const a=nodeById(r.m.i), side=q==='M'?r.low.map(v=>v*mpos):r.up;
    const at=(x,v)=>{ const bx=a.x+r.c*x, by=a.y+r.s*x, o=offWorld(v); return {b:toS(bx,by),o:toS(bx+side[0]*o,by+side[1]*o)}; };
    const lbl=v=>fq(cat,q==='M'&&!M.disp.mSign?Math.abs(v):v), ang=M.disp.transv?readAng(r.s,r.c)+Math.PI/2:readAng(r.c,-r.s);
    const put=(x,v,ord)=>{ if(Math.abs(v)<=tol) return; const p=at(x,v); if(ord){ ctx.strokeStyle=P.diag; ctx.lineWidth=.8; line(...p.b,...p.o); } if(!M.disp.resVal) return; const dx=p.o[0]-p.b[0], dy=p.o[1]-p.b[1], d=Math.hypot(dx,dy)||1; text(lbl(v),p.o[0]+dx/d*8,p.o[1]+dy/d*8,P.val,ang); };
    for(const k of ['max','min']){ const ps=pts.map(o=>at(o.x,o[k])); ctx.strokeStyle=P.diag; ctx.lineWidth=1.1; ctx.beginPath(); ps.forEach((p,i)=>i?ctx.lineTo(...p.o):ctx.moveTo(...p.o)); ctx.stroke(); line(...ps[0].b,...ps[0].o); line(...ps[ps.length-1].b,...ps[ps.length-1].o); }
    const p0=pts[0], pL=pts[pts.length-1]; put(p0.x,p0.max); if(Math.abs(p0.min-p0.max)>tol) put(p0.x,p0.min); put(pL.x,pL.max); if(Math.abs(pL.min-pL.max)>tol) put(pL.x,pL.min);
    let bx=null, bn=null; for(let i=1;i<pts.length-1;i++){ const o=pts[i]; if(o.max>Math.max(p0.max,pL.max)+tol&&(!bx||o.max>bx.max)) bx=o; if(o.min<Math.min(p0.min,pL.min)-tol&&(!bn||o.min<bn.min)) bn=o; }
    if(bx) put(bx.x,bx.max,true); if(bn) put(bn.x,bn.min,true); } }
const ENV_NM={N:'Axial',V:'Shear',M:'Bending'};
function envQuery(hm){ const r=RES.rm.get(hm.m.id); if(!r||!ui.env) return; let x=hm.t*r.L;
  if(M.step>0){ const st=stepXs(r.L,M.step); x=st.reduce((b,v)=>Math.abs(v-x)<Math.abs(b-x)?v:b,st[0]); }   /* as in Ftool, with a step the query snaps to the step stations */
  const e=ui.env.cmb?cmbEnvAt(r,x,ui.env.q):envAt(ui.env.E,r,x,ui.env.q,item('train',ui.env.tr)), cat=QN[ui.env.q][1]; ui.pq={mid:r.m.id,x,env:e};
  ui.msg=`${ENV_NM[ui.env.q]} ${ui.env.cmb?'combination':'load-train'} envelopes at local pos.: x = ${fqu('len',x)}  L = ${fqu('len',r.L)}  -  Max. Val.: ${fqu(cat,e.max)} - Min. Val.: ${fqu(cat,e.min)}`; }
function drawEnvQuery(){ const pq=ui.pq, r=pq&&pq.env&&RES.rm.get(pq.mid); if(!r) return; const P=C(), q=ui.env.q, a=nodeById(r.m.i), bx=a.x+r.c*pq.x, by=a.y+r.s*pq.x, b=toS(bx,by), cat=QN[q][1];
  const side=q==='M'?r.low.map(v=>v*(M.opt.mPos==='tension'?1:-1)):r.up, ang=M.disp.transv?readAng(r.s,r.c)+Math.PI/2:readAng(r.c,-r.s);
  for(const v of [pq.env.max,pq.env.min]){ const w=offWorld(v), o=toS(bx+side[0]*w,by+side[1]*w); ctx.strokeStyle=P.sel; ctx.lineWidth=1; line(...b,...o);
    const dx=o[0]-b[0], dy=o[1]-b[1], d=Math.hypot(dx,dy); text(fq(cat,q==='M'&&!M.disp.mSign?Math.abs(v):v),d<2?o[0]:o[0]+dx/d*9,d<2?o[1]-8:o[1]+dy/d*9,P.sel,ang); } }
// Member report in envelope mode (Ftool's layout)
function envReport(r,P2){ const pts=ui.env&&ui.env.mem.get(r.m.id); if(!pts) return; const q=ui.env.q, cat=QN[q][1], u=U(cat), f=v=>fq(cat,v);
  let bx=pts[0], bn=pts[0]; for(const o of pts){ if(o.max>=bx.max) bx=o; if(o.min<=bn.min) bn=o; }
  const p0=pts[0], pL=pts[pts.length-1]; P2(); P2(' Member'); P2(` ${QN[q][0]}`); P2(' Envelope Results'); P2();
  P2(` Init: Max: ${f(p0.max)} ${u}`); P2(`       Min: ${f(p0.min)} ${u}`); P2(` End:  Max: ${f(pL.max)} ${u}`); P2(`       Min: ${f(pL.min)} ${u}`); P2();
  P2(' Envelope local max. abs. values:'); P2(`  In max. envelope: ${f(bx.max)} ${u}`); P2(`   Local pos.: ${fqu('len',bx.x)}`); P2(`  In min. envelope: ${f(bn.min)} ${u}`); P2(`   Local pos.: ${fqu('len',bn.x)}`); P2(`  Member length: ${fqu('len',r.L)}`);
  P2(); P2(' Define a reasonable'); P2(' step value to get'); P2(' results along member.'); }

