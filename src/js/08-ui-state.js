/* ================= UI state ================= */
const ui={tool:'none',kbd:false,panel:'mat',res:null,q:'M',defComp:'Dy',sel:{t:null,ids:new Set()},pts:[],trfPts:[],hover:null,info:null,msg:'',
  scaleVal:{},pot:0,il:null,ilPick:true,undo:[],redo:[],creating:null,renaming:false,trf:{tab:'move',on:false,keep:false,leave:false,desel:false,tol:.01,dx:0,dy:0,x:0,y:0,ang:0,f:0,x1:0,y1:0,x2:0,y2:0}};
let RES=null;
const cv=$('#cv'); let ctx=cv.getContext('2d');   /* let: the vector exports swap in a recording context */
let view={ox:0,oy:0,s:60},W=0,H=0,dpr=1;
const toS=(x,y)=>[view.ox+x*view.s,view.oy-y*view.s], toW=(sx,sy)=>[(sx-view.ox)/view.s,(view.oy-sy)/view.s];
const PAL={
  white:{bg:'#FFFFFF',grid:'#6F6F6F',mem:'#666600',node:'#3C3C00',sel:'#FF0000',load:'#0000A0',sup:'#006600',therm:'#00007B',dim:'#000000',diag:'#0000FF',rmem:'#666600',val:'#E00000',react:'#660000',fence:'#FF0000',cross:'#00A000',hint:'#FF8000'},
  gray:{bg:'#C8C8C8',therm:'#00007B',grid:'#5A5A5A',mem:'#5A5A00',node:'#2A2A00',sel:'#D00000',load:'#00007A',sup:'#005A00',dim:'#000000',diag:'#0000C8',rmem:'#4A4A00',val:'#B00000',react:'#600000',fence:'#D00000',cross:'#007000',hint:'#B05000'},
  black:{bg:'#000000',therm:'#8080FF',grid:'#8C8C8C',mem:'#FFFF00',node:'#FFFF9A',sel:'#FF5050',load:'#00FFFF',sup:'#00FF00',dim:'#FFFFFF',diag:'#8C8CFF',rmem:'#CCCC00',val:'#FF6A6A',react:'#FF8C8C',fence:'#FF5050',cross:'#50FF50',hint:'#FFA040'},
  mono:{bg:'#FFFFFF',therm:'#000000',grid:'#7A7A7A',mem:'#000000',node:'#000000',sel:'#FF0000',load:'#000000',sup:'#000000',dim:'#000000',diag:'#000000',rmem:'#000000',val:'#000000',react:'#000000',fence:'#FF0000',cross:'#00A000',hint:'#000000'}};
const C=()=>PAL[M.disp.bg]||PAL.white;
const SZ={S:.75,M:1,L:1.35}, sz=k=>SZ[M.opt[k]]||1;
const FONT=()=>`${Math.round(11*sz('text'))}px Arial, Helvetica, sans-serif`;

function save(){ tabSaveCur(); }   /* the active tab's key (22a-tabs) */
function pushUndo(){ tabDirty(true); ui.undo.push(JSON.stringify(M)); if(ui.undo.length>100) ui.undo.shift(); ui.redo=[]; }
function changed(){ save(); if(ui.res) recompute(); renderAll(); }
function commit(fn){ pushUndo(); fn(); changed(); }
function undo(){ if(!ui.undo.length) return; ui.redo.push(JSON.stringify(M)); M=JSON.parse(ui.undo.pop()); clearSel(); changed(); }
function redo(){ if(!ui.redo.length) return; ui.undo.push(JSON.stringify(M)); M=JSON.parse(ui.redo.pop()); clearSel(); changed(); }
function clearSel(){ ui.sel={t:null,ids:new Set(),dims:new Set()}; }
function selMembers(){ return ui.sel.t==='m'?[...ui.sel.ids].map(memById).filter(Boolean):[]; }
function selNodes(){ return ui.sel.t==='n'?[...ui.sel.ids].map(nodeById).filter(Boolean):[]; }

