// Video 21 - Capstone : the course's own 2 km sample trajectory and 30 checkpoints.
const TRJ=__TRAJ__; // [station_m, E, N, sd_h_cm, sd_v_cm, outage(0/1)]
const CPS=__CPS__;  // [id, station_m, E, N, dZ_cm, dE_cm, dN_cm]
const STD=[['Project spec (ASPRS Ed. 2 style)',3,5],['FDOT Type B',1.56,1.76],['FDOT Type A',0.93,1.06]];
const SCENE={dur:28,
 caps:[["Measure","Drive the 2 km corridor and read the trajectory FIRST: σ is 1.4 cm in open sky and rises under the 300 m underpass with no GNSS."],
  ["Control","Control every ~250 m plus targets in the underpass pin the trajectory to the ground. Control is never reused as a checkpoint."],
  ["Check","30 independent checkpoints, one about every 67 m on alternating sides. Compute RMSE vertical and horizontal."],
  ["Document","State the result against the standard that governs. The sample passes the project spec and still fails FDOT Type B."]],
 sliders:[{key:"std",label:"Standard",min:0,max:2,step:1,def:0,fmt:v=>STD[v][0]},
  {key:"surv",label:"Include checkpoint survey error",min:0,max:1,step:1,def:1,fmt:v=>v?'yes (0.8 cm V, 1.0 cm H)':'no'},
  {key:"hide",label:"Drop underpass checkpoints",min:0,max:1,step:1,def:0,fmt:v=>v?'yes (cherry-picking!)':'no'}],
 demo:{set:{std:1,surv:1,hide:0},msg:"Same data, stricter standard: RMSE_V of about 2 cm passes the 3 cm project spec but fails FDOT Type B (1.56 cm). Agree which standard governs before you start.",at:0.9},
 draw(t,P){
  const cur=clamp(t/0.5,0,1)*2000;
  const E0=Math.min(...TRJ.map(r=>r[1])),N0=Math.min(...TRJ.map(r=>r[2])),E1=Math.max(...TRJ.map(r=>r[1])),N1=Math.max(...TRJ.map(r=>r[2]));
  const sc=Math.min(900/(E1-E0),150/(N1-N0)),X=e=>30+(e-E0)*sc,Y=n=>175-(n-N0)*sc;
  panel(10,10,940,185,'Sample trajectory (map view)');
  for(let i=1;i<TRJ.length;i++){const a=TRJ[i-1],b=TRJ[i];if(b[0]>cur)break;seg(X(a[1]),Y(a[2]),X(b[1]),Y(b[2]),b[5]?C.warn:C.truth,b[5]?5:3);}
  const ok=r=>!(P.hide&&r[7]);
  if(t>0.25)for(let i=0;i<TRJ.length;i+=50){const r=TRJ[i];box(X(r[1])-3,Y(r[2])-14,6,6,C.est);}
  if(t>0.5)for(const c of CPS){if(!ok(c))continue;ring(X(c[2]),Y(c[3])+10,4,C.acc,1.5);}
  txt('━ RTK fixed   ━ outage (underpass)   ■ control   ○ checkpoints',22,186,{c:C.mut,sz:11});
  // sigma along station
  panel(10,205,460,285,'1  Read the trajectory: σ along the road');const ax=40,ay=440,aw=410,ah=180,X2=s=>ax+s/2000*aw,Ym=4;axes(ax,ay-ah,aw,ah,'station (m)','σ (cm)');
  const lh=[],lv=[];for(const r of TRJ){if(r[0]>cur)break;lh.push([X2(r[0]),ay-r[3]/Ym*ah]);lv.push([X2(r[0]),ay-r[4]/Ym*ah]);}line(lh,C.pt,2);line(lv,C.pur,2);
  const os=TRJ.filter(r=>r[5]);if(os.length){box(X2(os[0][0]),ay-ah,X2(os[os.length-1][0])-X2(os[0][0]),ah,'#ffb34722');}
  txt('━ horizontal σ   ━ vertical σ   shaded = no GNSS',40,470,{c:C.mut,sz:11});
  // residuals and RMSE
  panel(480,205,470,285,'3  Check: vertical misses at the checkpoints (cm)');const bx=505,by=350,bw=430;seg(bx,by,bx+bw,by,'#445');
  let n=0,sz=0,sh=0;for(const c of CPS){const x=bx+c[1]/2000*bw;const vis=t>0.5;if(!vis)break;const h=c[4]*10;if(!ok(c)){txt('×',x,by+4,{c:C.mut,al:'center'});continue;}
   box(x-4,Math.min(by,by-h),8,Math.abs(h),c[7]?C.warn:C.acc);n++;sz+=c[4]**2;sh+=c[5]**2+c[6]**2;}
  if(n){let rz=Math.sqrt(sz/n),rh=Math.sqrt(sh/n);if(P.surv){rz=Math.sqrt(rz*rz+0.8*0.8);rh=Math.sqrt(rh*rh+1.0*1.0);}
   const s=STD[P.std],pz=rz<=s[1],phh=rh<=s[2];
   txt('checkpoints used: '+n+(n<30?'  (below the 30 minimum!)':''),494,410,{c:n<30?C.est:C.ink,sz:13,b:1});
   txt('RMSE_V = '+fmt(rz,2)+' cm  vs '+s[1]+' cm  '+(pz?'PASS':'FAIL'),494,436,{c:pz?C.truth:C.est,b:1,sz:14});
   txt('RMSE_H = '+fmt(rh,2)+' cm  vs '+s[2]+' cm  '+(phh?'PASS':'FAIL'),494,460,{c:phh?C.truth:C.est,b:1,sz:14});
   if(P.hide)txt('⚠ Dropping the weak-zone checkpoints hides exactly where the trajectory is weakest.',494,482,{c:C.warn,sz:11});
   this._r={rz,rh,pz,phh,n};}
  const r=this._r||{};const sdO=Math.min(...TRJ.map(q=>q[3])),sdM=Math.max(...TRJ.map(q=>q[3]));
  return {link:`Read the trajectory first: its own horizontal σ is <b>${fmt(sdO,1)} cm</b> in open sky and rises to <b>${fmt(sdM,1)} cm</b> under the underpass, which is where the checkpoints show the biggest misses. ${r.n?`Measured RMSE_V = <b>${fmt(r.rz,2)} cm</b>, RMSE_H = <b>${fmt(r.rh,2)} cm</b> from ${r.n} checkpoints: ${r.pz&&r.phh?'passes':'fails'} ${STD[P.std][0]}.`:''} The deliverable is only as good as the trajectory, and the checkpoints are the proof.`};}
};
