/* ================= Units & number formatting (internal: kN, m) ================= */
// Categories, unit lists, factors and SI defaults as in Ftool's Units & Number Formatting dialog (1 tf = 9.81 kN, as Ftool uses).
const LEN_U={m:1,cm:.01,mm:.001}, TF=9.81;
const perLen=(f,lu)=>Object.fromEntries(Object.entries(lu).flatMap(([l,lv])=>Object.entries(f).map(([fu,fv])=>[`${fu}/${l}`,fv/lv])));
const FORCE_U={kN:1,N:.001,tf:TF};
const MOM_U=Object.fromEntries(Object.entries(LEN_U).flatMap(([l,lv])=>Object.entries(FORCE_U).map(([fu,fv])=>[fu+l,fv*lv])));
const UC={
  len:['Length',LEN_U,'m',['f',2]],
  disp:['Displacement',LEN_U,'mm',['e',3]],
  rot:['Rotation',{rad:1,deg:Math.PI/180},'rad',['e',3]],
  sec:['Section Sizes',LEN_U,'mm',['f',0]],
  area:['Section Area',{'m²':1,'cm²':1e-4,'mm²':1e-6},'mm²',['e',4]],
  inertia:['Section Inertia',{'m⁴':1,'cm⁴':1e-8,'mm⁴':1e-12},'mm⁴',['e',4]],
  force:['Force',FORCE_U,'kN',['f',1]],
  moment:['Moment',MOM_U,'kNm',['f',1]],
  dist:['Distrib. Load',perLen(FORCE_U,LEN_U),'kN/m',['f',2]],
  temp:['Temperature',{'°C':1},'°C',['f',0]],
  E:['Elastic Param.',{'kN/m²':1,Pa:.001,'tf/m²':TF,'kN/cm²':1e4,'N/cm²':10,'tf/cm²':TF*1e4,GPa:1e6,MPa:1e3,'tf/mm²':TF*1e6},'MPa',['f',0]],
  gamma:['Specific Weight',perLen(FORCE_U,{'m³':1,'cm³':1e-6,'mm³':1e-9}),'kN/m³',['f',1]],
  alpha:['Thermal Expan.',{'/°C':1},'/°C',['f',6]],
  spring:['Translat. Spring',perLen(FORCE_U,LEN_U),'kN/m',['e',3]],
  rspring:['Rotation Spring',{...perLen(MOM_U,{rad:1}),...perLen(MOM_U,{deg:Math.PI/180})},'kNm/rad',['e',3]],
  ilF:['Force Infl. Line',{'':1},'',['f',4]],
  ilM:['Moment Infl. Line',LEN_U,'m',['f',4]],
  stress:['Stress',{MPa:1000,'kN/m²':1,'kN/cm²':1e4,GPa:1e6},'MPa',['f',2]],
  nu:['Poisson ratio',{'':1},'',['f',2]],
};
// Groups of the Units dialog, in Ftool's order. Stress is FOpenTool's own (section stresses).
const UC_GROUPS=[['len','disp','rot'],['sec','area','inertia'],['force','moment','dist','temp'],['E','gamma','alpha'],['spring','rspring'],['ilF','ilM'],['stress']];
const UNAME={m:'meter [ m ]',cm:'centimeter [ cm ]',mm:'millimeter [ mm ]',rad:'radian [ rad ]',deg:'degree [ deg ]',kN:'kilo-Newton [ kN ]',N:'Newton [ N ]',tf:'ton (weight) [ tf ]','°C':'centigrade [ °C ]',
  'kN/m²':'kilo-Pascal [ kN/m² ]',Pa:'Pascal [ Pa (N/m²) ]',GPa:'giga-Pascal [ GPa (kN/mm²) ]',MPa:'mega-Pascal [ MPa (N/mm²) ]','m⁴':'[ m^4 ]','cm⁴':'[ cm^4 ]','mm⁴':'[ mm^4 ]','/°C':'[ 1/°C ]','':'[  ]'};
const uName=u=>UNAME[u]||`[ ${u} ]`;
const FMTS=[0,1,2,3,4,5,6].map(d=>['f',d]).concat([0,1,2,3,4,5,6].map(d=>['e',d]));
const fmtName=(f,d)=>(d?'x.'+'x'.repeat(d):'x')+(f==='e'?' e±xx':'');
function defUnits(preset){ const u={}; for(const [k,v] of Object.entries(UC)) u[k]={u:v[2],f:v[3][0],d:v[3][1]};
  if(preset==='kNm'){ // Ftool's kN-m button
    Object.assign(u.disp,{u:'m'}); Object.assign(u.sec,{u:'m',f:'f',d:2}); Object.assign(u.area,{u:'m²',f:'f',d:4}); Object.assign(u.inertia,{u:'m⁴',f:'f',d:6});
    Object.assign(u.E,{u:'kN/m²',f:'e',d:3}); Object.assign(u.stress,{u:'kN/m²',f:'e',d:3}); }
  return u; }
const fac=c=>UC[c][1][M.units[c].u]??1;
const U=c=>M.units[c].u;
const toD=(c,v)=>v/fac(c), fromD=(c,v)=>v*fac(c);
function fmtNum(v,f,d){ if(v==null||!isFinite(v)) return '';
  if(f==='e'){ let s=v.toExponential(d); s=s.replace(/e([+-])(\d)$/,'e$10$2'); return s; }
  let s=v.toFixed(d); if(/^-0\.?0*$/.test(s)) s=s.slice(1); return s; }
const fq=(c,v)=>fmtNum(toD(c,v),M.units[c].f,M.units[c].d);
const fqu=(c,v)=>`${fq(c,v)} ${U(c)}`.trim();
const pnum=s=>{ const v=parseFloat(String(s).trim().replace(',','.')); return isFinite(v)?v:null; };
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

