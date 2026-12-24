// Video 19 - Florida Standards, FDOT and the New Datums : same rulebook; say which datum and which foot.
const SCENE={dur:26,
 caps:[["Same rulebook","A scanner is a new measuring tape; Florida's Standards of Practice (5J-17) still apply."],
  ["Which height?","GNSS gives the trajectory ellipsoid heights. A geoid model turns them into elevations: H = h − N. The wrong model moves every point."],
  ["Which foot?","The U.S. survey foot was retired on Dec 31, 2022. It differs from the international foot by 2 ppm, small but not on big coordinates."],
  ["Sign only what's proved","State the datum, epoch and units; test with checkpoints the computer never used. NATRF2022 and NAPGD2022 are coming, so keep the raw data."]],
 sliders:[{key:"gerr",label:"Geoid model error",min:0,max:30,step:1,def:0,unit:"cm"},
  {key:"coord",label:"Coordinate value",min:100000,max:1000000,step:10000,def:650000,unit:"ft"},
  {key:"d",label:"Datum & epoch stated",min:0,max:1,step:1,def:1,fmt:v=>v?'yes':'no'},
  {key:"u",label:"Units (which foot) stated",min:0,max:1,step:1,def:1,fmt:v=>v?'yes':'no'},
  {key:"k",label:"Checkpoints independent",min:0,max:1,step:1,def:1,fmt:v=>v?'yes':'no'}],
 demo:{set:{gerr:12,coord:650000,d:0,u:0,k:1},msg:"A 12 cm geoid mistake lifts the whole trajectory, and a foot mix-up at 650,000 ft shifts it 0.40 m. With no datum or units stated, the map can't be sealed.",at:0.9},
 draw(t,P){
  // height ladder
  panel(10,10,460,330,'Ellipsoid, geoid and the road');const yE=280,yG=200,yR=110;
  seg(30,yE,450,yE,C.pur,2);txt('ellipsoid (GNSS: h)',36,yE+18,{c:C.pur,sz:12});
  const gw=[];for(let x=30;x<=450;x+=10)gw.push([x,yG+8*Math.sin(x/60)-P.gerr*0.8]);line(gw,C.truth,2);txt('geoid (GEOID18 → GEOID2022)',36,yG-16-P.gerr*0.8,{c:C.truth,sz:12});
  box(30,yR,420,12,'#3a4a5a');sidecar(240,yR,0.8);txt('road: elevation H',36,yR-12,{c:C.ink,sz:12});
  arrow(400,yE,400,yR+12,C.pur,2);txt('h',408,(yE+yR)/2,{c:C.pur,b:1});arrow(360,yE,360,yG-P.gerr*0.8,C.truth,2);txt('N',338,(yE+yG)/2,{c:C.truth,b:1});
  txt('H = h − N',300,320,{c:C.acc,b:1,sz:15});if(P.gerr)txt('wrong geoid: every elevation off by '+P.gerr+' cm',30,320,{c:C.est,b:1,sz:12});
  // foot
  panel(480,10,470,160,'Which foot?');const m_us=P.coord*1200/3937,m_int=P.coord*0.3048,dm=m_us-m_int;
  txt(P.coord.toLocaleString()+' ft  ×  U.S. survey foot  = '+m_us.toFixed(3)+' m',494,52,{c:C.ink,sz:13});
  txt(P.coord.toLocaleString()+' ft  ×  international foot = '+m_int.toFixed(3)+' m',494,76,{c:C.ink,sz:13});
  txt('difference: '+dm.toFixed(3)+' m  ('+(dm/0.3048).toFixed(2)+' ft)',494,110,{c:dm>0.05?C.est:C.truth,b:1,sz:16});
  txt('Retired Dec 31, 2022 (NIST/NOAA). Just 2 ppm, but it multiplies large coordinates.',494,150,{c:C.mut,sz:12});
  // rulebook checklist + seal
  panel(480,180,470,160,'The rulebook check');const items=[['Datum, epoch and geoid stated',P.d],['Units stated (which foot)',P.u],['Accuracy tested with independent checkpoints',P.k],['Accuracy reported as RMSE',1]];
  items.forEach((it,i)=>txt((it[1]?'✓ ':'✗ ')+it[0],494,212+i*24,{c:it[1]?C.truth:C.est,sz:13,b:1}));
  const ok=P.d&&P.u&&P.k;ring(880,265,38,ok?C.est:'#444',3);txt(ok?'SEAL':'—',880,270,{c:ok?C.est:'#666',al:'center',b:1,sz:15});txt(ok?'may sign':'do not sign',880,322,{c:ok?C.truth:C.est,al:'center',sz:12});
  // new datums
  panel(10,350,940,140,'The new datums are coming');
  const row=(y,a,b)=>{box(30,y,260,30,'#24303c');txt(a,40,y+20,{sz:13});arrow(300,y+15,420,y+15,C.acc,2);box(430,y,260,30,'#1f3a30');txt(b,440,y+20,{sz:13,c:C.truth});};
  row(372,'NAD 83(2011) epoch 2010.0','NATRF2022');row(420,'NAVD 88 + GEOID18','NAPGD2022 + GEOID2022');
  txt('Keep the raw GNSS, the trajectory',710,388,{c:C.ink,sz:12});txt('and the metadata, so the map can',710,406,{c:C.ink,sz:12});txt('be moved onto the new datums later.',710,424,{c:C.ink,sz:12});
  return {link:`The trajectory comes out of GNSS as <b>ellipsoid heights in one datum and epoch</b>, and every dot inherits it. A <b>${P.gerr} cm</b> geoid error or a foot mix-up (<b>${dm.toFixed(2)} m</b> at ${P.coord.toLocaleString()} ft) moves the whole trajectory, and so the whole map. State the datum, epoch and units, and keep the raw trajectory so it can be moved to NATRF2022 / NAPGD2022.`};}
};
