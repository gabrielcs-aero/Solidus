/* ================= Tools menu: Mechanics of Solids calculators (beyond Ftool) =================
   Each tool is a dialog that recomputes as you type and writes every formula with the numbers substituted. Inputs and outputs use the
   units chosen in Units & Number Formatting (internal kN, m). Tools that need the model's results analyze it when they open. */
function toolDlg(title,body,mount){ dlg(title,body,el=>{ $('.dlg').classList.add('wide'); if(mount) mount(el); canvasExport(el,title); }); }
/* Every diagram (canvas) of a dialog gets a PNG button; the image is the canvas at device resolution on white */
const slug=t=>String(t).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'diagram';
async function savePNG(c,name){ const b=await new Promise(r=>c.toBlob(r,'image/png')); if(!b) return; ui.msg=await saveFile(name,new Uint8Array(await b.arrayBuffer()),'image/png'); renderTop(); }
function canvasExport(el,title){ el.querySelectorAll('canvas').forEach((c,i)=>{ if(c.dataset.exp) return; c.dataset.exp='1'; const w=document.createElement('div');
    w.style.cssText=`position:relative;display:block;${/%/.test(c.style.width)?'':'width:fit-content;'}max-width:100%`; c.replaceWith(w); w.appendChild(c);
    const b=document.createElement('button'); b.className='pb'; b.textContent='PNG'; b.title='Save this diagram as a PNG image'; b.style.cssText='position:absolute;top:2px;right:2px;min-width:0;height:19px;padding:0 5px;font-size:10.5px;opacity:.8';
    b.onclick=()=>savePNG(c,`${slug(title)}${i?'-'+(i+1):''}.png`); w.appendChild(b); }); }
{ const b=document.createElement('button'); b.className='pb'; b.textContent='PNG'; b.title='Save the section view as a PNG image'; b.style.cssText='position:absolute;top:2px;right:2px;min-width:0;height:19px;padding:0 5px;font-size:10.5px;opacity:.8;z-index:1';
  b.onclick=()=>savePNG($('#scv'),'section-stresses.png'); $('#ssv').appendChild(b); }
const TL={
  inp:(k,lab,v,u,w=78)=>`<label class="ti"><span>${lab}</span><input data-k="${k}" value="${v}" style="width:${w}px"><span class="tu">${u||''}</span></label>`,
  num:s=>pnum(s),
  read:(el,k,cat)=>{ const i=el.querySelector(`[data-k="${k}"]`); const v=i?pnum(i.value):null; return v==null?0:(cat?fromD(cat,v):v); },
  f:(cat,v)=>fqu(cat,v), sig:v=>fqu('stress',v), deg:v=>`${fmtNum(v*180/Math.PI,'f',2)}°`,
  cv:(el,id)=>{ const c=el.querySelector('#'+id), w=c.clientWidth, h=c.clientHeight, dp=window.devicePixelRatio||1; c.width=Math.round(w*dp); c.height=Math.round(h*dp); const g=c.getContext('2d'); g.setTransform(dp,0,0,dp,0,0); g.clearRect(0,0,w,h); g.fillStyle='#fff'; g.fillRect(0,0,w,h); return [g,w,h]; },
  arrow:(g,x1,y1,x2,y2,col,s=7)=>{ g.strokeStyle=col; g.fillStyle=col; g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); const L=Math.hypot(x2-x1,y2-y1)||1, ux=(x2-x1)/L, uy=(y2-y1)/L; g.beginPath(); g.moveTo(x2,y2); g.lineTo(x2-ux*s+uy*s*.4,y2-uy*s-ux*s*.4); g.lineTo(x2-ux*s-uy*s*.4,y2-uy*s+ux*s*.4); g.closePath(); g.fill(); },
  txt:(g,t,x,y,col='#000',al='center',bl='middle',font='11px Arial')=>{ g.font=font; g.fillStyle=col; g.textAlign=al; g.textBaseline=bl; g.fillText(t,x,y); },
};
function ensureRes(){ if(RES&&RES.ok) return RES; const S=analyze(M); return S.ok?S:null; }

/* ---- Plane stress / plane strain transformation and Mohr's circle ----
   σx′ = (σx+σy)/2 + (σx−σy)/2·cos2θ + τxy·sin2θ, τx′y′ = −(σx−σy)/2·sin2θ + τxy·cos2θ; principal σ1,2 = (σx+σy)/2 ± R,
   R = √(((σx−σy)/2)² + τxy²), tan2θp = 2τxy/(σx−σy). Mohr's circle with τ plotted positive downward, so a counterclockwise turn θ of the
   element is a counterclockwise turn 2θ on the circle (the convention of Hibbeler's Mechanics of Materials). Strain: the same with γ/2. */
function toolMohr(pre){ const p=pre||{}, su=U('stress'), strain=!!p.strain, ppOn=!strain&&(!!p.model||(!pre&&ppCut()));
  const body=`<div class="tcols"><div class="tin">${ppSrcHTML(ppOn)}
    <div class="btnrow" style="justify-content:flex-start"><label class="ck"><input type="radio" name="mm" value="s" ${strain?'':'checked'}> Plane stress</label><label class="ck"><input type="radio" name="mm" value="e" ${strain?'checked':''}> Plane strain</label></div>
    <div id="mIn"></div>${TL.inp('th','θ',fmtNum(p.th||30,'f',1),'deg')}
    ${p.note?`<p class="tnote">${p.note}</p>`:''}<div id="mOut" class="tout"></div></div>
    <div><canvas id="mCv" style="width:400px;height:330px;display:block"></canvas><canvas id="eCv" style="width:400px;height:170px;display:block"></canvas></div></div>`;
  toolDlg("Plane Stress and Mohr's Circle",body,el=>{
    const setIn=e=>{ el.querySelector('#mIn').innerHTML=e?TL.inp('sx','εx',fmtNum(p.ex??500,'f',1),'µε')+TL.inp('sy','εy',fmtNum(p.ey??-200,'f',1),'µε')+TL.inp('txy','γxy',fmtNum(p.gxy??300,'f',1),'µrad')
      :TL.inp('sx','σx',fmtNum(toD('stress',p.sx??80e3),'f',3),su)+TL.inp('sy','σy',fmtNum(toD('stress',p.sy??-40e3),'f',3),su)+TL.inp('txy','τxy',fmtNum(toD('stress',p.txy??25e3),'f',3),su); };
    let isE=strain; setIn(isE);
    const run=()=>{ const g=k=>TL.read(el,k), th=g('th')*Math.PI/180;
      const sx=isE?g('sx'):fromD('stress',g('sx')), sy=isE?g('sy'):fromD('stress',g('sy')), t=isE?g('txy')/2:fromD('stress',g('txy'));
      const F=v=>isE?`${fmtNum(v,'f',1)} µε`:TL.sig(v), avg=(sx+sy)/2, a=(sx-sy)/2, R=Math.hypot(a,t), s1=avg+R, s2=avg-R, tp=.5*Math.atan2(2*t,sx-sy);
      const c2=Math.cos(2*th), s2t=Math.sin(2*th), sxp=avg+a*c2+t*s2t, syp=avg-a*c2-t*s2t, txp=-a*s2t+t*c2;
      const S=isE?'ε':'σ', T=isE?'γ/2':'τ', sh=isE?'γ':'τ';
      el.querySelector('#mOut').innerHTML=`<h5 class="fbh">Transformation to θ = ${fmtNum(th*180/Math.PI,'f',1)}° (counterclockwise)</h5><div class="feq">
        <div>${S}x′ = (${S}x+${S}y)/2 + (${S}x−${S}y)/2·cos2θ + ${T}xy·sin2θ</div><div style="padding-left:12px">= ${F(avg)} + ${F(a)}·${fmtNum(c2,'f',4)} + ${F(t)}·${fmtNum(s2t,'f',4)} = <b>${F(sxp)}</b></div>
        <div>${S}y′ = (${S}x+${S}y)/2 − (${S}x−${S}y)/2·cos2θ − ${T}xy·sin2θ = <b>${F(syp)}</b></div>
        <div>${T}x′y′ = −(${S}x−${S}y)/2·sin2θ + ${T}xy·cos2θ = <b>${F(txp)}</b>${isE?` (γx′y′ = ${F(2*txp)})`:''}</div></div>
        <h5 class="fbh">Principal values</h5><div class="feq"><div>center C = (${S}x+${S}y)/2 = ${F(avg)}, radius R = √(((${S}x−${S}y)/2)² + ${T}xy²) = ${F(R)}</div>
        <div>${S}1 = C + R = <b>${F(s1)}</b>, ${S}2 = C − R = <b>${F(s2)}</b></div>
        <div>tan2θp = 2·${T}xy/(${S}x−${S}y) → θp1 = <b>${fmtNum(tp*180/Math.PI,'f',2)}°</b> (direction of ${S}1), θp2 = ${fmtNum(tp*180/Math.PI+90,'f',2)}°</div>
        <div>${isE?'γmax in plane = 2R':'τmax in plane = R'} = <b>${F(isE?2*R:R)}</b> at θs = ${fmtNum(tp*180/Math.PI-45,'f',2)}° and ${fmtNum(tp*180/Math.PI+45,'f',2)}°, with ${S} = C</div>
        ${isE?'':`<div>Absolute maximum shear (σ3 = 0 out of plane): τabs = ${TL.sig(Math.max(s1,0)-Math.min(s2,0))}/2 = <b>${TL.sig((Math.max(s1,0)-Math.min(s2,0))/2)}</b></div>`}</div>`;
      // Mohr's circle
      const [g2,w,h]=TL.cv(el,'mCv'), ext=Math.max(Math.abs(avg)+R,R,1e-12)*1.15, sc=Math.min((w-40)/(2*ext),(h-40)/(2*R*1.15||1)), ox=w/2-avg*sc, oy=h/2;
      const X=v=>ox+v*sc, Y=v=>oy+v*sc;   /* τ positive downward */
      g2.strokeStyle='#999'; g2.lineWidth=1; g2.beginPath(); g2.moveTo(8,oy); g2.lineTo(w-8,oy); g2.moveTo(X(0),8); g2.lineTo(X(0),h-8); g2.stroke();
      TL.txt(g2,S,w-10,oy-8,'#555','right'); TL.txt(g2,`${sh} (+ down)`,X(0)+4,h-10,'#555','left');
      g2.strokeStyle='#0000FF'; g2.lineWidth=1.5; g2.beginPath(); g2.arc(X(avg),oy,R*sc,0,7); g2.stroke();
      const pt=(s,tt,lab,col)=>{ g2.fillStyle=col; g2.beginPath(); g2.arc(X(s),Y(tt),3.5,0,7); g2.fill(); TL.txt(g2,lab,X(s)+5,Y(tt)-7,col,'left','bottom'); };
      g2.strokeStyle='#888'; g2.setLineDash([4,3]); g2.beginPath(); g2.moveTo(X(sx),Y(t)); g2.lineTo(X(sy),Y(-t)); g2.stroke(); g2.setLineDash([]);
      g2.strokeStyle='#C000C0'; g2.beginPath(); g2.moveTo(X(sxp),Y(txp)); g2.lineTo(X(syp),Y(-txp)); g2.stroke();
      pt(sx,t,'x',"#000"); pt(sy,-t,'y','#000'); pt(sxp,txp,"x′",'#C000C0'); pt(s1,0,`${S}1 = ${isE?fmtNum(s1,'f',1):fq('stress',s1)}`,'#D00000'); pt(s2,0,`${S}2 = ${isE?fmtNum(s2,'f',1):fq('stress',s2)}`,'#D00000');
      pt(avg,-R,isE?'γmax/2':'τmax','#008000'); TL.txt(g2,'C',X(avg),oy+10,'#0000FF');
      // element rotated by θ
      const [g3,w3,h3]=TL.cv(el,'eCv'), ex=w3/4, ey=h3/2, ex2=3*w3/4, half=26;
      const elem=(cx0,ang,sA,sB,tAB,lab)=>{ const c=Math.cos(ang), s=Math.sin(ang);
        const Q=(u,v)=>[cx0+u*c-v*s, ey-(u*s+v*c)];
        g3.strokeStyle='#000'; g3.lineWidth=1.3; g3.beginPath(); [[-half,-half],[half,-half],[half,half],[-half,half]].forEach(([u,v],i)=>{ const [a1,b1]=Q(u,v); i?g3.lineTo(a1,b1):g3.moveTo(a1,b1); }); g3.closePath(); g3.stroke();
        const L=26, mx=Math.max(Math.abs(sA),Math.abs(sB),Math.abs(tAB),1e-12);
        for(const sgn of [1,-1]){ if(Math.abs(sA)>1e-9*mx){ const [a1,b1]=Q(sgn*(half+(sA>0?2:L+2)),0), [a2,b2]=Q(sgn*(half+(sA>0?L+2:2)),0); TL.arrow(g3,a1,b1,a2,b2,'#D00000'); }
          if(Math.abs(sB)>1e-9*mx){ const [a1,b1]=Q(0,sgn*(half+(sB>0?2:L+2))), [a2,b2]=Q(0,sgn*(half+(sB>0?L+2:2))); TL.arrow(g3,a1,b1,a2,b2,'#D00000'); }
          if(Math.abs(tAB)>1e-9*mx){ const d=Math.sign(tAB)*sgn, [a1,b1]=Q(sgn*(half+5),-d*18), [a2,b2]=Q(sgn*(half+5),d*18); TL.arrow(g3,a1,b1,a2,b2,'#0000C0');
            const [a3,b3]=Q(-d*18,sgn*(half+5)), [a4,b4]=Q(d*18,sgn*(half+5)); TL.arrow(g3,a3,b3,a4,b4,'#0000C0'); } }
        TL.txt(g3,lab,cx0,h3-8,'#000'); };
      elem(ex,0,sx,sy,t,`x, y: ${S}x ${isE?fmtNum(sx,'f',0):fq('stress',sx)}, ${S}y ${isE?fmtNum(sy,'f',0):fq('stress',sy)}, ${T}xy ${isE?fmtNum(t,'f',0):fq('stress',t)}`);
      elem(ex2,th,sxp,syp,txp,`θ = ${fmtNum(th*180/Math.PI,'f',1)}°`); };
    const mmDis=on=>el.querySelectorAll('[name=mm]').forEach(r=>r.disabled=on);
    ppSource(el,{},pt=>{ if(isE){ isE=false; el.querySelector('[name=mm][value=s]').checked=true; setIn(false); } ppVal(el,'sx',toD('stress',pt.sx)); ppVal(el,'sy',0); ppVal(el,'txy',toD('stress',pt.txy)); ppLock(el,['sx','sy','txy'],true); mmDis(true); run(); },
      ()=>{ ppLock(el,['sx','sy','txy'],false); mmDis(false); run(); });
    el.addEventListener('input',e=>{ if(e.target.name==='mm'){ isE=e.target.value==='e'; setIn(isE); } run(); }); el.addEventListener('change',e=>{ if(e.target.name==='mm'){ isE=e.target.value==='e'; setIn(isE); run(); } }); run(); }); }

/* ---- Cauchy stress tensor (3D): stress vector on a plane, invariants, principal stresses and directions, Mohr's three circles,
   octahedral and von Mises stresses, and the differential equilibrium check ∂σij/∂xj + bi = 0 for a stress field ---- */
function eigSym3(S){ const [[a,b,c],[,d,e],[,,f]]=S, p1=b*b+c*c+e*e, q=(a+d+f)/3;
  let ev; if(p1<=1e-30*Math.max(1,a*a+d*d+f*f)) ev=[a,d,f].sort((x,y)=>y-x);
  else { const p2=(a-q)**2+(d-q)**2+(f-q)**2+2*p1, p=Math.sqrt(p2/6), B=[[a-q,b,c],[b,d-q,e],[c,e,f-q]].map(r=>r.map(v=>v/p));
    const det=B[0][0]*(B[1][1]*B[2][2]-B[1][2]*B[2][1])-B[0][1]*(B[1][0]*B[2][2]-B[1][2]*B[2][0])+B[0][2]*(B[1][0]*B[2][1]-B[1][1]*B[2][0]);
    const r=Math.max(-1,Math.min(1,det/2)), ph=Math.acos(r)/3, e1=q+2*p*Math.cos(ph), e3=q+2*p*Math.cos(ph+2*Math.PI/3); ev=[e1,3*q-e1-e3,e3]; }
  const cr=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], scale=Math.max(1,Math.abs(a),Math.abs(d),Math.abs(f),Math.abs(b),Math.abs(c),Math.abs(e));
  const vec=l=>{ const A=[[a-l,b,c],[b,d-l,e],[c,e,f-l]], cs=[cr(A[0],A[1]),cr(A[0],A[2]),cr(A[1],A[2])];
    let best=cs[0]; for(const v of cs) if(Math.hypot(...v)>Math.hypot(...best)) best=v; const n=Math.hypot(...best); return n>1e-9*scale*scale?best.map(v=>v/n):null; };
  let vs=ev.map(vec);
  if(vs.some(v=>!v)){ /* repeated roots: complete an orthonormal set */ const good=vs.filter(Boolean), ax=[[1,0,0],[0,1,0],[0,0,1]];
    if(!good.length) vs=ax;
    else { const u=good[0]; let w=good[1]; if(!w){ w=ax.find(x=>Math.abs(x[0]*u[0]+x[1]*u[1]+x[2]*u[2])<.9); const dt=w[0]*u[0]+w[1]*u[1]+w[2]*u[2]; w=w.map((x,i)=>x-dt*u[i]); const nw=Math.hypot(...w); w=w.map(x=>x/nw); }
      const z=cr(u,w), pool=[w,z].filter(p=>!good.includes(p)); let k=0; vs=vs.map(v=>v||pool[k++]||z); } }
  return {ev,vs}; }
// A stress-field expression in x, y, z: numbers, operators and a few Math names only (it is the user's own input, run in their own page)
function safeExpr(src){ const s=String(src).trim()||'0'; if(!/^[0-9xyz+\-*/^().,\s]*$/.test(s.replace(/\b(sin|cos|tan|exp|sqrt|log|abs|sinh|cosh|PI|E)\b/g,''))) return null;
  const js=s.replace(/\^/g,'**').replace(/\b(sin|cos|tan|exp|sqrt|log|abs|sinh|cosh|PI|E)\b/g,'Math.$1');
  try{ const f=new Function('x','y','z',`"use strict";return (${js});`); if(!isFinite(f(1.1,1.2,1.3))&&!isNaN(f(1.1,1.2,1.3))) return null; return f; }catch(e){ return null; } }
function toolTensor(){ const su=U('stress');
  const body=`<div class="tcols"><div class="tin">${ppSrcHTML(ppCut())}<p class="tnote" style="margin:2px 0">From the model: the plane stress at the picked point (σx along the member, τxy; the other components are zero).</p><div class="tg3">${['σx','σy','σz','τxy','τyz','τzx'].map((l,i)=>TL.inp('s'+i,l,['100','-50','30','40','0','-20'][i],su,64)).join('')}</div>
    <p class="tnote" style="margin:4px 0 0">Plane (unit normal is normalized):</p><div class="tg3">${TL.inp('n0','nx','1','',54)}${TL.inp('n1','ny','1','',54)}${TL.inp('n2','nz','1','',54)}</div><div id="tOut" class="tout"></div></div>
    <div><canvas id="tCv" style="width:380px;height:240px;display:block"></canvas>
    <details class="tdet"><summary><b>Differential equilibrium of a stress field</b></summary><p class="tnote">Enter σ as functions of x, y, z (e.g. 3*x*y - y^2; ${su} with x, y, z in m) and the body force b (${su}/m). Derivatives by central differences at the point.</p>
    <div class="tg3">${['σx','σy','σz','τxy','τyz','τzx'].map((l,i)=>`<label class="ti"><span>${l}</span><input data-k="f${i}" value="${['x^2*y','y^3/3','0','-x*y^2','0','0'][i]}" style="width:92px"></label>`).join('')}</div>
    <div class="tg3">${['bx','by','bz'].map((l,i)=>`<label class="ti"><span>${l}</span><input data-k="b${i}" value="0" style="width:60px"></label>`).join('')}</div>
    <div class="tg3">${TL.inp('px','x','1','m',50)}${TL.inp('py','y','2','m',50)}${TL.inp('pz','z','0','m',50)}</div><div id="tEq"></div></details></div></div>`;
  toolDlg('Stress Tensor (3D)',body,el=>{ const run=()=>{ const s=[0,1,2,3,4,5].map(i=>fromD('stress',TL.read(el,'s'+i)));
      const S=[[s[0],s[3],s[5]],[s[3],s[1],s[4]],[s[5],s[4],s[2]]], F=TL.sig;
      const I1=s[0]+s[1]+s[2], I2=s[0]*s[1]+s[1]*s[2]+s[2]*s[0]-s[3]**2-s[4]**2-s[5]**2, I3=S[0][0]*(S[1][1]*S[2][2]-S[1][2]**2)-S[0][1]*(S[0][1]*S[2][2]-S[1][2]*S[0][2])+S[0][2]*(S[0][1]*S[1][2]-S[1][1]*S[0][2]);
      const {ev,vs}=eigSym3(S), [p1,p2,p3]=ev, fu=fac('stress'), Iu=k=>`${su}${k>1?(k===2?'²':'³'):''}`;
      let n=[0,1,2].map(i=>TL.read(el,'n'+i)); const nn=Math.hypot(...n)||1; n=n.map(v=>v/nn);
      const t=S.map(r=>r[0]*n[0]+r[1]*n[1]+r[2]*n[2]), sn=t[0]*n[0]+t[1]*n[1]+t[2]*n[2], tn=Math.sqrt(Math.max(0,t.reduce((a,v)=>a+v*v,0)-sn*sn));
      const vm=Math.sqrt(((p1-p2)**2+(p2-p3)**2+(p3-p1)**2)/2), toct=Math.sqrt((p1-p2)**2+(p2-p3)**2+(p3-p1)**2)/3, inv=(v,k)=>fmtNum(v/fu**k,'e',4);
      el.querySelector('#tOut').innerHTML=`<h5 class="fbh">Stress vector on the plane n = (${n.map(v=>fmtNum(v,'f',4)).join(', ')})</h5><div class="feq"><div>t = σ·n = (${t.map(F).join(', ')})</div><div>σn = t·n = <b>${F(sn)}</b>, τn = √(|t|² − σn²) = <b>${F(tn)}</b></div></div>
        <h5 class="fbh">Invariants and characteristic equation</h5><div class="feq"><div>I₁ = σx + σy + σz = ${inv(I1,1)} ${Iu(1)}</div><div>I₂ = σxσy + σyσz + σzσx − τxy² − τyz² − τzx² = ${inv(I2,2)} ${Iu(2)}</div><div>I₃ = det σ = ${inv(I3,3)} ${Iu(3)}</div>
        <div>σ³ − I₁σ² + I₂σ − I₃ = 0</div></div>
        <h5 class="fbh">Principal stresses (roots) and directions (eigenvectors)</h5><div class="feq">${ev.map((v,i)=>`<div>σ${i+1} = <b>${F(v)}</b>, n${i+1} = (${(vs[i]||[0,0,0]).map(x=>fmtNum(x,'f',4)).join(', ')})</div>`).join('')}
        <div>τmax = (σ1 − σ3)/2 = <b>${F((p1-p3)/2)}</b>, on planes at 45° to n1 and n3</div><div>σoct = I₁/3 = ${F(I1/3)}, τoct = ⅓√((σ1−σ2)² + (σ2−σ3)² + (σ3−σ1)²) = ${F(toct)}</div><div>von Mises σv = √(½[(σ1−σ2)² + (σ2−σ3)² + (σ3−σ1)²]) = <b>${F(vm)}</b></div></div>`;
      const [g,w,h]=TL.cv(el,'tCv'), lo=Math.min(p3,0), hi=Math.max(p1,0), span=Math.max(hi-lo,1e-12), sc=Math.min((w-30)/span,(h-30)/(span/2)*.5), ox=15-lo*sc, oy=h/2, X=v=>ox+v*sc;
      g.strokeStyle='#999'; g.lineWidth=1; g.beginPath(); g.moveTo(5,oy); g.lineTo(w-5,oy); g.moveTo(X(0),5); g.lineTo(X(0),h-5); g.stroke(); TL.txt(g,'σ',w-8,oy-8,'#555'); TL.txt(g,'τ',X(0)+8,10,'#555');
      g.fillStyle='rgba(0,0,255,.08)'; g.beginPath(); g.arc(X((p1+p3)/2),oy,(p1-p3)/2*sc,0,7); g.fill(); g.fillStyle='#fff'; for(const [a,b] of [[p1,p2],[p2,p3]]){ g.beginPath(); g.arc(X((a+b)/2),oy,(a-b)/2*sc,0,7); g.fill(); }
      g.strokeStyle='#0000FF'; g.lineWidth=1.4; for(const [a,b] of [[p1,p3],[p1,p2],[p2,p3]]){ g.beginPath(); g.arc(X((a+b)/2),oy,Math.abs(a-b)/2*sc,0,7); g.stroke(); }
      [[p1,'σ1'],[p2,'σ2'],[p3,'σ3']].forEach(([v,l],i)=>{ g.fillStyle='#D00000'; g.beginPath(); g.arc(X(v),oy,3,0,7); g.fill(); TL.txt(g,l,X(v),oy+(i===1?-10:12),'#D00000'); });
      g.fillStyle='#C000C0'; g.beginPath(); g.arc(X(sn),oy-tn*sc,3.5,0,7); g.fill(); TL.txt(g,'(σn, τn)',X(sn)+6,oy-tn*sc-8,'#C000C0','left');
      TL.txt(g,'Shaded: the possible (σn, τn) on all planes',w/2,h-8,'#555','center','middle','10px Arial');
      const fs=[0,1,2,3,4,5].map(i=>safeExpr(el.querySelector(`[data-k="f${i}"]`).value)), bs=[0,1,2].map(i=>safeExpr(el.querySelector(`[data-k="b${i}"]`).value)), out=el.querySelector('#tEq');
      if(fs.some(f=>!f)||bs.some(f=>!f)){ out.innerHTML='<p class="tnote">Only numbers, x, y, z, + − * / ^ ( ) and sin cos tan exp sqrt log abs PI are allowed.</p>'; return; }
      const P=[TL.read(el,'px'),TL.read(el,'py'),TL.read(el,'pz')], hh=1e-4*Math.max(1,...P.map(Math.abs)), d=(f,k)=>{ const a=P.slice(), b=P.slice(); a[k]+=hh; b[k]-=hh; return (f(...a)-f(...b))/(2*hh); };
      const idx=[[0,3,5],[3,1,4],[5,4,2]], nm=[['σx','τxy','τzx'],['τxy','σy','τyz'],['τzx','τyz','σz']], ax=['x','y','z'];
      const rows=[0,1,2].map(i=>{ const terms=[0,1,2].map(j=>d(fs[idx[i][j]],j)), b=bs[i](...P), res=terms[0]+terms[1]+terms[2]+b; return {i,terms,b,res}; });
      const scl=Math.max(1e-9,...rows.flatMap(r=>[...r.terms.map(Math.abs),Math.abs(r.b)])), z=v=>Math.abs(v)<1e-6*scl?0:v;
      out.innerHTML=`<div class="feq">${rows.map(r=>`<div>∂${nm[r.i][0]}/∂x + ∂${nm[r.i][1]}/∂y + ∂${nm[r.i][2]}/∂z + b${ax[r.i]} = ${r.terms.map(v=>fmtNum(z(v),'f',4)).join(' + ')} + ${fmtNum(z(r.b),'f',4)} = <b>${fmtNum(z(r.res),'f',4)}</b></div>`).join('')}</div>
        <p class="tnote">${rows.every(r=>!z(r.res))?'All three equations are satisfied at this point.':'Not satisfied at this point: this stress field is not in equilibrium with the body force.'}</p>`; };
    ppSource(el,{},pt=>{ [pt.sx,0,0,pt.txy,0,0].forEach((v,i)=>ppVal(el,'s'+i,toD('stress',v))); ppLock(el,['s0','s1','s2','s3','s4','s5'],true); run(); },()=>{ ppLock(el,['s0','s1','s2','s3','s4','s5'],false); run(); });
    el.addEventListener('input',run); run(); }); }

/* ---- Failure criteria: von Mises, Tresca, Mohr-Coulomb and maximum normal stress for given principal stresses, the plane-stress
   envelopes in the σ1-σ2 plane, and a check of the analyzed model (largest von Mises stress σv = √(σ² + 3τ²) in each member). ---- */
function toolFailure(){ const su=U('stress'), mats=L_('mat');
  const pre=mats.find(m=>matStrength(m)), selOpts=`<option value="">Typed values</option>${mats.map(m=>`<option value="m:${m.id}"${pre===m?' selected':''}>${esc(m.name)} (${MAT_TYPES[m.type]?.[0]||m.type})</option>`).join('')}`;
  const body=`<div class="tcols"><div class="tin">${ppSrcHTML(ppCut())}<label class="ck">Material <select id="fMat">${selOpts}</select></label><p class="tnote" id="fMatN" style="margin:2px 0 4px"></p><div class="tg3">${TL.inp('s1','σ1',fmtNum(toD('stress',150e3),'f',2),su,64)}${TL.inp('s2','σ2',fmtNum(toD('stress',-60e3),'f',2),su,64)}${TL.inp('s3','σ3','0',su,64)}</div>
    <div class="tg3">${TL.inp('sy','σY (yield)',fmtNum(toD('stress',250e3),'f',1),su,64)}${TL.inp('st','σt (brittle)',fmtNum(toD('stress',150e3),'f',1),su,64)}${TL.inp('sc','σc (brittle)',fmtNum(toD('stress',600e3),'f',1),su,64)}</div>
    <p class="tnote">Principal stresses in any order (they are sorted). Ductile materials: von Mises and Tresca with the yield stress σY. Brittle materials: Mohr-Coulomb and maximum normal stress with the tensile and compressive strengths σt, σc (magnitudes).</p><div id="fOut" class="tout"></div></div>
    <div><canvas id="fCv" style="width:360px;height:330px;display:block"></canvas><p class="tnote" style="text-align:center">Plane stress (σ3 = 0): von Mises ellipse (blue), Tresca hexagon (green), Mohr-Coulomb (orange).</p><canvas id="mcCv" style="width:360px;height:200px;display:block"></canvas><p class="tnote" style="text-align:center">Mohr-Coulomb on Mohr's plane: the envelope touches the uniaxial tension and compression circles (dashed); the stress circle σ3…σ1 must stay inside.</p></div></div>
    <h5 class="fbh">Check of the model (largest von Mises stress in each member)</h5><div id="fMod"></div>`;
  toolDlg('Failure Criteria',body,el=>{ const selM=()=>{ const v=el.querySelector('#fMat').value; return v.startsWith('m:')?mats.find(m=>String(m.id)===v.slice(2)):null; };
    const fill=(write=true)=>{ const m=selM(), p=null, s=m?matStrength(m):null, note=el.querySelector('#fMatN');
      if(s&&write) for(const k of ['sy','st','sc']) el.querySelector(`[data-k="${k}"]`).value=fmtNum(toD('stress',s[k]),'f',2);
      note.innerHTML=m?`${esc(m.name)}: E = ${fqu('E',m.E)}, ν = ${fmtNum(m.nu??0,'f',2)}, α = ${fmtNum(m.alpha??0,'e',2)} /°C (Material Parameters)${s?`; strengths: ${esc(s.src)}`:'; a generic material has no strengths: set σY, σt, σc in its Material Parameters panel or type them here'}.`:p?`${esc(p.name)}: ${esc(p.src)}.`:''; };
    el.querySelector('#fMat').addEventListener('change',()=>{ fill(); run(); });
    const run=()=>{ const g=k=>fromD('stress',TL.read(el,k)), ps=[g('s1'),g('s2'),g('s3')].sort((a,b)=>b-a), [s1,s2,s3]=ps, sY=Math.abs(g('sy')), st=Math.abs(g('st')), sc=Math.abs(g('sc')), F=TL.sig;
      const vm=Math.sqrt(((s1-s2)**2+(s2-s3)**2+(s3-s1)**2)/2), tr=s1-s3, nv=sY/vm, nt=sY/tr;
      const mc=s1>=0&&s3<=0?s1/st-s3/sc:s1>=0?s1/st:-s3/sc, nmc=1/mc, mn=Math.max(s1/st,-s3/sc), ok=n=>n>=1?'safe':'fails', fn=n=>isFinite(n)?fmtNum(n,'f',3):'∞';
      el.querySelector('#fOut').innerHTML=`<div class="feq"><div>σ1 = ${F(s1)}, σ2 = ${F(s2)}, σ3 = ${F(s3)}</div></div>
        <h5 class="fbh">von Mises (distortion energy)</h5><div class="feq"><div>σv = √(½[(σ1−σ2)² + (σ2−σ3)² + (σ3−σ1)²]) = <b>${F(vm)}</b></div><div>n = σY/σv = <b>${fn(nv)}</b> (${ok(nv)})</div></div>
        <h5 class="fbh">Tresca (maximum shear stress)</h5><div class="feq"><div>τmax = (σ1 − σ3)/2 = ${F(tr/2)}; σ1 − σ3 = <b>${F(tr)}</b></div><div>n = σY/(σ1 − σ3) = <b>${fn(nt)}</b> (${ok(nt)})</div></div>
        <h5 class="fbh">Mohr-Coulomb (brittle)</h5><div class="feq"><div>${s1>=0&&s3<=0?'σ1/σt − σ3/σc':s1>=0?'σ1/σt':'−σ3/σc'} = <b>${fmtNum(mc,'f',3)}</b> → n = <b>${fn(nmc)}</b> (${ok(nmc)})</div><div>Envelope τ = c − σ·tanφ: sinφ = (σc − σt)/(σc + σt) → φ = ${fmtNum(Math.asin((sc-st)/(sc+st))*180/Math.PI,'f',2)}°, c = √(σt·σc)/2 = ${F(Math.sqrt(st*sc)/2)}</div></div>
        <h5 class="fbh">Maximum normal stress (Rankine)</h5><div class="feq"><div>max(σ1/σt, −σ3/σc) = ${fmtNum(mn,'f',3)} → n = <b>${fn(1/mn)}</b> (${ok(1/mn)})</div></div>`;
      const [c,w,h]=TL.cv(el,'fCv'), R=Math.max(sY,st,sc,Math.abs(s1),Math.abs(s2))*1.15, k=Math.min(w,h)/(2*R), ox=w/2, oy=h/2, X=v=>ox+v*k, Y=v=>oy-v*k;
      c.strokeStyle='#999'; c.lineWidth=1; c.beginPath(); c.moveTo(5,oy); c.lineTo(w-5,oy); c.moveTo(ox,5); c.lineTo(ox,h-5); c.stroke(); TL.txt(c,'σ1',w-12,oy-8,'#555'); TL.txt(c,'σ2',ox+12,10,'#555');
      c.strokeStyle='#0000FF'; c.lineWidth=1.5; c.beginPath(); for(let i=0;i<=120;i++){ const t=i/120*2*Math.PI, a=Math.cos(t), b=Math.sin(t), r=sY/Math.sqrt(a*a-a*b+b*b); i?c.lineTo(X(r*a),Y(r*b)):c.moveTo(X(r*a),Y(r*b)); } c.stroke();
      c.strokeStyle='#008000'; c.beginPath(); [[sY,0],[sY,sY],[0,sY],[-sY,0],[-sY,-sY],[0,-sY],[sY,0]].forEach(([a,b],i)=>i?c.lineTo(X(a),Y(b)):c.moveTo(X(a),Y(b))); c.stroke();
      c.strokeStyle='#E07000'; c.beginPath(); [[st,0],[st,st],[0,st],[-sc,0],[-sc,-sc],[0,-sc],[st,0]].forEach(([a,b],i)=>i?c.lineTo(X(a),Y(b)):c.moveTo(X(a),Y(b))); c.stroke();
      const pa=s3===0?[s1,s2]:ps.filter(v=>Math.abs(v)>0).slice(0,2); if(pa.length===2){ c.fillStyle='#D00000'; c.beginPath(); c.arc(X(pa[0]),Y(pa[1]),4,0,7); c.fill(); TL.txt(c,'(σ1, σ2)',X(pa[0])+6,Y(pa[1])-8,'#D00000','left'); }
      { /* Mohr-Coulomb on Mohr's plane: tangent to the circles of diameter [0, σt] and [−σc, 0]; τ = c − σ·tanφ, c = √(σt·σc)/2 */
        const [m,w2,h2]=TL.cv(el,'mcCv'), lo=Math.min(-sc,s3)*1.1, hi=Math.max(st,s1)*1.1, k2=Math.min((w2-20)/(hi-lo),(h2-30)/Math.max(sc/2,st/2,(s1-s3)/2,Math.sqrt(st*sc)/2,1e-12)), o2=(w2-(hi-lo)*k2)/2-lo*k2, oy2=h2-18, Xm=v=>o2+v*k2, Ym=t=>oy2-t*k2;
        const sf=(sc-st)/(sc+st), ph=Math.asin(sf), coh=Math.sqrt(st*sc)/2, tn=Math.tan(ph);
        m.strokeStyle='#999'; m.lineWidth=1; m.beginPath(); m.moveTo(4,oy2); m.lineTo(w2-4,oy2); m.moveTo(Xm(0),4); m.lineTo(Xm(0),oy2+4); m.stroke(); TL.txt(m,'σ',w2-8,oy2-8,'#555'); TL.txt(m,'τ',Xm(0)+8,8,'#555');
        m.setLineDash([4,3]); m.strokeStyle='#E07000'; for(const [cc,r] of [[st/2,st/2],[-sc/2,sc/2]]){ m.beginPath(); m.arc(Xm(cc),oy2,r*k2,Math.PI,2*Math.PI); m.stroke(); } m.setLineDash([]);
        m.lineWidth=1.5; m.beginPath(); const sA=lo, sB=coh/Math.max(tn,1e-9); m.moveTo(Xm(sA),Ym(coh-sA*tn)); m.lineTo(Xm(Math.min(sB,hi)),Ym(Math.max(0,coh-Math.min(sB,hi)*tn))); m.stroke();
        const fails=nmc<1; m.strokeStyle='#D00000'; m.fillStyle=fails?'rgba(255,0,0,.15)':'rgba(255,0,0,.06)'; m.beginPath(); m.arc(Xm((s1+s3)/2),oy2,Math.abs(s1-s3)/2*k2,Math.PI,2*Math.PI); m.fill(); m.stroke();
        TL.txt(m,`φ = ${fmtNum(ph*180/Math.PI,'f',1)}°, c = ${fq('stress',coh)}`,Xm(0)-6,Ym(coh)-8,'#E07000','right'); }
      // model check
      const mo=el.querySelector('#fMod'), S=ensureRes(); if(!S){ mo.innerHTML='<p class="tnote">Analyze the model (it must be stable) to check its members.</p>'; return; }
      const rows=[]; for(const r of S.recs){ let best={v:0,x:0,y:0}; const n=Math.max(8,Math.min(64,Math.ceil(r.L/.05)));
        for(let i=0;i<=n;i++){ const x=r.L*i/n, s=sectionStress(r,x); const pts=s.taus||[{yf:s.cUp,tau:0},{yf:-s.cLow,tau:0},{yf:0,tau:s.As>0?r.V(x)/s.As:0}];
          for(const p of pts){ const sg=s.sig(p.yf), v=Math.sqrt(sg*sg+3*p.tau*p.tau); if(v>best.v) best={v,x,y:p.yf,s:sg,t:p.tau}; } }
        const ms=matStrength(r.mat); rows.push({r,...best,sYm:ms?ms.sy:sY,own:!!ms}); }
      rows.sort((a,b)=>b.v-a.v);
      mo.innerHTML=`<table class="mt fbt"><tr><th>Member</th><th>σv max (${su})</th><th>at x</th><th>fiber y</th><th>σ, τ there</th><th>material, σY</th><th>σv/σY</th></tr>${rows.map(o=>`<tr><td>${o.r.m.id}</td><td>${fq('stress',o.v)}</td><td>${fqu('len',o.x)}</td><td>${fqu('sec',o.y)}</td><td>${fq('stress',o.s||0)}, ${fq('stress',o.t||0)}</td><td>${esc(o.r.mat?.name||'')}, ${fq('stress',o.sYm)}${o.own?'':'*'}</td><td class="${o.v>o.sYm?'tT':''}">${fmtNum(o.v/o.sYm,'f',3)}</td></tr>`).join('')}</table>
        <p class="tnote">σ = N/A − M·y/I and τ = V·Q/(I·b) at each fiber of each section (every ${'≈'}5 cm along the member); σv = √(σ² + 3τ²) is the von Mises stress of that plane-stress state. Ratio above 1 (red): yields. Each member uses the yield stress of its own material (σY from its Material Parameters panel, or the literature preset of its type); * the typed σY (generic material without values).</p>`; };
    ppSource(el,{},pt=>{ const o=el.querySelector('#fMat'), v='m:'+pt.r.m.mat; if([...o.options].some(x=>x.value===v)){ o.value=v; fill(); } ppVal(el,'s1',toD('stress',pt.s1)); ppVal(el,'s2',toD('stress',pt.s2)); ppVal(el,'s3',0); ppLock(el,['s1','s2','s3'],true); run(); },()=>{ ppLock(el,['s1','s2','s3'],false); run(); });
    el.addEventListener('input',run); fill(); run(); }); }

/* ---- Composite section (geometry of masses): parts with holes, centroid, Ix, Iy, Ixy by the parallel-axis theorem, principal axes ----
   Parts: rectangle b×h (x, y = lower-left corner), circle d (x, y = center), right triangle b×h (right angle at x, y, legs along +x and +y),
   semicircle d (flat side down, x, y = center of the flat side). Lengths in section units; a hole subtracts its area. */
const CS_TYPES={rect:['Rectangle','b','h'],circ:['Circle','d',''],tri:['Right triangle','b','h'],semi:['Semicircle','d','']};
function csProps(t,a,b){ switch(t){
  case 'rect': return {A:a*b,cx:a/2,cy:b/2,Ix:a*b**3/12,Iy:b*a**3/12,Ixy:0};
  case 'circ': return {A:Math.PI*a*a/4,cx:0,cy:0,Ix:Math.PI*a**4/64,Iy:Math.PI*a**4/64,Ixy:0};
  case 'tri': return {A:a*b/2,cx:a/3,cy:b/3,Ix:a*b**3/36,Iy:b*a**3/36,Ixy:-a*a*b*b/72};
  case 'semi': { const r=a/2; return {A:Math.PI*r*r/2,cx:0,cy:4*r/(3*Math.PI),Ix:(Math.PI/8-8/(9*Math.PI))*r**4,Iy:Math.PI*r**4/8,Ixy:0}; } } }
function toolComposite(){ const lu=U('sec');
  const parts=ui.csParts||(ui.csParts=[{t:'rect',a:200,b:20,x:-100,y:280,hole:false},{t:'rect',a:20,b:280,x:-10,y:0,hole:false},{t:'circ',a:10,b:0,x:0,y:140,hole:true}]);
  const body=`<div class="tcols"><div class="tin"><table class="mt fbt" id="csT"></table><div class="btnrow" style="justify-content:flex-start;margin:4px 0"><select id="csAdd">${Object.entries(CS_TYPES).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select><button class="pb" data-cs="add">Add part</button><button class="pb" data-cs="sec">Create section</button></div>
    <p class="tnote">Dimensions and positions in ${lu}. Rectangle: (x, y) lower-left corner. Circle: center. Right triangle: the right-angle corner, legs b along +x and h along +y. Semicircle: center of the flat side, flat side down.</p><div id="csOut" class="tout"></div></div>
    <div><canvas id="csCv" style="width:360px;height:360px;display:block"></canvas></div></div>`;
  toolDlg('Composite Section',body,el=>{ const tab=()=>{ el.querySelector('#csT').innerHTML=`<tr><th>Part</th><th>${CS_TYPES.rect[1]}/d</th><th>h</th><th>x</th><th>y</th><th>Hole</th><th></th></tr>`+parts.map((p,i)=>`<tr><td>${i+1}. ${CS_TYPES[p.t][0]}</td>${['a','b','x','y'].map(k=>`<td>${k==='b'&&!CS_TYPES[p.t][2]?'':`<input data-ci="${i}" data-cf="${k}" value="${p[k]}" style="width:52px">`}</td>`).join('')}<td><input type="checkbox" data-ci="${i}" data-cf="hole" ${p.hole?'checked':''}></td><td><button class="pb" style="min-width:0;padding:0 6px" data-cs="del:${i}">✕</button></td></tr>`).join(''); };
    const calc=()=>{ const f=fac('sec'), rows=parts.map((p,i)=>{ const q=csProps(p.t,p.a*f,p.b*f), s=p.hole?-1:1, x0=p.x*f, y0=p.y*f; return {i,p,s,A:s*q.A,xc:x0+q.cx,yc:y0+q.cy,Ix:s*q.Ix,Iy:s*q.Iy,Ixy:s*q.Ixy}; });
      const A=rows.reduce((a,r)=>a+r.A,0), Sx=rows.reduce((a,r)=>a+r.A*r.yc,0), Sy=rows.reduce((a,r)=>a+r.A*r.xc,0), xb=A?Sy/A:0, yb=A?Sx/A:0;
      rows.forEach(r=>{ r.dx=r.xc-xb; r.dy=r.yc-yb; });
      const Ix=rows.reduce((a,r)=>a+r.Ix+r.A*r.dy**2,0), Iy=rows.reduce((a,r)=>a+r.Iy+r.A*r.dx**2,0), Ixy=rows.reduce((a,r)=>a+r.Ixy+r.A*r.dx*r.dy,0);
      const C=(Ix+Iy)/2, R=Math.hypot((Ix-Iy)/2,Ixy), I1=C+R, I2=C-R, tp=.5*Math.atan2(-2*Ixy,Ix-Iy);
      return {rows,A,Sx,Sy,xb,yb,Ix,Iy,Ixy,I1,I2,tp,f}; };
    const run=()=>{ const c=calc(), L=v=>fq('sec',v), Ar=v=>fq('area',v), In=v=>fq('inertia',v), au=U('area'), iu=U('inertia');
      el.querySelector('#csOut').innerHTML=`<table class="mt fbt"><tr><th>Part</th><th>A (${au})</th><th>x̄ᵢ</th><th>ȳᵢ</th><th>Ixᵢ (own)</th><th>dy</th><th>A·dy²</th><th>Iyᵢ (own)</th><th>dx</th><th>A·dx²</th></tr>
        ${c.rows.map(r=>`<tr><td>${r.i+1}${r.p.hole?' (hole)':''}</td><td>${Ar(r.A)}</td><td>${L(r.xc)}</td><td>${L(r.yc)}</td><td>${In(r.Ix)}</td><td>${L(r.dy)}</td><td>${In(r.A*r.dy**2)}</td><td>${In(r.Iy)}</td><td>${L(r.dx)}</td><td>${In(r.A*r.dx**2)}</td></tr>`).join('')}
        <tr><td><b>Σ</b></td><td><b>${Ar(c.A)}</b></td><td colspan="8"></td></tr></table>
        <div class="feq"><div>x̄ = ΣAᵢx̄ᵢ/ΣAᵢ = ${fmtNum(c.Sy/c.f**3,'e',4)} ${lu}³ / ${fmtNum(c.A/c.f**2,'e',4)} ${lu}² = <b>${L(c.xb)} ${lu}</b>, ȳ = ΣAᵢȳᵢ/ΣAᵢ = <b>${L(c.yb)} ${lu}</b></div>
        <div>Ix = Σ(Ixᵢ + Aᵢ·dyᵢ²) = <b>${In(c.Ix)} ${iu}</b></div><div>Iy = Σ(Iyᵢ + Aᵢ·dxᵢ²) = <b>${In(c.Iy)} ${iu}</b></div><div>Ixy = Σ(Ixyᵢ + Aᵢ·dxᵢ·dyᵢ) = <b>${In(c.Ixy)} ${iu}</b></div>
        <div>I1,2 = (Ix+Iy)/2 ± √(((Ix−Iy)/2)² + Ixy²) = <b>${In(c.I1)}</b>, <b>${In(c.I2)}</b> ${iu}</div><div>tan2θp = −2Ixy/(Ix − Iy) → θp = <b>${fmtNum(c.tp*180/Math.PI,'f',2)}°</b> (axis of I1 from x, counterclockwise)</div></div>
        <p class="tnote">Axes through the centroid: x horizontal, y up. dy = ȳᵢ − ȳ, dx = x̄ᵢ − x̄. Own moments of inertia about each part's centroid (a hole is negative).</p>`;
      const [g,w,h]=TL.cv(el,'csCv'); let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity; const box=(a,b)=>{ x0=Math.min(x0,a); x1=Math.max(x1,a); y0=Math.min(y0,b); y1=Math.max(y1,b); };
      const shp=p=>{ const f=c.f, a=p.a*f, b=p.b*f, x=p.x*f, y=p.y*f; switch(p.t){ case 'rect': return [[x,y],[x+a,y],[x+a,y+b],[x,y+b]]; case 'tri': return [[x,y],[x+a,y],[x,y+b]];
        case 'circ': return [...Array(48)].map((_,k)=>[x+a/2*Math.cos(k/48*2*Math.PI),y+a/2*Math.sin(k/48*2*Math.PI)]); case 'semi': return [...Array(25)].map((_,k)=>[x+a/2*Math.cos(k/24*Math.PI),y+a/2*Math.sin(k/24*Math.PI)]); } };
      const polys=parts.map(p=>({p,pts:shp(p)})); polys.forEach(o=>o.pts.forEach(q=>box(...q))); const span=Math.max(x1-x0,y1-y0)||1, k=(Math.min(w,h)-50)/span, ox=w/2-(x0+x1)/2*k, oy=h/2+(y0+y1)/2*k, X=v=>ox+v*k, Y=v=>oy-v*k;
      for(const o of polys){ g.beginPath(); o.pts.forEach((q,i)=>i?g.lineTo(X(q[0]),Y(q[1])):g.moveTo(X(q[0]),Y(q[1]))); g.closePath(); g.fillStyle=o.p.hole?'#FFFFFF':'rgba(0,0,255,.18)'; g.fill(); g.strokeStyle=o.p.hole?'#D00000':'#0000FF'; g.lineWidth=1.2; g.stroke(); }
      polys.forEach((o,i)=>{ const r=c.rows[i]; TL.txt(g,String(i+1),X(r.xc),Y(r.yc),'#333'); });
      g.strokeStyle='#C000C0'; g.setLineDash([5,3]); g.beginPath(); g.moveTo(5,Y(c.yb)); g.lineTo(w-5,Y(c.yb)); g.moveTo(X(c.xb),5); g.lineTo(X(c.xb),h-5); g.stroke(); g.setLineDash([]);
      const L2=Math.min(w,h)*.42, ct=Math.cos(c.tp), st=Math.sin(c.tp); g.strokeStyle='#E07000'; g.beginPath(); g.moveTo(X(c.xb)-ct*L2,Y(c.yb)+st*L2); g.lineTo(X(c.xb)+ct*L2,Y(c.yb)-st*L2); g.moveTo(X(c.xb)+st*L2,Y(c.yb)+ct*L2); g.lineTo(X(c.xb)-st*L2,Y(c.yb)-ct*L2); g.stroke();
      g.fillStyle='#C000C0'; g.beginPath(); g.arc(X(c.xb),Y(c.yb),4,0,7); g.fill(); TL.txt(g,'C',X(c.xb)+8,Y(c.yb)+10,'#C000C0','left'); TL.txt(g,'1',X(c.xb)+ct*L2+8,Y(c.yb)-st*L2,'#E07000');
      el._cs=c; };
    tab(); run();
    el.addEventListener('input',e=>{ const i=e.target.dataset.ci; if(i==null) return; const p=parts[+i], k=e.target.dataset.cf; if(k==='hole') p.hole=e.target.checked; else { const v=pnum(e.target.value); if(v==null) return; p[k]=v; } run(); });
    el.addEventListener('change',e=>{ if(e.target.dataset.cf==='hole'){ parts[+e.target.dataset.ci].hole=e.target.checked; run(); } });
    el.addEventListener('click',e=>{ const b=e.target.closest('[data-cs]'); if(!b) return; const [a,i]=b.dataset.cs.split(':');
      if(a==='add'){ const t=el.querySelector('#csAdd').value; parts.push({t,a:t==='rect'||t==='tri'?100:100,b:t==='rect'||t==='tri'?50:0,x:0,y:0,hole:false}); tab(); run(); }
      if(a==='del'){ parts.splice(+i,1); tab(); run(); }
      if(a==='sec'){ const c=el._cs; if(!(c&&c.A>0&&c.Ix>0)) return; let y0=Infinity,y1=-Infinity; parts.forEach(p=>{ const f=c.f, b=p.b*f, a=p.a*f, y=p.y*f; const lo=p.t==='circ'?y-a/2:y, hi=p.t==='circ'?y+a/2:p.t==='semi'?y+a/2:y+b; if(!p.hole){ y0=Math.min(y0,lo); y1=Math.max(y1,hi); } });
        commit(()=>{ const it=newItem('sec',{name:`Composite ${L_('sec').length+1}`,type:'integral',orient:0,p:{A:c.A,As:c.A,I:c.Ix,d:y1-y0,yb:c.yb-y0}}); M.cur.sec=it.id; ui.panel='sec'; });
        closeDlg(); ui.msg=`Section "${item('sec',M.cur.sec).name}" created with A, I about the horizontal centroidal axis, d and ȳ; As = A (edit it in the Section panel).`; renderAll(); } }); }); }

/* ---- Compatibility equation of a straight axial bar between two supports (force method, one redundant). The chain is the member and the
   collinear members that continue it; both end supports hold it along its axis, no inner node is held along it and no other member joins it.
   The support at the far end B is removed and replaced by its force X (tension positive). In the released bar N⁰(x) comes from the loads
   between the cut and B; δ⁰ = Σ(∫N⁰ dx/(EA) + α·ΔT·L); f = Σ L/(EA). Compatibility: δ⁰ + X·f = Δ (Δ = 0, or the prescribed movement of B
   relative to A), so X = (Δ − δ⁰)/f and N = N⁰ + X, checked against the stiffness solution. ---- */
function axialCompat(S,r0){ if(M.opt.truss) return null; const ch=beamChain(S,r0,true), d=ch.d, n=ch.ids.length, nd=k=>nodeById(ch.ids[k]);
  const along=(sp)=>{ if(!sp) return 'free'; const th=((sp.x===1&&sp.y===1&&sp.r===1)?0:sp.ang||0)*Math.PI/180, ax=[[Math.cos(th),Math.sin(th)],[-Math.sin(th),Math.cos(th)]], on=[0,1].filter(j=>Math.abs(ax[j][0]*d[0]+ax[j][1]*d[1])>1e-9), st=[sp.x,sp.y];
    return on.every(j=>st[j]===1)?(sp.pr?'pr':'held'):on.some(j=>st[j]===2)?'spring':'free'; };
  const ea=along(nd(0).sup), eb=along(nd(n-1).sup);
  if(ea==='free'||eb==='free') return {ch,note:`The bar is free along its axis at node ${ch.ids[ea==='free'?0:n-1]}: it is statically determinate along the axis (no compatibility equation is needed).`};
  if(ea==='spring'||eb==='spring') return {ch,note:'An end support is a spring along the axis: the compatibility equation would include the spring; the stiffness solution handles it.'};
  for(let k=1;k<n-1;k++){ const id=ch.ids[k]; if(S.recs.some(r=>(r.m.i===id||r.m.j===id)&&!ch.segs.includes(r))) return {ch,note:`Other members join the bar at node ${id}: it is part of a frame, so its compatibility is solved with the whole structure.`};
    if(along(nd(k).sup)!=='free') return {ch,note:`Node ${id} is also held along the axis: the bar has more than one redundant.`}; }
  const ts=ch.ts, L=ch.L, kd=S.idx;
  const nodalF=ch.ids.map((id,k)=>{ if(k===0) return 0; const ld=item('nodal',nd(k).load); return ld?(ld.fx||0)*d[0]+(ld.fy||0)*d[1]:0; });
  const seg=ch.segs.map((r,k)=>{ const f=ch.dir(r), a=ts[k], b=ts[k+1], s=f?1:-1, pc=tl=>s*(r.pi+(r.pj-r.pi)*(f?tl:r.L-tl)/r.L);   /* axial load per length along d at local chain offset tl */
    return {r,a,b,f,pc}; });
  const pInt=(k,t)=>{ const g=seg[k], h=g.b-t; if(h<=0) return 0; const t0=t-g.a; return h/6*(g.pc(t0)+4*g.pc(t0+h/2)+g.pc(g.b-g.a)); };   /* ∫ from t to the segment end, exact for linear p */
  const N0=t=>{ let v=0; ch.ids.forEach((id,k)=>{ if(ts[k]>t+1e-12*L) v+=nodalF[k]; }); seg.forEach((g,k)=>{ if(g.b>t) v+=pInt(k,Math.max(t,g.a)); }); return v; };
  const Tc=r=>{ const lt=item('therm',r.m.ld.t); return lt?(lt.tb||0)+((lt.tt||0)-(lt.tb||0))*(r.P.yb/r.P.d||0):0; };
  const rows=seg.map(g=>{ const r=g.r, h=g.b-g.a, n0a=N0(g.a+1e-9*L), n0m=N0((g.a+g.b)/2), n0b=N0(g.b-1e-9*L), iN=h/6*(n0a+4*n0m+n0b), al=r.mat.alpha||0, T=Tc(r);
    return {r,h,n0a,n0b,EA:r.EA,dN:iN/r.EA,dT:al*T*h,al,T,f:h/r.EA}; });
  const uA=S.rm.get(ch.segs[0].m.id), uB=S.rm.get(ch.segs[n-2].m.id), ud=(r,end)=>{ const u=r.defl(end?r.L:0); return u[0]*d[0]+u[1]*d[1]; };
  const Da=ch.dir(ch.segs[0])?ud(uA,0):ud(uA,1), Db=ch.dir(ch.segs[n-2])?ud(uB,1):ud(uB,0), Delta=(ea==='pr'||eb==='pr')?Db-Da:0;
  const d0=rows.reduce((s,o)=>s+o.dN+o.dT,0), fs=rows.reduce((s,o)=>s+o.f,0), X=(Delta-d0)/fs;
  rows.forEach(o=>{ o.Na=o.n0a+X; o.Nb=o.n0b+X; const r=o.r, f=ch.dir(r); o.NAa=r.N(f?0:r.L); o.NAb=r.N(f?r.L:0); });
  const Ftot=nodalF.reduce((s,v)=>s+v,0)+seg.reduce((s,g,k)=>s+pInt(k,g.a),0);
  return {ch,rows,d0,fs,X,Delta,pr:ea==='pr'||eb==='pr',RA:-(X+Ftot),nodalF}; }
function axialCompatHTML(S,r0){ const C=axialCompat(S,r0); if(!C) return ''; const ch=C.ch, A=ch.ids[0], B=ch.ids[ch.ids.length-1];
  if(C.note) return `<h5 class="fbh">Compatibility</h5><p class="tnote" style="margin:0">Bar: nodes ${ch.ids.join(' – ')}. ${C.note}</p>`;
  const e4=v=>fmtNum(v,'e',4), ref=Math.max(...C.rows.map(o=>Math.max(Math.abs(o.NAa),Math.abs(o.NAb))),1e-12), z=v=>Math.abs(v)<1e-9*ref?0:v;
  const ok=C.rows.every(o=>Math.abs(o.Na-o.NAa)<=1e-6*ref&&Math.abs(o.Nb-o.NAb)<=1e-6*ref), nn=(a,b)=>Math.abs(a-b)>1e-9*ref?`${fq('force',z(a))} → ${fq('force',z(b))}`:fq('force',z(a));
  return `<h5 class="fbh">Compatibility (statically indeterminate bar)</h5>
   <p style="margin:0">Bar: nodes ${ch.ids.join(' – ')}, held along its axis at nodes ${A} and ${B}: one redundant. Remove the support at node ${B} along the axis and replace it by its force X (positive when it stretches the bar). In the released bar N⁰ comes from the loads between each section and node ${B}.</p>
   <table class="mt fbt"><tr><th>Member</th><th>L (${U('len')})</th><th>EA (kN)</th><th>N⁰ (${U('force')})</th><th>∫N⁰dx/EA (${U('disp')})</th><th>α·ΔT·L (${U('disp')})</th><th>L/EA (m/kN)</th></tr>
   ${C.rows.map(o=>`<tr><td>${o.r.m.id}</td><td>${fq('len',o.h)}</td><td>${e4(o.EA)}</td><td>${nn(o.n0a,o.n0b)}</td><td>${fq('disp',o.dN)}</td><td>${fq('disp',o.dT)}</td><td>${e4(o.f)}</td></tr>`).join('')}</table>
   <div class="feq"><div>δ<sub>${A}${B}</sub> = Σ(∫N⁰dx/EA + α·ΔT·L) + X·Σ L/EA = ${C.pr?`Δ (prescribed movement of node ${B} relative to node ${A}: ${fqu('disp',C.Delta)})`:'0 (the supports do not move)'}</div>
   <div>${e4(C.d0)} m + X·${e4(C.fs)} m/kN = ${e4(C.Delta)} m → X = <b>${fqu('force',C.X)}</b></div>
   <div>N = N⁰ + X; reactions along the axis (toward node ${B} positive): at node ${B} ${fqu('force',C.X)}, at node ${A} ${fqu('force',C.RA)}</div></div>
   <table class="mt fbt"><tr><th>Member</th><th>N = N⁰ + X (${U('force')})</th><th>analysis</th></tr>${C.rows.map(o=>`<tr><td>${o.r.m.id}</td><td>${nn(o.Na,o.Nb)}</td><td>${nn(o.NAa,o.NAb)}</td></tr>`).join('')}</table>
   <p class="tnote" style="margin:2px 0 0">${ok?'N from the compatibility equation equals the axial force of the stiffness solution ✓':'N differs from the stiffness solution (check the supports).'}</p>`; }

/* ---- Axial deformation of each member: σ = N/A, ε = σ/E + α·ΔT, δ = ∫N/(EA)dx + α·ΔT·L, compared with the elongation u_j − u_i from the
   analysis (statically indeterminate cases included: the stiffness method enforces compatibility). ΔT is the temperature change at the
   centroid of a thermal load. ---- */
function toolAxial(){ const S=ensureRes(); if(!S){ msgBox('Axial Deformation\n\nThe model must be analyzed first (it is unstable or incomplete).'); return; }
  const su=U('stress'), du=U('disp');
  const rows=S.recs.map(r=>{ const m=r.m, lt=item('therm',m.ld.t), al=r.mat.alpha||0, Tcg=lt?(lt.tb||0)+((lt.tt||0)-(lt.tb||0))*(r.P.yb/r.P.d||0):0;
    const Ni=r.N(0), Nj=r.N(r.L), NL=r.L/6*(Ni+4*r.N(r.L/2)+Nj);   /* Simpson: exact, N(x) is at most quadratic */
    const EA=r.mat.E*r.P.A, dM=NL/EA, dT=al*Tcg*r.L, dU=r.ul[3]-r.ul[0], sig=Ni/r.P.A;
    const ref=Math.max(Math.abs(dM),Math.abs(dT),Math.abs(dU),1e-300), z=v=>Math.abs(v)<1e-9*ref?0:v;   /* round-off of a restrained elongation prints as 0 */
    return {r,Ni,Nj,sig,eps:z(sig/r.mat.E+al*Tcg),Tcg,al,EA,dM,dT,dU,z,rigid:m.rigid||!m.axial}; });
  const body=`<p style="margin:0">δ is the change in length of each member. N(x) varies only under an axial distributed load; then ∫N dx is used instead of N·L.</p>
    <table class="mt fbt"><tr><th>Member</th><th>N (${U('force')})</th><th>σ = N/A (${su})</th><th>ε</th><th>N·L/(E·A) (${du})</th><th>α·ΔT·L (${du})</th><th>δ (${du})</th><th>u<sub>j</sub> − u<sub>i</sub> (${du})</th></tr>
    ${rows.map(o=>`<tr><td>${o.r.m.id}${o.rigid?'*':''}</td><td>${fq('force',o.Ni)}${Math.abs(o.Ni-o.Nj)>1e-9*Math.max(1,Math.abs(o.Ni))?` → ${fq('force',o.Nj)}`:''}</td><td class="${o.sig>1e-9?'tT':o.sig<-1e-9?'tC':''}">${fq('stress',o.sig)}</td><td>${fmtNum(o.eps,'e',3)}</td><td>${fq('disp',o.dM)}</td><td>${fq('disp',o.dT)}</td><td><b>${fq('disp',o.z(o.dM+o.dT))}</b></td><td>${fq('disp',o.z(o.dU))}</td></tr>`).join('')}</table>
    <p class="tnote">ε = σ/E + α·ΔT (ΔT at the centroid). The last column comes from the nodal displacements of the analysis; it equals δ, which is the compatibility condition the stiffness method enforces (in statically indeterminate structures the restrained thermal elongation becomes stress: σ = N/A ≠ 0 with δ smaller than α·ΔT·L).${rows.some(o=>o.rigid)?' * Rigid member or axial deformation off: its EA is made very large, so δ ≈ 0.':''}</p>
    <h5 class="fbh">Detail</h5><select id="axSel">${rows.map((o,i)=>`<option value="${i}">Member ${o.r.m.id}</option>`).join('')}</select><div id="axD" class="feq"></div><div id="axC"></div>`;
  toolDlg('Axial Deformation',body,el=>{ const show=()=>{ const o=rows[+el.querySelector('#axSel').value]; if(!o) return; const r=o.r;
      el.querySelector('#axD').innerHTML=`<div>A = ${fqu('area',r.P.A)}, E = ${fqu('E',r.mat.E)}, L = ${fqu('len',r.L)}, EA = ${fmtNum(o.EA,'e',4)} kN</div>
        <div>σ = N/A = ${fqu('force',o.Ni)} / ${fqu('area',r.P.A)} = <b>${fqu('stress',o.sig)}</b></div>
        <div>δ<sub>N</sub> = N·L/(E·A) = ${fqu('force',o.Ni)}·${fqu('len',r.L)} / ${fmtNum(o.EA,'e',4)} kN = <b>${fqu('disp',o.dM)}</b></div>
        <div>δ<sub>T</sub> = α·ΔT·L = ${fmtNum(o.al,'e',3)}·${fmtNum(o.Tcg,'f',2)} °C·${fqu('len',r.L)} = <b>${fqu('disp',o.dT)}</b></div>
        <div>δ = δ<sub>N</sub> + δ<sub>T</sub> = <b>${fqu('disp',o.dM+o.dT)}</b>; from the displacements: u<sub>j</sub> − u<sub>i</sub> = ${fqu('disp',o.dU)}</div>
        <div>ε = δ/L = ${fmtNum((o.dM+o.dT)/r.L,'e',4)}${o.Tcg?`; restrained thermal stress part: E·(ε − α·ΔT) = ${fqu('stress',r.mat.E*((o.dM+o.dT)/r.L-o.al*o.Tcg))}`:''}</div>`; el.querySelector('#axC').innerHTML=axialCompatHTML(S,r); };
    el.querySelector('#axSel').onchange=show; show(); }); }

/* ---- Deflection by double integration: EI·v″(x) = M(x) along a member (Euler-Bernoulli), v toward the upper fibers, x from node i.
   M(x) is the member's cubic; integrating twice gives v(x) up to C1·x + C2, found from the end deflections v(0) and v(L) of the analysis
   (for a simply supported span both are zero). The slope at the start then follows and is checked against the analysis. ---- */
function toolDeflection(){ const S=ensureRes(); if(!S){ msgBox('Deflection\n\nThe model must be analyzed first (it is unstable or incomplete).'); return; }
  const pre=ui.pq&&S.rm.get(ui.pq.mid)?ui.pq.mid:(ui.fbd&&ui.fbd.t==='m'?ui.fbd.id:S.recs[0].m.id);
  const body=`<label class="ck">Member <select id="dfSel">${S.recs.map(r=>`<option value="${r.m.id}"${r.m.id===pre?' selected':''}>${r.m.id} (node ${r.m.i} → ${r.m.j})</option>`).join('')}</select></label><div id="dfOut"></div><canvas id="dfCv" style="width:100%;height:200px;display:block;margin-top:6px"></canvas>`;
  toolDlg('Deflection by Double Integration',body,el=>{ const run=()=>{ const r=S.rm.get(+el.querySelector('#dfSel').value); if(!r) return; const L=r.L, EI=r.EI, sg=r.sg, P=memPolys(r), c=P.M;
      const vi=sg*r.ul[1], vj=sg*r.ul[4], thi=sg*r.ul[2], thj=sg*r.ul[5];   /* toward the upper fibers; rotations of the member ends */
      const I1=[0,c[0],c[1]/2,c[2]/3,c[3]/4], I2=[0,0,c[0]/2,c[1]/6,c[2]/12,c[3]/20], ev=(p,x)=>p.reduce((a,k,i)=>a+k*x**i,0);
      const C2=EI*vi, C1=(EI*vj-ev(I2,L)-C2)/L, v=x=>(ev(I2,x)+C1*x+C2)/EI, th=x=>(ev(I1,x)+C1)/EI;
      const ref=Math.max(...r.q.map(Math.abs),1e-12), pt=(cs,cat)=>polyText(cs,null,L,ref*L**2), fm=v=>fqu('disp',v), fr=v=>`${fmtNum(toD('rot',v),'e',3)} ${U('rot')}`;
      let xm=null, vm=0; for(let k=0;k<=400;k++){ const x=L*k/400, vv=v(x); if(Math.abs(vv)>Math.abs(vm)){ vm=vv; xm=x; } }
      const sh=r.phi>1e-9, warn=(m=>m.rigid?'Rigid member: EI is made very large, so the deflection is that of a rigid body.':'')(r.m);
      el.querySelector('#dfOut').innerHTML=`<div class="feq"><div>EI = E·I = ${fmtNum(EI,'e',4)} kN·m², L = ${fqu('len',L)}</div>
        <div>EI·v″(x) = M(x) = ${pt(c)}</div>
        <div>EI·v′(x) = ${pt(I1,'force')} + C₁</div><div>EI·v(x) = ${pt(I2,'force')} + C₁·x + C₂ &nbsp; (coefficients in kN·m units, x in m)</div>
        <div>v(0) = ${fm(vi)} → C₂ = EI·v(0) = ${fmtNum(C2,'e',4)} kN·m³</div>
        <div>v(L) = ${fm(vj)} → C₁ = [EI·v(L) − (EI·v(L) without C) − C₂]/L = ${fmtNum(C1,'e',4)} kN·m²</div>
        <div>Slope at the start: v′(0) = C₁/EI = <b>${fr(th(0))}</b> (analysis: ${fr(thi)}); at the end: v′(L) = <b>${fr(th(L))}</b> (analysis: ${fr(thj)})</div>
        <div>Largest deflection in the member: <b>${fm(vm)}</b> at x = ${fqu('len',xm)}${Math.abs(v(L/2))>0?`; at midspan v(L/2) = ${fm(v(L/2))}`:''}</div></div>
        <p class="tnote">v is measured toward the member's upper fibers (Ftool's convention); the polynomial terms use x in metres and kN. Displacements of the ends come from the analysis (axial shortening and rigid-body rotation of the member included).${sh?' This member includes shear deformation (Timoshenko), which double integration of M/EI leaves out, so the slopes differ slightly.':''} ${warn}</p>`;
      const [g,w,h]=TL.cv(el,'dfCv'), n=200, ys=[...Array(n+1)].map((_,k)=>v(L*k/n)), mx=Math.max(...ys.map(Math.abs),1e-30), X=x=>20+x/L*(w-40), Y=y=>h/2-y/mx*(h/2-24);
      g.strokeStyle='#666600'; g.lineWidth=2; g.beginPath(); g.moveTo(X(0),h/2); g.lineTo(X(L),h/2); g.stroke();
      g.strokeStyle='#0000FF'; g.lineWidth=1.5; g.beginPath(); ys.forEach((y,k)=>k?g.lineTo(X(L*k/n),Y(y)):g.moveTo(X(0),Y(y))); g.stroke();
      if(xm!=null){ g.fillStyle='#D00000'; g.beginPath(); g.arc(X(xm),Y(vm),3.5,0,7); g.fill(); TL.txt(g,fm(vm),X(xm)+(X(xm)>w*.8?-6:X(xm)<w*.2?6:0),Y(vm)+(vm>0?12:-10),'#D00000',X(xm)>w*.8?'right':X(xm)<w*.2?'left':'center'); }
      TL.txt(g,`node ${r.m.i}`,X(0),h-8,'#555','left'); TL.txt(g,`node ${r.m.j}`,X(L),h-8,'#555','right'); TL.txt(g,'v(x), scaled',w/2,10,'#555'); };
    el.querySelector('#dfSel').onchange=run; run(); }); }

/* ---- Deflection by singularity functions (Macaulay brackets) on a straight beam: the chosen member and the collinear members that continue it
   with the same EI (a beam split by nodes). x runs from the beam's left end along d, with the upper fibers on the left of d (Ftool's
   lower-fiber convention), and v points toward the upper fibers. M(x) = Σ over the nodes a of ΔM·⟨x−a⟩⁰ + ΔV·⟨x−a⟩¹ + Δq·⟨x−a⟩²/2 + Δq′·⟨x−a⟩³/6,
   with the jumps of M, M′ = V, M″ = q and M‴ taken from the analysis (so they hold the reactions, the loads and the forces of members attached
   at the node). EI·v″ = M integrated twice gives EI·v = Σ ΔM⟨⟩²/2 + ΔV⟨⟩³/6 + Δq⟨⟩⁴/24 + Δq′⟨⟩⁵/120 + Σ EI·Δθₕ⟨x−aₕ⟩¹ + C₁x + C₂, with a slope
   jump Δθₕ at each inner hinge. The unknowns come from the support conditions (v = 0 where a support holds the beam across, v′ = 0 at a fixed
   end); when they are not enough (a beam held by the rest of a frame) the analysis displacements at the ends are used. Extra conditions are checks. ---- */
function beamChain(S,r0,ax){ const d=r0.sg>0?[r0.c,r0.s]:[-r0.c,-r0.s], segs=[r0], used=new Set([r0.m.id]), dir=r=>r.c*d[0]+r.s*d[1]>0;
  const okm=r=>!r.m.rigid&&Math.abs(r.c*d[1]-r.s*d[0])<1e-7&&(ax||Math.abs(r.EI-r0.EI)<=1e-9*r0.EI);
  const grow=(id,fwd)=>{ for(;;){ const c=S.recs.filter(r=>!used.has(r.m.id)&&(r.m.i===id||r.m.j===id)&&okm(r)); if(c.length!==1) return; const r=c[0]; used.add(r.m.id); fwd?segs.push(r):segs.unshift(r); id=r.m.i===id?r.m.j:r.m.i; } };
  grow(dir(r0)?r0.m.j:r0.m.i,true); grow(dir(r0)?r0.m.i:r0.m.j,false);
  const ids=[dir(segs[0])?segs[0].m.i:segs[0].m.j,...segs.map(r=>dir(r)?r.m.j:r.m.i)], P0=nodeById(ids[0]);
  const ts=ids.map(id=>{ const n=nodeById(id); return (n.x-P0.x)*d[0]+(n.y-P0.y)*d[1]; });
  return {d,nrm:[-d[1],d[0]],segs,ids,ts,L:ts[ts.length-1],EI:r0.EI,dir}; }
function singularBeam(S,ch){ const {segs,ids,ts,nrm,EI,L}=ch, n=ids.length, fact=[1,1,2,6,24,120];
  const der=(c,k,x)=>c.reduce((a,ci,i)=>i<k?a:a+ci*fact[i]/fact[i-k]*x**(i-k),0);
  const Dk=(r,k,end)=>{ const f=ch.dir(r), x=(end^(f?0:1))?r.L:0; return (f?1:(-1)**k)*der(memPolys(r).M,k,x); };
  let ref=1e-12; segs.forEach(r=>{ for(let k=0;k<4;k++) for(const e of [0,1]) ref=Math.max(ref,Math.abs(Dk(r,k,e))*L**k); });
  const terms=[], jumps=[];   /* M(x) terms {c,p,a,k}: c·⟨x−a⟩^p */
  for(let k=0;k<n-1;k++){ const J=[0,1,2,3].map(j=>{ const v=Dk(segs[k],j,0)-(k?Dk(segs[k-1],j,1):0); return Math.abs(v)*L**j<1e-9*ref?0:v; });
    jumps.push(J); J.forEach((v,j)=>{ if(v) terms.push({c:v/fact[j],p:j,a:ts[k],k}); }); }
  const br=(x,a,p)=>x<a-1e-9*L?0:p===0?1:Math.max(x-a,0)**p;
  const F=x=>terms.reduce((s,t)=>s+t.c*br(x,t.a,t.p+2)/((t.p+1)*(t.p+2)),0), F1=x=>terms.reduce((s,t)=>s+t.c*br(x,t.a,t.p+1)/(t.p+1),0);
  const endH=(r,id)=>r.m.i===id?r.m.hi:r.m.hj, hinged=k=>{ const nd=nodeById(ids[k]); return !!nd.hinge||(k>0&&endH(segs[k-1],ids[k]))||(k<n-1&&endH(segs[k],ids[k])); };
  const hk=[]; for(let k=1;k<n-1;k++) if(hinged(k)) hk.push(k);
  const at=k=>{ const r=segs[Math.min(k,n-2)], f=ch.dir(r), end=k>Math.min(k,n-2)?1:0, x=(end^(f?0:1))?r.L:0; return {r,x}; };
  const vA=k=>{ const {r,x}=at(k), u=r.defl(x); return u[0]*nrm[0]+u[1]*nrm[1]; }, thA=k=>{ const {r,x}=at(k); return r.rotAt(x); };
  const conds=[];
  for(let k=0;k<n;k++){ const nd=nodeById(ids[k]), sp=nd.sup; if(!sp) continue;
    const ff=sp.x===1&&sp.y===1&&sp.r===1, th=(ff?0:sp.ang||0)*Math.PI/180, ax=[[Math.cos(th),Math.sin(th)],[-Math.sin(th),Math.cos(th)]], st=[sp.x,sp.y];
    const on=[0,1].filter(j=>Math.abs(ax[j][0]*nrm[0]+ax[j][1]*nrm[1])>1e-9);
    if(on.every(j=>st[j]===1)&&!sp.pr) conds.push({q:'v',k,val:0,why:`support at node ${nd.id}`});
    else if(on.every(j=>st[j]===1||st[j]===2)) conds.push({q:'v',k,val:vA(k),why:`${on.some(j=>st[j]===2)?'spring':'prescribed displacement'} at node ${nd.id} (value from the analysis)`});
    if((k===0||k===n-1)&&!hinged(k)){ if(sp.r===1&&!sp.pr) conds.push({q:'t',k,val:0,why:`fixed end at node ${nd.id}`});
      else if(sp.r===1||sp.r===2) conds.push({q:'t',k,val:thA(k),why:`${sp.r===2?'rotational spring':'prescribed rotation'} at node ${nd.id} (value from the analysis)`}); } }
  const nu=2+hk.length, row=c=>{ const x=ts[c.k]; return c.q==='v'?[x,1,...hk.map(h=>br(x,ts[h],1))]:[1,0,...hk.map(h=>br(x,ts[h],0))]; };
  const rhs=c=>{ const x=ts[c.k]; return EI*c.val-(c.q==='v'?F(x):F1(x)); };
  const pick=[], basis=[], sc=[L,1,...hk.map(()=>L)], add=c=>{ if(pick.length>=nu) return false; let w=row(c).map((v,i)=>v/sc[i]); const nn=Math.hypot(...w)||1; w=w.map(v=>v/nn);
    for(const b of basis){ const p=b.reduce((s,v,i)=>s+v*w[i],0); w=w.map((v,i)=>v-p*b[i]); } const r=Math.hypot(...w); if(r<1e-8) return false; basis.push(w.map(v=>v/r)); pick.push(c); return true; };
  conds.forEach(c=>{ c.used=add(c); });
  if(pick.length<nu){ const fb=[{q:'v',k:0},{q:'v',k:n-1},...(hinged(0)?[]:[{q:'t',k:0}]),...(hinged(n-1)?[]:[{q:'t',k:n-1}]),...hk.map(k=>({q:'v',k}))];
    for(const c of fb){ if(pick.length>=nu) break; if(conds.some(o=>o.q===c.q&&o.k===c.k)) continue; c.val=c.q==='v'?vA(c.k):thA(c.k); c.why=`node ${ids[c.k]}, value from the analysis (the beam is held by the rest of the structure)`; c.fb=true; conds.push(c); c.used=add(c); } }
  if(pick.length<nu) return {err:'The supports do not fix this beam: the constants of integration cannot be found.'};
  const A=pick.map(c=>[...row(c),rhs(c)]); for(let i=0;i<nu;i++){ let p=i; for(let r=i+1;r<nu;r++) if(Math.abs(A[r][i])>Math.abs(A[p][i])) p=r; [A[i],A[p]]=[A[p],A[i]];
    for(let r=0;r<nu;r++){ if(r===i) continue; const f=A[r][i]/A[i][i]; for(let c=i;c<=nu;c++) A[r][c]-=f*A[i][c]; } }
  const X=A.map((r,i)=>r[nu]/r[i]), Es=Math.max(...ts.map(x=>Math.abs(F(x))),...conds.map(c=>Math.abs(EI*c.val)),1e-30), cl=(v,t)=>Math.abs(v)<1e-10*t?0:v;
  const C1=cl(X[0],Es/L), C2=cl(X[1],Es), H=X.slice(2).map(h=>cl(h,Es/L));
  const v=x=>(F(x)+C1*x+C2+H.reduce((s,h,i)=>s+h*br(x,ts[hk[i]],1),0))/EI, th=x=>(F1(x)+C1+H.reduce((s,h,i)=>s+h*br(x,ts[hk[i]],0),0))/EI;
  return {terms,jumps,conds,pick,hk,C1,C2,H,v,th,vA,thA,F,F1,ref}; }
function toolSingular(){ const S=ensureRes(); if(!S){ msgBox('Singularity Functions\n\nThe model must be analyzed first (it is unstable or incomplete).'); return; }
  if(M.opt.truss){ msgBox('Singularity Functions\n\nIn truss mode the members carry no bending, so there is no beam deflection to integrate.'); return; }
  const sel=ui.sel&&ui.sel.t==='m'&&ui.sel.ids.size?[...ui.sel.ids][0]:null, pre=sel&&S.rm.get(sel)?sel:ui.pq&&S.rm.get(ui.pq.mid)?ui.pq.mid:(ui.fbd&&ui.fbd.t==='m'?ui.fbd.id:S.recs[0].m.id);
  const body=`<label class="ck">Beam through member <select id="sfSel">${S.recs.map(r=>`<option value="${r.m.id}"${r.m.id===pre?' selected':''}>${r.m.id} (node ${r.m.i} → ${r.m.j})</option>`).join('')}</select></label><div id="sfOut"></div><canvas id="sfCv" style="width:100%;height:210px;display:block;margin-top:6px"></canvas>`;
  toolDlg('Deflection by Singularity Functions',body,el=>{ const run=()=>{ const r0=S.rm.get(+el.querySelector('#sfSel').value); if(!r0) return;
      const ch=beamChain(S,r0), R=singularBeam(S,ch), out=el.querySelector('#sfOut'), EI=ch.EI, L=ch.L, n=ch.ids.length;
      const head=`<p style="margin:4px 0">Beam: nodes ${ch.ids.join(' – ')} (members ${ch.segs.map(r=>r.m.id).join(', ')}), L = ${fqu('len',L)}, EI = ${fmtNum(EI,'e',4)} kN·m². The collinear members with the same EI that continue member ${r0.m.id} form the beam.</p>`;
      if(R.err){ out.innerHTML=head+`<p class="tnote">${R.err}</p>`; return; }
      const SUP='⁰¹²³⁴⁵', nb=v=>Number(Math.abs(v).toPrecision(4)).toString(), ps=a=>Number(a.toPrecision(6)).toString();
      const bt=(a,p)=>Math.abs(a)<1e-9*L?(p===0?'':p===1?'x':'x'+SUP[p]):`⟨x − ${ps(a)}⟩${p===1?'':SUP[p]}`;
      const sum=ts=>{ const s=ts.filter(t=>t.c).map((t,i)=>{ const b=bt(t.a,t.p), c=nb(t.c); return (i?(t.c<0?' − ':' + '):(t.c<0?'−':''))+(b?(c==='1'?b:`${c}·${b}`):c); }).join(''); return s||'0'; };
      const T=R.terms, Vt=T.filter(t=>t.p>0).map(t=>({c:t.c*t.p,p:t.p-1,a:t.a})), I1=T.map(t=>({c:t.c/(t.p+1),p:t.p+1,a:t.a})), I2=T.map(t=>({c:t.c/((t.p+1)*(t.p+2)),p:t.p+2,a:t.a}));
      const hn=k=>`EI·Δθ<sub>${ch.ids[k]}</sub>`, hs=(p)=>R.hk.map(k=>` + ${hn(k)}·${bt(ch.ts[k],p)||'1'}`).join('');
      const fm=v=>fqu('disp',v), fr=v=>`${fmtNum(toD('rot',v),'e',3)} ${U('rot')}`;
      /* where each node's jumps come from */
      const why=k=>{ const id=ch.ids[k], nd=nodeById(id), w=[], J=R.jumps[k]||[0,0,0,0], kk=S.idx.get(id), ld=item('nodal',nd.load);
        if(J[0]||J[1]){ if(nd.sup&&[0,1,2].some(j=>S.hasR(3*kk+j)&&Math.abs(S.R[3*kk+j])>1e-9*R.ref/Math.max(L,1))) w.push('support reaction');
          if(ld&&(ld.fx||ld.fy||ld.mz)) w.push(`nodal load ${ld.name}`);
          const oth=S.recs.filter(r=>(r.m.i===id||r.m.j===id)&&!ch.segs.includes(r)).map(r=>r.m.id); if(oth.length) w.push(`member${oth.length>1?'s':''} ${oth.join(', ')} attached`);
          const em=ch.segs.filter(r=>(r.m.i===id||r.m.j===id)&&item('endm',r.m.ld.e)); if(em.length) w.push('member end moment'); }
        if(J[2]||J[3]) w.push(k===0?'distributed load':'change of the distributed load'); return w.join(', ')||'—'; };
      const jrows=R.jumps.map((J,k)=>J.some(v=>v)?`<tr><td>${ch.ids[k]}</td><td>${ps(ch.ts[k])}</td><td>${J[1]?nb(J[1])*(J[1]<0?-1:1):''}</td><td>${J[0]?nb(J[0])*(J[0]<0?-1:1):''}</td><td>${J[2]||J[3]?`${nb(J[2])*(J[2]<0?-1:1)}${J[3]?`, ${nb(J[3])*(J[3]<0?-1:1)}`:''}`:''}</td><td style="text-align:left;white-space:normal">${why(k)}</td></tr>`:'').join('');
      const uk=['C₁','C₂',...R.hk.map(hn)], rowTxt=c=>{ const x=ch.ts[c.k], cf=c.q==='v'?[x,1,...R.hk.map(h=>Math.max(x-ch.ts[h],0)*(x>=ch.ts[h]-1e-9*L?1:0))]:[1,0,...R.hk.map(h=>x>=ch.ts[h]-1e-9*L?1:0)];
        const s=cf.map((v,i)=>[v,uk[i]]).filter(([v])=>Math.abs(v)>1e-12).map(([v,u],i)=>(i?(v<0?' − ':' + '):(v<0?'−':''))+(Math.abs(v-1)<1e-12||Math.abs(v+1)<1e-12?u:`${nb(v)}·${u}`)).join(''); return s||'0'; };
      const cText=c=>{ const x=ch.ts[c.k], q=c.q==='v'?'v':'v′', ev=c.q==='v'?R.F(x):R.F1(x), rh=EI*c.val-ev;
        return `<div>${q}(${ps(x)}) = ${c.q==='v'?fm(c.val):fr(c.val)} (${c.why}): ${fmtNum(ev,'e',4)} + ${rowTxt(c)} = ${fmtNum(EI*c.val,'e',4)} → ${rowTxt(c)} = ${fmtNum(rh,'e',4)}</div>`; };
      const chk=R.conds.filter(c=>!c.used).map(c=>{ const x=ch.ts[c.k], got=c.q==='v'?R.v(x):R.th(x), ok=Math.abs(got-c.val)<=1e-6*Math.max(Math.abs(c.val),...ch.ts.map((t,k)=>Math.abs(R.vA(k))),1e-12)*(c.q==='v'?1:1/Math.max(L,1e-9));
        return `<div>${c.q==='v'?'v':'v′'}(${ps(x)}) = ${c.q==='v'?fm(got):fr(got)} (${c.why}) ${ok?'✓':'≠ '+(c.q==='v'?fm(c.val):fr(c.val))}</div>`; }).join('');
      let xm=0, vm=0; for(let k=0;k<=800;k++){ const x=L*k/800, vv=R.v(x); if(Math.abs(vv)>Math.abs(vm)){ vm=vv; xm=x; } }
      const vr=Math.abs(vm)||1e-30, tr=Math.max(...ch.ts.map(x=>Math.abs(R.th(x))),1e-30), zc=(v,t)=>Math.abs(v)<1e-9*t?0:v;
      const nrows=ch.ids.map((id,k)=>`<tr><td>${id}</td><td>${fq('len',ch.ts[k])}</td><td>${fq('disp',zc(R.v(ch.ts[k]),vr))}</td><td>${fq('disp',zc(R.vA(k),vr))}</td><td>${fmtNum(toD('rot',zc(R.th(ch.ts[k]),tr)),'e',3)}</td><td>${fmtNum(toD('rot',zc(R.thA(k),tr)),'e',3)}</td></tr>`).join('');
      const sh=ch.segs.some(r=>r.phi>1e-9);
      out.innerHTML=head+`<h5 class="fbh">Jumps at the nodes (from the analysis; kN, m)</h5><table class="mt fbt"><tr><th>Node</th><th>a</th><th>ΔV</th><th>ΔM</th><th>Δq, Δq′</th><th style="text-align:left">Comes from</th></tr>${jrows}</table>
        <div class="feq"><div>V(x) = ${sum(Vt)}</div><div>EI·v″(x) = M(x) = ${sum(T)}</div>
        <div>EI·v′(x) = ${sum(I1)}${hs(0)} + C₁</div><div>EI·v(x) = ${sum(I2)}${hs(1)} + C₁·x + C₂</div></div>
        <p class="tnote">⟨x − a⟩ⁿ is zero for x &lt; a and (x − a)ⁿ for x ≥ a; it integrates to ⟨x − a⟩ⁿ⁺¹/(n + 1). Coefficients in kN and m, x in m from node ${ch.ids[0]}; v toward the upper fibers, M positive with the lower fibers in tension.${R.hk.length?` A hinge lets the slope jump: the term EI·Δθ·⟨x − a⟩ adds one unknown per hinge.`:''}</p>
        <h5 class="fbh">Boundary conditions</h5><div class="feq">${R.pick.map(cText).join('')}</div>
        <div class="feq"><div>C₁ = ${fmtNum(R.C1,'e',4)} kN·m², C₂ = ${fmtNum(R.C2,'e',4)} kN·m³${R.H.map((h,i)=>`, ${hn(R.hk[i])} = ${fmtNum(h,'e',4)} kN·m² → Δθ = ${fr(h/EI)}`).join('')}</div></div>
        ${chk?`<h5 class="fbh">Other conditions (checks)</h5><div class="feq">${chk}</div>`:''}
        <table class="mt"><tr><th>Node</th><th>x (${U('len')})</th><th>v (${U('disp')})</th><th>analysis</th><th>v′ (${U('rot')})</th><th>analysis</th></tr>${nrows}</table>
        <p style="margin:4px 0">Largest deflection: <b>${fm(vm)}</b> at x = ${fqu('len',xm)}.</p>
        <p class="tnote">The analysis columns are the displacements across the beam from the stiffness solution${sh?'; it includes shear deformation (Timoshenko), which EI·v″ = M leaves out, so they differ slightly':''}.</p>`;
      const [g,w,h]=TL.cv(el,'sfCv'), N=400, ys=[...Array(N+1)].map((_,k)=>R.v(L*k/N)), mx=Math.max(...ys.map(Math.abs),1e-30), Xp=x=>24+x/L*(w-48), Yp=y=>h/2-y/mx*(h/2-28);
      g.strokeStyle='#666600'; g.lineWidth=2; g.beginPath(); g.moveTo(Xp(0),h/2); g.lineTo(Xp(L),h/2); g.stroke();
      ch.ids.forEach((id,k)=>{ const x=Xp(ch.ts[k]), nd=nodeById(id); g.strokeStyle='#999'; g.lineWidth=1; g.beginPath(); g.moveTo(x,h/2-4); g.lineTo(x,h/2+4); g.stroke();
        if(nd.sup){ g.strokeStyle='#0000C0'; g.beginPath(); g.moveTo(x,h/2); g.lineTo(x-6,h/2+10); g.lineTo(x+6,h/2+10); g.closePath(); g.stroke(); }
        if(R.hk.includes(k)){ g.fillStyle='#fff'; g.strokeStyle='#000'; g.beginPath(); g.arc(x,Yp(R.v(ch.ts[k])),3.5,0,7); g.fill(); g.stroke(); }
        TL.txt(g,`${id}`,x,h-8,'#555'); });
      g.strokeStyle='#0000FF'; g.lineWidth=1.5; g.beginPath(); ys.forEach((y,k)=>k?g.lineTo(Xp(L*k/N),Yp(y)):g.moveTo(Xp(0),Yp(y))); g.stroke();
      g.fillStyle='#D00000'; g.beginPath(); g.arc(Xp(xm),Yp(vm),3.5,0,7); g.fill(); TL.txt(g,fm(vm),Xp(xm)+(Xp(xm)>w*.8?-6:Xp(xm)<w*.2?6:0),Yp(vm)+(vm>0?12:-10),'#D00000',Xp(xm)>w*.8?'right':Xp(xm)<w*.2?'left':'center'); TL.txt(g,'v(x), scaled; node numbers below',w/2,10,'#555'); };
    el.querySelector('#sfSel').onchange=run; run(); }); }

/* ---- Superposition: the model's loads split into elementary cases (each nodal force, each nodal moment, each distributed, end-moment or
   thermal load item, the prescribed displacements), each analyzed alone; at a chosen point the displacements and internal forces of the cases
   add up to those of all loads together (linear elastic structure, small displacements). For a single straight beam that is simply supported
   or a cantilever, each case with a standard load also gets its handbook formula (v toward the upper fibers, F and q toward the upper fibers,
   C counterclockwise; x from the beam's left end):
   simply supported: F at a: v = F·b·x·(L² − b² − x²)/(6EI·L) for x ≤ a (b = L − a), mirrored for x > a; q on the whole span: v = q·x·(L³ − 2L·x² + x³)/(24EI);
     C at a: v = C·x·(x² + 3b² − L²)/(6EI·L) for x ≤ a, v = −C·(L − x)·((L − x)² + 3a² − L²)/(6EI·L) for x > a.
   cantilever fixed at x = 0: F at a: v = F·x²·(3a − x)/(6EI) for x ≤ a, F·a²·(3x − a)/(6EI) for x > a; q: v = q·x²·(6L² − 4L·x + x²)/(24EI);
     C at a: v = C·x²/(2EI) for x ≤ a, C·a·(2x − a)/(2EI) for x > a. Fixed at x = L: the same with x → L − x, a → L − a and C → −C. ---- */
function superCases(Md){ const base=JSON.parse(JSON.stringify(Md)), out=[], clr=m=>{ m.nodes.forEach(n=>{ n.load=null; if(n.sup) n.sup.pr=false; }); m.members.forEach(r=>{ r.ld={u:null,l:null,t:null,e:null}; }); return m; };
  const mk=(lab,f,info)=>{ const c=clr(JSON.parse(JSON.stringify(base))); f(c); out.push({lab,Md:c,info}); };
  for(const n of Md.nodes){ const ld=Md.lists.nodal.find(x=>x.id===n.load); if(!ld) continue;
    if(ld.fx||ld.fy) mk(`Force ${ld.name} at node ${n.id}`,c=>{ c.lists.nodal.push({id:'sup_f',name:ld.name,fx:ld.fx||0,fy:ld.fy||0,mz:0}); c.nodes.find(o=>o.id===n.id).load='sup_f'; },{t:'F',node:n.id,fx:ld.fx||0,fy:ld.fy||0});
    if(ld.mz) mk(`Moment ${ld.name} at node ${n.id}`,c=>{ c.lists.nodal.push({id:'sup_m',name:ld.name,fx:0,fy:0,mz:ld.mz}); c.nodes.find(o=>o.id===n.id).load='sup_m'; },{t:'C',node:n.id,mz:ld.mz}); }
  for(const [k,nm] of [['u','Uniform load'],['l','Linear load'],['e','End moments'],['t','Thermal load']]){ const groups=new Map();
    Md.members.forEach(m=>{ const id=m.ld[k]; if(id!=null){ if(!groups.has(id)) groups.set(id,[]); groups.get(id).push(m.id); } });
    for(const [id,ms] of groups){ const it=Md.lists[{u:'unif',l:'lin',e:'endm',t:'therm'}[k]].find(x=>x.id===id); if(!it) continue;
      mk(`${nm} ${it.name} (member${ms.length>1?'s':''} ${ms.join(', ')})`,c=>{ c.members.forEach(m=>{ if(ms.includes(m.id)) m.ld[k]=id; }); },{t:k,item:it,ms}); } }
  if(Md.nodes.some(n=>n.sup&&n.sup.pr&&(n.sup.dx||n.sup.dy||n.sup.rz))) mk('Prescribed displacements',c=>{ c.nodes.forEach((n,i)=>{ if(n.sup&&Md.nodes[i].sup) n.sup.pr=Md.nodes[i].sup.pr; }); },{t:'pr'});
  return out; }
/* Handbook formula of one case for the beam `ch` (all members of the model in one straight beam), or null */
function superFormula(S,ch,cs,x){ if(!ch||ch.segs.length!==S.recs.length) return null; const n=ch.ids.length, L=ch.L, EI=ch.EI, nrm=ch.nrm;
  const sp=k=>nodeById(ch.ids[k]).sup, supd=ch.ids.map((id,k)=>!!sp(k)); if(ch.ids.some((id,k)=>nodeById(id).hinge)||ch.segs.some(r=>r.m.hi||r.m.hj)) return null;
  const full=s=>s&&s.x===1&&s.y===1&&s.r===1&&!s.pr, holds=s=>{ if(!s||s.pr||s.r===2||s.x===2||s.y===2) return false; const th=((s.x===1&&s.y===1&&s.r===1)?0:s.ang||0)*Math.PI/180, ax=[[Math.cos(th),Math.sin(th)],[-Math.sin(th),Math.cos(th)]];
    return [0,1].filter(j=>Math.abs(ax[j][0]*nrm[0]+ax[j][1]*nrm[1])>1e-9).every(j=>[s.x,s.y][j]===1); };
  let kind=null, flip=false; const inner=supd.slice(1,-1).some(Boolean);
  if(!inner&&supd[0]&&supd[n-1]&&holds(sp(0))&&holds(sp(n-1))&&sp(0).r!==1&&sp(n-1).r!==1) kind='ss';
  else if(!inner&&supd[0]!==supd[n-1]){ const k=supd[0]?0:n-1; if(full(sp(k))){ kind='cant'; flip=k===n-1; } }
  if(!kind) return null; const t=ch.ts, X=flip?L-x:x, I=cs.info, tx=v=>Number(v.toPrecision(4));
  let a=null, F=null, C=null, q=null;
  if(I.t==='F'){ const k=ch.ids.indexOf(I.node); if(k<0) return null; a=flip?L-t[k]:t[k]; F=I.fx*nrm[0]+I.fy*nrm[1]; }
  else if(I.t==='C'){ const k=ch.ids.indexOf(I.node); if(k<0) return null; a=flip?L-t[k]:t[k]; C=flip?-I.mz:I.mz; }
  else if(I.t==='u'){ if(I.ms.length!==ch.segs.length) return null; const it=I.item; 
    const vals=ch.segs.map(r=>{ const qx=it.qx||0, qy=it.qy||0; return it.dir==='local'?qy*(ch.dir(r)?1:-1):qx*nrm[0]+qy*nrm[1]; }); if(vals.some(v=>Math.abs(v-vals[0])>1e-12*Math.max(1,Math.abs(vals[0])))) return null; q=vals[0]; }
  else return null;
  let f, v;
  if(kind==='ss'){ const b=L-a;
    if(F!=null){ f=X<=a?'F·b·x·(L² − b² − x²)/(6EI·L)':'F·a·(L − x)·(L² − a² − (L − x)²)/(6EI·L)'; v=X<=a?F*b*X*(L*L-b*b-X*X)/(6*EI*L):F*a*(L-X)*(L*L-a*a-(L-X)**2)/(6*EI*L); }
    else if(C!=null){ f=X<=a?'C·x·(x² + 3b² − L²)/(6EI·L)':'−C·(L − x)·((L − x)² + 3a² − L²)/(6EI·L)'; v=X<=a?C*X*(X*X+3*b*b-L*L)/(6*EI*L):-C*(L-X)*((L-X)**2+3*a*a-L*L)/(6*EI*L); }
    else { f='q·x·(L³ − 2L·x² + x³)/(24EI)'; v=q*X*(L**3-2*L*X*X+X**3)/(24*EI); } }
  else { if(F!=null){ f=X<=a?'F·x²·(3a − x)/(6EI)':'F·a²·(3x − a)/(6EI)'; v=X<=a?F*X*X*(3*a-X)/(6*EI):F*a*a*(3*X-a)/(6*EI); }
    else if(C!=null){ f=X<=a?'C·x²/(2EI)':'C·a·(2x − a)/(2EI)'; v=X<=a?C*X*X/(2*EI):C*a*(2*X-a)/(2*EI); }
    else { f='q·x²·(6L² − 4L·x + x²)/(24EI)'; v=q*X*X*(6*L*L-4*L*X+X*X)/(24*EI); } }
  const vars=[F!=null?`F = ${tx(F)} kN`:C!=null?`C = ${tx(C)} kN·m`:`q = ${tx(q)} kN/m`,...(a!=null?[`a = ${tx(a)}`]:[]),...(kind==='ss'&&a!=null?[`b = ${tx(L-a)}`]:[]),`x = ${tx(X)}`,`L = ${tx(L)} m`];
  return {kind:kind==='ss'?'simply supported':`cantilever fixed at node ${ch.ids[flip?n-1:0]}`,f,vars,v}; }
function toolSuperpose(){ const S=ensureRes(); if(!S){ msgBox('Superposition\n\nThe model must be analyzed first (it is unstable or incomplete).'); return; }
  const cases=superCases(M).map(c=>({...c,S:analyze(c.Md)})); if(!cases.length){ msgBox('Superposition\n\nThe model has no loads.'); return; }
  const sel=ui.sel&&ui.sel.t==='m'&&ui.sel.ids.size?[...ui.sel.ids][0]:null, pre=ui.pq&&S.rm.get(ui.pq.mid)?ui.pq.mid:sel&&S.rm.get(sel)?sel:S.recs[0].m.id, x0=ui.pq&&ui.pq.mid===pre?ui.pq.x:S.rm.get(pre).L/2;
  const body=`<div><label class="ck" style="display:inline-flex">Member <select id="spSel">${S.recs.map(r=>`<option value="${r.m.id}"${r.m.id===pre?' selected':''}>${r.m.id} (node ${r.m.i} → ${r.m.j})</option>`).join('')}</select></label> ${TL.inp('x','x',fmtNum(toD('len',x0),'f',3),U('len'))}</div><div id="spOut"></div><canvas id="spCv" style="width:100%;height:220px;display:block;margin-top:6px"></canvas>`;
  toolDlg('Superposition',body,el=>{ const run=()=>{ const mid=+el.querySelector('#spSel').value, r=S.rm.get(mid); if(!r) return; const x=Math.min(Math.max(TL.read(el,'x','len'),0),r.L);
      const pick=(SS)=>{ const m=SS.ok&&SS.rm.get(mid); if(!m) return null; const u=m.defl(x); return [u[0],u[1],m.rotAt(x),m.val('N',x),m.val('V',x),m.val('M',x)]; };
      const tot=pick(S), rows=cases.map(c=>({c,v:pick(c.S)})), bad=rows.filter(o=>!o.v);
      const sum=tot.map((_,j)=>rows.reduce((s,o)=>s+(o.v?o.v[j]:0),0)), cats=['disp','disp',null,'force','force','moment'];
      const ref=tot.map((_,j)=>Math.max(...rows.map(o=>o.v?Math.abs(o.v[j]):0),Math.abs(tot[j]),1e-30)), z=(v,j)=>Math.abs(v)<1e-9*ref[j]?0:v;
      const cell=(v,j)=>cats[j]?fq(cats[j],z(v,j)):fmtNum(toD('rot',z(v,j)),'e',3);
      const ch=beamChain(S,r), xc=(()=>{ const f=ch.dir(r), k=ch.segs.indexOf(r); return ch.ts[k]+(f?x:r.L-x); })(), nrm=ch.nrm;
      const fr=rows.map(o=>o.v?superFormula(S,ch,o.c,xc):null), anyF=fr.some(Boolean);
      const vT=o=>o[0]*nrm[0]+o[1]*nrm[1];
      const th=`<tr><th>Load case</th><th>Dx</th><th>Dy</th><th>Rz</th><th>N</th><th>V</th><th>M</th>${anyF?'<th style="text-align:left">Handbook formula (v across the beam)</th>':''}</tr>`;
      const tr=rows.map((o,i)=>`<tr><td style="white-space:normal">${esc(o.c.lab)}</td>${o.v?o.v.map(cell).map(s=>`<td>${s}</td>`).join(''):'<td colspan="6">unstable alone</td>'}${anyF?`<td style="text-align:left;white-space:normal">${fr[i]?`v = ${fr[i].f} = <b>${fq('disp',fr[i].v)}</b> <span class="tu">(${fr[i].vars.join(', ')}; analysis ${fq('disp',z(vT(o.v),0))})</span>`:'—'}</td>`:''}</tr>`).join('');
      const ok=tot.every((v,j)=>Math.abs(sum[j]-v)<=1e-6*ref[j]);
      el.querySelector('#spOut').innerHTML=`<p style="margin:4px 0">Point: member ${mid} at x = ${fqu('len',x)} from node ${r.m.i}. Each load case is analyzed alone; for a linear elastic structure the results of all loads together are the sum of the cases.</p>
        <table class="mt fbt">${th}${tr}<tr><td><b>Sum of the cases</b></td>${sum.map((v,j)=>`<td><b>${cell(v,j)}</b></td>`).join('')}${anyF?'<td></td>':''}</tr>
        <tr><td><b>All loads together</b></td>${tot.map((v,j)=>`<td><b>${cell(v,j)}</b></td>`).join('')}${anyF?'<td></td>':''}</tr></table>
        <p style="margin:4px 0">${ok?'The sum of the cases equals the result of all loads together ✓':'The sum differs from the result of all loads together.'} Units: ${U('disp')}, ${U('rot')}, ${U('force')}, ${U('moment')}; Dx, Dy in global axes, Rz counterclockwise, N, V, M in Ftool's convention.</p>
        ${anyF?`<p class="tnote">Handbook formulas: v toward the upper fibers (up for a horizontal beam), F and q toward the upper fibers, C counterclockwise, x from node ${ch.ids[0]}. EI = ${fmtNum(ch.EI,'e',4)} kN·m²; lengths in m.${ch.segs.some(m=>m.phi>1e-9)?' The analysis includes shear deformation, which the formulas leave out.':''}</p>`:''}
        ${bad.length?`<p class="tnote">Some cases cannot be analyzed alone (the structure needs the other loads only for a mechanism that does not exist; check the supports).</p>`:''}`;
      /* deflection across the beam for each case and the total */
      const [g,w,h]=TL.cv(el,'spCv'), L=ch.L, N=160, curve=SS=>{ if(!SS.ok) return null; const ys=[]; for(let k=0;k<=N;k++){ const t=L*k/N; let j=ch.ts.findIndex((a,i)=>i<ch.ts.length-1&&t<=ch.ts[i+1]+1e-12); if(j<0) j=ch.segs.length-1; const m=SS.rm.get(ch.segs[j].m.id), f=ch.dir(ch.segs[j]), lx=f?t-ch.ts[j]:m.L-(t-ch.ts[j]), u=m.defl(Math.min(Math.max(lx,0),m.L)); ys.push(u[0]*nrm[0]+u[1]*nrm[1]); } return ys; };
      const all=[{lab:'All loads',ys:curve(S),col:'#000',lw:2.2},...cases.map((c,i)=>({lab:c.lab,ys:curve(c.S),col:['#0000FF','#D00000','#008000','#B000B0','#C07000','#008080','#606060'][i%7],lw:1.3}))].filter(o=>o.ys);
      const mx=Math.max(...all.flatMap(o=>o.ys.map(Math.abs)),1e-30), Xp=t=>24+t/L*(w-220), Yp=y=>h/2-y/mx*(h/2-20);
      g.strokeStyle='#666600'; g.lineWidth=2; g.beginPath(); g.moveTo(Xp(0),h/2); g.lineTo(Xp(L),h/2); g.stroke();
      all.forEach((o,i)=>{ g.strokeStyle=o.col; g.lineWidth=o.lw; g.setLineDash(i?[5,3]:[]); g.beginPath(); o.ys.forEach((y,k)=>k?g.lineTo(Xp(L*k/N),Yp(y)):g.moveTo(Xp(0),Yp(y))); g.stroke(); g.setLineDash([]);
        g.fillStyle=o.col; g.fillRect(w-188,10+i*15,14,3); TL.txt(g,o.lab.length>30?o.lab.slice(0,29)+'…':o.lab,w-170,12+i*15,o.col,'left'); });
      g.fillStyle='#D00000'; g.beginPath(); g.arc(Xp(xc),h/2,3,0,7); g.fill(); TL.txt(g,`deflection across the beam (nodes ${ch.ids[0]}–${ch.ids[ch.ids.length-1]}), scaled`,Xp(L/2),h-8,'#555'); };
    el.querySelector('#spSel').onchange=()=>{ const r=S.rm.get(+el.querySelector('#spSel').value); el.querySelector('[data-k="x"]').value=fmtNum(toD('len',r.L/2),'f',3); run(); };
    el.querySelector('[data-k="x"]').oninput=run; run(); }); }

/* ---- Euler buckling of each compressed member: Pcr = π²·E·I/(K·L)², r = √(I/A), slenderness λ = K·L/r, σcr = Pcr/A, safety n = Pcr/|N|.
   K (effective-length factor) per member: 1 pinned-pinned, 0.5 fixed-fixed, 0.7 fixed-pinned, 2 cantilever; the default guess comes from the
   member's end conditions (a rotation-fixed support or a rigid joint counts as fixed, a hinge or a free node as pinned). Only the in-plane
   buckling about the section's bending axis is checked; the whole-frame (sway) buckling is not. ---- */
function toolBuckling(){ const S=ensureRes(); if(!S){ msgBox('Euler Buckling\n\nThe model must be analyzed first (it is unstable or incomplete).'); return; }
  const K=ui.bkK||(ui.bkK={}), fixedEnd=(r,end)=>{ const id=end?r.m.j:r.m.i, n=nodeById(id), h=end?r.m.hj:r.m.hi; if(h||n.hinge) return false; if(n.sup&&n.sup.r===1) return true; return S.recs.filter(o=>o.m.i===id||o.m.j===id).length>1; };
  const guess=r=>{ const a=fixedEnd(r,0), b=fixedEnd(r,1); return a&&b?.5:a||b?.7:1; };
  const body=`<p style="margin:0">Pcr = π²·E·I/(K·L)², r = √(I/A), λ = K·L/r, σcr = Pcr/A, n = Pcr/|N|. K is guessed from the end conditions (rigid joint or fixed rotation = fixed, hinge = pinned); edit it for sway frames or cantilevers (K = 2).</p>
    <table class="mt fbt" id="bkT"></table><p class="tnote">Only members in compression are checked; in-plane buckling about the bending axis of the section. Euler's formula holds while σcr stays below the proportional limit of the material.</p>`;
  toolDlg('Euler Buckling',body,el=>{ const run=()=>{ const rows=S.recs.map(r=>{ const N=Math.min(r.N(0),r.N(r.L)), k=K[r.m.id]??guess(r), I=r.P.I, A=r.P.A, E=r.mat.E, Le=k*r.L, Pcr=Math.PI**2*E*I/Le**2, rg=Math.sqrt(I/A);
        return {r,N,k,Pcr,lam:Le/rg,sc:Pcr/A,n:N<0?Pcr/-N:Infinity}; });
      el.querySelector('#bkT').innerHTML=`<tr><th>Member</th><th>N (${U('force')})</th><th>L</th><th>K</th><th>λ = KL/r</th><th>Pcr (${U('force')})</th><th>σcr (${U('stress')})</th><th>n = Pcr/|N|</th></tr>`+rows.map(o=>`<tr><td>${o.r.m.id}</td><td class="${o.N<-1e-9?'tC':''}">${fq('force',o.N)}</td><td>${fqu('len',o.r.L)}</td><td><input data-bk="${o.r.m.id}" value="${o.k}" style="width:42px"></td><td>${fmtNum(o.lam,'f',1)}</td><td>${fq('force',o.Pcr)}</td><td>${fq('stress',o.sc)}</td><td class="${o.n<1?'tT':''}"><b>${isFinite(o.n)?fmtNum(o.n,'f',2):Math.abs(o.N)<1e-9?'— (no axial force)':'— (tension)'}</b></td></tr>`).join(''); };
    el.addEventListener('change',e=>{ const id=e.target.dataset.bk; if(id==null) return; const v=pnum(e.target.value); if(v>0){ K[+id]=v; run(); } }); run(); }); }

/* ---- Linear buckling of the whole frame: (K + λ·Kg)·φ = 0. K is the elastic stiffness, Kg the geometric stiffness built from the axial
   forces N of the current loads (consistent cubic form, N/l·[6/5, l/10, 2l²/15, −l²/30] on the transverse terms); λ multiplies every load.
   Compressed members are split into sub-elements so the member's own buckling is caught (8 while there are at most 12 of them: error below 0.05 %); a released end gets its
   own rotation DOF so the problem stays linear in λ. Supports as in the analysis (inclined axes, springs). Reduced to the standard symmetric
   problem with the Cholesky factor of K (A = L⁻¹(−Kg)L⁻ᵀ, μ = 1/λ) and solved by Householder tridiagonalization and implicit QL (symEig). ---- */
function symEig(A0){ /* symmetric eigenproblem: Householder tridiagonalization + implicit QL (tred2/tql2 as in the public-domain JAMA library) */
  const n=A0.length, V=A0.map(r=>Float64Array.from(r)), d=new Float64Array(n), e=new Float64Array(n);
  for(let j=0;j<n;j++) d[j]=V[n-1][j];
  for(let i=n-1;i>0;i--){ let scale=0, h=0; for(let k=0;k<i;k++) scale+=Math.abs(d[k]);
    if(scale===0){ e[i]=d[i-1]; for(let j=0;j<i;j++){ d[j]=V[i-1][j]; V[i][j]=0; V[j][i]=0; } }
    else { for(let k=0;k<i;k++){ d[k]/=scale; h+=d[k]*d[k]; } let f=d[i-1], g=Math.sqrt(h); if(f>0) g=-g; e[i]=scale*g; h-=f*g; d[i-1]=f-g; for(let j=0;j<i;j++) e[j]=0;
      for(let j=0;j<i;j++){ f=d[j]; V[j][i]=f; g=e[j]+V[j][j]*f; for(let k=j+1;k<=i-1;k++){ g+=V[k][j]*d[k]; e[k]+=V[k][j]*f; } e[j]=g; }
      f=0; for(let j=0;j<i;j++){ e[j]/=h; f+=e[j]*d[j]; } const hh=f/(h+h); for(let j=0;j<i;j++) e[j]-=hh*d[j];
      for(let j=0;j<i;j++){ f=d[j]; g=e[j]; for(let k=j;k<=i-1;k++) V[k][j]-=(f*e[k]+g*d[k]); d[j]=V[i-1][j]; V[i][j]=0; } }
    d[i]=h; }
  for(let i=0;i<n-1;i++){ V[n-1][i]=V[i][i]; V[i][i]=1; const h=d[i+1];
    if(h!==0){ for(let k=0;k<=i;k++) d[k]=V[k][i+1]/h; for(let j=0;j<=i;j++){ let g=0; for(let k=0;k<=i;k++) g+=V[k][i+1]*V[k][j]; for(let k=0;k<=i;k++) V[k][j]-=g*d[k]; } }
    for(let k=0;k<=i;k++) V[k][i+1]=0; }
  for(let j=0;j<n;j++){ d[j]=V[n-1][j]; V[n-1][j]=0; } V[n-1][n-1]=1; e[0]=0;
  for(let i=1;i<n;i++) e[i-1]=e[i]; e[n-1]=0;
  let f=0, tst1=0; const eps=2**-52;
  for(let l=0;l<n;l++){ tst1=Math.max(tst1,Math.abs(d[l])+Math.abs(e[l])); let m=l; while(m<n){ if(Math.abs(e[m])<=eps*tst1) break; m++; }
    if(m>l){ let it=0; do { if(++it>60) break; let g=d[l], p=(d[l+1]-g)/(2*e[l]), r=Math.hypot(p,1); if(p<0) r=-r;
        d[l]=e[l]/(p+r); d[l+1]=e[l]*(p+r); const dl1=d[l+1]; let h=g-d[l]; for(let i=l+2;i<n;i++) d[i]-=h; f+=h;
        p=d[m]; let c=1, c2=c, c3=c; const el1=e[l+1]; let s=0, s2=0;
        for(let i=m-1;i>=l;i--){ c3=c2; c2=c; s2=s; g=c*e[i]; h=c*p; r=Math.hypot(p,e[i]); e[i+1]=s*r; s=e[i]/r; c=p/r; p=c*d[i]-s*g; d[i+1]=h+s*(c*g+s*d[i]);
          for(let k=0;k<n;k++){ const vk=V[k]; h=vk[i+1]; vk[i+1]=s*vk[i]+c*h; vk[i]=c*vk[i]-s*h; } }
        p=-s*s2*c3*el1*e[l]/dl1; e[l]=s*p; d[l]=c*p; } while(Math.abs(e[l])>eps*tst1); }
    d[l]+=f; e[l]=0; }
  return {val:[...d],vec:V}; }
/* Assembly shared by frame buckling and the P-Delta analysis: compressed members split into nsub elements (released ends get their own
   rotation DOF), elastic K and geometric G (consistent, from the axial force N at each element's middle), support axes and springs. */
function fbAssemble(S,nsub,all){ const nodes=S.nodes; let nd=3*nodes.length; const els=[], isC=r=>(all||Math.min(r.N(0),r.N(r.L/2),r.N(r.L))<0)&&!r.m.rigid, nc=S.recs.filter(isC).length; nsub=nsub||(nc<=12?8:nc<=40?4:2);
  for(const r of S.recs){ const n=isC(r)?nsub:1, a=nodeById(r.m.i), ls=r.L/n;
    const ends=[r.C.includes(2)?nd++:3*r.a+2, r.C.includes(5)?nd++:3*r.b+2], inner=[...Array(n-1)].map(()=>{ const b=nd; nd+=3; return b; });
    for(let k=0;k<n;k++){ const d0=k===0?[3*r.a,3*r.a+1,ends[0]]:[inner[k-1],inner[k-1]+1,inner[k-1]+2], d1=k===n-1?[3*r.b,3*r.b+1,ends[1]]:[inner[k],inner[k]+1,inner[k]+2];
      els.push({r,xa:ls*k,x0:a.x+r.c*ls*k,y0:a.y+r.s*ls*k,c:r.c,s:r.s,l:ls,N:r.N(ls*(k+.5)),dofs:[...d0,...d1],k:kLoc(r.EA,r.EI,ls,r.phi*(r.L/ls)**2)}); } }
  const K=[...Array(nd)].map(()=>new Float64Array(nd)), G=[...Array(nd)].map(()=>new Float64Array(nd));
  for(const e of els){ const l=e.l, f=e.N/l, g=e.g=[[0,0,0,0,0,0],[0,6/5,l/10,0,-6/5,l/10],[0,l/10,2*l*l/15,0,-l/10,-l*l/30],[0,0,0,0,0,0],[0,-6/5,-l/10,0,6/5,-l/10],[0,l/10,-l*l/30,0,-l/10,2*l*l/15]].map(rw=>rw.map(v=>v*f)), T=tMat(e.c,e.s);
    for(const [loc,glob] of [[e.k,K],[g,G]]){ const kT=loc.map(row=>T[0].map((_,j)=>row.reduce((s,v,t)=>s+v*T[t][j],0)));
      for(let p=0;p<6;p++) for(let q=0;q<6;q++){ let v=0; for(let t=0;t<6;t++) v+=T[t][p]*kT[t][q]; glob[e.dofs[p]][e.dofs[q]]+=v; } } }
  const fixed=new Uint8Array(nd), rot=[];
  nodes.forEach((n,k)=>{ const sp=n.sup; if(!sp||!S.used[k]) return;
    if(sp.ang&&!(sp.x===1&&sp.y===1&&sp.r===1)){ const th=sp.ang*Math.PI/180, c=Math.cos(th), s=Math.sin(th), a=3*k, b=3*k+1; rot.push([k,c,s]);
      for(const X of [K,G]){ for(let j=0;j<nd;j++){ const ka=X[a][j], kb=X[b][j]; X[a][j]=c*ka+s*kb; X[b][j]=-s*ka+c*kb; } for(let i=0;i<nd;i++){ const ka=X[i][a], kb=X[i][b]; X[i][a]=c*ka+s*kb; X[i][b]=-s*ka+c*kb; } } }
    [sp.x,sp.y,sp.r].forEach((st,d)=>{ if(st===1) fixed[3*k+d]=1; if(st===2) K[3*k+d][3*k+d]+=[sp.kx,sp.ky,sp.kz][d]||0; }); });
  let mx=0; for(let i=0;i<nd;i++) mx=Math.max(mx,Math.abs(K[i][i])); for(let i=0;i<nd;i++) if(Math.abs(K[i][i])<=1e-12*mx) fixed[i]=1;
  return {nodes,nd,els,K,G,fixed,rot,nsub}; }
/* K·φ = (1/μ)·B·φ for the largest μ (B positive semidefinite): Cholesky K = L·Lᵀ, then the symmetric L⁻¹·B·L⁻ᵀ by tred2/tql2.
   Buckling: B = −K_G, λ = 1/μ. Vibration: B = mass matrix, ω² = 1/μ. Shapes back in global axes, largest translation 1. */
function fbEig(nd,K,Bm,fixed,rot,nodes,els,count){
  const free=[]; for(let i=0;i<nd;i++) if(!fixed[i]) free.push(i); const n=free.length;
  const L=free.map(i=>Float64Array.from(free,j=>K[i][j]));   /* Cholesky in place: K = L·Lᵀ */
  for(let j=0;j<n;j++){ let d=L[j][j]; for(let k=0;k<j;k++) d-=L[j][k]**2; if(!(d>0)) return {err:'The structure is unstable, so the eigenvalue problem cannot be set up.'}; d=Math.sqrt(d); L[j][j]=d;
    for(let i=j+1;i<n;i++){ let v=L[i][j]; for(let k=0;k<j;k++) v-=L[i][k]*L[j][k]; L[i][j]=v/d; } for(let k=j+1;k<n;k++) L[j][k]=0; }
  const Gr=free.map(i=>Float64Array.from(free,j=>Bm[i][j]));
  const fwd=b=>{ const y=new Float64Array(n); for(let i=0;i<n;i++){ let v=b[i]; for(let k=0;k<i;k++) v-=L[i][k]*y[k]; y[i]=v/L[i][i]; } return y; };
  const bwd=b=>{ const x=new Float64Array(n); for(let i=n-1;i>=0;i--){ let v=b[i]; for(let k=i+1;k<n;k++) v-=L[k][i]*x[k]; x[i]=v/L[i][i]; } return x; };
  const B=Gr.map(row=>fwd(row));   /* B = −G·L⁻ᵀ row by row (G symmetric), then A = L⁻¹·B */
  const Bt=[...Array(n)].map((_,j)=>Float64Array.from(B,row=>row[j])), A=[...Array(n)].map(()=>new Float64Array(n)); Bt.forEach((col,j)=>{ const y=fwd(col); for(let i=0;i<n;i++) A[i][j]=y[i]; });
  for(let i=0;i<n;i++) for(let j=i+1;j<n;j++){ const v=(A[i][j]+A[j][i])/2; A[i][j]=A[j][i]=v; }
  const E=symEig(A), mxm=Math.max(...E.val.map(Math.abs),1e-300), modes=[];
  E.val.map((v,i)=>[v,i]).filter(([v])=>v>1e-9*mxm).sort((p,q)=>q[0]-p[0]).slice(0,count).forEach(([mu,i])=>{ const y=Float64Array.from(E.vec,row=>row[i]), x=bwd(y), D=new Float64Array(nd); free.forEach((g,k)=>{ D[g]=x[k]; });
    for(const [k,c,s] of rot){ const a=D[3*k], b=D[3*k+1]; D[3*k]=c*a-s*b; D[3*k+1]=s*a+c*b; }
    let m=0; for(let i=0;i<3*nodes.length;i++) if(i%3!==2) m=Math.max(m,Math.abs(D[i])); els.forEach(e=>{ for(const t of [0,1,3,4]) m=Math.max(m,Math.abs(D[e.dofs[t]])); }); if(m>0) for(let i=0;i<nd;i++) D[i]/=m;
    modes.push({mu,lam:1/mu,D}); });
  return {modes,ndof:n}; }
function frameBuckling(S,nsub){ const A=fbAssemble(S,nsub), E=fbEig(A.nd,A.K,A.G.map(r=>r.map(v=>-v)),A.fixed,A.rot,A.nodes,A.els,4); if(E.err) return E; return {modes:E.modes,els:A.els,ndof:E.ndof,nsub:A.nsub}; }
/* ---- Free vibration: K·φ = ω²·M·φ with consistent mass matrices, m̄ = γ·A/g per member (g = 9.81 m/s²) plus, if asked, the downward
   loads of the current case taken as masses (nodal Fy < 0 as a point mass in x and y, uniform global Qy < 0 as mass per length). Every
   member is split into nsub elements. Frequencies f = ω/2π, periods T = 1/f. Consistent mass of an element (length l):
   axial m̄l/6·[2 1; 1 2], bending m̄l/420·[156 22l 54 −13l; 22l 4l² 13l −3l²; 54 13l 156 −22l; −13l −3l² −22l 4l²]. ---- */
const GRAV=9.81;
function frameVibration(S,withLoads,nsub){ const nm=S.recs.length; nsub=nsub||(nm<=10?8:nm<=40?4:2); const A=fbAssemble(S,nsub,true), {nd,els,rot,nodes}=A, Mm=[...Array(nd)].map(()=>new Float64Array(nd));
  for(const e of els){ const r=e.r, ga=r.mat.gamma||0, u=withLoads?item('unif',r.m.ld.u):null, qm=u&&u.dir!=='local'&&u.qy<0?-u.qy:0;
    const mb=(ga*r.P.A+qm)/GRAV, l=e.l, a=mb*l/6, b=mb*l/420;
    const m=[[2*a,0,0,a,0,0],[0,156*b,22*l*b,0,54*b,-13*l*b],[0,22*l*b,4*l*l*b,0,13*l*b,-3*l*l*b],[a,0,0,2*a,0,0],[0,54*b,13*l*b,0,156*b,-22*l*b],[0,-13*l*b,-3*l*l*b,0,-22*l*b,4*l*l*b]], T=tMat(e.c,e.s);
    const mT=m.map(row=>T[0].map((_,j)=>row.reduce((s,v,t)=>s+v*T[t][j],0)));
    for(let p=0;p<6;p++) for(let q=0;q<6;q++){ let v=0; for(let t=0;t<6;t++) v+=T[t][p]*mT[t][q]; Mm[e.dofs[p]][e.dofs[q]]+=v; } }
  if(withLoads) M.nodes.forEach(n=>{ const k=S.idx.get(n.id), ld=item('nodal',n.load); if(k==null||!ld||!(ld.fy<0)) return; Mm[3*k][3*k]+=-ld.fy/GRAV; Mm[3*k+1][3*k+1]+=-ld.fy/GRAV; });
  for(const [k,c,s] of rot){ const a=3*k, b=3*k+1; for(let j=0;j<nd;j++){ const ka=Mm[a][j], kb=Mm[b][j]; Mm[a][j]=c*ka+s*kb; Mm[b][j]=-s*ka+c*kb; } for(let i=0;i<nd;i++){ const ka=Mm[i][a], kb=Mm[i][b]; Mm[i][a]=c*ka+s*kb; Mm[i][b]=-s*ka+c*kb; } }
  let tm=0; for(const e of els) tm+=((e.r.mat.gamma||0)*e.r.P.A)*e.l/GRAV; if(!(tm>0)&&!withLoads) return {err:'The materials have no specific weight γ, so the members have no mass. Set γ in Material Parameters, or include the loads as masses.'};
  const E=fbEig(nd,A.K,Mm,A.fixed,rot,nodes,els,6); if(E.err) return E; E.modes.forEach(m=>{ m.w=Math.sqrt(1/m.mu); m.f=m.w/(2*Math.PI); m.T=1/m.f; });
  return {modes:E.modes,els,ndof:E.ndof,nsub,mass:tm}; }

function bucklingShape(e,D,x){ const u=e.dofs.map(d=>D[d]), c=e.c, s=e.s, l=e.l, ul=[c*u[0]+s*u[1],-s*u[0]+c*u[1],u[2],c*u[3]+s*u[4],-s*u[3]+c*u[4],u[5]], xi=x/l;
  const ua=ul[0]*(1-xi)+ul[3]*xi, va=(1-3*xi*xi+2*xi**3)*ul[1]+l*(xi-2*xi*xi+xi**3)*ul[2]+(3*xi*xi-2*xi**3)*ul[4]+l*(-xi*xi+xi**3)*ul[5];
  return [e.x0+c*x+ua*c-va*s, e.y0+s*x+ua*s+va*c]; }
/* ---- Second-order (P-Delta) analysis. Same mesh as frame buckling (compressed members split, so P-δ along them is included), with the
   axial forces N of the first-order analysis kept constant: (K + K_G)·D₂ = F. The load vector is F = K·D₁, D₁ being the exact first-order
   displacements at the mesh points (r.defl, r.rotAt): the beam elements reproduce them exactly, so F holds every load type (member loads,
   thermal, springs, settlements) without fixed-end forces. Element end forces change by Δf = k·(d₂ − d₁) + g·d₂, so M₂ = M₁ + ΔM, linear
   inside each element. Valid below the first critical load factor λ₁ (frame buckling); amplification ≈ 1/(1 − 1/λ₁). ---- */
function pDelta(S){ const A=fbAssemble(S), {nodes,nd,els,K,G,fixed,rot}=A, D1=new Float64Array(nd);
  for(let i=0;i<3*nodes.length;i++) D1[i]=S.D[i];
  for(const e of els){ const r=e.r; for(const [o,x] of [[0,e.xa],[3,e.xa+e.l]]){ const g=r.defl(x); D1[e.dofs[o]]=g[0]; D1[e.dofs[o+1]]=g[1]; D1[e.dofs[o+2]]=r.rotAt(x); } }
  const toAx=(D,inv)=>{ const X=Float64Array.from(D); for(const [k,c,s] of rot){ const a=X[3*k], b=X[3*k+1]; if(inv){ X[3*k]=c*a-s*b; X[3*k+1]=s*a+c*b; } else { X[3*k]=c*a+s*b; X[3*k+1]=-s*a+c*b; } } return X; };
  const D1r=toAx(D1), free=[]; for(let i=0;i<nd;i++) if(!fixed[i]) free.push(i);
  const F=free.map(i=>{ let v=0; for(let j=0;j<nd;j++) v+=K[i][j]*D1r[j]; for(let j=0;j<nd;j++) if(fixed[j]) v-=(K[i][j]+G[i][j])*D1r[j]; return v; });
  const x=gaussSolve(free.map(i=>free.map(j=>K[i][j]+G[i][j])),F); if(!x||x.some(v=>!isFinite(v))) return {err:'The second-order system is singular: the loads are at a critical load of the frame.'};
  const D2r=Float64Array.from(D1r); free.forEach((g,k)=>{ D2r[g]=x[k]; }); const D2=toAx(D2r,true);
  const mem=new Map(); for(const e of els){ const T=tMat(e.c,e.s), loc=d=>T.map(row=>row.reduce((s,v,t)=>s+v*d[t],0)), d1=loc(e.dofs.map(i=>D1[i])), d2=loc(e.dofs.map(i=>D2[i]));
    const df=[0,1,2,3,4,5].map(p=>e.k[p].reduce((s,v,q)=>s+v*(d2[q]-d1[q]),0)+e.g[p].reduce((s,v,q)=>s+v*d2[q],0));
    const L=mem.get(e.r.m.id)||[]; L.push({x0:e.xa,x1:e.xa+e.l,dM0:-df[2],dM1:df[5]}); mem.set(e.r.m.id,L); }
  return {D1,D2,els,mem,nsub:A.nsub,ndof:free.length}; }
/* second-order M (Ftool's sign) of member r at x, from the elements' end changes */
function pdM(P,r,x){ const L=P.mem.get(r.m.id)||[]; let e=L.find(o=>x>=o.x0-1e-12&&x<=o.x1+1e-12)||L[L.length-1]; const t=(x-e.x0)/(e.x1-e.x0||1); return r.sg*(r.Mf(x)+e.dM0+(e.dM1-e.dM0)*t); }
function toolPDelta(){ const S=ensureRes(); if(!S){ msgBox('Second-Order Analysis\n\nThe model must be analyzed first (it is unstable or incomplete).'); return; }
  const P=pDelta(S); if(P.err){ msgBox('Second-Order Analysis\n\n'+P.err); return; }
  const B=frameBuckling(S), lam=B.modes&&B.modes.length?B.modes[0].lam:null;
  const nodes=S.nodes.filter((n,k)=>S.used[k]), dq=v=>fq('disp',v), rq=v=>fmtNum(toD('rot',v),'e',3), ratio=(a,b)=>Math.abs(b)>1e-12*Math.max(1,Math.abs(a))?fmtNum(a/b,'f',3):'—';
  const rows=S.recs.map(r=>{ const xs=[...new Set([...samplesX(r,0),...(P.mem.get(r.m.id)||[]).flatMap(o=>[o.x0,o.x1]),...Array.from({length:41},(_,i)=>r.L*i/40)])].sort((a,b)=>a-b);
    let m1={v:0,x:0}, m2={v:0,x:0}; for(const x of xs){ const a=r.val('M',x), b=pdM(P,r,x); if(Math.abs(a)>Math.abs(m1.v)) m1={v:a,x}; if(Math.abs(b)>Math.abs(m2.v)) m2={v:b,x}; }
    return {r,N:r.N(r.L/2),m1,m2}; });
  const k0=S.idx, nrows=nodes.map(n=>{ const k=3*k0.get(n.id); return {n,d1:[P.D1[k],P.D1[k+1],P.D1[k+2]],d2:[P.D2[k],P.D2[k+1],P.D2[k+2]]}; });
  const body=`<p style="margin:0">Second-order elastic analysis (P-Δ and P-δ): equilibrium is written on the deformed shape through the geometric stiffness, (K + K<sub>G</sub>)·D = F, with the axial forces N of the first-order analysis. ${lam?`First critical load factor λ₁ = <b>${fmtNum(lam,'f',4)}</b> (Frame Buckling); expected amplification of the sway effects ≈ 1/(1 − 1/λ₁) = <b>${lam>1?fmtNum(1/(1-1/lam),'f',3):'—'}</b>.`:'No member is in compression, so there is no amplification (tension members get slightly stiffer).'}</p>
    ${lam&&lam<=1?'<p class="tnote" style="color:var(--msg)"><b>λ₁ ≤ 1: the loads are above the critical load; a second-order solution does not exist.</b></p>':''}
    <canvas id="pdCv" style="width:100%;height:260px;display:block;margin-top:6px"></canvas>
    <h5 class="fbh">Bending moments (largest along each member)</h5><table class="mt fbt"><tr><th>Member</th><th>N (${U('force')})</th><th>first order M (${U('moment')})</th><th>at x</th><th>second order M</th><th>at x</th><th>M₂/M₁</th></tr>
    ${rows.map(o=>`<tr><td>${o.r.m.id}</td><td class="${o.N<0?'tC':'tT'}">${fq('force',o.N)}</td><td>${fq('moment',o.m1.v)}</td><td>${fq('len',o.m1.x)}</td><td><b>${fq('moment',o.m2.v)}</b></td><td>${fq('len',o.m2.x)}</td><td>${ratio(o.m2.v,o.m1.v)}</td></tr>`).join('')}</table>
    <h5 class="fbh">Node displacements</h5><table class="mt fbt"><tr><th>Node</th><th>Dx first (${U('disp')})</th><th>Dx second</th><th>Dy first</th><th>Dy second</th><th>Rz first (${U('rot')})</th><th>Rz second</th></tr>
    ${nrows.map(o=>`<tr><td>${o.n.id}</td><td>${dq(o.d1[0])}</td><td><b>${dq(o.d2[0])}</b></td><td>${dq(o.d1[1])}</td><td><b>${dq(o.d2[1])}</b></td><td>${rq(o.d1[2])}</td><td><b>${rq(o.d2[2])}</b></td></tr>`).join('')}</table>
    <p class="tnote">Axial forces are those of the first-order analysis, kept constant (the usual P-Δ approximation; exact for a member whose N does not change with the deformation). Compressed members are split into ${P.nsub} elements, so the curvature along them (P-δ) is included; ${P.ndof} degrees of freedom. Linear elastic material and small rotations; no initial imperfections are added.</p>`;
  toolDlg('Second-Order Analysis (P-Delta)',body,el=>{ const [g,w,h]=TL.cv(el,'pdCv'); let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity; M.nodes.forEach(n=>{ x0=Math.min(x0,n.x); x1=Math.max(x1,n.x); y0=Math.min(y0,n.y); y1=Math.max(y1,n.y); });
    const span=Math.max(x1-x0,y1-y0,1e-9); let dm=0; P.els.forEach(e=>[0,1,3,4].forEach(t=>{ dm=Math.max(dm,Math.abs(P.D2[e.dofs[t]])); }));
    const amp=dm>0?.12*span/dm:0, sc=Math.min((w-40)/Math.max(x1-x0+.3*span,1e-9),(h-50)/Math.max(y1-y0+.3*span,1e-9)), X=x=>w/2+(x-(x0+x1)/2)*sc, Y=y=>(h+10)/2-(y-(y0+y1)/2)*sc;
    g.strokeStyle='#A0A0A0'; g.lineWidth=1.5; S.recs.forEach(r=>{ const a=nodeById(r.m.i), b=nodeById(r.m.j); g.beginPath(); g.moveTo(X(a.x),Y(a.y)); g.lineTo(X(b.x),Y(b.y)); g.stroke(); });
    for(const [D,col,dash] of [[P.D1,'#008000',[5,4]],[P.D2,'#0000FF',[]]]){ const Ds=D.map(v=>v*amp); g.strokeStyle=col; g.lineWidth=2; g.setLineDash(dash); P.els.forEach(e=>{ g.beginPath(); for(let k=0;k<=12;k++){ const p=bucklingShape(e,Ds,e.l*k/12); k?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])); } g.stroke(); }); }
    g.setLineDash([]); M.nodes.forEach(n=>{ if(n.sup){ g.fillStyle='#0000C0'; g.beginPath(); g.moveTo(X(n.x),Y(n.y)); g.lineTo(X(n.x)-6,Y(n.y)+10); g.lineTo(X(n.x)+6,Y(n.y)+10); g.closePath(); g.fill(); } });
    TL.txt(g,'Deformed shape (same scale): first order dashed green, second order blue',w/2,12,'#000'); }); }
/* shape drawing shared by the buckling, P-Delta and vibration dialogs: grey model, then each [D, color, dash] over the mesh elements */
function shapeCanvas(el,id,els,sets,title){ const [g,w,h]=TL.cv(el,id); let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity; M.nodes.forEach(n=>{ x0=Math.min(x0,n.x); x1=Math.max(x1,n.x); y0=Math.min(y0,n.y); y1=Math.max(y1,n.y); });
  const span=Math.max(x1-x0,y1-y0,1e-9), sc=Math.min((w-40)/Math.max(x1-x0+.3*span,1e-9),(h-50)/Math.max(y1-y0+.3*span,1e-9)), X=x=>w/2+(x-(x0+x1)/2)*sc, Y=y=>(h+10)/2-(y-(y0+y1)/2)*sc;
  g.strokeStyle='#A0A0A0'; g.lineWidth=1.5; M.members.forEach(m=>{ const a=nodeById(m.i), b=nodeById(m.j); g.beginPath(); g.moveTo(X(a.x),Y(a.y)); g.lineTo(X(b.x),Y(b.y)); g.stroke(); });
  for(const [D,col,dash] of sets){ g.strokeStyle=col; g.lineWidth=2; g.setLineDash(dash||[]); els.forEach(e=>{ g.beginPath(); for(let k=0;k<=12;k++){ const p=bucklingShape(e,D,e.l*k/12); k?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])); } g.stroke(); }); }
  g.setLineDash([]); M.nodes.forEach(n=>{ if(n.sup){ g.fillStyle='#0000C0'; g.beginPath(); g.moveTo(X(n.x),Y(n.y)); g.lineTo(X(n.x)-6,Y(n.y)+10); g.lineTo(X(n.x)+6,Y(n.y)+10); g.closePath(); g.fill(); } });
  TL.txt(g,title,w/2,12,'#000'); return span; }
function toolVibration(){ const S=ensureRes(); if(!S){ msgBox('Vibration Modes\n\nThe model must be analyzed first (it is unstable or incomplete).'); return; }
  const body=`<p style="margin:0">Free vibration of the frame: K·φ = ω²·M·φ, with the stiffness K of the analysis and consistent mass matrices M from each member's mass per length m̄ = γ·A/g (γ = specific weight of its material, g = ${GRAV} m/s²). Undamped, linear elastic, small vibrations.</p>
    <label class="ck"><input type="checkbox" id="vbL"${ui.vibL?' checked':''}> Also take the downward loads of the current case as masses (nodal Fy and uniform global Qy, divided by g)</label><div id="vbOut"></div>`;
  toolDlg('Vibration Modes',body,el=>{ let draw1=null; const run=()=>{ ui.vibL=el.querySelector('#vbL').checked; const V=frameVibration(S,ui.vibL), out=el.querySelector('#vbOut');
      if(V.err){ out.innerHTML=`<p class="tnote" style="color:var(--msg)">${esc(V.err)}</p>`; return; }
      out.innerHTML=`<table class="mt fbt"><tr><th>Mode</th><th>ω (rad/s)</th><th>f = ω/2π (Hz)</th><th>T = 1/f (s)</th></tr>${V.modes.map((m,i)=>`<tr data-act><td><label class="ck"><input type="radio" name="vbm" value="${i}"${i?'':' checked'}> ${i+1}</label></td><td>${fmtNum(m.w,'f',3)}</td><td><b>${fmtNum(m.f,'f',4)}</b></td><td>${fmtNum(m.T,'f',4)}</td></tr>`).join('')}</table>
        <canvas id="vbCv" style="width:100%;height:280px;display:block;margin-top:6px"></canvas>
        <p class="tnote">Mass of the members ${fmtNum(V.mass,'f',4)} t (kN·s²/m)${ui.vibL?', plus the loads taken as masses':''}. Every member is split into ${V.nsub} elements; ${V.ndof} degrees of freedom. Hand check for one span: simply supported f₁ = (π/2L²)·√(EI/m̄), cantilever f₁ = (1.8751²/2πL²)·√(EI/m̄).</p>`;
      draw1=()=>{ const i=+(el.querySelector('input[name="vbm"]:checked')||{value:0}).value, m=V.modes[i]; let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity; M.nodes.forEach(n=>{ x0=Math.min(x0,n.x); x1=Math.max(x1,n.x); y0=Math.min(y0,n.y); y1=Math.max(y1,n.y); });
        const amp=.12*Math.max(x1-x0,y1-y0,1e-9); shapeCanvas(el,'vbCv',V.els,[[m.D.map(v=>v*amp),'#0000FF'],[m.D.map(v=>-v*amp),'#8080FF',[4,3]]],`Mode ${i+1}: f = ${fmtNum(m.f,'f',4)} Hz (shape scaled; both extremes)`); };
      draw1(); canvasExport(el,'Vibration Modes'); };
    el.addEventListener('change',e=>{ if(e.target.name==='vbm') draw1&&draw1(); else if(e.target.id==='vbL') run(); }); run(); }); }
function toolFrameBuckling(){ const S=ensureRes(); if(!S){ msgBox('Frame Buckling\n\nThe model must be analyzed first (it is unstable or incomplete).'); return; }
  const B=frameBuckling(S); if(B.err){ msgBox('Frame Buckling\n\n'+B.err); return; }
  if(!B.modes.length){ msgBox('Frame Buckling\n\nNo member is in compression under the current loads, so the frame does not buckle when they grow (reverse the loads to check the other direction).'); return; }
  const m0=B.modes[0], ref=Math.max(...S.recs.map(r=>Math.abs(r.N(r.L/2))),1e-12);
  const rows=S.recs.filter(r=>Math.min(r.N(0),r.N(r.L))<-1e-9*ref).map(r=>{ const N=Math.min(r.N(0),r.N(r.L)), Pc=m0.lam*-N, K=Math.PI/r.L*Math.sqrt(r.EI/Pc); return {r,N,Pc,K}; });
  const body=`<p style="margin:0">(K + λ·K<sub>g</sub>)·φ = 0: K is the elastic stiffness and K<sub>g</sub> the geometric stiffness made from the axial forces N of the current loads. The critical load factor λ is the number that multiplies <b>all</b> the loads at buckling (linear buckling: perfect frame, elastic material, small displacements before buckling).</p>
    <table class="mt fbt"><tr><th>Mode</th><th>λ (critical load factor)</th></tr>${B.modes.map((m,i)=>`<tr data-act><td><label class="ck"><input type="radio" name="bkm" value="${i}"${i?'':' checked'}> ${i+1}</label></td><td><b>${fmtNum(m.lam,'f',4)}</b></td></tr>`).join('')}</table>
    <canvas id="fbCv" style="width:100%;height:280px;display:block;margin-top:6px"></canvas>
    <h5 class="fbh">Compressed members at the first critical load</h5><table class="mt fbt"><tr><th>Member</th><th>N (${U('force')})</th><th>λ₁·N (${U('force')})</th><th>L (${U('len')})</th><th>effective-length factor K = (π/L)·√(EI/(λ₁·|N|))</th></tr>${rows.map(o=>`<tr><td>${o.r.m.id}</td><td class="tC">${fq('force',o.N)}</td><td class="tC">${fq('force',-o.Pc)}</td><td>${fq('len',o.r.L)}</td><td>${fmtNum(o.K,'f',3)}</td></tr>`).join('')}</table>
    <p class="tnote">${m0.lam<1?'<b>λ₁ &lt; 1: the frame buckles before the current loads are reached.</b> ':''}K of each member comes from writing its axial force at buckling as Euler's load π²EI/(KL)²; use it in Tools &gt; Euler Buckling. Compressed members are split into ${B.nsub} elements; ${B.ndof} degrees of freedom. Thermal loads, if any, are scaled with the other loads.</p>`;
  toolDlg('Frame Buckling',body,el=>{ const draw1=()=>{ const i=+(el.querySelector('input[name="bkm"]:checked')||{value:0}).value, m=B.modes[i]; const [g,w,h]=TL.cv(el,'fbCv');
      let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity; M.nodes.forEach(n=>{ x0=Math.min(x0,n.x); x1=Math.max(x1,n.x); y0=Math.min(y0,n.y); y1=Math.max(y1,n.y); });
      const span=Math.max(x1-x0,y1-y0,1e-9), amp=.12*span, sc=Math.min((w-40)/Math.max(x1-x0+2*amp,1e-9),(h-50)/Math.max(y1-y0+2*amp,1e-9)), X=x=>w/2+(x-(x0+x1)/2)*sc, Y=y=>(h+10)/2-(y-(y0+y1)/2)*sc;
      g.strokeStyle='#A0A0A0'; g.lineWidth=1.5; S.recs.forEach(r=>{ const a=nodeById(r.m.i), b=nodeById(r.m.j); g.beginPath(); g.moveTo(X(a.x),Y(a.y)); g.lineTo(X(b.x),Y(b.y)); g.stroke(); });
      const D=m.D.map(v=>v*amp); g.strokeStyle='#0000FF'; g.lineWidth=2; B.els.forEach(e=>{ g.beginPath(); for(let k=0;k<=12;k++){ const p=bucklingShape(e,D,e.l*k/12); k?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])); } g.stroke(); });
      M.nodes.forEach(n=>{ if(n.sup){ g.fillStyle='#0000C0'; g.beginPath(); g.moveTo(X(n.x),Y(n.y)); g.lineTo(X(n.x)-6,Y(n.y)+10); g.lineTo(X(n.x)+6,Y(n.y)+10); g.closePath(); g.fill(); } });
      TL.txt(g,`Mode ${i+1}: λ = ${fmtNum(m.lam,'f',4)} (shape scaled; grey: undeformed)`,w/2,12,'#000'); };
    el.addEventListener('change',e=>{ if(e.target.name==='bkm') draw1(); }); draw1(); }); }

/* ---- Unsymmetrical (oblique) bending of a cross-section. Axes at the centroid: y to the right, z up, x out of the section; My and Mz are moment
   vectors by the right-hand rule (My > 0 stretches the fibers at +z, Mz > 0 compresses those at +y), N > 0 tension. With D = Iy·Iz − Iyz²:
   σ(y,z) = N/A − (Mz·Iy + My·Iyz)·y/D + (My·Iz + Mz·Iyz)·z/D (Hibbeler, eq. 6-17 extended with N). Neutral line σ = 0, at
   tan α = (Mz·Iy + My·Iyz)/(My·Iz + Mz·Iyz) from the y axis when N = 0. Second moments about an axis at angle θ from y:
   I(θ) = (Iy+Iz)/2 + (Iy−Iz)/2·cos2θ − Iyz·sin2θ; principal at tan2θp = −2·Iyz/(Iy − Iz), I1,2 = (Iy+Iz)/2 ± √(((Iy−Iz)/2)² + Iyz²) (Mohr's circle).
   A frame's in-plane moment M (lower fibers in tension) is My = −M about the horizontal axis. ---- */
function polyInertia(polys){ let A=0,Sy=0,Sz=0,Iyy=0,Izz=0,Iyz=0;   /* in the polygon's own (h, v) coordinates: Iyy = ∫v², Izz = ∫h², Iyz = ∫h·v */
  for(const p of polys){ let a=0,sh=0,sv=0,ivv=0,ihh=0,ihv=0; for(let k=0;k<p.length;k++){ const [x1,y1]=p[k],[x2,y2]=p[(k+1)%p.length], c=x1*y2-x2*y1;
      a+=c; sh+=(x1+x2)*c; sv+=(y1+y2)*c; ivv+=(y1*y1+y1*y2+y2*y2)*c; ihh+=(x1*x1+x1*x2+x2*x2)*c; ihv+=(x1*y2+2*x1*y1+2*x2*y2+x2*y1)*c; }
    const sg=a<0?-1:1; A+=sg*a/2; Sy+=sg*sh/6; Sz+=sg*sv/6; Iyy+=sg*ivv/12; Izz+=sg*ihh/12; Iyz+=sg*ihv/24; }
  const yc=Sy/A, zc=Sz/A; return {A,yc,zc,Iy:Iyy-A*zc*zc,Iz:Izz-A*yc*yc,Iyz:Iyz-A*yc*zc}; }
function toolOblique(){ const su=U('sec'), mu=U('moment'), secs=L_('sec').filter(s=>secGeom(s)||s.type==='circle'||s.type==='ring');
  const cut=ui.res==='diag'&&ui.q==='S'&&ui.cut&&RES&&RES.ok?cutRec():null, cs=cut?sectionStress(cut,ui.cut.xi*cut.L):null, pre=cut&&secs.includes(cut.sec)?cut.sec.id:'poly';
  const body=`<div class="tcols"><div class="tin">
    ${ppSrcHTML(ppCut())}<label class="ck">Section <select id="obS"><option value="poly"${pre==='poly'?' selected':''}>Polygon (typed below)</option>${secs.map(s=>`<option value="${s.id}"${s.id===pre?' selected':''}>${esc(s.name)} (${SEC_TYPES[s.type]?.label||s.type})</option>`).join('')}</select></label>
    <div id="obP"><p class="tnote" style="margin:4px 0 2px">Vertices y z (${su}), one per line, in order around the outline. Default: unequal angle 150 × 100 × 10.</p><textarea id="obV" style="width:100%;height:84px;font:12px Consolas,monospace">0 0\n100 0\n100 10\n10 10\n10 150\n0 150</textarea></div>
    <div class="tg3">${TL.inp('N','N',fmtNum(toD('force',cs?cs.N:0),'f',2),U('force'),66)}${TL.inp('My','My',fmtNum(toD('moment',cs?-cs.M:10),'f',3),mu,66)}${TL.inp('Mz','Mz',fmtNum(toD('moment',0),'f',3),mu,66)}</div>
    ${cs?`<p class="tnote">N and My = −M taken from the Section Stresses cut (member ${cut.m.id}); add Mz for bending out of the frame's plane.</p>`:''}
    <div id="obOut" class="tout"></div></div>
    <div><canvas id="obCv" style="width:400px;height:330px;display:block"></canvas><canvas id="obMc" style="width:400px;height:220px;display:block"></canvas></div></div>`;
  toolDlg('Unsymmetrical Bending',body,el=>{ const run=()=>{ const sid=el.querySelector('#obS').value; el.querySelector('#obP').hidden=sid!=='poly';
      let polys=null, P, circ=null;
      if(sid==='poly'){ const pts=el.querySelector('#obV').value.split(/\n/).map(l=>l.trim().split(/[\s;,]+/).map(pnum)).filter(a=>a.length>=2&&a[0]!=null&&a[1]!=null).map(([y,z])=>[fromD('sec',y),fromD('sec',z)]);
        if(pts.length<3){ el.querySelector('#obOut').innerHTML='<p>Enter at least three vertices.</p>'; return; } polys=[pts]; }
      else { const s=L_('sec').find(x=>String(x.id)===sid); if(!s) return; if(s.type==='circle'||s.type==='ring'){ const d=s.p.d, di=s.type==='ring'?d-2*s.p.t:0; circ={R:d/2,r:di/2}; }
        else { const g=secGeom(s); polys=g; } }
      if(circ){ const I=Math.PI*((2*circ.R)**4-(2*circ.r)**4)/64; P={A:Math.PI*(circ.R**2-circ.r**2),yc:0,zc:0,Iy:I,Iz:I,Iyz:0}; } else P=polyInertia(polys);
      if(!(P.A>0)){ el.querySelector('#obOut').innerHTML='<p>The polygon has no area.</p>'; return; }
      const N=TL.read(el,'N','force'), My=TL.read(el,'My','moment'), Mz=TL.read(el,'Mz','moment'), {A,Iy,Iz,Iyz}=P, D=Iy*Iz-Iyz*Iyz;
      const cb=-(Mz*Iy+My*Iyz)/D, cc=(My*Iz+Mz*Iyz)/D, sig=(y,z)=>N/A+cb*y+cc*z;
      const C=(Iy+Iz)/2, R=Math.hypot((Iy-Iz)/2,Iyz), I1=C+R, I2=C-R, thp=.5*Math.atan2(-2*Iyz,Iy-Iz), Ith=th=>C+(Iy-Iz)/2*Math.cos(2*th)-Iyz*Math.sin(2*th);
      /* local vertices (centroid at 0) and extreme stresses */
      const loc=polys?polys.map(p=>p.map(([y,z])=>[y-P.yc,z-P.zc])):null; let tmax={v:-Infinity}, cmin={v:Infinity};
      if(loc) loc.flat().forEach(([y,z])=>{ const v=sig(y,z); if(v>tmax.v) tmax={v,y,z}; if(v<cmin.v) cmin={v,y,z}; });
      else { const g=Math.hypot(cb,cc), uy=g?cb/g:1, uz=g?cc/g:0; tmax={v:N/A+circ.R*g,y:circ.R*uy,z:circ.R*uz}; cmin={v:N/A-circ.R*g,y:-circ.R*uy,z:-circ.R*uz}; }
      const alpha=Math.atan2(Mz*Iy+My*Iyz,My*Iz+Mz*Iyz), fI=v=>fqu('inertia',v), e4=v=>fmtNum(v,'e',4), dg=v=>`${fmtNum(v*180/Math.PI,'f',2)}°`, ln=v=>fqu('sec',v);
      el.querySelector('#obOut').innerHTML=`<div class="feq"><div>A = ${fqu('area',A)}; centroid y<sub>c</sub> = ${ln(P.yc)}, z<sub>c</sub> = ${ln(P.zc)}${polys?' (from the vertices)':''}</div>
        <div>I<sub>y</sub> = ∫z²dA = ${fI(Iy)}, I<sub>z</sub> = ∫y²dA = ${fI(Iz)}, I<sub>yz</sub> = ∫y·z dA = ${fI(Iyz)}</div>
        <div>tan 2θ<sub>p</sub> = −2I<sub>yz</sub>/(I<sub>y</sub> − I<sub>z</sub>) → θ<sub>p</sub> = <b>${dg(thp)}</b> from the y axis; I(θ<sub>p</sub>) = ${fI(Ith(thp))}</div>
        <div>I<sub>1,2</sub> = (I<sub>y</sub>+I<sub>z</sub>)/2 ± √(((I<sub>y</sub>−I<sub>z</sub>)/2)² + I<sub>yz</sub>²) = ${fI(C)} ± ${fI(R)} → I<sub>1</sub> = <b>${fI(I1)}</b>, I<sub>2</sub> = <b>${fI(I2)}</b></div>
        <div>D = I<sub>y</sub>·I<sub>z</sub> − I<sub>yz</sub>² = ${e4(D)} m⁸</div>
        <div>σ(y,z) = N/A − (M<sub>z</sub>I<sub>y</sub> + M<sub>y</sub>I<sub>yz</sub>)·y/D + (M<sub>y</sub>I<sub>z</sub> + M<sub>z</sub>I<sub>yz</sub>)·z/D = ${e4(N/A)} ${cb<0?'−':'+'} ${e4(Math.abs(cb))}·y ${cc<0?'−':'+'} ${e4(Math.abs(cc))}·z (kN/m², y and z in m)</div>
        <div>Neutral line: ${Math.abs(N)>0?`${e4(N/A)} + ${e4(cb)}·y + ${e4(cc)}·z = 0, `:''}tan α = (M<sub>z</sub>I<sub>y</sub> + M<sub>y</sub>I<sub>yz</sub>)/(M<sub>y</sub>I<sub>z</sub> + M<sub>z</sub>I<sub>yz</sub>) → α = <b>${dg(alpha)}</b> from the y axis${Math.abs(My)+Math.abs(Mz)>0&&Math.abs(Iyz)>1e-9*C&&Math.abs(Mz)<1e-12?' (inclined although the moment is about y alone: the axes are not principal)':''}</div>
        <div>Largest tension: <b>${fqu('stress',tmax.v)}</b> at (${ln(tmax.y)}, ${ln(tmax.z)}); largest compression: <b>${fqu('stress',cmin.v)}</b> at (${ln(cmin.y)}, ${ln(cmin.z)}) from the centroid</div></div>`;
      /* section with the axes and the neutral line */
      const [g,w,h]=TL.cv(el,'obCv'); let ext=1e-12; if(loc) loc.flat().forEach(([y,z])=>{ ext=Math.max(ext,Math.abs(y),Math.abs(z)); }); else ext=circ.R; const k=(Math.min(w,h)/2-28)/ext, X=y=>w/2+y*k, Y=z=>h/2+8-z*k;
      g.fillStyle='#E6ECFF'; g.strokeStyle='#0000FF'; g.lineWidth=1.3;
      if(loc){ g.beginPath(); loc.forEach(p=>{ p.forEach(([y,z],i)=>i?g.lineTo(X(y),Y(z)):g.moveTo(X(y),Y(z))); g.closePath(); }); g.fill('evenodd'); g.stroke(); }
      else { g.beginPath(); g.arc(X(0),Y(0),circ.R*k,0,7); if(circ.r>0) g.arc(X(0),Y(0),circ.r*k,0,7,true); g.fill('evenodd'); g.stroke(); }
      const ax=(th,col,lab,dash)=>{ const c=Math.cos(th), s=Math.sin(th), L=ext*1.25; g.setLineDash(dash||[]); g.strokeStyle=col; g.lineWidth=1; g.beginPath(); g.moveTo(X(-L*c),Y(-L*s)); g.lineTo(X(L*c),Y(L*s)); g.stroke(); g.setLineDash([]); TL.txt(g,lab,X(L*c)+6*c,Y(L*s)-6*s,col); };
      ax(0,'#777','y'); ax(Math.PI/2,'#777','z'); ax(thp,'#C07000','1',[5,3]); ax(thp+Math.PI/2,'#C07000','2',[5,3]);
      if(Math.abs(cb)+Math.abs(cc)>0){ const n2=cb*cb+cc*cc, y0=-(N/A)*cb/n2, z0=-(N/A)*cc/n2, dy=cc/Math.sqrt(n2), dz=-cb/Math.sqrt(n2), L=ext*1.4;
        g.save(); g.beginPath(); g.rect(4,18,w-8,h-22); g.clip(); g.strokeStyle='#000'; g.lineWidth=2; g.beginPath(); g.moveTo(X(y0-L*dy),Y(z0-L*dz)); g.lineTo(X(y0+L*dy),Y(z0+L*dz)); g.stroke(); g.restore(); TL.txt(g,'n.l.',X(y0+ext*1.1*dy),Y(z0+ext*1.1*dz)-8,'#000'); }
      for(const [p,col] of [[tmax,'#C00000'],[cmin,'#0000C0']]) if(isFinite(p.v)){ g.fillStyle=col; g.beginPath(); g.arc(X(p.y),Y(p.z),3.5,0,7); g.fill(); TL.txt(g,fq('stress',p.v),X(p.y)+(p.y>=0?8:-8),Y(p.z)+(p.z>=0?-8:8),col,p.y>=0?'left':'right'); }
      TL.txt(g,`Dashed: principal axes 1, 2; black: neutral line; σ in ${U('stress')}`,6,9,'#555','left','middle','10px Arial');
      /* Mohr's circle of inertia: I to the right, Iyz up */
      const [m,w2,h2]=TL.cv(el,'obMc'), Imin=Math.min(0,I2), s2=Math.min((w2-60)/((I1-Imin)||1),(h2-40)/((2*R)||1e300)), Xm=I=>30+(I-Math.min(0,I2))*s2, Ym=v=>h2/2+4-v*s2;
      m.strokeStyle='#999'; m.lineWidth=1; m.beginPath(); m.moveTo(Xm(Math.min(0,I2)),Ym(0)); m.lineTo(Xm(I1)+10,Ym(0)); m.stroke(); m.beginPath(); m.moveTo(Xm(0),Ym(R)-6); m.lineTo(Xm(0),Ym(-R)+6); m.stroke();
      m.strokeStyle='#0000FF'; m.lineWidth=1.5; m.beginPath(); m.arc(Xm(C),Ym(0),R*s2,0,7); m.stroke();
      m.strokeStyle='#C07000'; m.beginPath(); m.moveTo(Xm(Iy),Ym(Iyz)); m.lineTo(Xm(Iz),Ym(-Iyz)); m.stroke();
      for(const [I,v,lab,col] of [[Iy,Iyz,'(Iy, Iyz)','#C07000'],[Iz,-Iyz,'(Iz, −Iyz)','#C07000'],[I1,0,'I1','#D00000'],[I2,0,'I2','#D00000']]){ m.fillStyle=col; m.beginPath(); m.arc(Xm(I),Ym(v),3,0,7); m.fill(); TL.txt(m,lab,Xm(I),Ym(v)+(v>0?-10:12),col); }
      TL.txt(m,"Mohr's circle of inertia (I right, Iyz up)",w2/2,9,'#555'); };
    const obS=el.querySelector('#obS'); ppSource(el,{fiber:false},pt=>{ if([...obS.options].some(o=>o.value===String(pt.sec.id))) obS.value=String(pt.sec.id); else obS.value='poly'; obS.disabled=true; ppVal(el,'N',toD('force',pt.s.N),2); ppVal(el,'My',toD('moment',-pt.s.M)); ppLock(el,['N','My'],true); run(); },()=>{ obS.disabled=false; ppLock(el,['N','My'],false); run(); });
    el.addEventListener('input',run); el.addEventListener('change',run); run(); }); }

/* ---- Energy methods: the unit-load method (principle of virtual forces) for one displacement of a node, and the strain energy.
   Virtual system: a unit force (or couple) at the node in the chosen direction, alone on the same structure (n̄, v̄, m̄, R̄). Then
   1·Δ = Σ∫(N·n̄/EA + M·m̄/EI + V·v̄/GAs)dx + Σ∫(n̄·α·ΔT_cg + m̄·κ_T)dx + Σ F·F̄/k (springs) − Σ R̄·Δ_s (prescribed support movements),
   the shear term only for members with shear deformation (GAs = 12EI/(φL²)). Integrals by 5-point Gauss (exact: the integrands are
   polynomials of degree ≤ 6). Castigliano: Δ = ∂U/∂P, and ∂M/∂P = m̄ etc., so it is the same sum. Strain energy U = Σ∫(N²/2EA + M²/2EI +
   V²/2GAs)dx + Σ F²/2k equals the external work W = ½ΣP·Δ when there are no thermal loads or support movements (Clapeyron). ---- */
const GAUSS5=[[-0.9061798459386640,0.2369268850561891],[-0.5384693101056831,0.4786286704993665],[0,0.5688888888888889],[0.5384693101056831,0.4786286704993665],[0.9061798459386640,0.2369268850561891]];
const gInt=(L,f)=>GAUSS5.reduce((s,[t,w])=>s+w*f(L*(t+1)/2),0)*L/2;
function supAxesD(S,i){ const k=Math.floor(i/3), d=i%3, rt=S.rot.find(o=>o[0]===k); if(d===2||!rt) return S.D[i]; const [,c,s]=rt, a=S.D[3*k], b=S.D[3*k+1]; return d===0?c*a+s*b:-s*a+c*b; }
function memThermal(r){ const lt=item('therm',r.m.ld.t); if(!lt||!(r.P.d>0)) return {Tcg:0,kap:0}; const tt=lt.tt||0, tb=lt.tb||0; return {Tcg:tb+(tt-tb)*(r.P.yb/r.P.d),kap:M.opt.truss?0:-(r.mat.alpha||0)*(tt-tb)/r.P.d}; }
/* pt = {mid, a}: the unit load at distance a along member mid. The virtual model splits that member there (new node appended last, so
   every other DOF keeps its index); the integrals over it run on [0, a] and [a, L], where n̄, m̄ are each polynomial, so they stay exact. */
function unitLoadModel(nodeId,dir,pt){ const c=JSON.parse(JSON.stringify(M)); c.nodes.forEach(n=>{ n.load=null; if(n.sup) n.sup.pr=false; }); c.members.forEach(m=>{ m.ld={u:null,l:null,t:null,e:null}; });
  c.lists.nodal.push({id:'ul_1',name:'1',fx:dir===0?1:0,fy:dir===1?1:0,mz:dir===2?1:0});
  if(pt){ const m=c.members.find(x=>x.id===pt.mid), a=c.nodes.find(n=>n.id===m.i), b=c.nodes.find(n=>n.id===m.j), L=Math.hypot(b.x-a.x,b.y-a.y), t=pt.a/L;
    const nid=Math.max(...c.nodes.map(n=>n.id))+1, mid2=Math.max(...c.members.map(x=>x.id))+1;
    c.nodes.push({id:nid,x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y),sup:null,hinge:false,load:'ul_1'});
    c.members.push({...JSON.parse(JSON.stringify(m)),id:mid2,i:nid,j:m.j,hi:false}); m.j=nid; m.hj=false;
    c.ulSplit={nid,m1:m.id,m2:mid2}; return c; }
  c.nodes.find(n=>n.id===nodeId).load='ul_1'; return c; }
function unitLoadCalc(S,nodeId,dir,pt){ const Vm=unitLoadModel(nodeId,dir,pt), Su=analyze(Vm); if(!Su.ok) return {err:Su.error}; const sp=Vm.ulSplit;
  const rows=S.recs.map(r=>{ const L=r.L, EI=r.EI, EA=r.EA, GAs=r.phi>1e-12?12*EI/(r.phi*L*L):null, th=memThermal(r), al=r.mat.alpha||0;
    /* virtual internal forces at x of the real member: one member, or the two halves of the split member */
    const segs=sp&&r.m.id===sp.m1?[[0,pt.a,Su.rm.get(sp.m1),0],[pt.a,L,Su.rm.get(sp.m2),pt.a]]:[[0,L,Su.rm.get(r.m.id),0]];
    const I=f=>segs.reduce((s,[x0,x1,u,o])=>x1-x0>1e-12?s+gInt(x1-x0,t=>f(x0+t,u,x0+t-o)):s,0);
    const aN=I((x,u,xu)=>r.N(x)*u.N(xu))/EA, aM=I((x,u,xu)=>r.Mf(x)*u.Mf(xu))/EI, aV=GAs?I((x,u,xu)=>r.V(x)*u.V(xu))/GAs:0, aT=th.Tcg?I((x,u,xu)=>u.N(xu))*al*th.Tcg:0, aK=th.kap?I((x,u,xu)=>u.Mf(xu))*th.kap:0;
    const UN=gInt(L,x=>r.N(x)**2)/(2*EA), UM=gInt(L,x=>r.Mf(x)**2)/(2*EI), UV=GAs?gInt(L,x=>r.V(x)**2)/(2*GAs):0;
    return {r,aN,aM,aV,aT:aT+aK,UN,UM,UV,GAs}; });
  const spr=S.spr.filter(([i,k])=>k>0).map(([i,k])=>{ const d=supAxesD(S,i), du=supAxesD(Su,i); return {i,k,F:k*d,Fu:k*du,term:k*d*du,U:k*d*d/2}; });
  const pr=[]; for(let i=0;i<S.nd;i++) if(S.fixed[i]===1&&S.pres[i]) pr.push({i,D:S.pres[i],Ru:Su.R[i],term:-Su.R[i]*S.pres[i]});
  const k=pt?null:S.idx.get(nodeId), delta=rows.reduce((s,o)=>s+o.aN+o.aM+o.aV+o.aT,0)+spr.reduce((s,o)=>s+o.term,0)+pr.reduce((s,o)=>s+o.term,0);
  /* external work of the real loads */
  let W=0; for(const n of M.nodes){ const ld=item('nodal',n.load), kk=S.idx.get(n.id); if(!ld||kk==null||!S.used[kk]) continue; W+=.5*((ld.fx||0)*S.D[3*kk]+(ld.fy||0)*S.D[3*kk+1]+(S.fixed[3*kk+2]===2?0:(ld.mz||0)*S.D[3*kk+2])); }
  for(const r of S.recs){ if(!M.opt.truss){ W+=.5*gInt(r.L,x=>{ const g=r.defl(x), ul=r.c*g[0]+r.s*g[1], vl=-r.s*g[0]+r.c*g[1], t=x/r.L; return (r.pi+(r.pj-r.pi)*t)*ul+(r.wi+(r.wj-r.wi)*t)*vl; });
      const le=item('endm',r.m.ld.e); if(le) W+=.5*((le.ma||0)*r.rotAt(0)+(le.mb||0)*r.rotAt(r.L)); } }
  const U=rows.reduce((s,o)=>s+o.UN+o.UM+o.UV,0)+spr.reduce((s,o)=>s+o.U,0);
  const ana=pt?(()=>{ const r=S.rm.get(pt.mid); return dir===2?r.rotAt(pt.a):r.defl(pt.a)[dir]; })():S.D[3*k+dir];
  return {rows,spr,pr,delta,analysis:ana,U,W,Su,thermal:rows.some(o=>memThermal(o.r).Tcg||memThermal(o.r).kap),settle:pr.length>0}; }
function toolUnitLoad(){ const S=ensureRes(); if(!S){ msgBox('Unit-Load Method\n\nThe model must be analyzed first (it is unstable or incomplete).'); return; }
  const used=M.nodes.filter(n=>S.used[S.idx.get(n.id)]), sel=ui.sel&&ui.sel.t==='n'&&ui.sel.ids.size?[...ui.sel.ids][0]:null, pre=sel??(used.find(n=>!n.sup)||used[0]).id;
  const body=`<div><label class="ck" style="display:inline-flex">At <select id="ulN"><optgroup label="Node">${used.map(n=>`<option value="${n.id}"${n.id===pre?' selected':''}>node ${n.id} (${fq('len',n.x)}, ${fq('len',n.y)})</option>`).join('')}</optgroup><optgroup label="Point on a member">${S.recs.map(r=>`<option value="m${r.m.id}">member ${r.m.id} (node ${r.m.i} → ${r.m.j})</option>`).join('')}</optgroup></select></label>
    <label class="ck" id="ulXw" style="display:inline-flex;margin-left:8px" hidden>x = <input id="ulX" style="width:64px;height:21px;text-align:right"> ${U('len')} from the start node</label>
    <label class="ck" style="display:inline-flex;margin-left:12px">Displacement <select id="ulD"><option value="1">Dy (vertical)</option><option value="0">Dx (horizontal)</option><option value="2">Rz (rotation)</option></select></label></div><div id="ulOut"></div>`;
  toolDlg('Unit-Load Method and Strain Energy',body,el=>{ const run=()=>{ const v=el.querySelector('#ulN').value, dir=+el.querySelector('#ulD').value, out=el.querySelector('#ulOut'), xw=el.querySelector('#ulXw');
      let pt=null, nid=+v; xw.hidden=!v.startsWith('m');
      if(v.startsWith('m')){ const r=S.rm.get(+v.slice(1)), xi=el.querySelector('#ulX'); if(!xi.value||xi.dataset.m!==v){ xi.value=fq('len',r.L/2); xi.dataset.m=v; } const a=fromD('len',pnum(xi.value)??0);
        if(!(a>1e-9*r.L&&a<r.L*(1-1e-9))){ out.innerHTML=`<p class="tnote">Type a position strictly between the member's ends (0 and ${fqu('len',r.L)}); at an end, pick the node.</p>`; return; } pt={mid:r.m.id,a}; nid=null; }
      const R=unitLoadCalc(S,nid,dir,pt), at=pt?`the point of member ${pt.mid} at x = ${fqu('len',pt.a)} (the virtual model splits the member there; its integrals run on 0…x and x…L)`:`node ${nid}`;
      if(R.err){ out.innerHTML=`<p class="tnote">The virtual system cannot be analyzed: ${esc(R.err)}</p>`; return; }
      const e4=v=>fmtNum(v,'e',4), unit=dir===2?'kN·m':'kN', dq=v=>dir===2?`${fmtNum(toD('rot',v),'e',4)} ${U('rot')}`:fqu('disp',v), rq=v=>dir===2?'rad':'m';
      const ref=Math.max(...R.rows.map(o=>Math.max(Math.abs(o.aN),Math.abs(o.aM),Math.abs(o.aV),Math.abs(o.aT))),Math.abs(R.delta),1e-300), z=v=>Math.abs(v)<1e-9*ref?0:v, hasV=R.rows.some(o=>o.GAs), hasT=R.rows.some(o=>o.aT);
      const ok=Math.abs(R.delta-R.analysis)<=1e-6*Math.max(Math.abs(R.analysis),ref);
      out.innerHTML=`<p style="margin:4px 0">Virtual system: a unit ${dir===2?'couple (1 kN·m, counterclockwise)':`force (1 kN, ${dir?'upward':'to the right'})`} at ${at}, alone on the same structure; n̄, m̄${hasV?', v̄':''} are its internal forces.</p>
        <div class="feq"><div>1·Δ = Σ∫N·n̄/EA dx + Σ∫M·m̄/EI dx${hasV?' + Σ∫V·v̄/GA<sub>s</sub> dx':''}${hasT?' + Σ∫(n̄·α·ΔT<sub>cg</sub> + m̄·κ<sub>T</sub>)dx':''}${R.spr.length?' + Σ F·F̄/k':''}${R.pr.length?' − Σ R̄·Δ<sub>s</sub>':''}</div></div>
        <table class="mt fbt"><tr><th>Member</th><th>∫N·n̄/EA</th><th>∫M·m̄/EI</th>${hasV?'<th>∫V·v̄/GAs</th>':''}${hasT?'<th>thermal</th>':''}<th>sum (${rq()})</th></tr>
        ${R.rows.map(o=>`<tr><td>${o.r.m.id}</td><td>${e4(z(o.aN))}</td><td>${e4(z(o.aM))}</td>${hasV?`<td>${e4(z(o.aV))}</td>`:''}${hasT?`<td>${e4(z(o.aT))}</td>`:''}<td>${e4(z(o.aN+o.aM+o.aV+o.aT))}</td></tr>`).join('')}
        ${R.spr.map(o=>`<tr><td>spring, node ${S.nodes[Math.floor(o.i/3)].id} ${'xyz'[o.i%3]}</td><td colspan="${2+(hasV?1:0)+(hasT?1:0)}">F·F̄/k = ${e4(o.F)}·${e4(o.Fu)}/${e4(o.k)}</td><td>${e4(z(o.term))}</td></tr>`).join('')}
        ${R.pr.map(o=>`<tr><td>support movement, node ${S.nodes[Math.floor(o.i/3)].id} ${'xyz'[o.i%3]}</td><td colspan="${2+(hasV?1:0)+(hasT?1:0)}">−R̄·Δs = −(${e4(o.Ru)})·(${e4(o.D)})</td><td>${e4(z(o.term))}</td></tr>`).join('')}</table>
        <p style="margin:4px 0">Δ = <b>${dq(R.delta)}</b>; from the stiffness solution: ${dq(R.analysis)} ${ok?'✓':''}</p>
        <p class="tnote">Integrals in kN and m (EI in kN·m², EA in kN), x along each member; N and M of the real loads, n̄ and m̄ of the unit ${dir===2?'couple':'load'}, all in the member's local axes. Castigliano's theorem gives the same sum: Δ = ∂U/∂P with ∂N/∂P = n̄ and ∂M/∂P = m̄.</p>
        <h5 class="fbh">Strain energy of the real loads</h5>
        <table class="mt fbt"><tr><th>Member</th><th>∫N²/2EA</th><th>∫M²/2EI</th>${hasV?'<th>∫V²/2GAs</th>':''}<th>U (kN·m)</th></tr>${R.rows.map(o=>{ const zu=v=>v<=1e-12*R.U?0:v; return `<tr><td>${o.r.m.id}</td><td>${e4(zu(o.UN))}</td><td>${e4(zu(o.UM))}</td>${hasV?`<td>${e4(zu(o.UV))}</td>`:''}<td>${e4(zu(o.UN+o.UM+o.UV))}</td></tr>`; }).join('')}${R.spr.length?`<tr><td>springs</td><td colspan="${2+(hasV?1:0)}">ΣF²/2k</td><td>${e4(R.spr.reduce((s,o)=>s+o.U,0))}</td></tr>`:''}</table>
        <p style="margin:4px 0">U = <b>${e4(R.U)} kN·m</b>; external work W = ½·ΣP·Δ (nodal loads, distributed loads ½∫q·v dx, end moments) = <b>${e4(R.W)} kN·m</b>${R.thermal||R.settle?` (U ≠ W here: ${[R.thermal?'thermal loads':'',R.settle?'support movements':''].filter(Boolean).join(' and ')} do work that is not in W)`:Math.abs(R.U-R.W)<=1e-6*Math.max(R.U,1e-300)?' ✓ U = W (Clapeyron)':''}.</p>`; };
    el.querySelector('#ulN').onchange=run; el.querySelector('#ulD').onchange=run; el.querySelector('#ulX').onchange=run; run(); }); }

/* ---- Force method (flexibility method). Redundants X are chosen among the support reactions, the bending moments at member ends (a hinge
   is inserted there) and, in trusses, the axial forces of members (the member is cut). Releasing them gives the statically determinate
   primary structure. With the primary under the loads (N₀, M₀, V₀) and under each unit redundant (n_i, m_i, v_i):
   δ_i0 = Σ∫(N₀n_i/EA + M₀m_i/EI + V₀v_i/GAs)dx + thermal + springs − ΣR̄_i·Δs,  f_ij = Σ∫(n_in_j/EA + m_im_j/EI + v_iv_j/GAs)dx + springs
   (+ L/EA of a cut member, + α·ΔT·L in its δ). Compatibility: Σ_j f_ij·X_j + δ_i0 = Δ_i (0, or the prescribed movement at a released
   support). Then N = N₀ + ΣX_j·n_j and M = M₀ + ΣX_j·m_j. The primary is analyzed by the same solver, which for a determinate structure is
   plain statics. ---- */
function fmCandidates(S){ const out=[], truss=!!M.opt.truss, deg=new Map(); M.members.forEach(m=>{ deg.set(m.i,(deg.get(m.i)||0)+1); deg.set(m.j,(deg.get(m.j)||0)+1); });
  for(const n of M.nodes){ const k=S.idx.get(n.id); if(k==null||!S.used[k]||!n.sup) continue; const sp=n.sup, full=sp.x===1&&sp.y===1&&sp.r===1, th=(full?0:sp.ang||0)*Math.PI/180, pr=th?'′':'';
    [['x',0],['y',1],['r',2]].forEach(([key,d])=>{ if(sp[key]!==1||(truss&&d===2)) return;
      out.push({t:'R',node:n.id,d,key,full,ax:d===2?null:d===0?[Math.cos(th),Math.sin(th)]:[-Math.sin(th),Math.cos(th)],lab:d===2?`support moment at node ${n.id}`:`reaction R${'xy'[d]}${pr} at node ${n.id}`,pri:(full?2:0)+(d===2?-1:0)}); }); }
  if(!truss) for(const m of M.members){ for(const [end,nid,rel] of [[0,m.i,m.hi],[1,m.j,m.hj]]){ const nd=nodeById(nid); if(rel||nd.hinge) continue; if((deg.get(nid)||0)<2&&!(nd.sup&&nd.sup.r===1)) continue;
      out.push({t:'Mend',mid:m.id,end,node:nid,lab:`moment M at member ${m.id}, node ${nid} end`,pri:3}); } }
  else for(const m of M.members) out.push({t:'Ncut',mid:m.id,lab:`axial force N of member ${m.id}`,pri:3});
  out.forEach((c,i)=>{ c.key2=`${c.t}:${c.node??''}:${c.d??''}:${c.mid??''}:${c.end??''}`; c.i=i; }); return out; }
function fmPrimary(cands,loads){ const c=JSON.parse(JSON.stringify(M));
  if(!loads){ c.nodes.forEach(n=>{ n.load=null; if(n.sup) n.sup.pr=false; }); c.members.forEach(m=>{ m.ld={u:null,l:null,t:null,e:null}; }); }
  for(const x of cands){ if(x.t==='R'){ const n=c.nodes.find(o=>o.id===x.node); if(x.full) n.sup.ang=0; n.sup[x.key]=0; }
    else if(x.t==='Mend'){ const m=c.members.find(o=>o.id===x.mid); if(x.end) m.hj=true; else m.hi=true; }
    else c.members=c.members.filter(o=>o.id!==x.mid); }
  return c; }
function fmUnitModel(cands,x){ const c=fmPrimary(cands,false), add=(nid,fx,fy,mz)=>{ const id='fm_'+nid; let it=c.lists.nodal.find(o=>o.id===id); const n=c.nodes.find(o=>o.id===nid);
    if(!it){ it={id,name:'1',fx:0,fy:0,mz:0}; c.lists.nodal.push(it); n.load=id; } it.fx+=fx; it.fy+=fy; it.mz+=mz; };
  if(x.t==='R'){ if(x.d===2) add(x.node,0,0,1); else add(x.node,x.ax[0],x.ax[1],0); }
  else if(x.t==='Mend'){ const m=c.members.find(o=>o.id===x.mid); c.lists.endm.push({id:'fm_e',name:'1',ma:x.end?0:1,mb:x.end?1:0}); m.ld.e='fm_e'; add(x.node,0,0,-1); }
  else { const m=M.members.find(o=>o.id===x.mid), a=nodeById(m.i), b=nodeById(m.j), L=Math.hypot(b.x-a.x,b.y-a.y), u=[(b.x-a.x)/L,(b.y-a.y)/L]; add(m.i,u[0],u[1],0); add(m.j,-u[0],-u[1],0); }
  return c; }
function forceMethod(S,X){ const cl=classify(M,S), g=cl.g; if(!(g>0)) return {g,msg:g===0?'The structure is statically determinate: it has no redundants.':'The structure is unstable.'};
  const P0=analyze(fmPrimary(X,true)); if(!P0.ok) return {g,err:`The primary structure is unstable (${P0.error}). Choose other redundants.`};
  const g2=classify(fmPrimary(X,true),P0).g; if(g2!==0) return {g,err:`The primary structure is still ${g2>0?`indeterminate (degree ${g2})`:'unstable'}: choose ${g} redundants that leave it stable.`};
  const units=X.map(x=>{ const Su=analyze(fmUnitModel(X,x)); if(!Su.ok) return null; let sc=1;
    if(x.t==='Mend'){ const r=Su.rm.get(x.mid); const v=r.val('M',x.end?r.L:0); sc=Math.abs(v)>1e-12?1/v:1; }
    return {S:Su,sc}; });
  if(units.some(u=>!u)) return {g,err:'A unit case of the primary structure cannot be analyzed.'};
  const n=X.length, f=[...Array(n)].map(()=>new Array(n).fill(0)), d0=new Array(n).fill(0), Dl=new Array(n).fill(0), parts=[...Array(n)].map(()=>({N:0,M:0,V:0,T:0,K:0,S:0,C:0}));
  const terms=(Sa,sa,Sb,sb,acc)=>{ let N=0,Mm=0,V=0; for(const r of Sa.recs){ const q=Sb.rm.get(r.m.id), L=r.L, GAs=r.phi>1e-12?12*r.EI/(r.phi*L*L):null;
      N+=gInt(L,x=>r.N(x)*q.N(x))/r.EA; Mm+=gInt(L,x=>r.Mf(x)*q.Mf(x))/r.EI; if(GAs) V+=gInt(L,x=>r.V(x)*q.V(x))/GAs; }
    let K=0; for(const [i,k] of P0.spr) if(k>0) K+=k*supAxesD(Sa,i)*supAxesD(Sb,i); return {N:N*sa*sb,M:Mm*sa*sb,V:V*sa*sb,K:K*sa*sb}; };
  for(let i=0;i<n;i++){ const ui=units[i];
    const t0=terms(P0,1,ui.S,ui.sc); let T=0; for(const r of P0.recs){ const th=memThermal(r), q=ui.S.rm.get(r.m.id); if(th.Tcg) T+=gInt(r.L,x=>q.N(x))*(r.mat.alpha||0)*th.Tcg*ui.sc; if(th.kap) T+=gInt(r.L,x=>q.Mf(x))*th.kap*ui.sc; }
    let Sm=0; for(let k=0;k<P0.nd;k++) if(P0.fixed[k]===1&&P0.pres[k]) Sm-=ui.S.R[k]*ui.sc*P0.pres[k];
    let C=0; const xi=X[i]; if(xi.t==='Ncut'){ const m=M.members.find(o=>o.id===xi.mid), r=S.rm.get(m.id), th=memThermal(r); C=(r.mat.alpha||0)*th.Tcg*r.L; }
    parts[i]={N:t0.N,M:t0.M,V:t0.V,K:t0.K,T,S:Sm,C}; d0[i]=t0.N+t0.M+t0.V+t0.K+T+Sm+C;
    if(xi.t==='R'){ const nd=nodeById(xi.node); if(nd.sup.pr){ const pv=[nd.sup.dx||0,nd.sup.dy||0,nd.sup.rz||0][xi.d]; Dl[i]=pv; } }
    for(let j=i;j<n;j++){ const t=terms(ui.S,ui.sc,units[j].S,units[j].sc); f[i][j]=f[j][i]=t.N+t.M+t.V+t.K; }
    if(xi.t==='Ncut'){ const r=S.rm.get(xi.mid); f[i][i]+=r.L/r.EA; } }
  const A=f.map((row,i)=>[...row,Dl[i]-d0[i]]); for(let i=0;i<n;i++){ let p=i; for(let r=i+1;r<n;r++) if(Math.abs(A[r][i])>Math.abs(A[p][i])) p=r; [A[i],A[p]]=[A[p],A[i]]; if(Math.abs(A[i][i])<1e-300) return {g,err:'The flexibility matrix is singular.'};
    for(let r=0;r<n;r++){ if(r===i) continue; const q=A[r][i]/A[i][i]; for(let c=i;c<=n;c++) A[r][c]-=q*A[i][c]; } }
  const Xv=A.map((r,i)=>r[n]/r[i]);
  const exact=X.map(x=>{ if(x.t==='R'){ const k=S.idx.get(x.node); return S.R[3*k+x.d]; } const r=S.rm.get(x.mid); return x.t==='Mend'?r.val('M',x.end?r.L:0):r.N(r.L/2); });
  const ends=S.recs.map(r=>{ const p=P0.rm.get(r.m.id), fin=x=>(p?p.val('M',x):0)+units.reduce((s,u,j)=>{ const q=u.S.rm.get(r.m.id); return s+(q?Xv[j]*u.sc*q.val('M',x):0); },0), finN=x=>(p?p.N(x):0)+units.reduce((s,u,j)=>{ const q=u.S.rm.get(r.m.id); return s+(q?Xv[j]*u.sc*q.N(x):0); },0)+X.reduce((s,x,j)=>s+(x.t==='Ncut'&&x.mid===r.m.id?Xv[j]:0),0);
    return {r,M0:fin(0),M1:fin(r.L),A0:r.val('M',0),A1:r.val('M',r.L),N:finN(r.L/2),AN:r.N(r.L/2)}; });
  return {g,f,d0,Dl,parts,X:Xv,exact,ends,P0,units}; }
function toolForceMethod(){ const S=ensureRes(); if(!S){ msgBox('Force Method\n\nThe model must be analyzed first (it is unstable or incomplete).'); return; }
  const cands=fmCandidates(S), cl=classify(M,S), g=cl.g; if(!(g>0)){ msgBox(`Force Method\n\n${cl.cls} (${cl.formula}). The force method needs a statically indeterminate structure.`); return; }
  /* automatic choice: greedy over the candidates in order of preference, keeping each release that leaves the primary stable */
  const auto=()=>{ const chosen=[]; for(const c of [...cands].sort((a,b)=>a.pri-b.pri||b.i-a.i)){ if(chosen.length>=g) break; const tr=[...chosen,c], P=analyze(fmPrimary(tr,true)); if(P.ok&&classify(fmPrimary(tr,true),P).g===g-tr.length) chosen.push(c); } return chosen; };
  let sel=ui.fmSel&&ui.fmSel.g===g?cands.filter(c=>ui.fmSel.keys.includes(c.key2)):auto(); if(sel.length!==g) sel=auto();
  const body=`<p style="margin:0">${cl.cls}: ${cl.formula}. Choose ${g} redundant${g>1?'s':''} X; releasing them must leave a stable, statically determinate primary structure.</p>
    <div id="fmC" style="display:flex;flex-wrap:wrap;gap:2px 14px;margin:4px 0">${cands.map(c=>`<label class="ck"><input type="checkbox" data-fm="${c.i}"${sel.includes(c)?' checked':''}> ${c.lab}</label>`).join('')}</div>
    <div class="btnrow" style="justify-content:flex-start"><button class="pb" data-fmauto>Automatic choice</button></div><div id="fmOut"></div>`;
  toolDlg('Force Method',body,el=>{ const run=()=>{ const X=cands.filter(c=>el.querySelector(`[data-fm="${c.i}"]`).checked); ui.fmSel={g,keys:X.map(c=>c.key2)}; const out=el.querySelector('#fmOut');
      if(X.length!==g){ out.innerHTML=`<p class="tnote">${X.length} chosen; choose exactly ${g}.</p>`; return; }
      const R=forceMethod(S,X); if(R.err||R.msg){ out.innerHTML=`<p class="tnote">${esc(R.err||R.msg)}</p>`; return; }
      const e4=v=>fmtNum(v,'e',4), sub=i=>String(i+1).split('').map(d=>'₀₁₂₃₄₅₆₇₈₉'[d]).join(''), un=x=>x.t==='R'?(x.d===2?'kN·m':'kN'):x.t==='Mend'?'kN·m':'kN';
      const hasV=S.recs.some(r=>r.phi>1e-12);
      const dRow=(i)=>{ const p=R.parts[i], bits=[['∫N₀n/EA',p.N],['∫M₀m/EI',p.M],['∫V₀v/GAs',p.V],['springs',p.K],['thermal',p.T],['−ΣR̄·Δs',p.S],['α·ΔT·L (cut member)',p.C]].filter(([,v])=>Math.abs(v)>1e-14); return bits.length===1?bits[0][0]:bits.map(([n,v])=>`${n} = ${e4(v)}`).join(' + ')||'0'; };
      const ref=Math.max(...R.exact.map(Math.abs),1e-12), ok=R.X.every((v,i)=>Math.abs(v-R.exact[i])<=1e-6*ref);
      out.innerHTML=`<h5 class="fbh">Primary structure and redundants</h5><div class="feq">${X.map((x,i)=>`<div>X${sub(i)} = ${x.lab} (${x.t==='R'?'removed support; a unit force/couple there':x.t==='Mend'?'a hinge inserted; a unit pair of moments':'member cut; a unit pair of forces'})</div>`).join('')}</div>
        <h5 class="fbh">Displacements of the primary structure under the loads (δ<sub>i0</sub>)</h5><div class="feq">${X.map((x,i)=>`<div>δ${sub(i)}₀ = ${dRow(i)} = <b>${e4(R.d0[i])}</b></div>`).join('')}</div>
        <h5 class="fbh">Flexibility coefficients f<sub>ij</sub> = Σ∫(n<sub>i</sub>n<sub>j</sub>/EA + m<sub>i</sub>m<sub>j</sub>/EI${hasV?' + v<sub>i</sub>v<sub>j</sub>/GAs':''})dx${R.P0.spr.some(([i,k])=>k>0)?' + springs':''}${X.some(x=>x.t==='Ncut')?' (+ L/EA of a cut member on the diagonal)':''}</h5>
        <table class="mt fbt"><tr><th></th>${X.map((x,j)=>`<th>X${sub(j)}</th>`).join('')}</tr>${R.f.map((row,i)=>`<tr><td>f${sub(i)}ⱼ</td>${row.map(v=>`<td>${e4(v)}</td>`).join('')}</tr>`).join('')}</table>
        <h5 class="fbh">Compatibility equations</h5><div class="feq">${X.map((x,i)=>`<div>${R.f[i].map((v,j)=>`${j?(v<0?' − ':' + '):(v<0?'−':'')}${e4(Math.abs(v))}·X${sub(j)}`).join('')} ${R.d0[i]<0?'−':'+'} ${e4(Math.abs(R.d0[i]))} = ${e4(R.Dl[i])}${R.Dl[i]?' (prescribed movement)':''}</div>`).join('')}</div>
        <table class="mt fbt"><tr><th>Redundant</th><th>force method</th><th>stiffness method</th></tr>${X.map((x,i)=>`<tr><td>X${sub(i)}: ${x.lab}</td><td><b>${fmtNum(R.X[i],'f',4)}</b> ${un(x)}</td><td>${fmtNum(R.exact[i],'f',4)} ${un(x)}</td></tr>`).join('')}</table>
        <p style="margin:4px 0">${ok?'The redundants equal the stiffness solution ✓':'The redundants differ from the stiffness solution.'}</p>
        <h5 class="fbh">Final internal forces: N = N₀ + ΣX<sub>j</sub>·n<sub>j</sub>, M = M₀ + ΣX<sub>j</sub>·m<sub>j</sub></h5>
        <table class="mt fbt"><tr><th>Member</th>${M.opt.truss?'<th>N</th><th>stiffness</th>':'<th>M at start</th><th>M at end</th><th>stiffness (start, end)</th>'}</tr>${R.ends.map(o=>M.opt.truss?`<tr><td>${o.r.m.id}</td><td>${fq('force',o.N)}</td><td>${fq('force',o.AN)}</td></tr>`:`<tr><td>${o.r.m.id}</td><td>${fq('moment',o.M0)}</td><td>${fq('moment',o.M1)}</td><td>${fq('moment',o.A0)}, ${fq('moment',o.A1)}</td></tr>`).join('')}</table>
        <p class="tnote">Integrals in kN and m (δ and f in m or rad per unit of X). A unit redundant is a force of 1 kN, a couple of 1 kN·m or a pair of them; X is the reaction on the structure along the support axis, the bending moment at the member end (Ftool's convention: lower fibers in tension) or the axial force (tension positive).</p>`; };
    el.addEventListener('change',e=>{ if(e.target.dataset.fm!=null) run(); });
    el.querySelector('[data-fmauto]').onclick=()=>{ const a=auto(); cands.forEach(c=>{ el.querySelector(`[data-fm="${c.i}"]`).checked=a.includes(c); }); run(); }; run(); }); }

/* ---- Strain gauges and rosettes: three gauges at angles θa, θb, θc from the x axis read ε(θ) = εx·cos²θ + εy·sin²θ + γxy·sinθ·cosθ;
   the three equations give εx, εy, γxy (rectangular 0/45/90: εx = εa, εy = εc, γxy = 2εb − εa − εc). Principal strains
   ε1,2 = (εx+εy)/2 ± √(((εx−εy)/2)² + (γxy/2)²), tan2θp = γxy/(εx − εy), γmax = ε1 − ε2 (in plane). Plane stress with E, ν:
   σ1 = E/(1−ν²)·(ε1 + ν·ε2), σ2 = E/(1−ν²)·(ε2 + ν·ε1), and ε_z = −ν/(1−ν)·(εx + εy). ---- */
function toolRosette(){ const ru=ui.rosette||(ui.rosette={type:'rect',th:[0,45,90],e:[60,135,264],E:200e6,nu:.3});
  const body=`<div class="tcols"><div class="tin">${ppSrcHTML(ppCut())}<p class="tnote" style="margin:2px 0">From the model: the readings the gauges would show at the picked point, from Hooke's law with the member's E and ν (σy = 0): εx = σx/E, εy = −ν·σx/E, γxy = τxy/G.</p>
    <div class="btnrow" style="justify-content:flex-start">${[['rect','Rectangular (0°, 45°, 90°)'],['delta','Delta (0°, 60°, 120°)'],['gen','Any angles']].map(([v,t])=>`<label class="ck"><input type="radio" name="rsT" value="${v}"${ru.type===v?' checked':''}> ${t}</label>`).join('')}</div>
    <div class="tg3">${['a','b','c'].map((g,i)=>TL.inp('t'+g,'θ'+g,fmtNum(ru.th[i],'f',1),'°',52)).join('')}</div>
    <div class="tg3">${['a','b','c'].map((g,i)=>TL.inp('e'+g,'ε'+g,fmtNum(ru.e[i],'f',1),'µε',60)).join('')}</div>
    <div class="tg3">${TL.inp('E','E',fmtNum(toD('E',ru.E),'f',0),U('E'),80)}${TL.inp('nu','ν',fmtNum(ru.nu,'f',2),'',44)}</div>
    <div id="rsOut" class="tout"></div><div class="btnrow" style="justify-content:flex-start"><button class="pb" data-rsmohr>Mohr's circle of these strains</button></div></div>
    <div><canvas id="rsCv" style="width:300px;height:300px;display:block"></canvas></div></div>`;
  toolDlg('Strain Rosette',body,el=>{ let cur=null; const run=()=>{ const type=el.querySelector('input[name="rsT"]:checked').value, fixed={rect:[0,45,90],delta:[0,60,120]}[type];
      ['ta','tb','tc'].forEach((k,i)=>{ const inp=el.querySelector(`[data-k="${k}"]`); inp.disabled=!!fixed; if(fixed) inp.value=fixed[i]; });
      const th=['ta','tb','tc'].map(k=>TL.read(el,k)*Math.PI/180), e=['ea','eb','ec'].map(k=>TL.read(el,k)), E=TL.read(el,'E','E'), nu=TL.read(el,'nu');
      Object.assign(ru,{type,th:th.map(t=>t*180/Math.PI),e,E,nu});
      const A=th.map(t=>[Math.cos(t)**2,Math.sin(t)**2,Math.sin(t)*Math.cos(t)]), det=(m)=>m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]), D=det(A);
      const out=el.querySelector('#rsOut'); if(Math.abs(D)<1e-9){ out.innerHTML='<p>These three angles do not determine the strain state (two gauges are parallel).</p>'; cur=null; return; }
      const sol=[0,1,2].map(c=>det(A.map((r,i)=>r.map((v,j)=>j===c?e[i]:v)))/D), [ex,ey,gxy]=sol;
      const C=(ex+ey)/2, R=Math.hypot((ex-ey)/2,gxy/2), e1=C+R, e2=C-R, thp=.5*Math.atan2(gxy,ex-ey), k=E/(1-nu*nu), s1=k*(e1+nu*e2)*1e-6, s2=k*(e2+nu*e1)*1e-6, ez=-nu/(1-nu)*(ex+ey);
      cur={ex,ey,gxy}; const f1=v=>fmtNum(v,'f',1), dg=v=>`${fmtNum(v*180/Math.PI,'f',2)}°`;
      out.innerHTML=`<div class="feq">${th.map((t,i)=>`<div>ε${'abc'[i]} = ${f1(e[i])} = εx·cos²(${dg(t)}) + εy·sin²(${dg(t)}) + γxy·sin(${dg(t)})·cos(${dg(t)})</div>`).join('')}
        <div>→ εx = <b>${f1(ex)} µε</b>, εy = <b>${f1(ey)} µε</b>, γxy = <b>${f1(gxy)} µrad</b>${type==='rect'?' (γxy = 2εb − εa − εc)':''}</div>
        <div>ε1,2 = (εx+εy)/2 ± √(((εx−εy)/2)² + (γxy/2)²) = ${f1(C)} ± ${f1(R)} → ε1 = <b>${f1(e1)} µε</b>, ε2 = <b>${f1(e2)} µε</b></div>
        <div>tan2θp = γxy/(εx − εy) → θp = <b>${dg(thp)}</b> (direction of ε1 from x); γmax (in plane) = ε1 − ε2 = <b>${f1(2*R)} µrad</b></div>
        <div>Plane stress: σ1 = E/(1−ν²)·(ε1 + ν·ε2) = <b>${fqu('stress',s1)}</b>, σ2 = E/(1−ν²)·(ε2 + ν·ε1) = <b>${fqu('stress',s2)}</b>; τmax = (σ1 − σ2)/2 = ${fqu('stress',(s1-s2)/2)}</div>
        <div>Out of plane: εz = −ν/(1−ν)·(εx + εy) = ${f1(ez)} µε</div></div>`;
      const [g,w,h]=TL.cv(el,'rsCv'), cx=w/2, cy=h/2+6, L=w*.36;
      g.strokeStyle='#999'; g.lineWidth=1; TL.arrow(g,cx-L-10,cy,cx+L+16,cy,'#777'); TL.arrow(g,cx,cy+L+10,cx,cy-L-16,'#777'); TL.txt(g,'x',cx+L+22,cy,'#555'); TL.txt(g,'y',cx,cy-L-22,'#555');
      th.forEach((t,i)=>{ const c=Math.cos(t), s=Math.sin(t), x0=cx+c*L*.35, y0=cy-s*L*.35, x1=cx+c*L, y1=cy-s*L; g.strokeStyle='#0000C0'; g.lineWidth=7; g.beginPath(); g.moveTo(x0,y0); g.lineTo(x1,y1); g.stroke();
        g.strokeStyle='#fff'; g.lineWidth=1; for(let q=0;q<5;q++){ const f=.4+q*.13, px=cx+c*L*f, py=cy-s*L*f; g.beginPath(); g.moveTo(px-s*3,py-c*3); g.lineTo(px+s*3,py+c*3); g.stroke(); }
        TL.txt(g,'abc'[i],cx+c*(L+12),cy-s*(L+12),'#0000C0','center','middle','bold 12px Arial'); });
      const c=Math.cos(thp), s=Math.sin(thp); g.setLineDash([5,3]); g.strokeStyle='#D00000'; g.lineWidth=1.5; g.beginPath(); g.moveTo(cx-c*L*1.1,cy+s*L*1.1); g.lineTo(cx+c*L*1.1,cy-s*L*1.1); g.stroke(); g.setLineDash([]); TL.txt(g,'ε1',cx+c*L*1.1+8,cy-s*L*1.1-8,'#D00000');
      TL.txt(g,'Gauges (blue) and the ε1 direction (red)',w/2,10,'#555'); };
    let rpt=null; const rfill=()=>{ if(!rpt) return; const mt=rpt.mat||{E:2e8,nu:.3}, E=mt.E, nu=mt.nu??.3, G=E/(2*(1+nu)), type=el.querySelector('input[name="rsT"]:checked').value, fixed={rect:[0,45,90],delta:[0,60,120]}[type];
      const ex=rpt.sx/E, ey=-nu*rpt.sx/E, g=rpt.txy/G; ['a','b','c'].forEach((k,i)=>{ const t=(fixed?fixed[i]:TL.read(el,'t'+k))*Math.PI/180; ppVal(el,'e'+k,1e6*(ex*Math.cos(t)**2+ey*Math.sin(t)**2+g*Math.sin(t)*Math.cos(t)),2); });
      ppVal(el,'E',toD('E',E),0); ppVal(el,'nu',nu,2); };
    el.addEventListener('input',e=>{ if(rpt&&(/^t[abc]$/.test(e.target.dataset.k||'')||e.target.name==='rsT')) rfill(); },true);
    ppSource(el,{},pt=>{ rpt=pt; rfill(); ppLock(el,['ea','eb','ec','E','nu'],true); run(); },()=>{ rpt=null; ppLock(el,['ea','eb','ec','E','nu'],false); run(); });
    el.addEventListener('input',run); el.addEventListener('change',run);
    el.querySelector('[data-rsmohr]').onclick=()=>{ if(!cur) return; const c=cur; closeDlg(); toolMohr({strain:true,ex:c.ex,ey:c.ey,gxy:c.gxy,th:30}); }; run(); }); }

/* ---- Shear center of a thin-walled section, open or with closed cells. Walls are straight mid-line segments "y1 z1 y2 z2 t". Closed cells
   (session 8): one wall of each is cut, and a constant circulating flow per cell comes from no twist, ∮q/t ds = 0 (see shearFlow).
   Thin-wall properties: A = Σt·L, Iy = Σt·L·(z1² + z1z2 + z2²)/3, Iz likewise with y, Iyz = Σt·L·(2y1z1 + y1z2 + y2z1 + 2y2z2)/6 (about the centroid).
   Shear flow from the free ends inward: q(s) = q₀ − a·∫z·t ds − b·∫y·t ds, a = (Vz·Iz − Vy·Iyz)/D, b = (Vy·Iy − Vz·Iyz)/D, D = Iy·Iz − Iyz²,
   with q₀ the flow arriving from the walls already done (continuity at junctions). The resultant of q equals (Vy, Vz); its moment about
   the centroid, Mx = Σ(y·Fz − z·Fy), places the line of action: for Vz = 1, y_sc = Mx; for Vy = 1, z_sc = −Mx. ---- */
const SC_PRE={channel:['Channel 200 × 80 × 10','80 100 0 100 10\n0 100 0 -100 10\n0 -100 80 -100 10'],I:['I 200 × 100 × 10','-50 100 50 100 10\n0 100 0 -100 8\n-50 -100 50 -100 10'],
  angle:['Angle 150 × 100 × 10','0 150 0 0 10\n0 0 100 0 10'],Z:['Z 200 × 80 × 10','-80 -100 0 -100 10\n0 -100 0 100 10\n0 100 80 100 10'],
  hat:['Hat 100 × 120 × 6','-100 0 -60 0 6\n-60 0 -60 100 6\n-60 100 60 100 6\n60 100 60 0 6\n60 0 100 0 6'],
  box:['Box 100 × 200, webs 6 and 12 (closed)','0 100 100 100 4\n100 100 100 -100 12\n100 -100 0 -100 4\n0 -100 0 100 6'],
  cell2:['Two cells 200 × 200 (closed)','0 100 100 100 4\n100 100 200 100 4\n200 100 200 -100 6\n200 -100 100 -100 4\n100 -100 0 -100 4\n0 -100 0 100 6\n100 100 100 -100 6']};
function thinWall(txt){ const segs=txt.split(/\n/).map(l=>l.trim().split(/[\s;,]+/).map(pnum)).filter(a=>a.length>=5&&a.every(v=>v!=null)&&a[4]>0).map(([y1,z1,y2,z2,t])=>({p:[y1,z1],q:[y2,z2],t})).filter(s=>Math.hypot(s.q[0]-s.p[0],s.q[1]-s.p[1])>0);
  if(!segs.length) return {err:'Enter at least one wall: y1 z1 y2 z2 t.'};
  /* split a wall where another wall ends on it (a T junction, e.g. the web of an I on its flange) */
  for(let pass=0;pass<100;pass++){ let split=false; const ends=segs.flatMap(s=>[s.p,s.q]);
    for(let i=0;i<segs.length&&!split;i++){ const s=segs[i], L=Math.hypot(s.q[0]-s.p[0],s.q[1]-s.p[1]), u=[(s.q[0]-s.p[0])/L,(s.q[1]-s.p[1])/L];
      for(const e of ends){ const d=[e[0]-s.p[0],e[1]-s.p[1]], t=d[0]*u[0]+d[1]*u[1], off=Math.abs(d[0]*u[1]-d[1]*u[0]); if(off<1e-6*L&&t>1e-6*L&&t<L*(1-1e-6)){ segs.splice(i,1,{p:s.p,q:[...e],t:s.t},{p:[...e],q:s.q,t:s.t}); split=true; break; } } }
    if(!split) break; }
  const pts=[], id=pt=>{ let k=pts.findIndex(o=>Math.hypot(o[0]-pt[0],o[1]-pt[1])<1e-6*(1+Math.abs(pt[0])+Math.abs(pt[1]))); if(k<0){ pts.push(pt); k=pts.length-1; } return k; };
  segs.forEach(s=>{ s.a=id(s.p); s.b=id(s.q); }); if(segs.length>pts.length-1+12) return {err:'More than 12 closed cells.'};
  const adj=pts.map(()=>[]); segs.forEach((s,i)=>{ adj[s.a].push(i); adj[s.b].push(i); });
  const seen=new Set([0]), stack=[0]; while(stack.length){ const v=stack.pop(); for(const i of adj[v]){ const o=segs[i].a===v?segs[i].b:segs[i].a; if(!seen.has(o)){ seen.add(o); stack.push(o); } } } if(seen.size!==pts.length) return {err:'The walls are not all connected.'};
  let A=0,Sy=0,Sz=0; segs.forEach(s=>{ s.L=Math.hypot(s.q[0]-s.p[0],s.q[1]-s.p[1]); A+=s.t*s.L; Sy+=s.t*s.L*(s.p[0]+s.q[0])/2; Sz+=s.t*s.L*(s.p[1]+s.q[1])/2; });
  const yc=Sy/A, zc=Sz/A; let Iy=0,Iz=0,Iyz=0; segs.forEach(s=>{ const [y1,z1]=[s.p[0]-yc,s.p[1]-zc], [y2,z2]=[s.q[0]-yc,s.q[1]-zc]; s.P=[y1,z1]; s.Q=[y2,z2];
    Iy+=s.t*s.L*(z1*z1+z1*z2+z2*z2)/3; Iz+=s.t*s.L*(y1*y1+y1*y2+y2*y2)/3; Iyz+=s.t*s.L*(2*y1*z1+y1*z2+y2*z1+2*y2*z2)/6; });
  /* order: root = the point with most walls; each wall runs from its far (child) end toward the root */
  let root=0; adj.forEach((l,k)=>{ if(l.length>adj[root].length) root=k; }); const order=[], par=new Map(), vis=new Set([root]);
  const pw=new Map(), dfs=v=>{ for(const i of adj[v]){ const o=segs[i].a===v?segs[i].b:segs[i].a; if(vis.has(o)) continue; vis.add(o); pw.set(o,i); dfs(o); segs[i].from=o; segs[i].to=v; order.push(i); } }; dfs(root);
  /* closed cells: each wall left out of the tree closes one. It is cut at its end b (flow 0 there) and integrated b → a, before the tree;
     its cell is the wall plus the tree path a → common ancestor → b, with sign +1 where the path runs along a wall's integration direction */
  const up=v=>{ const l=[v]; while(pw.has(v)){ const i=pw.get(v); v=segs[i].to; l.push(v); } return l; }, cells=[];
  segs.forEach((s,i)=>{ if(s.from!=null) return; s.from=s.b; s.to=s.a; s.cut=true; order.unshift(i);
    const A1=up(s.a), B1=up(s.b), lca=A1.find(v=>B1.includes(v)), sg=new Map([[i,1]]);
    for(let v=s.a;v!==lca;v=segs[pw.get(v)].to) sg.set(pw.get(v),1); for(let v=s.b;v!==lca;v=segs[pw.get(v)].to) sg.set(pw.get(v),-1);
    cells.push(sg); });
  return {segs,pts,A,yc,zc,Iy,Iz,Iyz,order,root,cells}; }
function shearFlow(T,Vy,Vz){ const {segs,order,Iy,Iz,Iyz}=T, D=Iy*Iz-Iyz*Iyz, a=(Vz*Iz-Vy*Iyz)/D, b=(Vy*Iy-Vz*Iyz)/D, inflow=new Map(); let Fy=0,Fz=0,Mx=0; const res=[];
  for(const i of order){ const s=segs[i], fwd=s.from===s.a, P=fwd?s.P:s.Q, Q=fwd?s.Q:s.P, L=s.L, t=s.t, dy=(Q[0]-P[0])/L, dz=(Q[1]-P[1])/L, q0=s.cut?0:inflow.get(s.from)||0;
    const q=x=>q0-a*t*(P[1]*x+dz*x*x/2)-b*t*(P[0]*x+dy*x*x/2), F=q0*L-a*t*(P[1]*L*L/2+dz*L**3/6)-b*t*(P[0]*L*L/2+dy*L**3/6);
    Fy+=F*dy; Fz+=F*dz; Mx+=(P[0]*dz-P[1]*dy)*F; inflow.set(s.to,(inflow.get(s.to)||0)+q(L)); res.push({i,P,Q,dy,dz,q,F,L,t}); }
  /* closed cells: circulating flows qc from no twist, ∮q/t ds = 0 in each cell (G constant): Σ_j f_ij·qc_j = −g_i,
     f_ij = Σ σ_i·σ_j·L/t, g_i = Σ σ_i·∫q_open ds/t; then q = q_open + Σ qc_j·σ_j on every wall */
  const C=T.cells||[], qc=[]; if(C.length){ const byI=new Map(res.map(r=>[r.i,r])), n=C.length, Fm=[], g=[];
    for(let a=0;a<n;a++){ Fm.push([]); g.push(0); for(const [w,sa] of C[a]){ const r=byI.get(w); g[a]+=sa*r.F/r.t; } for(let b=0;b<n;b++){ let f=0; for(const [w,sa] of C[a]){ const sb=C[b].get(w); if(sb) f+=sa*sb*byI.get(w).L/byI.get(w).t; } Fm[a].push(f); } }
    const x=gaussSolve(Fm,g.map(v=>-v)); if(x) x.forEach(v=>qc.push(v));
    for(const r of res){ let c=0; C.forEach((sg,j)=>{ const sj=sg.get(r.i); if(sj) c+=qc[j]*sj; }); if(!c) continue; const q0=r.q; r.q=s=>q0(s)+c; r.F+=c*r.L; r.qc=c;
      Fy+=c*r.L*r.dy; Fz+=c*r.L*r.dz; Mx+=(r.P[0]*r.dz-r.P[1]*r.dy)*c*r.L; } }
  return {res,Fy,Fz,Mx,qc,rootQ:inflow.get(T.root)||0}; }
function gaussSolve(A,b){ const n=A.length, a=A.map((r,i)=>[...r,b[i]]); for(let c=0;c<n;c++){ let p=c; for(let r=c+1;r<n;r++) if(Math.abs(a[r][c])>Math.abs(a[p][c])) p=r; if(Math.abs(a[p][c])<1e-300) return null; [a[c],a[p]]=[a[p],a[c]];
    for(let r=0;r<n;r++) if(r!==c){ const f=a[r][c]/a[c][c]; for(let k=c;k<=n;k++) a[r][k]-=f*a[c][k]; } } return a.map((r,i)=>r[n]/r[i]); }
function toolShearCenter(){ const su='mm'; const st=ui.scTxt||(ui.scTxt={pre:'channel',txt:SC_PRE.channel[1]});
  const body=`<div class="tcols"><div class="tin"><label class="ck">Preset <select id="scP">${Object.entries(SC_PRE).map(([k,v])=>`<option value="${k}"${st.pre===k?' selected':''}>${v[0]}</option>`).join('')}<option value="own"${st.pre==='own'?' selected':''}>Own walls</option></select></label>
    <p class="tnote" style="margin:4px 0 2px">Walls along the mid-line: y1 z1 y2 z2 t, one per line, in mm (any length unit works: the results come out in the same unit); z up, y to the right. Open sections, or closed cells (walls forming loops; any number of cells).</p><textarea id="scW" style="width:100%;height:96px;font:12px Consolas,monospace">${st.txt}</textarea>
    <div id="scOut" class="tout"></div></div><div><canvas id="scCv" style="width:380px;height:360px;display:block"></canvas></div></div>`;
  toolDlg('Shear Center (thin-walled sections)',body,el=>{ const run=()=>{ const out=el.querySelector('#scOut'), T=thinWall(el.querySelector('#scW').value);
      st.txt=el.querySelector('#scW').value; if(T.err){ out.innerHTML=`<p>${T.err}</p>`; return; }
      const Z=shearFlow(T,0,1), Y=shearFlow(T,1,0), ysc=Z.Mx/Z.Fz, zsc=-Y.Mx/Y.Fy, ln=v=>`${fmtNum(v,'f',2)} ${su}`, fI=v=>`${fmtNum(v,'e',4)} ${su}⁴`;
      const sym=Math.abs(T.Iyz)<1e-9*Math.max(T.Iy,T.Iz);
      out.innerHTML=`<div class="feq"><div>A = Σt·L = ${fmtNum(T.A,'f',1)} ${su}²; centroid (${ln(T.yc)}, ${ln(T.zc)})</div><div>I<sub>y</sub> = ${fI(T.Iy)}, I<sub>z</sub> = ${fI(T.Iz)}, I<sub>yz</sub> = ${fI(T.Iyz)} (thin-wall: the walls' own bending about their mid-line is left out)</div>
        <div>For V<sub>z</sub> = 1 kN: q(s) = q₀ − (V<sub>z</sub>I<sub>z</sub>/D)·∫z·t ds + (V<sub>z</sub>I<sub>yz</sub>/D)·∫y·t ds; ΣF<sub>z</sub> = ${fmtNum(Z.Fz,'f',6)}, ΣF<sub>y</sub> = ${fmtNum(Z.Fy,'e',2)}; M<sub>x</sub> about the centroid = ${fmtNum(Z.Mx,'f',3)} kN·${su} → <b>y<sub>sc</sub> = ${ln(ysc)}</b> from the centroid</div>
        ${Z.qc&&Z.qc.length?`<div>Closed cell${Z.qc.length>1?'s':''}: one wall of each cut, then a constant circulating flow per cell from no twist, ∮q/t ds = 0 (G constant): for V<sub>z</sub> = 1 kN q<sub>c</sub> = ${Z.qc.map(v=>fmtNum(v,'e',4)).join(', ')} kN/${su}, for V<sub>y</sub> = 1 kN ${Y.qc.map(v=>fmtNum(v,'e',4)).join(', ')} kN/${su} (positive along the cut wall from its second point to its first).</div>`:''}
        <div>For V<sub>y</sub> = 1 kN: ΣF<sub>y</sub> = ${fmtNum(Y.Fy,'f',6)}; M<sub>x</sub> = ${fmtNum(Y.Mx,'f',3)} kN·${su} → <b>z<sub>sc</sub> = ${ln(zsc)}</b> from the centroid</div>
        <div>Shear center at (<b>${ln(T.yc+ysc)}</b>, <b>${ln(T.zc+zsc)}</b>) in the input coordinates${sym?'':'; the axes are not principal, so the I<sub>yz</sub> terms are kept'}.</div>
        <div>Largest shear flow for V<sub>z</sub> = 1 kN: ${fmtNum(Math.max(...Z.res.flatMap(r=>[0,.25,.5,.75,1].map(k=>Math.abs(r.q(r.L*k))))),'e',4)} kN/${su}; τ = q/t.</div></div>
        <p class="tnote">A transverse load through the shear center bends the section without twisting it. ${T.segs.length===3&&Math.abs(T.segs[0].L-T.segs[2].L)<1e-9&&st.pre==='channel'?`Check, channel with flanges b and web h of equal thickness: e = 3b²/(h + 6b) from the web.`:''}</p>`;
      const [g,w,h]=TL.cv(el,'scCv'); let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity; T.pts.forEach(([y,z])=>{ x0=Math.min(x0,y); x1=Math.max(x1,y); y0=Math.min(y0,z); y1=Math.max(y1,z); });
      const ext=Math.max(x1-x0,y1-y0,1e-9), k=(Math.min(w,h)-90)/ext, cy0=(x0+x1)/2, cz0=(y0+y1)/2, X=y=>w/2+(y-cy0)*k, Yp=z=>h/2+6-(z-cz0)*k;
      const qm=Math.max(...Z.res.flatMap(r=>[0,.5,1].map(t=>Math.abs(r.q(r.L*t)))),1e-30), qs=ext*.18*k/qm;
      Z.res.forEach(r=>{ const nrm=[-r.dz,r.dy], n=24; g.fillStyle='rgba(208,0,0,.15)'; g.strokeStyle='#D00000'; g.lineWidth=1; g.beginPath();
        for(let j=0;j<=n;j++){ const s=r.L*j/n, y=T.yc+r.P[0]+r.dy*s, z=T.zc+r.P[1]+r.dz*s, o=r.q(s)*qs; const px=X(y)+nrm[0]*o, py=Yp(z)-nrm[1]*o; j?g.lineTo(px,py):g.moveTo(px,py); }
        g.lineTo(X(T.yc+r.Q[0]),Yp(T.zc+r.Q[1])); g.lineTo(X(T.yc+r.P[0]),Yp(T.zc+r.P[1])); g.closePath(); g.fill(); g.stroke(); });
      T.segs.forEach(s=>{ g.strokeStyle='#0000FF'; g.lineWidth=Math.max(1.5,s.t*k); g.lineCap='butt'; g.beginPath(); g.moveTo(X(s.p[0]),Yp(s.p[1])); g.lineTo(X(s.q[0]),Yp(s.q[1])); g.stroke(); });
      g.strokeStyle='#000'; g.lineWidth=1; const cx=X(T.yc), cz=Yp(T.zc); g.beginPath(); g.moveTo(cx-6,cz); g.lineTo(cx+6,cz); g.moveTo(cx,cz-6); g.lineTo(cx,cz+6); g.stroke(); TL.txt(g,'C',cx+9,cz-8,'#000','left');
      const sx=X(T.yc+ysc), sz=Yp(T.zc+zsc); g.fillStyle='#D00000'; g.beginPath(); g.arc(sx,sz,4.5,0,7); g.fill(); TL.txt(g,'SC',sx+8,sz+10,'#D00000','left');
      TL.txt(g,'Walls (blue), shear flow for Vz (red), C centroid, SC shear center',6,10,'#555','left','middle','10px Arial'); };
    el.querySelector('#scP').onchange=()=>{ const v=el.querySelector('#scP').value; st.pre=v; if(SC_PRE[v]) el.querySelector('#scW').value=SC_PRE[v][1]; run(); };
    el.querySelector('#scW').oninput=()=>{ el.querySelector('#scP').value='own'; st.pre='own'; run(); }; run(); }); }

/* ---- Pressure vessels. Thin wall (r/t ≥ 10): cylinder σ1 = p·r/t (hoop), σ2 = p·r/(2t) (axial, closed ends); sphere σ = p·r/(2t); r is the
   inner radius as in Hibbeler. Thick wall (Lamé), inner radius a, outer b, pressures pi, po: σθ,r(r) = (pi·a² − po·b²)/(b² − a²) ± (pi − po)·a²·b²/((b² − a²)·r²),
   σx (closed ends) = (pi·a² − po·b²)/(b² − a²). Strains with E, ν: εθ = (σθ − ν(σr + σx))/E, change of the inner diameter Δd = 2a·εθ(a). ---- */
function toolVessel(){ const su=U('stress'), lu=U('sec'), st=ui.pvSt||(ui.pvSt={shape:'cyl',a:.5,t:.01,pi:2000,po:0,E:200e6,nu:.3});
  const body=`<div class="tcols"><div class="tin"><div class="btnrow" style="justify-content:flex-start"><label class="ck"><input type="radio" name="pvS" value="cyl"${st.shape==='cyl'?' checked':''}> Cylinder (closed ends)</label><label class="ck"><input type="radio" name="pvS" value="sph"${st.shape==='sph'?' checked':''}> Sphere</label></div>
    <div class="tg3">${TL.inp('a','r (inner)',fmtNum(toD('sec',st.a),'f',1),lu,70)}${TL.inp('t','t',fmtNum(toD('sec',st.t),'f',2),lu,60)}${TL.inp('pi','p (inside)',fmtNum(toD('stress',st.pi),'f',3),su,66)}${TL.inp('po','p (outside)',fmtNum(toD('stress',st.po),'f',3),su,66)}</div>
    <div class="tg3">${TL.inp('E','E',fmtNum(toD('E',st.E),'f',0),U('E'),80)}${TL.inp('nu','ν',fmtNum(st.nu,'f',2),'',44)}</div><div id="pvOut" class="tout"></div></div>
    <div><canvas id="pvCv" style="width:360px;height:300px;display:block"></canvas></div></div>`;
  toolDlg('Pressure Vessels',body,el=>{ const run=()=>{ const sh=el.querySelector('input[name="pvS"]:checked').value, a=TL.read(el,'a','sec'), t=TL.read(el,'t','sec'), pi=TL.read(el,'pi','stress'), po=TL.read(el,'po','stress'), E=TL.read(el,'E','E'), nu=TL.read(el,'nu'), b=a+t, out=el.querySelector('#pvOut');
      Object.assign(st,{shape:sh,a,t,pi,po,E,nu}); if(!(a>0&&t>0)){ out.innerHTML='<p>Enter r and t.</p>'; return; }
      const p=pi-po, s=v=>fqu('stress',v), thin=a/t>=10, vm=(x,y,z)=>Math.sqrt(((x-y)**2+(y-z)**2+(z-x)**2)/2);
      let lame, h;
      if(sh==='cyl'){ const s1=p*a/t, s2=p*a/(2*t), A=(pi*a*a-po*b*b)/(b*b-a*a), B=(pi-po)*a*a*b*b/(b*b-a*a), sth=r=>A+B/(r*r), srr=r=>A-B/(r*r), sx=A;
        const eth=(sth(a)-nu*(srr(a)+sx))/E; lame={sth,srr,sx,A,B};
        h=`<div class="feq"><div><b>Thin wall</b> (r/t = ${fmtNum(a/t,'f',1)}${thin?' ≥ 10':' &lt; 10: use the thick-wall values'}): hoop σ<sub>1</sub> = p·r/t = ${s(p)}·${fqu('sec',a)}/${fqu('sec',t)} = <b>${s(s1)}</b>; axial σ<sub>2</sub> = p·r/(2t) = <b>${s(s2)}</b>; radial from −p to 0</div>
          <div>τ<sub>max</sub> in plane = (σ<sub>1</sub> − σ<sub>2</sub>)/2 = ${s((s1-s2)/2)}; absolute (with σ<sub>r</sub> ≈ 0) = σ<sub>1</sub>/2 = ${s(s1/2)}; von Mises ≈ ${s(vm(s1,s2,0))}</div>
          <div><b>Thick wall</b> (Lamé, a = ${fqu('sec',a)}, b = a + t = ${fqu('sec',b)}): σ<sub>θ,r</sub>(r) = A ± B/r², A = (p<sub>i</sub>a² − p<sub>o</sub>b²)/(b² − a²) = ${s(A)}, B = (p<sub>i</sub> − p<sub>o</sub>)·a²b²/(b² − a²)</div>
          <div>inner surface: σ<sub>θ</sub> = <b>${s(sth(a))}</b>, σ<sub>r</sub> = ${s(srr(a))}, σ<sub>x</sub> = ${s(sx)}, von Mises ${s(vm(sth(a),srr(a),sx))}; outer surface: σ<sub>θ</sub> = ${s(sth(b))}, σ<sub>r</sub> = ${s(srr(b))}</div>
          <div>Hoop strain at the inner surface ε<sub>θ</sub> = (σ<sub>θ</sub> − ν(σ<sub>r</sub> + σ<sub>x</sub>))/E = ${fmtNum(eth*1e6,'f',1)} µε → the inner diameter grows by Δd = 2a·ε<sub>θ</sub> = <b>${fqu('disp',2*a*eth)}</b></div></div>`; }
      else { const s1=p*a/(2*t), A=(pi*a**3-po*b**3)/(b**3-a**3), B=(pi-po)*a**3*b**3/(b**3-a**3), sth=r=>A+B/(2*r**3), srr=r=>A-B/r**3; lame={sth,srr,sx:null,A,B};
        const eth=(sth(a)-nu*(sth(a)+srr(a)))/E;
        h=`<div class="feq"><div><b>Thin wall</b> (r/t = ${fmtNum(a/t,'f',1)}${thin?' ≥ 10':' &lt; 10: use the thick-wall values'}): σ<sub>1</sub> = σ<sub>2</sub> = p·r/(2t) = ${s(p)}·${fqu('sec',a)}/(2·${fqu('sec',t)}) = <b>${s(s1)}</b></div>
          <div>τ<sub>max</sub> in plane = 0; absolute (with σ<sub>r</sub> ≈ 0) = σ<sub>1</sub>/2 = ${s(s1/2)}</div>
          <div><b>Thick wall</b> (Lamé for a sphere): σ<sub>θ</sub>(r) = A + B/(2r³), σ<sub>r</sub>(r) = A − B/r³; inner surface σ<sub>θ</sub> = <b>${s(sth(a))}</b>, σ<sub>r</sub> = ${s(srr(a))}; outer σ<sub>θ</sub> = ${s(sth(b))}</div>
          <div>Strain at the inner surface ε<sub>θ</sub> = (σ<sub>θ</sub> − ν(σ<sub>θ</sub> + σ<sub>r</sub>))/E = ${fmtNum(eth*1e6,'f',1)} µε → Δd = 2a·ε<sub>θ</sub> = <b>${fqu('disp',2*a*eth)}</b></div></div>`; }
      out.innerHTML=h+`<p class="tnote">Tension positive. Thin-wall formulas use the inner radius; the thick-wall (Lamé) solution is exact for an elastic cylinder or sphere, and both agree when r/t is large.</p>`;
      const [g,w,hh]=TL.cv(el,'pvCv'), n=60, rs=[...Array(n+1)].map((_,k)=>a+t*k/n), vals=rs.flatMap(r=>[lame.sth(r),lame.srr(r)]), mx=Math.max(...vals.map(Math.abs),1e-30), X=r=>40+(r-a)/t*(w-70), Y=v=>hh/2-v/mx*(hh/2-30);
      g.strokeStyle='#999'; g.beginPath(); g.moveTo(X(a),Y(0)); g.lineTo(X(b),Y(0)); g.stroke(); g.strokeStyle='#ccc'; g.beginPath(); g.moveTo(X(a),20); g.lineTo(X(a),hh-20); g.moveTo(X(b),20); g.lineTo(X(b),hh-20); g.stroke();
      for(const [f,col,lab] of [[lame.sth,'#C00000','σθ'],[lame.srr,'#0000C0','σr']]){ g.strokeStyle=col; g.lineWidth=1.8; g.beginPath(); rs.forEach((r,k)=>k?g.lineTo(X(r),Y(f(r))):g.moveTo(X(r),Y(f(r)))); g.stroke(); TL.txt(g,`${lab} ${fq('stress',f(a))} → ${fq('stress',f(b))}`,X(a)+4,Y(f(a))+(f(a)>=0?12:-10),col,'left'); }
      TL.txt(g,'inner',X(a),hh-10,'#555'); TL.txt(g,'outer',X(b),hh-10,'#555'); TL.txt(g,`Through the wall (Lamé), ${su}`,w/2,10,'#555'); };
    el.addEventListener('input',run); el.addEventListener('change',run); run(); }); }

/* ---- Curved beams (Winkler): neutral surface radius R = A/∫dA/r, eccentricity e = r̄ − R, σ(r) = N/A + M·(R − r)/(A·e·r). M > 0 straightens
   the beam (tension at the inner fibers). ∫dA/r: rectangle b·ln(ro/ri); circle 2π(r̄ − √(r̄² − c²)); trapezoid (widths bi at ri, bo at ro)
   [(bi·ro − bo·ri)/h]·ln(ro/ri) − (bi − bo); T-section as two rectangles. Compared with the straight-beam formula σ = N/A + M·y/I. ---- */
function toolCurved(){ const lu=U('sec'), st=ui.cbSt||(ui.cbSt={sh:'rect',ri:.2,h:.1,b:.05,bo:.02,tf:.02,tw:.02,M:10,N:0});
  const body=`<div class="tcols"><div class="tin"><label class="ck">Section <select id="cbS">${[['rect','Rectangle'],['circ','Circle (diameter h)'],['trap','Trapezoid (b at the inner side, bo at the outer)'],['T','T (flange b × tf at the inner side, web tw)']].map(([v,t])=>`<option value="${v}"${st.sh===v?' selected':''}>${t}</option>`).join('')}</select></label>
    <div class="tg3">${TL.inp('ri','ri',fmtNum(toD('sec',st.ri),'f',1),lu,64)}${TL.inp('h','h',fmtNum(toD('sec',st.h),'f',1),lu,60)}${TL.inp('b','b',fmtNum(toD('sec',st.b),'f',1),lu,60)}${TL.inp('bo','bo',fmtNum(toD('sec',st.bo),'f',1),lu,60)}${TL.inp('tf','tf',fmtNum(toD('sec',st.tf),'f',1),lu,60)}${TL.inp('tw','tw',fmtNum(toD('sec',st.tw),'f',1),lu,60)}</div>
    <div class="tg3">${TL.inp('M','M',fmtNum(toD('moment',st.M),'f',3),U('moment'),66)}${TL.inp('N','N',fmtNum(toD('force',st.N),'f',2),U('force'),66)}</div><div id="cbOut" class="tout"></div></div>
    <div><canvas id="cbCv" style="width:360px;height:300px;display:block"></canvas></div></div>`;
  toolDlg('Curved Beams',body,el=>{ const run=()=>{ const sh=el.querySelector('#cbS').value, g_=k=>TL.read(el,k,'sec'), ri=g_('ri'), h=g_('h'), b=g_('b'), bo=g_('bo'), tf=g_('tf'), tw=g_('tw'), Mm=TL.read(el,'M','moment'), N=TL.read(el,'N','force'), ro=ri+h, out=el.querySelector('#cbOut');
      Object.assign(st,{sh,ri,h,b,bo,tf,tw,M:Mm,N}); ['b','bo','tf','tw'].forEach(k=>{ el.querySelector(`[data-k="${k}"]`).closest('label').hidden=!(k==='b'?sh!=='circ':k==='bo'?sh==='trap':sh==='T'); });
      if(!(ri>0&&h>0)){ out.innerHTML='<p>Enter ri and h.</p>'; return; }
      let A, rb, Ar, I, wid, txt;
      if(sh==='rect'){ A=b*h; rb=ri+h/2; Ar=b*Math.log(ro/ri); I=b*h**3/12; wid=()=>b; txt=`∫dA/r = b·ln(ro/ri)`; }
      else if(sh==='circ'){ const c=h/2; A=Math.PI*c*c; rb=ri+c; Ar=2*Math.PI*(rb-Math.sqrt(rb*rb-c*c)); I=Math.PI*c**4/4; wid=r=>2*Math.sqrt(Math.max(c*c-(r-rb)**2,0)); txt=`∫dA/r = 2π(r̄ − √(r̄² − c²)), c = h/2`; }
      else if(sh==='trap'){ A=(b+bo)*h/2; rb=ri+h*(b+2*bo)/(3*(b+bo)); Ar=(b*ro-bo*ri)/h*Math.log(ro/ri)-(b-bo); const yb=rb-ri; I=h**3*(b*b+4*b*bo+bo*bo)/(36*(b+bo)); wid=r=>b+(bo-b)*(r-ri)/h; txt=`∫dA/r = [(b·ro − bo·ri)/h]·ln(ro/ri) − (b − bo)`; }
      else { const A1=b*tf, A2=tw*(h-tf); A=A1+A2; rb=(A1*(ri+tf/2)+A2*(ri+tf+(h-tf)/2))/A; Ar=b*Math.log((ri+tf)/ri)+tw*Math.log(ro/(ri+tf)); I=b*tf**3/12+A1*(ri+tf/2-rb)**2+tw*(h-tf)**3/12+A2*(ri+tf+(h-tf)/2-rb)**2; wid=r=>r<ri+tf?b:tw; txt=`∫dA/r = b·ln((ri+tf)/ri) + tw·ln(ro/(ri+tf))`; }
      const R=A/Ar, e=rb-R, sig=r=>N/A+Mm*(R-r)/(A*e*r), sStr=r=>N/A+Mm*(rb-r)/I, s=v=>fqu('stress',v), ln=v=>`${fmtNum(toD('sec',v),'f',2)} ${lu}`;
      out.innerHTML=`<div class="feq"><div>A = ${fqu('area',A)}, r̄ = ${ln(rb)} (centroid), ${txt} = ${fmtNum(Ar/fac('sec'),'f',4)} ${lu}</div>
        <div>R = A/∫dA/r = <b>${ln(R)}</b> (neutral surface, nearer the center of curvature than the centroid); e = r̄ − R = ${fmtNum(toD('sec',e),'f',3)} ${lu}</div>
        <div>σ(r) = N/A + M·(R − r)/(A·e·r): inner fibers (r = ${ln(ri)}) <b>${s(sig(ri))}</b>; outer (r = ${ln(ro)}) <b>${s(sig(ro))}</b></div>
        <div>Straight-beam formula σ = N/A + M·(r̄ − r)/I with I = ${fqu('inertia',I)}: inner ${s(sStr(ri))}, outer ${s(sStr(ro))} (it ${Math.abs(sig(ri))>Math.abs(sStr(ri))?'underestimates':'overestimates'} the inner stress by ${fmtNum(Math.abs(1-sStr(ri)/sig(ri))*100,'f',1)} %)</div></div>
        <p class="tnote">r is measured from the center of curvature. M &gt; 0 tends to straighten the beam (tension on the inner side); N &gt; 0 is tension.</p>`;
      const [g,w,hh]=TL.cv(el,'cbCv'), n=80, rs=[...Array(n+1)].map((_,k)=>ri+h*k/n), mx=Math.max(...rs.flatMap(r=>[Math.abs(sig(r)),Math.abs(sStr(r))]),1e-30), Yr=r=>hh-30-(r-ri)/h*(hh-60), X0=120, Xs=v=>X0+60+v/mx*(w-X0-80);
      const wm=Math.max(...rs.map(wid),1e-30); g.fillStyle='#E6ECFF'; g.strokeStyle='#0000FF'; g.beginPath(); rs.forEach((r,k)=>{ const x=X0/2+wid(r)/wm*(X0/2-14); k?g.lineTo(x,Yr(r)):g.moveTo(x,Yr(r)); }); for(let k=n;k>=0;k--){ const r=rs[k]; g.lineTo(X0/2-wid(r)/wm*(X0/2-14),Yr(r)); } g.closePath(); g.fill(); g.stroke();
      g.strokeStyle='#999'; g.beginPath(); g.moveTo(Xs(0),Yr(ri)); g.lineTo(Xs(0),Yr(ro)); g.stroke();
      g.setLineDash([4,3]); g.strokeStyle='#777'; g.beginPath(); rs.forEach((r,k)=>k?g.lineTo(Xs(sStr(r)),Yr(r)):g.moveTo(Xs(sStr(r)),Yr(r))); g.stroke(); g.setLineDash([]);
      g.strokeStyle='#C00000'; g.lineWidth=1.8; g.beginPath(); rs.forEach((r,k)=>k?g.lineTo(Xs(sig(r)),Yr(r)):g.moveTo(Xs(sig(r)),Yr(r))); g.stroke(); g.lineWidth=1;
      for(const [r,lab,col] of [[R,'R (σ_M = 0)','#C00000'],[rb,'r̄','#555']]){ g.strokeStyle=col; g.beginPath(); g.moveTo(14,Yr(r)); g.lineTo(w-10,Yr(r)); g.setLineDash([2,3]); g.stroke(); g.setLineDash([]); TL.txt(g,lab,lab==='r̄'?18:w-16,Yr(r)+(lab==='r̄'?8:-7),col,lab==='r̄'?'left':'right','middle','10px Arial'); }
      TL.txt(g,'inner side (center of curvature below)',X0/2+30,hh-10,'#555'); TL.txt(g,'σ: curved (red), straight formula (dashed)',w/2,10,'#555'); };
    el.addEventListener('input',run); el.addEventListener('change',run); run(); }); }

/* ---- Torsion: circular shafts in segments (solid or hollow), τmax = T·c/J, φ = T·L/(G·J), J = π(d⁴ − di⁴)/32; and thin-walled closed
   sections: q = T/(2·Am), τ = q/t, φ = T·L/(4·Am²·G)·Σ(s/t) ---- */
function toolTorsion(){ const tu=U('moment'), lu=U('len'), su=U('sec'), gu=U('E');
  const segs=ui.tsSegs||(ui.tsSegs=[{T:2,L:1,d:60,di:0,G:80e6},{T:-1,L:.8,d:40,di:0,G:80e6}]);
  const body=`<div class="tcols"><div class="tin"><h5 class="fbh" style="margin-top:0">Circular shaft (segments from end A)</h5><div style="overflow-x:auto"><table class="mt fbt" id="tsT"></table></div><div class="btnrow" style="justify-content:flex-start;margin:4px 0"><button class="pb" data-ts="add">Add segment</button></div>
    <p class="tnote">T: internal torque in the segment (${tu}), positive by the right-hand rule along the shaft axis. di = 0 for a solid shaft.</p><div id="tsOut" class="tout"></div></div>
    <div><canvas id="tsCv" style="width:360px;height:220px;display:block"></canvas>
    <h5 class="fbh">Thin-walled closed section</h5><div class="tg3">${TL.inp('tT','T','2',tu,60)}${TL.inp('tA','Am','0.02','m²',60)}${TL.inp('tL','L','1',lu,60)}${TL.inp('tG','G',fmtNum(toD('E',80e6),'f',0),gu,70)}</div>
    <p class="tnote">Walls: length s (mm) and thickness t (mm), one pair per line, e.g. 200 10. Am: area enclosed by the wall mid-line.</p><textarea id="twW" style="width:100%;height:60px;font:12px Consolas,monospace">200 10\n100 6\n200 10\n100 6</textarea><div id="twOut" class="feq"></div></div></div>`;
  toolDlg('Torsion',body,el=>{ const tab=()=>{ el.querySelector('#tsT').innerHTML=`<tr><th>Seg.</th><th>T (${tu})</th><th>L (${lu})</th><th>d (${su})</th><th>di (${su})</th><th>G (${gu})</th><th></th></tr>`+segs.map((s,i)=>`<tr><td>${i+1}</td>${[['T','moment'],['L','len'],['d','sec'],['di','sec'],['G','E']].map(([k,cat])=>`<td><input data-ti="${i}" data-tf="${k}" data-tc="${cat}" value="${fmtNum(toD(cat,k==='d'||k==='di'?s[k]/1000:s[k]),'f',k==='G'?0:3).replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'')||'0'}" style="width:${k==='G'?60:48}px"></td>`).join('')}<td><button class="pb" style="min-width:0;padding:0 6px" data-ts="del:${i}">✕</button></td></tr>`).join(''); };
    const run=()=>{ let tot=0; const out=segs.map((s,i)=>{ const d=s.d/1000, di=s.di/1000, J=Math.PI*(d**4-di**4)/32, tau=s.T*(d/2)/J, phi=s.T*s.L/(s.G*J); tot+=phi; return {i,s,d,di,J,tau,phi,tauIn:di>0?s.T*(di/2)/J:0}; });
      el.querySelector('#tsOut').innerHTML=out.map(o=>`<div class="feq"><div><b>Segment ${o.i+1}</b>: J = π(d⁴ − di⁴)/32 = ${fqu('inertia',o.J)}</div><div>τmax = T·(d/2)/J = ${fqu('moment',o.s.T)}·${fqu('sec',o.d/2)}/J = <b>${fqu('stress',o.tau)}</b>${o.di>0?`, at the inner wall ${fqu('stress',o.tauIn)}`:''}</div><div>φ = T·L/(G·J) = <b>${fmtNum(o.phi,'e',4)} rad</b> (${fmtNum(o.phi*180/Math.PI,'f',3)}°)</div></div>`).join('')+`<div class="feq"><div>Angle of twist of the end B relative to A: φ = Σφᵢ = <b>${fmtNum(tot,'e',4)} rad</b> (${fmtNum(tot*180/Math.PI,'f',3)}°)</div><div>Largest shear stress: <b>${fqu('stress',Math.max(...out.map(o=>Math.abs(o.tau))))}</b></div></div>`;
      const [g,w,h]=TL.cv(el,'tsCv'), Lt=segs.reduce((a,s)=>a+s.L,0)||1, Tm=Math.max(...segs.map(s=>Math.abs(s.T)),1e-12), X=x=>20+x/Lt*(w-40), Y=t=>h/2-t/Tm*(h/2-30);
      g.strokeStyle='#999'; g.beginPath(); g.moveTo(X(0),h/2); g.lineTo(X(Lt),h/2); g.stroke(); let x=0; g.fillStyle='rgba(0,0,255,.15)'; g.strokeStyle='#0000FF';
      segs.forEach((s,i)=>{ g.beginPath(); g.rect(X(x),Math.min(Y(s.T),h/2),X(x+s.L)-X(x),Math.abs(Y(s.T)-h/2)); g.fill(); g.stroke(); TL.txt(g,fq('moment',s.T),(X(x)+X(x+s.L))/2,Y(s.T)+(s.T>=0?-9:11),'#0000FF'); x+=s.L; });
      TL.txt(g,`Torque diagram (${tu})`,w/2,12,'#555'); TL.txt(g,'A',X(0),h-10,'#555'); TL.txt(g,'B',X(Lt),h-10,'#555');
      const T=fromD('moment',TL.read(el,'tT')), Am=TL.read(el,'tA'), Lw=fromD('len',TL.read(el,'tL')), G=fromD('E',TL.read(el,'tG')), walls=el.querySelector('#twW').value.split(/\n/).map(l=>l.trim().split(/[\s;,]+/).map(Number)).filter(a=>a.length>=2&&a[0]>0&&a[1]>0).map(([s,t])=>({s:s/1000,t:t/1000}));
      if(!walls.length||!(Am>0)){ el.querySelector('#twOut').innerHTML='<div>Enter Am and at least one wall.</div>'; return; }
      const q=T/(2*Am), sst=walls.reduce((a,w2)=>a+w2.s/w2.t,0), phi=T*Lw/(4*Am*Am*G)*sst, tmin=Math.min(...walls.map(w2=>w2.t));
      el.querySelector('#twOut').innerHTML=`<div>q = T/(2·Am) = ${fqu('moment',T)}/(2·${fmtNum(Am,'f',4)} m²) = <b>${fmtNum(toD('force',q)/toD('len',1),'f',2)} ${U('force')}/${lu}</b></div>${walls.map((w2,i)=>`<div>wall ${i+1}: τ = q/t = <b>${fqu('stress',q/w2.t)}</b></div>`).join('')}
        <div>Σ s/t = ${fmtNum(sst,'f',2)}; φ = T·L/(4·Am²·G)·Σ s/t = <b>${fmtNum(phi,'e',4)} rad</b> (${fmtNum(phi*180/Math.PI,'f',3)}°); largest τ in the thinnest wall: ${fqu('stress',q/tmin)}</div>`; };
    tab(); run();
    el.addEventListener('input',e=>{ const i=e.target.dataset.ti; if(i!=null){ const v=pnum(e.target.value); if(v==null) return; const k=e.target.dataset.tf, cat=e.target.dataset.tc; let val=fromD(cat,v); if(k==='d'||k==='di') val*=1000; segs[+i][k]=val; } run(); });
    el.addEventListener('click',e=>{ const b=e.target.closest('[data-ts]'); if(!b) return; const [a,i]=b.dataset.ts.split(':'); if(a==='add') segs.push({...segs[segs.length-1]||{T:1,L:1,d:50,di:0,G:80e6}}); if(a==='del'&&segs.length>1) segs.splice(+i,1); tab(); run(); }); }); }


