// Video 9 - Lever Arm and Boresight : the trajectory describes the IMU; calibration carries it to the laser.
const SCENE={dur:24,
 caps:[["Two sensors, two places","The trajectory tells where the IMU is. The laser sits somewhere else on the plate: that offset is the lever arm."],
  ["Twisted a little","The laser is also rotated a tiny bit compared with the IMU: that is the boresight."],
  ["Drive past both ways","Drive past a pole eastbound, then westbound. With a wrong calibration the two passes disagree."],
  ["The tell-tale double","The error flips direction when the car turns around, so the pole and wall appear twice. Boresight doubling grows with distance; lever-arm doubling does not."]],
 sliders:[{key:"lev",label:"Lever-arm error",min:0,max:20,step:0.5,def:0,unit:"cm"},
  {key:"bore",label:"Boresight error",min:0,max:200,step:5,def:0,unit:"mdeg"},
  {key:"R",label:"Distance to pole",min:3,max:60,step:1,def:15,unit:"m"}],
 demo:{set:{lev:8,bore:100,R:40},msg:"8 cm lever-arm and 0.1° boresight errors: at 40 m the eastbound and westbound passes disagree by about 18 cm, so the pole is drawn twice.",at:0.9},
 draw(t,P){
  const eps=P.bore*1e-3*D2R,dl=P.lev/100/Math.SQRT2;const off=[dl+P.R*eps,dl]; // metres, pass A; pass B = negative
  const sep=2*Math.hypot(off[0],off[1])*100;
  // plate diagram
  panel(10,10,330,230,'On the vehicle (drawn large)');box(40,150,270,20,'#4a5a6a');box(60,120,40,30,C.pur);txt('IMU',80,140,{c:'#111',al:'center',b:1});
  g.save();g.translate(250,150);g.rotate(-(0.03+eps*40));box(-15,-60,30,60,C.acc);seg(0,-60,0,-120,C.est,2,[4,3]);g.restore();seg(250,90,250,30,C.mut,1,[2,3]);
  arrow(100,110,235,110,C.truth,2);txt('lever arm',165,102,{c:C.truth,al:'center',sz:12});txt('boresight twist',262,48,{c:C.est,sz:12});
  txt('trajectory = path of the IMU',24,200,{c:C.mut,sz:12});txt('dot = trajectory + lever arm + boresight × range',24,220,{c:C.mut,sz:12});
  // top view, two passes
  panel(350,10,600,480,'Top view: eastbound (blue) and westbound (orange) passes');const M=20; // magnify errors ×M
  const S=Math.min(14,330/P.R),laneY=440,poleX=650,poleY=laneY-P.R*S,wallY=poleY-30;
  box(360,laneY-12,580,40,'#1f2a36');seg(360,laneY+8,940,laneY+8,'#6b7b8b',1,[12,10]);
  const phA=clamp(t*2,0,1),phB=clamp(t*2-1,0,1),r=rng(3);
  const drawPass=(sg,ph,col)=>{const xs=360+580*(sg>0?ph:1-ph);for(let k=0;k<70;k++){const x=370+k*8;const seen=sg>0?x<xs+200:x>xs-200;if(!seen||ph<=0)continue;
     dot(x+sg*off[0]*M*S,wallY-sg*off[1]*M*S+gauss(r)*0.6,1.6,col);}
   if(ph>0.35){for(let k=0;k<14;k++)dot(poleX+sg*off[0]*M*S+gauss(r)*1.5,poleY-sg*off[1]*M*S+gauss(r)*1.5,2,col);}
   if(ph>0&&ph<1)car(xs,laneY+(sg>0?-2:16),sg>0?0:Math.PI,1);};
  drawPass(1,phA,C.pt);drawPass(-1,phB,C.warn);
  ring(poleX,poleY,6,C.ink,1,[2,2]);txt('pole',poleX+12,poleY+4,{c:C.mut,sz:12});txt('wall',372,wallY-8,{c:C.mut,sz:12});
  seg(330+40,laneY-14,370,poleY,C.mut,1,[2,4]);txt(P.R+' m',376,(laneY+poleY)/2,{c:C.mut,sz:12});
  txt('errors drawn ×'+M,936,476,{c:C.mut,sz:11,al:'right'});
  // readout
  panel(10,250,330,240,'How far apart are the passes?');
  hbar(24,282,310,'from lever arm',2*P.lev,40,C.truth,'cm',120);hbar(24,308,310,'from boresight',2*P.R*eps*100,40,C.est,'cm',120);
  txt('passes disagree by '+fmt(sep,1)+' cm',24,360,{c:sep>5?C.est:C.truth,b:1,sz:16});
  txt('boresight part = 2 × distance × angle',24,390,{c:C.mut,sz:12});txt('→ grows with distance; lever arm does not',24,408,{c:C.mut,sz:12});
  txt('Check after the mount is bumped, moved or stored.',24,470,{c:C.acc,sz:12});
  return {link:`The trajectory gives the <b>IMU's</b> path. Lever arm and boresight carry each pose over to the laser. With ${P.lev} cm and ${P.bore} mdeg of error, the eastbound and westbound passes disagree by <b>${fmt(sep,1)} cm</b> at ${P.R} m. Calibration error is a trajectory error that flips direction with every turn.`};}
};
