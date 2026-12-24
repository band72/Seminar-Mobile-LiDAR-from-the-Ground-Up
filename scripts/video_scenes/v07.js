// Video 7 - The IMU : feels every push and turn; integrating bias makes the trajectory drift with time squared.
let SIM=null;
function lapPos(s){ // 700 m rounded-rectangle lap, s in metres
 const L=[200,150,200,150];let x=0,y=0,h=0,d=s%700;const segs=[[200,0],[150,90],[200,180],[150,270]];
 for(const [len,hd] of segs){if(d<=len){const a=hd*D2R;return [x+d*Math.cos(a),y+d*Math.sin(a),a];}const a=hd*D2R;x+=len*Math.cos(a);y+=len*Math.sin(a);d-=len;}return [0,0,0];}
const SCENE={dur:26,
 caps:[["Six feelers","An IMU has three push-feelers (accelerometers) and three spin-feelers (gyroscopes). Watch them react as the car speeds up and turns."],
  ["Adding it all up","Add up pushes to get speed, add up speed to get position, add up spins to get heading. Many times a second."],
  ["Tiny mistakes add up","A tiny bias is added up too. Heading error grows with time; position error grows with time SQUARED."],
  ["It needs help","Like walking with your eyes closed: the guess gets worse. GPS or the laser must keep it on track (Modules 8, 10, 16)."]],
 sliders:[{key:"gb",label:"Gyro bias",min:0,max:50,step:0.5,def:8,unit:"°/h"},
  {key:"ab",label:"Accelerometer bias",min:0,max:1,step:0.01,def:0.04,unit:"mg"},
  {key:"T",label:"Time without help",min:10,max:70,step:1,def:70,unit:"s"}],
 demo:{set:{gb:30,ab:0.3,T:70},msg:"A cheaper IMU (30°/h, 0.3 mg) with no help for one 70 s lap: the trajectory ends many metres off.",at:0.95},
 setup(P){const dt=0.1,v=10,n=Math.round(P.T/dt);const gb=P.gb*D2R/3600,ab=P.ab*9.80665e-3;SIM=[];
  let ex=0,ey=0,vx=0;for(let i=0;i<=n;i++){const tt=i*dt,[x,y,h]=lapPos(v*tt);const dh=gb*tt;
   // along-track error from accel bias, cross-track from heading error
   const along=0.5*ab*tt*tt;ex+=v*(Math.cos(h+dh)-Math.cos(h))*dt;ey+=v*(Math.sin(h+dh)-Math.sin(h))*dt;
   SIM.push({t:tt,x,y,h,ex:ex+along*Math.cos(h),ey:ey+along*Math.sin(h),eg:v*gb*tt*tt/2,ea:along});}},
 draw(t,P){
  const n=SIM.length-1,i=Math.floor(clamp(t,0,1)*n),s=SIM[i];
  // map
  panel(330,10,620,330,'');const X=x=>420+x*2.1,Y=y=>300-y*1.45,mE=Math.max(...SIM.map(q=>Math.hypot(q.ex,q.ey)),0.01);let K=1;for(const k of [1,2,5,10,20,50])if(k*mE<=22)K=k;
  const tr=[],es=[];for(let k=0;k<=i;k++){tr.push([X(SIM[k].x),Y(SIM[k].y)]);es.push([X(SIM[k].x+SIM[k].ex*K),Y(SIM[k].y+SIM[k].ey*K)]);}
  const full=[];for(let k=0;k<=700;k+=10){const q=lapPos(k);full.push([X(q[0]),Y(q[1])]);}line(full,'#2a3a48',8);
  txt('One lap at 10 m/s (errors drawn ×'+K+')',340,28,{c:C.acc,b:1});line(tr,C.truth,2.5);line(es,C.est,2,[5,4]);car(X(s.x),Y(s.y),-s.h,1);
  const err=Math.hypot(s.ex,s.ey);txt('━ real path   ┅ IMU’s guess',344,322,{c:C.mut,sz:12});txt('t = '+fmt(s.t,0)+' s   off by '+fmt(err,2)+' m',940,322,{c:err>0.05?C.est:C.truth,al:'right',b:1});
  // feelers
  panel(10,10,310,330,'Six feelers (live)');const nxt=SIM[Math.min(n,i+1)],turn=((nxt.h-s.h+Math.PI*3)%(Math.PI*2)-Math.PI)/0.1;
  const accl=10*turn,spin=turn/D2R;const items=[['push forward',0.1*Math.sin(s.t*0.7),1,'g'],['push sideways',accl/9.81,1,'g'],['push up',1,1.2,'g'],['spin roll',0.5*Math.sin(s.t*2),5,'°/s'],['spin pitch',0.4*Math.sin(s.t*1.3),5,'°/s'],['spin yaw',spin,30,'°/s']];
  items.forEach((it,k)=>{const y=50+k*44;txt(it[0],22,y,{c:k<3?C.est:C.truth,sz:12});box(22,y+6,280,14,'#223344');const w=clamp(it[1]/it[2],-1,1)*140;box(162+Math.min(0,w),y+6,Math.abs(w),14,k<3?C.est:C.truth);seg(162,y+4,162,y+22,'#667',1);txt(fmt(it[1],2)+' '+it[3],300,y,{c:C.ink,sz:11,al:'right'});});
  // error growth
  panel(10,350,940,140,'Error grows with time²');const ax=40,ay=470,aw=560,ah=95,mx=Math.max(0.1,SIM[n].eg+SIM[n].ea);
  axes(ax,ay-ah,aw,ah,'time (s)','error (m)');const pg=[],pa=[];for(let k=0;k<=n;k+=3){pg.push([ax+SIM[k].t/P.T*aw,ay-SIM[k].eg/mx*ah]);pa.push([ax+SIM[k].t/P.T*aw,ay-SIM[k].ea/mx*ah]);}
  line(pg,C.truth,2);line(pa,C.est,2);seg(ax+s.t/P.T*aw,ay-ah,ax+s.t/P.T*aw,ay,'#fff',1);
  txt('gyro bias part: '+fmt(s.eg,2)+' m',630,400,{c:C.truth,b:1});txt('accel bias part: '+fmt(s.ea,2)+' m',630,424,{c:C.est,b:1});
  txt('Course check (GX5, 70 s lap): ≈0.96 m + 0.95 m',630,456,{c:C.mut,sz:12});
  return {link:`Between GPS fixes, and in tunnels, <b>the IMU IS the trajectory</b>. It adds up thousands of readings, so its bias is added up too: after ${fmt(s.t,0)} s with no help the trajectory is off by <b>${fmt(err,2)} m</b>, and doubling the time quadruples the error. That's why the IMU needs GPS or the laser to stay on track.`};}
};
