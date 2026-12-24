// Video 12 - Factor Graphs and LIO-SAM : rubber bands (measurements) between poses; GPS posts; the solver shares the pull.
let FG=null;const NN=13;
const SCENE={dur:26,
 caps:[["People in a row","Each person is where the car was at one moment (a pose). Start with the IMU/odometry guess: it drifts."],
  ["Rubber bands","Each band is a measurement: 'you two should be this far apart' (IMU, scan matching)."],
  ["Posts","GPS is a post: 'you belong here.' In the tunnel there are no posts."],
  ["Share the pull","The solver lets everyone wiggle until the pulling is shared fairly. The settled row is the trajectory."]],
 sliders:[{key:"bias",label:"Odometry bias",min:0,max:30,step:1,def:12,unit:"cm/step"},
  {key:"gn",label:"GPS noise",min:0,max:30,step:1,def:4,unit:"cm"},
  {key:"out",label:"GPS outage",min:0,max:9,step:1,def:4,unit:"poses"},
  {key:"w",label:"Trust in GPS",min:0.1,max:5,step:0.1,def:1,unit:"×"}],
 demo:{set:{bias:20,gn:3,out:7,w:1},msg:"A 7-pose outage: with no posts in the middle, the chain sags. As the bands relax, the GPS posts at both ends pull most of the sag out.",at:0.7},
 setup(P){const r=rng(21);const gps=[],z=[];const o0=Math.floor((NN-P.out)/2);
  for(let i=0;i<NN;i++){gps.push(!(i>=o0&&i<o0+P.out));z.push([gauss(r)*P.gn,gauss(r)*P.gn]);}
  const init=[];for(let i=0;i<NN;i++)init.push([gauss(r)*1,P.bias*i]); // dead-reckoned guess drifts sideways
  const odo=[];for(let i=0;i<NN-1;i++)odo.push([gauss(r)*1,P.bias]);   // measured step offsets (biased)
  const its=[init.map(p=>p.slice())];let x=init.map(p=>p.slice());const wo=1,wg=P.w;
  for(let k=0;k<80;k++){for(let i=0;i<NN;i++){let sx=0,sy=0,sw=0;
    if(i>0){sx+=wo*(x[i-1][0]+odo[i-1][0]);sy+=wo*(x[i-1][1]+odo[i-1][1]);sw+=wo;}
    if(i<NN-1){sx+=wo*(x[i+1][0]-odo[i][0]);sy+=wo*(x[i+1][1]-odo[i][1]);sw+=wo;}
    if(gps[i]){sx+=wg*z[i][0];sy+=wg*z[i][1];sw+=wg;}x[i]=[sx/sw,sy/sw];}its.push(x.map(p=>p.slice()));}
  FG={gps,z,its,odo};},
 draw(t,P){
  const k=Math.floor(clamp((t-0.6)/0.35,0,1)*80),x=FG.its[k],m0=Math.max(1,...FG.its[0].map(p=>Math.abs(p[1]))),K=Math.min(2.2,120/m0); // px per cm
  panel(10,10,940,330,'');const X=i=>70+i*68,Y0=170,Y=e=>Y0-e*K;
  txt('Factor graph (sideways errors × '+fmt(K*100/68*10,0)+')',20,28,{c:C.acc,b:1});seg(40,Y0,930,Y0,C.truth,1,[4,4]);txt('true path',930,Y0-6,{c:C.truth,sz:11,al:'right'});
  if(t>0.25)for(let i=0;i<NN-1;i++){const a=x[i],b=x[i+1];const st=Math.abs((b[1]-a[1])-FG.odo[i][1]);const col=st>8?C.est:st>3?C.warn:C.acc;
    const x1=X(i)+a[0]*K,y1=Y(a[1]),x2=X(i+1)+b[0]*K,y2=Y(b[1]);g.strokeStyle=col;g.lineWidth=2;g.beginPath();for(let s=0;s<=20;s++){const u=s/20;const px=lerp(x1,x2,u),py=lerp(y1,y2,u)+Math.sin(u*Math.PI*8)*4;s?g.lineTo(px,py):g.moveTo(px,py);}g.stroke();}
  for(let i=0;i<NN;i++){const px=X(i)+x[i][0]*K,py=Y(x[i][1]);
   if(t>0.45&&FG.gps[i]){const gx=X(i)+FG.z[i][0]*K,gy=Y(FG.z[i][1]);box(gx-3,gy-4,6,24,'#8a6d3b');seg(gx,gy,px,py,C.ink,1,[2,2]);}
   dot(px,py,8,C.pt);txt(String(i+1),px,py+4,{c:'#0b121a',sz:10,al:'center',b:1});}
  const o0=FG.gps.indexOf(false);if(t>0.45&&P.out>0){const a=X(o0)-30,b=X(o0+P.out-1)+30;box(a,40,b-a,24,'#ffd16622');txt('tunnel: no GPS posts',(a+b)/2,57,{c:C.acc,al:'center',sz:12});}
  const errs=x.map(p=>Math.hypot(p[0],p[1]));const rms=Math.sqrt(errs.reduce((s,e)=>s+e*e,0)/NN),mx=Math.max(...errs);
  txt(k===0?'starting guess (odometry only)':'solver iteration '+k,24,326,{c:C.acc,b:1});
  // bottom bars
  panel(10,350,940,140,'How far each pose is from the truth');for(let i=0;i<NN;i++){const h=Math.min(90,errs[i]*1.2);box(X(i)-14,470-h,28,h,errs[i]>5?C.est:C.truth);txt(fmt(errs[i],0),X(i),466-h,{c:C.ink,sz:10,al:'center'});}
  txt('RMS '+fmt(rms,1)+' cm   worst '+fmt(mx,1)+' cm',930,378,{c:C.ink,b:1,al:'right'});
  return {link:`The settled row of poses <b>is the trajectory</b>. Every sensor adds bands: IMU and scan matching between neighbours, GPS as posts. Right now RMS = <b>${fmt(rms,1)} cm</b>, worst = <b>${fmt(mx,1)} cm</b>, worst in the middle of the ${P.out}-pose outage, where only the bands hold the chain. More posts (or a loop closure) means a stiffer, truer trajectory.`};}
};
