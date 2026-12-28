import { inputMatrix } from './color.js';
import { INPUTS } from './data.js';

const VS=`#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const H=`#version 300 es
precision highp float; precision highp sampler3D; in vec2 uv; out vec4 o;
#define PI 3.14159265
const vec3 LW=vec3(.2126,.7152,.0722);
float lum(vec3 c){return dot(c,LW);}
vec3 toLin(vec3 v){v=max(v,0.);return mix(v/12.92,pow((v+.055)/1.055,vec3(2.4)),step(.04045,v));}
vec3 toEnc(vec3 v){v=max(v,0.);return mix(v*12.92,1.055*pow(v,vec3(1./2.4))-.055,step(.0031308,v));}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`;
// camera log decoding, scene-linear out in Rec.709 primaries
const DECODE=`
uniform int uInput; uniform mat3 uIn; uniform float uExp; uniform vec3 uWB;
float dec(float x){
  if(uInput==1) return x>.1496582? (pow(10.,(x-.385537)/.247190)-.052272)/5.555556 : (x-.092809)/5.367655;
  if(uInput==2){ const float a=(262144.-16.)/117.45,b=(1023.-95.)/1023.,c=95./1023.; float s=(7.*log(2.)*exp2(7.-14.*c/b))/(a*b); float t=(exp2(14.*(-c/b)+6.)-64.)/a; return x<0.? x*s+t : (exp2(14.*(x-c)/b+6.)-64.)/a; }
  if(uInput==3) return x>=171.2102946929/1023.? pow(10.,(x*1023.-420.)/261.5)*.19-.01 : (x*1023.-95.)*.01125/(171.2102946929-95.);
  if(uInput==4) return x<0.? x/15.1927-.01 : (pow(10.,x/.224282)-1.)/155.975327-.01;
  if(uInput==5) return .9*(x<.097465473? -(pow(10.,(.12783901-x)/.36726845)-1.)/14.98325 : x<=.15277891? (x-.12512219)/1.9754798 : (pow(10.,(x-.12240537)/.36726845)-1.)/14.98325);
  if(uInput==6) return x<.181? (x-.125)/5.6 : pow(10.,(x-.598206)/.241514)-.00873;
  if(uInput==7) return x<.13388378? (x-.09246575342)/8.283605932 : exp((x-.5300133392)/.08692876065)-.005494072432;
  if(uInput==8){ float pt=47.28711236*pow(.01+.05641088,2.); return x>=pt? exp2((x-.69336945)/.08550479)-.00964052 : sqrt(max(x,0.)/47.28711236)-.05641088; }
  if(uInput==9) return x>=.100686685? pow(10.,(x-.384316)/.245281)/5.555556-.064829/5.555556 : (x-.092864)/8.799461;
  if(uInput==10) return x<=.14? (x-.0929)/6.025 : (pow(10.,3.89616*x-2.27752)-.0108)/.9892;
  return x;
}
vec3 filmic(vec3 x){ x=max(x,0.); // maps .18 near .18, long shoulder to 1
  x*=1.22; return x*(1.+x/214.)/(1.+x); }
vec3 decodeInput(vec3 c){
  vec3 l;
  if(uInput==0) l=toLin(c);
  else l=uIn*vec3(dec(c.r),dec(c.g),dec(c.b));
  l*=exp2(uExp)*uWB;
  if(uInput!=0) l=min(filmic(l),1.);
  return l;
}`;
const S={};
S.input=H+DECODE+`
uniform sampler2D T; uniform vec4 uCrop; uniform float uDist,uCA,uAsp,uWeaveX,uWeaveY;
vec2 warp(vec2 q,float k){ vec2 c=(q-.5)*vec2(uAsp,1.); float r2=dot(c,c)/(.25*(uAsp*uAsp+1.)); 
  float s=1.+k*(r2-1.)*(k>0.?1.:1.); return .5+c*s/vec2(uAsp,1.); }
void main(){
  vec2 q=uv+vec2(uWeaveX,uWeaveY); vec3 c=vec3(0.);
  if(uCA<.00001){ vec2 w=warp(q,uDist); c=decodeInput(texture(T,uCrop.xy+vec2(w.x,1.-w.y)*uCrop.zw).rgb);
  } else { vec3 ws=vec3(0.); 
    for(int i=0;i<9;i++){ float t=float(i)/8.; vec3 w3=vec3(smoothstep(.45,1.,t)+.02,1.-abs(t*2.-1.)+.02,smoothstep(.55,0.,t)+.02);
      vec2 w=warp(q,uDist); w=.5+(w-.5)*(1.+uCA*(t-.5)*(.25+2.*dot(w-.5,w-.5)));
      c+=w3*decodeInput(texture(T,uCrop.xy+vec2(w.x,1.-w.y)*uCrop.zw).rgb); ws+=w3; }
    c/=ws; }
  o=vec4(c,1.);
}`;
// variable bokeh: resolution, edge falloff, swirl, oval and bubble shaping, focus field
S.lens=H+`
uniform sampler2D T; uniform float uAsp,uSoft,uEdge,uSwirl,uOval,uBubble,uDof,uFr,uFf; uniform vec2 uFp; uniform int uFm; uniform float uBlades;
void main(){
  vec2 c=(uv-.5)*vec2(uAsp,1.); float r=length(c)/(.5*length(vec2(uAsp,1.))); 
  float d; if(uFm==0) d=length((uv-uFp)*vec2(uAsp,1.)); else d=abs(uv.y-uFp.y);
  float f=smoothstep(uFr,uFr+uFf+.001,d);
  float coc=uSoft*.0016+uEdge*.010*pow(r,2.4)+uDof*.034*f;
  vec3 b=texture(T,uv).rgb;
  vec2 rad=normalize(c+1e-5),tan_=vec2(-rad.y,rad.x);
  // stretch small out-of-focus lights already in the picture: vertical for anamorphic, around the axis for swirl
  vec3 hi=vec3(0.); float edge=max(f*uDof,smoothstep(.10,.42,r));
  for(int m=0;m<2;m++){ float amt=m==0?uOval:uSwirl*r; if(amt<.02||edge<.01) continue; vec2 dir=(m==0?vec2(0.,1.):tan_)/vec2(uAsp,1.); float e=(m==0?.024:.033)*amt;
    for(int sd=-1;sd<=1;sd+=2){ vec2 dd=dir*float(sd); float far=0.; for(int j=0;j<5;j++) far+=lum(texture(T,uv+dd*(e+.12+.014*float(j))).rgb)*.2; float open=1.-smoothstep(.22,.75,far);
      for(int j=1;j<=8;j++){ float t=float(j)/8.; vec2 q=uv+dd*e*t; vec3 s=texture(T,q).rgb; float l=max(s.r,max(s.g,s.b)); if(l<.3) continue;
        // a defocused disc has bright neighbours all round; a sharp lamp or glint does not, and must keep its shape
        const float R=.012; float ring=0.; for(int m=0;m<8;m++){ float g=float(m)*.785398; ring+=min(lum(texture(T,q+vec2(cos(g)/uAsp,sin(g))*R).rgb),lum(s)); }
        float solid=smoothstep(.8,.96,ring/8./max(lum(s),1e-4)); // discs are flat, wet skin and cloth are not
         hi=max(hi,s*smoothstep(.45,.75,l)*solid*open*(1.-.45*t*t*t)); } } }
  if(coc<.0004){o=vec4(max(b,hi*edge),1.);return;}
  float sw=uSwirl*smoothstep(.12,1.,r)*.9;
  float ov=1.+uOval*.75;
  vec3 a=vec3(0.); float W=0.; const int N=110;
  for(int i=0;i<N;i++){
    float t=(float(i)+.5)/float(N); float rr=sqrt(t); float an=float(i)*2.39996323;
    vec2 k=vec2(cos(an),sin(an))*rr;
    if(uBlades>2.){ float s=2.*PI/uBlades; float m=mod(an,s)-s*.5; k*=cos(s*.5)/cos(m); }
    k=tan_*dot(k,tan_)*(1.+sw*.9)+rad*dot(k,rad)*(1.-sw*.62);
    k.x/=ov; k.y*=mix(1.,1.12,uOval);
    vec2 q=uv+k*coc/vec2(uAsp,1.);
    vec3 s=texture(T,q).rgb; float l=lum(s);
    float w=1.+ (uDof*2.5+uEdge*1.2)*l*l*3.;
    w*=mix(1.,.25+2.4*smoothstep(.55,1.,rr),uBubble);
    a+=s*w; W+=w;
  }
  o=vec4(max(a/W,hi*edge),1.);
}`;
S.bright=H+`uniform sampler2D T; uniform float uTh; void main(){ vec3 c=vec3(0.);
  vec2 px=1./vec2(textureSize(T,0)); for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; c+=min(texture(T,uv+d*px).rgb,vec3(4.)); } c*=.25;
  float l=mix(lum(c),max(c.r,max(c.g,c.b)),.3); float k=smoothstep(uTh*.8,1.,l); o=vec4(c*k*(1.+3.*k*k*k),k); }`;
S.down=H+`uniform sampler2D T; void main(){ vec2 px=1./vec2(textureSize(T,0)); vec4 c=texture(T,uv)*4.;
  c+=texture(T,uv+px*vec2(1,1))+texture(T,uv+px*vec2(-1,1))+texture(T,uv+px*vec2(1,-1))+texture(T,uv+px*vec2(-1,-1)); o=c/8.; }`;
S.up=H+`uniform sampler2D T,B; uniform float uMix; void main(){ vec2 px=1./vec2(textureSize(T,0)); vec4 c=texture(T,uv+px*vec2(-2,0))+texture(T,uv+px*vec2(2,0))+texture(T,uv+px*vec2(0,2))+texture(T,uv+px*vec2(0,-2));
  c+=2.*(texture(T,uv+px)+texture(T,uv-px)+texture(T,uv+px*vec2(1,-1))+texture(T,uv+px*vec2(-1,1))); o=mix(texture(B,uv),c/12.,uMix); }`;
S.streak=H+`uniform sampler2D T; uniform vec2 uDir; uniform float uK,uFall; void main(){ vec4 a=vec4(0.); float W=0.;
  for(int i=-4;i<=4;i++){ float w=pow(uFall,abs(float(i))*uK); vec2 q=uv+uDir*uK*float(i); vec2 n=step(vec2(0.),q)*step(q,vec2(1.)); a+=texture(T,q)*w*n.x*n.y; W+=w; } o=a/W; }`; // nothing outside the frame, so a lamp at the border does not flare
S.blur=H+`uniform sampler2D T; uniform vec2 uDir; void main(){ vec4 a=vec4(0.); float W=0.; for(int i=-6;i<=6;i++){ float w=exp(-float(i*i)/14.); a+=texture(T,uv+uDir*float(i))*w; W+=w; } o=a/W; }`;
S.comp=H+`
uniform sampler2D T,B,HA,ST,SR,G,CL; uniform float uAsp,uBloom,uVeil,uHal,uStreak,uGhost,uVig,uCon,uStar,uClar,uSharp,uSqz; uniform vec3 uStreakC,uTint; uniform vec2 uPx;
vec3 gh(vec2 q){ vec2 e=smoothstep(vec2(0.),vec2(.08),q)*smoothstep(vec2(1.),vec2(.92),q); return texture(G,q).rgb*e.x*e.y; }
void main(){
  vec3 c=texture(T,uv).rgb;
  if(uSharp!=0.){ vec3 n=texture(T,uv+vec2(uPx.x,0)).rgb+texture(T,uv-vec2(uPx.x,0)).rgb+texture(T,uv+vec2(0,uPx.y)).rgb+texture(T,uv-vec2(0,uPx.y)).rgb; c=max(c+(c-n*.25)*uSharp,0.); }
  if(uClar!=0.){ float l=max(lum(c),1e-4),b=max(lum(texture(CL,uv).rgb),1e-4); float e=log2((l+.02)/(b+.02)); float m=smoothstep(.0,.08,l)*(1.-smoothstep(.55,1.,l)); c*=exp2(clamp(e,-1.5,1.5)*uClar*m); }
  vec3 bl=texture(B,uv).rgb;
  c=c*(1.-uBloom*.12)+bl*uBloom*1.8;
  float hl=lum(texture(HA,uv).rgb),own=lum(c); hl=max(hl-own*.55,0.); hl=hl/(1.+hl*1.5); c+=vec3(1.,.17,.03)*hl*uHal*2.*(1.-smoothstep(.25,.8,own));
  vec3 st=texture(ST,uv).rgb; float sl=max(st.r,max(st.g,st.b));
  if(uStreak>0.){ // keep only the ridge, so a big source still throws a thin line
    float pk=sl; for(int i=1;i<=7;i++){ float d=.016*float(i); vec3 u=texture(ST,uv+vec2(0,d)).rgb,v=texture(ST,uv-vec2(0,d)).rgb; pk=max(pk,max(max(u.r,max(u.g,u.b)),max(v.r,max(v.g,v.b)))); }
    float q=sl/max(pk,1e-5); q=q*q; q=q*q; q=q*q; float e=sl*uStreak*2.4; e=e/(1.+e*1.1); c+=(uStreakC*.9+st/max(sl,1e-5)*.12)*e*(q*q*.9+.05); }
  c+=texture(SR,uv).rgb*uStar*.95;
  if(uGhost>0.){ vec2 f=1.-uv; vec2 v=.5-f; vec3 g=vec3(0.);
    g+=gh(.5+(f-.5)*.62)*vec3(.35,.75,1.)*.16; g+=gh(.5+(f-.5)*1.35)*vec3(1.,.55,.25)*.35; g+=gh(.5+(f-.5)*.28)*vec3(.5,1.,.65)*.28; g+=gh(.5-(f-.5)*.5)*vec3(.9,.45,.95)*.25; g+=gh(.5+(f-.5)*2.1)*vec3(.4,.55,1.)*.3;
    c+=g*uGhost*.34; }
  vec3 av=textureLod(CL,vec2(.5),10.).rgb; c+=av*uVeil*.24;
  vec2 q=(uv-.5)*vec2(uAsp,1.); float r=length(q)/(.5*length(vec2(uAsp,1.))); float co=cos(atan(r*1.05)); c*=mix(1.,pow(co,4.)*1.0,uVig)*mix(1.,1.-.35*smoothstep(.55,1.05,r),uVig);
  c*=uTint; 
  if(uCon!=0.) c=mix(vec3(.18),c,1.+uCon*.55)+max(-uCon,0.)*.012;
  o=vec4(max(c,0.),1.);
}`;
export const LAYERS=5, SEC=3;
const COLOR=`
uniform vec4 uL[${LAYERS*7}];
uniform float uRoll; uniform vec3 uSlope,uOffset,uPower;
uniform vec4 uBasic; /*contrast,pivot,sat,vib*/ uniform vec4 uTone; /*hi,sh,wh,bl*/ uniform float uHue,uLumMix;
uniform vec3 uLogS,uLogM,uLogH; uniform vec2 uLogR; uniform vec2 uZone[6];
uniform mat3 uMix; uniform vec4 uSplitS,uSplitH; uniform float uSplitB; uniform vec2 uClipS;
uniform sampler2D uCurves; uniform int uUseCurves;
uniform vec4 uQ[${SEC*6}]; uniform int uSecOn[${SEC}]; uniform int uMatte; uniform float uAspC;
uniform sampler3D uMatch,uLut; uniform float uMatchA,uLutA,uLutN; 
const mat3 M1=mat3(.4122214708,.2119034982,.0883024619,.5363325363,.6806995451,.2817188376,.0514459929,.1073969566,.6299787005);
const mat3 M2=mat3(.2104542553,1.9779984951,.0259040371,.7936177850,-2.4285922050,.7827717662,-.0040720468,.4505937099,-.8086757660);
vec3 lab(vec3 l){ return M2*pow(max(M1*l,0.),vec3(1./3.)); }
vec3 unlab(vec3 c){ float L=c.x+.3963377774*c.y+.2158037573*c.z, M=c.x-.1055613458*c.y-.0638541728*c.z, S=c.x-.0894841775*c.y-1.2914855480*c.z;
  L=L*L*L;M=M*M*M;S=S*S*S; return vec3(4.0767416621*L-3.3077115913*M+.2309699292*S,-1.2684380046*L+2.6097574011*M-.3413193965*S,-.0041960863*L-.7034186147*M+1.7076147010*S); }
vec3 fit(vec3 v){ /* keep hue while pulling out-of-range colour back toward its own grey */ float l=clamp(lum(v),0.,1.); vec3 d=v-l; float k=1.;
  float mx=max(d.r,max(d.g,d.b)),mn=min(d.r,min(d.g,d.b)); if(mx>1.-l&&mx>1e-5)k=min(k,(1.-l)/mx); if(mn<-l&&mn<-1e-5)k=min(k,l/-mn); return l+d*mix(1.,k,.85); }
float ang(float a,float b){ return abs(mod(a-b+PI,2.*PI)-PI); }
vec3 sector(float h){ vec3 a=vec3(ang(h,.51),ang(h,2.44),ang(h,4.61)); return pow(max(vec3(0.),.5+.5*cos(a)),vec3(2.6)); }
vec3 con(vec3 v,float c,float p){ if(c==0.)return v; if(c<0.) return mix(v,vec3(p)+(v-p)*(1.+c),1.);
  float g=1.+c; vec3 x=clamp(v,0.,1.); vec3 a=p*pow(x/p,vec3(g)), b=1.-(1.-p)*pow((1.-x)/(1.-p),vec3(g)); return mix(b,a,step(x,vec3(p)))+max(v-1.,0.); }
vec3 layer(vec3 v,int i){
  vec4 a=uL[i*7],sh=uL[i*7+1],mi=uL[i*7+2],hi=uL[i*7+3],hs=uL[i*7+4],ks=uL[i*7+5],bw=uL[i*7+6];
  float amt=hs.w; if(amt<=0.) return v; vec3 s=v;
  vec3 l=toLin(clamp(v,0.,1.));
  if(bw.w>.5){ v=vec3(toEnc(vec3(clamp(dot(l,bw.rgb),0.,1.))).r); }
  else { vec3 k=lab(l); float C=length(k.yz),h=atan(k.z,k.y); vec3 w=sector(h);
    h+=dot(w,hs.rgb); float sm=a.w*(1.+dot(w,ks.rgb-1.)); C*=sm>1.?1.+(sm-1.)/(1.+pow(C/.13,3.)):sm; k.x*=1.-sh.w*C*1.15*smoothstep(.0,.7,k.x);
    k.yz=C*vec2(cos(h),sin(h)); v=toEnc(clamp(fit(unlab(k)),0.,1.)); }
  { float y0=max(dot(v,LW),1e-4); vec3 pc=con(v,a.x,.42),lm=v*(con(vec3(y0),a.x,.42).r/y0); v=mix(pc,lm,a.x>0.?.55:.3); }
  float y=clamp(dot(v,LW),0.,1.); float wS=(1.-y)*(1.-y)*smoothstep(-.12,.22,y),wH=y*y*(1.-.55*smoothstep(.85,1.,y)),wM=4.*y*(1.-y)*.6;
  v+=sh.rgb*wS+mi.rgb*wM+hi.rgb*wH;
  v=a.y+v*(1.-a.y-a.z);
  return clamp(mix(s,v,amt),0.,1.);
}
vec3 vibr(vec3 v,float sat,float vib,float hue){ vec3 k=lab(toLin(v)); float C=length(k.yz); float h=atan(k.z,k.y);
  float skin=1.-.6*smoothstep(.7,.0,ang(h,.85)); C*=sat*(1.+vib*(1.-smoothstep(0.,.22,C))*skin); h+=hue; k.yz=C*vec2(cos(h),sin(h)); return toEnc(fit(unlab(k))); }
float qkey(vec3 v,vec2 p,int i,out float win){ vec4 q0=uQ[i*6],q1=uQ[i*6+1],q2=uQ[i*6+2],w0=uQ[i*6+3];
  float m=1.; if(q0.w>.5){ vec3 k=lab(toLin(v)); float C=length(k.yz),h=atan(k.z,k.y);
    float mh=q0.y>=3.1?1.:1.-smoothstep(q0.y,q0.y+q0.z+.001,ang(h,q0.x)); 
    float mc=smoothstep(q1.x-q1.z-.001,q1.x+.0001,C)*(1.-smoothstep(q1.y,q1.y+q1.z+.001,C));
    float ml=smoothstep(q2.x-q2.z-.001,q2.x+.0001,k.x)*(1.-smoothstep(q2.y,q2.y+q2.z+.001,k.x)); m=mh*mc*ml; if(q1.w>.5)m=1.-m; }
  win=1.; if(q2.w>.5){ vec4 w1=uQ[i*6+4]; vec2 d=(p-w0.xy)*vec2(uAspC,1.); float c=cos(w1.x),s=sin(w1.x); d=vec2(c*d.x+s*d.y,-s*d.x+c*d.y); 
    if(q2.w<1.5){ float r=length(d/max(w0.zw*vec2(uAspC,1.),vec2(.005))); win=1.-smoothstep(1.-w1.y*.95,1.+w1.y*.6,r); }
    else win=smoothstep(-w0.w*(.05+w1.y),w0.w*(.05+w1.y),d.y); if(w1.z>.5) win=1.-win; }
  return m*win; }
vec3 lut3(sampler3D t,vec3 v,float n){ return texture(t,clamp(v,0.,1.)*(n-1.)/n+.5/n).rgb; }
float gm; 
vec3 grade(vec3 lin,vec2 p){
  if(uRoll>0.){ float k=1.-uRoll; vec3 h=max(lin-k,0.); lin=min(lin,vec3(k))+uRoll*(1.-exp(-h/uRoll*mix(1.,.9,uRoll))); }
  float zl=log2(max(lum(lin),1e-5)/.18); 
  float zc[6]=float[6](-6.,-4.2,-2.4,-.6,.9,2.3); float zs=0.,ze=0.,zt=0.; for(int i=0;i<6;i++){ float x=zl; if(i==0)x=max(x,-6.); if(i==5)x=min(x,2.3); float w=exp(-pow((x-zc[i])/1.05,2.)); zt+=w; ze+=w*uZone[i].x; zs+=w*uZone[i].y; }
  zt=max(zt,1e-4); lin*=exp2(ze/zt); if(zs!=0.) lin=max(mix(vec3(lum(lin)),lin,1.+zs/zt),0.);
  vec3 v=toEnc(clamp(fit(lin),0.,1.));
  v=layer(v,0);
  if(uMatchA>0.) v=mix(v,lut3(uMatch,v,33.),uMatchA);
  v=layer(v,1); v=layer(v,2);
  /* primaries: ASC CDL maths on display-encoded values, so CDL export is exact */
  float y0=dot(v,LW);
  v=pow(max(v*uSlope+uOffset,0.),uPower); 
  if(uLumMix>0.){ float y1=max(dot(v,LW),1e-4); v*=mix(1.,y0/y1,uLumMix); }
  float y=dot(v,LW);
  { float hiM=smoothstep(.35,1.,y),shM=1.-smoothstep(0.,.6,y); v*=exp2(uTone.x*hiM*.9*(1.-.0*y)); v+= uTone.y*.22*shM*smoothstep(-.02,.28,y); v=v*(1.+uTone.z*.35*smoothstep(.5,1.,y)); v+=uTone.w*.13*(1.-smoothstep(0.,.35,y)); v=max(v,0.); }
  y=clamp(dot(v,LW),0.,1.); { float a=1.-smoothstep(uLogR.x*.4,uLogR.x*1.5,y),b=smoothstep(uLogR.y*.75,min(uLogR.y*1.5,1.),y); v+=uLogS*a*smoothstep(-.1,.1,y)+uLogH*b+uLogM*(1.-a)*(1.-b); }
  v=con(max(v,0.),uBasic.x,uBasic.y);
  v=max(uMix*v,0.);
  if(uUseCurves>0){
    vec3 cc=clamp(v,0.,1.)*(1023./1024.)+.5/1024.; v=vec3(texture(uCurves,vec2(cc.r,.125)).r,texture(uCurves,vec2(cc.g,.125)).g,texture(uCurves,vec2(cc.b,.125)).b);
    vec3 k=lab(toLin(v)); float C=length(k.yz),h=atan(k.z,k.y); vec4 hc=texture(uCurves,vec2(fract(h/(2.*PI)),.375)); vec4 ls=texture(uCurves,vec2(clamp(k.x,.0005,.9995),.625)); vec4 ss=texture(uCurves,vec2(clamp(C/.32,.0005,.9995),.625));
    float cw=smoothstep(.004,.04,C); h+=hc.r*cw; C*=mix(1.,hc.g,cw)*ls.r*ss.g; k.x*=mix(1.,hc.b,cw*smoothstep(0.,.10,C)); k.yz=C*vec2(cos(h),sin(h)); v=toEnc(fit(unlab(k)));
  }
  gm=0.; for(int i=0;i<${SEC};i++){ if(uSecOn[i]==0) continue; float win; float m=qkey(clamp(v,0.,1.),p,i,win); if(uMatte==i+1) gm=m; if(m<=0.) continue; vec4 c0=uQ[i*6+4],c1=uQ[i*6+5];
    vec4 ex=uQ[i*6+3]; vec3 l=toLin(v)*exp2(c1.x); l*=vec3(exp2(c1.y*.5),1.,exp2(-c1.y*.5))*vec3(exp2(c1.z*.16),exp2(-c1.z*.3),exp2(c1.z*.16)); 
    vec3 k=lab(l); float C=length(k.yz)*c1.w,h=atan(k.z,k.y)+c0.w; k.yz=C*vec2(cos(h),sin(h)); vec3 n=toEnc(fit(unlab(k))); v=mix(v,n,m); }
  y=clamp(dot(v,LW),0.,1.); { float b=clamp(y+uSplitB*.5,0.,1.); v+=uSplitS.rgb*(1.-b)*(1.-b)*smoothstep(-.05,.18,y)+uSplitH.rgb*b*b*(1.-.6*smoothstep(.9,1.,y)); }
  if(uBasic.z!=1.||uBasic.w!=0.||uHue!=0.) v=vibr(max(v,0.),uBasic.z,uBasic.w,uHue);
  if(uClipS.x>0.){ float k=uClipS.x*.5; vec3 t=max(v-(1.-k),0.); v=min(v,vec3(1.-k))+k*.8*(1.-exp(-t/max(k,.001))); } if(uClipS.y>0.){ float k=uClipS.y*.25; v=k*log(1.+exp((v)/k))/(1.+k*log(1.+exp(1./k))-1.)*1.; }
  v=clamp(v,0.,1.);
  v=layer(v,3); 
  if(uLutA>0.) v=mix(v,lut3(uLut,v,uLutN),uLutA);
  v=layer(v,4);
  return clamp(v,0.,1.);
}`;
S.color=H+COLOR+`uniform sampler2D T; void main(){ vec3 v=grade(texture(T,uv).rgb,uv); o=vec4(uMatte>0?mix(vec3(dot(v,LW)*.22),vec3(1.),gm):v,1.); }`;
S.lut=H+DECODE+COLOR+`uniform float uN,uLcon,uLveil; uniform vec3 uLtint; void main(){ ivec2 f=ivec2(gl_FragCoord.xy); int n=int(uN+.5); vec3 c=decodeInput(vec3(f.x%n,f.x/n,f.y)/(uN-1.)); c=(c+uLveil)*uLtint; if(uLcon!=0.) c=mix(vec3(.18),c,1.+uLcon*.55)+max(-uLcon,0.)*.012; o=vec4(grade(max(c,0.),vec2(.5)),1.); }`;
S.strip=H+COLOR+`uniform sampler2D T; void main(){ o=vec4(grade(toLin(texture(T,uv).rgb),vec2(.5)),1.); }`;
S.finish=H+`
uniform sampler2D T,N,CL; uniform vec2 uRes; uniform float uGrain,uGSize,uGCol,uGShadow,uSeed,uDust,uScratch,uFlick,uVhs,uNoise,uLeak,uGate,uBorder,uAsp,uHaze; uniform int uOver; uniform float uSmear; uniform vec3 uHazeC;
vec3 gn(vec2 p,float s){ vec2 o1=vec2(hash(vec2(uSeed,1.7)),hash(vec2(uSeed,9.1))); 
  vec2 q=p*uRes/uRes.y/s; vec3 a=texture(N,q/512.+o1).rgb-.5; vec2 r=mat2(.8,.6,-.6,.8)*q*.53; vec3 b=texture(N,r/512.+o1.yx+.37).gbr-.5; return (a*.8+b*.62)*2.; }
void main(){
  vec2 p=uv; vec2 px=1./uRes; float hN=uRes.y;
  float vh=uVhs;
  if(vh>0.){ float line=floor(p.y*480.); float j=(hash(vec2(line,uSeed))-.5)*.0016*vh; float tr=smoothstep(.055,0.,abs(p.y-.035-.01*hash(vec2(uSeed,3.))))*vh; j+=tr*(hash(vec2(line*.5,uSeed+2.))-.3)*.035; j+=sin(p.y*7.+uSeed)*.0009*vh; p.x+=j; }
  vec3 c=texture(T,p).rgb;
  if(vh>0.){ vec3 a=vec3(0.),l=vec3(0.); float w=.0; for(int i=-7;i<=7;i++){ float x=float(i)/7.; a+=texture(T,p+vec2(x*.011*vh-.003*vh,0.)).rgb; if(abs(i)<3){l+=texture(T,p+vec2(x*.0045*vh,0.)).rgb;w+=1.;} } a/=15.; l/=w; 
    float y=dot(l,vec3(.299,.587,.114)); c=mix(c,vec3(y)+(a-dot(a,vec3(.299,.587,.114)))*1.12,min(vh*1.5,1.)); c*=1.-.09*vh*step(.5,fract(uv.y*240.)); 
    float dr=step(.9985-.0012*vh,hash(vec2(floor(p.x*46.)+uSeed,floor(p.y*480.)))); c=mix(c,vec3(.9),dr*vh*.7); c=mix(c,vec3(.5+.5*hash(vec2(floor(p.x*300.),floor(p.y*480.)+uSeed))),smoothstep(.022,0.,abs(p.y-.03))*vh*.55); }
  if(uSmear>0.){ vec3 s=vec3(0.); for(int i=0;i<24;i++){ vec3 t=texture(T,vec2(p.x,(float(i)+.5)/24.)).rgb; float k=smoothstep(.93,1.,min(t.r,min(t.g,t.b))); s+=k*vec3(1.,.82,.95); } c+=s/24.*uSmear*.9; }
  float y=dot(c,LW);
  if(uHaze>0.){ float h=uHaze*(.55+.45*smoothstep(1.,.1,uv.y))*(.85+.3*texture(N,uv*vec2(uAsp,1.)*.006+uSeed*.01).r); c=mix(c,uHazeC*(.35+.55*textureLod(CL,uv,3.).rgb+.1),h*.62); }
  if(uNoise>0.){ vec3 n=gn(uv+.31,max(1./720.,px.y)); c+=n*uNoise*.13*(1.15-y)*vec3(1.05,.85,1.25); }
  if(uGrain>0.){ float s=max(uGSize,px.y*.9); vec3 n=gn(uv,s)+.55*gn(uv+.5,s*1.9); n=mix(vec3(dot(n,vec3(.34,.42,.24))),n,uGCol); float w=mix(.35,1.,smoothstep(0.,.28,y))*mix(1.,.34,smoothstep(.45,1.,y)); w=mix(w,1.-y*.55,uGShadow); float under=min(1.,uGSize/(px.y*.9)); c+=n*uGrain*.105*w*(.35+.65*under); }
  if(uDust>0.){ for(int i=0;i<26;i++){ float fi=float(i); if(fi/26.>uDust) break; vec2 q=vec2(hash(vec2(fi,uSeed)),hash(vec2(uSeed+3.1,fi))); vec2 d=(uv-q)*vec2(uAsp,1.); float an=hash(vec2(fi,uSeed+7.))*6.28; d=mat2(cos(an),sin(an),-sin(an),cos(an))*d;
      bool hair=hash(vec2(fi,uSeed+5.))>.72; float r=hair?1.:.0007+.0026*pow(hash(vec2(fi,8.+uSeed)),3.); float m; if(hair){ d.y+=sin(d.x*60.+fi)*.006; m=smoothstep(.0011,.0003,abs(d.y))*smoothstep(.05,.035,abs(d.x)); } else m=smoothstep(r*1.5,r*.6,length(d*vec2(1.,1.+hash(vec2(fi,2.))))); 
      c=mix(c,hash(vec2(fi,uSeed+9.))>.45?vec3(.93,.92,.88):vec3(.05),m*.85); } }
  if(uScratch>0.){ for(int i=0;i<7;i++){ float fi=float(i); if(fi/7.>uScratch) break; float x=hash(vec2(fi*3.1,floor(uSeed*.25)))+ .0012*sin(uv.y*11.+fi*4.+uSeed); float m=smoothstep(.00085,.0002,abs(uv.x-x)*uAsp*.8)*(.35+.65*texture(N,vec2(fi*.13,uv.y*.02+uSeed*.1)).r); c=mix(c,fi<4.?vec3(.86,.9,.82):vec3(.03),m*uScratch*.75); } }
  if(uLeak>0.){ float a=hash(vec2(uSeed*.013+4.,2.)); vec2 q=vec2(uv.x-(a>.5?1.:0.),uv.y-.35-.3*a); float m=exp(-dot(q*vec2(3.2,1.4),q*vec2(3.2,1.4))*2.2); float e=exp(-pow((uv.y-.9)*3.,2.))*.25; vec3 lc=mix(vec3(1.,.28,.05),vec3(1.,.72,.3),m); c=1.-(1.-c)*(1.-lc*(m+e)*uLeak*.85); }
  c*=1.+uFlick*.22*(hash(vec2(uSeed,17.))-.5);
  if(uGate>0.){ vec2 e=vec2(.026/uAsp,.026); vec2 q=abs(uv-.5)-(.5-e)+.035*vec2(1./uAsp,1.); float n=(texture(N,uv*.11).r-.5)*.004; float d=length(max(q*vec2(uAsp,1.),0.))-.035+n; c*=mix(1.,smoothstep(.0025,-.0015,d),uGate); }
  c=clamp(c,0.,1.); y=dot(c,LW);
  if(uOver==1){ vec3 f=vec3(y); if(y<.025)f=vec3(.45,.1,.75); else if(y<.06)f=vec3(.1,.2,.9); else if(y>.98)f=vec3(1.,.05,.05); else if(y>.93)f=vec3(1.,.85,.1); else if(y>.41&&y<.47)f=vec3(.15,.75,.25); else if(y>.56&&y<.62)f=vec3(1.,.55,.7); c=f; }
  if(uOver==2&&y>.95&&fract((gl_FragCoord.x+gl_FragCoord.y)/12.)>.5) c=vec3(1.,.1,.1);
  if(uOver==3){ vec3 a=texture(T,uv+vec2(px.x,0)).rgb-texture(T,uv-vec2(px.x,0)).rgb,b=texture(T,uv+vec2(0,px.y)).rgb-texture(T,uv-vec2(0,px.y)).rgb; float e=length(a)+length(b); c=mix(vec3(y*.75),vec3(1.,.15,.1),smoothstep(.16,.34,e)); }
  o=vec4(c+(hash(gl_FragCoord.xy)-.5)/255.,1.);
}`;

const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
export class Engine{
  constructor(){
    this.canvas=document.createElement('canvas');
    const gl=this.gl=this.canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false,alpha:false,powerPreference:'high-performance'});
    if(!gl) throw Error('WebGL2 is not available in this browser.');
    if(!gl.getExtension('EXT_color_buffer_float')) throw Error('This GPU cannot render to float textures.');
    gl.getExtension('OES_texture_float_linear');
    this.max=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),8192);
    this.P={}; this.fb={}; this.units={};
    const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    this.noise=this.mkNoise(); this.black=this.tex2d(1,1,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
    this.curveTex=gl.createTexture(); this.setCurves(null); 
    this.match=this.mk3d(); this.lut=this.mk3d(); this.lutN=2;
    this.src=null; this.sw=0; this.sh=0;
  }
  prog(n){ if(this.P[n]) return this.P[n]; const gl=this.gl; const p=gl.createProgram(); for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,S[n]]]){ const h=gl.createShader(t); gl.shaderSource(h,s); gl.compileShader(h); if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)) throw Error(n+' shader: '+gl.getShaderInfoLog(h)); gl.attachShader(p,h);} gl.bindAttribLocation(p,0,'p'); gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(n+' link: '+gl.getProgramInfoLog(p));
    const u={}; const c=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS); for(let i=0;i<c;i++){ const a=gl.getActiveUniform(p,i); u[a.name.replace('[0]','')]={loc:gl.getUniformLocation(p,a.name),type:a.type,size:a.size}; } return this.P[n]={p,u}; }
  tex2d(w,h,i,f,t,d,filter,wrap){ const gl=this.gl,x=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,x); gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,t,d||null); const F=filter||gl.LINEAR,W=wrap||gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,F); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,W); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,W); return x; }
  mk3d(){ const gl=this.gl,t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D,t); for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D,k,v); gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA16F,2,2,2,0,gl.RGBA,gl.FLOAT,new Float32Array(32)); return t; }
  set3d(which,n,rgb){ const gl=this.gl,d=new Float32Array(n*n*n*4); for(let i=0;i<n*n*n;i++){d[i*4]=rgb[i*3];d[i*4+1]=rgb[i*3+1];d[i*4+2]=rgb[i*3+2];d[i*4+3]=1;} gl.bindTexture(gl.TEXTURE_3D,this[which]); gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA16F,n,n,n,0,gl.RGBA,gl.FLOAT,d); if(which==='lut') this.lutN=n; }
  mkNoise(){ const gl=this.gl,n=512,d=new Uint8Array(n*n*4); let s=1234567; const r=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296;}; for(let i=0;i<d.length;i++){ const g=(r()+r()+r()+r()-2)/2; d[i]=Math.max(0,Math.min(255,127.5+g*165)); } return this.tex2d(n,n,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,d,gl.LINEAR,gl.REPEAT); }
  setSource(img,w,h){ const gl=this.gl; if(!this.src){this.src=gl.createTexture();} gl.bindTexture(gl.TEXTURE_2D,this.src); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.BROWSER_DEFAULT_WEBGL); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,img); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);
    const video=img.tagName==='VIDEO'; if(video) gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); else { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);} gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); this.sw=w; this.sh=h; }
  setCurves(d){ const gl=this.gl; gl.bindTexture(gl.TEXTURE_2D,this.curveTex); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,d?1024:1,d?4:1,0,gl.RGBA,gl.FLOAT,d||new Float32Array(4)); for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v); }
  target(name,w,h,fmt,mip){ const gl=this.gl; w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h)); let f=this.fb[name]; if(f&&f.w===w&&f.h===h) return f; if(f){gl.deleteTexture(f.t);gl.deleteFramebuffer(f.f);} const half=fmt!==gl.RGBA32F; const t=this.tex2d(w,h,fmt||gl.RGBA16F,gl.RGBA,half?gl.HALF_FLOAT:gl.FLOAT,null,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR); const fb=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,fb); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0); return this.fb[name]={t,f:fb,w,h}; }
  mip(f){ const gl=this.gl; gl.bindTexture(gl.TEXTURE_2D,f.t); gl.generateMipmap(gl.TEXTURE_2D); }
  pass(name,u,out){ const gl=this.gl; if(gl.isContextLost()) return; const {p,u:U}=this.prog(name); gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER,out?out.f:null); gl.viewport(0,0,out?out.w:this.canvas.width,out?out.h:this.canvas.height); let unit=0;
    for(const k in U){ const {loc,type,size}=U[k]; let v=u[k]; 
      if(type===gl.SAMPLER_2D||type===gl.SAMPLER_3D){ gl.activeTexture(gl.TEXTURE0+unit); if(type===gl.SAMPLER_2D) gl.bindTexture(gl.TEXTURE_2D,(v&&v.t)||v||this.black); else gl.bindTexture(gl.TEXTURE_3D,v); gl.uniform1i(loc,unit++); continue; }
      if(v===undefined) throw Error(`uniform ${k} missing in ${name}`);
      switch(type){case gl.FLOAT:gl.uniform1f(loc,v);break;case gl.INT:size>1?gl.uniform1iv(loc,v):gl.uniform1i(loc,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(loc,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(loc,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(loc,v);break;case gl.FLOAT_MAT3:gl.uniformMatrix3fv(loc,false,v);break;} }
    gl.activeTexture(gl.TEXTURE0); gl.drawArrays(gl.TRIANGLES,0,3); }
  inputU(p){ return {uInput:INPUTS.findIndex(i=>i[0]===p.input),uIn:inputMatrix(p.input),uExp:p.exposure,uWB:p.wb}; }
  colorU(p,w,h){ return {...p.color,uCurves:this.curveTex,uMatch:this.match,uLut:this.lut,uLutN:this.lutN,uAspC:w/h}; }
  // p: resolved parameters from state.js
  render(p,w,h,{overlay=0,matte=0}={}){
    const gl=this.gl; if(!this.src) return this.canvas; w=Math.max(2,Math.min(this.max,Math.round(w)));h=Math.max(2,Math.min(this.max,Math.round(h)));
    if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
    const asp=w/h,f=p.fx,T=(n,W,H,m)=>this.target(n,W,H,gl.RGBA16F,m);
    let a=T('a',w,h),b=T('b',w,h);
    const k=f.di*.34+Math.max(0,f.di-.5)*1.1; 
    this.pass('input',{T:this.src,...this.inputU(p),uCrop:p.crop,uDist:k>0?k*.5:k*.35,uCA:f.ca*.013,uAsp:asp,uWeaveX:p.weave[0],uWeaveY:p.weave[1]},a);
    let cur=a;
    if(f.so>0||f.ed>0||f.ov>0||f.sw>0||p.dof.amt>0){ this.pass('lens',{T:a,uAsp:asp,uSoft:f.so,uEdge:f.ed,uSwirl:f.sw,uOval:f.ov,uBubble:f.bu,uDof:p.dof.amt,uFr:p.dof.r,uFf:p.dof.f,uFp:[p.dof.x,1-p.dof.y],uFm:p.dof.mode,uBlades:p.dof.blades},b); cur=b; }
    const glow=f.bl>0||f.hal>0||f.st>0||f.gh>0||f.star>0; let bl=null,ha=null,st=null,sr=null,g=null;
    // glow runs at a fixed reference height so thumbnails, previews and full-size exports agree
    const gh=Math.min(h,540),gw=gh*asp;
    if(glow){ const d=[T('d0',gw,gh)]; let base=cur; if(h>gh*1.5){ const m=T('m0',w/2,h/2); this.pass('down',{T:cur},m); base=m; if(h>gh*3){const m1=T('m1',w/4,h/4);this.pass('down',{T:m},m1);base=m1;} } this.pass('bright',{T:base,uTh:p.glowTh},d[0]);
      const n=7; for(let i=1;i<n;i++){ d[i]=T('d'+i,gw/2**i,gh/2**i); this.pass('down',{T:d[i-1]},d[i]); }
      const up=(tag,top,mix)=>{ let c=d[top]; for(let i=top-1;i>=0;i--){ const o=T(tag+i,d[i].w,d[i].h); this.pass('up',{T:c,B:d[i],uMix:mix},o); c=o; } return c; };
      if(f.bl>0) bl=up('u',6,.80); if(f.hal>0) ha=up('h',4,.72);
      if(f.gh>0) g=d[3];
      if(f.st>0||f.star>0){ const sw=gw/2,sh=gh/2; const run=(src,dir,tag,steps)=>{ let c=src; for(let i=0;i<steps;i++){ const o=T(tag+(i%2),sw,sh); this.pass('streak',{T:c,uDir:[dir[0]/sw,dir[1]/sh],uK:4**i,uFall:.985},o); c=o; } return c; };
        if(f.st>0) st=run(d[1],[1,0],'s',4); 
        if(f.star>0){ const s1=run(d[1],[.7,.7],'p',3); const keep=T('pk',sw,sh); this.pass('up',{T:s1,B:s1,uMix:0},keep); const s2=run(d[1],[-.7,.7],'p',3); sr=T('pm',sw,sh); this.pass('up',{T:s2,B:keep,uMix:.5},sr); } } }
    const c0=T('c0',gw/4,gh/4,true),c1=T('c1',gw/4,gh/4),c2=T('c2',gw/4,gh/4); this.mipOf(cur,c1); this.pass('blur',{T:c1,uDir:[1/c1.w,0]},c2); this.pass('blur',{T:c2,uDir:[0,1/c2.h]},c0); this.mip(c0);
    const out=cur===a?b:a;
    this.pass('comp',{T:cur,B:bl,HA:ha,ST:st,SR:sr,G:g,CL:c0,uAsp:asp,uBloom:f.bl,uVeil:f.ve,uHal:f.hal,uStreak:f.st,uGhost:f.gh,uVig:f.vi,uCon:f.co,uStar:f.star,uClar:p.clarity,uSharp:p.sharp,uSqz:1,uStreakC:hex(f.sc),uTint:p.lensTint,uPx:[1/w,1/h]},out);
    const col=T('col',w,h); this.pass('color',{T:out,...this.colorU(p,w,h),uMatte:matte},col);
    const t=p.tex; this.pass('finish',{T:col,CL:c0,N:this.noise,uRes:[w,h],uGrain:t.grain,uGSize:t.gsize,uGCol:t.gcol,uGShadow:t.gshadow,uSeed:p.seed,uDust:t.dust,uScratch:t.scratch,uFlick:t.flicker,uVhs:t.vhs,uNoise:t.noise,uLeak:t.leak,uGate:t.gate,uBorder:0,uAsp:asp,uOver:overlay,uSmear:t.smear,uHaze:t.haze,uHazeC:t.hazeC},null);
    return this.canvas;
  }
  mipOf(src,out){ let c=src,i=0; while(c.h>out.h*2.2){ const n=this.target('q'+i++,c.w/2,c.h/2); this.pass('down',{T:c},n); c=n; } this.pass('down',{T:c},out); }
  // lens: also bake the lens's own warmth, contrast and flare lift, which are plain colour changes
  bakeLut(p,n,lens=false){ const gl=this.gl,t=this.target('lut'+n,n*n,n,gl.RGBA32F); this.pass('lut',{...this.inputU(p),...this.colorU(p,1,1),uMatte:0,uN:n,uLtint:lens?p.lensTint:[1,1,1],uLcon:lens?p.fx.co:0,uLveil:lens?p.fx.ve*.024:0},t); const d=new Float32Array(n*n*n*4); gl.readPixels(0,0,n*n,n,gl.RGBA,gl.FLOAT,d); return d; }
  // run arbitrary sRGB swatches through a colour setup and read them back
  swatches(p,rgb){ const gl=this.gl,n=rgb.length/3,d=new Float32Array(n*4); for(let i=0;i<n;i++){d.set(rgb.slice(i*3,i*3+3),i*4);d[i*4+3]=1;} const s=this.tex2d(n,1,gl.RGBA32F,gl.RGBA,gl.FLOAT,d,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST); const t=this.target('sw',n,1,gl.RGBA32F); this.pass('strip',{T:s,...this.colorU(p,1,1),uMatte:0},t); const o=new Float32Array(n*4); gl.readPixels(0,0,n,1,gl.RGBA,gl.FLOAT,o); gl.deleteTexture(s); return o; }
}
export const SHADERS=S;
