// Video 8 - Timing, GNSS and Motion Compensation : one clock; de-skewing; GPS + IMU team.
const SCENE={dur:26,
 caps:[["The car moves while the laser spins","One turn of the scanner takes 0.1 s. At highway speed the car moves metres during that turn."],
  ["De-skewing","Each dot is moved back to where the scanner really was at ITS instant, using the trajectory. Turn de-skew off and the building smears."],
  ["One clock","Laser, IMU, GPS and camera must share one clock. A clock offset picks the wrong pose for every dot."],
  ["GPS + IMU team","GPS never drifts but can disappear; the IMU never stops but drifts. Together they make a trajectory that is right everywhere."]],
 sliders:[{key:"v",label:"Car speed",min:0,max:30,step:1,def:20,unit:"m/s"},
  {key:"dsk",label:"De-skew",min:0,max:1,step:1,def:1,fmt:v=>v?'on':'off'},
  {key:"clk",label:"Clock offset",min:0,max:20,step:0.5,def:0,unit:"ms"},
  {key:"out",label:"GPS outage (tunnel)",min:0,max:40,step:1,def:15,unit:"s"}],
 demo:{set:{v:25,dsk:0,clk:10,out:30},msg:"De-skew off at 25 m/s: one 0.1 s turn smears the building by 2.5 m. Add a 10 ms clock offset and every dot slides another 25 cm.",at:0.3},
 draw(t,P){
  const S=17,ox=40,oy=215; // px per m
  panel(10,10,620,330,'Top view: three scanner turns (0.3 s)');
  const segs=[[12,-9,26,-9],[26,-9,26,-2],[26,-2,12,-2],[12,-2,12,-9],[2,5.5,30,5.5],[28,-2,32,-7]];
  for(const [px0,py0] of [[5,-3],[8,3],[15,3],[20,3.4],[31,3],[29,-1]]){segs.push([px0,py0,px0+0.5,py0],[px0+0.5,py0,px0+0.5,py0+0.5],[px0+0.5,py0+0.5,px0,py0+0.5],[px0,py0+0.5,px0,py0]);}
  g.strokeStyle='#3a4a5a';g.lineWidth=5;g.beginPath();for(const s of segs){g.moveTo(ox+s[0]*S,oy+s[1]*S);g.lineTo(ox+s[2]*S,oy+s[3]*S);}g.stroke();
  const K=240,REV=3,dt=0.1,swp=clamp(t/0.6,0,1);let mx=0;
  for(let k=0;k<K*REV*swp;k++){const rev=Math.floor(k/K),tk=k/K*dt,sx=P.v*tk,a=(k%K)/K*6.283;const h=raycast(sx,0,a,segs,32);if(!h)continue;
   const lx=h.x-sx,ly=h.y; // measured in the sensor frame
   const tPose=P.dsk?tk:rev*dt; // de-skew: pose at the dot's own time; off: pose at the start of its turn
   const px=P.v*(tPose+P.clk/1000)+lx,py=ly;mx=Math.max(mx,Math.hypot(px-h.x,py-h.y));dot(ox+px*S,oy+py*S,1.8,C.pt);}
  const cx=P.v*dt*REV*swp;car(ox+cx*S,oy,0,1.1);seg(ox,oy+18,ox+P.v*dt*S,oy+18,C.acc,2);txt('car moves '+fmt(P.v*dt,2)+' m in one turn',ox,oy+34,{c:C.acc,sz:12});
  txt('grey = real objects   blue = dots on the map',24,40,{c:C.mut,sz:12});txt('worst dot error '+fmt(mx*100,0)+' cm',620,40,{c:mx>0.05?C.est:C.truth,al:'right',b:1});
  // clock strip
  panel(640,10,310,330,'One clock for every sensor');const rows=[['Laser',0.004,C.pt],['IMU 200 Hz',0.005,C.truth],['GPS 10 Hz',0.1,C.acc],['Camera',0.05,C.pur]];
  rows.forEach((r,i)=>{const y=60+i*62;txt(r[0],652,y,{c:r[2],sz:12});const off=i===0?P.clk/1000:0;for(let tt=0;tt<0.2;tt+=r[1]){const x=652+((tt+off)/0.2)*280;if(x<940)seg(x,y+8,x,y+30,r[2],1.5);}});
  txt(P.clk>0?'laser clock is '+P.clk+' ms late':'all clocks agree',652,316,{c:P.clk>0?C.est:C.truth,b:1});
  // GPS + IMU team
  panel(10,350,940,140,'GPS + IMU: a perfect team');const ax=40,ay=470,aw=600,ah=90,T=60,o0=20,o1=o0+P.out;axes(ax,ay-ah,aw,ah,'time (s)','error');
  box(ax+o0/T*aw,ay-ah,Math.min(P.out,T-o0)/T*aw,ah,'#ffd16622');txt('tunnel',ax+(o0+Math.min(P.out,T-o0)/2)/T*aw,ay-ah+14,{c:C.acc,al:'center',sz:11});
  const gp=[],ip=[],tm=[];for(let s=0;s<=T;s+=0.5){const X=ax+s/T*aw;const inT=s>=o0&&s<=o1;if(!inT)gp.push([X,ay-8]);ip.push([X,ay-Math.min(ah,0.4*s*s/40)]);
   const tau=inT?s-o0:0;tm.push([X,ay-6-Math.min(ah,0.4*tau*tau/40)]);}
  line(ip,C.est,2,[5,4]);g.fillStyle=C.acc;for(const p of gp)g.fillRect(p[0]-1,p[1]-1,2,2);line(tm,C.truth,2.5);
  txt('·· GPS alone: gaps in the tunnel',660,400,{c:C.acc,sz:12});txt('┅ IMU alone: drifts away',660,422,{c:C.est,sz:12});txt('━ together: small bump, then fixed',660,444,{c:C.truth,sz:12});
  return {link:`Every dot's <b>time tag picks its pose</b> from the trajectory. With de-skew ${P.dsk?'on':'off'} at ${P.v} m/s the worst dot is <b>${fmt(mx*100,0)} cm</b> off${P.clk?`, including ${fmt(P.v*P.clk/10,1)} cm from the ${P.clk} ms clock offset`:''}. The trajectory has to be right in time as well as in space, and GPS + IMU together keep it right through a ${P.out} s tunnel.`};}
};
