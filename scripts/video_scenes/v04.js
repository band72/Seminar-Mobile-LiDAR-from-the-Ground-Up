// Video 4 - The Laser Beam and the Echo : the spot grows with distance, edges give two echoes, far = dim.
const SCENE={dur:24,
 caps:[["The spot grows","A laser spreads slowly. Twice as far = twice as wide a spot. Move the distance and divergence."],
  ["Edges: two echoes","When the spot is wider than a pole, part hits the pole and part hits the wall behind: two echoes, and a dot can land in between."],
  ["Far is dim","Twice as far is about one quarter as bright. Dark or wet surfaces send back even less."],
  ["Spot plus pose","A tiny tilt error in the trajectory moves the WHOLE spot, and that shift also grows with distance."]],
 sliders:[{key:"R",label:"Distance to pole",min:5,max:150,step:1,def:30,unit:"m"},
  {key:"div",label:"Beam divergence",min:0.2,max:5,step:0.1,def:0.5,unit:"mrad"},
  {key:"ref",label:"Surface reflectivity",min:5,max:95,step:1,def:50,unit:"%"},
  {key:"att",label:"Trajectory tilt error",min:0,max:50,step:1,def:0,unit:"mdeg"}],
 demo:{set:{R:120,div:3,ref:10,att:30},msg:"At 120 m a 3 mrad beam makes a 36 cm spot, wider than the 10 cm pole, so it returns two echoes. A 30 mdeg tilt error moves the spot another 6 cm.",at:0.75},
 draw(t,P){
  const D=P.R*P.div/10; // footprint cm
  const shift=P.R*P.att*1.745e-5*100; // cm
  panel(10,10,940,250,'Side view (spot size exaggerated)');const x0=40,y0=135,xp=x0+P.R/150*720,xw=xp+70;
  const half=clamp(D*0.6,1.5,90),sh=clamp(shift*0.6,0,80);
  g.fillStyle='#ffd16633';g.beginPath();g.moveTo(x0,y0);g.lineTo(xw,y0-half*(xw-x0)/(xp-x0)+sh);g.lineTo(xw,y0+half*(xw-x0)/(xp-x0)+sh);g.fill();
  box(x0-24,y0-10,24,20,C.acc);box(xp-3,40,6,200,'#9aa9b7');txt('pole 10 cm',xp,34,{c:C.mut,al:'center',sz:11});box(xw,30,12,215,'#5b6b7b');txt('wall',xw+6,24,{c:C.mut,al:'center',sz:11});
  ring(xp,y0+sh,half,C.acc,2);if(P.att>0)ring(xp,y0,half,C.mut,1,[3,3]);
  txt('spot at '+P.R+' m = '+fmt(D,1)+' cm wide',40,232,{c:C.acc,b:1});txt('(distance × divergence)',230,232,{c:C.mut,sz:12});
  // waveform
  panel(10,270,460,220,'Echo waveform');const onPole=clamp(10/Math.max(D,0.01),0,1),sig=P.ref/100;
  const A1=onPole*sig*(30/P.R)**2,A2=(1-onPole)*sig*(30/(P.R+3.5))**2,mx=Math.max(A1,A2,1e-9);const ax=30,ay=460,aw=420,ah=150;
  axes(ax,ay-ah,aw,ah,'time →','strength');const pk=(c,A)=>{const pts=[];for(let i=0;i<=200;i++){const x=i/200;pts.push([ax+x*aw,ay-ah*A/mx*0.9*Math.exp(-(((x-c)/0.03)**2))]);}return pts;};
  const w1=pk(0.35,A1),w2=pk(0.6,A2);line(w1,C.acc,2);line(w2,C.pt,2);
  txt('pole echo',ax+0.35*aw,ay-ah*A1/mx*0.9-8,{c:C.acc,al:'center',sz:11});if(A2>0.01*mx)txt('wall echo',ax+0.6*aw,ay-ah*A2/mx*0.9-8,{c:C.pt,al:'center',sz:11});
  txt(onPole<1?'two echoes: spot wider than the pole':'one echo: spot fits on the pole',30,486,{c:onPole<1?C.warn:C.truth,sz:12});
  // brightness
  panel(480,270,470,220,'Brightness of the echo');const b=sig*(10/P.R)**2*100;
  hbar(494,305,440,'strength vs. 10 m',Math.min(100,(10/P.R)**2*100),100,C.acc,'%',120);hbar(494,328,440,'× reflectivity',P.ref,100,C.pt,'%',120);
  txt('twice as far → ¼ as bright (1 / distance²)',494,372,{c:C.ink});
  txt('white paint ≈ 80%, asphalt ≈ 10%, wet = less',494,394,{c:C.mut,sz:12});
  txt('tilt error moves the spot by '+fmt(shift,1)+' cm',494,438,{c:shift>5?C.est:C.truth,b:1,sz:14});
  txt('(distance × tilt angle; grows with range, like the spot)',494,460,{c:C.mut,sz:12});
  return {link:`A dot is really a <b>${fmt(D,1)} cm spot</b>, and its location comes from the trajectory's position and tilt. A <b>${P.att} mdeg</b> tilt error at ${P.R} m moves the whole spot <b>${fmt(shift,1)} cm</b>. Spot size and trajectory tilt error both grow with distance, so far dots are the least certain.`};}
};
