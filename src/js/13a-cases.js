/* ================= Load cases and combinations (a Solidus improvement: these buttons are disabled in the free Ftool 4.01) =================
   The current load case lives in the model (node.load, member.ld), so every load panel edits it; the other cases are kept as snapshots in
   M.lcases[k].snap and swapped in by lcSwitch(). A combination is Σ f_k·(case k): every result is linear in the loads, so its displacements,
   reactions, member end forces and member loads are the sums of the cases', and memberFns() rebuilds the member functions from them.
   The envelope of the combinations (max and min at each station over all combinations) is drawn and queried like a load-train envelope.
   The support conditions (which directions are fixed) are shared by all cases; the prescribed displacements (settlements) belong to each
   case: snap.pd = {node id: {pr, dx, dy, rz}}. A snapshot without pd (models saved before session 8) leaves them as they are, so they act
   in every case as before. .ftl files keep the current case only (the format has no load cases). */
function lcInit(){ if(!M.lcases||!M.lcases.length){ M.lcases=[{id:1,name:'Load Case 01',snap:null}]; M.lcur=1; } if(!M.combos) M.combos=[]; if(!M.lcases.some(c=>c.id===M.lcur)) M.lcur=M.lcases[0].id; }
const LC_PD0={pr:false,dx:0,dy:0,rz:0};
function lcSnap(Md=M){ return {nodes:Object.fromEntries(Md.nodes.map(n=>[n.id,n.load??null])),members:Object.fromEntries(Md.members.map(m=>[m.id,{...m.ld}])),
  pd:Object.fromEntries(Md.nodes.filter(n=>n.sup&&n.sup.pr).map(n=>[n.id,{pr:true,dx:n.sup.dx||0,dy:n.sup.dy||0,rz:n.sup.rz||0}]))}; }
function lcApply(Md,snap){ Md.nodes.forEach(n=>{ n.load=snap&&snap.nodes[n.id]!=null?snap.nodes[n.id]:null; if(n.sup&&snap&&snap.pd) Object.assign(n.sup,snap.pd[n.id]||LC_PD0); }); Md.members.forEach(m=>{ const l=snap&&snap.members[m.id]; m.ld={u:l?.u??null,l:l?.l??null,t:l?.t??null,e:l?.e??null}; }); }
function lcName(id){ const c=(M.lcases||[]).find(x=>x.id===id); return c?c.name:'Load Case 01'; }
function lcViewName(){ const v=ui.lcView; if(v&&v.t==='k') return (M.combos.find(c=>c.id===v.id)||{name:'Combination'}).name; if(v&&v.t==='env') return 'Envelope of combinations'; return lcName(M.lcur); }
function lcSwitch(id){ lcInit(); if(id===M.lcur) return; const cur=M.lcases.find(c=>c.id===M.lcur), nx=M.lcases.find(c=>c.id===id); if(!nx) return; cur.snap=lcSnap(); lcApply(M,nx.snap); nx.snap=null; M.lcur=id; }
function lcModel(id){ const c=JSON.parse(JSON.stringify(M)); if(id!==M.lcur){ const k=(M.lcases||[]).find(x=>x.id===id); lcApply(c,k?k.snap:null); } return c; }
function lcCombine(cmb){ if(!cmb) return analyze(M); const base=analyze(M); if(!base.ok) return base;
  const Ss=M.lcases.map(c=>[c,+(cmb.f[c.id]||0)]).filter(([,f])=>f).map(([c,f])=>[c.id===M.lcur?analyze(M):analyze(lcModel(c.id)),f]); const bad=Ss.find(([S])=>!S.ok); if(bad) return bad[0];
  base.D=new Float64Array(base.nd); base.R=new Float64Array(base.nd); for(const [S,f] of Ss) for(let i=0;i<base.nd;i++){ base.D[i]+=f*S.D[i]; base.R[i]+=f*S.R[i]; }
  for(const r of base.recs){ const acc={ul:new Array(6).fill(0),q:new Array(6).fill(0),pi:0,pj:0,wi:0,wj:0};
    for(const [S,f] of Ss){ const o=S.rm.get(r.m.id); for(let k=0;k<6;k++){ acc.ul[k]+=f*o.ul[k]; acc.q[k]+=f*o.q[k]; } for(const k of ['pi','pj','wi','wj']) acc[k]+=f*o[k]; }
    Object.assign(r,acc); memberFns(r); }
  base.combo=cmb; base.warn=[...new Set(Ss.flatMap(([S])=>S.warn||[]))]; return base; }
function lcResults(){ const v=ui.lcView; if(v&&v.t==='k'){ const c=(M.combos||[]).find(x=>x.id===v.id); if(c) return lcCombine(c); ui.lcView=null; } return analyze(M); }
/* envelope of all combinations, in the shape drawEnv() uses: {mem: Map(member id → [{x, max, min}]), q} */
function cmbEnv(S,qn){ const Ss=(M.combos||[]).map(c=>lcCombine(c)).filter(s=>s.ok); if(!Ss.length) return null; let ext=0; M.nodes.forEach(n=>{ ext=Math.max(ext,Math.abs(n.x),Math.abs(n.y)); });
  const mem=new Map(); for(const T of S.recs){ const xs=new Set(samplesX(T,M.step)); const n=Math.max(8,Math.ceil(T.L/(Math.max(ext,1e-9)/60))); for(let k=0;k<=n;k++) xs.add(T.L*k/n);
    mem.set(T.m.id,[...xs].sort((a,b)=>a-b).map(x=>{ const v=Ss.map(s=>s.rm.get(T.m.id).val(qn,x)); return {x,max:Math.max(...v),min:Math.min(...v)}; })); }
  return {mem,q:qn,cmb:true,Ss}; }
function cmbEnvAt(r,x,qn){ const v=ui.env.Ss.map(s=>s.rm.get(r.m.id).val(qn,x)); return {max:Math.max(...v),min:Math.min(...v)}; }

/* ---- dialogs ---- */
function dlgCases(){ lcInit(); const body=()=>`<p style="margin:0">The current load case is the one the load panels edit; the analysis, diagrams and reports use it. Combinations are set with Load Cmb.</p>
    <table class="mt" style="min-width:380px"><tr><th style="text-align:left">Current</th><th style="text-align:left">Name</th><th></th></tr>${M.lcases.map(c=>`<tr><td><input type="radio" name="lcCur" value="${c.id}"${c.id===M.lcur?' checked':''}></td><td style="text-align:left"><input data-lcn="${c.id}" value="${esc(c.name)}" style="width:200px;height:21px"></td><td>${M.lcases.length>1?`<button class="pb" data-lcdel="${c.id}">Delete</button>`:''}</td></tr>`).join('')}</table>
    <div class="btnrow" style="justify-content:flex-start"><button class="pb" data-lcnew>New load case</button><button class="pb" data-lccopy>Copy current case</button><span class="spacer"></span><button class="pb def" data-close>Close</button></div>`;
  dlg('Load Cases',body(),el=>{ const re=()=>{ el.innerHTML=body(); }, newId=()=>Math.max(0,...M.lcases.map(c=>c.id))+1, pad=n=>String(n).padStart(2,'0');
    el.addEventListener('change',e=>{ const t=e.target; if(t.name==='lcCur'){ commit(()=>lcSwitch(+t.value)); re(); } else if(t.dataset.lcn){ const c=M.lcases.find(x=>x.id===+t.dataset.lcn); if(c&&t.value.trim()) commit(()=>{ c.name=t.value.trim(); }); } });
    el.addEventListener('click',e=>{ const t=e.target.closest('button'); if(!t) return;
      if(t.dataset.lcnew!=null){ commit(()=>{ const id=newId(); M.lcases.push({id,name:`Load Case ${pad(id)}`,snap:{nodes:{},members:{},pd:{}}}); lcSwitch(id); }); re(); }
      else if(t.dataset.lccopy!=null){ commit(()=>{ const id=newId(); M.lcases.push({id,name:`${lcName(M.lcur)} (copy)`,snap:lcSnap()}); lcSwitch(id); }); re(); }
      else if(t.dataset.lcdel){ const id=+t.dataset.lcdel; commit(()=>{ if(id===M.lcur) lcSwitch(M.lcases.find(c=>c.id!==id).id); M.lcases=M.lcases.filter(c=>c.id!==id); M.combos.forEach(k=>{ delete k.f[id]; }); }); re(); } }); }); }
function dlgCombos(){ lcInit(); const body=()=>`<p style="margin:0">A combination adds the load cases multiplied by their factors. Choose it in the Load Case box to see its results, or "Envelope of combinations" for the largest and smallest values of N, V and M over all of them.</p>
    <table class="mt"><tr><th style="text-align:left">Combination</th>${M.lcases.map(c=>`<th>${esc(c.name)}</th>`).join('')}<th></th></tr>${M.combos.map(k=>`<tr><td style="text-align:left"><input data-kn="${k.id}" value="${esc(k.name)}" style="width:150px;height:21px"></td>${M.lcases.map(c=>`<td><input data-kf="${k.id}:${c.id}" value="${fmtNum(+(k.f[c.id]||0),'f',2)}" style="width:56px"></td>`).join('')}<td><button class="pb" data-kdel="${k.id}">Delete</button></td></tr>`).join('')}</table>
    <div class="btnrow" style="justify-content:flex-start"><button class="pb" data-knew>New combination</button><span class="spacer"></span><button class="pb def" data-close>Close</button></div>`;
  dlg('Load Combinations',body(),el=>{ const re=()=>{ el.innerHTML=body(); }, pad=n=>String(n).padStart(2,'0');
    el.addEventListener('change',e=>{ const t=e.target; if(t.dataset.kn){ const k=M.combos.find(x=>x.id===+t.dataset.kn); if(k&&t.value.trim()) commit(()=>{ k.name=t.value.trim(); }); }
      else if(t.dataset.kf){ const [kid,cid]=t.dataset.kf.split(':').map(Number), k=M.combos.find(x=>x.id===kid), v=pnum(t.value); if(k&&v!=null) commit(()=>{ k.f[cid]=v; }); } });
    el.addEventListener('click',e=>{ const t=e.target.closest('button'); if(!t) return;
      if(t.dataset.knew!=null){ commit(()=>{ const id=Math.max(0,...M.combos.map(k=>k.id))+1; M.combos.push({id,name:`Combination ${pad(id)}`,f:Object.fromEntries(M.lcases.map(c=>[c.id,1]))}); }); re(); }
      else if(t.dataset.kdel){ const id=+t.dataset.kdel; commit(()=>{ M.combos=M.combos.filter(k=>k.id!==id); if(ui.lcView&&ui.lcView.id===id) ui.lcView=null; }); re(); } }); }); }
function renderLcSel(){ lcInit(); const s=$('#lcSel'), opts=M.lcases.map(c=>`<option value="c${c.id}">${esc(c.name)}</option>`).join('')+(M.combos.length?M.combos.map(k=>`<option value="k${k.id}">${esc(k.name)}</option>`).join('')+'<option value="env">Envelope of combinations</option>':'');
  if(s.dataset.o!==opts){ s.innerHTML=opts; s.dataset.o=opts; } const v=ui.lcView; s.value=v&&v.t==='k'?'k'+v.id:v&&v.t==='env'?'env':'c'+M.lcur; s.disabled=ui.res==='il'||(ui.res==='env'&&!(v&&v.t==='env')); }
$('#lcSel').onchange=e=>{ const v=e.target.value;
  if(v[0]==='c'){ const id=+v.slice(1); const was=ui.lcView; ui.lcView=null; if(was&&was.t==='env'&&ui.res==='env'){ ui.res=null; enterResults('diag','M'); } if(id!==M.lcur) commit(()=>lcSwitch(id)); else { if(ui.res) recompute(); renderAll(); } return; }
  if(v[0]==='k'){ ui.lcView={t:'k',id:+v.slice(1)}; ui.fbd=null; if(ui.res==='env'||!ui.res){ ui.res=null; enterResults('diag','NVMDSF'.includes(ui.q)?ui.q:'M'); } else { recompute(); renderAll(); } return; }
  ui.lcView={t:'env'}; enterResults('env','NVM'.includes(ui.q)?ui.q:'M'); };
$('#bLCase').onclick=()=>dlgCases(); $('#bLCmb').onclick=()=>dlgCombos();
