// Video 13 - Control, Error Budgets and Accuracy Standards : control pins the map; secret checkpoints test it.
let CT=null;
const SCENE={dur:26,
 caps:[["A perfect-looking map","SLAM made a map with the right shape, but nobody knows where it sits on the real street."],
  ["Control points","Surveyed control points pin the map in place: one fixes the shift, two or more also fix the turn."],
  ["Secret checkpoints","Checkpoints the computer never used test the map. Their misses show what is left: trajectory warp."],
  ["The accuracy statement","ASPRS Edition 2: report RMSE only, from at least 30 checkpoints spread over the whole project."]],
 sliders:[{key:"nc",label:"Control points used",min:0,max:4,step:1,def:2,unit:""},
  {key:"warp",label:"Trajectory warp",min:0,max:30,step:1,def:6,unit:"cm"},
  {key:"nk",label:"Checkpoints",min:5,max:30,step:1,def:12,unit:""}],
 demo:{set:{nc:3,warp:15,nk:30},msg:"Three control points pin the map, but a 15 cm trajectory warp remains. Thirty secret checkpoints expose it, and the RMSE fails a 5 cm spec.",at:0.65},
 setup(P){const r=rng(13);const cps=[];for(let i=0;i<30;i++)cps.push([40+r()*820,60+r()*240,gauss(r),gauss(r)]);
  const ctrl=[[60,70],[880,80],[870,300],[70,290]];CT={cps,ctrl};},
 draw(t,P){
  // map transform: big float when uncontrolled
  const sh=[60,-35],th=-4*D2R;const fit=clamp((t-0.25)/0.2,0,1);
  const nc=P.nc,use=t>0.25;const s0=use&&nc>=1?1:0,r0=use&&nc>=2?1:0;
  const tx=lerp(sh[0],0,s0*fit),ty=lerp(sh[1],0,s0*fit),rot=lerp(th,0,r0*fit);
  const warp=(x,y)=>[P.warp*Math.sin(x/140)*0.06*0+0,P.warp*Math.sin(x/160)]; // cm, varies along the road
  const M=(x,y)=>{const cx=480,cy=190,c=Math.cos(rot),s=Math.sin(rot);const dx=x-cx,dy=y-cy;return [cx+c*dx-s*dy+tx,cy+s*dx+c*dy+ty];};
  panel(10,10,940,350,'Real world (grey) and the LiDAR map (blue)');
  // real world streets
  const streets=[[40,120,920,120],[40,250,920,250],[250,40,250,340],[650,40,650,340]],blds=[[80,40,140,60],[300,140,120,90],[700,150,180,80],[470,270,140,60]];
  g.strokeStyle='#2c3a48';g.lineWidth=16;g.beginPath();for(const s of streets){g.moveTo(s[0],s[1]);g.lineTo(s[2],s[3]);}g.stroke();for(const b of blds)box(b[0],b[1],b[2],b[3],'#24303c');
  g.strokeStyle=C.pt;g.lineWidth=1.5;for(const b of blds){const q=[[b[0],b[1]],[b[0]+b[2],b[1]],[b[0]+b[2],b[1]+b[3]],[b[0],b[1]+b[3]]].map(p=>M(p[0],p[1]));g.beginPath();q.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.stroke();}
  for(const s of streets){const a=M(s[0],s[1]),b=M(s[2],s[3]);seg(a[0],a[1],b[0],b[1],C.pt,1,[6,5]);}
  for(let i=0;i<4;i++){const c=CT.ctrl[i];const on=use&&i<nc;g.fillStyle=on?C.est:'#5a3a3a';g.beginPath();g.moveTo(c[0],c[1]);g.lineTo(c[0]-7,c[1]-14);g.lineTo(c[0]+7,c[1]-14);g.fill();if(on)txt('control',c[0]+9,c[1]-4,{c:C.est,sz:11});}
  // checkpoints and residuals
  let ss=0;const R=t>0.5;const K=4; // px per cm for residual arrows
  for(let i=0;i<P.nk;i++){const p=CT.cps[i];const fitted=use&&nc>=2;const mp=M(p[0],p[1]);
   const ex=(mp[0]-p[0])*50+p[2]*1.5,ey=(mp[1]-p[1])*50+warp(p[0],p[1])[1]+p[3]*1.5; // cm (1 px of map shift = 50 cm)
   ss+=ex*ex+ey*ey;if(R){ring(p[0],p[1],6,C.acc,1.5);dot(p[0],p[1],2,C.acc);if(fitted)arrow(p[0],p[1],p[0]+ex*K*0.25,p[1]+ey*K*0.25,C.est,1.5);}}
  const rmse=Math.sqrt(ss/P.nk);
  txt(nc===0||!use?'Map floating: no control':nc===1?'1 control point: shift fixed, turn not':nc+' control points: shift and turn fixed',24,350,{c:C.acc,b:1});
  // bottom stats
  panel(10,370,940,120,'Accuracy test');const pass=rmse<=5;
  txt('Checkpoints: '+P.nk+(P.nk<30?'  (ASPRS Ed. 2 needs at least 30)':'  ✓ meets the 30-point minimum'),24,400,{c:P.nk<30?C.warn:C.truth,b:1});
  txt(R?'RMSE (horizontal) = '+fmt(rmse,1)+' cm':'checkpoints not yet revealed…',24,430,{c:R?(pass?C.truth:C.est):C.mut,b:1,sz:16});
  if(R)txt(pass?'PASS against a 5 cm RMSE spec':'FAIL against a 5 cm RMSE spec',24,456,{c:pass?C.truth:C.est,b:1});
  txt('residual arrows drawn ×'+fmt(K*0.25,0)+' px/cm',930,476,{c:C.mut,sz:11,al:'right'});
  return {link:`SLAM can give the <b>trajectory</b> a perfect shape in the wrong place. Control ties the trajectory to the real world. Checkpoints the computer never saw then test what is left, here a <b>${P.warp} cm</b> trajectory warp that no rigid fit can remove. RMSE = <b>${R?fmt(rmse,1)+' cm':'(not yet tested)'}</b> from ${P.nk} checkpoints.`};}
};
