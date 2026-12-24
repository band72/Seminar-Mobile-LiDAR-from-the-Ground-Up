// Video 20 - Professional Practice : careful habits; plan, protect and document the trajectory.
const SCENE={dur:26,
 caps:[["Agree before you start","Write down what will be delivered, in which datum, and how accurate it must be (RMSE, which standard)."],
  ["Plan the drive","Pick a time with good satellite geometry; slow down where GNSS will drop out (the overpass)."],
  ["Check where it's weak","The predicted trajectory σ shows where to add control and checkpoints."],
  ["Keep the originals, sign what you checked","Keep raw GNSS, IMU and scans so the trajectory can be reprocessed and defended. Sign only what you checked."]],
 sliders:[{key:"hr",label:"Start time",min:6,max:20,step:0.5,def:9,fmt:v=>{const h=Math.floor(v),m=v%1?'30':'00';return h+':'+m;}},
  {key:"v",label:"Speed through the overpass",min:5,max:25,step:1,def:20,unit:"m/s"},
  {key:"ctl",label:"Control target in the overpass",min:0,max:1,step:1,def:0,fmt:v=>v?'yes':'no'},
  {key:"raw",label:"Keep raw GNSS/IMU data",min:0,max:1,step:1,def:1,fmt:v=>v?'yes':'no'}],
 demo:{set:{hr:13.5,v:20,ctl:0,raw:0},msg:"Poor satellite geometry at 13:30, fast through the overpass, no control there and no raw data: the trajectory fails, and it can't be reprocessed or defended.",at:0.9},
 draw(t,P){
  const pdop=h=>1.4+0.9*Math.exp(-(((h-13.5)/1.2)**2))+0.5*Math.exp(-(((h-17.5)/0.8)**2));const pd=pdop(P.hr);
  // sky panel
  panel(10,10,300,230,'Satellite geometry (PDOP) by hour');const ax=36,ay=200,aw=250,ah=130;axes(ax,ay-ah,aw,ah,'hour','PDOP');
  const c=[];for(let h=6;h<=20;h+=0.25)c.push([ax+(h-6)/14*aw,ay-(pdop(h)-1)/2*ah]);line(c,C.pt,2);dot(ax+(P.hr-6)/14*aw,ay-(pd-1)/2*ah,6,pd>2?C.est:C.truth);
  txt('PDOP '+fmt(pd,1)+(pd>2?'  (poor)':'  (good)'),36,226,{c:pd>2?C.est:C.truth,b:1});
  // corridor + predicted sigma
  panel(320,10,630,230,'Predicted trajectory σ along a 2 km corridor');const L=2000,o0=900,ol=300,X=s=>340+s/L*590;
  box(X(o0),40,X(o0+ol)-X(o0),20,'#6a5a3a');txt('overpass 300 m',X(o0+ol/2),54,{c:C.ink,al:'center',sz:11});
  const tau=ol/P.v,sig=[];let mx=0;for(let s=0;s<=L;s+=10){let v=1.0*pd;if(s>=o0&&s<=o0+ol){const tt=(s-o0)/P.v;const u=P.ctl?Math.min(tt,Math.abs(tt-tau/2),tau-tt):Math.min(tt,tau-tt);v+=0.012*u*u*(P.ctl?1:1)+0.15*u;}sig.push([s,v]);mx=Math.max(mx,v);}
  const by=220,bh=140,top=Math.max(4,mx);seg(340,by-3/top*bh,930,by-3/top*bh,C.acc,1,[5,4]);txt('3 cm spec',932,by-3/top*bh+4,{c:C.acc,sz:10,al:'right'});
  line(sig.map(q=>[X(q[0]),by-q[1]/top*bh]),mx>3?C.est:C.truth,2);
  for(let s=67;s<L;s+=133)dot(X(s),by+8,3,C.pt);if(P.ctl)dot(X(o0+ol/2),by-4,6,C.est);
  txt('peak σ '+fmt(mx,1)+' cm  (outage '+fmt(tau,0)+' s)',340,236,{c:mx>3?C.est:C.truth,b:1,sz:12});txt('• checkpoints  ● control',930,236,{c:C.mut,sz:11,al:'right'});
  // habits checklist
  panel(10,250,940,240,'Careful habits');const ph=Math.floor(t*4);
  const habits=[['Right person in charge (PSM) and a written scope with accuracy, datum and standard',true],['Plan the sky: start time PDOP '+fmt(pd,1),pd<=2],['Slow down / add control where GNSS drops (overpass)',mx<=3],['Work safely (traffic, laser class)',true],['Keep originals: raw GNSS, IMU, scans, trajectory',!!P.raw],['Sign only what you checked yourself (checkpoint report)',mx<=3&&!!P.raw]];
  habits.forEach((h,i)=>{const show=i<=ph+2;if(!show)return;txt((h[1]?'✓ ':'✗ ')+h[0],30,284+i*30,{c:h[1]?C.truth:C.est,sz:14,b:1});});
  if(!P.raw)txt('Without raw data the trajectory can\u2019t be reprocessed or defended if questioned.',30,476,{c:C.warn,sz:13});
  return {link:`Much of professional practice is <b>protecting the trajectory</b>: plan good satellite geometry (PDOP ${fmt(pd,1)}), slow down or add control where GNSS drops out (peak σ <b>${fmt(mx,1)} cm</b> here), put checkpoints where the trajectory is weak, and ${P.raw?'keep':'<b>keep</b>'} the raw GNSS/IMU so the trajectory can be reprocessed and defended before you sign.`};}
};
