// Video 11 - Scan Matching : slide and twist the new scan onto the old one (real ICP); plain hallways fail.
function icp(src,dst,iters){const out=[[0,0,0]];let th=0,tx=0,ty=0;
 for(let k=0;k<iters;k++){const c=Math.cos(th),s=Math.sin(th);const pr=[];
  for(const p of src){const x=c*p[0]-s*p[1]+tx,y=s*p[0]+c*p[1]+ty;let b=null,bd=1e9;for(const q of dst){const d=(q[0]-x)**2+(q[1]-y)**2;if(d<bd){bd=d;b=q;}}pr.push([x,y,b[0],b[1]]);}
  let mx=0,my=0,nx=0,ny=0;for(const r of pr){mx+=r[0];my+=r[1];nx+=r[2];ny+=r[3];}const m=pr.length;mx/=m;my/=m;nx/=m;ny/=m;
  let sxx=0,sxy=0;for(const r of pr){const ax=r[0]-mx,ay=r[1]-my,bx=r[2]-nx,by=r[3]-ny;sxx+=ax*bx+ay*by;sxy+=ax*by-ay*bx;}
  const d=Math.atan2(sxy,sxx),cd=Math.cos(d),sd=Math.sin(d);const ntx=nx-(cd*mx-sd*my),nty=ny-(sd*mx+cd*my);
  // compose
  const ox=tx,oy=ty;tx=cd*ox-sd*oy+ntx;ty=sd*ox+cd*oy+nty;th+=d;out.push([tx,ty,th]);}
 return out;}
function sample(poly,step){const pts=[];for(let i=0;i<poly.length-1;i++){const a=poly[i],b=poly[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let d=0;d<L;d+=step)pts.push([a[0]+(b[0]-a[0])*d/L,a[1]+(b[1]-a[1])*d/L]);}return pts;}
let IC=null;
const SCENE={dur:26,
 caps:[["Two scans","The blue scan was taken first; the red one a moment later, after the car moved and turned."],
  ["Slide and twist","Match each red dot to the nearest blue dot, then slide and twist to shrink the gaps. Repeat."],
  ["The answer is the motion","How far we slid and twisted = how far the car moved and turned. That is one step of the trajectory."],
  ["Plain hallways","In a long, plain hallway every spot looks the same: the match can't tell how far you moved along it. Add features (doors) to fix it."]],
 sliders:[{key:"dx",label:"Car moved",min:0,max:3,step:0.1,def:1.5,unit:"m"},
  {key:"rot",label:"Car turned",min:0,max:30,step:1,def:12,unit:"°"},
  {key:"nz",label:"Range noise",min:0,max:20,step:1,def:2,unit:"cm"},
  {key:"doors",label:"Doors in hallway",min:0,max:3,step:1,def:0,unit:""}],
 demo:{set:{dx:2,rot:20,nz:5,doors:0},msg:"The room match finds the 2 m / 20° move. The plain hallway reports almost no motion, so the trajectory loses about 1 m per match. Now add doors.",at:0.8},
 setup(P){const r=rng(9),nz=P.nz/100;
  const room=sample([[-4,-3],[4,-3],[4,0],[2,0],[2,3],[-4,3],[-4,-3]],0.25);const dst=room.map(p=>[p[0]+gauss(r)*nz,p[1]+gauss(r)*nz]);
  const th=P.rot*D2R,c=Math.cos(th),s=Math.sin(th);const src=room.map(p=>{const x=p[0]-P.dx,y=p[1]-0.3*P.dx;return [c*x+s*y+gauss(r)*nz,-s*x+c*y+gauss(r)*nz];});
  const it=icp(src,dst,25);
  // hallway: world walls with optional door recesses, true move 1.0 m
  const wall=(y,sg)=>{const pts=[];const doors=[-5,1,6].slice(0,P.doors);for(let x=-20;x<=20;x+=0.25){let yy=y;for(const d of doors)if(x>d&&x<d+1)yy=y+sg*0.6;pts.push([x,yy]);}return pts;};
  const W=wall(1.5,1).concat(wall(-1.5,-1));const A=W.filter(p=>Math.abs(p[0])<8).map(p=>[p[0]+gauss(r)*nz,p[1]+gauss(r)*nz]);
  const Bp=W.filter(p=>Math.abs(p[0]-1)<8).map(p=>[p[0]-1+gauss(r)*nz,p[1]+gauss(r)*nz]);const hi=icp(Bp,A,25);
  IC={dst,src,it,A,Bp,hi};},
 draw(t,P){
  const k=Math.min(25,Math.floor(clamp((t-0.25)/0.45,0,1)*25)),T=IC.it[k],c=Math.cos(T[2]),s=Math.sin(T[2]);
  panel(10,10,560,480,'Room: matching two scans (real ICP)');const S=42,ox=290,oy=250,X=x=>ox+x*S,Y=y=>oy-y*S;
  for(const p of IC.dst)dot(X(p[0]),Y(p[1]),2.5,C.pt);
  for(const p of IC.src){const x=c*p[0]-s*p[1]+T[0],y=s*p[0]+c*p[1]+T[1];dot(X(x),Y(y),2.5,C.est);}
  const fx=IC.it[25];txt('iteration '+k+' / 25',24,44,{c:C.acc,b:1});
  txt('found: moved '+fmt(Math.hypot(T[0],T[1]),2)+' m, turned '+fmt(Math.abs(T[2])/D2R,1)+'°',24,466,{c:C.ink,b:1});
  txt('true: '+fmt(Math.hypot(P.dx,0.3*P.dx),2)+' m, '+P.rot+'°',24,484,{c:C.truth,sz:12});
  // hallway
  const hk=Math.min(25,Math.floor(clamp((t-0.72)/0.2,0,1)*25)),H=IC.hi[hk],hc=Math.cos(H[2]),hs=Math.sin(H[2]);
  panel(580,10,370,480,'Hallway: true move 1.00 m');const S2=21,hx=765,hy=200,HX=x=>hx+x*S2,HY=y=>hy-y*S2;
  for(const p of IC.A)dot(HX(p[0]),HY(p[1]),2,C.pt);for(const p of IC.Bp){const x=hc*p[0]-hs*p[1]+H[0],y=hs*p[0]+hc*p[1]+H[1];dot(HX(x),HY(y)+3,2,C.est);}
  const found=Math.abs(IC.hi[25][0]),err=Math.abs(1-found);
  txt('found along the hall: '+fmt(found,2)+' m',594,320,{c:C.ink,b:1});txt('error in this one step: '+fmt(err,2)+' m',594,346,{c:err>0.1?C.est:C.truth,b:1});
  txt(P.doors?P.doors+' door(s) give something to lock onto':'no features: every spot looks the same',594,374,{c:C.mut,sz:12});
  txt('after 100 such steps: up to '+fmt(err*100,0)+' m of drift',594,410,{c:err>0.1?C.est:C.truth,sz:13});
  return {link:`Each scan match <b>is one step of the trajectory</b>: how far the car moved and turned since the last scan. Corners and walls give a sharp answer; a plain hallway leaves the step along the hall unknown, here <b>${fmt(err,2)} m</b> wrong, and the error adds up match after match. Features (or GNSS) keep the trajectory honest.`};}
};
