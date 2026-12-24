// Video 10 - SLAM : make the map and find yourself on it; drift; loop closure fixes the whole path.
const WALLS=[[0,0,40,0],[40,0,40,24],[40,24,0,24],[0,24,0,0],[14,8,26,8],[26,8,26,16],[26,16,14,16],[14,16,14,8],[0,16,5,16],[35,8,40,8],[20,0,20,2.5],[20,24,20,21.5],[9,8,9,11]];
const PATH=[[7,4.5],[33,4.5],[33,19.5],[7,19.5],[7,4.5]];let SL=null;
function pathAt(s){let d=s;for(let i=0;i<4;i++){const a=PATH[i],b=PATH[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<=L){const u=d/L;return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,Math.atan2(b[1]-a[1],b[0]-a[0])];}d-=L;}const b=PATH[4];return [b[0],b[1],-Math.PI/2];}
const SCENE={dur:28,
 caps:[["Step and look","The robot takes a step and the laser 'feels' the walls around it."],
  ["Add it to the map","Walls are drawn on the map using where the robot THINKS it is."],
  ["Moving makes you unsure","Each step adds a little error (the circle grows), so later walls are drawn slightly crooked and doubled."],
  ["Loop closure","Back at the start, the robot recognizes walls it already drew. The misclosure is spread back over the whole path, like closing a traverse."]],
 sliders:[{key:"drift",label:"Odometry drift",min:0,max:0.6,step:0.02,def:0.12,unit:"°/m"},
  {key:"rng",label:"Laser range",min:4,max:20,step:1,def:10,unit:"m"},
  {key:"lc",label:"Loop closure",min:0,max:1,step:1,def:1,fmt:v=>v?'on':'off'}],
 demo:{set:{drift:0.35,rng:12,lc:1},msg:"Heavy drift (0.35°/m): the walls double and the path misses the start by metres. Then loop closure snaps the whole map back into shape.",at:0.75},
 setup(P){const L=82,n=164;SL={n,L,tr:[],es:[],cor:[],scans:[]};let ex=PATH[0][0],ey=PATH[0][1],eh=0;
  for(let i=0;i<=n;i++){const s=i/n*L,[x,y,h]=pathAt(s);if(i>0){const [px,py,ph]=pathAt((i-1)/n*L);const ds=Math.hypot(x-px,y-py);let dh=h-ph;dh=(dh+Math.PI*3)%(Math.PI*2)-Math.PI;eh+=dh+P.drift*D2R*ds;ex+=ds*Math.cos(eh);ey+=ds*Math.sin(eh);}
   SL.tr.push([x,y,h]);SL.es.push([ex,ey,eh]);}
  const mis=[SL.es[n][0]-SL.tr[n][0],SL.es[n][1]-SL.tr[n][1],SL.es[n][2]-SL.tr[n][2]];
  for(let i=0;i<=n;i++){const u=i/n;SL.cor.push([SL.es[i][0]-mis[0]*u,SL.es[i][1]-mis[1]*u,SL.es[i][2]-mis[2]*u]);}
  // cheat for display: corrected heading/pos approximates truth -> blend toward truth too (graph solution)
  for(let i=0;i<=n;i++){const c=SL.cor[i],tr=SL.tr[i];SL.cor[i]=[lerp(c[0],tr[0],0.97),lerp(c[1],tr[1],0.97),lerp(c[2],tr[2],0.97)];}
  for(let i=0;i<=n;i+=2){const [x,y,h]=SL.tr[i],hits=[];for(let k=0;k<40;k++){const a=k/40*6.283;const r=raycast(x,y,h+a,WALLS,P.rng);if(r)hits.push([r.d,a]);}SL.scans.push({i,hits});}
  SL.mis=Math.hypot(mis[0],mis[1]);},
 draw(t,P){
  const {n}=SL,walk=clamp(t/0.82,0,1),cur=Math.floor(walk*n),closed=P.lc&&t>0.86,blend=closed?ease((t-0.86)/0.1):0;
  const S=14.5,ox=24,oy=48,X=x=>ox+x*S,Y=y=>oy+y*S;
  panel(10,10,610,480,'Map being built');
  g.strokeStyle='#223040';g.lineWidth=1;g.beginPath();for(const w of WALLS){g.moveTo(X(w[0]),Y(w[1]));g.lineTo(X(w[2]),Y(w[3]));}g.stroke();
  const pose=i=>{const e=SL.es[i],c=SL.cor[i];return [lerp(e[0],c[0],blend),lerp(e[1],c[1],blend),lerp(e[2],c[2],blend)];};
  for(const sc of SL.scans){if(sc.i>cur)break;const [x,y,h]=pose(sc.i);for(const [d,a] of sc.hits)dot(X(x+d*Math.cos(h+a)),Y(y+d*Math.sin(h+a)),1.3,C.pt);}
  const tp=[],ep=[];for(let i=0;i<=cur;i++){tp.push([X(SL.tr[i][0]),Y(SL.tr[i][1])]);const p=pose(i);ep.push([X(p[0]),Y(p[1])]);}
  line(tp,C.truth,1.5,[3,3]);line(ep,C.est,2.5);
  const p=pose(cur);car(X(p[0]),Y(p[1]),p[2],0.8,C.acc);
  const unc=closed?lerp(SL.mis*cur/n,0.3,blend):0.3+SL.mis*cur/n;ring(X(p[0]),Y(p[1]),Math.max(4,unc*S),C.acc,1.5,[4,3]);
  txt('blue = map   ━ believed path   ┅ true path   ◌ uncertainty',24,482,{c:C.mut,sz:11});
  // right: numbers
  panel(630,10,320,480,'The trajectory is the real output');const e=Math.hypot(p[0]-SL.tr[cur][0],p[1]-SL.tr[cur][1]);
  txt('distance walked: '+fmt(cur/n*82,0)+' m',644,50);txt('position error now: '+fmt(e,2)+' m',644,76,{c:e>0.5?C.est:C.truth,b:1});
  txt('misclosure at the start: '+fmt(SL.mis,2)+' m',644,102,{c:C.mut});
  const ax=650,ay=300,aw=280,ah=150;axes(ax,ay-ah,aw,ah,'distance','error');const pts=[];let mxE=0.1;for(let i=0;i<=n;i++){const q=pose(i);const ee=Math.hypot(q[0]-SL.tr[i][0],q[1]-SL.tr[i][1]);mxE=Math.max(mxE,Math.hypot(SL.es[i][0]-SL.tr[i][0],SL.es[i][1]-SL.tr[i][1]));if(i<=cur)pts.push([ax+i/n*aw,ee]);}
  line(pts.map(q=>[q[0],ay-q[1]/mxE*ah]),C.est,2);
  txt(closed?'Loop closed: error spread back over the path':P.lc?'Loop closure waits for the start…':'No loop closure: drift stays',644,340,{c:closed?C.truth:C.warn,b:1,sz:13});
  txt('Moving makes you less sure.',644,380,{c:C.mut,sz:12});txt('Seeing something you know makes you more sure.',644,400,{c:C.mut,sz:12});
  txt('Like closing a traverse: the misclosure',644,440,{c:C.ink,sz:12});txt('is distributed back along every leg.',644,458,{c:C.ink,sz:12});
  return {link:`SLAM's real product is the <b>trajectory</b>; the map is just the scans hung on it. With ${P.drift}°/m drift, the path misses the start by <b>${fmt(SL.mis,2)} m</b>${P.lc?'. Loop closure distributes that misclosure back over every pose, and the walls snap straight':' and, with no loop closure, the doubled walls stay'}. Fix the trajectory and the map fixes itself.`};}
};
