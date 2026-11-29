/* ================= Results control ================= */
function recompute(){ RES=lcResults(); if(!RES.ok){ ui.msg=RES.error; return; } if(ui.res==='env'&&ui.lcView&&ui.lcView.t==='env'){ ui.env=cmbEnv(RES,ui.q); if(!ui.env){ ui.lcView=null; exitResults(); ui.tool='select'; } return; } if(ui.res==='env'){ const tr=item('train',M.cur.train); ui.env=tr?computeEnv(RES,ui.envPath||[],tr,ui.q):null; if(!ui.env){ exitResults(); ui.tool='select'; return; } } if(ui.res==='il'&&ui.il){ const T=RES.rm.get(ui.il.tid); ui.il=T?influence(RES,ui.il.tid,Math.min(ui.il.xs,T.L),ui.q):null; } if(ui.res==='il') ilTrainCalc(); }
function enterResults(mode,q){
  if(mode!=='env'&&ui.lcView&&ui.lcView.t==='env') ui.lcView=null;
  if(mode==='env'&&ui.lcView&&ui.lcView.t==='env'){ if(!q&&'DSF'.includes(ui.q)) ui.q='M'; }
  else if(mode==='env'){ // as in Ftool: a target load train and a continuous path of selected members are needed
    if(!item('train',M.cur.train)){ msgBox('It is not possible to get load-train envelopes.\n\nSelect target load-train.'); return; }
    const ids=selMembers().map(m=>m.id), S=buildSystem(M); if(S.error){ ui.msg=S.error; renderTop(); return; }
    if(!trainPath(analyze(M),ids)){ msgBox('It is not possible to get load-train envelopes.\n\nSelect members forming a continuous load-train path.\nThen press button (axial, shear, or bending)\nfor target load-train envelopes.'); return; }
    ui.envPath=ids; if(!q&&'DSF'.includes(ui.q)) ui.q='M'; }
  if(mode==='il'){ const ids=selMembers().map(m=>m.id); ui.ilPath=ids;
    if(item('train',M.cur.train)){ // as in Ftool: with a target train the influence line needs a load-train path
      const S=analyze(M); if(!S.ok){ ui.msg=S.error; renderTop(); return; }
      if(!(ids.length?trainPath(S,ids):defaultTrainPath(S))){ clearSel(); msgBox(IL_TRAIN_ALERT); renderAll(); return; } } }
  ui.pq=null; if(q) ui.q=q; ui.res=mode; if(mode==='il'&&'DSF'.includes(ui.q)) ui.q='M'; ui.scaleVal={}; ui.pot=0; $('#pot').value=0; ui.tool='results'; ui.pts=[]; ui.info=null; recompute();
  if(mode==='il'&&!ui.il){ ui.ilPick=true; } renderAll(); }
function exitResults(){ ui.lcView=null; ui.fbd=null; ui.pq=null; ui.res=null; ui.il=null; ui.ilTr=null; ui.env=null; RES=null; ui.info=null; $('#ssv').hidden=true; }
function resMsg(){ if(!RES||!RES.ok) return RES?RES.error:''; const w=RES.warn&&RES.warn.length?RES.warn[0]+'  ':'';
  if(ui.res==='diag'&&ui.q==='F') return w+(ui.fbd?(ui.fbd.t==='tc'?`Method of sections: members ${ui.fbd.ids.join(', ')} cut. Shift+click members to change the cut.`:`Free-body diagram of ${ui.fbd.t==='m'?`member ${ui.fbd.id}, cut at x = ${fqu('len',ui.fbd.x)}`:`node ${ui.fbd.id}`}. Click another point, member or node, or empty space for the whole structure.`):`Free-body diagram of the whole structure. Click a member (sets a cut there) or a node to isolate it.${M.opt.truss?' Shift+click members to cut the truss (method of sections).':''}`);
  if(ui.res==='diag'&&ui.q==='S') return w+(ui.cut?'Section stresses shown. Click another point on a member to move the cut.':'Select a point on a member to see the stresses in its cross-section.')+((ui.sAlong??'nl')!=='none'?' Along the members: red tension, blue compression.':'');
  return w+resMsgBase(); }
function resMsgBase(){ const nm={N:'axial force',V:'shear force',M:'bending moment',D:'deformed configuration'}[ui.q];
  if(ui.res==='env') return `Select a point on a member to get ${nm} envelope results${ui.lcView&&ui.lcView.t==='env'?' (all load combinations)':''}.`;
  if(ui.res==='il'){ const il=ui.il, T=il&&RES.rm.get(il.tid);
    if(T&&ui.ilTr) return ilTrainMsg();
    if(T&&ui.ilPick) return `${nm[0].toUpperCase()+nm.slice(1)} influence line for section at local pos.: x = ${fqu('len',il.xs)}  L = ${fqu('len',T.L)}`;
    return ui.ilPick?`Indicate a member section for which to display a ${nm} influence line.`:`Select a point on a member to get the ${nm} influence line value.`; }
  return `Select a point on a member to get ${nm} result.`; }

