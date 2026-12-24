// Video 16 - Choosing an IMU : compass+steps drifts; "you are here" GNSS messages keep the trajectory on the block.
let IM=null;
function blk(s){const segs=[[200,0],[150,90],[200,180],[150,270]];let x=0,y=0,d=s%700;for(const [L,h] of segs){const a=h*D2R;if(d<=L)return [x+d*Math.cos(a),y+d*Math.sin(a),a];x+=L*Math.cos(a);y+=L*Math.sin(a);d-=L;}return [0,0,0];}
const SCENE={dur:26,
 caps:[["Three systems, one lap","Same 70 s lap at 10 m/s: an AHRS (compass + step-counter), a MEMS GNSS/INS and a tactical GNSS/INS."],
  ["Compass and steps","The AHRS heading comes from a magnetometer. Steel (the bridge) fools it, and nothing pulls the position back."],
  ["'You are here' messages","RTK GNSS tells the INS where it is every second (about 2 cm), so drift can't build up."],
  ["The tunnel test","In a GNSS outage the INS is on its own: a better gyro means less drift. This is where IMU grade earns its price."]],
 sliders:[{key:"out",label:"GNSS outage",min:0,max:40,step:1,def:20,unit:"s"},
  {key:"mag",label:"Steel bridge fools compass by",min:0,max:20,step:1,def:8,unit:"°"},
  {key:"rtk",label:"RTK accuracy",min:1,max:5,step:0.5,def:2,unit:"cm"}],
 demo:{set:{out:35,mag:15,rtk:2},msg:"A 35 s outage: the MEMS GNSS/INS drifts by about a metre, the tactical unit by a few centimetres, and the compass system is metres off after the bridge.",at:0.95},
 setup(P){const n=700,o0=25,o1=o0+P.out;IM=[];const r=rng(16);let ahE=0,ah=[0,0];
  for(let i=0;i<=n;i++){const tt=i/10,[x,y,h]=blk(tt*10);
   // AHRS: heading error from magnetic disturbance on the bridge (s 240..300 m) and slow drift; position integrates it
   const onBridge=tt*10>240&&tt*10<300;const he=(onBridge?P.mag:0.3*Math.sin(tt/9))*D2R;ah=[ah[0]+10*0.1*(Math.cos(h+he)-Math.cos(h)),ah[1]+10*0.1*(Math.sin(h+he)-Math.sin(h))];
   const inO=tt>=o0&&tt<=o1,tau=inO?tt-o0:0;const dr=(g,a)=>0.5*a*9.81e-3*tau*tau+0.5*10*g*D2R/3600*tau*tau;
   const mem=inO?dr(8,0.04):P.rtk/100*Math.abs(gauss(r)),tac=inO?dr(1,0.01):P.rtk/100*Math.abs(gauss(r));
   IM.push({tt,x,y,h,inO,ah:[...ah],mem,tac});}},
 draw(t,P){
  const n=IM.length-1,i=Math.floor(clamp(t,0,1)*n),s=IM[i];
  panel(10,10,560,480,'The block (AHRS true scale, INS errors ×10)');const X=x=>80+x*2.2,Y=y=>390-y*2.2,K=10;
  const full=[];for(let k=0;k<=700;k+=10){const q=blk(k);full.push([X(q[0]),Y(q[1])]);}line(full,'#2a3a48',10);
  box(X(240),Y(0)-10,X(300)-X(240),20,'#6a5a3a');txt('steel bridge',X(270),Y(0)+26,{c:C.warn,al:'center',sz:11});
  const pa=[],pm=[],pt=[];for(let k=0;k<=i;k++){const q=IM[k],nx=-Math.sin(q.h),ny=Math.cos(q.h);pa.push([X(q.x+q.ah[0]),Y(q.y+q.ah[1])]);pm.push([X(q.x+nx*q.mem*K),Y(q.y+ny*q.mem*K)]);pt.push([X(q.x-nx*q.tac*K),Y(q.y-ny*q.tac*K)]);
   if(q.inO&&k%5===0)dot(X(q.x),Y(q.y),3,C.acc);}
  line(pa,C.warn,2);line(pm,C.est,2);line(pt,C.truth,2);car(X(s.x),Y(s.y),-s.h,1);
  if(!s.inO&&i%10<5){ring(X(s.x),Y(s.y),14,C.pt,1.5);txt('you are here',X(s.x)+16,Y(s.y)-10,{c:C.pt,sz:11});}
  txt('yellow dots = no GNSS (tunnel)',24,480,{c:C.acc,sz:11});
  // right: errors
  panel(580,10,370,480,'Trajectory error right now');const ea=Math.hypot(s.ah[0],s.ah[1]);
  hbar(594,50,350,'AHRS (compass + steps)',ea*100,Math.max(50,ea*100),C.warn,'cm',150);hbar(594,80,350,'MEMS GNSS/INS (8°/h)',s.mem*100,Math.max(50,ea*100),C.est,'cm',150);hbar(594,110,350,'tactical GNSS/INS (~1°/h)',s.tac*100,Math.max(50,ea*100),C.truth,'cm',150);
  const ax=610,ay=330,aw=320,ah=160,mx=Math.max(0.05,...IM.map(q=>Math.max(q.mem,q.tac)));axes(ax,ay-ah,aw,ah,'time (s)','INS error');
  const lm=[],lt=[];for(let k=0;k<=n;k+=4){lm.push([ax+k/n*aw,ay-IM[k].mem/mx*ah]);lt.push([ax+k/n*aw,ay-IM[k].tac/mx*ah]);}line(lm,C.est,1.5);line(lt,C.truth,1.5);seg(ax+i/n*aw,ay-ah,ax+i/n*aw,ay,'#fff',1);
  txt('peak in outage: MEMS '+fmt(mx*100,0)+' cm',594,370,{c:C.est,b:1});txt('tactical '+fmt(Math.max(...IM.map(q=>q.tac))*100,1)+' cm',594,394,{c:C.truth,b:1});
  txt('Keep magnetometers away from steel, motors, bridges.',594,440,{c:C.mut,sz:12});txt('GQ7-class RTK: about 1 cm + 1 ppm (datasheet).',594,462,{c:C.mut,sz:12});
  return {link:`Choosing an IMU is choosing <b>how well the trajectory survives without GNSS</b>. With RTK messages every second, both INS units stay near ${P.rtk} cm. In a ${P.out} s outage the MEMS unit drifts to about <b>${fmt(Math.max(...IM.map(q=>q.mem))*100,0)} cm</b> and the tactical unit to about <b>${fmt(Math.max(...IM.map(q=>q.tac))*100,1)} cm</b>. A compass-only AHRS never gets corrected, and the bridge bends its whole path.`};}
};
