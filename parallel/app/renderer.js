/* PARALLEL / independent, offline, hand-built WebGL scene engine.
   Procedural architecture; custom lit materials & GPU window shader;
   spatial animation driven ONLY by ParallelEngine's computed aggregate outcomes.
   No third-party JavaScript, tracking, external resources, or patient information. */
(function(root){
'use strict';
const E=root.ParallelEngine;
const P={void:[.018,.030,.055],asphalt:[.045,.081,.105],concrete:[.075,.112,.142],ink:[.036,.068,.093],cyan:[.19,.87,.93],lime:[.76,1,.39],white:[.83,.97,.96],gold:[1,.66,.31],magenta:[1,.39,.58],purple:[.55,.43,1]};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const hash=(n)=>{let x=Math.sin(n*127.1+47.27)*43758.5453;return x-Math.floor(x)};
function norm(a){let d=Math.hypot(...a)||1;return a.map(x=>x/d)}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function lookAt(eye,center,up=[0,1,0]){let z=norm(eye.map((x,i)=>x-center[i])),x=norm(cross(up,z)),y=cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]}
function perspective(fov,asp,n,f){let q=1/Math.tan(fov/2);return[q/asp,0,0,0,0,q,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]}
function mm(a,b){let out=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)out[i*4+j]+=a[k*4+j]*b[i*4+k];return out}
const channelColors=[[.67,.99,.45],[.56,.51,1],[1,.61,.43],[.30,.82,1]];
const mvpShader=`attribute vec3 aPos;attribute vec4 aCol;attribute vec3 aNorm;attribute vec2 aUV;attribute float aKind;attribute float aSeed;
uniform mat4 uMVP;uniform vec3 uCamera;varying vec4 vCol;varying vec3 vNorm;varying vec3 vPos;varying vec2 vUV;varying float vKind;varying float vSeed;
void main(){vCol=aCol;vNorm=aNorm;vPos=aPos;vUV=aUV;vKind=aKind;vSeed=aSeed;gl_Position=uMVP*vec4(aPos,1.);}`;
const meshFrag=`precision highp float;uniform float uTime;uniform float uMode;uniform vec3 uCamera;varying vec4 vCol;varying vec3 vNorm;varying vec3 vPos;varying vec2 vUV;varying float vKind;varying float vSeed;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec3 n=normalize(vNorm);float direct=max(dot(n,normalize(vec3(-.48,.89,.63))),0.);
float side=.32+direct*.68;vec3 c=vCol.rgb*side;float k=vKind;
if(k>.5&&k<1.5){
  vec2 id=floor(vUV),r=fract(vUV);float pane=step(.20,r.x)*step(r.x,.77)*step(.20,r.y)*step(r.y,.76);
  float lucky=h21(id+vec2(vSeed,13.5));float lit=step(.29,lucky)*pane;
  float flicker=.92+.08*sin(uTime*.41+vSeed+id.x*.21+id.y*.49);
  vec3 warm=vec3(.66,.94,.77);vec3 cool=vec3(.19,.86,.96);
  vec3 windowColor=mix(cool,warm,h21(vec2(vSeed,id.x)));
  float power=clamp(vCol.a,0.,1.);c+=lit*windowColor*power*(1.05+.9*direct)*flicker;
  float seam=step(r.x,.018)+step(r.y,.035);c*=1.-.32*min(1.,seam);
}
if(k>1.5&&k<2.5) c=vCol.rgb*(1.34+.12*sin(uTime*1.7+vSeed));
if(k>2.5&&k<3.5){float gr=1.-smoothstep(.0,.08,abs(fract(vUV.x)-.5));float gz=1.-smoothstep(.0,.08,abs(fract(vUV.y)-.5));c+=vCol.rgb*(gr+gz)*.06;}
if(k>3.5&&k<4.5){float v=sin(vUV.y*12.+uTime*.40);c+=vCol.rgb*(.21+.11*v);}
if(uMode>1.5&&uMode<2.5){float hot=step(.35,h21(floor(vUV)+vec2(vSeed,4.)));c=mix(c,vec3(.96,.24,.36),hot*.08);}
float dst=distance(vPos,uCamera);float fog=smoothstep(19.,78.,dst)*.68;c=mix(c,vec3(.017,.032,.059),fog);
c=vec3(1.)-exp(-c*1.27);c=pow(c,vec3(.89));gl_FragColor=vec4(c,1.);
}`;
const pointVert=`attribute vec3 aPos;attribute vec4 aCol;attribute float aSize;uniform mat4 uMVP;uniform float uPixelRatio;varying vec4 vCol;void main(){vec4 p=uMVP*vec4(aPos,1.);gl_Position=p;gl_PointSize=clamp(aSize*uPixelRatio*(31./max(8.,p.w)),1.3,60.);vCol=aCol;}`;
const pointFrag=`precision mediump float;varying vec4 vCol;void main(){vec2 p=gl_PointCoord-.5;float r=length(p);float a=1.-smoothstep(.035,.50,r);a*=a;gl_FragColor=vec4(vCol.rgb*(.75+1.5*(1.-r)),vCol.a*a);}`;
const lineVert=`attribute vec3 aPos;attribute vec4 aCol;uniform mat4 uMVP;varying vec4 vCol;void main(){gl_Position=uMVP*vec4(aPos,1.);vCol=aCol;}`;
const lineFrag=`precision mediump float;varying vec4 vCol;void main(){gl_FragColor=vCol;}`;
function createShader(gl,vs,fs){function compile(s,t){let sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}const p=gl.createProgram();gl.attachShader(p,compile(vs,gl.VERTEX_SHADER));gl.attachShader(p,compile(fs,gl.FRAGMENT_SHADER));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;}
class Geometry{
 constructor(){this.mesh=[];this.lines=[];this.points=[];}
 vert(p,c,n=[0,1,0],uv=[0,0],kind=0,seed=1,alpha=1){this.mesh.push(p[0],p[1],p[2],c[0],c[1],c[2],alpha,n[0],n[1],n[2],uv[0],uv[1],kind,seed);}
 tri(a,b,c,col,n,uv,kind,seed,alpha){this.vert(a,col,n,uv[0],kind,seed,alpha);this.vert(b,col,n,uv[1],kind,seed,alpha);this.vert(c,col,n,uv[2],kind,seed,alpha)}
 quad(a,b,c,d,col,n,uv=[[0,0],[1,0],[1,1],[0,1]],kind=0,seed=1,alpha=1){this.tri(a,b,c,col,n,[uv[0],uv[1],uv[2]],kind,seed,alpha);this.tri(a,c,d,col,n,[uv[0],uv[2],uv[3]],kind,seed,alpha)}
 box(x,y,z,w,h,d,col,kind=0,seed=1,power=1){const X=x-w/2,Z=z-d/2,x2=X+w,z2=Z+d,Y=y+h;let uv1=[[0,0],[w*7.6,0],[w*7.6,h*4.5],[0,h*4.5]],uv2=[[0,0],[d*7.6,0],[d*7.6,h*4.5],[0,h*4.5]];
  this.quad([X,y,Z],[x2,y,Z],[x2,Y,Z],[X,Y,Z],col,[0,0,-1],uv1,kind,seed,power);
  this.quad([x2,y,Z],[x2,y,z2],[x2,Y,z2],[x2,Y,Z],col,[1,0,0],uv2,kind,seed+9,power);
  this.quad([x2,y,z2],[X,y,z2],[X,Y,z2],[x2,Y,z2],col,[0,0,1],uv1,kind,seed+16,power);
  this.quad([X,y,z2],[X,y,Z],[X,Y,Z],[X,Y,z2],col,[-1,0,0],uv2,kind,seed+23,power);
  this.quad([X,Y,Z],[x2,Y,Z],[x2,Y,z2],[X,Y,z2],mix(col,[.15,.20,.22],.18),[0,1,0],undefined,0,seed);
 }
 disk(x,y,z,r,col,n=52,kind=0,alpha=1){for(let i=0;i<n;i++){let a=i/n*6.28318,b=(i+1)/n*6.28318;this.tri([x,y,z],[x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],col,[0,1,0],[[.5,.5],[1,0],[0,1]],kind,i,alpha)}}
 cyl(x,y,z,r,h,col,kind=0,seed=1,n=16,alpha=1){const hh=y+h;for(let i=0;i<n;i++){let a=i/n*6.28318,b=(i+1)/n*6.28318,xa=x+Math.cos(a)*r,za=z+Math.sin(a)*r,xb=x+Math.cos(b)*r,zb=z+Math.sin(b)*r,normal=norm([Math.cos((a+b)/2),0,Math.sin((a+b)/2)]);this.quad([xa,y,za],[xb,y,zb],[xb,hh,zb],[xa,hh,za],col,normal,[[i/n*8,0],[(i+1)/n*8,0],[(i+1)/n*8,h*4],[i/n*8,h*4]],kind,seed+i,alpha);this.tri([x,hh,z],[xa,hh,za],[xb,hh,zb],mix(col,[.8,.9,.9],.12),[0,1,0],[[0,0],[1,0],[1,1]],0,seed,alpha);}}
 ln(a,b,c,alpha=1){this.lines.push(...a,...c,alpha,...b,...c,alpha)}
 pt(p,c,size=6,alpha=1){this.points.push(...p,...c,alpha,size)}
 ring(x,y,z,r,c,alpha=.5,segments=72,offset=0,arc=6.28318){for(let i=0;i<segments;i++){let a=offset+i/segments*arc,b=offset+(i+1)/segments*arc;this.ln([x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],c,alpha);}}
 line3D(fn,n,c,alpha=1){for(let i=0;i<n;i++)this.ln(fn(i/n),fn((i+1)/n),c,alpha)}
}
function makeIsland(g,cx,report,ix,mode){const glow=ix?P.lime:P.cyan;let b=report?.budgets||E.DEFAULT_BUDGETS;
// Two isolated research worlds: the same 24k simulated population, not real geography.
const floor=ix?[.042,.084,.064]:[.042,.068,.082];
g.box(cx,-1.90,0,14.4,.63,14.4,[.029,.054,.071]);g.box(cx,-1.34,0,14.2,.10,14.2,floor);
g.box(cx,-1.23,0,13.64,.05,13.64,mix(floor,[.09,.15,.14],.25));
for(let e of [-7.05,7.05]){g.ln([cx+e,-1.16,-7.08],[cx+e,-1.16,7.08],glow,.52);g.ln([cx-7.05,-1.16,e],[cx+7.05,-1.16,e],glow,.52);}
for(let t=-6;t<=6;t++){if(t%3===0){g.ln([cx-6.8,-1.15,t],[cx+6.8,-1.15,t],glow,.06);g.ln([cx+t,-1.15,-6.8],[cx+t,-1.15,6.8],glow,.06);}}
// Grid planning: buildings are grouped into channel districts. Their height/illumination reflects a spend allocation.
const spacing=.61,gridN=21;
for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
 const gx=i*spacing,gz=j*spacing,r=Math.hypot(gx,gz),seed=(i+51)*127+(j+51)*397+ix*9283;
 const a=Math.atan2(gz,gx),sector=((Math.floor((a+Math.PI)/(.5*Math.PI))+2)%4);
 const street=(i%5===0||j%5===0),core=r<1.88,landmark=r>5.5&&r<6.15;
 if(street){if((j%5===0)&&(i%5!==0)&&hash(seed)<.55)g.ln([cx+gx-.24,-1.114,gz],[cx+gx+.24,-1.114,gz],[.16,.27,.30],.42);continue;}
 if(core||landmark||hash(seed+2)<.11)continue;
 const share=b[sector]/E.TOTAL,hot=clamp(share*3.1,.13,1.48);
 const downtown=Math.max(0,1-r/10),skyscraper=hash(seed+93)>.80;
 const h=.28+Math.pow(downtown,1.3)*(1.35+hash(seed+6)*3.2)*(skyscraper?1.7:1)*(.49+.72*hot);
 const w=.30+hash(seed+44)*.19,d=.30+hash(seed+34)*.18;
 const districtColor=channelColors[sector];
 const body=mix([.074,.116,.161],districtColor,clamp(.13+hot*.19,.12,.43));
 const seedOffset=hash(seed+3)*130;
 g.box(cx+gx,-1.13,gz,w,h,d,body,1,seedOffset,clamp(hot*.65,.18,1));
 if(h>2.35&&hash(seed+28)>.52){let h2=.20+h*.27;g.box(cx+gx,-1.13+h,gz,w*.62,h2,d*.62,mix(body,districtColor,.20),1,seedOffset+47,.62);}
 if(h>2.8&&hash(seed+56)>.46){g.ln([cx+gx,-1.1+h,gz],[cx+gx,-1.1+h+.52,gz],districtColor,.34);g.pt([cx+gx,-1.1+h+.54,gz],districtColor,6,.65);}
 else if(h>.80&&hash(seed+9)>.71){g.box(cx+gx,-1.13+h,gz,w*.53,.11,d*.51,[.14,.23,.24]);}
 }
// Architectural anchors for six journey stages, uniformly shaped but different physical lengths.
const stages=report?.stages||[15000,2000,950,700,570,47];
for(let i=0;i<6;i++){
 const ang=-Math.PI*.70+i*(Math.PI*2)/6,r=5.95,x=cx+r*Math.cos(ang),z=r*Math.sin(ang);
 let h=.62+Math.log10(1+stages[i])*.36;
 const ci=i===0?channelColors[1]:i===1?channelColors[3]:i===2?glow:i===3?P.gold:i===4?P.white:P.magenta;
 g.cyl(x,-1.13,z,.32,h,mix([.075,.12,.15],ci,.46),0,1,12);
 g.cyl(x,-1.12+h,z,.36,.16,mix(ci,[1,1,1],.2),2,1,20);
 g.ring(x,-1.08,z,.58,ci,.45,46);g.ring(x,-1.08+h+.25,z,.46,ci,.52,42);
 for(let k=0;k<4;k++){let a=k*Math.PI/2;g.ln([x+.53*Math.cos(a),-1.07,z+.53*Math.sin(a)],[x+.53*Math.cos(a),-1.07+h,z+.53*Math.sin(a)],ci,.19)}
 g.pt([x,-1.03+h+.34,z],ci,11,.84);
}
// Central fulfillment / membership tower: stage output and capacity stress shape the vertical structure.
const util=report?.capacityUtil||.6;
const ring=ix?P.lime:P.cyan;
g.cyl(cx,-1.14,0,1.47,.10,[.11,.20,.22],0,9,40);
g.ring(cx,-1.03,0,1.53,ring,.87,112);
g.cyl(cx,-1.02,0,.94,5.35,mix([.073,.152,.175],ring,.17),4,12,36);
g.cyl(cx,4.32,0,1.12,.24,mix([.16,.30,.30],ring,.28),0,12,42);
g.cyl(cx,4.56,0,.53,1.52,mix([.17,.33,.33],ring,.40),4,19,28);
g.cyl(cx,6.11,0,.65,.20,ring,2,1,32);
for(let j=0;j<8;j++){let a=j/8*Math.PI*2;g.ln([cx+1.07*Math.cos(a),-.98,1.07*Math.sin(a)],[cx+.65*Math.cos(a),6.21,.65*Math.sin(a)],mix(ring,P.white,.18),.16)}
for(let j=0;j<8;j++){g.ring(cx,-.80+j*.70,0,.96+j*.015,util>1.0001?P.magenta:ring,.15+j*.015,74);}
// Six floating launch rings and river causeway.
for(let j=0;j<4;j++)g.ring(cx,-1.10,0,3.2+j*.51,ring,.075,108);
}
class ParallelScene{
 constructor(canvas,labels){this.canvas=canvas;this.labelLayer=labels;this.gl=canvas.getContext('webgl2',{antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'})||canvas.getContext('webgl',{antialias:true,preserveDrawingBuffer:true});
 this.error=null;this.running=true;this.phase=0;this.day=280;this.mode=0;this.selectedStage=3;this.worldIndex=1;
 this.az=.04;this.el=.77;this.dist=window.innerWidth<720?39:37;this.target=window.innerWidth<720?[9.25,.7,0]:[0,0,0];this.desired={az:.04,el:.77,dist:this.dist,target:this.target.slice()};this.autoTour=false;this.drag=false;this.tourStart=0;this.last=0;this.lastLabels=0;this.base=null;this.test=null;
 this.staticGeo=new Geometry();this.overlayGeo=new Geometry();this.staticDirty=true;this.cam=[0,0,0];this.mvp=null;this.dpr=1;
 if(this.gl){try{this.setup();}catch(e){this.error=e.message;console.error(e);this.gl=null;}}
 this.ctx2d=this.gl?null:canvas.getContext('2d',{alpha:false});
 this.bind();this.updateSize();this.loop=requestAnimationFrame(t=>this.frame(t));}
 setup(){const g=this.gl;this.program=createShader(g,mvpShader,meshFrag);this.sparkProgram=createShader(g,pointVert,pointFrag);this.lineProgram=createShader(g,lineVert,lineFrag);this.meshBuf=g.createBuffer();this.lineBuf=g.createBuffer();this.pointBuf=g.createBuffer();
 this.gl.enable(g.DEPTH_TEST);this.gl.depthFunc(g.LEQUAL);this.gl.enable(g.BLEND);this.gl.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
 this.loc={mesh:this.attribs(this.program,['aPos','aCol','aNorm','aUV','aKind','aSeed'],['uMVP','uTime','uMode','uCamera']),points:this.attribs(this.sparkProgram,['aPos','aCol','aSize'],['uMVP','uPixelRatio']),lines:this.attribs(this.lineProgram,['aPos','aCol'],['uMVP'])};}
 attribs(prog,attrs,unis){const gl=this.gl,a={};for(let name of attrs)a[name]=gl.getAttribLocation(prog,name);for(let name of unis)a[name]=gl.getUniformLocation(prog,name);return a;}
 bind(){let lx=0,ly=0,dragged=false;this.canvas.addEventListener('pointerdown',e=>{this.drag=true;dragged=false;lx=e.clientX;ly=e.clientY;this.autoTour=false;this.canvas.setPointerCapture(e.pointerId);});
 this.canvas.addEventListener('pointermove',e=>{if(!this.drag)return;let dx=e.clientX-lx,dy=e.clientY-ly;if(Math.abs(dx)+Math.abs(dy)>2)dragged=true;this.desired.az-=dx*.0054;this.desired.el=clamp(this.desired.el+dy*.0054,.22,1.38);lx=e.clientX;ly=e.clientY;});
 this.canvas.addEventListener('pointerup',e=>{this.drag=false;if(!dragged)this.hit(e)});
 this.canvas.addEventListener('wheel',e=>{e.preventDefault();this.autoTour=false;this.desired.dist=clamp(this.desired.dist+e.deltaY*.024,9,69)},{passive:false});}
 setData(base,test){this.base=base;this.test=test;this.staticDirty=true;}
 setMode(m){this.mode=m;this.staticDirty=true;}
 setDay(day){this.day=clamp(day,0,365);}
 setStage(i){this.selectedStage=i;}
 cameraPreset(name){this.autoTour=false;const d=this.desired;let p;
  if(name==='overview')p=window.innerWidth<720?{az:.08,el:.77,dist:39,target:[9.25,.7,0]}:{az:.04,el:.77,dist:37,target:[0,.25,0]};
  else if(name==='mobile-future')p={az:.08,el:.80,dist:39,target:[9.25,.7,0]};
  else if(name==='mobile-control')p={az:.08,el:.80,dist:39,target:[-9.25,.7,0]};
  else if(name==='street')p={az:-.34,el:.23,dist:14,target:[-9.2,1.35,0]};
  else if(name==='lab')p={az:.62,el:.37,dist:13.5,target:[9.2,2,0]};
  else if(name==='birds')p={az:.06,el:1.31,dist:31,target:[0,.2,0]};
  else if(name==='compare')p={az:.35,el:.61,dist:31,target:[0,1.0,0]};
  else p={az:0,el:.8,dist:37,target:[0,0,0]};
  Object.assign(d,p);}
 startTour(){this.autoTour=true;this.tourStart=this.phase;}
 stopTour(){this.autoTour=false;}
 updateSize(){const r=this.canvas.getBoundingClientRect();let w=Math.max(1,Math.floor(r.width)),h=Math.max(1,Math.floor(r.height));let dpr=Math.min(window.devicePixelRatio||1,1.7);if(this.canvas.width===Math.floor(w*dpr)&&this.canvas.height===Math.floor(h*dpr))return;this.dpr=dpr;this.w=w;this.h=h;this.canvas.width=Math.floor(w*dpr);this.canvas.height=Math.floor(h*dpr);if(this.gl)this.gl.viewport(0,0,this.canvas.width,this.canvas.height);}
 updateCamera(dt){if(this.autoTour){const t=(this.phase-this.tourStart)%52;const states=[{az:.03,el:.86,dist:38,target:[0,.4,0]},{az:-.45,el:.45,dist:18,target:[-9,1.4,0]},{az:.23,el:.27,dist:16,target:[9.2,2,0]},{az:.16,el:1.22,dist:29,target:[0,.6,0]},{az:.02,el:.72,dist:36,target:[0,.2,0]}];let ix=Math.floor(t/10.4),next=Math.min(ix+1,4);let k=(t%10.4)/10.4;k=k*k*(3-2*k);let a=states[ix],b=states[next];this.desired.az=a.az+(b.az-a.az)*k;this.desired.el=a.el+(b.el-a.el)*k;this.desired.dist=a.dist+(b.dist-a.dist)*k;this.desired.target=a.target.map((v,j)=>v+(b.target[j]-v)*k);}
 const a=1-Math.exp(-dt*2.7);this.az+=(this.desired.az-this.az)*a;this.el+=(this.desired.el-this.el)*a;this.dist+=(this.desired.dist-this.dist)*a;this.target=this.target.map((v,j)=>v+(this.desired.target[j]-v)*a);
 const ce=Math.cos(this.el),se=Math.sin(this.el),ca=Math.cos(this.az),sa=Math.sin(this.az);this.cam=[this.target[0]+this.dist*ce*sa,this.target[1]+this.dist*se,this.target[2]+this.dist*ce*ca];this.mvp=mm(perspective(41*Math.PI/180,(this.canvas.width||1000)/(this.canvas.height||700),.12,145),lookAt(this.cam,this.target));}
 project(p){if(!this.mvp||!this.w)return [0,0,-1];let m=this.mvp,x=p[0],y=p[1],z=p[2],w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=0)return[0,0,-1];return[(.5+(m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5)*this.w,(.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5)*this.h,w];}
 compile(){if(!this.staticDirty)return;const g=new Geometry();if(this.base&&this.test){makeIsland(g,-9.25,this.base,0,this.mode);makeIsland(g,9.25,this.test,1,this.mode);}
 // Twin-world causal bridge and separating void.
 for(let i=0;i<4;i++){let z=-.7+i*.46;g.ln([-1.85,-1.12,z],[1.85,-1.12,z],P.lime,.13);}
 for(let j=0;j<7;j++){let x=-3.9+j*1.3;g.ln([x,-2.11,-8.8],[x,-2.11,8.8],P.cyan,.027);}
 for(let j=-11;j<=11;j++){g.ln([-18.3,-2.08,j*1.65],[18.3,-2.08,j*1.65],P.cyan,.025)}
 this.staticGeo=g;this.staticDirty=false;}
 frame(t){const dt=this.last?Math.min(.20,(t-this.last)/1000):.016;this.last=t;this.phase+=this.running?dt:0;
 if(!this.gl && t-(this.lastSoftDraw||0)<180){this.loop=requestAnimationFrame(v=>this.frame(v));return;}
 this.lastSoftDraw=t;this.updateSize();this.updateCamera(dt);this.compile();this.buildAnimation();this.render();if(t-this.lastLabels>160){this.labels();this.lastLabels=t;}
 this.loop=requestAnimationFrame(v=>this.frame(v));}
 arc(g,a,b,cl,al=.30,lift=.6,n=32){let fn=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+Math.sin(t*Math.PI)*lift,a[2]+(b[2]-a[2])*t];g.line3D(fn,n,cl,al);return fn;}
 buildAnimation(){let g=new Geometry();if(!this.base||!this.test){this.overlayGeo=g;return;}
 let anim=this.phase,tw=anim*.48;
 for(let world=0;world<2;world++){
  let cx=world?9.25:-9.25,rep=world?this.test:this.base,glow=world?P.lime:P.cyan;
  // Central DNA helix: a moving, bi-directional information sculpture.
  for(let spiral=0;spiral<2;spiral++){
   const ff=t=>{let a=t*11.9*Math.PI+tw*.25+spiral*Math.PI;return[cx+Math.cos(a)*.66,-.91+t*6.8,Math.sin(a)*.66]};
   g.line3D(ff,190,spiral?P.cyan:P.lime,.57);
   for(let i=0;i<17;i++){let t=i/17,pt=ff((t+anim*.008)%1);g.pt(pt,spiral?P.cyan:P.lime,8,.76);}
   if(spiral===0)for(let i=0;i<35;i++){let q=i/35,a=ff(q),b=[cx-(a[0]-cx),a[1],-(a[2])];g.ln(a,b,P.white,.12)}
  }
  // Rotating halo at fulfillment hub and midair rings.
  for(let j=0;j<4;j++){g.ring(cx,4.39+j*.44,0,1.30+j*.21,glow,.20+j*.09,92,tw*(j%2?-.7:.6)+j*.4,Math.PI*1.4)}
  g.ring(cx,6.30,0,.87,glow,.75,78,tw*.65,Math.PI*1.78);
  // Flow routes between six service stages. They carry weighted customer throughput.
  const data=rep.stages;
  const nodes=[];for(let i=0;i<6;i++){let a=-Math.PI*.70+i*2*Math.PI/6;nodes.push([cx+5.95*Math.cos(a),1.05,5.95*Math.sin(a)]);}
  for(let i=0;i<5;i++){
   let start=nodes[i],end=nodes[i+1],col=i===2?P.gold:i===4?P.magenta:glow;
   let path=this.arc(g,start,end,col,.24,.8,36);
   let mature=clamp((this.day-[0,7,19,35,60,302][i])/[32,52,75,114,160,365][i],0,1);
   const count=clamp(Math.round(Math.sqrt(Math.max(1,data[i+1]))*.49),4,33);
   for(let k=0;k<count;k++){let z=((k/count+anim*(.17+i*.012)+i*.41)%1);if(z>mature)continue;g.pt(path(z),col,4.4,.22+.65*(1-z));}
  }
  // Orbiting campaign control satellites, colored by channel and weighted by dollars.
  for(let j=0;j<4;j++){
   let phase=j*Math.PI/2+.4,rad=7.7;let x=cx+rad*Math.cos(phase),z=rad*Math.sin(phase),c=channelColors[j];
   let level=.9+rep.budgets[j]/E.TOTAL*4.4;
   g.ring(x,level,z,.38+.04*Math.sin(anim*1.2+j),c,.36,44,tw*.62+j,.85*Math.PI*2);
   g.ln([x,-1.1,z],[x,level,z],c,.22);g.pt([x,level+.12,z],c,10,.84);
   for(let k=0;k<6;k++){let a=anim*.6+k*Math.PI/3+j;g.pt([x+Math.cos(a)*.42,level+.1*Math.sin(a*2),z+Math.sin(a)*.42],c,5,.34);}
  }
  // Movements along roads represent aggregate encounters, not individual people.
  for(let n=0;n<240;n++){
   let ii=Math.floor(hash(n*13+7)*19)-9,jj=Math.floor(hash(n*17+19)*19)-9;
   const horizontal=n%2===0; if(horizontal){jj=Math.round(jj/5)*5;}else{ii=Math.round(ii/5)*5;}
   const seed=hash(n*13+world*83),speed=.07+.065*hash(n*23+9);
   let travel=(seed+anim*speed)%1,coord=-6.5+13*travel,xx=cx+(horizontal?coord:ii*.61),zz=horizontal?jj*.61:coord;
   const cc=n%9===0?P.gold:glow;
   g.pt([xx,-1.03,zz],cc,2.6,.12+.20*hash(n*2+5));
  }
  if(rep.capacityUtil>1){g.ring(cx,6.65,0,1.78,P.magenta,.55,88,tw,Math.PI*1.9);for(let t=0;t<24;t++){let a=hash(t+2)*6.28318,r=1.2+hash(t+9)*1.7;g.pt([cx+Math.cos(a)*r,4.1+hash(t+3)*4+.23*Math.sin(anim+t),Math.sin(a)*r],P.magenta,8,.22);}}
  if(this.mode===1){ // visible vs invisible conversion paths; the highlight has an explicit causal interpretation.
   for(let i=0;i<150;i++){let a=hash(i*17+world*1100)*6.28318,r=2.1+hash(i*29+world*31)*4.2;
    let x=cx+Math.cos(a)*r,z=Math.sin(a)*r,y=.25+hash(i*41+4)*4;
    const yPulse=(anim*.16+hash(i+19))%1;
    g.pt([x,y+yPulse*1.6,z],i%4===0?P.lime:P.magenta,5.8,(i%4===0?.37:.18)*(1-yPulse*.8));}
  }
  if(this.mode===3){for(let k=0;k<16;k++){let a=k*2*Math.PI/16,r=7.00,x=cx+r*Math.cos(a),z=r*Math.sin(a);g.pt([x,2.4+.12*Math.sin(anim+k),z],k%2?P.cyan:P.gold,13,.68);}}
 }
 // Correlated budget shift through the causal bridge.
 const route=t=>[-2.04+t*4.08,.5+Math.sin(t*Math.PI)*1.58,1.95+Math.sin(t*Math.PI)*.10];
 this.arc(g,route(0),route(1),P.lime,.26,1.6,60);
 for(let i=0;i<60;i++){let tt=(i/60+anim*.089)%1;g.pt(route(tt),i%6?P.lime:P.white,4.8,.17+.3*Math.sin(tt*Math.PI));}
 // Peripheral stars and precision grid, static in world coordinates.
 for(let i=0;i<230;i++){let x=(hash(i*31)-.5)*91,z=(hash(i*42+7)-.5)*80;if(Math.abs(x)<19&&Math.abs(z)<12)continue;let y=-.9+hash(i*9+10)*21;g.pt([x,y,z],i%9===0?P.cyan:P.white,2.8,.10+.29*hash(i*14));}
 this.overlayGeo=g;
 }
 drawMesh(g,geo){if(!geo.mesh.length)return;const a=this.loc.mesh;g.useProgram(this.program);g.uniformMatrix4fv(a.uMVP,false,this.mvp);g.uniform1f(a.uTime,this.phase);g.uniform1f(a.uMode,this.mode);g.uniform3fv(a.uCamera,this.cam);g.bindBuffer(g.ARRAY_BUFFER,this.meshBuf);g.bufferData(g.ARRAY_BUFFER,new Float32Array(geo.mesh),g.DYNAMIC_DRAW);
 const stride=56;const pos=[['aPos',3,0],['aCol',4,12],['aNorm',3,28],['aUV',2,40],['aKind',1,48],['aSeed',1,52]];
 for(let [k,n,o] of pos){if(a[k]===-1)continue;g.enableVertexAttribArray(a[k]);g.vertexAttribPointer(a[k],n,g.FLOAT,false,stride,o)}g.drawArrays(g.TRIANGLES,0,geo.mesh.length/14);}
 drawLines(g,geo){if(!geo.lines.length)return;const a=this.loc.lines;g.useProgram(this.lineProgram);g.uniformMatrix4fv(a.uMVP,false,this.mvp);g.bindBuffer(g.ARRAY_BUFFER,this.lineBuf);g.bufferData(g.ARRAY_BUFFER,new Float32Array(geo.lines),g.DYNAMIC_DRAW);g.enableVertexAttribArray(a.aPos);g.enableVertexAttribArray(a.aCol);g.vertexAttribPointer(a.aPos,3,g.FLOAT,false,28,0);g.vertexAttribPointer(a.aCol,4,g.FLOAT,false,28,12);g.drawArrays(g.LINES,0,geo.lines.length/7);}
 drawPoints(g,geo){if(!geo.points.length)return;const a=this.loc.points;g.useProgram(this.sparkProgram);g.uniformMatrix4fv(a.uMVP,false,this.mvp);g.uniform1f(a.uPixelRatio,this.dpr);g.bindBuffer(g.ARRAY_BUFFER,this.pointBuf);g.bufferData(g.ARRAY_BUFFER,new Float32Array(geo.points),g.DYNAMIC_DRAW);g.enableVertexAttribArray(a.aPos);g.enableVertexAttribArray(a.aCol);g.enableVertexAttribArray(a.aSize);g.vertexAttribPointer(a.aPos,3,g.FLOAT,false,32,0);g.vertexAttribPointer(a.aCol,4,g.FLOAT,false,32,12);g.vertexAttribPointer(a.aSize,1,g.FLOAT,false,32,28);g.drawArrays(g.POINTS,0,geo.points.length/8);}
 draw2D(){
  const ctx=this.ctx2d;if(!ctx||!this.w)return;const w=this.w,h=this.h,dpr=this.dpr||1;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const bg=ctx.createRadialGradient(w*.5,h*.60,24,w*.5,h*.58,Math.max(w,h)*.74);
  bg.addColorStop(0,'#123039');bg.addColorStop(.38,'#081c2b');bg.addColorStop(1,'#030d19');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  const rgb=c=>`rgb(${Math.round(clamp(c[0],0,1)*255)},${Math.round(clamp(c[1],0,1)*255)},${Math.round(clamp(c[2],0,1)*255)})`;
  const rgba=(c,a)=>`rgba(${Math.round(clamp(c[0],0,1)*255)},${Math.round(clamp(c[1],0,1)*255)},${Math.round(clamp(c[2],0,1)*255)},${clamp(a,0,1)})`;
  // Software perspective rasterizer. Exact same 3D vertex geometry/camera as the GPU renderer.
  // Works in restricted Chrome/cloud environments where WebGL contexts are disabled.
  const verts=this.staticGeo.mesh;const F=[];
  const vertex=(i)=>({p:[verts[i],verts[i+1],verts[i+2]],c:[verts[i+3],verts[i+4],verts[i+5]],power:verts[i+6],n:[verts[i+7],verts[i+8],verts[i+9]],uv:[verts[i+10],verts[i+11]],kind:verts[i+12],seed:verts[i+13]});
  for(let i=0;i<verts.length;){
    let v0=vertex(i),quad=v0.kind>.5&&v0.kind<1.5&&i+83<verts.length;
    let vs=quad?[vertex(i),vertex(i+14),vertex(i+28),vertex(i+70)]:[vertex(i),vertex(i+14),vertex(i+28)];
    let pp=vs.map(v=>this.project(v.p));if(pp.some(p=>p[2]<=.1)){i+=quad?84:42;continue;}
    let d=pp.reduce((t,p)=>t+p[2],0)/pp.length;
    let a=vs[0];F.push({p:pp,d,v:vs,c:a.c,kind:a.kind,seed:a.seed,n:a.n,power:a.power});
    i+=quad?84:42;
  }
  F.sort((a,b)=>b.d-a.d);
  ctx.lineWidth=.45;
  for(let f of F){
    let pts=f.p;if(pts.some(x=>x[0]<-1500||x[0]>w+1500||x[1]<-1000||x[1]>h+1300))continue;
    let nx=f.n[0],ny=f.n[1],nz=f.n[2];let light=.39+.61*Math.max(0,-.48*nx+.89*ny+.63*nz);
    let fog=.12+.70*clamp((f.d-17)/70,0,1);let cc=mix(f.c,[.018,.032,.059],fog*.58).map(x=>x*light);
    if(f.kind>=1.5&&f.kind<2.5)cc=cc.map(v=>v*2);
    ctx.fillStyle=rgb(cc);ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let p of pts.slice(1))ctx.lineTo(p[0],p[1]);ctx.closePath();ctx.fill();
    if(f.kind>.5&&f.kind<1.5&&pts.length===4){
       const bounds=pts.reduce((a,p)=>[Math.min(a[0],p[0]),Math.min(a[1],p[1]),Math.max(a[2],p[0]),Math.max(a[3],p[1])],[1e9,1e9,-1e9,-1e9]);
       if((bounds[2]-bounds[0])<4||(bounds[3]-bounds[1])<5)continue;
       const uv=f.v, cols=clamp(Math.round(Math.abs(uv[1].uv[0]-uv[0].uv[0])*.58),2,8),rows=clamp(Math.round(Math.abs(uv[2].uv[1]-uv[1].uv[1])*.45),2,18);
       // Bilinear projection onto each 3D façade. Windows respond to budget power.
       const interp=(u,v)=>{let a=pts[0],b=pts[1],c=pts[2],d=pts[3];return[(1-v)*((1-u)*a[0]+u*b[0])+v*((1-u)*d[0]+u*c[0]),(1-v)*((1-u)*a[1]+u*b[1])+v*((1-u)*d[1]+u*c[1])]};
       let tint=f.c[1]>.17?P.lime:P.cyan;
       for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
         if(hash(f.seed*1.9+col*13+row*87)<.26)continue;
         let x0=(col+.20)/cols,x1=(col+.73)/cols,y0=(row+.17)/rows,y1=(row+.67)/rows;
         let p0=interp(x0,y0),p1=interp(x1,y0),p2=interp(x1,y1),p3=interp(x0,y1);
         if(Math.abs(p1[0]-p0[0])+Math.abs(p3[1]-p0[1])<.8)continue;
         ctx.fillStyle=rgba(hash(f.seed+col*3+row)<.19?P.gold:tint,.20+.52*f.power);
         ctx.beginPath();ctx.moveTo(...p0);ctx.lineTo(...p1);ctx.lineTo(...p2);ctx.lineTo(...p3);ctx.closePath();ctx.fill();
       }
    }
  }
  // Additive vector geometry and moving aggregate flows.
  ctx.globalCompositeOperation='lighter';
  const lineDraw=(lines,step=1)=>{
    for(let i=0;i<lines.length;i+=14*step){let pa=this.project(lines.slice(i,i+3)),pb=this.project(lines.slice(i+7,i+10));if(pa[2]<=.1||pb[2]<=.1)continue;
      const c=lines.slice(i+3,i+6),opacity=lines[i+6];ctx.strokeStyle=rgba(c,opacity*.77);ctx.lineWidth=opacity>.40?1.25:.65;ctx.beginPath();ctx.moveTo(pa[0],pa[1]);ctx.lineTo(pb[0],pb[1]);ctx.stroke();}
  };
  lineDraw(this.staticGeo.lines,1);lineDraw(this.overlayGeo.lines,1);
  let ps=this.overlayGeo.points;
  for(let i=0;i<ps.length;i+=8){let p=this.project([ps[i],ps[i+1],ps[i+2]]);if(p[2]<=.1||p[0]<-30||p[0]>w+30||p[1]<-20||p[1]>h+20)continue;
    let col=[ps[i+3],ps[i+4],ps[i+5]],alpha=ps[i+6],size=clamp(ps[i+7]*27/p[2],.35,6.0);
    ctx.fillStyle=rgba(col,alpha*.85);ctx.beginPath();ctx.arc(p[0],p[1],size*.45,0,Math.PI*2);ctx.fill();
    if(ps[i+7]>=9&&alpha>.4){ctx.fillStyle=rgba(col,alpha*.13);ctx.beginPath();ctx.arc(p[0],p[1],size*1.25,0,Math.PI*2);ctx.fill()}
  }
  ctx.globalCompositeOperation='source-over';
  // Atmospheric ground glare overlays, visible without GPU shaders.
  const glow=ctx.createLinearGradient(0,h*.48,0,h*.95);glow.addColorStop(0,'rgba(2,16,24,0)');glow.addColorStop(1,'rgba(2,12,18,.16)');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
 }
 render(){const g=this.gl;if(!g){this.draw2D();return;}g.viewport(0,0,this.canvas.width,this.canvas.height);g.clearColor(.014,.028,.049,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.depthMask(true);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);this.drawMesh(g,this.staticGeo);g.depthMask(false);g.blendFunc(g.SRC_ALPHA,g.ONE);this.drawLines(g,this.staticGeo);this.drawLines(g,this.overlayGeo);this.drawPoints(g,this.overlayGeo);g.depthMask(true);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);}
 labels(){const el=this.labelLayer;if(!el||!this.mvp)return;let labels=[];
 let st=E.STATES||['Reached','Engaged','Joined','Tested','Activated','Renewed'];
 for(let world=0;world<2;world++){
 const rep=world?this.test:this.base;if(!rep)continue;let cx=world?9.25:-9.25;
 for(let i=0;i<6;i++){
  if(this.w<720 && ![2,3,4].includes(i))continue;
  const a=-Math.PI*.70+i*2*Math.PI/6,r=5.95,p=this.project([cx+r*Math.cos(a),2.25+(i===this.selectedStage?.32:0),r*Math.sin(a)]);
  if(p[2]<=0||p[0]<-80||p[0]>this.w+80||p[1]<0||p[1]>this.h-5)continue;
  labels.push(`<button class="stage-pin ${i===this.selectedStage?'on':''} ${world?'future':''}" style="left:${p[0].toFixed(1)}px;top:${p[1].toFixed(1)}px" data-stage="${i}" data-world="${world}"><b>${st[i].toUpperCase()}</b><span>${Math.round(rep.stages[i]).toLocaleString('en-US')}</span></button>`);
 }
 const p=this.project([cx,7.22,0]);if(p[2]>0&&p[0]>0&&p[0]<this.w&&p[1]>0&&p[1]<this.h)labels.push(`<div class="lab-pin ${world?'future':''}" style="left:${p[0]}px;top:${p[1]}px"><em>FULFILLMENT CORE</em><strong>${Math.round(rep.drawn)}</strong><small>modeled lab draws</small></div>`);
 }
 el.innerHTML=labels.join('');}
 hit(e){let rect=this.canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,hits=[];
 for(let world=0;world<2;world++)for(let i=0;i<6;i++){let a=-Math.PI*.70+i*2*Math.PI/6,cx=world?9.25:-9.25,r=5.95,p=this.project([cx+r*Math.cos(a),1.8,r*Math.sin(a)]),d=Math.hypot(p[0]-x,p[1]-y);hits.push({d,stage:i,world});}
 hits.sort((a,b)=>a.d-b.d);if(hits[0]?.d<55&&this.onStage)this.onStage(hits[0].stage,hits[0].world);}
 capture(){this.render();return this.canvas.toDataURL('image/png');}
}
root.ParallelScene=ParallelScene;
})(typeof globalThis!=='undefined'?globalThis:this);
