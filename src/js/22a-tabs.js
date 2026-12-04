
/* ================= Model tabs (Solidus; Ftool opens one model per window) =================
   One record per tab: {id, name, dirty, M, undo, redo, view, res, q, sel}. The globals M, ui.undo/redo, view and fileName always belong
   to the active tab; tabStash() copies them into its record, tabLoad() points them at another. Storage: one key per tab
   (`solidus.tab.<id>` = {name, dirty, model}) and the order in `solidus.tabs`, so two windows editing different tabs never overwrite each
   other; each window keeps its own active tab in sessionStorage. A storage event on the active tab's key means another window changed it. */
const LS_TABS='solidus.tabs', LS_TAB='solidus.tab.', SS_ACTIVE='solidus.active';
const tabs={list:[],cur:null,seq:1,openName:null,warned:false};
const curTab=()=>tabs.list.find(t=>t.id===tabs.cur);
const tabEmpty=t=>!t.M.nodes.length&&!t.M.members.length&&!t.M.dims.length;
function tabNewId(){ let id; do id='t'+Date.now().toString(36)+(tabs.seq++); while(tabs.list.some(t=>t.id===id)); return id; }
function tabUntitled(){ const used=new Set(tabs.list.map(t=>t===curTab()?fileName:t.name)); if(!used.has('untitled')) return 'untitled'; let k=2; while(used.has(`untitled (${k})`)) k++; return `untitled (${k})`; }
function tabMake(model,name){ return {id:tabNewId(),name,dirty:false,M:model,undo:[],redo:[],view:null,res:null,q:'M',sel:null}; }
function tabStash(){ const t=curTab(); if(!t) return; Object.assign(t,{M,name:fileName,undo:ui.undo,redo:ui.redo,view:{...view},res:ui.res==='diag'?'diag':null,q:ui.q,sel:ui.sel.t?{t:ui.sel.t,ids:[...ui.sel.ids]}:null}); }
function tabLoad(t){ closeMenu(); if(typeof closeDlg==='function'&&!$('#ov').hidden) closeDlg(); exitResults(); tabs.cur=t.id; M=t.M; ui.undo=t.undo; ui.redo=t.redo; fileName=t.name;
  clearSel(); ui._selKey=null; ui.info=null; ui.creating=null; ui.renaming=null; ui.cut=null; ui.pts=[]; ui.trfPts=[]; ui.msg=''; if(ui.tool==='results') ui.tool='select';
  if(t.view) Object.assign(view,t.view); else fit();
  if(t.sel) ui.sel={t:t.sel.t,ids:new Set(t.sel.ids.filter(id=>t.sel.t==='n'?nodeById(id):memById(id))),dims:new Set()};
  try{ sessionStorage.setItem(SS_ACTIVE,t.id); }catch(e){}
  if(t.res&&M.members.length){ enterResults(t.res,t.q); } else { ui.q=t.q||ui.q; renderAll(); } }
function tabSwitch(id){ if(id===tabs.cur) return; const t=tabs.list.find(x=>x.id===id); if(!t) return; tabStash(); tabLoad(t); }
function tabCycle(d){ if(tabs.list.length<2) return; const i=tabs.list.findIndex(t=>t.id===tabs.cur); tabSwitch(tabs.list[(i+d+tabs.list.length)%tabs.list.length].id); }
/* a new tab, or the current one when it is an empty untitled model nobody changed */
function tabOpenNew(model,name){ const c=curTab(); tabStash();
  if(c&&tabEmpty(c)&&!c.dirty&&/^untitled/.test(c.name)){ c.M=model; c.name=name||c.name; c.undo=[]; c.redo=[]; c.view=null; c.res=null; c.sel=null; tabLoad(c); }
  else { const t=tabMake(model,name||tabUntitled()); const i=tabs.list.findIndex(x=>x.id===tabs.cur); tabs.list.splice(i+1,0,t); tabLoad(t); }
  save(); tabSaveList(); }
function tabClose(id,force){ const t=tabs.list.find(x=>x.id===id); if(!t) return; const nm=t.id===tabs.cur?fileName:t.name, dirty=t.id===tabs.cur?curTab().dirty:t.dirty;
  if(dirty&&!force){ if(t.id!==tabs.cur) tabSwitch(t.id);
    dlg('Solidus',`<p style="margin:0">Save changes to ${esc(nm)}?</p><div class="btnrow"><button class="pb def" id="tcSave">Save...</button><button class="pb" id="tcDrop">Close without saving</button><button class="pb" data-close>Cancel</button></div>`,
      b=>{ b.querySelector('#tcSave').onclick=()=>{ closeDlg(); fileSave(); }; b.querySelector('#tcDrop').onclick=()=>{ closeDlg(); tabClose(id,true); }; }); return; }
  const i=tabs.list.indexOf(t); try{ localStorage.removeItem(LS_TAB+t.id); }catch(e){}
  if(tabs.list.length===1){ t.M=newModel(); Object.assign(t,{name:'untitled',dirty:false,undo:[],redo:[],view:null,res:null,sel:null}); tabLoad(t); }
  else { tabs.list.splice(i,1); if(t.id===tabs.cur) tabLoad(tabs.list[Math.min(i,tabs.list.length-1)]); }
  tabSaveList(); save(); renderAll(); }
function tabSaveList(){ try{ localStorage.setItem(LS_TABS,JSON.stringify(tabs.list.map(t=>t.id))); }catch(e){} }
function tabSaveCur(){ const t=curTab(); if(!t) return; t.name=fileName; try{ localStorage.setItem(LS_TAB+t.id,JSON.stringify({name:t.name,dirty:t.dirty,model:M})); }catch(e){} }
function tabDirty(on){ const t=curTab(); if(t&&t.dirty!==on){ t.dirty=on; renderTabs(); } }
function tabRead(id){ try{ const o=JSON.parse(localStorage.getItem(LS_TAB+id)||'null'); if(o&&o.model&&o.model.v===2&&Array.isArray(o.model.nodes)){ const t=tabMake(migrate(o.model),o.name||'untitled'); t.id=id; t.dirty=!!o.dirty; return t; } }catch(e){} return null; }
/* boot: the saved tabs, else the older single-model keys into the first tab, else the built-in example */
function tabsBoot(){ let ids=[]; try{ ids=JSON.parse(localStorage.getItem(LS_TABS)||'[]'); }catch(e){}
  tabs.list=(Array.isArray(ids)?ids:[]).map(tabRead).filter(Boolean);
  if(!tabs.list.length){ let m=null; try{ const o=JSON.parse([LS,...LS_OLDS].map(k=>localStorage.getItem(k)).find(Boolean)||'null'); if(o&&o.v===2&&Array.isArray(o.nodes)) m=migrate(o); }catch(e){}
    let first=false; if(!m){ exampleModel(); m=M; first=true; } tabs.list=[tabMake(m,first?'example':'untitled')]; if(first) ui.msg='New to Solidus? Help > Getting Started builds a beam step by step.'; }
  let a=null; try{ a=sessionStorage.getItem(SS_ACTIVE); }catch(e){} const t=tabs.list.find(x=>x.id===a)||tabs.list[0];
  tabs.cur=t.id; M=t.M; fileName=t.name; ui.undo=t.undo; ui.redo=t.redo; try{ sessionStorage.setItem(SS_ACTIVE,t.id); }catch(e){} tabSaveList(); tabSaveCur(); }
function renderTabs(){ const el=$('#mtabs'); if(!el) return; const c=curTab(); if(c) c.name=fileName;
  el.innerHTML=tabs.list.map(t=>`<div class="mtab" role="tab" data-tab="${t.id}" aria-selected="${t.id===tabs.cur}" title="${esc(t.name)}${t.dirty?' (modified)':''}"><span>${esc(t.name)}${t.dirty?' *':''}</span><button class="mtx" data-tabx="${t.id}" aria-label="Close ${esc(t.name)}" title="Close">✕</button></div>`).join('')
    +`<button class="mtadd" id="mtAdd" title="New model in a new tab (File > New)" aria-label="New tab">+</button>`;
  document.title=(c?c.name+(c.dirty?' *':'')+' - ':'')+'Solidus'; }
$('#mtabs').addEventListener('click',e=>{ const x=e.target.closest('[data-tabx]'); if(x){ e.stopPropagation(); tabClose(x.dataset.tabx); return; }
  if(e.target.closest('#mtAdd')){ fileNew(); return; } const t=e.target.closest('[data-tab]'); if(t) tabSwitch(t.dataset.tab); });
$('#mtabs').addEventListener('auxclick',e=>{ const t=e.target.closest('[data-tab]'); if(t&&e.button===1){ e.preventDefault(); tabClose(t.dataset.tab); } });
/* Ctrl+Tab / Ctrl+Shift+Tab (most browsers keep these for their own tabs; Ctrl+Alt+PageDown / PageUp always reach the page) */
window.addEventListener('keydown',e=>{ if(!e.ctrlKey) return; if(e.key==='Tab'){ e.preventDefault(); tabCycle(e.shiftKey?-1:1); } else if(e.altKey&&(e.key==='PageDown'||e.key==='PageUp')){ e.preventDefault(); tabCycle(e.key==='PageDown'?1:-1); } });
/* another window: a new or closed tab updates the list; a change to the tab shown here gets a warning */
window.addEventListener('storage',e=>{ if(!e.key) return;
  if(e.key===LS_TABS){ let ids=[]; try{ ids=JSON.parse(e.newValue||'[]'); }catch(_){ return; } tabStash();
    const keep=tabs.list.filter(t=>ids.includes(t.id)||t.id===tabs.cur), add=ids.filter(id=>!keep.some(t=>t.id===id)).map(tabRead).filter(Boolean);
    tabs.list=[...keep,...add].sort((a,b)=>(ids.indexOf(a.id)+1||1e9)-(ids.indexOf(b.id)+1||1e9)); renderTabs(); return; }
  if(e.key.startsWith(LS_TAB)){ const id=e.key.slice(LS_TAB.length);
    if(id===tabs.cur){ if(e.newValue){ ui.msg=`${fileName} was changed in another window. The two copies will overwrite each other; close it in one of them.`; renderTop(); } }
    else { const t=tabs.list.find(x=>x.id===id), n=e.newValue&&tabRead(id); if(!n) return;
      if(t){ t.M=n.M; t.name=n.name; t.dirty=n.dirty; t.view=null; t.undo=[]; t.redo=[]; }
      else { let ids=[]; try{ ids=JSON.parse(localStorage.getItem(LS_TABS)||'[]'); }catch(_){} if(!ids.includes(id)) return; tabs.list.push(n); tabs.list.sort((a,b)=>(ids.indexOf(a.id)+1||1e9)-(ids.indexOf(b.id)+1||1e9)); }
      renderTabs(); } } });
