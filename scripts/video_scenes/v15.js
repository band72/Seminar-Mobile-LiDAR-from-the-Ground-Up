// Video 15 - Ouster OS0 Case Study : resolution vs precision vs accuracy; point spacing; datasheet numbers.
const COLS=[512,1024,2048,4096],CHS=[32,64,128];let OSR=null;
const SCENE={dur:26,
 caps:[["Resolution","How small the marks are: the OS0 reports range in 0.1 cm steps (0.8 cm in the Low Data Rate profile)."],
  ["Precision","How much the answer wiggles when you measure the same wall again: ±0.25 cm close up to ±1.5 cm at the far end (1σ)."],
  ["Accuracy","Is the ruler the right length? A bias of ±1.25 cm on ordinary surfaces, ±2.5 cm on retroreflectors. Tiny marks can sit on a stretched ruler."],
  ["Point spacing","Spacing = range × angle step. Fewer columns or channels and a 10 cm pole falls between the dots."]],
 sliders:[{key:"R",label:"Range",min:1,max:75,step:1,def:20,unit:"m"},
  {key:"ci",label:"Columns per turn",min:0,max:3,step:1,def:1,fmt:v=>COLS[v]},
  {key:"hi",label:"Channels",min:0,max:2,step:1,def:2,fmt:v=>CHS[v]},
  {key:"retro",label:"Target",min:0,max:1,step:1,def:0,fmt:v=>v?'retroreflective':'ordinary (Lambertian)'},
  {key:"ldr",label:"Data profile",min:0,max:1,step:1,def:0,fmt:v=>v?'Low Data Rate (0.8 cm)':'standard (0.1 cm)'}],
 demo:{set:{R:60,ci:0,hi:0,retro:1,ldr:1},msg:"Far range, coarse settings, retro target: the dots are 74 cm apart, so the pole is missed, and the range error grows to about 3 cm.",at:0.8},
 setup(P){const r=rng(15);OSR=[];for(let i=0;i<12;i++)OSR.push(gauss(r));},
 draw(t,P){
  const q=P.ldr?0.8:0.1,sq=q/3.464,sp=0.25+(1.5-0.25)*clamp((P.R-1)/74,0,1)*(P.retro?1.4:1),b=P.retro?2.5:1.25;
  const tot=Math.sqrt(b*b+sp*sp+sq*sq);
  // three rulers
  panel(10,10,460,300,'Three different things');
  const ru=(y,lab,col,step,stretch)=>{box(30,y,420,26,'#3a3420');for(let x=0;x<=400;x+=step)seg(30+x*stretch,y,30+x*stretch,y+(x%(step*10)===0?16:9),col,1);txt(lab,30,y-6,{c:col,b:1,sz:12});};
  ru(52,'Resolution: marks every '+q+' cm (σ = q/√12 = '+fmt(sq,2)+' cm)',C.acc,q*10,1);
  txt('Precision: 10 repeats at '+P.R+' m wiggle ±'+fmt(sp,2)+' cm (1σ)',30,124,{c:C.pt,b:1,sz:12});seg(240,160,240,190,'#556',1);
  for(let i=0;i<10;i++)dot(240+OSR[i]*sp*12,150+i*5,4,C.pt);
  ru(226,'Accuracy: ruler stretched by '+b+' cm (bias)',C.est,10,1+b/100*4);
  txt('combined: √(bias² + precision² + resolution²) = '+fmt(tot,2)+' cm',30,296,{c:C.ink,b:1});
  // spacing on a wall
  panel(480,10,470,300,'Dots on a wall at '+P.R+' m');const dH=360/COLS[P.ci],dV=90/(CHS[P.hi]-1),sH=P.R*dH*D2R,sV=P.R*dV*D2R;
  const Sc=150/Math.max(0.5,Math.max(sH,sV)*3); // px per m: show ~3 spacings
  const wx=500,wy=40,ww=430,wh=230;box(wx,wy,ww,wh,'#1a2430');
  const poleX=wx+ww*0.55,poleW=Math.max(1.5,0.10*Sc);box(poleX,wy,poleW,wh,'#9aa9b766');
  let hits=0;for(let x=wx+4;x<wx+ww;x+=Math.max(2,sH*Sc))for(let y=wy+4;y<wy+wh;y+=Math.max(2,sV*Sc)){const on=x>=poleX&&x<=poleX+poleW;if(on)hits++;dot(x,y,2,on?C.acc:C.pt);}
  txt('spacing: '+fmt(sH*100,1)+' cm across × '+fmt(sV*100,1)+' cm up',494,296,{c:C.ink,b:1});txt(hits?'10 cm pole: hit by '+hits+' dots':'10 cm pole: MISSED',940,296,{c:hits?C.truth:C.est,al:'right',b:1});
  // bottom: range limits + trajectory
  panel(10,320,940,170,'What this means');
  hbar(24,348,560,'OS0 own error at this range',tot,10,tot>3?C.warn:C.pt,'cm',230);
  const trj=Math.max(1,0.08*P.R);hbar(24,374,560,'SLAM trajectory drift (illustrative)',trj,10,C.est,'cm',230);
  txt('Detection range: 75 m on 80% targets, 35 m on 10% targets (points EXIST, not necessarily accurate).',24,420,{c:P.R>35?C.warn:C.mut,sz:13});
  txt('Sparse dots also mean weaker scan matching (Video 11), and so a weaker trajectory.',24,446,{c:C.mut,sz:13});
  txt('Datasheet values from the module text; check the current Ouster datasheet.',24,472,{c:C.mut,sz:11});
  return {link:`At ${P.R} m the OS0's own error is about <b>${fmt(tot,1)} cm</b> (resolution, precision and accuracy are three different numbers). On a backpack or robot rig with no GNSS, the <b>trajectory</b> comes from SLAM, and SLAM needs dense, well-spread dots: at ${fmt(sH*100,0)} cm spacing ${hits?'the pole still gives scan matching something to grab':'small features vanish and scan matching, and so the trajectory, weakens'}.`};}
};
