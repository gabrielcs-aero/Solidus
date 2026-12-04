/* ================= Boot ================= */
(function boot(){
  paintIcons();
  try{ const o=JSON.parse([LS,...LS_OLDS].map(k=>localStorage.getItem(k)).find(Boolean)||'null'); if(o&&o.v===2&&Array.isArray(o.nodes)) M=migrate(o); }catch(e){}
  if(!M){ exampleModel(); ui.msg='New to Solidus? Help > Getting Started builds a beam step by step.'; }
  new ResizeObserver(resize).observe($('#stage')); resize(); renderAll();
})();
window.__solidus={vecRecord,toSVG,toDXF,profTables,profList,profRec,profProps,toS:(x,y)=>toS(x,y),computeEnv,envAt,envSetup,envTrain,envIL,trainPath,defaultTrainPath,trainLayout,ilTrainCalc,analyze,buildSystem,influence,secCalc,secWidth,secBreaks,secGeom,orientOps,parseFtl,writeFtl,sectionStress,classify,newModel,exampleModel,get M(){return M;},set M(v){M=v;},ui};
