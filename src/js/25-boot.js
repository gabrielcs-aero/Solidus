/* ================= Boot ================= */
(function boot(){
  paintIcons();
  try{ const o=JSON.parse(localStorage.getItem(LS)||localStorage.getItem(LS_OLD)||'null'); if(o&&o.v===2&&Array.isArray(o.nodes)) M=migrate(o); }catch(e){}
  if(!M) exampleModel();
  new ResizeObserver(resize).observe($('#stage')); resize(); renderAll();
})();
window.__fopentool={vecRecord,toSVG,toDXF,profTables,profList,profRec,profProps,toS:(x,y)=>toS(x,y),computeEnv,envAt,envSetup,envTrain,envIL,trainPath,defaultTrainPath,trainLayout,ilTrainCalc,analyze,buildSystem,influence,secCalc,secWidth,secBreaks,secGeom,orientOps,parseFtl,writeFtl,sectionStress,classify,newModel,exampleModel,get M(){return M;},set M(v){M=v;},ui};
