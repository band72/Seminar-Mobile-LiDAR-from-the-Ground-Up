// Video 5 - From Angles and Distance to X, Y, Z : turn + tilt + distance -> XYZ (scanner frame); speed spreads lines.
function proj(x,y,z){return [210+x*12-y*7,330+y*4-z*12+x*3];}
const SCENE={dur:24,
 caps:[["Turn","Start facing forward (X). Turn left or right: that is the azimuth."],
  ["Tilt","Look up or down: that is the elevation."],
  ["Distance → X, Y, Z","Walk the distance. Triangle math gives forward, sideways and up: x = r·cos(tilt)·cos(turn), y = r·cos(tilt)·sin(turn), z = r·sin(tilt)."],
  ["Lines on the road","The scanner spins about 10 times a second while the car drives. Each turn draws one line; faster driving spreads the lines apart. Each line is placed using the trajectory pose at that instant."]],
 sliders:[{key:"az",label:"Turn (azimuth)",min:-80,max:80,step:1,def:30,unit:"°"},
  {key:"el",label:"Tilt (elevation)",min:-30,max:60,step:1,def:20,unit:"°"},
  {key:"r",label:"Distance",min:2,max:25,step:0.5,def:15,unit:"m"},
  {key:"v",label:"Car speed",min:2,max:30,step:1,def:10,unit:"m/s"}],
 demo:{set:{az:-45,el:40,r:20,v:30},msg:"At 30 m/s the scan lines are 3 m apart on the road, so a small object between lines is missed. Turn and tilt move the dot in X, Y and Z.",at:0.85},
 draw(t,P){
  const ph=t*4,a=P.az*D2R*clamp(ph,0,1),e=P.el*D2R*clamp(ph-1,0,1),r=P.r*clamp(ph-2,0.25,1);
  panel(10,10,460,480,'Scanner frame');
  const O=proj(0,0,0);[[18,0,0,'X forward',C.est],[0,14,0,'Y left',C.truth],[0,0,14,'Z up',C.pt]].forEach(q=>{const p=proj(q[0],q[1],q[2]);arrow(O[0],O[1],p[0],p[1],q[4],2);txt(q[3],p[0]+4,p[1]-4,{c:q[4],sz:12});});
  const x=r*Math.cos(e)*Math.cos(a),y=r*Math.cos(e)*Math.sin(a),z=r*Math.sin(e);
  const G=proj(x,y,0),Pt=proj(x,y,z);seg(O[0],O[1],G[0],G[1],C.mut,1,[4,3]);seg(G[0],G[1],Pt[0],Pt[1],C.mut,1,[4,3]);
  const Gx=proj(x,0,0);seg(Gx[0],Gx[1],G[0],G[1],'#556',1,[2,3]);
  seg(O[0],O[1],Pt[0],Pt[1],C.acc,2.5);dot(Pt[0],Pt[1],7,C.acc);
  txt('turn '+fmt(a/D2R,0)+'°   tilt '+fmt(e/D2R,0)+'°   distance '+fmt(r,1)+' m',24,44,{c:C.acc,b:1});
  txt('x = '+fmt(x,2)+' m  forward',24,420,{c:C.est,b:1});txt('y = '+fmt(y,2)+' m  sideways',24,444,{c:C.truth,b:1});txt('z = '+fmt(z,2)+' m  up',24,468,{c:C.pt,b:1});
  // right: road and scan lines
  panel(480,10,470,480,'Top view: scan lines on the road');const ry0=60,ry1=470,mpp=40/(ry1-ry0); // 40 m of road
  box(560,ry0,310,ry1-ry0,'#1f2a36');seg(715,ry0,715,ry1,'#6b7b8b',2,[16,14]);
  const carY=ry1-20-(ry1-ry0-60)*clamp(ph-3,0,1),spacing=P.v/10;
  for(let s=0;;s++){const yy=ry1-20-s*spacing/mpp;if(yy<carY)break;if(yy<ry0)break;seg(570,yy,860,yy,C.pt,1.5);}
  car(715,carY,-Math.PI/2,1.3);
  txt('spacing = speed ÷ 10 turns/s = '+fmt(spacing,2)+' m',494,44,{c:spacing>1.5?C.est:C.acc,b:1});
  txt('a '+(spacing>1.5?'pothole or curb gap between lines is missed':'small object is still hit'),494,486,{c:C.mut,sz:12});
  return {link:`x, y, z here are in the <b>scanner's own frame</b>: they move with the car. To put the dot on a map: <b>map point = trajectory position + trajectory rotation × (x, y, z)</b>, using the pose at the exact instant of the shot. At ${P.v} m/s each scan line uses a pose ${fmt(spacing,2)} m further along the trajectory.`};}
};
