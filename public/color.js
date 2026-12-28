// Colour science helpers: gamut matrices, Oklab, frame analysis, look matching, LUT and CDL files.
const PRIM={srgb:[.64,.33,.30,.60,.15,.06],logc3:[.684,.313,.221,.848,.0861,-.102],logc4:[.7347,.2653,.1424,.8576,.0991,-.0308],slog3:[.766,.275,.225,.8,.089,-.087],redlog:[.780308,.304253,.121595,1.493994,.095612,-.084589],clog3:[.74,.27,.17,1.14,.08,-.1],vlog:[.73,.28,.165,.84,.1,-.03],bmdfilm:[.7177215,.3171181,.228041,.861569,.1005841,-.0820452],applelog:[.708,.292,.17,.797,.131,.046],flog2:[.708,.292,.17,.797,.131,.046],dlog:[.71,.31,.21,.88,.09,-.08]};
const W=[.3127,.3290];
export const mul=(a,b)=>{const o=Array(9);for(let r=0;r<3;r++)for(let c=0;c<3;c++)o[r*3+c]=a[r*3]*b[c]+a[r*3+1]*b[c+3]+a[r*3+2]*b[c+6];return o;};
export const inv=m=>{const [a,b,c,d,e,f,g,h,i]=m,A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,D=a*A+b*B+c*C;return [A,c*h-b*i,b*f-c*e,B,a*i-c*g,c*d-a*f,C,b*g-a*h,a*e-b*d].map(x=>x/D);};
const app=(m,v)=>[0,1,2].map(r=>m[r*3]*v[0]+m[r*3+1]*v[1]+m[r*3+2]*v[2]);
export function toXYZ(p){const X=i=>[p[i]/p[i+1],1,(1-p[i]-p[i+1])/p[i+1]];const r=X(0),g=X(2),b=X(4),m=[r[0],g[0],b[0],1,1,1,r[2],g[2],b[2]];const w=[W[0]/W[1],1,(1-W[0]-W[1])/W[1]],s=app(inv(m),w);return m.map((v,i)=>v*s[i%3]);}
const cache={};
export function inputMatrix(id){ if(!cache[id]){const m=mul(inv(toXYZ(PRIM.srgb)),toXYZ(PRIM[id]||PRIM.srgb)); cache[id]=new Float32Array([m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]]);} return cache[id]; }
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const s2l=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4, l2s=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;
export function oklab(r,g,b){r=s2l(r);g=s2l(g);b=s2l(b);const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];}
export function unoklab(L,a,b){let l=L+.3963377774*a+.2158037573*b,m=L-.1055613458*a-.0638541728*b,s=L-.0894841775*a-1.291485548*b;l=l**3;m=m**3;s=s**3;return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(v=>l2s(clamp(v)));}
export const hex=c=>'#'+c.map(v=>Math.round(clamp(v)*255).toString(16).padStart(2,'0')).join('').toUpperCase();
const lum=(r,g,b)=>.2126*r+.7152*g+.0722*b;

const NAMES=[['ink black','#0c0c0e'],['charcoal','#2b2c2f'],['slate grey','#5b626b'],['stone grey','#8d8c88'],['silver','#bfc1c4'],['bone white','#ece6d8'],['cool white','#eaf0f5'],['espresso brown','#2e1c12'],['chestnut','#6b3d22'],['rust','#a0451f'],['terracotta','#c1694a'],['tan','#b89470'],['warm skin','#d3a17f'],['peach','#f1bf9b'],['cream','#f3e1bf'],['sand','#d8bd8c'],['ochre','#bb8327'],['amber','#ec9a2c'],['golden yellow','#f2c542'],['mustard','#a9852a'],['olive','#64632f'],['moss green','#4c5f35'],['forest green','#1f3d2b'],['emerald','#1c8a5a'],['sage','#97a88b'],['mint','#b5dcc5'],['seafoam teal','#5fa9a0'],['deep teal','#0f4c50'],['petrol blue','#17394a'],['cyan','#36b9d6'],['sky blue','#8fbfe0'],['steel blue','#5a7f9c'],['cobalt','#2150a8'],['midnight navy','#0f1a33'],['indigo','#33307a'],['violet','#6d46a8'],['lavender','#b6a6d6'],['plum','#4d2245'],['magenta','#c42d86'],['rose pink','#e08aa0'],['blush','#ecc7c4'],['crimson','#a3182b'],['oxblood','#4a1016'],['scarlet','#dd3022'],['neon pink','#ff5fb0'],['dusty mauve','#8f6f7c']].map(([n,h])=>[n,oklab(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255))]);
export function colorName(L,a,b){let best='',d=9;for(const [n,c] of NAMES){const k=(c[0]-L)**2*.8+(c[1]-a)**2*5+(c[2]-b)**2*5;if(k<d){d=k;best=n;}}return best;}

export function analyze(img){ // ImageData, any small size
  const {data:d,width:w,height:h}=img,n=w*h,Ls=new Float32Array(n),as=new Float32Array(n),bs=new Float32Array(n),Y=new Float32Array(n);
  for(let i=0;i<n;i++){const r=d[i*4]/255,g=d[i*4+1]/255,b=d[i*4+2]/255;[Ls[i],as[i],bs[i]]=oklab(r,g,b);Y[i]=lum(s2l(r),s2l(g),s2l(b));}
  // letterbox
  const rowMax=y=>{let m=0;for(let x=0;x<w;x+=2)m=Math.max(m,Ls[y*w+x]);return m;},colMax=x=>{let m=0;for(let y=0;y<h;y+=2)m=Math.max(m,Ls[y*w+x]);return m;};
  let t=0,b=h-1,l=0,r=w-1;while(t<h*.4&&rowMax(t)<.13)t++;while(b>h*.6&&rowMax(b)<.13)b--;while(l<w*.4&&colMax(l)<.13)l++;while(r>w*.6&&colMax(r)<.13)r--;
  const even=(p,q,s)=>p>s*.025&&q>s*.025&&Math.abs(p-q)<s*.03; const box=[even(l,w-1-r,w)?l:0,even(t,h-1-b,h)?t:0,even(l,w-1-r,w)?r:w-1,even(t,h-1-b,h)?b:h-1];
  const idx=[];for(let y=box[1];y<=box[3];y++)for(let x=box[0];x<=box[2];x++)idx.push(y*w+x);
  const sorted=idx.map(i=>Ls[i]).sort((x,y)=>x-y),sy=idx.map(i=>Y[i]).sort((x,y)=>x-y),q=(a,p)=>a[Math.min(a.length-1,Math.floor(p*a.length))];
  const zones=[[0,.38],[.38,.68],[.68,1.01]].map(([lo,hi])=>{let A=0,B=0,c=0,C=0;for(const i of idx)if(Ls[i]>=lo&&Ls[i]<hi){A+=as[i];B+=bs[i];C+=Math.hypot(as[i],bs[i]);c++;}return c?{a:A/c,b:B/c,c:C/c,share:c/idx.length}:{a:0,b:0,c:0,share:0};});
  let C=0,mL=0,A=0,B=0;const hist=new Float32Array(36);for(const i of idx){const c=Math.hypot(as[i],bs[i]);C+=c;mL+=Ls[i];A+=as[i];B+=bs[i];if(c>.03)hist[Math.floor(((Math.atan2(bs[i],as[i])/Math.PI/2+1)%1)*36)]+=c;}
  C/=idx.length;mL/=idx.length;A/=idx.length;B/=idx.length;
  const p02=q(sy,.02),p10=q(sy,.1),p50=q(sy,.5),p90=q(sy,.9),p98=q(sy,.98);const stops=Math.log2((p98+.002)/(p02+.002));
  let sh=0,gr=0,gc=0,small=0;for(let y=box[1]+1;y<box[3];y++)for(let x=box[0]+1;x<box[2];x++){const i=y*w+x,e=Math.abs(4*Ls[i]-Ls[i-1]-Ls[i+1]-Ls[i-w]-Ls[i+w]);sh+=e;const g=Math.abs(Ls[i+1]-Ls[i-1])+Math.abs(Ls[i+w]-Ls[i-w]);if(g<.05){gr+=e;gc++;}}
  // practicals: bright pixels surrounded by darkness
  for(const i of idx)if(Ls[i]>.92&&mL<.5)small++;
  const pal=palette(idx,Ls,as,bs);
  // scheme
  let tot=0;for(const v of hist)tot+=v;let peak=0;for(let i=0;i<36;i++)if(hist[i]>hist[peak])peak=i;const around=(c,s)=>{let v=0;for(let k=-s;k<=s;k++)v+=hist[(c+k+72)%36];return v/(tot||1);};
  const main=around(peak,3),opp=around(peak+18,4);const scheme=C<.02?'monochrome':main>.8?'single-hue':opp>.13?'complementary':main+opp<.6?'multi-coloured':'analogous';
  const ch=[...sorted];return {w,h,mean:mL,chroma:C,a:A,b:B,p:{p02,p10,p50,p90,p98},black:q(ch,.01),white:q(ch,.99),stops,zones,palette:pal,scheme,detail:sh/idx.length,texture:gc?gr/gc:0,box,boxed:box[0]>0||box[1]>0,aspect:(box[2]-box[0]+1)/(box[3]-box[1]+1),points:small/idx.length,dark:idx.filter(i=>Ls[i]<.25).length/idx.length,bright:idx.filter(i=>Ls[i]>.85).length/idx.length};
}
function palette(idx,L,a,b){const k=9,N=idx.length,step=Math.max(1,Math.floor(N/5000)),pts=[];for(let i=0;i<N;i+=step)pts.push(idx[i]);
  const D=(i,c)=>(L[i]-c[0])**2*.7+(a[i]-c[1])**2*4+(b[i]-c[2])**2*4;let cs=[[L[pts[0]],a[pts[0]],b[pts[0]]]];const near=pts.map(()=>9);
  while(cs.length<k){const c=cs[cs.length-1];let m=0,mi=0;pts.forEach((p,j)=>{near[j]=Math.min(near[j],D(p,c));if(near[j]>m){m=near[j];mi=p;}});if(m<1e-5)break;cs.push([L[mi],a[mi],b[mi]]);}
  let cnt=[];for(let it=0;it<12;it++){const s=cs.map(()=>[0,0,0,0]);for(const p of pts){let bi=0,bd=9e9;cs.forEach((c,j)=>{const d=D(p,c);if(d<bd){bd=d;bi=j;}});const t=s[bi];t[0]+=L[p];t[1]+=a[p];t[2]+=b[p];t[3]++;}cnt=s.map(x=>x[3]);cs=s.map((x,j)=>x[3]?[x[0]/x[3],x[1]/x[3],x[2]/x[3]]:cs[j]);}
  let out=cs.map((c,j)=>({lab:c,share:cnt[j]/pts.length})).filter(c=>c.share>.004);
  out.sort((x,y)=>(y.share+Math.hypot(y.lab[1],y.lab[2])*1.2)-(x.share+Math.hypot(x.lab[1],x.lab[2])*1.2));
  const keep=[];for(const c of out){if(keep.length<6&&!keep.some(o=>Math.abs(o.lab[0]-c.lab[0])<.07&&Math.hypot(o.lab[1]-c.lab[1],o.lab[2]-c.lab[2])<.022))keep.push(c);}
  return keep.sort((x,y)=>x.lab[0]-y.lab[0]).map(c=>({hex:hex(unoklab(...c.lab)),name:colorName(...c.lab),share:c.share,lab:c.lab}));}

export const hueWord=(a,b,min=.008)=>{const c=Math.hypot(a,b);if(c<min)return 'neutral';const h=(Math.atan2(b,a)*180/Math.PI+360)%360;if(c<.026)return h<118||h>345?'faintly warm':h<175?'green-tinged':h<310?'cool':'magenta-tinged';return h<18?'rose':h<42?'red':h<62?'orange':h<82?'amber':h<105?'golden yellow':h<128?'yellow-green':h<158?'green':h<185?'emerald':h<212?'teal':h<238?'cyan-blue':h<268?'blue':h<292?'indigo':h<322?'violet':h<345?'magenta':'pink';};
export function describe(s){
  const key=s.mean<.33?'low-key':s.mean>.7?'high-key':s.mean<.45?'moody, mid-to-low key':'balanced mid-key';
  const con=s.stops>8.2?'very high contrast':s.stops>6.6?'strong contrast':s.stops>4.8?'medium contrast':'low contrast';
  const sat=s.chroma<.012?'monochrome':s.chroma<.032?'heavily muted colour':s.chroma<.058?'restrained colour':s.chroma<.095?'full colour':'highly saturated colour';
  const blk=s.black>.31?'lifted, milky blacks':s.black>.21?'soft blacks':'deep solid blacks';
  const wht=s.white>.985?'highlights reaching clip':s.white>.88?'bright controlled highlights':'held-back, creamy highlights';
  return {key,con,sat,blk,wht,shadow:hueWord(s.zones[0].a,s.zones[0].b,.009),mid:hueWord(s.zones[1].a,s.zones[1].b),high:hueWord(s.zones[2].a,s.zones[2].b),temp:s.b>.03?'warm':s.b>.012?'slightly warm':s.b<-.016?'cool':s.b<-.006?'slightly cool':'neutral'};
}

// --- reference matching: tone by luminance quantiles, colour by per-zone mean and spread ---
function stats(img){const {data:d}=img,n=d.length/4,L=[],a=[],b=[];for(let i=0;i<n;i++){const c=oklab(d[i*4]/255,d[i*4+1]/255,d[i*4+2]/255);L.push(c[0]);a.push(c[1]);b.push(c[2]);}
  const s=[...L].sort((x,y)=>x-y),Q=65,qs=Array.from({length:Q},(_,i)=>s[Math.min(n-1,Math.round(i/(Q-1)*(n-1)))]);const cen=[.12,.32,.52,.72,.92];
  const z=cen.map(c=>{let w=1e-6,A=0,B=0,AA=0,BB=0;for(let i=0;i<n;i++){const k=Math.exp(-(((L[i]-c)/.13)**2));w+=k;A+=k*a[i];B+=k*b[i];AA+=k*a[i]*a[i];BB+=k*b[i]*b[i];}A/=w;B/=w;return {A,B,sa:Math.sqrt(Math.max(AA/w-A*A,1e-6)),sb:Math.sqrt(Math.max(BB/w-B*B,1e-6)),w:w/n};});return {qs,z};}
export function matchLut(srcImg,refImg,{tone=1,color=1,skin=.5}={},N=33){
  const S=stats(srcImg),R=stats(refImg),out=new Float32Array(N*N*N*3),cen=[.12,.32,.52,.72,.92];
  const g=S.z.reduce((p,z)=>[p[0]+z.w,p[1]+z.A*z.w,p[2]+z.B*z.w],[0,0,0]),gr=R.z.reduce((p,z)=>[p[0]+z.w,p[1]+z.A*z.w,p[2]+z.B*z.w],[0,0,0]);const gA=gr[1]/gr[0]-g[1]/g[0],gB=gr[2]/gr[0]-g[2]/g[0];
  const T=S.z.map((s,i)=>{const r=R.z[i],conf=clamp(Math.min(s.w,r.w)*14);return {dA:conf*(r.A-s.A)+(1-conf)*gA,dB:conf*(r.B-s.B)+(1-conf)*gB,mA:s.A,mB:s.B,ka:1+conf*(clamp(r.sa/s.sa,.55,1.7)-1),kb:1+conf*(clamp(r.sb/s.sb,.55,1.7)-1)};});
  // smooth monotone tone curve with a slope limit so noise is not amplified
  const M=65,tc=new Float32Array(M);const pos=x=>{const q=S.qs;if(x<=q[0])return 0;if(x>=q[64])return 1;let i=0;while(i<63&&q[i+1]<x)i++;return (i+(x-q[i])/Math.max(q[i+1]-q[i],1e-5))/64;};const at=p=>{const x=clamp(p)*64,i=Math.min(63,Math.floor(x));return R.qs[i]+(R.qs[i+1]-R.qs[i])*(x-i);};
  for(let i=0;i<M;i++){const x=i/64;let y=at(pos(x));if(x<S.qs[0])y=R.qs[0]*x/Math.max(S.qs[0],1e-4);if(x>S.qs[64])y=R.qs[64]+(1-R.qs[64])*(x-S.qs[64])/Math.max(1-S.qs[64],1e-4);tc[i]=y*.88+x*.12;}
  for(let it=0;it<14;it++){const c=tc.slice();for(let i=1;i<M-1;i++)tc[i]=(c[i-1]+2*c[i]+c[i+1])/4;}
  for(let i=1;i<M;i++){const d=tc[i]-tc[i-1];tc[i]=tc[i-1]+clamp(d,.25/64,2.4/64);} const over=Math.max(1,tc[M-1]);for(let i=0;i<M;i++)tc[i]/=over;
  const tone_=x=>{const p=clamp(x)*64,i=Math.min(63,Math.floor(p));return tc[i]+(tc[i+1]-tc[i])*(p-i);};
  let o=0;for(let bi=0;bi<N;bi++)for(let gi=0;gi<N;gi++)for(let ri=0;ri<N;ri++){const c=oklab(ri/(N-1),gi/(N-1),bi/(N-1));let w=0,dA=0,dB=0,ka=0,kb=0,mA=0,mB=0;T.forEach((t,i)=>{const k=Math.exp(-(((c[0]-cen[i])/.15)**2))+1e-6;w+=k;dA+=k*t.dA;dB+=k*t.dB;ka+=k*t.ka;kb+=k*t.kb;mA+=k*t.mA;mB+=k*t.mB;});
    dA/=w;dB/=w;ka/=w;kb/=w;mA/=w;mB/=w;const h=Math.atan2(c[2],c[1]),C=Math.hypot(c[1],c[2]);const sk=skin*clamp(1-Math.abs(h-.85)/.5)*clamp((C-.02)/.04)*clamp((.2-C)/.06);const amt=color*(1-.6*sk);
    const damp=clamp(1-Math.max(0,C-.2)*2.2,.35,1);const fade=clamp(c[0]/.12)*clamp((1.02-c[0])/.1);
    const A=c[1]+amt*fade*(dA*damp+(c[1]-mA)*(ka-1)),B=c[2]+amt*fade*(dB*damp+(c[2]-mB)*(kb-1));const L=c[0]+(tone_(c[0])-c[0])*tone;const v=unoklab(L,A,B);out[o++]=v[0];out[o++]=v[1];out[o++]=v[2];}
  return out;}

// --- files ---
export function parseCube(txt){let n=0,mn=[0,0,0],mx=[1,1,1];const v=[];for(let l of txt.split(/\r?\n/)){l=l.trim();if(!l||l[0]==='#')continue;if(/^LUT_1D_SIZE/i.test(l))throw Error('That is a 1D LUT. Prelight loads 3D .cube files.');let m;if(m=l.match(/^LUT_3D_SIZE\s+(\d+)/i)){n=+m[1];continue;}if(m=l.match(/^DOMAIN_MIN\s+(.+)/i)){mn=m[1].trim().split(/\s+/).map(Number);continue;}if(m=l.match(/^DOMAIN_MAX\s+(.+)/i)){mx=m[1].trim().split(/\s+/).map(Number);continue;}const p=l.split(/\s+/).map(Number);if(p.length===3&&p.every(Number.isFinite))v.push(p[0],p[1],p[2]);}
  if(!n||n>129||v.length!==n*n*n*3)throw Error('This .cube file is incomplete or not a 3D LUT.');if(mn.some(x=>x!==0)||mx.some(x=>x!==1))throw Error('This LUT uses a custom input domain, which Prelight does not support.');return {n,data:new Float32Array(v)};}
export function writeCube(d,n,title){let s=`TITLE "${title.replace(/["\r\n]/g,'')}"\n# Colour only. Lens, glow, vignette, windows, grain and texture are not part of a LUT.\nLUT_3D_SIZE ${n}\nDOMAIN_MIN 0 0 0\nDOMAIN_MAX 1 1 1\n`;const o=[];for(let b=0;b<n;b++)for(let g=0;g<n;g++)for(let r=0;r<n;r++){const i=(b*n*n+g*n+r)*4;o.push(d[i].toFixed(6)+' '+d[i+1].toFixed(6)+' '+d[i+2].toFixed(6));}return s+o.join('\n')+'\n';}
export const writeCDL=(c,sat,id)=>`<?xml version="1.0" encoding="UTF-8"?>\n<ColorDecisionList xmlns="urn:ASC:CDL:v1.01">\n  <ColorDecision>\n    <ColorCorrection id="${id.replace(/[^\w-]/g,'_')}">\n      <SOPNode>\n        <Slope>${c.slope.map(x=>x.toFixed(6)).join(' ')}</Slope>\n        <Offset>${c.offset.map(x=>x.toFixed(6)).join(' ')}</Offset>\n        <Power>${c.power.map(x=>x.toFixed(6)).join(' ')}</Power>\n      </SOPNode>\n      <SatNode><Saturation>${sat.toFixed(6)}</Saturation></SatNode>\n    </ColorCorrection>\n  </ColorDecision>\n</ColorDecisionList>\n`;

// monotone cubic through points [[x,y]...]
export function spline(pts,wrap){let p=[...pts].sort((a,b)=>a[0]-b[0]);if(wrap){const f=p[0],l=p[p.length-1];p=[[l[0]-1,l[1]],...p,[f[0]+1,f[1]]];if(p.length>4)p=[[p[p.length-3][0]-1,p[p.length-3][1]],...p];}
  const n=p.length;if(n===1)return()=>p[0][1];const d=[],m=[];for(let i=0;i<n-1;i++)d.push((p[i+1][1]-p[i][1])/Math.max(p[i+1][0]-p[i][0],1e-5));m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:(d[i-1]+d[i])/2;for(let i=0;i<n-1;i++){if(d[i]===0){m[i]=m[i+1]=0;continue;}const a=m[i]/d[i],b=m[i+1]/d[i],s=a*a+b*b;if(s>9){const t=3/Math.sqrt(s);m[i]=t*a*d[i];m[i+1]=t*b*d[i];}}
  return x=>{if(x<=p[0][0])return p[0][1];if(x>=p[n-1][0])return p[n-1][1];let i=0;while(i<n-2&&p[i+1][0]<x)i++;const h=p[i+1][0]-p[i][0],t=(x-p[i][0])/h,t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*p[i][1]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*p[i+1][1]+(t3-t2)*h*m[i+1];};}

export function exif(buf){ // JPEG APP1 only
  try{const v=new DataView(buf);if(v.getUint16(0)!==0xffd8)return null;let o=2;while(o<v.byteLength-4){const m=v.getUint16(o),l=v.getUint16(o+2);if(m===0xffe1&&v.getUint32(o+4)===0x45786966){const t=o+10,le=v.getUint16(t)===0x4949,u16=p=>v.getUint16(p,le),u32=p=>v.getUint32(p,le),out={};const rd=ifd=>{const n=u16(ifd);for(let i=0;i<n;i++){const e=ifd+2+i*12,tag=u16(e),ty=u16(e+2),c=u32(e+4),vp=e+8,p=c*({1:1,2:1,3:2,4:4,5:8,10:8}[ty]||1)>4?t+u32(vp):vp;const val=()=>ty===2?Array.from({length:c},(_,k)=>String.fromCharCode(v.getUint8(p+k))).join('').replace(/\0.*$/,'').trim():ty===3?u16(p):ty===4?u32(p):ty===5?u32(p)/(u32(p+4)||1):null;
      if(tag===0x10f)out.make=val();if(tag===0x110)out.model=val();if(tag===0x8769)rd(t+u32(vp));if(tag===0x829a)out.exp=val();if(tag===0x829d)out.f=val();if(tag===0x8827)out.iso=val();if(tag===0x920a)out.focal=val();if(tag===0xa405)out.f35=val();if(tag===0xa434)out.lens=val();}};rd(t+u32(t+4));return Object.keys(out).length?out:null;}if((m&0xff00)!==0xff00)break;o+=2+l;}}catch{}return null;}
