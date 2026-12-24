// Video 6 - Rotation, Pose and Frames : pose = where + which way; unknown pitch moves far points.
function rot(p,r,pi,y){let [x,yy,z]=p;let c=Math.cos(r),s=Math.sin(r);[yy,z]=[yy*c-z*s,yy*s+z*c];c=Math.cos(pi);s=Math.sin(pi);[x,z]=[x*c+z*s,-x*s+z*c];c=Math.cos(y);s=Math.sin(y);[x,yy]=[x*c-yy*s,x*s+yy*c];return [x,yy,z];}
function pj(p){return [240+p[0]*9-p[1]*6,260+p[1]*3.5-p[2]*9+p[0]*2.5];}
const SCENE={dur:24,
 caps:[["Where you are","Position: x, y, z of the car on the map."],
  ["Which way you face","Attitude: roll (lean side to side), pitch (nose up/down) and yaw (turn left/right). Move the sliders."],
  ["Right-hand rule","Pointer finger X forward, middle finger Y left, thumb Z up. Every frame (sensor, car, map) uses it."],
  ["Pose many times a second","The car bumps, turns and leans, so the pose is recorded about 200 times a second. That list of poses is the trajectory."]],
 sliders:[{key:"roll",label:"Roll",min:-20,max:20,step:0.5,def:0,unit:"°"},
  {key:"pitch",label:"Pitch",min:-15,max:15,step:0.5,def:2,unit:"°"},
  {key:"yaw",label:"Yaw",min:-90,max:90,step:1,def:20,unit:"°"},
  {key:"R",label:"Distance to target",min:5,max:100,step:1,def:30,unit:"m"}],
 demo:{set:{roll:8,pitch:4,yaw:-30,R:60},msg:"4° of pitch the computer doesn't know about puts a point 60 m ahead 4.2 m too high or low. That is why the pose is part of every dot.",at:0.4},
 draw(t,P){
  const r=P.roll*D2R,pi=P.pitch*D2R,y=P.yaw*D2R;
  panel(10,10,470,330,'The car\u2019s pose (body axes)');
  // ground grid
  for(let k=-10;k<=10;k+=5){const a=pj([k,-10,0]),b=pj([k,10,0]),c=pj([-10,k,0]),d=pj([10,k,0]);seg(a[0],a[1],b[0],b[1],'#223',1);seg(c[0],c[1],d[0],d[1],'#223',1);}
  const V=[];for(const x of [-6,6])for(const yy of [-3,3])for(const z of [0,3])V.push(rot([x,yy,z],r,pi,y));const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for(const [a,b] of E){const A=pj(V[a]),B=pj(V[b]);seg(A[0],A[1],B[0],B[1],'#dfe7ee',2);}
  const O=pj(rot([0,0,3],r,pi,y));[[[12,0,3],'X',C.est],[[0,9,3],'Y',C.truth],[[0,0,11],'Z',C.pt]].forEach(q=>{const p=pj(rot(q[0],r,pi,y));arrow(O[0],O[1],p[0],p[1],q[2],2.5);txt(q[1],p[0]+5,p[1],{c:q[2],b:1});});
  txt('roll '+P.roll+'°   pitch '+P.pitch+'°   yaw '+P.yaw+'°',24,326,{c:C.acc,b:1});
  // right: unknown pitch error
  panel(490,10,460,330,'Why the pose matters: a target '+P.R+' m ahead');const gy=270,x0=530,x1=x0+P.R/100*380;
  seg(500,gy,940,gy,'#6b7b8b',2);sidecar(x0,gy,0.8);const sy=gy-25;
  const tz=sy-0;const dz=P.R*Math.sin(pi);const pxm=380/100;
  seg(x0,sy,x1,sy,C.truth,2);dot(x1,sy,6,C.truth);txt('true point',x1,sy+18,{c:C.truth,al:'center',sz:11});
  const ey=sy-dz*pxm*3;seg(x0,sy,x1,ey,C.est,2,[5,4]);dot(x1,ey,6,C.est);txt('if pitch is unknown',x1,ey-10,{c:C.est,al:'center',sz:11});
  txt('height error = distance × sin(pitch) = '+fmt(Math.abs(dz),2)+' m',504,60,{c:Math.abs(dz)>0.05?C.est:C.truth,b:1});txt('(vertical drawn ×3)',504,80,{c:C.mut,sz:11});
  // bottom: trajectory as a list of poses
  panel(10,350,940,140,'The trajectory = a pose, about 200 times a second');const n=Math.floor(clamp(t,0,1)*40);
  for(let i=0;i<=n;i++){const u=i/40,x=40+u*880,yy=430+30*Math.sin(u*6),hd=Math.atan2(30*6*Math.cos(u*6)/880,1)+ (i===n?y*0.3:0);
   g.save();g.translate(x,yy);g.rotate(hd);arrow(0,0,18,0,i===n?C.acc:C.pt,1.5);g.restore();}
  txt('each arrow: x, y, z + roll, pitch, yaw at one instant',40,480,{c:C.mut,sz:12});
  return {link:`<b>Pose = position + attitude</b>, and the trajectory is that pose stored about 200 times a second. Every dot needs the pose at its own instant. Here, <b>${P.pitch}°</b> of pitch that isn't known moves a point ${P.R} m ahead by <b>${fmt(Math.abs(dz),2)} m</b>. Attitude errors grow with distance.`};}
};
