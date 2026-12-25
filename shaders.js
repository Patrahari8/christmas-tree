// The shaders of The Christmas Code by Luca Radez, adapted for phones (WebGL2).
const GLSL = {
shadowV: `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
#define TAU 6.28318530718
uniform float t;
uint pcg(uint v){ uint s=v*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u;
  return (w>>22u)^w; }
float h1(uint a){ return float(pcg(a)>>8u)/16777216.; }
float h2(ivec2 p,int k){ return h1(uint(p.x+4096)+pcg(uint(p.y+4096)+pcg(uint(k+65536)))); }
float vn(vec2 p){ ivec2 i=ivec2(floor(p)); vec2 f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h2(i,7),h2(i+ivec2(1,0),7),f.x),mix(h2(i+ivec2(0,1),7),h2(i+1,7),f.x),f.y); }
float fbm(vec2 p){ return .5*vn(p)+.25*vn(p*2.03+7.)+.125*vn(p*4.1+3.)+.0625*vn(p*8.2+1.); }
float luma(vec3 c){ return dot(c,vec3(.30,.55,.15)); }

in vec4 i_pos; in vec4 i_home; in vec4 i_nrm; in vec4 i_col; in vec4 i_li; in vec4 i_lw;
vec3 a_pos,a_nrm,a_col,a_home; float a_mat,a_born,a_seed,a_shade,a_motion; vec4 a_li,a_lw;
void unpack(){ a_pos=i_pos.xyz*4.; a_born=i_pos.w*20.; a_home=i_home.xyz*4.; a_seed=i_home.w;
  a_nrm=i_nrm.xyz; a_shade=i_nrm.w; a_col=i_col.rgb*1.5; int k=int(i_col.a*255.+.5);
  a_mat=float(k&15); a_motion=float(k>>4); a_li=i_li*255.; a_lw=i_lw; }
uniform float spin; uniform float breath; uniform float yaw;
float back(float k,float s){ k-=1.; return 1.+(s+1.)*k*k*k+s*k*k; }
vec3 turn(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); }
bool move(out vec3 p,out vec3 n,out float age){
  int m=int(a_motion+.5); age=t-a_born; p=a_pos; n=a_nrm; float ang=spin;
  if(m==0){ if(age<0.) return false; float k=clamp(age/.46,0.,1.);
    p=mix(a_home,a_pos,back(k,1.5)); ang+=(1.-k)*(1.-k)*1.25;
    float r=length(a_pos.xz); p.y+=breath*.010*sin(t*1.7+a_pos.y*3.+atan(a_pos.z,a_pos.x)*2.)*r; }
  else if(m==1){ if(age<0.) return false; p=mix(a_home,a_pos,back(clamp(age/.34,0.,1.),2.6)); }
  else if(m==2){ const float D=.44; if(age<-D) return false; float y=0.,sq=0.;
    if(age<0.){ float k=(age+D)/D; y=3.3*(1.-k*k); ang+=-age*2.2; sq=.10*k; }
    else { float b=age; if(b<.26) y=.62*4.*(b/.26)*(1.-b/.26)*.22;
      else if(b<.40){ b=(b-.26)/.14; y=.032*4.*b*(1.-b); }
      sq=-.30*exp(-age*13.)*cos(age*30.); }
    p.y=p.y*(1.+sq)+y; p.xz=a_home.xz+(p.xz-a_home.xz)*(1.-.5*sq); }
  else if(m==4){ if(age<0.) return false; p=a_home+(a_pos-a_home)*back(clamp(age/.38,0.,1.),2.2); }
  else { if(age<0.) return false; float k=clamp(age/.22,0.,1.);
    p=a_home+(a_pos-a_home)*(1.+3.*(1.-k)*(1.-k)); }
  if(m==4) ang=yaw; else if(int(a_mat+.5)==8) ang=.34*sin(t*1.15+.6);
  p=turn(p,ang); n=turn(n,ang); return true; }

uniform mat4 moon; uniform float grow;
void main(){ unpack(); vec3 p,n; float age; int m=int(a_mat+.5);
  if(!move(p,n,age)||m==5){ gl_Position=vec4(9.,9.,9.,1.); gl_PointSize=1.; return; }
  gl_Position=moon*vec4(p,1.); gl_PointSize=grow*3.; }
`,
shadowF: `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
void main(){}`,
pointsV: `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
#define TAU 6.28318530718
uniform float t;
uint pcg(uint v){ uint s=v*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u;
  return (w>>22u)^w; }
float h1(uint a){ return float(pcg(a)>>8u)/16777216.; }
float h2(ivec2 p,int k){ return h1(uint(p.x+4096)+pcg(uint(p.y+4096)+pcg(uint(k+65536)))); }
float vn(vec2 p){ ivec2 i=ivec2(floor(p)); vec2 f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h2(i,7),h2(i+ivec2(1,0),7),f.x),mix(h2(i+ivec2(0,1),7),h2(i+1,7),f.x),f.y); }
float fbm(vec2 p){ return .5*vn(p)+.25*vn(p*2.03+7.)+.125*vn(p*4.1+3.)+.0625*vn(p*8.2+1.); }
float luma(vec3 c){ return dot(c,vec3(.30,.55,.15)); }

in vec4 i_pos; in vec4 i_home; in vec4 i_nrm; in vec4 i_col; in vec4 i_li; in vec4 i_lw;
vec3 a_pos,a_nrm,a_col,a_home; float a_mat,a_born,a_seed,a_shade,a_motion; vec4 a_li,a_lw;
void unpack(){ a_pos=i_pos.xyz*4.; a_born=i_pos.w*20.; a_home=i_home.xyz*4.; a_seed=i_home.w;
  a_nrm=i_nrm.xyz; a_shade=i_nrm.w; a_col=i_col.rgb*1.5; int k=int(i_col.a*255.+.5);
  a_mat=float(k&15); a_motion=float(k>>4); a_li=i_li*255.; a_lw=i_lw; }
uniform float spin; uniform float breath; uniform float yaw;
float back(float k,float s){ k-=1.; return 1.+(s+1.)*k*k*k+s*k*k; }
vec3 turn(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); }
bool move(out vec3 p,out vec3 n,out float age){
  int m=int(a_motion+.5); age=t-a_born; p=a_pos; n=a_nrm; float ang=spin;
  if(m==0){ if(age<0.) return false; float k=clamp(age/.46,0.,1.);
    p=mix(a_home,a_pos,back(k,1.5)); ang+=(1.-k)*(1.-k)*1.25;
    float r=length(a_pos.xz); p.y+=breath*.010*sin(t*1.7+a_pos.y*3.+atan(a_pos.z,a_pos.x)*2.)*r; }
  else if(m==1){ if(age<0.) return false; p=mix(a_home,a_pos,back(clamp(age/.34,0.,1.),2.6)); }
  else if(m==2){ const float D=.44; if(age<-D) return false; float y=0.,sq=0.;
    if(age<0.){ float k=(age+D)/D; y=3.3*(1.-k*k); ang+=-age*2.2; sq=.10*k; }
    else { float b=age; if(b<.26) y=.62*4.*(b/.26)*(1.-b/.26)*.22;
      else if(b<.40){ b=(b-.26)/.14; y=.032*4.*b*(1.-b); }
      sq=-.30*exp(-age*13.)*cos(age*30.); }
    p.y=p.y*(1.+sq)+y; p.xz=a_home.xz+(p.xz-a_home.xz)*(1.-.5*sq); }
  else if(m==4){ if(age<0.) return false; p=a_home+(a_pos-a_home)*back(clamp(age/.38,0.,1.),2.2); }
  else { if(age<0.) return false; float k=clamp(age/.22,0.,1.);
    p=a_home+(a_pos-a_home)*(1.+3.*(1.-k)*(1.-k)); }
  if(m==4) ang=yaw; else if(int(a_mat+.5)==8) ang=.34*sin(t*1.15+.6);
  p=turn(p,ang); n=turn(n,ang); return true; }

uniform mat4 view; uniform mat4 moon; uniform vec3 cam; uniform float scale; uniform vec3 L;
uniform sampler2D shadow; uniform sampler2D lights; uniform float star; uniform float moon_k;
uniform float snow; uniform vec3 tip; uniform float grow;
out vec3 v_col; flat out float v_mat; out float v_d;
void main(){ unpack();
  vec3 p,n; float age; int m=int(a_mat+.5);
  if(!move(p,n,age)){ gl_Position=vec4(9.,9.,9.,1.); gl_PointSize=1.; return; }
  vec3 V=normalize(cam-p); float d=length(cam-p); n=normalize(n);
  float nv=clamp(dot(n,V),0.,1.);
  vec4 q=moon*vec4(p+n*.02,1.); q.xyz=q.xyz*.5+.5; float sh=0.;
  for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1)-.5;
    sh+=texture(shadow,q.xy+o*3./1024.).r<q.z-.012?0.:.25; }
  vec3 base=a_col; float mat=a_mat;
  if(m==1 && fract(a_seed*7.31)>snow){ base=vec3(.05,.40,.15); mat=0.; m=0; }
  float dif=max(dot(n,L),0.);
  vec3 key=vec3(1.02,1.10,1.20)*moon_k*dif*mix(.16,1.,sh);
  vec3 amb=mix(vec3(.05,.07,.15),vec3(.13,.20,.42),n.y*.5+.5)*.9*mix(.6,1.,moon_k);
  float rim=pow(1.-nv,2.5)*max(dot(n,normalize(vec3(.75,.25,-.6))),0.);
  vec3 c=base*(key*1.35+amb*.8)+vec3(.06,.14,.36)*rim*(.25+.75*dot(base,vec3(.4)));
  vec3 nearby=vec3(0.);
  for(int i=0;i<4;i++) nearby+=texelFetch(lights,ivec2(int(a_li[i]+.5),1),0).rgb*a_lw[i];
  vec3 ds=tip-p; float dd=dot(ds,ds);
  vec3 st=vec3(1.,.74,.36)*star*(.35+.65*max(dot(n,normalize(ds)),0.))/(1.+dd*2.6);
  c+=base*(nearby*1.0+st*.70); c*=a_shade;
  if(m==4){ c-=base*nearby*.6*a_shade; vec3 H=normalize(L+V); float sp=pow(max(dot(n,H),0.),46.);
    vec3 R=reflect(-V,n); float fr=.06+.94*pow(1.-nv,4.);
    float window=smoothstep(.55,.75,R.y)*.55+smoothstep(.1,-.5,R.y)*.16;
    c+=vec3(1.,.97,.92)*sp*1.5*mix(.3,1.,sh)+(base*.8+.05)*window*(.35+fr)
      +nearby*fr*1.1+st*fr*.9; }
  if(m==3){ float g=h1(uint(a_seed*9e5)+uint(floor(t*7.+a_seed*13.)));
    c*=.75+.5*g; c+=vec3(1.,.80,.42)*(g>.93?1.7:0.)*(.5+.5*sh); }
  if(m==7||m==6){ vec3 H=normalize(L+V); c+=base*pow(max(dot(n,H),0.),14.)*.6*sh; }
  if(m==5){ c=texelFetch(lights,ivec2(int(a_li.x+.5),1),0).rgb*2.9; }
  if(m==8){ float f=.30+.95*max(dot(n,normalize(vec3(-.35,.55,.75))),0.);
    c=mix(vec3(1.,.60,.085),vec3(1.,.93,.80),.04+.75*exp(-age*2.4))*f*(1.15+2.2*exp(-age*1.8)); }
  float warm=m==5||m==8?0.:(m==6||m==7?exp(-max(age,0.)*7.)*step(0.,age)*.55
    :exp(-age*(m==3?5.5:4.2)));
  c=mix(c,vec3(1.35,1.45,1.6),clamp(warm,0.,1.));
  float behind=smoothstep(1.1,-1.1,p.z); c*=mix(vec3(1.),vec3(.42,.50,.66),behind);
  v_col=c; v_mat=mat+1.; v_d=d;
  gl_Position=view*vec4(p,1.);
  float r=int(a_motion+.5)==4?.0042:m==0?.0085:m==1?.0095:m==5?.012:m==3?.0085:.0070;
  gl_PointSize=max(1.,2.*r*grow*scale/d);
}
`,
pointsF: `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
in vec3 v_col; flat in float v_mat; in float v_d;
layout(location=0) out vec4 o_col; layout(location=1) out vec4 o_d;
void main(){ vec2 q=gl_PointCoord-.5; if(dot(q,q)>.30) discard;
  o_col=vec4(v_col,v_mat); o_d=vec4(v_d); }
`,
dustV: `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
in vec3 p_pos; in vec3 p_col; in float p_r; in float p_mat;
uniform mat4 view; uniform vec3 cam; uniform float scale;
out vec3 v_col; flat out float v_mat; out float v_d;
uniform float yaw;
void main(){ float cy=cos(yaw),sy=sin(yaw); vec3 P=vec3(cy*p_pos.x+sy*p_pos.z,p_pos.y,-sy*p_pos.x+cy*p_pos.z); v_col=p_col; v_mat=p_mat+1.; v_d=length(cam-P);
  if(max(p_col.r,max(p_col.g,p_col.b))<.004){ gl_Position=vec4(9.,9.,9.,1.); gl_PointSize=1.; return; }
  gl_Position=view*vec4(P,1.); gl_PointSize=max(1.,2.*p_r*scale/v_d); }
`,
fullV: `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
in vec2 in_v; out vec2 uv;
void main(){ uv=in_v*.5+.5; gl_Position=vec4(in_v,0.,1.); }
`,
groundF: `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
#define TAU 6.28318530718
uniform float t;
uint pcg(uint v){ uint s=v*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u;
  return (w>>22u)^w; }
float h1(uint a){ return float(pcg(a)>>8u)/16777216.; }
float h2(ivec2 p,int k){ return h1(uint(p.x+4096)+pcg(uint(p.y+4096)+pcg(uint(k+65536)))); }
float vn(vec2 p){ ivec2 i=ivec2(floor(p)); vec2 f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h2(i,7),h2(i+ivec2(1,0),7),f.x),mix(h2(i+ivec2(0,1),7),h2(i+1,7),f.x),f.y); }
float fbm(vec2 p){ return .5*vn(p)+.25*vn(p*2.03+7.)+.125*vn(p*4.1+3.)+.0625*vn(p*8.2+1.); }
float luma(vec3 c){ return dot(c,vec3(.30,.55,.15)); }

in vec2 uv; layout(location=0) out vec4 o_col; layout(location=1) out vec4 o_d;
uniform mat4 view; uniform mat4 moon; uniform vec3 cam; uniform mat3 axes; uniform vec2 field;
uniform sampler2D shadow; uniform sampler2D lights; uniform float star; uniform float moon_k;
uniform vec3 L; uniform vec4 waves[12]; uniform vec4 gifts[8]; uniform float spin;
uniform vec3 tip; uniform int n_lights; uniform float yaw; uniform sampler2D warm;
vec3 unyaw(vec3 p){ float c=cos(yaw),s=sin(yaw); return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z); } uniform float glow_k;
float firs(float a,float pitch,float tall,int k){
  float N=floor(pitch*TAU+.5); float x=(a/TAU+.5)*N; int M=int(N); int i=int(floor(x)); float best=0.;
  for(int j=-1;j<=1;j++){ float c=float(i+j)+.5+.6*(h2(ivec2((i+j+M)%M,k),1)-.5);
    float h=tall*(.35+.9*h2(ivec2((i+j+M)%M,k),2)*h2(ivec2((i+j+M)%M,k),3)+.25*vn(vec2(cos(a),sin(a))*2.6+float(k)*9.));
    float w=(1.15-.35*h2(ivec2((i+j+M)%M,k),4))*.62; float u=clamp(1.-abs(x-c)/w,0.,1.);
    best=max(best,h*u); }
  return best; }
// the far country: angles are around the horizon (az) and above it (el)
const vec2 MOON_AT=vec2(-.165,.292); const float MOON_R=.034;
vec2 ring(float a,float k){ return vec2(cos(a),sin(a))*k; }
float peaks(float a){ float h=0.,w=1.; for(int i=0;i<4;i++){ h+=w*(1.-abs(2.*vn(ring(a,5.5*exp2(float(i)))+float(i)*17.)-1.)); w*=.46; }
  return .022+.150*pow(h/1.83,2.4); }
vec3 aurora(float a,float e){ vec3 sum=vec3(0.);
  for(int i=0;i<2;i++){ float f=float(i), low=.135+.10*f+.075*(vn(ring(a,3.2)+vec2(t*.035,f*9.))-.5)+.02*sin(a*9.+t*.22+f*2.);
    float up=(e-low)/(.17+.05*f); if(up<-.12) continue;
    float fold=.35+.65*vn(ring(a,46.)+vec2(t*.16,f*31.)), sweep=smoothstep(.30,.75,vn(ring(a,2.1)+vec2(f*5.-t*.028,t*.02)));
    float k=smoothstep(-.12,.05,up)*exp(-max(up,0.)*2.6)*fold*sweep;
    sum+=mix(vec3(.05,.62,.34),vec3(.36,.13,.62),clamp(up*1.15,0.,1.))*k; }
  return sum; }
// a cabin: x across, y up, both in house widths. 0 nothing, else the material + 1
float cabin(vec2 p,float id,out vec3 c){ c=vec3(0.);
  float roof=.62-.62*abs(p.x)/.62; 
  if(abs(p.x)<.62&&p.y>.22&&p.y<roof&&p.y>roof-.17){ c=vec3(.42,.52,.80)*(.75+.35*step(p.x,0.)); return 2.; }
  if(p.x>.22&&p.x<.34&&p.y>.2&&p.y<.66){ c=p.y>.60?vec3(.42,.52,.80):vec3(.10,.045,.035); return 12.; }
  if(abs(p.x)<.5&&p.y<min(.42,roof)&&p.y>-.2){ vec2 w=vec2(abs(abs(p.x)-.27),abs(p.y-.13));
    if(w.x<.115&&w.y<.105&&w.x>.012){ c=vec3(1.5,.86,.28)*(.85+.15*sin(t*2.3+id*5.)); return 8.; }
    if(abs(p.x)<.075&&p.y<.2){ c=vec3(.42,.06,.05); return 8.; }
    c=vec3(.085,.040,.030)*(.8+.4*step(.5,fract(p.y*14.))); return 12.; }
  float s=p.y-.66, drift_=.28+.10*sin(s*5.-t*.8+id)+s*.16; // smoke
  if(s>0.&&s<1.1&&abs(p.x-drift_)<.05+.10*s){ c=vec3(.13,.15,.22)*(1.-s/1.1); return 11.8; }
  return 0.; }
void main(){
  vec3 rd=normalize(axes*vec3((uv*2.-1.)*field,-1.));
  vec3 wd=unyaw(rd); float az=atan(wd.x,-wd.z), el=rd.y/length(rd.xz);
  for(int i=0;i<9;i++){ float f=float(i), at=-.135+f*TAU/9.+(i==0?0.:.22*(h1(uint(i)+40u)-.5)); if(i==8) at=.155;
    float wide=i==8?.046:.056+.012*h1(uint(i)+9u), x=mod(az-at+TAU*.5,TAU)-TAU*.5; if(abs(x)>wide*1.1||el<-.010||el>wide*1.9) continue;
    vec3 c; float m=cabin(vec2(x,el+.008)/wide,f,c); if(m>0.&&(m<11.5||luma(c)>.004)){ gl_FragDepth=.9999; o_col=vec4(c*(m>7.5&&m<8.5?1.:mix(.65,1.,moon_k)),m); o_d=vec4(24.); return; } }
  if(rd.y<-.0005){
    float k=-cam.y/rd.y; vec3 P=cam+rd*k; vec2 Q=unyaw(P).xz; float r=length(P.xz);
    if(k<26.){
      vec2 e=vec2(.05,0.);
      float a=fbm(Q*1.1),b=fbm(Q*1.1+e.xy),c=fbm(Q*1.1+e.yx);
      vec3 N=normalize(vec3(-(b-a)*5.,1.,-(c-a)*5.));
      vec4 q=moon*vec4(P,1.); q.xyz=q.xyz*.5+.5; float sh=0.;
      for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1)-.5;
        sh+=texture(shadow,q.xy+o*5./1024.).r<q.z-.01?0.:.25; }
      if(any(greaterThan(abs(q.xy-.5),vec2(.49)))) sh=1.;
      vec3 A=vec3(.72,.82,1.);
      vec3 col=A*(vec3(.30,.40,.66)*moon_k*pow(max(dot(N,L),0.),1.6)*mix(.12,1.,sh)*.17
        +vec3(.006,.012,.036));
      vec3 warmth=vec3(0.); float cg=cos(spin),sg=sin(spin);
      vec2 wt=vec2(cg*P.x-sg*P.z,sg*P.x+cg*P.z)/8.+.5; if(n_lights>0) warmth=texture(warm,clamp(wt,0.,1.)).rgb;
      vec3 ds=tip-P; float dd=dot(ds,ds);
      col+=((luma(warmth)*vec3(1.35,.70,.20)*.75+warmth*.25)*.040+vec3(1.,.55,.16)*star*.030*max(dot(N,normalize(ds)),0.)/(1.+dd*.20));
      float ao=1.-.60*exp(-r*r/.42);
      for(int i=0;i<8;i++){ vec2 g=P.xz-gifts[i].xy; ao*=1.-.62*gifts[i].z*exp(-dot(g,g)/.045); }
      col*=ao;
      for(int i=0;i<12;i++){ float ag=t-waves[i].z; if(waves[i].w<=0.||ag<0.) continue;
        float rr=length(P.xz-waves[i].xy), f=rr-ag*(1.4+1.7*waves[i].w);
        float width=.05+.10*waves[i].w+ag*.10;
        col+=vec3(.62,.80,1.25)*waves[i].w*exp(-f*f/(width*width))*exp(-ag*1.55)/(1.+rr*.35)*1.6; }
      float br=h2(ivec2(floor(Q*38.)),int(floor(t*3.+h2(ivec2(floor(Q*38.)),5)*9.)));
      col+=vec3(.7,.85,1.2)*(br>.995?.45:0.)*exp(-k*.12);
      float haze=1.-exp(-max(k-5.,0.)*.13);
      col=mix(col,vec3(.012,.026,.080)*mix(.6,1.,moon_k),haze);
      o_col=vec4(col,11.); o_d=vec4(k);
      gl_FragDepth=clamp((view*vec4(P,1.)).z/(view*vec4(P,1.)).w*.5+.5,0.,.9999); return; }
  }
  gl_FragDepth=.99995; o_d=vec4(1e3);
  float h1_=firs(az,21.,.070,1)+.010, h0=firs(az,34.,.045,2)+.022+.030*fbm(vec2(cos(az),sin(az))*3.+5.);
  if(el<h1_){ float s=smoothstep(h1_-.030,h1_,el);
    o_col=vec4(mix(vec3(.0020,.0050,.017),vec3(.018,.038,.098),s)*mix(.55,1.,moon_k)
      ,12.); return; }
  if(el<h0){ float s=smoothstep(h0-.02,h0,el);
    o_col=vec4(mix(vec3(.0040,.0095,.030),vec3(.014,.029,.080),s)*mix(.55,1.,moon_k),12.); return; }
  float pk=peaks(az);
  if(el<pk){ float slope=clamp((peaks(az+.006)-pk)*42.,-1.,1.), rough=vn(ring(az,70.)+vec2(0.,el*60.));
    float white=smoothstep(.0,.030,el-pk*.52+.022*(rough-.5)+.012*slope);
    vec3 c=mix(vec3(.010,.020,.058),vec3(.105,.150,.300)*(1.+.75*slope),white)*(.72+.5*rough);
    o_col=vec4(mix(vec3(.010,.022,.066),c,smoothstep(.0,.045,el))*mix(.6,1.,moon_k),12.); return; }
  vec2 mo=vec2(az-MOON_AT.x,el-MOON_AT.y); float md=length(mo)/MOON_R;
  if(md<1.){ float sea=fbm(mo*46.+3.), edge=sqrt(1.-md*md);
    o_col=vec4(vec3(1.02,.94,.76)*(.52+.42*edge)*(1.-.62*smoothstep(.46,.62,sea)),2.); return; }
  vec3 air=aurora(az,el)*.44*mix(.75,1.,moon_k)+vec3(.30,.34,.46)*exp(-(md-1.)*1.5)*.55;
  o_col=luma(air)>.004?vec4(air,11.8):vec4(0.); // 11.8: light in the air, added to the sky
}
`,
warmF: `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
#define TAU 6.28318530718
uniform float t;
uint pcg(uint v){ uint s=v*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u;
  return (w>>22u)^w; }
float h1(uint a){ return float(pcg(a)>>8u)/16777216.; }
float h2(ivec2 p,int k){ return h1(uint(p.x+4096)+pcg(uint(p.y+4096)+pcg(uint(k+65536)))); }
float vn(vec2 p){ ivec2 i=ivec2(floor(p)); vec2 f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h2(i,7),h2(i+ivec2(1,0),7),f.x),mix(h2(i+ivec2(0,1),7),h2(i+1,7),f.x),f.y); }
float fbm(vec2 p){ return .5*vn(p)+.25*vn(p*2.03+7.)+.125*vn(p*4.1+3.)+.0625*vn(p*8.2+1.); }
float luma(vec3 c){ return dot(c,vec3(.30,.55,.15)); }

in vec2 uv; out vec4 o; uniform sampler2D lights; uniform int n_lights;
void main(){ vec3 P=vec3((uv.x-.5)*8.,0.,(uv.y-.5)*8.); vec3 w=vec3(0.);
  for(int i=0;i<n_lights;i++){ vec3 q=texelFetch(lights,ivec2(i,0),0).xyz; if(q.y>1.3) continue;
    vec3 d=q-P; float d2=dot(d,d); w+=texelFetch(lights,ivec2(i,1),0).rgb*max(d.y,0.)/(.05+d2*d2*4.5); }
  o=vec4(w,1.); }`,
cellsF: `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
#define TAU 6.28318530718
uniform float t;
uint pcg(uint v){ uint s=v*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u;
  return (w>>22u)^w; }
float h1(uint a){ return float(pcg(a)>>8u)/16777216.; }
float h2(ivec2 p,int k){ return h1(uint(p.x+4096)+pcg(uint(p.y+4096)+pcg(uint(k+65536)))); }
float vn(vec2 p){ ivec2 i=ivec2(floor(p)); vec2 f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h2(i,7),h2(i+ivec2(1,0),7),f.x),mix(h2(i+ivec2(0,1),7),h2(i+1,7),f.x),f.y); }
float fbm(vec2 p){ return .5*vn(p)+.25*vn(p*2.03+7.)+.125*vn(p*4.1+3.)+.0625*vn(p*8.2+1.); }
float luma(vec3 c){ return dot(c,vec3(.30,.55,.15)); }

layout(location=0) out vec4 o_a; layout(location=1) out vec4 o_b;
uniform sampler2D S; uniform sampler2D GL; uniform sampler2D SETS; uniform ivec2 grid;
uniform vec2 cell; uniform vec3 star_px; uniform float flash; uniform float horizon;
uniform float moon_k; uniform float drift; uniform vec2 sky_off; uniform float band; uniform float px;
const float WEIGHT[14]=float[14](1.,1.25,1.1,1.5,1.7,6.,1.,1.35,3.,3.,.7,.6,9.,4.);
const float CHANCE[14]=float[14](.62,.40,.34,.40,.16,.30,.30,.26,.20,.10,.30,.40,.02,.40);
const float TEMPO[14]=float[14](3.6,2.6,1.5,6.,3.5,7.,2.6,3.4,7.,5.,.45,.22,1.,12.);
int pick(int m,float z[6],float D,ivec2 c,int slot){
  float best=1e9; int g=0;
  for(int i=0;i<16;i++){ int k=int(texelFetch(SETS,ivec2(i,m),0).r+.5); if(k==0) break;
    vec4 a=texelFetch(GL,ivec2(0,k),0), b=texelFetch(GL,ivec2(1,k),0); float s=0.;
    float q[6]=float[6](a.x,a.y,a.z,a.w,b.x,b.y);
    for(int j=0;j<6;j++){ float d=q[j]-z[j]*D; s+=d*d; }
    s=s/6.+CHANCE[m]*.30*h2(c*31+i*7,slot); if(s<best){best=s; g=k;} }
  return g; }
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy); ivec2 cc=ivec2(c.x,grid.y-1-c.y); ivec2 b=c*ivec2(4,6);
  float n[14]; vec3 total[14]; for(int i=0;i<14;i++){n[i]=0.;total[i]=vec3(0.);}
  float z[6]=float[6](0.,0.,0.,0.,0.,0.);
  float solid=0.,air=0.; vec3 everything=vec3(0.); vec3 peak=vec3(0.);
  for(int y=0;y<6;y++)for(int x=0;x<4;x++){ vec4 s=texelFetch(S,b+ivec2(x,y),0);
    int m=int(s.a+.5)-1; if(m<0) continue; if(m==11&&s.a<11.9) air+=1.; n[m]+=1.; total[m]+=s.rgb; everything+=s.rgb;
    if(luma(s.rgb)>luma(peak)) peak=s.rgb;
    if(m<10||m==13) solid+=1.;
    z[(2-y/2)*2+x/2]+=1.-exp(-1.8*luma(s.rgb)); }
  int m=-1; float w=0.; for(int i=0;i<14;i++){ float q=n[i]*WEIGHT[i]; if(q>w){w=q;m=i;} }
  float cover=solid/24., v=(float(cc.y)+.5)/float(grid.y), u=(float(c.x)+.5)/float(grid.x);
  float up=clamp(v/horizon,0.,1.);
  vec3 sky=mix(vec3(.0014,.0036,.0215),vec3(.0055,.0175,.088),up*up)*mix(.55,1.,moon_k);
  vec2 q=(vec2(c)+.5)*cell; vec2 ds=(q-star_px.xy)*px; float rs=length(ds);
  sky+=vec3(1.,.62,.26)*star_px.z*(.030*exp(-rs/90.)+.0035*exp(-rs/300.));
  vec3 col=vec3(0.); int g=0; vec3 ground=sky;
  if(m>=0){
    col=total[m]/n[m]; if(m==12) col=peak;
    if(m==5) col=mix(col,peak,.5); if(m==4) col=mix(col,peak,.15);
    float most=1e-4; for(int i=0;i<6;i++) most=max(most,z[i]);
    for(int i=0;i<6;i++) z[i]=pow(z[i]/most,m==9||m==6||m==7||m==4?1.35:1.);
    float Lu=1.-exp(-2.3*luma(col));
    float D=m==9||m==8?1.05:m>=10?mix(.02,1.,pow(Lu,.8)):mix(.16,1.12,pow(Lu,.55));
    float phase=h2(c,3); int slot=int(floor(t*TEMPO[m]*(.6+.8*h2(c,4))+phase*17.));
    if(m==12){ float a=luma(col); int k=a>.9?3:a>.42?2:a>.2?1:0;
      g=int(texelFetch(SETS,ivec2(k,m),0).r+.5); }
    else g=pick(m,z,D,c,slot);
    float tin=h2(c,slot+11)-.5, tin2=h2(c,slot+29)-.5;
    if(m==0){ col*=vec3(1.+1.1*tin2,1.+.36*tin,1.+1.3*tin); col*=1.15+.55*tin2; }
    else if(m<10) col*=1.+.35*tin;
    if(m==0||m==1||m==3){ float gl=h2(c,slot*3+5);
      if(gl>.985) col=col*2.2+vec3(.30,.36,.38)*cover; }
    col*=mix(.80,1.35,1.-D*.6);
    float nf=n[10]+n[11]; if(nf>0.) ground=mix(sky,(total[10]*.12+total[11]*.42)/nf,min(nf/12.,1.));
    if(air>nf*.5) ground=sky+total[11]*.42/24.;
    if(m<10) ground=mix(ground,everything/24.*.034,smoothstep(.35,.95,cover));
    if(m==11) col*=1.5;
    if(m==10&&h2(c,2)>.30+1.9*Lu) g=0;
  }
  if((m<0||m==11||(m==12))&&v<horizon+.06){
    vec2 sp=vec2(c)+sky_off;
    float milky=exp(-pow((sp.x*.62+sp.y*-.50-6.)/15.,2.));
    float nb=milky*fbm(sp*.085)*1.9; float hh=h2(ivec2(sp),1);
    if(m<0&&hh<nb*.52-.06){ g=int(texelFetch(SETS,ivec2(hh<nb*.16?1:0,13),0).r+.5);
      float tw=.7+.3*sin(t*(1.+3.*h2(c,8))+h2(c,9)*TAU);
      col=mix(vec3(.10,.15,.42),vec3(.27,.20,.48),h2(c,6))*(.35+1.1*nb)*tw; }
  }
  if(star_px.z>.001&&(m<0||m>=10)&&m!=10){
    float a=atan(ds.y,ds.x)+.05*sin(t*.7), k=round(a/(TAU/8.)), start=a-k*TAU/8.;
    float longer=mod(k,2.)==0.?1.:.62, perp=abs(sin(start))*rs;
    float reach=(150.+520.*flash+22.*sin(t*3.+k*1.7))*longer;
    float f=1.-rs/reach; if(perp<6.5&&f>0.&&rs>34.&&cos(start)>0.){
      int ki=int(mod(k+8.,4.)); g=int(texelFetch(SETS,ivec2(12+ki,13),0).r+.5);
      col=max(col,vec3(1.,.78,.42)*f*f*(.8+3.2*flash)*min(star_px.z,1.3)); } }
  if(cc.y>=grid.y-3){ float hn=(.25+3.1*fbm(vec2(float(c.x)*.075,3.)))*drift;
    float line=float(grid.y-1-cc.y); if(line<hn-.15){ float zz[6]=float[6](.9,.9,1.,1.,1.,1.);
      float full=clamp(hn-line,0.,1.); g=pick(1,zz,.40+.36*full,c,int(floor(t*.8+h2(c,2)*9.)));
      col=vec3(.34,.47,.82)*(.25+.75*full)*(.7+.5*h2(c,12)); ground=vec3(.010,.019,.050); } }
  if(band>0.&&cc.y>=grid.y-5&&cc.y<grid.y-2&&m>=10){ col*=1.-.9*band; }
  o_a=vec4(col,float(g)); o_b=vec4(ground,cover);
}
`,
lettersF: `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
layout(location=0) out vec4 o; uniform sampler2D A; uniform sampler2D B; uniform sampler2D ATL;
uniform vec2 cell; uniform ivec2 grid; uniform float tall;
void main(){ vec2 p=vec2(gl_FragCoord.x,tall-gl_FragCoord.y);
  if(p.y>=float(grid.y)*cell.y){ o=vec4(0.); return; }
  ivec2 c=ivec2(p/cell); vec2 f=p-vec2(c)*cell; ivec2 k=ivec2(c.x,grid.y-1-c.y);
  vec2 q=p/cell/vec2(grid); q.y=1.-q.y;
  vec4 a=texelFetch(A,k,0), b=texture(B,q); int g=int(a.a+.5);
  float ink=texelFetch(ATL,ivec2(int(f.x)+g*int(cell.x),int(f.y)),0).r;
  o=vec4(b.rgb+a.rgb*ink*1.75,1.); }
`,
flakesV: `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
in vec2 in_v; in vec4 f_pos; in vec4 f_col; in vec2 f_info;
uniform vec2 canvas; out vec2 uv; out vec4 v_c; out float v_d;
flat out float v_g; flat out float v_lod;
void main(){ uv=vec2(in_v.x*.5+.5,in_v.y*.5+.5); v_c=f_col; v_g=f_info.x; v_lod=f_info.y;
  v_d=f_pos.w; vec2 p=f_pos.xy+in_v*f_pos.z; p.y=canvas.y-p.y;
  p.y=p.y; gl_Position=vec4(p/canvas*2.-1.,0.,1.); }
`,
flakesF: `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
in vec2 uv; in vec4 v_c; flat in float v_g; flat in float v_lod; in float v_d; out vec4 o;
uniform sampler2DArray GLYPHS; uniform sampler2D DIST; uniform vec2 canvas; uniform float art;
void main(){ float a=textureLod(GLYPHS,vec3(uv,v_g),v_lod).r*v_c.a;
  vec2 p=vec2(gl_FragCoord.x,canvas.y-gl_FragCoord.y);
  if(p.y<art){ float d=texture(DIST,vec2(p.x/canvas.x,1.-p.y/art)).r; if(d<v_d) a*=.0; }
  o=vec4(v_c.rgb*a,a*.85); }
`,
blurF: `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
in vec2 uv; out vec4 o; uniform sampler2D T; uniform vec2 pitch; uniform float threshold;
vec4 L(vec2 p){ vec4 c=texture(T,p); if(threshold<=0.) return c; float m=max(c.r,max(c.g,c.b));
  return c*mix(.32,1.,smoothstep(.45,1.7,m)); }
void main(){ vec4 s=L(uv)*.227; s+=(L(uv+pitch*1.385)+L(uv-pitch*1.385))*.316;
  s+=(L(uv+pitch*3.231)+L(uv-pitch*3.231))*.0703; o=s; }
`,
finalF: `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
#define TAU 6.28318530718
uniform float t;
uint pcg(uint v){ uint s=v*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u;
  return (w>>22u)^w; }
float h1(uint a){ return float(pcg(a)>>8u)/16777216.; }
float h2(ivec2 p,int k){ return h1(uint(p.x+4096)+pcg(uint(p.y+4096)+pcg(uint(k+65536)))); }
float vn(vec2 p){ ivec2 i=ivec2(floor(p)); vec2 f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h2(i,7),h2(i+ivec2(1,0),7),f.x),mix(h2(i+ivec2(0,1),7),h2(i+1,7),f.x),f.y); }
float fbm(vec2 p){ return .5*vn(p)+.25*vn(p*2.03+7.)+.125*vn(p*4.1+3.)+.0625*vn(p*8.2+1.); }
float luma(vec3 c){ return dot(c,vec3(.30,.55,.15)); }

in vec2 uv; out vec4 o;
uniform sampler2D C; uniform sampler2D B0; uniform sampler2D B1; uniform sampler2D B2;
uniform sampler2D B3; uniform vec2 canvas; uniform float flash;
vec3 tone(vec3 c){ c=c*1.12; float l=max(c.r,max(c.g,c.b)); vec3 k=1.-exp(-c*1.35);
  float m=1.-exp(-l*1.35); vec3 s=c/max(l,1e-5)*m; return mix(s,k,.22); }
void main(){ vec3 light=texture(B0,uv).rgb*.10+texture(B1,uv).rgb*.13+texture(B2,uv).rgb*.15+texture(B3,uv).rgb*.09;
  vec3 c=texelFetch(C,ivec2(gl_FragCoord.xy),0).rgb+light*(1.+.5*flash); vec2 q=uv-.5;
  c*=1.-.55*pow(length(q*vec2(1.,.92))*1.25,3.2); vec3 r=pow(tone(c),vec3(1./2.2));
  r+=(h2(ivec2(gl_FragCoord.xy),int(t*30.))-.5)/255.; o=vec4(r,1.); }`
};
