/* ================= Toolbar wiring ================= */
function setTool(t){ if(ui.res) exitResults(); ui.tool=t; ui.pts=[]; ui.zoomStart=null; ui.zoomBox=null; ui.msg=''; renderAll(); }
$$('[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
$$('[data-panel]').forEach(b=>b.onclick=()=>{ ui.panel=b.dataset.panel; ui.creating=null; ui.renaming=null; ui.info=null; renderAll(); });
$$('[data-rmode]').forEach(b=>b.onclick=()=>enterResults(b.dataset.rmode,ui.res==='il'&&b.dataset.rmode==='diag'?ui.q:null));
$$('[data-q]').forEach(b=>b.onclick=()=>{ if(ui.res){ ui.q=b.dataset.q; ui.pq=null; if(ui.res==='il'){ ui.il=null; ui.ilPick=true; } if(ui.res==='env') recompute(); ui.scaleVal={}; ui.pot=0; $('#pot').value=0; ui.msg=''; renderAll(); } else enterResults('diag',b.dataset.q); });
$('#defComp').onchange=e=>{ ui.defComp=e.target.value; if(ui.res==='il'&&ui.q==='D'&&ui.il&&RES&&RES.ok){ ui.il=influence(RES,ui.il.tid,ui.il.xs,'D'); ilTrainCalc(); ui.scaleVal={}; ui.msg=''; renderAll(); return; } draw(); };
$('#trainSel').onchange=e=>{ M.cur.train=e.target.value||null; save();
  if(ui.res==='il'&&M.cur.train&&RES&&RES.ok&&!ilTrainPath(RES)){ msgBox(IL_TRAIN_ALERT); }
  if(ui.res==='il'){ ilTrainCalc(); ui.msg=''; } renderAll(); };
$('#bTrain').onclick=()=>{ ui.panel='train'; ui.creating=null; ui.renaming=null; ui.info=null; renderAll(); };
$('#bIlPick').onclick=()=>{ ui.ilPick=!ui.ilPick; ui.msg=''; renderTop(); };
$('#pot').oninput=e=>{ ui.pot=+e.target.value; renderTop(); draw(); };
$('#modeBox').addEventListener('change',e=>{ if(e.target.id!=='scaleIn') return; const v=pnum(e.target.value); if(v>0){ const k=ui.res==='il'?'IL'+ui.q:ui.res==='env'?'E'+ui.q:ui.q; ui.scaleVal[k]=v; ui.pot=0; $('#pot').value=0; draw(); renderTop(); } });
$('#bKbd').onclick=()=>{ ui.kbd=!ui.kbd; if(ui.res) exitResults(); renderAll(); if(ui.kbd){ const f=$('#kd [data-kv]'); if(f){ f.focus(); f.select(); } } };
$('#bDel').onclick=deleteSel;
$('#bTrf').onclick=()=>{ if(ui.res&&!trfInRes()) return; ui.panel=ui.panel==='trf'?'mat':'trf'; ui.info=null; ui.trfPts=[]; if(!ui.res) ui.tool='select'; renderAll(); };
$('#bRedraw').onclick=()=>draw(); $('#bFit').onclick=fit; $('#bZin').onclick=()=>zoomAt(W/2,H/2,1.25); $('#bZout').onclick=()=>zoomAt(W/2,H/2,.8);
$('#bUndo').onclick=undo; $('#bRedo').onclick=redo;
$('#bNew').onclick=()=>fileNew(); $('#bOpen').onclick=()=>fileOpen(); $('#bSave').onclick=()=>fileSave(); $('#bClip').onclick=()=>exportClip();
$('#bStepDiv').onclick=()=>{ M.opt.stepMode='div'; save(); renderTop(); draw(); if(ui.info) renderSide(); };
$('#bStepStart').onclick=()=>{ M.opt.stepMode='start'; save(); renderTop(); draw(); if(ui.info) renderSide(); };
$('#step').onchange=e=>{ const v=pnum(e.target.value); if(v!=null&&v>=0){ M.step=fromD('len',v); save(); } renderTop(); draw(); if(ui.info) renderSide(); };
$('#gOn').onchange=e=>{ M.grid.on=e.target.checked; save(); renderTop(); draw(); }; $('#gSnap').onchange=e=>{ M.grid.snap=e.target.checked; save(); };
$('#gX').onchange=e=>{ const v=pnum(e.target.value); if(v>0) M.grid.dx=fromD('len',v); save(); renderTop(); draw(); };
$('#gY').onchange=e=>{ const v=pnum(e.target.value); if(v>0) M.grid.dy=fromD('len',v); save(); renderTop(); draw(); };
const setView=(w,h)=>{ const cx=(W/2-view.ox)/view.s, cy=(view.oy-H/2)/view.s; view.s=Math.min(W/w,H/h); view.ox=W/2-cx*view.s; view.oy=H/2+cy*view.s; draw(); };
$('#vH').onchange=e=>{ const v=pnum(e.target.value); if(v>0) setView(fromD('len',v),1e30); };
$('#vV').onchange=e=>{ const v=pnum(e.target.value); if(v>0) setView(1e30,fromD('len',v)); };

window.addEventListener('keyup',e=>{ if(e.key===' ') spaceDown=false; });
window.addEventListener('keydown',e=>{ if(e.key===' '&&!/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)){ spaceDown=true; e.preventDefault(); }
  const t=e.target; if(t.matches&&t.matches('input,select,textarea')) return;
  if(!$('#ov').hidden){ if(e.key==='Escape') closeDlg(); return; }
  const k=e.key, mod=e.ctrlKey||e.metaKey;
  if(mod&&k.toLowerCase()==='z'){ e.preventDefault(); undo(); return; } if(mod&&k.toLowerCase()==='y'){ e.preventDefault(); redo(); return; }
  if(mod&&k.toLowerCase()==='c'){ e.preventDefault(); exportClip(); return; }
  if(mod&&k.toLowerCase()==='n'){ e.preventDefault(); fileNew(); return; } if(mod&&k.toLowerCase()==='o'){ e.preventDefault(); fileOpen(); return; }
  if(mod&&k.toLowerCase()==='s'){ e.preventDefault(); fileSave(); return; } if(mod&&k.toLowerCase()==='p'){ e.preventDefault(); printModel(); return; } if(mod) return;
  if(k==='Escape'){ closeMenu(); if(ui.trfPts.length){ ui.trfPts=[]; draw(); return; } if(ui.pts.length||ui.zoomStart){ ui.pts=[]; ui.zoomStart=null; ui.zoomBox=null; ui.msg=''; renderAll(); } else setTool('select'); return; }
  const map={m:'member',n:'node',d:'dim',z:'zoom'}; const l=k.toLowerCase();
  if(map[l]) setTool(map[l]); else if(l==='k') $('#bKbd').click(); else if(l==='t') $('#bTrf').click(); else if(l==='r') draw(); else if(l==='f') fit();
  else if(k==='+'||k==='=') zoomAt(W/2,H/2,1.25); else if(k==='-') zoomAt(W/2,H/2,.8); else if(k==='Delete'||k==='Backspace'){ e.preventDefault(); deleteSel(); }
});

/* Animated deformed shape (not in Ftool 4.01): the drawn displacements swing as sin(2πt/T), T = 1.6 s */
$('#bAnim').onclick=()=>{ ui.anim=!ui.anim; ui.animK=1; renderTop(); if(!ui.anim){ draw(); return; } const t0=performance.now();
  const step=now=>{ if(!ui.anim||ui.res!=='diag'||ui.q!=='D'){ ui.anim=false; ui.animK=1; renderTop(); draw(); return; } ui.animK=Math.sin(2*Math.PI*(now-t0)/1600); draw(); setTimeout(()=>step(performance.now()),33); };
  step(t0); };
