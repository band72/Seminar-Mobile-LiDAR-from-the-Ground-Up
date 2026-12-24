// Video 1 - What Is LiDAR? : flash out, echo back, every echo is a dot, and every dot hangs on the trajectory.
const GY=420, PX=0.05; // ground line, metres per pixel
const WORLD=[[0,GY,960,GY],[80,GY,80,300],[260,GY,260,300],[80,300,170,230],[170,230,260,300],
 [474,GY,474,300],[486,GY,486,300],[474,300,486,300]];
(function(){const cx=760,cy=285,r=60;for(let k=0;k<10;k++){const a=k/10*6.283,b=(k+1)/10*6.283;WORLD.push([cx+r*Math.cos(a),cy+r*0.8*Math.sin(a),cx+r*Math.cos(b),cy+r*0.8*Math.sin(b)]);}
 WORLD.push([752,GY,752,330],[768,GY,768,330]);})();
let HITS=[];
const SCENE={dur:26,
 caps:[["Flash goes out","The scanner on the car fires a flash of laser light, thousands of times a second."],
  ["Echo comes back","The flash bounces off the house and returns. The stopwatch time tells the distance."],
  ["Every echo is a dot","Each echo becomes one dot. Millions of dots make a 3-D point cloud."],
  ["Where was the scanner?","The car is moving, so every dot also needs WHERE the scanner was and WHICH WAY it faced. That is the trajectory. Raise the trajectory error and watch the house blur."]],
 sliders:[{key:"err",label:"Trajectory error",min:0,max:100,step:1,def:0,unit:"cm"},
  {key:"dens",label:"Flashes per sweep",min:3,max:16,step:1,def:8,unit:""}],
 demo:{set:{err:60,dens:12},msg:"60 cm of trajectory error. The laser measured every distance perfectly, yet the house is drawn double and blurry.",at:0.55},
 setup(P){HITS=[];const N=260;for(let i=0;i<=N;i++){const u=i/N,cx=300+340*u,sy=GY-31;
   for(let k=0;k<P.dens;k++){const a=0.92*Math.PI+(k+0.5)/P.dens*1.16*Math.PI+(i%3)*0.04;const h=raycast(cx,sy,a,WORLD,700);if(h)HITS.push({i,x:h.x,y:h.y,sx:cx,sy});}}},
 draw(t,P){
  const N=260,cur=Math.floor(t*N),u=cur/N,cx=300+340*u,sy=GY-31;
  const ev=i=>{const s=i/N;return [P.err/100/PX*Math.sin(s*9.4),P.err/100/PX*0.6*Math.cos(s*6.1)];};
  // world
  box(0,GY,960,80,'#1a2430');g.strokeStyle='#5b6b7b';g.lineWidth=2;g.beginPath();for(const s of WORLD){g.moveTo(s[0],s[1]);g.lineTo(s[2],s[3]);}g.stroke();
  txt('house',170,450,{c:C.mut,al:'center'});txt('pole',480,450,{c:C.mut,al:'center'});txt('tree',760,450,{c:C.mut,al:'center'});
  // dots (placed with the ESTIMATED pose)
  const showDots=t>0.45;for(const h of HITS){if(h.i>cur||!showDots)continue;const e=ev(h.i);dot(h.x+e[0],h.y+e[1],2,C.pt);}
  // live pulse on one ray
  const ph=(t*N*0.35)%1;let hit=null;for(let j=0;j<12&&!hit;j++){const a=1.05*Math.PI+(((Math.floor(t*N*0.35)+j)*5)%12)/12*0.9*Math.PI;hit=raycast(cx,sy,a,WORLD,700);}
  if(hit){const out=ph<0.5,f=out?ph*2:2-ph*2,px=cx+(hit.x-cx)*f,py=sy+(hit.y-sy)*f;seg(cx,sy,hit.x,hit.y,'#ff6b6b33',1);
   dot(px,py,5,out?C.est:C.truth);const d=hit.d*PX;
   panel(18,20,300,96,'Stopwatch');txt((out?'flash going out':'echo coming back'),30,50,{c:out?C.est:C.truth});
   txt('round trip = '+fmt(2*d/0.2998,0)+' ns',30,74);txt('distance = speed of light × time ÷ 2 = '+fmt(d,2)+' m',30,98,{c:C.acc,sz:12});}
  // car and ghost (estimated) car
  const e=ev(cur);if(P.err>0)sidecar(cx+e[0],GY+e[1],1,C.est,true);sidecar(cx,GY,1);
  // trajectory line
  const tr=[],te=[];for(let i=0;i<=cur;i+=2){const x=300+340*i/N,ee=ev(i);tr.push([x,GY-31]);te.push([x+ee[0],GY-31+ee[1]]);}
  line(tr,C.truth,2);if(P.err>0)line(te,C.est,1.5,[5,4]);
  panel(640,20,300,96,'Point cloud');txt(HITS.filter(h=>h.i<=cur&&showDots).length+' dots so far',652,50);
  txt('━ true path of the scanner',652,74,{c:C.truth,sz:12});txt('┅ path the computer believes',652,94,{c:C.est,sz:12});
  return {link:`Each dot = <b>where the scanner was</b> + which way it pointed + distance. Trajectory error now: <b>${P.err} cm</b>, so dots move by up to ${P.err} cm${P.err>20?', and the house is drawn double':''}. A perfect laser cannot fix a wrong trajectory.`};}
};
