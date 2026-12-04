/* ================= Boot ================= */
(function boot(){
  paintIcons();
  tabsBoot();   /* saved tabs, else the older single-model keys, else the example (22a-tabs) */
  new ResizeObserver(resize).observe($('#stage')); resize(); renderAll();
})();
window.__solidus={vecRecord,toSVG,toDXF,profTables,profList,profRec,profProps,toS:(x,y)=>toS(x,y),computeEnv,envAt,envSetup,envTrain,envIL,trainPath,defaultTrainPath,trainLayout,ilTrainCalc,analyze,buildSystem,influence,secCalc,secWidth,secBreaks,secGeom,orientOps,parseFtl,writeFtl,sectionStress,classify,newModel,exampleModel,get M(){return M;},set M(v){M=v;},ui};
