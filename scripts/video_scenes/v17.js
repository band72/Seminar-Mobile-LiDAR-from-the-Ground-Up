// Video 17 - RIEGL VUX-240 : with a survey-grade laser, the airplane's trajectory is the biggest mistake.
const SCENE={dur:24,
 caps:[["A super-careful laser","Up to 2.4 million flashes a second; range accuracy 20 mm and precision 15 mm (1σ at 150 m)."],
  ["Higher means bigger","A tiny tilt error moves a dot by slant range × angle, so the farther the ground, the bigger the miss, worst at the swath edge."],
  ["Stack the mistakes","Laser wobble + tilt-and-turn sensor + GPS position. Add them as squares and take the root."],
  ["The weak link","At 500 ft the laser (≈2.5 cm) is no longer the weak link; the trajectory (GNSS + IMU attitude) is."]],
 sliders:[{key:"H",label:"Flying height",min:200,max:1500,step:50,def:500,unit:"ft"},
  {key:"att",label:"IMU attitude error",min:2,max:30,step:1,def:10,unit:"mdeg"},
  {key:"gn",label:"GNSS position error",min:1,max:10,step:0.5,def:3,unit:"cm"},
  {key:"ang",label:"Scan angle off nadir",min:0,max:37,step:1,def:20,unit:"°"}],
 demo:{set:{H:1000,att:25,gn:5,ang:37},msg:"At 1000 ft, at the swath edge, with an entry-level IMU: the attitude term alone is about 15 cm, five times the laser's own error.",at:0.9},
 draw(t,P){
  const Hm=P.H*0.3048,R=Hm/Math.cos(P.ang*D2R),laser=2.5,att=R*P.att*1e-3*D2R*100,gn=P.gn,tot=Math.sqrt(laser*laser+att*att+gn*gn);
  panel(10,10,560,480,'Side view');const gy=440,px=60+((t*1.2)%1)*440,py=gy-clamp(Hm/460*360,30,390);
  box(20,gy,540,40,'#1f2a36');
  for(let a=-37;a<=37;a+=74/14){const x=px+(gy-py)*Math.tan(a*D2R);seg(px,py,x,gy,'#ff6b6b33',1);dot(x,gy,2.5,C.pt);}
  const ex=px+(gy-py)*Math.tan(P.ang*D2R);seg(px,py,ex,gy,C.acc,2);const ew=clamp(att*0.8,3,60);g.fillStyle='#ff6b6b44';g.beginPath();g.ellipse(ex,gy,ew,6,0,0,7);g.fill();
  g.fillStyle='#dfe7ee';g.fillRect(px-30,py-4,60,8);g.beginPath();g.moveTo(px-6,py);g.lineTo(px+4,py-20);g.lineTo(px+10,py);g.fill();
  txt(P.H+' ft ('+fmt(Hm,0)+' m)',px+36,py+4,{c:C.acc,b:1});txt('slant range at '+P.ang+'° = '+fmt(R,0)+' m',30,470,{c:C.ink,sz:12});
  txt('red patch = where the dot may land',300,470,{c:C.est,sz:12});
  // stack
  panel(580,10,370,480,'The mistakes, stacked');const items=[['laser (range)',laser,C.pt],['IMU tilt & turn',att,C.pur],['GNSS position',gn,C.est]];
  const sc=Math.min(10,260/(laser+att+gn));let y=440;items.forEach(it=>{const h=it[1]*sc;box(620,y-h,80,h,it[2]);txt(it[0]+': '+fmt(it[1],1)+' cm',712,y-h/2+4,{c:it[2],b:1,sz:12});y-=h+2;});
  txt('root-sum-square total',600,60,{c:C.mut,sz:12});txt(fmt(tot,1)+' cm',600,90,{c:C.acc,b:1,sz:24});
  const traj=Math.sqrt(att*att+gn*gn);txt('trajectory share: '+fmt(100*traj*traj/(tot*tot),0)+'% of the variance',600,116,{c:traj>laser?C.est:C.truth,b:1,sz:13});
  txt('Spec in the module: RMSE ≤ 5 cm (H and V)',600,140,{c:C.mut,sz:12});
  return {link:`From ${P.H} ft at ${P.ang}° off nadir, the laser contributes <b>2.5 cm</b>, the IMU attitude <b>${fmt(att,1)} cm</b> and GNSS <b>${fmt(gn,1)} cm</b>, for <b>${fmt(tot,1)} cm</b> in total. The trajectory (GNSS + attitude) is ${fmt(100*traj*traj/(tot*tot),0)}% of it. With a top scanner, you buy accuracy by improving the trajectory.`};}
};
