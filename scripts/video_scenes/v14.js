// Video 14 - Error Propagation and Error Budgets : random vs systematic vs blunder; averaging; root-sum-square.
let DD=null;
const SCENE={dur:26,
 caps:[["Three kinds of error","Random = shaky hand (scattered). Systematic = crooked board (tight but shifted). Blunder = one dart in the wall."],
  ["Averaging","Average many tries: random error shrinks by √N, but the crooked board stays crooked."],
  ["Packing the backpack","An error budget lists every little thing that can move a dot."],
  ["Root-sum-square","Independent errors add like squares: total = √(a² + b² + c² …). The biggest item dominates, so fix that first."]],
 sliders:[{key:"sig",label:"Random spread",min:0,max:10,step:0.5,def:3,unit:"cm"},
  {key:"bias",label:"Systematic offset",min:0,max:10,step:0.5,def:2,unit:"cm"},
  {key:"N",label:"Passes averaged",min:1,max:16,step:1,def:1,unit:""},
  {key:"gnss",label:"GNSS error (trajectory)",min:0.5,max:10,step:0.5,def:2,unit:"cm"}],
 demo:{set:{sig:2,bias:6,N:16,gnss:5},msg:"Average 16 passes: random error drops to 0.5 cm, but the 6 cm systematic offset stays. In the budget, the 5 cm GNSS trajectory error dominates everything else.",at:0.9},
 setup(P){const r=rng(4);DD=[];for(let i=0;i<20;i++)DD.push([gauss(r),gauss(r)]);},
 draw(t,P){
  const n=Math.round(clamp(t/0.3,0,1)*20),K=5;
  const boards=[['random',P.sig,0,0],['systematic',0.8,P.bias,0],['blunder',1,0,1]];
  boards.forEach((b,j)=>{const x0=20+j*200,cx=x0+90,cy=120;panel(x0,10,190,220,b[0]);[70,48,26].forEach((rr,i)=>dot(cx,cy,rr,i%2?'#3a2430':'#24303c'));dot(cx,cy,4,C.acc);
   for(let i=0;i<n;i++){let x=cx+b[2]*K+DD[i][0]*b[1]*K,y=cy-b[2]*K*0.5+DD[i][1]*b[1]*K;if(b[3]&&i===13){x=cx+80;y=cy-70;}dot(x,y,3.5,b[3]&&i===13?C.est:C.pt);}
   txt(['practice shrinks it','fix the cause','throw it out'][j],x0+95,220,{c:C.mut,sz:12,al:'center'});});
  // averaging
  panel(620,10,330,220,'Averaging N passes');const ax=650,ay=200,aw=280,ah=140;axes(ax,ay-ah,aw,ah,'N','error (cm)');
  const tot=N=>Math.sqrt(P.sig*P.sig/N+P.bias*P.bias),mx=Math.max(1,tot(1));const c1=[],c2=[];
  for(let N=1;N<=16;N++){c1.push([ax+(N-1)/15*aw,ay-tot(N)/mx*ah]);c2.push([ax+(N-1)/15*aw,ay-P.bias/mx*ah]);}line(c1,C.pt,2);line(c2,C.est,1.5,[5,4]);
  dot(ax+(P.N-1)/15*aw,ay-tot(P.N)/mx*ah,5,C.acc);txt('N='+P.N+': '+fmt(tot(P.N),1)+' cm',ax+aw,ay-ah-4,{c:C.acc,al:'right',b:1});txt('floor = systematic',ax+4,ay-P.bias/mx*ah-6,{c:C.est,sz:11});
  // budget
  panel(10,240,940,250,'Error budget for one dot at 30 m (root-sum-square)');
  const items=[['GNSS position (trajectory)',P.gnss,C.est],['IMU attitude 0.01° × 30 m (trajectory)',0.52,C.est],['Timing 1 ms × 15 m/s (trajectory)',1.5,C.est],['Lever arm (calibration)',1.0,C.warn],['Boresight 0.01° × 30 m (calibration)',0.52,C.warn],['Range noise (laser)',1.0,C.pt],['Random spread / √N (above)',P.sig/Math.sqrt(P.N),C.pt],['Systematic offset (above)',P.bias,C.pur]];
  const rss=Math.sqrt(items.reduce((s,i)=>s+i[1]*i[1],0)),lin=items.reduce((s,i)=>s+i[1],0),big=items.reduce((a,b)=>b[1]>a[1]?b:a);
  const vis=clamp((t-0.5)/0.3,0,1)*items.length;
  items.forEach((it,i)=>{if(i<vis)hbar(24,262+i*22,560,it[0],it[1],Math.max(10,big[1]),it===big?C.bad:it[2],'cm',290);});
  // squares
  if(t>0.75){let x=610;const sc=8;for(const it of items){const s=it[1]*sc;box(x,470-s,s,s,it[2]+'aa');x+=s+3;}const S=rss*sc;g.strokeStyle=C.acc;g.lineWidth=2;g.strokeRect(940-S-8,470-S,S,S);
   txt('total = √(sum of squares) = '+fmt(rss,1)+' cm',600,268,{c:C.acc,b:1});txt('(simply adding would say '+fmt(lin,1)+' cm)',600,288,{c:C.mut,sz:12});txt('biggest: '+big[0].split(' (')[0],600,310,{c:C.bad,sz:12,b:1});}
  return {link:`Most of the budget is <b>trajectory</b>: GNSS, IMU attitude and timing (red), plus calibration (orange). These errors are <b>systematic over a pass</b>, so averaging passes won't remove them; control and better trajectory processing will. Total now <b>${fmt(rss,1)} cm</b>; the biggest item is ${big[0].split(' (')[0].toLowerCase()}.`};}
};
