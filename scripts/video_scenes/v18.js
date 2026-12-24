// Video 18 - Processing, QA/QC and Deliverables : remove lonely dots, thin to one per box, and check the trajectory first.
let PQ=null;
const SCENE={dur:26,
 caps:[["Lonely dots","A dot whose nearest neighbours are far away is usually dust, rain, a bird or a reflection. Remove it."],
  ["One dot per box","Thinning keeps one dot per little box. Boxes that are too big round off curbs and edges."],
  ["Ghosts","When two passes disagree, the curb appears twice. Each ghost has plenty of neighbours, so no filter can remove it."],
  ["Check the trajectory first","Ghosting is a trajectory problem. Check trajectory σ and pass-to-pass agreement BEFORE cleaning."]],
 sliders:[{key:"thr",label:"Lonely-dot distance",min:2,max:40,step:1,def:20,unit:"cm"},
  {key:"vox",label:"Box (voxel) size",min:1,max:30,step:1,def:4,unit:"cm"},
  {key:"mis",label:"Pass-to-pass mismatch",min:0,max:20,step:0.5,def:0,unit:"cm"}],
 demo:{set:{thr:20,vox:20,mis:8},msg:"20 cm boxes shave the 15 cm curb to a ramp, and an 8 cm trajectory mismatch draws the curb twice. The outlier filter can't touch the ghost.",at:0.85},
 setup(P){const r=rng(18);const pts=[];for(let i=0;i<220;i++){const a=r()*6.283,d=Math.abs(gauss(r))*28;pts.push([120+Math.cos(a)*d*1.6,140+Math.sin(a)*d,0]);}
  for(let i=0;i<14;i++)pts.push([20+r()*260,40+r()*200,1]);
  const prof=[];for(let i=0;i<300;i++){const x=r()*100;const z=(x<50?0:15)+gauss(r)*0.5;prof.push([x,z]);}PQ={pts,prof,r};},
 draw(t,P){
  // A outliers
  panel(10,10,300,300,'1  Lonely dots');let removed=0,lost=0;const S=1;
  for(const p of PQ.pts){let nn=1e9;for(const q of PQ.pts){if(q===p)continue;const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<nn)nn=d;}
   const cm=nn*1.0;const rem=cm>P.thr&&t>0.08;if(rem){removed++;if(!p[2])lost++;seg(p[0]+8,p[1]+28,p[0]+16,p[1]+36,C.est,2);seg(p[0]+16,p[1]+28,p[0]+8,p[1]+36,C.est,2);}else dot(p[0]+12,p[1]+32,2,p[2]?C.warn:C.pt);}
  txt('removed '+removed+' (real dots lost: '+lost+')',22,298,{c:lost>3?C.est:C.ink,sz:12,b:1});
  // B voxel thinning on a curb profile
  panel(320,10,300,300,'2  One dot per box (curb profile)');const X=x=>340+x*2.6,Z=z=>230-z*6;seg(340,Z(0),X(50),Z(0),'#556',1);seg(X(50),Z(0),X(50),Z(15),'#556',1);seg(X(50),Z(15),X(100),Z(15),'#556',1);
  const cells={};for(const p of PQ.prof){const k=Math.floor(p[0]/P.vox)+','+Math.floor(p[1]/P.vox);(cells[k]=cells[k]||[]).push(p);dot(X(p[0]),Z(p[1]),1.2,'#3a5a7a');}
  const kept=Object.values(cells).map(a=>[a.reduce((s,p)=>s+p[0],0)/a.length,a.reduce((s,p)=>s+p[1],0)/a.length]).sort((a,b)=>a[0]-b[0]);
  if(t>0.25){line(kept.map(p=>[X(p[0]),Z(p[1])]),C.acc,1.5);kept.forEach(p=>dot(X(p[0]),Z(p[1]),3,C.acc));}
  let edge=0;for(const p of kept)if(p[0]>50-P.vox&&p[0]<50+P.vox&&p[1]>2&&p[1]<13)edge++;
  txt('15 cm curb   kept '+kept.length+' of '+PQ.prof.length,334,270,{c:C.ink,sz:12});txt(edge?'edge rounded off: curb looks like a ramp':'curb edge kept sharp',334,292,{c:edge?C.est:C.truth,sz:12,b:1});
  // C ghost from trajectory mismatch
  panel(630,10,320,300,'3  Two passes over the same curb');const X2=x=>650+x*2.8,Z2=z=>230-z*6,off=P.mis;
  for(const p of PQ.prof.slice(0,150))dot(X2(p[0]),Z2(p[1]),1.6,C.pt);for(const p of PQ.prof.slice(150))dot(X2(p[0]),Z2(p[1]+off),1.6,C.warn);
  txt('blue = pass 1   orange = pass 2',644,52,{c:C.mut,sz:12});txt(off>2?'ghost: curb drawn twice, '+off+' cm apart':'passes agree',644,292,{c:off>2?C.est:C.truth,b:1,sz:12});
  // D QA summary
  panel(10,320,940,170,'4  QA/QC order of work');const steps=['Read the trajectory (σ, GNSS status)','Compare overlapping passes','Then remove lonely dots','Then thin / classify ground','Then test against checkpoints'];
  steps.forEach((s,i)=>{const x=24+i*186,on=t>0.75||i<Math.floor(t*6);box(x,350,176,50,on?'#1f3a30':'#1d2c3b',on?C.truth:'#334');txt((i+1)+'. '+s,x+8,372,{c:on?C.ink:C.mut,sz:11});});
  txt(off>2?'⚠ Pass-to-pass mismatch of '+off+' cm is a TRAJECTORY problem: reprocess the trajectory, don\u2019t filter.':'✓ Passes agree, so the trajectory is consistent and cleaning can go ahead.',24,440,{c:off>2?C.est:C.truth,b:1,sz:14});
  txt('Lonely-dot and thinning filters fix noise. They cannot fix a bad trajectory.',24,466,{c:C.mut,sz:13});
  return {link:`Cleaning tools fix <b>noise</b>: lonely dots and too many dots. They can't fix <b>geometry</b>. A ${P.mis} cm pass-to-pass mismatch comes from the trajectory, and each ghost has neighbours, so the filter keeps it. QA starts by reading the trajectory and comparing passes; only then clean, thin and test.`};}
};
