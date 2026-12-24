// Video 2 - The Math Toolkit : sine/cosine, vectors, average and spread -> a trajectory is a chain of vectors.
let DARTS=[],NOISE=[];
const SCENE={dur:24,
 caps:[["Sine and cosine","Lean a stick on a wall. How far the foot is from the wall is the cosine; how high the top reaches is the sine. Move the angle."],
  ["Vectors","An arrow says how far and which way. Ten steps of 3 m, each one a vector, make a path."],
  ["Average and spread","Throw darts. The AVERAGE says where they landed; the SPREAD says how scattered. Good = on target AND tight."],
  ["Put it together","A trajectory is a chain of tiny vectors. Random spread wiggles it; a bias bends the WHOLE chain, and the end drifts."]],
 sliders:[{key:"ang",label:"Stick angle",min:5,max:85,step:1,def:35,unit:"°"},
  {key:"bias",label:"Bias (systematic)",min:0,max:10,step:0.5,def:0,unit:"°"},
  {key:"spread",label:"Spread (random)",min:0,max:10,step:0.5,def:2,unit:"°"}],
 demo:{set:{ang:60,bias:6,spread:1},msg:"A 6° bias with tiny spread: the darts are tight but off target, and the path bends away. A tight group can still be wrong.",at:0.8},
 setup(P){const r=rng(5);DARTS=[];NOISE=[];for(let i=0;i<30;i++)DARTS.push([gauss(r),gauss(r)]);for(let i=0;i<12;i++)NOISE.push(gauss(r));},
 draw(t,P){
  const ph=Math.min(3,Math.floor(t*4));
  // A: stick
  panel(10,10,300,300,'1  Sine and cosine');if(ph===0||ph===3){g.strokeStyle=C.acc;g.strokeRect(10.5,10.5,299,299);}
  const wx=270,gy=270,L=200,a=P.ang*D2R,fx=wx-L*Math.cos(a),ty=gy-L*Math.sin(a);
  seg(wx,40,wx,gy,'#6b7b8b',4);seg(30,gy,wx,gy,'#6b7b8b',3);seg(fx,gy,wx,ty,'#c9925a',6);
  arrow(fx,gy+14,wx,gy+14,C.truth,2);txt('across = cos = '+fmt(Math.cos(a),3),fx,gy+32,{c:C.truth,sz:12});
  arrow(wx+12,gy,wx+12,ty,C.pur,2);txt('up = sin = '+fmt(Math.sin(a),3),wx-10,ty-8,{c:C.pur,sz:12,al:'right'});
  txt(P.ang+'° = '+fmt(a,3)+' rad',30,60,{c:C.acc});txt('(1 rad = 57.3°: the "pizza slice")',30,78,{c:C.mut,sz:11});
  // B: vector chain (true vs biased) = dead reckoning
  panel(320,10,320,300,'2  Vectors make a path');if(ph===1||ph===3){g.strokeStyle=C.acc;g.strokeRect(320.5,10.5,319,299);}
  const n=Math.max(1,Math.round(clamp((t-0.25)/0.2,0,1)*10)+(t>=0.45?10:0)),steps=10,sc=9;let tx=340,ty2=250,ex=340,ey=250;const tp=[[tx,ty2]],ep=[[ex,ey]];
  for(let i=0;i<Math.min(n,steps);i++){const h=-20*D2R-i*4*D2R,he=h-(P.bias+P.spread*NOISE[i])*D2R*(i+1)/1.5;
   const nx=tx+3*sc*Math.cos(h),ny=ty2+3*sc*Math.sin(h);arrow(tx,ty2,nx,ny,C.truth,2);tx=nx;ty2=ny;tp.push([tx,ty2]);
   const mx=ex+3*sc*Math.cos(he),my=ey+3*sc*Math.sin(he);ep.push([mx,my]);ex=mx;ey=my;}
  line(ep,C.est,2,[5,4]);ep.forEach(p=>dot(p[0],p[1],2.5,C.est));
  const endErr=Math.hypot(ex-tx,ey-ty2)/sc;txt('each arrow = 3 m and a direction',336,40,{c:C.mut,sz:12});
  txt('━ true path   ┅ with bias + spread',336,58,{c:C.mut,sz:12});txt('end is off by '+fmt(endErr,1)+' m',336,290,{c:endErr>1?C.est:C.truth,b:1});
  // C: darts
  panel(650,10,300,300,'3  Average and spread');if(ph===2||ph===3){g.strokeStyle=C.acc;g.strokeRect(650.5,10.5,299,299);}
  const cx=800,cy=170;[110,80,50,20].forEach((r,i)=>{dot(cx,cy,r,i%2?'#3a2430':'#24303c');});dot(cx,cy,5,C.acc);
  const nd=Math.round(clamp((t-0.45)/0.25,0,1)*30)+(t>=0.7?0:0);let sx=0,sy=0;const k=7;
  for(let i=0;i<nd;i++){const x=cx+P.bias*k+DARTS[i][0]*P.spread*k*0.8,y=cy-P.bias*k*0.4+DARTS[i][1]*P.spread*k*0.8;dot(x,y,3.5,C.pt);sx+=x;sy+=y;}
  if(nd>2){const mx=sx/nd,my=sy/nd;seg(mx-9,my,mx+9,my,C.est,3);seg(mx,my-9,mx,my+9,C.est,3);ring(mx,my,Math.max(2,P.spread*k*0.8),C.est,1.5,[4,3]);
   txt('average is '+fmt(Math.hypot(mx-cx,my-cy)/k,1)+' off target',662,290,{c:C.ink,sz:12});txt('spread (1σ) '+fmt(P.spread,1),830,290,{c:C.mut,sz:12});}
  // bottom summary
  panel(10,320,940,170,'4  Why surveyors care: a trajectory is a chain of vectors');
  const bars=[['Random spread  (wiggles, partly averages out)',P.spread,10,C.pt],['Bias  (bends every step the same way)',P.bias,10,C.est]];
  bars.forEach((b,i)=>hbar(24,350+i*28,620,b[0],b[1],b[2],b[3],'°',300));
  txt('Each step: Δx = d·cos(heading), Δy = d·sin(heading). Add 10 steps and the small errors add up.',24,430,{c:C.ink});
  txt('After 30 m the path end is off by '+fmt(endErr,1)+' m.',24,456,{c:endErr>1?C.est:C.truth,b:1,sz:15});
  return {link:`A trajectory is built from the same tools: each tiny step is a <b>vector</b> (distance × cos and sin of the heading). Random spread wiggles the path; a <b>${P.bias}° bias</b> bends every step the same way, so after 30 m the end is <b>${fmt(endErr,1)} m</b> off. Bias is the dangerous one, because averaging can’t remove it.`};}
};
