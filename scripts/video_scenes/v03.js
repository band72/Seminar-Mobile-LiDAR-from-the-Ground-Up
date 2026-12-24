// Video 3 - Measuring Distance with Light : time there and back, cut in half; timestamps tie each range to the trajectory.
const SCENE={dur:24,
 caps:[["Flash and stopwatch","The scanner starts a stopwatch when it fires and stops it when the echo returns."],
  ["Cut it in half","The light went to the wall AND back, so distance = speed of light × time ÷ 2. About 30 cm per nanosecond of travel, 15 cm of range."],
  ["Which echo is which?","If the next flash leaves before the last echo is home, the scanner can't tell which flash came back. Raise the pulse rate or the distance."],
  ["The timestamp","Every flash also gets a time tag. That time picks WHERE the car was on the trajectory. A wrong clock puts a perfect range in the wrong place."]],
 sliders:[{key:"d",label:"Distance to wall",min:2,max:400,step:1,def:60,unit:"m"},
  {key:"prr",label:"Pulse rate",min:100,max:2000,step:50,def:500,unit:"kHz"},
  {key:"tn",label:"Stopwatch error",min:0,max:2,step:0.05,def:0,unit:"ns"},
  {key:"clk",label:"Time-tag (clock) error",min:0,max:10,step:0.5,def:0,unit:"ms"}],
 demo:{set:{d:250,prr:1000,tn:0.5,clk:5},msg:"At 1 MHz the scanner can only tell echoes apart out to 150 m, so the 250 m wall shows up in the wrong place. A 5 ms clock error at 20 m/s also slides every dot 10 cm along the road.",at:0.55},
 draw(t,P){
  const c=0.29979;const rt=2*P.d/c,amb=c/(2*P.prr*1e-6)/1e3*1e3; // ambiguity range m = c/(2 PRR)
  const ambR=299792458/(2*P.prr*1e3);const apparent=P.d>ambR?(P.d%ambR):P.d;
  // top: flash animation
  panel(10,10,940,170,'Time of flight');const x0=60,y0=110,wx=x0+P.d/400*840;
  box(wx,40,10,130,'#5b6b7b');txt(P.d+' m',wx+5,34,{c:C.mut,al:'center'});box(x0-30,y0-15,30,30,C.acc);
  const ph=(t*30)%1,out=ph<0.5,f=out?ph*2:2-ph*2;const px=x0+(wx-x0)*f;seg(x0,y0,wx,y0,'#ff6b6b22',2);
  dot(px,out?y0-6:y0+6,6,out?C.est:C.truth);
  txt('round trip: '+fmt(rt,1)+' ns  →  distance = 0.2998 m/ns × '+fmt(rt,1)+' ns ÷ 2 = '+fmt(P.d,2)+' m',40,160,{c:C.acc,sz:14});
  // middle: pulse train
  panel(10,190,940,150,'Pulse train: flashes (orange) and echoes (teal)');const T=1e6/P.prr; // ns between pulses
  const span=Math.max(5*T,rt+1.5*T),X=v=>40+v/span*880,yb=290;seg(40,yb,920,yb,'#445');
  for(let k=0;k*T<span;k++){seg(X(k*T),yb,X(k*T),yb-40,C.warn,3);const e=k*T+rt;if(e<span){seg(X(e),yb,X(e),yb-25,C.truth,3);}}
  txt('0',40,yb+16,{c:C.mut,sz:11});txt(fmt(span,0)+' ns',920,yb+16,{c:C.mut,sz:11,al:'right'});
  const ambig=P.d>ambR;txt('max range before echoes mix up = c ÷ (2 × pulse rate) = '+fmt(ambR,0)+' m',40,322,{c:ambig?C.est:C.mut,sz:13});
  if(ambig)txt('⚠ echo comes home after the NEXT flash: reported as '+fmt(apparent,1)+' m, not '+P.d+' m',935,208,{c:C.est,sz:13,b:1,al:'right'});
  // bottom: errors
  panel(10,350,460,140,'Range error from the stopwatch');const rErr=c*P.tn/2*100;
  hbar(24,384,430,'stopwatch error',P.tn,2,C.warn,'ns',130);hbar(24,412,430,'range error',rErr,30,rErr>5?C.est:C.truth,'cm',130);
  txt('1 ns of timing = 15 cm of range',24,464,{c:C.mut});
  panel(480,350,470,140,'The time tag picks the pose on the trajectory');const v=20,pErr=v*P.clk/1000*100;
  const tx0=500,tx1=930,ty=420;seg(tx0,ty,tx1,ty,C.truth,3);for(let i=0;i<=10;i++)seg(tx0+i*43,ty-5,tx0+i*43,ty+5,C.truth,1);
  const tp=tx0+215+((t*8)%1)*0,sh=Math.min(200,pErr*2.5);dot(tp,ty,6,C.truth);dot(tp-sh,ty,6,C.est);
  if(sh>2)arrow(tp,ty-16,tp-sh,ty-16,C.est,2);txt('trajectory (car at 20 m/s)',tx0,ty-22,{c:C.truth,sz:11});
  txt('clock error '+P.clk+' ms × 20 m/s = '+fmt(pErr,1)+' cm',500,462,{c:pErr>5?C.est:C.ink,sz:13,b:1});
  return {link:`The range itself is precise: ${P.tn} ns of stopwatch error is only <b>${fmt(rErr,1)} cm</b>. But every range also carries a <b>time tag</b> that looks up where the scanner was on the trajectory. A <b>${P.clk} ms</b> clock error at 20 m/s puts the whole shot <b>${fmt(pErr,1)} cm</b> along the road. Time is part of the trajectory.`};}
};
