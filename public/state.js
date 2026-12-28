import { CAMERAS, LENSES, FILTERS, FILMS, PROCESSES, PRINTS, LOOKS, FORMATS, ASPECTS } from './data.js';
import { spline, clamp } from './color.js';
export const find={camera:id=>CAMERAS.find(x=>x.id===id),lens:id=>LENSES.find(x=>x.id===id),filter:id=>FILTERS.find(x=>x.id===id)||FILTERS[0],film:id=>FILMS.find(x=>x.id===id)||FILMS[0],process:id=>PROCESSES.find(x=>x.id===id)||PROCESSES[0],print:id=>PRINTS.find(x=>x.id===id)||PRINTS[0],look:id=>LOOKS.find(x=>x.id===id)||LOOKS[0]};
const ball=()=>({x:0,y:0,m:0});
export const newSec=()=>({on:false,name:'',key:false,hue:50,hw:22,hs:12,cl:.02,ch:.4,cs:.02,ll:.05,lh:1,ls:.05,inv:false,win:0,x:.5,y:.45,w:.22,h:.3,rot:0,soft:.5,winv:false,exp:0,temp:0,tint:0,sat:100,shift:0});
export const newGrade=()=>({contrast:0,pivot:42,hi:0,sh:0,wh:0,bl:0,sat:100,vib:0,hue:0,clarity:0,sharpen:0,lift:ball(),gamma:ball(),gain:ball(),offset:ball(),lumMix:0,logS:ball(),logM:ball(),logH:ball(),lowR:33,highR:55,zones:Array.from({length:6},()=>[0,0]),mix:[100,0,0,0,100,0,0,0,100],curves:newCurves(),bands:Array.from({length:8},()=>[0,0,0]),split:{sh:220,ss:0,hh:40,hs:0,b:0},clipHi:0,clipLo:0,sec:[newSec(),newSec(),newSec()]});
export const newCurves=()=>({m:[[0,0],[1,1]],r:[[0,0],[1,1]],g:[[0,0],[1,1]],b:[[0,0],[1,1]],hh:[],hs:[],hl:[],ls:[],ss:[]});
export const newOptics=()=>({bl:0,hal:0,st:0,sc:'',gh:0,ve:0,ca:0,di:0,vi:0,so:0,ed:0,sw:0,ov:0,bu:0,star:0,dof:0,fx:.5,fy:.45,fr:20,ff:35,fm:0,blades:0,gth:62});
export const newTexture=()=>({grain:0,gsize:100,gcol:45,gshadow:30,noise:0,dust:0,scratch:0,flicker:0,weave:0,vhs:0,leak:0,gate:0,smear:0,haze:0,hazeC:'#b9c4cf'});
export const newState=()=>({v:2,input:'srgb',exposure:0,temp:0,tint:0,camera:null,cameraAmt:100,lens:null,lensAmt:100,filter:'none',filterAmt:100,focal:null,stop:'',film:'none',filmAmt:100,format:'auto',process:'none',print:'none',printAmt:100,look:'none',lookAmt:100,
  optics:newOptics(),tex:newTexture(),grade:newGrade(),off:{},aspect:0,pan:[0,0],punch:false,base:35,seed:7,
  match:{on:false,ref:null,tone:80,color:90,skin:50},lut:{name:'',amt:100},
  dir:{medium:'Still frame'},subject:'',setting:'',target:'universal',gear:'both',length:'full',attach:'none'});
export const clone=o=>JSON.parse(JSON.stringify(o));
// fill fields missing from saved or imported looks so old files keep loading
export function hydrate(s){const b=newState(),m=(x,y)=>{if(Array.isArray(x))return Array.isArray(y)?y:x;if(x&&typeof x==='object'){const o={...x};if(y&&typeof y==='object')for(const k in y)o[k]=k in x?m(x[k],y[k]):y[k];return o;}return y===undefined||(typeof x==='number'&&!Number.isFinite(y))?x:y;};const r=m(b,s||{});if(r.camera&&!find.camera(r.camera))r.camera=null;if(r.lens&&!find.lens(r.lens))r.lens=null;while(r.grade.sec.length<3)r.grade.sec.push(newSec());return r;}

export const ballRGB=(b,k)=>[104,224,344].map(d=>(Math.cos(d*Math.PI/180)*b.x+Math.sin(d*Math.PI/180)*b.y)*k);
export function cdl(g){const L=ballRGB(g.lift,.15).map(v=>v+g.lift.m*.0022),G=ballRGB(g.gain,.32).map(v=>1+v+g.gain.m*.006),O=ballRGB(g.offset,.12).map(v=>v+g.offset.m*.002),M=ballRGB(g.gamma,.45).map(v=>2**(v+g.gamma.m*.011));
  return {slope:G.map((v,i)=>Math.max(0,v-L[i])),offset:L.map((v,i)=>v+O[i]),power:M.map(v=>1/v)};}
const layerVec=(l,amt,out,i)=>{const z=[0,0,0],t=a=>(a||z).map(v=>v/100),o=i*28;out.set([l.c||0,l.b||0,l.w||0,l.s??1],o);out.set([...t(l.sh),l.d||0],o+4);out.set([...t(l.mi),0],o+8);out.set([...t(l.hi),0],o+12);out.set([...(l.h||z).map(v=>v*Math.PI/180),amt],o+16);out.set([...(l.k||[1,1,1]),0],o+20);out.set([...(l.bw||z),l.bw?1:0],o+24);};
const isId=p=>p.length===2&&p[0][0]===0&&p[0][1]===0&&p[1][0]===1&&p[1][1]===1;
export const BANDS=[['Red',29,'#d9524a'],['Orange',58,'#dd8a45'],['Yellow',102,'#d3b93f'],['Green',142,'#58ab55'],['Cyan',195,'#3fb0b0'],['Blue',255,'#4a7fd0'],['Purple',302,'#8a63cf'],['Magenta',346,'#cf5aa0']];
export function curveData(g){const c=g.curves,hb=g.bands.some(b=>b.some(v=>v));const used=!isId(c.m)||!isId(c.r)||!isId(c.g)||!isId(c.b)||c.hh.length||c.hs.length||c.hl.length||c.ls.length||c.ss.length||hb;if(!used)return null;
  const d=new Float32Array(1024*4*4),m=spline(c.m),R=spline(c.r),G=spline(c.g),B=spline(c.b),w=(p,wr)=>p.length?spline(p,wr):()=>.5,hh=w(c.hh,1),hs=w(c.hs,1),hl=w(c.hl,1),ls=w(c.ls),ss=w(c.ss);
  for(let i=0;i<1024;i++){const x=i/1023,mx=clamp(m(x)),o=i*4;d[o]=clamp(R(mx));d[o+1]=clamp(G(mx));d[o+2]=clamp(B(mx));
    const deg=i/1024*360;let H=0,Sx=0,Lx=0;if(hb){let k=0;for(let j=0;j<8;j++){const a=BANDS[j][1],b=BANDS[(j+1)%8][1]+(j===7?360:0);const q=deg<BANDS[0][1]?deg+360:deg;if(q>=a&&q<b){const t=(q-a)/(b-a),s=t*t*(3-2*t),A=g.bands[j],Bn=g.bands[(j+1)%8];H=A[0]*(1-s)+Bn[0]*s;Sx=A[1]*(1-s)+Bn[1]*s;Lx=A[2]*(1-s)+Bn[2]*s;k=1;break;}}}
    const p=4096+o,u=i/1024;d[p]=((hh(u)-.5)*120+H*.6)*Math.PI/180;d[p+1]=Math.max(0,hs(u)*2*(1+Sx/100));d[p+2]=Math.max(0,(.5+hl(u))*(1+Lx/250));
    const q=8192+o;d[q]=Math.max(0,ls(x)*2);d[q+1]=Math.max(0,ss(x)*2);}
  return d;}
export function cropRect(s,w,h){const a=ASPECTS[s.aspect]?.[1]||0,src=w/h;let cw=1,ch=1;if(a){if(a<src)cw=a/src;else ch=src/a;}if(s.punch&&s.focal&&s.base){const k=clamp(s.base/s.focal,.05,1);cw*=k;ch*=k;}return [(1-cw)*(.5+s.pan[0]/2),(1-ch)*(.5+s.pan[1]/2),cw,ch];}
export function fxOf(s){const L=s.lens?find.lens(s.lens).fx:{},F=find.filter(s.filter).fx,la=s.off.lens?0:s.lensAmt/100,fa=s.off.lens?0:s.filterAmt/100,o=s.off.optics?{}:s.optics,out={};
  for(const k of ['bl','ve','st','gh','ca','di','vi','so','ed','sw','ov','bu','star','wa','ti','co'])out[k]=((L[k]||0)*la+(F[k]||0)*fa+(o[k]||0))/100;out.ov=Math.min(1,out.ov);out.bu=Math.min(1,out.bu);out.sc=(o.st>0&&o.sc)||(la&&L.sc)||(fa&&F.sc)||o.sc||'#4f8dff';return out;}
const has=o=>Object.values(o).some(v=>typeof v==='number'&&v!==0);
export function resolve(s,{w,h}){
  const cam=s.camera&&!s.off.camera?find.camera(s.camera):null,film=s.off.film?find.film('none'):find.film(s.film),proc=s.off.film?find.process('none'):find.process(s.process),print=s.off.film?find.print('none'):find.print(s.print),look=s.off.look?find.look('none'):find.look(s.look);
  const ca=s.cameraAmt/100,fa=s.filmAmt/100,C=cam?cam.cam:{},g=s.off.grade?newGrade():s.grade,t=s.off.tex?newTexture():s.tex,o=s.off.optics?newOptics():s.optics;
  const fx=fxOf(s);fx.hal=(film.hal*fa+(o.hal||0))/100;fx.so+=(C.so||0)*ca/100;fx.vi+=(C.vi||0)*ca/100;
  const L=new Float32Array(5*28);layerVec(cam?cam.layer:{},cam?ca:0,L,0);layerVec(film.layer,film.id==='none'?0:fa,L,1);layerVec(proc.layer,proc.id==='none'?0:1,L,2);layerVec(look.layer,look.id==='none'?0:s.lookAmt/100,L,3);layerVec(print.layer,print.id==='none'?0:s.printAmt/100,L,4);
  const c=cdl(g),fmtId=s.format!=='auto'?s.format:(cam&&cam.fmt&&!['sd','hd'].includes(cam.fmt)?cam.fmt:'35mm'),fmt=FORMATS[fmtId];
  const zones=new Float32Array(12);g.zones.forEach((z,i)=>{zones[i*2]=z[0]/50;zones[i*2+1]=z[1]/100;});
  const mix=new Float32Array(9);for(let r=0;r<3;r++)for(let k=0;k<3;k++)mix[k*3+r]=g.mix[r*3+k]/100;
  const tint=(h,sat)=>{const a=(h-0)*Math.PI/180,k=sat/100*.22;return [Math.cos(a),Math.cos(a-2*Math.PI/3),Math.cos(a+2*Math.PI/3)].map(v=>v*k);};
  const Q=new Float32Array(3*24),on=new Int32Array(3),R=Math.PI/180;g.sec.forEach((q,i)=>{if(i>2)return;on[i]=q.on?1:0;const k=i*24;Q.set([q.hue*R,q.hw>=178?4:q.hw*R,q.hs*R,q.key?1:0, q.cl,q.ch>=.39?2:q.ch,q.cs,q.inv?1:0, q.ll<=0?-1:q.ll,q.lh>=1?2:q.lh,q.ls,q.win, q.x,1-q.y,q.w,q.h, -q.rot*R,q.soft,q.winv?1:0,q.shift*R, q.exp/40,q.temp/50,q.tint/50,q.sat/100],k);});
  const wb=[2**(s.temp*.005+s.tint*.0015),2**(-s.tint*.0032),2**(-s.temp*.0062+s.tint*.0015)],wl=.2126*wb[0]+.7152*wb[1]+.0722*wb[2];
  const nz=k=>ballZero(g[k]);
  const color={uL:L,uRoll:clamp(Math.max((C.r||0)*ca*.55,s.input==='srgb'?clamp(s.exposure*.14,0,.3):0,fx.bl>.05?.12:0),0,.6),uSlope:c.slope,uOffset:c.offset,uPower:c.power,uBasic:[g.contrast/100*(g.contrast>0?.9:.75),g.pivot/100,g.sat/100,g.vib/100],uTone:[g.hi/100,g.sh/100,g.wh/100,g.bl/100],uHue:g.hue*R,uLumMix:g.lumMix/100,
    uLogS:ballRGB(g.logS,.12).map(v=>v+g.logS.m*.0014),uLogM:ballRGB(g.logM,.12).map(v=>v+g.logM.m*.0014),uLogH:ballRGB(g.logH,.12).map(v=>v+g.logH.m*.0014),uLogR:[g.lowR/100,g.highR/100],uZone:zones,uMix:mix,uSplitS:[...tint(g.split.sh,g.split.ss),0],uSplitH:[...tint(g.split.hh,g.split.hs),0],uSplitB:g.split.b/100,uClipS:[g.clipHi/100,g.clipLo/100],uUseCurves:curveData(g)?1:0,uQ:Q,uSecOn:on,uMatchA:s.match.on&&!s.off.match?1:0,uLutA:s.lut.name&&!s.off.lut?s.lut.amt/100:0};
  const rnd=k=>{const x=Math.sin(s.seed*12.9898+k*78.233)*43758.5453;return x-Math.floor(x)-.5;},wv=((C.we||0)*ca+t.weave)/100;
  const sd=C.vhs?C.vhs*ca:0;
  return {input:s.input,exposure:s.exposure,wb:wb.map(v=>v/wl),crop:cropRect(s,w,h),weave:[rnd(1)*wv*.008,rnd(2)*wv*.012],fx,glowTh:o.gth/100,lensTint:[1+.24*fx.wa+.06*fx.ti,1+.02*fx.wa-.09*fx.ti,1-.42*fx.wa+.06*fx.ti],
    dof:{amt:o.dof/100,x:o.fx,y:o.fy,r:o.fr/100*.6,f:o.ff/100,mode:o.fm,blades:o.blades},clarity:g.clarity/100*.9,sharp:g.sharpen/100*1.2+(C.sh||0)*ca*.012,color,seed:s.seed,
    tex:{grain:Math.max(0,(film.id==='none'?0:film.grain*fa*fmt[1]+(proc.grain||0))+t.grain)/100,gsize:fmt[2]/900*t.gsize/100,gcol:film.layer.bw||look.layer.bw?0:t.gcol/100,gshadow:t.gshadow/100,noise:((C.n||0)*ca*.55+t.noise)/100,dust:t.dust/100,scratch:t.scratch/100,flicker:t.flicker/100,vhs:Math.min(1,(sd+t.vhs)/100),leak:t.leak/100,gate:t.gate/100,smear:t.smear/100,haze:t.haze/100,hazeC:[1,3,5].map(i=>parseInt(t.hazeC.slice(i,i+2),16)/255)},fmtId};
}
const ballZero=b=>!b.x&&!b.y&&!b.m;
export const changed=(s,key)=>JSON.stringify(s[key])!==JSON.stringify(newState()[key]);
// lens maths for the chosen sensor
export function lensMath(s,dist=2.5){const cam=s.camera?find.camera(s.camera):null,[sw,sh]=cam?cam.size:[24.89,18.66],l=s.lens?find.lens(s.lens):null,sq=l?l.squeeze:1,f=s.focal||50;const a=ASPECTS[s.aspect]?.[1]||0;let w=sw*sq,h=sh;if(a){if(w/h>a)w=h*a;else h=w/a;}
  const N=parseFloat((s.stop||'2.8').replace(/[^\d.]/g,''))||2.8,coc=Math.hypot(sw,sh)/1500,H=f*f/(N*coc)+f,d=dist*1000,near=d*(H-f)/(H+d-2*f),far=d>=H?Infinity:d*(H-f)/(H-d);
  return {hfov:2*Math.atan(w/2/f)*180/Math.PI,vfov:2*Math.atan(h/2/f)*180/Math.PI,ff:f*36/w,near:near/1000,far:far/1000,hyper:H/1000,frameW:w/f*dist,w,h,name:cam?cam.name:'Super 35 (assumed)'};}
