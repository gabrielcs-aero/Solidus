/* ================= Model ================= */
let M=null;
function defDisplay(){ return {bg:'white',dims:true,orient:false,sups:true,loadEdit:true,loadRes:false,loadVal:true,resVal:true,stepLines:false,stepVal:false,transv:false,mSign:false,reac:false,reacVal:false,nodeNum:false,memNum:false}; }
function newModel(){ return {v:2,units:defUnits('SI'),disp:defDisplay(),opt:{sup:'M',hinge:'M',load:'M',text:'S',mPos:'tension',ilPos:'lower',truss:false,stepMode:'div',envStatic:true},
  grid:{on:false,snap:true,dx:1,dy:1},nodes:[],members:[],dims:[],lists:{mat:[],sec:[],nodal:[],endm:[],unif:[],lin:[],therm:[],train:[]},
  cur:{mat:null,sec:null,nodal:null,endm:null,unif:null,lin:null,therm:null,train:null,sup:{x:1,y:1,r:0,ang:0,pr:false,dx:0,dy:0,rz:0,kx:0,ky:0,kz:0},hinge:'both',dc:{flex:true,axial:true,shear:false}},
  next:{n:1,m:1,d:1,i:1},step:0}; }
const MAT_TYPES={generic:['Generic Isotropic',1e8,.3,1e-5,0],steel:['Steel Isotropic',2.05e8,.3,1.2e-5,77],concrete:['Concrete Isotropic',2.5e7,.2,1e-5,25],aluminium:['Aluminium Isotropic',7e7,.33,2.3e-5,27]};
/* Material presets from the literature (Solidus; offered when a material is created). E, ν, α, γ as in the sources, strengths in kN/m²:
   σY yield, σt and σc tensile and compressive strengths (steel and aluminium: σt = σc = σY, so Mohr-Coulomb reduces to Tresca).
   Sources: ABNT NBR 8800 (MR250 = ASTM A36: fy 250, fu 400 MPa, E 200 GPa); ASTM A572 Gr. 50 (fy 345 MPa); Hibbeler, Mechanics of Materials,
   average properties (6061-T6: E 68.9 GPa, ν 0.35, α 24e-6, σY 255 MPa; 2014-T6: E 73.1 GPa, σY 414 MPa; gray cast iron ASTM 20: E 67 GPa,
   ν 0.24, α 12e-6, σu 179 MPa tension, 669 MPa compression); ABNT NBR 6118 (concrete: Ecs = αi·5600·√fck, αi = 0.8 + 0.2·fck/80, ν 0.2,
   α 1e-5, fct,m = 0.3·fck^(2/3)). */
const MAT_PRESETS=[
  {k:'a36',type:'steel',name:'Steel ASTM A36 / MR250',E:2e8,nu:.3,alpha:1.2e-5,gamma:77,sy:250e3,st:250e3,sc:250e3,src:'NBR 8800: fy = 250 MPa, fu = 400 MPa, E = 200 GPa'},
  {k:'a572',type:'steel',name:'Steel ASTM A572 Gr. 50',E:2e8,nu:.3,alpha:1.2e-5,gamma:77,sy:345e3,st:345e3,sc:345e3,src:'ASTM A572: fy = 345 MPa, fu = 450 MPa'},
  {k:'al6061',type:'aluminium',name:'Aluminium 6061-T6',E:6.89e7,nu:.35,alpha:2.4e-5,gamma:26.5,sy:255e3,st:255e3,sc:255e3,src:'Hibbeler: E = 68.9 GPa, σY = 255 MPa'},
  {k:'al2014',type:'aluminium',name:'Aluminium 2014-T6',E:7.31e7,nu:.35,alpha:2.3e-5,gamma:27.4,sy:414e3,st:414e3,sc:414e3,src:'Hibbeler: E = 73.1 GPa, σY = 414 MPa'},
  {k:'c25',type:'concrete',name:'Concrete C25',E:(0.8+0.2*25/80)*5600*Math.sqrt(25)*1e3,nu:.2,alpha:1e-5,gamma:25,sy:25e3,st:0.3*25**(2/3)*1e3,sc:25e3,src:'NBR 6118: fck = 25 MPa, Ecs = 24.2 GPa, fct,m = 2.56 MPa (brittle)'},
  {k:'c30',type:'concrete',name:'Concrete C30',E:(0.8+0.2*30/80)*5600*Math.sqrt(30)*1e3,nu:.2,alpha:1e-5,gamma:25,sy:30e3,st:0.3*30**(2/3)*1e3,sc:30e3,src:'NBR 6118: fck = 30 MPa, Ecs = 26.8 GPa, fct,m = 2.90 MPa (brittle)'},
  {k:'ci20',type:'generic',name:'Gray cast iron ASTM 20',E:6.7e7,nu:.24,alpha:1.2e-5,gamma:70.6,sy:179e3,st:179e3,sc:669e3,src:'Hibbeler: E = 67 GPa, σu = 179 MPa (tension), 669 MPa (compression) (brittle)'}];
/* strengths of a model material: those set in its panel (mat.fail), else the first preset of its type */
function matStrength(mat){ if(!mat||!mat.type) return null; if(mat.fail) return {...mat.fail,src:mat.preset?`${mat.preset} (${(MAT_PRESETS.find(p=>p.name===mat.preset)||{}).src||'preset'})`:'values set in Material Parameters'}; const p=MAT_PRESETS.find(x=>x.type===mat.type&&x.type!=='generic'); return p?{sy:p.sy,st:p.st,sc:p.sc,src:`${p.name} (literature preset for ${MAT_TYPES[mat.type]?.[0]||mat.type}): ${p.src}`}:null; }
/* Sections, as in Ftool 4.01 (checked against it in session 4). Each parameterized section is built from polygons in its normal orientation
   (y up from the bottom face), then mirrored/rotated by its orientation code, so A, ȳ, I, the width b(y) and the sketch all come from the same shape.
   p: parameter keys in panel order; lab: labels; ftl: order in the .ftl file; sk: proportions used only for the panel sketch. */
const SEC_TYPES={
  integral:{label:'Integral Properties',p:[]},
  rect:{label:'Rectangle',p:['d','b'],sk:{d:60,b:36}},
  I:{label:'I-shape',p:['d','b','tw','tf'],sk:{d:60,b:42,tw:6,tf:7}},
  angle:{label:'Angle',p:['d','b','t'],sk:{d:56,b:40,t:7}},
  T:{label:'T-shape',p:['d','b','tw','tf'],sk:{d:56,b:46,tw:7,tf:8}},
  C:{label:'C-shape',p:['d','b','tw','tf'],sk:{d:60,b:30,tw:7,tf:7}},
  Z:{label:'Z-shape',p:['d','b','t'],sk:{d:60,b:30,t:6}},
  circle:{label:'Circle',p:['d'],sk:{d:56}},
  ring:{label:'Ring',p:['d','t'],sk:{d:56,t:7}},
  dangle:{label:'Double Angle',p:['d','b','t','e'],sk:{d:56,b:28,t:6,e:6}},
  girder:{label:'Girder Section',p:['b1','b2','tw','d1','d2','d3','d4','d5'],ftl:['d1','d2','d3','d4','d5','b1','b2','tw'],sk:{b1:60,b2:26,tw:7,d1:8,d2:10,d3:30,d4:8,d5:10}},
  box:{label:'Box',p:['d','b','tw','tf'],sk:{d:56,b:40,tw:6,tf:6}},
  welded:{label:'Welded I-shapes (BR)',p:[]},ewelded:{label:'Electro-Welded I-shapes (BR)',p:[]},gerdau:{label:'Gerdau-AcoMinas I-shapes (BR)',p:[]},
  aisc:{label:'AISC Parallel I-shapes',p:[]},mills:{label:'Mills Shapes (BR)',p:[]},vallourec:{label:'Vallourec Tubes (BR)',p:[]},
};
// The new-section list, grouped and ordered as in Ftool. Entries without a key are not available yet.
const SEC_TREE=[['Generic',[['integral','Integral Properties']]],
  ['Parameterized',[['rect','Rectangle'],['I','I-shape'],['angle','Angle'],['T','T-shape'],['C','C-shape'],['Z','Z-shape'],['circle','Circle'],['ring','Ring'],['dangle','Double Angle'],['girder','Girder Section'],['box','Box']]],
  ['Profile Tables',[['welded','Welded I-shapes (BR)'],['ewelded','Electro-Welded I-shapes (BR)'],['gerdau','Gerdau-AcoMinas I-shapes (BR)'],['aisc','AISC Parallel I-shapes'],['mills','Mills shapes (BR)'],['vallourec','Vallourec tubes (BR)']]]];
const rectP=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const trapP=(ya,wa,yb,wb)=>[[-wa/2,ya],[wa/2,ya],[wb/2,yb],[-wb/2,yb]];
// Polygons of a section in its normal orientation. Circle and ring are not polygons (handled analytically).
function secPolys(type,P){ const {d,b,tw,tf,t,e}=P;
  switch(type){
    case 'rect': return [rectP(-b/2,0,b/2,d)];
    case 'I': return [rectP(-b/2,0,b/2,tf),rectP(-tw/2,tf,tw/2,d-tf),rectP(-b/2,d-tf,b/2,d)];
    case 'T': return [rectP(-tw/2,0,tw/2,d-tf),rectP(-b/2,d-tf,b/2,d)];
    case 'C': return [rectP(0,0,b,tf),rectP(0,tf,tw,d-tf),rectP(0,d-tf,b,d)];                 // web on the left, open to the right
    case 'angle': return [rectP(0,0,t,d),rectP(t,0,b,t)];                                         // vertical leg on the left, leg b at the bottom
    case 'Z': return [rectP(-b+t/2,0,t/2,t),rectP(-t/2,t,t/2,d-t),rectP(-t/2,d-t,b-t/2,d)];      // top flange to the right
    case 'dangle': return [rectP(e/2,0,e/2+t,d),rectP(e/2+t,0,e/2+b,t),rectP(-e/2-t,0,-e/2,d),rectP(-e/2-b,0,-e/2-t,t)];
    case 'girder': { const {b1,b2,d1,d2,d3,d4,d5}=P, y1=d5, y2=y1+d4, y3=y2+d3, y4=y3+d2, y5=y4+d1;
      return [rectP(-b2/2,0,b2/2,y1),trapP(y1,b2,y2,tw),rectP(-tw/2,y2,tw/2,y3),trapP(y3,tw,y4,b1),rectP(-b1/2,y4,b1/2,y5)]; }
    case 'box': return [rectP(-b/2,0,b/2,tf),rectP(-b/2,tf,-b/2+tw,d-tf),rectP(b/2-tw,tf,b/2,d-tf),rectP(-b/2,d-tf,b/2,d)];
  } return null; }
/* Orientation code, as Ftool stores it (third number of the section header in .ftl). Decoded from Ftool's buttons:
   code & 3 = quarter turns counterclockwise, code & 4 = mirrored left-right (applied before the turn).
   The angle has no rotation; Ftool codes its up-down mirror as 3 and its left-right mirror as 4 (both: 7). */
function orientFn(type,code){ code=code|0; if(!code) return (x,y)=>[x,y];
  if(type==='angle'){ const fx=code&4?-1:1, fy=(code&3)?-1:1; return (x,y)=>[fx*x,fy*y]; }
  const m=code&4?-1:1, r=code&3; return (x,y)=>{ x*=m; for(let k=0;k<r;k++) [x,y]=[-y,x]; return [x,y]; }; }
// What each orientation button does to the code, per shape, and whether it is enabled (same as Ftool). Buttons: H mirror, V mirror, rotate CCW, rotate CW.
function orientOps(type,code,sec){ code=code|0; const r=code&1, none=[null,null,null,null];
  if(PROF_DEF[type]){ const ty=sec&&sec.p?sec.p.ty|0:0;   /* Ftool: rotate only; tubes only rectangular; Mills only the I-beam (cycles like a T) */
    if(type==='vallourec') return ty===2?[null,null,code^1,code^1]:none;
    if(type==='mills') return ty===6?[null,null,(code+1)&3,(code+3)&3]:none;
    return [null,null,code^1,code^1]; }
  switch(type){
    case 'I': return [null,null,code^1,code^1];
    case 'Z': return [code^4,code^4,code^1,code^1];
    case 'angle': return [code^4,code^3,null,null];
    case 'C': return [r?null:code^2,r?code^2:null,(code+1)&3,(code+3)&3];
    case 'T': case 'dangle': case 'girder': return [r?code^2:null,r?null:code^2,(code+1)&3,(code+3)&3];
  } return none; }
// Shear area As, with Ftool's rules (checked value by value): web(s) times full depth; turned a quarter, the flanges.
function secAs(type,P,code,A){ const q=(code|0)&1, D=type==='girder'?P.d1+P.d2+P.d3+P.d4+P.d5:P.d;
  switch(type){
    case 'rect': return A*5/6;
    case 'I': return q?2*P.b*P.tf:P.tw*D;
    case 'T': return q?P.b*P.tf:P.tw*D;
    case 'C': return q?2*P.b*P.tf:P.tw*D;
    case 'Z': return q?2*P.b*P.t:P.t*D;
    case 'angle': return P.t*D;
    case 'dangle': return q?2*P.b*P.t:2*P.t*D;
    case 'girder': return q?P.b1*P.d1+P.b2*P.d5:P.tw*D;
    case 'box': return 2*P.tw*D;
    case 'circle': return A/2;
    case 'ring': return .9*A;
  } return 0; }
// Oriented polygons with the bottom at y = 0 (null for integral, circle and ring)
function secGeom(s,P0){ if(PROF_DEF[s.type]){ const g=profGeomSec(s); return g?secGeom(g):null; } const P=P0||s.p||{}, pl=secPolys(s.type,P); if(!pl) return null; const f=orientFn(s.type,s.orient);
  const out=pl.map(poly=>poly.map(([x,y])=>f(x,y))); let y0=Infinity; out.forEach(poly=>poly.forEach(p=>y0=Math.min(y0,p[1]))); out.forEach(poly=>poly.forEach(p=>p[1]-=y0)); return out; }
function polyProps(polys){ let A=0,Sy=0,Iy0=0,ymax=0;
  for(const p of polys){ let a=0,sy=0,iy=0; for(let k=0;k<p.length;k++){ const [x1,y1]=p[k],[x2,y2]=p[(k+1)%p.length], c=x1*y2-x2*y1; a+=c; sy+=(y1+y2)*c; iy+=(y1*y1+y1*y2+y2*y2)*c; ymax=Math.max(ymax,y1); }
    const sg=a<0?-1:1; A+=sg*a/2; Sy+=sg*sy/6; Iy0+=sg*iy/12; }
  const yb=A>0?Sy/A:0; return {A,yb,I:Iy0-A*yb*yb,d:ymax}; }
function secCalc(s){
  if(PROF_DEF[s.type]) return profProps(s)||{A:0,As:0,I:0,d:0,yb:0,ok:false};
  const P=s.p||{}; let A=0,As=0,I=0,d=0,yb=0;
  if(s.type==='integral'){ ({A,As,I,d,yb}=P); }
  else if(s.type==='circle'){ d=P.d; A=Math.PI*d*d/4; I=Math.PI*d**4/64; yb=d/2; As=secAs('circle',P,0,A); }
  else if(s.type==='ring'){ d=P.d; const di=d-2*P.t; A=Math.PI*(d*d-di*di)/4; I=Math.PI*(d**4-di**4)/64; yb=d/2; As=secAs('ring',P,0,A); }
  else { const g=secGeom(s); if(g){ ({A,yb,I,d}=polyProps(g)); As=secAs(s.type,P,s.orient,A); } }
  const ok=isFinite(I)&&I>0&&isFinite(A)&&A>=0;
  return {A:A||0,As:As||0,I:I||0,d:d||0,yb:yb||0,ok};
}

