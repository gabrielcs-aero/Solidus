/* ================= Keyboard mode dialog ================= */
// Ftool's keyboard input dialogs: "Member input" (Absolute / Incremental tabs), "Node input" and "Dimension line input".
// After OK the member dialog continues from the last end point, as in Ftool.
function renderKbd(){ const kd=$('#kd'); const on=ui.kbd&&!ui.res&&['member','node','dim'].includes(ui.tool); kd.hidden=!on; if(!on) return;
  const v=ui.kv||(ui.kv={x1:0,y1:0,x2:0,y2:0,dx:0,dy:0,rx:0,ry:0,tol:.001,tab:'abs'});
  const f=(l,k)=>`<label>${l}</label><input data-kv="${k}" value="${k==='tol'?fmtNum(toD('len',v.tol),'f',4):fq('len',v[k])}"><span>${U('len')}</span>`;
  const grid=rows=>`<div class="g" style="grid-template-columns:auto 76px auto">${rows.map(r=>f(...r)).join('')}</div>`, tol=['Tolerance:','tol'];
  let title, body;
  if(ui.tool==='member'){ title='Member input'; const inc=v.tab==='inc';
    body=`<div class="tabsv"><div class="vt" role="tablist"><button role="tab" aria-selected="${!inc}" data-kact="tab:abs">Absolute</button><button role="tab" aria-selected="${inc}" data-kact="tab:inc">Incremental</button></div>
      <fieldset><legend>Enter with member coordinates:</legend>${grid([['1st Node X:','x1'],['1st Node Y:','y1'],inc?['Incr. DX:','dx']:['2nd Node X:','x2'],inc?['Incr. DY:','dy']:['2nd Node Y:','y2'],tol])}</fieldset></div>`; }
  else if(ui.tool==='node'){ title='Node input'; body=`<fieldset><legend>Node coordinates:</legend>${grid([['X:','x1'],['Y:','y1'],tol])}</fieldset>`; }
  else { title='Dimension line input'; body=`<fieldset><legend>Dimension line parameters:</legend>${grid([['Point 1 X:','x1'],['Point 1 Y:','y1'],['Point 2 X:','x2'],['Point 2 Y:','y2'],['Ref.Pt. X:','rx'],['Ref.Pt. Y:','ry'],tol])}</fieldset>`; }
  kd.innerHTML=`<div class="ttl">${title}</div>${body}<div class="btnrow" style="gap:20px"><button class="pb def" data-kact="ok">OK</button><button class="pb" data-kact="cancel">Cancel</button></div>`; }
function kbdRead(){ const v=ui.kv; $$('#kd [data-kv]').forEach(i=>{ const n=pnum(i.value); if(n!=null) v[i.dataset.kv]=fromD('len',n); }); }
$('#kd').addEventListener('click',e=>{ const b=e.target.closest('[data-kact]'); if(!b) return; const a=b.dataset.kact;
  if(a.startsWith('tab:')){ kbdRead(); ui.kv.tab=a.slice(4); renderKbd(); return; }
  if(a==='cancel'){ ui.kbd=false; renderAll(); return; } kbdOk(); });
$('#kd').addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); kbdOk(); } if(e.key==='Escape'){ ui.kbd=false; renderAll(); } });
function kbdOk(){ kbdRead(); const v=ui.kv, tol=Math.max(v.tol,1e-9);
  if(ui.tool==='member'){ if(v.tab==='inc'){ insertMember({x:v.x1,y:v.y1},{x:v.x1+v.dx,y:v.y1+v.dy},tol); v.x1+=v.dx; v.y1+=v.dy; }
    else { insertMember({x:v.x1,y:v.y1},{x:v.x2,y:v.y2},tol); const dx=v.x2-v.x1,dy=v.y2-v.y1; v.x1=v.x2; v.y1=v.y2; v.x2+=dx; v.y2+=dy; } }
  else if(ui.tool==='node') insertNode({x:v.x1,y:v.y1},tol);
  else insertDim({x:v.x1,y:v.y1},{x:v.x2,y:v.y2},{x:v.rx,y:v.ry});
  renderKbd(); const first=$('#kd [data-kv]'); if(first){ first.focus(); first.select(); } }

