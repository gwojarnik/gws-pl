// Śledzenie promieni w shaderze. Bryła, światła i materiały jak w render_cad_v2.py, jednostki: mm.
const head = `precision highp float;precision highp int;precision highp sampler2D;
const float PI=3.14159265;
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
// Sprawdzenie na bitach: isnan() bywa usuwane przez kompilator karty graficznej, a jeden zły piksel odszumianie rozsiewa w siatkę czarnych kropek
bool zly(float x){return(floatBitsToUint(x)&0x7f800000u)==0x7f800000u;}
vec3 czy(vec3 c){return zly(c.x)||zly(c.y)||zly(c.z)?vec3(0.):clamp(c,0.,400.);}
vec3 nor(vec2 o){vec3 n=vec3(o,1.-abs(o.x)-abs(o.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}`;

export const vert = `precision highp float;in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}`;

const wspolne = (wn, zw = 0, krok = false) => head + (krok ? '\nuniform vec2 uPrz;\n#define FC (gl_FragCoord.xy+uPrz)\n#define KROK\n' : '\n#define FC gl_FragCoord.xy\n') + (wn === 1 ? '\n#define ODSLUCH\n' : wn === 2 ? '\n#define SALON\n' : '') + (zw ? '\n#define ZWROTNICA\n' : '') + `
uniform vec2 uRes;uniform int uStart,uSpp,uMaxB;uniform float uJs;uniform vec2 uJl;uniform bool uBezEm;
uniform vec3 uCam,uR,uU,uF;uniform float uTan,uLens,uFocus;uniform vec2 uDol;
uniform vec2 uRot;                       // cos, sin obrotu kolumny
// wymiary kolumny w mm: pół szerokości frontu, wysokość, grubość frontu i podstawy, głębokość skrzynki, spód i góra skrzynki,
// pół szerokości skrzynki z przodu i z tyłu, wygięcie boków, oś obrotu, oś terminali i bas-refleksu
uniform float uWB,uHB,uT,uB,uDC,uZ0,uZ1,uWc,uWk,uWyg,uOS,uYt;
uniform bool uGr,uCav;uniform vec3 uGa,uGb;   // maskownica: czy jest, czy odsłania głośniki, narożniki
uniform float uNz,uAz;                   // środki głośników nad podłogą
uniform vec4 uSk;                        // skala rysunku forniru dla większych ścianek
uniform sampler2D tFront,tKraw,tPodst,tBokP,tCzolo,tBok,tGora,tTyl,tProsty,tLen,tPos,tKam,tArk;
uniform vec3 uJ,uS,uC;uniform float uKon,uPor,uSmu;uniform int uCut;
uniform vec3 uJ2,uS2,uC2,uK2;uniform int uCut2;bool gF=false;   // fornir frontu: barwy, (kontrast, pory, smugi), rodzaj słojów
uniform bool uSkL;uniform vec3 uSkK;    // skrzynia i podstawa w lakierze
uniform int uFr;uniform vec3 uLakKol;    // front: 0 fornir, 1 lakier, 2 kamień
uniform float uGlS,uGlF;                 // połysk 0..1
uniform vec3 uTk,uMet;
uniform vec3 uPodl,uSc;uniform int uTlo;uniform vec3 uLewa;
uniform vec3 uStyk,uPrawo,uWglab;
uniform vec3 lP[5],lU[5],lV[5],lN[5],lE[5];uniform float lA[5],lQ[5];
uniform vec3 uSl,uSe;uniform float uSq;  // słońce: kierunek, natężenie, szansa wylosowania
uniform vec3 uAmb;

uniform int uNo;uniform float uNh;uniform bool uNcz;   // nóżki: rodzaj (0 brak), wysokość (o tyle podłoga jest niżej), czy czarne
uniform int uZw,uPcb,uTf;   // zwrotnica: 0 ukryta, 1 w podstawie; płytka: 0 mleczna, 1 czarna, 2 zielona; faktura maskownicy: 0 len, 1 plecionka, 2 jodełka, 3 koszyk, 4 melanż
#define ZF (-uNh)
// ZERO jest zawsze zerem, ale kompilator o tym nie wie. Direct3D (FXC) rozwija pętle o znanej liczbie obrotów na kopie: same nóżki robiły się z 4 x 8 = 32 brył
// i pokój odsłuchowy w Operze na Windows ARM kompilował się ponad 2 minuty. Każda pętla z większą zawartością zaczyna się więc od ZERO, a nie od 0.
#define ZERO min(uStart,0)

// ---------- liczby losowe: ciągi równomierne dla pierwszych wymiarów, potem zwykły szum
uint rs;
uvec3 pcg3(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
float rnd(){rs=rs*747796405u+2891336453u;uint w=((rs>>((rs>>28u)+4u))^rs)*277803737u;w=(w>>22u)^w;return float(w>>8)/16777216.;}
const vec2 AL[6]=vec2[6](vec2(.7548777,.5698403),vec2(.4142136,.7320508),vec2(.2360680,.6457513),vec2(.3166248,.6055513),vec2(.1231056,.3588989),vec2(.7958315,.3851648));
vec2 q2(int d,int i){if(d>5)return vec2(rnd(),rnd());uvec3 h=pcg3(uvec3(FC,uint(d)*7919u+13u));return fract(vec2(h.xy>>8)/16777216.+float(i)*AL[d]);}
float h1(vec2 p){uvec3 h=pcg3(uvec3(ivec3(p,7)+40000));return float(h.x>>8)/16777216.;}

// ---------- bryły (układ kolumny)
vec3 toL(vec3 p){p.y-=uOS;p.xy=vec2(uRot.x*p.x+uRot.y*p.y,-uRot.y*p.x+uRot.x*p.y);p.y+=uOS;return p;}
vec3 dL(vec3 d){return vec3(uRot.x*d.x+uRot.y*d.y,-uRot.y*d.x+uRot.x*d.y,d.z);}
vec3 dW(vec3 d){return vec3(uRot.x*d.x-uRot.y*d.y,uRot.y*d.x+uRot.x*d.y,d.z);}
bool slab(vec3 ro,vec3 iv,vec3 a,vec3 b,out float t0,out float t1,out vec3 n){
  vec3 p=(a-ro)*iv,q=(b-ro)*iv,mn=min(p,q),mx=max(p,q);
  t0=max(max(mn.x,mn.y),mn.z);t1=min(min(mx.x,mx.y),mx.z);
  n=-sign(iv)*(t0==mn.x?vec3(1,0,0):t0==mn.y?vec3(0,1,0):vec3(0,0,1));
  return t1>max(t0,0.);}
bool wPud(vec3 ro,vec3 iv,vec3 a,vec3 b,float tm){vec3 p=(a-ro)*iv,q=(b-ro)*iv,mn=min(p,q),mx=max(p,q);float t0=max(max(mn.x,mn.y),mn.z);return min(min(mx.x,mx.y),mx.z)>max(t0,0.)&&t0<tm;}   // jak slab(), ale tylko: czy strefa jest po drodze
float wy(float y){float t=(y-uT)/uDC;return mix(uWc,uWk,t)-uWyg*sin(PI*t);}
float dwy(float y){float t=(y-uT)/uDC;return(uWk-uWc-uWyg*PI*cos(PI*t))/uDC;}
bool hBox(vec3 ro,vec3 iv,vec3 a,vec3 b,float tm,out float t,out vec3 n){float t1;return slab(ro,iv,a,b,t,t1,n)&&t>0.&&t<tm;}
// skrzynka: trapez z wklęsłymi bokami. Funkcja boku jest wklęsła, więc wejście jest tylko jedno
bool hCab(vec3 ro,vec3 rd,vec3 iv,float tm,out float t,out vec3 n){
  float a,b;if(!slab(ro,iv,vec3(-uWc,uT,uZ0),vec3(uWc,uT+uDC,uZ1),a,b,n))return false;
  bool we=a>0.;a=max(a,0.);if(a>tm)return false;
  vec3 p=ro+rd*a;float f0=abs(p.x)-wy(p.y);
  if(f0<=0.){t=a;return we;}
  float s=sign(p.x);p=ro+rd*b;float f1=s*p.x-wy(p.y);if(f1>=0.)return false;
  for(int i=ZERO;i<7;i++){t=(a*f1-b*f0)/(f1-f0);p=ro+rd*t;float f=s*p.x-wy(p.y);
    if(abs(f)<.002)break;
    if(f>0.){a=t;f0=f;f1*=.5;}else{b=t;f1=f;f0*=.5;}}
  if(t>tm)return false;
  n=normalize(vec3(s,-dwy(p.y),0.));return true;}
float sdR(vec3 p){vec3 q=abs(p-(uGa+uGb)*.5)-(uGb-uGa)*.5+2.5;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-2.5;}
bool hGr(vec3 ro,vec3 rd,vec3 iv,float tm,out float t,out vec3 n){ // maskownica pływająca 2,5 mm nad frontem z cofniętą czarną ramką dystansową
  float t1=tm,t2=tm,b;vec3 n1,n2;bool ok=false;
  if(slab(ro,iv,uGa,uGb,t1,b,n1)&&t1>0.&&t1<tm){
    for(int i=ZERO;i<14;i++){float d=sdR(ro+rd*t1);if(d<.02)break;t1+=d;if(t1>b){t1=tm;break;}}
    if(t1<tm&&t1<=b){vec3 p=ro+rd*t1-(uGa+uGb)*.5,q=abs(p)-(uGb-uGa)*.5+2.5;n1=normalize(max(q,1e-4)*sign(p));t=t1;n=n1;ok=true;}}
  vec3 ra=vec3(uGa.x+3.5,uGb.y-.1,uGa.z+3.5),rb=vec3(uGb.x-3.5,uGb.y+2.5,uGb.z-3.5);
  if(hBox(ro,iv,ra,rb,ok?t:tm,t2,n2)){t=t2;n=n2;ok=true;}
  return ok;}
bool hCyl(vec3 ro,vec3 rd,vec2 c,float r,float a,float b,float tm,out float t,out vec3 n){
  vec2 o=ro.xy-c;float A=dot(rd.xy,rd.xy),B=dot(o,rd.xy),C=dot(o,o)-r*r,D=B*B-A*C;
  if(D<0.)return false;D=sqrt(D);float iz=1./rd.z,z0=(a-ro.z)*iz,z1=(b-ro.z)*iz;
  float s0=(-B-D)/A,s1=(-B+D)/A,za=min(z0,z1),zb=max(z0,z1);t=max(s0,za);
  if(t<=0.||t>=min(s1,zb)||t>tm)return false;
  n=s0>za?vec3((o+rd.xy*t)/r,0.):vec3(0.,0.,-sign(rd.z));return true;}
bool hKula(vec3 ro,vec3 rd,vec3 c,float r,float tm,out float t,out vec3 n){vec3 o=ro-c;float B=dot(o,rd),D=B*B-dot(o,o)+r*r;if(D<0.)return false;t=-B-sqrt(D);n=(o+rd*t)/r;return t>0.&&t<tm;}

// ---------- głośnik nisko-średniotonowy: głębokość powierzchni w punkcie q (mm od środka), jak w render_cad_v2.py
vec2 wkr(vec2 q){float a0=1.9548,k=floor((atan(q.y,q.x)-a0)/(PI*.5)+.5)*PI*.5+a0;return vec2(length(q-95.2*vec2(cos(k),sin(k))),length(q-98.7*vec2(cos(k-.07),sin(k-.07))));}
float hW(vec2 q){float r=length(q),res=0.;
  if(r>87.2){vec2 d=wkr(q);if(d.x<3.3)res=2.5-1.9*sqrt(max(0.,1.-d.x*d.x/10.89));else if(min(d.x-5.,d.y-4.4)<0.)res=2.6;
    else res=.9*smoothstep(99.,100.,r)+1.6*smoothstep(88.4,87.2,r);}
  else if(r>73.6){float t=clamp((86.8-r)/13.2,0.,1.);res=2.4+2.2*t+2.6*(1.-pow(abs(sin(2.*PI*t)),.75));}
  else if(r>34.6){float y=7.2+21.8*pow((73.6-r)/40.,.86);
    if(r<38.4)y=min(y,27.2-1.5*sqrt(max(0.,1.-(r-36.5)*(r-36.5)/3.7)));
    for(int i=ZERO;i<2;i++){float a=i==0?3.2987:3.735;vec2 e=vec2(cos(a),sin(a)),p=q-44.5*e;float g=dot(p,e)/3.6,w=(p.y*e.x-p.x*e.y)/2.;g=1.-g*g-w*w;if(g>0.)y-=1.9*sqrt(g);}
    res=y;}
  else res=60.4-sqrt(max(0.,2247.-r*r));
  return res;}
// zwraca: 0 promień wychodzi, 1 trafienie
int wWoof(vec3 o,vec3 d,float t0,out float t,out vec3 n){t=t0;
  for(int i=ZERO;i<60;i++){vec3 p=o+d*t;vec2 q=vec2(p.x,p.z-uNz);if(p.y<-.01)return 0;
    if(dot(q,q)>10120.){n=vec3(-normalize(q).x,0.,-normalize(q).y);return 1;}
    float g=hW(q)-p.y;if(g<.025)break;t+=max(g*.42,.03);}
  vec3 p=o+d*t;vec2 q=vec2(p.x,p.z-uNz);float e=.12;
  vec3 g=vec3(0.,-2.*e,0.);for(int i=ZERO;i<4;i++){vec2 k=i<2?vec2(1.,0.):vec2(0.,1.);float s=(i&1)==0?1.:-1.;g.xz+=k*(s*hW(q+k*(s*e)));}
  n=normalize(g);return 1;}
// ---------- wysokotonowy AMT: 16 szczelin, za nimi plisowana folia
float szcz(vec2 q){float k=floor(q.y/6.23);if(k<-8.||k>7.)return 9.;q.y-=(k+.5)*6.23;q.x=max(abs(q.x)-6.8,0.);return length(q)-2.35;}
int wAmt(vec3 o,vec3 d,bool wew,out float t,out vec3 n){vec2 c=vec2(0.,uAz);n=vec3(0.,-1.,0.);
  if(wew){if(d.y>=0.){t=.5;return 1;}float a=(3.6-o.y)/d.y,b=-o.y/d.y;if((o.y>3.6&&szcz((o+d*a).xz-c)>0.)||szcz((o+d*b).xz-c)>0.){t=max(a,.2);return 1;}return 0;}
  t=-o.y/d.y;if(szcz((o+d*t).xz-c)>0.)return 1;
  float b=(3.6-o.y)/d.y;if(szcz((o+d*b).xz-c)>0.){t=mix(t,b,.6);n=vec3(0.,0.,-sign(d.z));if(abs(d.x)>abs(d.z))n=vec3(-sign(d.x),0.,0.);return 1;}
  t=(5.6-o.y)/d.y;float x=(o+d*t).x;n=normalize(vec3(1.1*sin(x*2.*PI/2.2),-1.,0.));return 1;}
// ---------- bas-refleks: wyoblony wylot i tunel 70 mm w spodzie skrzynki
float sdP(vec3 p){float r=length(p.xy-vec2(0.,uYt)),z=p.z-uZ0;return z>15.?35.-r:r<50.?length(vec2(r-50.,z-15.))-15.:.0;}
int wPort(vec3 o,vec3 d,float t0,out float t,out vec3 n){t=t0;n=vec3(0,0,-1);
  for(int i=ZERO;i<48;i++){vec3 p=o+d*t;float z=p.z-uZ0;if(z<-.02)return 0;if(z>210.)return 1;float g=sdP(p);if(g<.03)break;t+=max(g,.04);}
  vec3 p=o+d*t;float r=length(p.xy-vec2(0.,uYt)),z=p.z-uZ0;vec2 e=(p.xy-vec2(0.,uYt))/r;
  n=z>15.?vec3(-e,0.):r<50.?normalize(vec3(e*(r-50.),z-15.)):vec3(0,0,-1);return 1;}
bool wNs(vec2 p){p.y-=uNz;return dot(p,p)<10120.;}
bool wA(vec2 p){p.y-=uAz;vec2 q=abs(p)-vec2(24.1,58.6);return length(max(q,0.))<3.;}

struct Hit{float t;int id;vec3 p,n;};   // p i n w układzie kolumny dla jej części, inaczej w świecie
const int FRONT=1,BAZA=2,SKRZ=3,MASK=4,TERM=5,STOP=6,PODL=7,SCIANA=8,NISKI=9,AMT=10,TUNEL=11,POKOJ=12,KOMODA=13,WAZON=14,GRAM=15,STOLIK=16,MISA=17,COKOL=18,PLYTY=19,DYWAN=20,NOGA=36,NOGC=37,ZW_PCB=38,ZW_COIL=39,ZW_CAP=40,ZW_BOX=41,ZW_RES=42,ZW_MET=43,AKRYL=44,TERM_PL=45,DYF=21,PANEL=22,LISC=23,DONICA=24,ZASL=25,KSIAZ=26,WZM=27,PIEN=28,GALKA=29;
bool lok(int i){return i<=6||(i>=9&&i<=11)||i>=36;}
// ścięty stożek o osi pionowej: promień ra na wysokości za, rb na zb
bool hStz(vec3 ro,vec3 rd,vec2 c,float za,float zb,float ra,float rb,float tm,out float t,out vec3 n){vec2 o=ro.xy-c;float k=(rb-ra)/(zb-za),q=ra+k*(ro.z-za),A=dot(rd.xy,rd.xy)-k*k*rd.z*rd.z,B=dot(o,rd.xy)-k*q*rd.z,C=dot(o,o)-q*q,D=B*B-A*C;
  float z0=((rd.z>0.?za:zb)-ro.z)/rd.z;t=1e9;bool j=false;vec2 e=o+rd.xy*z0;float rr=rd.z>0.?ra:rb;if(z0>0.&&dot(e,e)<rr*rr){t=z0;n=vec3(0,0,-sign(rd.z));j=true;}
  if(D>0.){D=sqrt(D);for(int i=ZERO;i<2;i++){float s=(-B+(i==0?-D:D))/(abs(A)<1e-7?1e-7:A),z=ro.z+rd.z*s;if(s>0.&&s<t&&z>=za&&z<=zb&&q+k*rd.z*s>0.){vec2 v=o+rd.xy*s;vec3 m=normalize(vec3(v/max(length(v),1e-5),-k));if(dot(m,rd)<0.){t=s;n=m;j=true;}}}}
  return j&&t<tm;}
#define NG(I) {h.t=t;h.id=I;h.n=n;z=true;if(cien)return true;}
float nK(){return uNh/(uNo==1?41.:48.5);}                                         // wysokości części są podane dla nóżki 41 lub 48,5 mm i skalują się z suwakiem
vec2 nC(vec2 p){float a=uNo==1?34.:uNo==2?28.:24.,D=uT+uDC;return vec2(sign(p.x)*(uWB-a),p.y<D*.5?(uNo==1?a:uT*.5):D-a);}   // przednie kolce są wkręcone w środek grubości płyty frontowej
float nR(){return uNo==1?1.:min(1.,(uT-2.)/(uNo==2?28.:20.));}                  // kołnierz kolca nie może być szerszy niż front
bool nozki(vec3 o,vec3 d,inout Hit h){float t,k=nK(),f=nR();vec3 n=vec3(0.,0.,1.);bool z=false;float D=uT+uDC;
  for(int i=ZERO;i<4;i++){vec2 c=nC(vec2((i&1)==0?-1.:1.,i<2?0.:D));
    for(int j=ZERO;j<8;j++){
      float za,zb,ra,rb;int id=NOGA;
      if(uNo==1){                                                                 // odsprzęgające: kielich, elastyczny rdzeń, stopa
        if(j==0){za=-5.;zb=0.;ra=14.;rb=14.;}
        else if(j==1){za=-7.;zb=-5.;ra=26.5;rb=24.5;}
        else if(j==2){za=-19.;zb=-7.;ra=26.5;rb=26.5;}
        else if(j==3){za=-21.;zb=-19.;ra=25.;rb=26.5;}
        else if(j==4){za=-27.;zb=-21.;ra=21.5;rb=21.5;id=NOGC;}
        else if(j==5){za=-29.;zb=-27.;ra=24.5;rb=22.5;}
        else if(j==6){za=-38.;zb=-29.;ra=28.5;rb=24.5;}
        else{za=-41.;zb=-38.;ra=27.;rb=27.;id=NOGC;}}
      else if(uNo==2){                                                            // kolce na talerzykach
        if(j==7)continue;
        if(j==0){za=-3.;zb=0.;ra=14.;rb=14.;}
        else if(j==1){za=-10.;zb=-3.;ra=6.;rb=6.;}
        else if(j==2){za=-19.;zb=-10.;ra=14.;rb=14.;}
        else if(j==3){za=-43.;zb=-19.;ra=1.2;rb=13.;}
        else if(j==4){za=-43.;zb=-41.;ra=19.;rb=17.;}
        else if(j==5){za=-47.;zb=-43.;ra=19.;rb=19.;}
        else{za=-48.5;zb=-47.;ra=17.5;rb=17.5;id=NOGC;}}
      else{                                                                       // smukłe kolce
        if(j==0){za=-2.;zb=0.;ra=10.;rb=10.;}
        else if(j==1){za=-6.;zb=-2.;ra=3.6;rb=3.6;}
        else if(j==2){za=-7.;zb=-6.;ra=8.;rb=7.2;}
        else if(j==3){za=-13.;zb=-7.;ra=8.;rb=8.;}
        else if(j==4){za=-44.5;zb=-13.;ra=.8;rb=7.2;}
        else if(j==5){za=-44.5;zb=-43.2;ra=12.5;rb=11.2;}
        else if(j==6){za=-47.3;zb=-44.5;ra=12.5;rb=12.5;}
        else{za=-48.5;zb=-47.3;ra=11.4;rb=11.4;id=NOGC;}}
      if(hStz(o,d,c,za*k,zb*k,ra*f,rb*f,h.t,t,n)){h.t=t;h.id=id;h.n=n;z=true;}}}
  return z;}
float falda(float z){return uTlo==1&&z<420.?49.5*exp(-(z-55.)*(z-55.)/5625.):0.;}
// Pusta cewka powietrzna (pierścień): oś z, promień wew. ri, zew. ro, od za do zb (tylko dla wariantu ZWROTNICA)
bool hCylY(vec3 o,vec3 d,vec2 c,float r,float a,float b,float tm,out float t,out vec3 n){bool z=hCyl(o.xzy,d.xzy,c,r,a,b,tm,t,n);if(z)n=n.xzy;return z;}
#ifdef ZWROTNICA
bool hCylX(vec3 o,vec3 d,vec2 c,float r,float a,float b,float tm,out float t,out vec3 n){bool z=hCyl(o.yzx,d.yzx,c,r,a,b,tm,t,n);if(z)n=n.zxy;return z;}
bool hRingZ(vec3 o,vec3 d,vec2 c,float ri,float ro,float za,float zb,float tm,out float t,out vec3 n){
  vec2 q=o.xy-c;float A=dot(d.xy,d.xy),s0=-1e9,s1=1e9,i0=1e9,i1=-1e9;
  if(A>1e-8){float ts=max(0.,-dot(q,d.xy)/A);vec2 q2=q+d.xy*ts;float tc=-dot(q2,d.xy)/A;vec2 p=q2+d.xy*tc;float p2=dot(p,p);
    float Do=ro*ro-p2;if(Do<0.)return false;float dt=sqrt(Do/A);s0=ts+tc-dt;s1=ts+tc+dt;
    float Di=ri*ri-p2;if(Di>0.){float di=sqrt(Di/A);i0=ts+tc-di;i1=ts+tc+di;}}
  else{float r2=dot(q,q);if(r2<ri*ri||r2>ro*ro)return false;}
  float ta=-1e9,tb=1e9;if(abs(d.z)>1e-7){float z0=(za-o.z)/d.z,z1=(zb-o.z)/d.z;ta=min(z0,z1);tb=max(z0,z1);}else if(o.z<za||o.z>zb)return false;
  float en=max(s0,ta),ex=min(s1,tb);if(en>=ex||ex<=0.)return false;
  t=en;vec3 hn=s0>ta?vec3((o.xy+d.xy*t-c)/ro,0.):vec3(0.,0.,-sign(d.z));
  if(t<=0.||(t>i0&&t<i1)){float cd=max(i1,ta);if(cd>0.&&cd<ex&&cd<tm){
    if(i1>ta){t=i1;hn=vec3(-(o.xy+d.xy*t-c)/ri,0.);}
    else{t=ta;vec2 h=o.xy+d.xy*t-c;if(dot(h,h)<ri*ri)return false;hn=vec3(0.,0.,-sign(d.z));}}else return false;}
  if(t<=0.||t>=tm)return false;n=hn;return true;}
#endif
// Płyta akrylowa: tylko powierzchnia wejścia (bez ciemnych odbić wewnętrznych), zaokrąglone narożniki i otwory pod terminale.
// Krystaliczna skrzynka akrylowa 5 mm (góra + oba boki + tył, bez ściany frontowej), zlicowana z podstawą.
// Terminale w tyle skrzyni (gdy zwrotnica jest ukryta): środek 38 mm nad spodem skrzyni (uZ0 + 38.).
bool hTylTerm(vec3 o,vec3 d,vec3 iv,inout Hit h){
  float a,b,t;vec3 n;float yB=uT+uDC,zC=uZ0+38.,hwP=min(55.,uWk-12.);
  if(!wPud(o,iv,vec3(-hwP-2.,yB-.5,zC-20.),vec3(hwP+2.,yB+28.,zC+20.),h.t))return false;
  bool z=false;
  if(hBox(o,iv,vec3(-hwP,yB-.2,zC-18.),vec3(hwP,yB+2.2,zC+18.),h.t,t,n)){h.t=t;h.id=TERM_PL;h.n=n;z=true;}
  float y0=yB+2.2;
  for(int k=ZERO;k<2;k++){vec2 c=vec2(k==0?-22.:22.,zC);
    for(int j=ZERO;j<4;j++){
      float r=j==0?7.95:j==1?7.4:j==2?6.0:7.3;
      float ya=j==0?y0:j==1?y0+3.6:j==2?y0+6.8:y0+8.8;
      float yb=j==0?y0+3.6:j==1?y0+6.8:j==2?y0+8.8:y0+24.;
      if(hCylY(o,d,c,r,ya,yb,h.t,t,n)){h.t=t;h.id=TERM;h.n=n;z=true;}}}
  return z;}
// Odsłonięta zwrotnica 2-drożna LR4 z podziałem na strefy AABB i zwiniętymi pętlami (mniejszy AST dla FXC/D3D11 i Mali).
#ifdef ZWROTNICA
bool hZwrotnica(vec3 o,vec3 d,vec3 iv,inout Hit h){
  float hwZ=uWB-1.5,yF=uT+1.5,yR=uT+uDC-1.5,yM=.5*(yF+yR),yT=yR-22.,zPb=uB+6.0,zP=uB+8.8,zA=uB+47.,zB=uB+52.;
  float sx=hwZ/118.5,sy=(yR-yF)/307.,sk=min(sx,sy);
  vec2 zp=vec2(0.,yM);float a,b,t;vec3 n;bool z=false;
  if(!wPud(o,iv,vec3(-hwZ,yF,uB),vec3(hwZ,yR,uB+76.),h.t))return false;
  #define ZW(I) {h.t=t;h.id=I;h.n=n;z=true;}
  // Płytka PCB (1 mm luzu wewnątrz 5 mm ścianek akrylowych zlicowanych z podstawą)
  if(hBox(o,iv,vec3(-hwZ+4.5,yF+1.5,zPb),vec3(hwZ-4.5,yR-4.5,zP),h.t,t,n))ZW(ZW_PCB)
  // Strefa 1: szczelina dylatacyjna 6 mm pod PCB (przewody OFC)
  if(wPud(o,iv,vec3(-hwZ,yF,uB),vec3(hwZ,yR,zPb+.5),h.t)){
    for(int k=ZERO;k<6;k++){
      float xk=k<4?(k==0?48.:k==1?16.:k==2?-16.:-48.)*sx:(k==4?-22.:22.);
      float yk=k<4?yF+15.:yT,zk=k<4?uB+3.0:uB+3.2,ya=k<4?uT-.5:yT-36.;
      if(hCyl(o,d,vec2(xk,yk),2.0,zk,zPb+.2,h.t,t,n))ZW(ZW_CAP)
      if(hCylY(o,d,vec2(xk,zk),1.8,ya,yk,h.t,t,n))ZW(ZW_CAP)}}
  // Strefa 2: 4 narożne dystanse i śruby (zwinięte do 1 wywołania hCyl)
  for(int k=ZERO;k<4;k++){vec2 c=vec2((k&1)==0?-hwZ+11.:hwZ-11.,k<2?yF+11.:yR-11.);
    for(int j=ZERO;j<3;j++){
      float r=j==1?4.5:5.4,za=j==0?uB:j==1?zP:zB,zb=j==0?zPb:j==1?zA:zB+4.8;
      if(hCyl(o,d,c,r,za,zb,h.t,t,n))ZW(ZW_MET)}
    if(hKula(o,d,vec3(c,zB+4.8),3.0,h.t,t,n))ZW(ZW_MET)}
  // Strefa 3: symetryczne terminale wejściowe z tyłu podstawy (1 wywołanie hCyl)
  if(wPud(o,iv,vec3(-34.,yT-10.,zP),vec3(34.,yT+10.,uB+76.),h.t)){
    for(int k=ZERO;k<2;k++){vec2 c=vec2(k==0?-22.:22.,yT);
      for(int j=ZERO;j<5;j++){
        float r=j==0?4.2:j==1?7.95:j==2?7.4:j==3?6.0:7.3;
        float za=j==0?zP:j==1?uB+51.:j==2?uB+54.6:j==3?uB+57.8:uB+59.8;
        float zb=j==0?uB+51.:j==1?uB+54.6:j==2?uB+57.8:j==3?uB+59.8:uB+75.;
        if(hCyl(o,d,c,r,za,zb,h.t,t,n))ZW(j==0?ZW_MET:TERM)}}}
  // Strefa 4+5: wszystkie 4 cewki L1..L4 przez 1 wspólne wywołanie hRingZ
  for(int ci=ZERO;ci<4;ci++){
    vec3 ro=ci==1?o.yzx:ci==2?o.xzy:o,rd=ci==1?d.yzx:ci==2?d.xzy:d;
    vec2 c2;float ri,ro2,za,zb;
    if(ci==0){c2=zp+vec2(64.*sx,-76.*sy);ri=10.*sk;ro2=26.*sk;za=zP+1.4;zb=zP+26.4*sk;
      if(hCyl(o,d,c2,27.*sk,zP,zP+1.4,h.t,t,n))ZW(ZW_CAP)}
    else if(ci==1){vec2 p=zp+vec2(66.*sx,44.*sy);float rr=16.5*sk,ww=18.*sk;c2=vec2(p.y,zP+2.0+rr);ri=6.2*sk;ro2=rr;za=p.x-ww*.5;zb=p.x+ww*.5;
      if(hBox(o,iv,vec3(za-1.,p.y-rr*.72,zP),vec3(zb+1.,p.y+rr*.72,zP+3.2),h.t,t,n))ZW(ZW_CAP)}
    else if(ci==2){vec2 p=zp+vec2(-66.*sx,-14.*sy);float rr=15.0*sk,ww=15.*sk;c2=vec2(p.x,zP+1.8+rr);ri=5.5*sk;ro2=rr;za=p.y-ww*.5;zb=p.y+ww*.5;
      if(hBox(o,iv,vec3(p.x-rr*.72,za-1.,zP),vec3(p.x+rr*.72,zb+1.,zP+3.0),h.t,t,n))ZW(ZW_CAP)}
    else{c2=zp+vec2(-68.*sx,94.*sy);ri=4.5*sk;ro2=12.5*sk;za=zP+1.2;zb=zP+15.5*sk;
      if(hCyl(o,d,c2,13.5*sk,zP,zP+1.2,h.t,t,n))ZW(ZW_CAP)}
    if(hRingZ(ro,rd,c2,ri,ro2,za,zb,h.t,t,n)){n=ci==1?n.zxy:ci==2?n.xzy:n;ZW(ZW_COIL)}}
  // Kondensatory C1, C2 (LPF) + C3, C4, Cb (HPF) — jedna pętla 5× zamiast 2 osobnych
  for(int ci=ZERO;ci<5;ci++){
    vec2 pC=zp+(ci==0?vec2(66.*sx,-18.*sy):ci==1?vec2(64.*sx,96.*sy):ci==2?vec2(-64.*sx,-84.*sy):ci==3?vec2(-64.*sx,32.*sy):vec2(-38.*sx,-84.*sy));
    float rC=(ci==0?10.:ci==2?11.:ci==4?4.8:8.5)*sk,lC=(ci==0?20.:ci==2?21.:ci==4?10.:16.)*sk,rl=ci==4?.7:.95;
    for(int j=ZERO;j<2;j++){
      if(hCylY(o,d,vec2(pC.x,zP+1.5+rC),j==0?rC:rl,pC.y-lC-(j==0?0.:4.5*sk),pC.y+lC+(j==0?0.:4.5*sk),h.t,t,n))ZW(j==0?ZW_CAP:ZW_MET)}
    for(int e=ZERO;e<2;e++){
      if(hCyl(o,d,vec2(pC.x,pC.y+(e==0?-1.:1.)*(lC+4.5*sk)),rl,zP,zP+1.5+rC,h.t,t,n))ZW(ZW_MET)}}
  // Strefa 6 (ŚRODEK |x|<36: Cz, Cn, Rz, R1, R2, Rn + piny wyjściowe)
  if(wPud(o,iv,vec3(-36.*sx,yF,zP),vec3(36.*sx,yR-18.,zP+22.),h.t)){
    for(int k=ZERO;k<2;k++){vec2 pB=zp+(k==0?vec2(16.*sx,-78.*sy):vec2(-18.*sx,18.*sy));vec2 hb=(k==0?vec2(13.,7.5):vec2(12.,7.))*sk;
      if(hBox(o,iv,vec3(pB-hb,zP+.5),vec3(pB+hb,zP+(k==0?18.:16.)*sk),h.t,t,n))ZW(ZW_BOX)}
    for(int k=ZERO;k<4;k++){
      vec2 pR=zp+(k==0?vec2(16.*sx,-34.*sy):k==1?vec2(-16.*sx,60.*sy):k==2?vec2(18.*sx,60.*sy):vec2(-18.*sx,96.*sy));
      float hl=(k==3?11.:13.)*sk,hw=(k==3?4.2:4.8)*sk,rh=(k==3?8.2:9.2)*sk;
      if(hBox(o,iv,vec3(pR.x-hl,pR.y-hw,zP+1.8),vec3(pR.x+hl,pR.y+hw,zP+1.8+rh),h.t,t,n))ZW(ZW_RES)
      if(hCylX(o,d,vec2(pR.y,zP+1.8+rh*.5),.82,pR.x-hl-3.5*sk,pR.x+hl+3.5*sk,h.t,t,n))ZW(ZW_MET)
      for(int e=ZERO;e<2;e++){if(hCyl(o,d,vec2(pR.x+(e==0?-1.:1.)*(hl+3.5*sk),pR.y),.82,zP,zP+1.8+rh*.5,h.t,t,n))ZW(ZW_MET)}}}
  if(wPud(o,iv,vec3(-54.*sx,yF+10.,zP),vec3(54.*sx,yF+20.,zP+6.),h.t)){
    for(int k=ZERO;k<4;k++){float xp=(k==0?48.:k==1?16.:k==2?-16.:-48.)*sx;if(hCyl(o,d,vec2(xp,yF+15.),2.6,zP,zP+5.5,h.t,t,n))ZW(ZW_MET)}}
  return z;}
#endif
// ---------- pokój: oś a w prawo wzdłuż ściany za kolumną, b od tej ściany ku widzowi, z w górę
const vec2 GP=vec2(-775.,235.);          // oś talerza gramofonu
bool gP=false;float gPix=.0006;            // pierwsze trafienie z aparatu: tylko wtedy liczymy wypukłość włosa dywanu
#if defined(ODSLUCH) || defined(SALON)
bool hKap(vec3 ro,vec3 rd,vec3 pa,vec3 pb,float r,float tm,out float t,out vec3 n){
  vec3 ba=pb-pa;float ll=length(ba);if(ll<1e-4)return hKula(ro,rd,pa,r,tm,t,n);
  vec3 u=ba/ll;float ts=max(0.,dot(.5*(pa+pb)-ro,rd));vec3 ro2=ro+rd*ts,oa=ro2-pa;
  float ud=dot(u,rd),uo=dot(u,oa);vec3 v=rd-u*ud,w=oa-u*uo;float A=dot(v,v),t0=1e9,r2=r*r;bool hit=false;
  if(A>1e-7){float tc=-dot(w,v)/A;vec3 wp=w+v*tc;float D=r2-dot(wp,wp);
    if(D>=0.){float s=tc-sqrt(D/A),y=uo+s*ud;if(y>=0.&&y<=ll&&ts+s>0.){t0=s;hit=true;}}}
  if(!hit){
    float ba2=dot(oa,rd);vec3 qa=oa-ba2*rd;float da=r2-dot(qa,qa);
    if(da>=0.){float sa=-ba2-sqrt(da);if(ts+sa>0.&&sa<t0){t0=sa;hit=true;}}
    vec3 ob=ro2-pb;float bb2=dot(ob,rd);vec3 qb=ob-bb2*rd;float db=r2-dot(qb,qb);
    if(db>=0.){float sb=-bb2-sqrt(db);if(ts+sb>0.&&sb<t0){t0=sb;hit=true;}}}
  t=ts+t0;if(!hit||t<=0.||t>=tm)return false;
  vec3 p=oa+rd*t0;n=(p-u*clamp(dot(p,u),0.,ll))/r;return true;}
#endif
#ifdef ODSLUCH
// ---------- pokój odsłuchowy: dywan, szafka ze sprzętem i płytami, dyfuzor, panel pochłaniający, figowiec, len
uniform sampler2D tDyw,tWn,tWz;uniform vec4 uLi[150],uKu[10];
const vec3 PA=vec3(-3400.,0.,0.),PB=vec3(3000.,6800.,2750.);
vec3 doP(vec3 p){p-=uStyk;return vec3(dot(p,uPrawo),-dot(p,uWglab),p.z+6.);}   // zero na deskach, wierzch dywanu 9 mm wyżej
vec3 kP(vec3 d){return vec3(dot(d,uPrawo),-dot(d,uWglab),d.z);}
vec3 zP(vec3 d){return d.x*uPrawo-d.y*uWglab+vec3(0,0,d.z);}
const vec2 DS2=vec2(40.,1553.),DR=vec2(.99813,.06105),DH=vec2(700.,1180.);const float KAF=160.;
vec2 dR(vec2 v){return vec2(DR.x*v.x+DR.y*v.y,-DR.y*v.x+DR.x*v.y);}
vec2 dRi(vec2 v){return vec2(DR.x*v.x-DR.y*v.y,DR.y*v.x+DR.x*v.y);}
// frędzle: nitki osnowy wychodzące z krótszych boków
bool fredz(vec2 q){float y=abs(q.y)-DH.y;if(y<0.||y>54.||abs(q.x)>DH.x-3.)return false;float k=floor(q.x/7.),r=h1(vec2(k,sign(q.y)*3.+9.)),r2=h1(vec2(k,41.)),u=y/(38.+15.*r);if(u>1.)return false;
  float x=q.x-(k+.5)*7.-(r2-.5)*9.*u*u-1.1*sin(y*.16+r*6.);return abs(x)<mix(2.5,1.7,u)*(1.-.35*u);}
bool hDyw(vec3 o,vec3 d,float tm,bool cien,out float t,out vec3 n){
  vec3 q=vec3(dR(o.xy-DS2),o.z),r=vec3(dR(d.xy),d.z),iv=1./r;n=vec3(0,0,1);float a,b;vec3 m;
  if(q.z<9.&&all(lessThan(abs(q.xy),DH))){if(r.z>0.)return false;t=.4;return t<tm;}
  if(slab(q,iv,vec3(-DH,0.),vec3(DH,9.),a,b,m)&&a>0.&&a<tm){t=a;n=vec3(dRi(m.xy),m.z);return true;}
  if(cien||r.z>=0.)return false;t=(2.-q.z)/r.z;return t>0.&&t<tm&&fredz(q.xy+r.xy*t);}
float dyfH(vec2 c){float r=h1(c*1.7+vec2(3.,11.));return 24.+20.*floor(r*5.2);}
bool hDyf(vec3 o,vec3 d,vec3 iv,float tm,out float t,out vec3 n){
  float a,b;vec3 m;const vec2 A=vec2(340.,330.);if(!slab(o,iv,vec3(A.x,0.,A.y),vec3(A.x+600.,126.,A.y+1200.),a,b,m)||a>tm)return false;
  a=max(a,0.);vec3 p=o+d*(a+.01);vec2 c=clamp(floor((p.xz-A)/50.),vec2(0.),vec2(11.,23.)),st=sign(d.xz),dt=abs(50.*iv.xz),nx=((c+max(st,0.))*50.+A-o.xz)*iv.xz;t=a;n=m;
  for(int i=ZERO;i<40;i++){float H=dyfH(c);if(o.y+d.y*t<H-.03)return t<tm&&t>0.;
    float e=min(min(nx.x,nx.y),b);if(d.y<0.){float th=(H-o.y)*iv.y;if(th<=e&&th>0.){t=th;n=vec3(0,1,0);return t<tm;}}
    if(e>=b)return false;t=e;
    if(nx.x<nx.y){c.x+=st.x;nx.x+=dt.x;n=vec3(-st.x,0.,0.);}else{c.y+=st.y;nx.y+=dt.y;n=vec3(0.,0.,-st.y);}
    if(c.x<0.||c.y<0.||c.x>11.||c.y>23.)return false;}
  return false;}
// liść: płat powierzchni drugiego stopnia, wygięty wzdłuż nerwu i lekko zwinięty
float prof(float u){return 1.5*pow(u,.62)*pow(1.-u,.40);}
bool hLisc(vec3 o,vec3 d,int i0,int i1,float tm,bool cien,out float t,out vec3 n){t=tm;bool z=false;
  for(int g=i0/5+ZERO;g<i1/5;g++){vec3 gc=o-uKu[g].xyz;float gb=dot(gc,d),gr=dot(gc,gc)-uKu[g].w;if(gb*gb<gr||(gr>0.&&(gb>0.||-gb-sqrt(gb*gb-gr)>t)))continue;   // liście w grupach po pięć: najpierw kula wokół grupy
  for(int i=g*5+ZERO;i<g*5+5;i++){vec4 C=uLi[i*3];vec4 A=uLi[i*3+1];vec3 w=o-C.xyz,m=w-A.xyz*C.w*.5;float B=dot(m,d),c=dot(m,m)-C.w*C.w*.46;if(B*B<c||(c>0.&&B>0.))continue;
    vec4 N=uLi[i*3+2];vec3 Y=cross(N.xyz,A.xyz);vec3 p=vec3(dot(w,A.xyz),dot(w,Y),dot(w,N.xyz)),r=vec3(dot(d,A.xyz),dot(d,Y),dot(d,N.xyz));
    float K=N.w/C.w,Q=.22/A.w,a=K*r.x*r.x-Q*r.y*r.y,b=.5*r.z+K*p.x*r.x-Q*p.y*r.y,e=p.z+K*p.x*p.x-Q*p.y*p.y,D=b*b-a*e;if(D<0.)continue;
    float q=-(b+(b<0.?-1.:1.)*sqrt(D)),t1=q/(abs(a)<1e-9?1e-9:a),t2=e/(abs(q)<1e-9?1e-9:q);if(t1>t2){float x=t1;t1=t2;t2=x;}
    for(int k=ZERO;k<2;k++){float s=k==0?t1:t2;if(s<=.5||s>=t)continue;vec2 v=p.xy+r.xy*s;float u=v.x/C.w;if(u<=-.17||u>=1.||abs(v.y)>(u<.012?1.2+.0075*C.w:A.w*prof(u)*(1.+.05*sin(u*23.+float(i)))))continue;
      t=s;z=true;n=normalize(2.*K*v.x*A.xyz-2.*Q*v.y*Y+N.xyz);if(dot(n,d)>0.)n=-n;if(cien)return true;break;}}}
  return z;}
float fal(float x,float z){return 150.+(30.+6.*sin(z/700.+x/90.))*sin(x/30.+.9*sin(x/103.))+9.*sin(x/12.5+1.);}
bool hZas(vec3 o,vec3 d,vec3 iv,float tm,out float t,out vec3 n){float a,b;vec3 m;if(!slab(o,iv,vec3(1480.,100.,12.),vec3(2650.,200.,2620.),a,b,m)||a>tm)return false;
  a=max(a,0.);float s=min((b-a)/26.,14.),f0=0.,f=0.;t=a+.5;for(int i=ZERO;i<48;i++){vec3 p=o+d*t;if(t>b)return false;f=p.y-fal(p.x,p.z);if(i==0)f0=f;if(f*f0<0.){t-=s*abs(f)/(abs(f)+abs(f0));p=o+d*t;n=normalize(vec3(-(fal(p.x+.5,p.z)-fal(p.x-.5,p.z)),1.,0.));if(dot(n,d)>0.)n=-n;return t<tm&&t>.6;}f0=f;t+=s;}return false;}
bool hPud(vec3 o,vec3 d,vec3 c,vec3 w,float k,float tm,out float t,out vec3 n){ // pudełko obrócone o kąt k
  float e=cos(k),s=sin(k);o-=c;o.xy=vec2(e*o.x+s*o.y,-s*o.x+e*o.y);d.xy=vec2(e*d.x+s*d.y,-s*d.x+e*d.y);bool z=hBox(o,1./d,-w,w,tm,t,n);n.xy=vec2(e*n.x-s*n.y,s*n.x+e*n.y);return z;}
bool hWal(vec3 o,vec3 d,vec3 pa,vec3 pb,float r,float tm,out float t,out vec3 n){ // walec o dowolnej osi (przesunięcie początku promienia dla precyzji float32)
  vec3 ba=pb-pa;float ll=length(ba);if(ll<1e-4)return false;
  vec3 u=ba/ll,mid=.5*(pa+pb);float ts=max(0.,dot(mid-o,d));vec3 o2=o+d*ts,oa=o2-pa;
  float ud=dot(u,d),uo=dot(u,oa);vec3 v=d-u*ud,w=oa-u*uo;float A=dot(v,v);t=1e9;bool j=false;
  if(A>1e-7){float tc=-dot(w,v)/A;vec3 wp=w+v*tc;float D=r*r-dot(wp,wp);
    if(D>=0.){float s=tc-sqrt(D/A),y=uo+s*ud;if(y>=0.&&y<=ll&&ts+s>0.){t=ts+s;n=(oa+d*s-u*y)/r;j=true;}}}
  if(abs(ud)>1e-6){float y0=ud>0.?0.:ll,s=(y0-uo)/ud;if(ts+s>0.&&ts+s<t){vec3 p=oa+d*s-u*y0;if(dot(p,p)<=r*r){t=ts+s;n=ud>0.?-u:u;j=true;}}}
  return j&&t>0.&&t<tm;}
const int TALERZ=30,PLYTA=31,CHROM=32,WKL=33,CZARNY=34,STOJAK=35;
const vec3 PV=vec3(-560.,104.,675.);const vec2 RU=vec2(-.3700,.9290),RP=vec2(-.9290,-.3700);      // oś ramienia i kierunek ku osi talerza
vec3 ram(float u,float v,float w){return PV+vec3(RU*u+RP*v,w);}
bool gramofon(vec3 o,vec3 d,vec3 iv,bool cien,inout Hit h){float t,a,b;vec3 n;bool z=false;
  #define G(I) {h.t=t;h.id=I;h.n=n;z=true;if(cien)return true;}
  if(hBox(o,iv,vec3(-975.,60.,575.),vec3(-525.,410.,620.),h.t,t,n))G(GRAM)
  if(hBox(o,iv,vec3(-973.5,61.5,620.),vec3(-526.5,408.5,625.),h.t,t,n))G(CZARNY)
  for(int k=ZERO;k<4;k++){vec2 c=vec2((k&1)==0?-938.:-562.,k<2?97.:373.);for(int j=ZERO;j<2;j++)if(hCyl(o,d,c,j==0?25.:21.,j==0?565.:560.,j==0?575.:565.,h.t,t,n))G(j==0?CHROM:CZARNY)}
  for(int j=ZERO;j<9;j++){
    vec2 c=j<4?GP:j==4?vec2(-952.,386.):j==5?vec2(-928.,386.):j==6?vec2(-899.,381.):vec2(-947.,92.);
    float r=j==0?90.:j==1?154.:j==2?150.5:j==3?3.6:j<6?8.5:j==6?10.:j==7?19.:9.;
    float za=j==0?625.:j==1?630.:j==2?645.:j==3?648.:j==8?631.:625.;
    float zb=j==0?630.:j==1?645.:j==2?648.:j==3?659.:j<6?630.:j==6?643.:j==7?631.:636.;
    int id=j==0||j==6?CZARNY:j==1||j>=7?TALERZ:j==2?PLYTA:CHROM;
    if(hCyl(o,d,c,r,za,zb,h.t,t,n))G(id)}
  if(hKula(o,d,vec3(GP,659.),3.6,h.t,t,n))G(CHROM)
  // ramię z łożyskiem, przeciwwagą i główką (zwinięte pętle = mniejszy AST dla FXC/D3D11)
  if(wPud(o,iv,vec3(-690.,50.,625.),vec3(-526.,400.,700.),h.t)){
    for(int j=ZERO;j<5;j++){
      vec2 c=j<3?PV.xy:j==3?vec2(-541.,262.):vec2(-541.,150.);
      float r=j==0?33.:j==1?25.:j==2?12.5:j==3?5.:7.;
      float za=j==1?629.:j==2?634.:625.,zb=j==0?629.:j==1?634.:j==4?640.:664.;
      if(hCyl(o,d,c,r,za,zb,h.t,t,n))G(j==0?CZARNY:CHROM)}
    for(int j=ZERO;j<4;j++){
      vec3 cp=j==0?PV:j==1?ram(238.,2.,-7.2):j==2?ram(240.,2.6,-14.8):vec3(-541.,262.,669.);
      vec3 wp=j==0?vec3(11.,15.,10.5):j==1?vec3(9.5,21.,1.5):j==2?vec3(8.,11.5,5.8):vec3(8.,4.,5.);
      float kp=j==0?atan(RP.y,RP.x):j==3?0.:atan(RP.y,RP.x)+.26;
      if(hPud(o,d,cp,wp,kp,h.t,t,n))G(j==2?WKL:CZARNY)}
    for(int j=ZERO;j<5;j++){
      vec3 pa=j==0?ram(0.,-19.,0.):j==1?ram(207.,-4.65,-5.59):j==2?ram(-20.,0.,0.):j==3?ram(-28.5,0.,0.):ram(0.,0.,0.);
      vec3 pb=j==0?ram(0.,19.,0.):j==1?ram(219.,-4.0,-5.91):j==2?ram(-27.,0.,0.):j==3?ram(-36.,0.,0.):ram(-32.,0.,0.);
      float r=j==0?6.5:j==1?6.6:j==2?14.5:j==3?(PV.x<0.?17.5:0.):5.;
      if(hWal(o,d,pa,pb,r,h.t,t,n))G(j==2?TALERZ:CHROM)}
    for(int k=ZERO;k<12;k++){float u=k==0?0.:60.+17.*float(k-1),w=k==0?60.:u+17.;   // rurka wygięta w łagodne S (10 odcinków), uchwyt główki, dźwignia
      vec3 pa=k<10?ram(u,-15.*smoothstep(62.,150.,u)+11.*smoothstep(158.,216.,u),-.027*u):k==10?ram(247.,-6.,-7.):vec3(-541.,150.,640.);
      vec3 pb=k<10?ram(min(w,212.),-15.*smoothstep(62.,150.,w)+11.*smoothstep(158.,216.,w),-.027*w):k==10?ram(252.,-24.,-1.):vec3(-534.,188.,654.);
      if(hKap(o,d,pa,pb,k<10?4.2:k==10?1.5:2.,h.t,t,n))G(CHROM)}
    if(hKula(o,d,vec3(-534.,188.,654.),4.2,h.t,t,n))G(CZARNY)}
  return z;}
// donica toczona na kole: ścianka 9 mm, zaokrąglony brzeg, ziemia w środku
float trap(vec2 p,float a,float b,float h){vec2 k1=vec2(b,h),k2=vec2(b-a,2.*h),ca=vec2(p.x-min(p.x,p.y<0.?a:b),abs(p.y)-h),cb=p-k1+k2*clamp(dot(k1-p,k2)/dot(k2,k2),0.,1.);return(cb.x<0.&&ca.y<0.?-1.:1.)*sqrt(min(dot(ca,ca),dot(cb,cb)));}
float grud(vec2 p){return 16.*(textureLod(tPos,p/230.+.13,1.).b-.5)+9.*(textureLod(tPos,p/70.+.4,2.).b-.5);}
float sdDon(vec3 p){float r=length(p.xy),u=p.z-122.;float a=trap(vec2(r,u),92.,144.,110.)-12.,b=trap(vec2(r,u-16.),86.,140.,113.)-5.,k=max(5.-abs(a+b),0.);return max(a,-b)+k*k/20.;}
bool hDon(vec3 o,vec3 d,vec3 iv,float tm,out float t,out vec3 n,out bool zi){float a,b;vec3 m;zi=false;o-=vec3(1130.,400.,118.);if(!slab(o,iv,vec3(-158.,-158.,0.),vec3(158.,158.,246.),a,b,m)||a>tm)return false;t=max(a,0.)+.01;
  for(int i=ZERO;i<56;i++){vec3 p=o+d*t;float r=length(p.xy),s=sdDon(p),g=r<127.&&p.z>150.?(p.z-204.-grud(p.xy))*.6:1e3;float e=min(s,g);if(e<.06){zi=g<s;break;}t+=e;if(t>b||t>tm)return false;if(i==55)return false;}
  if(t<.5)return false;vec3 p=o+d*t;const vec2 e=vec2(.25,0.);
  vec3 g=vec3(0.);for(int i=ZERO;i<6;i++){vec3 k=i<2?vec3(1,0,0):i<4?vec3(0,1,0):vec3(0,0,1);float s=(i&1)==0?1.:-1.;if(zi){if(i<4)g+=k*(s*grud(p.xy+k.xy*(s*1.5)));}else g+=k*(s*sdDon(p+k*(s*e.x)));}
  n=normalize(zi?vec3(-g.xy/3.,1.):g);return t<tm;}
const vec3 SA=vec3(-1900.,40.,60.),SB=vec3(-330.,440.,468.),GO=vec3(-75.,0.,92.);
vec2 wneka(float x){return x<-1380.?vec2(-1875.,-1392.):x<-871.?vec2(-1367.,-884.):vec2(-859.,-355.);}
#define TR(I) {h.t=t;h.id=I;h.n=n;z=true;if(cien)return true;}
bool pokoj(vec3 ro,vec3 rd,bool cien,inout Hit h){
  vec3 o=doP(ro),d=kP(rd);d+=vec3(equal(d,vec3(0.)))*1e-7;vec3 iv=1./d;float a,b,t;vec3 n;bool z=false;
  if(!cien){vec3 p=(PA-o)*iv,q=(PB-o)*iv,mx=max(p,q);t=min(min(mx.x,mx.y),mx.z);
    if(t>0.&&t<h.t){n=-sign(d)*(t==mx.y?vec3(0,1,0):t==mx.x?vec3(1,0,0):vec3(0,0,1));h.t=t;h.id=POKOJ;h.n=n;z=true;}}
  if(hDyw(o,d,h.t,cien,t,n))TR(DYWAN)
  if(wPud(o,iv,vec3(-1900.,30.,0.),vec3(-330.,445.,1050.),h.t)){
    // szafka z otwartymi wnękami
    if(slab(o,iv,SA,SB,a,b,n)&&a<h.t){bool w=a<=0.;vec3 p=o+d*max(a,0.);vec2 X=wneka(p.x);
      if(!w&&!(n.y>.5&&p.x>X.x&&p.x<X.y&&p.z>82.&&p.z<440.)){t=a;TR(KOMODA)}
      else{
        if(X.x>-870.){
          if(hBox(o,iv,vec3(-822.,90.,94.),vec3(-392.,408.,234.),h.t,t,n))TR(WZM)
          if(hBox(o,iv,vec3(X.x,60.,262.),vec3(X.y,432.,278.),h.t,t,n))TR(KOMODA)
          if(hBox(o,iv,vec3(-822.,130.,286.),vec3(-392.,400.,342.),h.t,t,n))TR(WZM)
          for(int k=ZERO;k<2;k++)if(hCyl(o.xzy,d.xzy,vec2(k==0?-759.:-455.,172.),22.,408.,430.,h.t,t,n)){n=n.xzy;TR(GALKA)}
        }else if(hBox(o,iv,vec3(X.x+2.,95.,82.),vec3(X.y-3.,416.,398.),h.t,t,n))TR(PLYTY)
        vec3 e=(mix(vec3(X.x,60.,82.),vec3(X.y,440.,440.),step(0.,d))-o)*iv;t=min(e.x,min(e.y,e.z));
        if(t<h.t&&t>0.&&!(t==e.y&&d.y>0.)){n=-sign(d)*(t==e.x?vec3(1,0,0):t==e.y?vec3(0,1,0):vec3(0,0,1));TR(KOMODA)}}}
    for(int k=ZERO;k<4;k++)if(hCyl(o,d,vec2((k&1)==0?-1830.:-400.,k<2?90.:390.),15.,0.,60.,h.t,t,n))TR(COKOL)
    if(wPud(o,iv,vec3(-910.,50.,468.),vec3(-440.,420.,612.),h.t)){if(!cien){if(gramofon(o+GO,d,iv,false,h))z=true;}else if(hBox(o,iv,vec3(-900.,60.,483.),vec3(-450.,410.,533.),h.t,t,n))TR(GRAM)}
    if(hBox(o,iv,vec3(-1262.,44.,468.),vec3(-950.,50.,780.),h.t,t,n))TR(STOLIK)
    if(wPud(o,iv,vec3(-1270.,90.,468.),vec3(-950.,380.,560.),h.t)){ // książki
      for(int k=ZERO;k<3;k++)if(hPud(o,d,k==0?vec3(-1105.,232.,483.):k==1?vec3(-1112.,236.,509.):vec3(-1100.,230.,533.),k==0?vec3(132.,96.,15.):k==1?vec3(118.,86.,11.):vec3(104.,74.,13.),k==0?.05:k==1?-.12:.16,h.t,t,n))TR(KSIAZ)}
    if(wPud(o,iv,vec3(-1700.,60.,468.),vec3(-1230.,440.,1050.),h.t)){
      vec3 sk=vec3(1.,1.,.72);float L=length(d*sk);if(hKula(o*sk,d*sk/L,vec3(-1450.,235.,(468.+112.)*.72),88.,h.t*L,t,n)){t/=L;n=normalize(n*sk);if(o.z+d.z*t>469.)TR(WAZON)}
      if(hCyl(o,d,vec2(-1450.,235.),30.,670.,722.,h.t,t,n))TR(WAZON)
      for(int k=ZERO;k<3;k++)if(hKap(o,d,vec3(-1450.,235.,700.),vec3(-1450.+float(k-1)*120.,235.+float(k&1)*70.,960.+float(k&1)*60.),2.6,h.t,t,n))TR(PIEN)
      if(!cien&&hLisc(o,d,30,50,h.t,false,t,n))TR(LISC)}}
  if(wPud(o,iv,vec3(760.,50.,0.),vec3(1500.,760.,1700.),h.t)){const vec2 c=vec2(1130.,400.);   // figowiec w donicy
    if(!cien){bool zi;if(hDon(o,d,iv,h.t,t,n,zi)){if(zi)TR(PIEN)else TR(DONICA)}}else if(hCyl(o,d,c,140.,118.,340.,h.t,t,n))TR(DONICA)
    if(wPud(o,iv,vec3(960.,230.,0.),vec3(1300.,570.,236.),h.t)){    // dębowy stojak
      for(int k=ZERO;k<4;k++){vec2 e=vec2((k&1)==0?-1.:1.,k<2?-1.:1.)*113.;if(hKap(o,d,vec3(c+e,6.),vec3(c+e,224.),11.5,h.t,t,n))TR(STOJAK)}
      for(int k=ZERO;k<2;k++)if(hPud(o,d,vec3(c,106.),k==0?vec3(152.,10.,11.):vec3(10.,152.,11.),.7853982,h.t,t,n))TR(STOJAK)}
    for(int k=ZERO;k<2;k++)if(hKap(o,d,k==0?vec3(c,290.):vec3(1118.,392.,820.),k==0?vec3(1118.,392.,820.):vec3(1142.,380.,1460.),k==0?11.:8.,h.t,t,n))TR(PIEN)
    if(!cien&&hLisc(o,d,0,30,h.t,false,t,n))TR(LISC)}
  if(!cien){if(hDyf(o,d,iv,h.t,t,n))TR(DYF)}else if(hBox(o,iv,vec3(340.,0.,330.),vec3(940.,105.,1530.),h.t,t,n))TR(DYF)
  if(hBox(o,iv,vec3(-1750.,0.,900.),vec3(-450.,56.,1650.),h.t,t,n))TR(PANEL)
  if(!cien){if(hZas(o,d,iv,h.t,t,n))TR(ZASL)}else if(hBox(o,iv,vec3(1480.,125.,12.),vec3(2650.,185.,2620.),h.t,t,n))TR(ZASL)
  if(hBox(o,iv,vec3(PA.x,0.,0.),vec3(PB.x,15.,92.),h.t,t,n))TR(POKOJ)
  if(z){h.n=zP(h.n);h.p=ro+rd*h.t;}
  return z;}

#elif defined(SALON)
const vec3 PA=vec3(-3400.,0.,0.),PB=vec3(3000.,6800.,2750.);
vec3 doP(vec3 p){p-=uStyk;return vec3(dot(p,uPrawo),-dot(p,uWglab),p.z);}
vec3 kP(vec3 d){return vec3(dot(d,uPrawo),-dot(d,uWglab),d.z);}
vec3 zP(vec3 d){return d.x*uPrawo-d.y*uWglab+vec3(0,0,d.z);}
bool pokoj(vec3 ro,vec3 rd,bool cien,inout Hit h){
  vec3 o=doP(ro),d=kP(rd);d+=vec3(equal(d,vec3(0.)))*1e-7;vec3 iv=1./d;float a,b,t;vec3 n;bool z=false;
  if(wPud(o,iv,vec3(-2100.,20.,0.),vec3(-430.,450.,960.),h.t)){
    if(hBox(o,iv,vec3(-2100.,30.,120.),vec3(-430.,440.,560.),h.t,t,n)){h.t=t;h.id=KOMODA;h.n=n;z=true;if(cien)return true;}
    if(hBox(o,iv,vec3(-2040.,60.,0.),vec3(-490.,400.,120.),h.t,t,n)){h.t=t;h.id=COKOL;h.n=n;z=true;if(cien)return true;}
    if(wPud(o,iv,vec3(-980.,55.,560.),vec3(-520.,415.,690.),h.t)){         // gramofon
      if(hBox(o,iv,vec3(-975.,60.,574.),vec3(-525.,410.,626.),h.t,t,n)){h.t=t;h.id=GRAM;h.n=n;z=true;if(cien)return true;}
      for(int k=ZERO;k<4;k++)if(hCyl(o,d,vec2((k&1)==0?-940.:-560.,k<2?95.:375.),22.,560.,574.,h.t,t,n)){h.t=t;h.id=GRAM;h.n=n;z=true;if(cien)return true;}
      for(int j=ZERO;j<3;j++){vec2 cp=j<2?GP:vec2(-575.,125.);float r=j==0?152.:j==1?150.:24.,zb=j==0?644.:j==1?647.5:668.;if(hCyl(o,d,cp,r,j==1?644.:626.,zb,h.t,t,n)){h.t=t;h.id=GRAM;h.n=n;z=true;if(cien)return true;}}
      if(!cien&&hKap(o,d,vec3(-560.,88.,672.),vec3(-668.,312.,658.),5.5,h.t,t,n)){h.t=t;h.id=GRAM;h.n=n;z=true;}
      if(!cien&&hKap(o,d,vec3(-560.,88.,672.),vec3(-552.,71.,672.),11.,h.t,t,n)){h.t=t;h.id=GRAM;h.n=n;z=true;}}
    if(hBox(o,iv,vec3(-1985.,32.,560.),vec3(-1670.,74.,875.),h.t,t,n)){h.t=t;h.id=PLYTY;h.n=n;z=true;if(cien)return true;}
    vec3 sk=vec3(1.,1.,.8);if(hKula(o*sk,d*sk/length(d*sk),vec3(-1240.,235.,556.),108.,h.t*length(d*sk),t,n)){t/=length(d*sk);h.t=t;h.id=WAZON;h.n=normalize(n*sk);z=true;if(cien)return true;}
    if(hCyl(o,d,vec2(-1240.,235.),34.,800.,900.,h.t,t,n)){h.t=t;h.id=WAZON;h.n=n;z=true;if(cien)return true;}}
  if(wPud(o,iv,vec3(-1570.,1970.,0.),vec3(-870.,2670.,560.),h.t)){vec2 c=vec2(-1220.,2320.);
    for(int j=ZERO;j<3;j++){float r=j==0?345.:j==1?28.:190.,za=j==0?322.:j==1?14.:0.,zb=j==0?344.:j==1?322.:14.;if(hCyl(o,d,c,r,za,zb,h.t,t,n)){h.t=t;h.id=STOLIK;h.n=n;z=true;if(cien)return true;}}
    if(hKula(o,d,vec3(-1130.,2270.,424.),80.,h.t,t,n)){h.t=t;h.id=MISA;h.n=n;z=true;if(cien)return true;}
    if(hKula(o,d,vec3(-1310.,2400.,396.),52.,h.t,t,n)){h.t=t;h.id=WAZON;h.n=n;z=true;if(cien)return true;}}
  if(!cien){vec3 p=(PA-o)*iv,q=(PB-o)*iv,mx=max(p,q);t=min(min(mx.x,mx.y),mx.z);
    if(t>0.&&t<h.t){n=-sign(d)*(t==mx.y?vec3(0,1,0):t==mx.x?vec3(1,0,0):vec3(0,0,1));
      if(n.y>.5){vec3 r=o+d*t;                          // lamele: listwy 38 mm, szczeliny 22 mm, wysunięcie 22 mm
        if(r.x>430.){float s=(22.-o.y)*iv.y,u=o.x+d.x*s-430.,m=mod(u,60.);if(m<38.)t=s;else{float k=m+d.x*(t-s);if(k<38.){t=s+(38.-m)*iv.x;n=vec3(1,0,0);}else if(k>60.){t=s+(60.-m)*iv.x;n=vec3(-1,0,0);}}}}
      h.t=t;h.id=POKOJ;h.n=n;z=true;}}
  if(z){h.n=zP(h.n);h.p=ro+rd*h.t;}
  return z;}
#else
bool pokoj(vec3 ro,vec3 rd,bool cien,inout Hit h){return false;}
#endif
// Sama kolumna. Wynik: 0 = szukaj dalej w otoczeniu, 1 = trafienie rozstrzygnięte, 2 = promień z wnętrza głośnika lub tunelu w nic nie trafił.
int kolumna(vec3 ro,vec3 rd,float tm,bool cien,inout Hit h){
  float t=tm;vec3 n=vec3(0.,0.,1.);
  vec3 o=toL(ro),d=dL(rd);d+=vec3(equal(d,vec3(0.)))*1e-7;vec3 iv=1./d;float a,b;
  vec3 g0=vec3(-uWB,0.,ZF),g1=vec3(uWB,uT+uDC,uHB);if(uGr)g0.y=uGa.y;
#ifndef ZWROTNICA
  g1.y=uT+uDC+28.;
#endif
  bool wyj=false;                          // promień wyszedł z głośnika, więc deska i skrzynka go nie zasłaniają
  if(wPud(o,iv,g0,g1,h.t)){
    // start z wnętrza głośnika lub tunelu (jedno miejsce wywołania wWoof, wAmt i wPort zmniejsza AST dla FXC/D3D11)
    bool inW=!cien&&uCav&&o.y>0.&&o.y<33.&&wNs(o.xz);
    bool inA=!cien&&!inW&&uCav&&o.y>0.&&o.y<8.&&wA(o.xz);
    bool inP=!cien&&!inW&&!inA&&o.z>uZ0&&o.z<uZ0+211.&&length(o.xy-vec2(0.,uYt))<50.5&&o.y>uT;
    bool doW=inW,doA=inA,doP=inP;float tW=0.,tA=0.,tP=0.;vec3 nW=vec3(0.,-1.,0.),nA=vec3(0.,-1.,0.),nP=vec3(0.,0.,-1.);
    if(cien&&uCav&&o.y>0.&&o.y<33.&&(wNs(o.xz)||(o.y<8.&&wA(o.xz)))){
      if(d.y<-1e-4){float tr=-o.y/d.y;if(tr>0.&&tr<tm){vec2 q=(o+d*tr).xz;if(wNs(o.xz)?!wNs(q):!wA(q)){h.t=tr;h.id=FRONT;h.n=nW;return 1;}}}
      wyj=true;}
    if(!wyj&&!inW&&!inA&&!inP&&hBox(o,iv,vec3(-uWB,0.,0.),vec3(uWB,uT,uHB),h.t,t,n)){
      vec3 p=o+d*t;
      if(!cien&&uCav&&n.y<-.5&&wNs(p.xz)){doW=true;tW=t;nW=n;}
      else if(!cien&&uCav&&n.y<-.5&&wA(p.xz)){doA=true;tA=t;nA=n;}
      else{h.t=t;h.id=FRONT;h.n=n;if(cien)return 1;}}
    if(doW){
      if(wWoof(o,d,tW,t,n)==1){if(inW){if(t<tm){h.t=t;h.id=NISKI;h.n=n;h.p=o+d*t;return 1;}return 2;}h.t=t;h.id=NISKI;h.n=n;}
      else if(inW)wyj=true;
      else{h.t=tW;h.id=FRONT;h.n=nW;}}
    if(doA){
      if(wAmt(o,d,inA,t,n)==1){if(inA){if(t<tm){h.t=t;h.id=AMT;h.n=n;h.p=o+d*t;return 1;}return 2;}h.t=t;h.id=AMT;h.n=n;}
      else if(!inA){h.t=tA;h.id=FRONT;h.n=nA;}}
    if(!inP&&h.id!=NISKI&&!wyj){
      if(hCab(o,d,iv,h.t,t,n)){
        if(!cien&&n.z<-.5&&length((o+d*t).xy-vec2(0.,uYt))<52.){doP=true;tP=t;nP=n;}
        else{h.t=t;h.id=SKRZ;h.n=n;if(cien)return 1;}}
      if(hBox(o,iv,vec3(-uWB,uT,0.),vec3(uWB,uT+uDC,uB),h.t,t,n)){h.t=t;h.id=BAZA;h.n=n;if(cien)return 1;}}
    if(doP&&(inP||tP<h.t)){
      if(wPort(o,d,tP,t,n)==1){if(inP){if(t<tm){h.t=t;h.id=TUNEL;h.n=n;h.p=o+d*t;return 1;}return 2;}if(t<h.t){h.t=t;h.id=TUNEL;h.n=n;}}
      else if(!inP){h.t=tP;h.id=SKRZ;h.n=nP;}}
    if(uGr){if(cien){if(hBox(o,iv,uGa,uGb,h.t,t,n)){h.t=t;h.id=MASK;h.n=n;return 1;}}else if(hGr(o,d,iv,h.t,t,n)){h.t=t;h.id=MASK;h.n=n;}}
#ifdef ZWROTNICA
    if(!cien)hZwrotnica(o,d,iv,h);
#else
    if(!cien)hTylTerm(o,d,iv,h);
#endif
    if(uNo==0&&wPud(o,iv,vec3(-uWB+15.,10.,ZF),vec3(uWB-15.,uT+uDC-10.,0.),h.t))for(int k=ZERO;k<4;k++){
      vec2 c=vec2((k&1)==0?25.-uWB:uWB-25.,k<2?25.:uT+uDC-25.);
      if(hCyl(o,d,c,10.,ZF,0.,h.t,t,n)){h.t=t;h.id=STOP;h.n=n;if(cien)return 1;}}
    h.p=o+d*h.t;}
  if(uNo>0&&!cien&&wPud(o,iv,vec3(-uWB,-12.,ZF),vec3(uWB,uT+uDC,0.),h.t)&&nozki(o,d,h))h.p=o+d*h.t;
  return 0;}
// Wszystko poza kolumną: pokój albo podłoga i ściana studia
bool otoczenie(vec3 ro,vec3 rd,bool cien,inout Hit h){
#if defined(ODSLUCH) || defined(SALON)
  {Hit k=h;if(pokoj(ro,rd,cien,k))h=k;return h.id>0;}
#else
  float t;if(rd.z<0.){t=(ZF-ro.z)/rd.z;vec3 p=ro+rd*t-uStyk;if(t>0.&&t<h.t&&abs(dot(p,uPrawo))<6000.&&-dot(p,uWglab)<9000.){h.t=t;h.id=PODL;h.n=vec3(0,0,1);h.p=ro+rd*t;if(cien)return true;}}
  float g=dot(rd,uWglab);
  if(g>1e-4){float e=dot(uStyk-ro,uWglab);t=e/g;float z=ro.z+rd.z*t-ZF;
    float s=0.;if(!cien&&uTlo==1&&z<900.)for(int i=ZERO;i<9;i++){float zz=ro.z+rd.z*t-ZF;s=mix(s,falda(max(zz,0.)),.65);t=(e-s)/g;}
    vec3 p=ro+rd*t;z=p.z-ZF;
    if(t>0.&&t<h.t&&z>0.&&z<3200.&&abs(dot(p-uStyk,uPrawo))<4500.){float q=falda(z),dq=q*-2.*(z-55.)/5625.;
      h.t=t;h.id=SCIANA;h.n=normalize(-uWglab-vec3(0,0,dq));h.p=p;}}
  return h.id>0;
#endif
}
bool scena(vec3 ro,vec3 rd,float tm,bool cien,out Hit h){
  h.t=tm;h.id=0;h.p=vec3(0.);h.n=vec3(0.,0.,1.);int k=kolumna(ro,rd,tm,cien,h);if(k>0)return k==1;
  return otoczenie(ro,rd,cien,h);}
// Na ODSLUCH wywołujemy wspólną scena(...,true,z) (unika zawieszenia kompilatora Metal na osobnym scenaCien z pokoj());
// w pozostałych wariantach lekkie scenaCien() bez raymarchingu przyspiesza FXC/D3D11 (Opera/Chrome) i Mali (Android).
// W krokach (KROK) cień kolumny liczy zawsze kolCien(); o zwrotnicy i pokoju odsłuchowym decydują wtedy zmienne, bo program jest jeden dla wszystkich wnętrz.
#ifdef KROK
uniform bool uOds;
#define TERMTYL (uZw==0)
#define PELNYCIEN (!uOds)
#else
#ifdef ZWROTNICA
#define TERMTYL false
#else
#define TERMTYL true
#endif
#define PELNYCIEN true
#endif
#if defined(ODSLUCH) && !defined(KROK)
bool scenaCien(vec3 ro,vec3 rd,float tm){Hit z=Hit(tm,0,vec3(0.),vec3(0.,0.,1.));return scena(ro,rd,tm,true,z);}
#else
bool kolCien(vec3 ro,vec3 rd,float tm){
  vec3 o=toL(ro),d=dL(rd);d+=vec3(equal(d,vec3(0.)))*1e-7;vec3 iv=1./d;float a,b,t;vec3 n;
  vec3 g0=vec3(-uWB,0.,ZF),g1=vec3(uWB,uT+uDC,uHB);if(uGr)g0.y=uGa.y;
  if(TERMTYL)g1.y=uT+uDC+28.;
  if(wPud(o,iv,g0,g1,tm)){
    bool wyj=false;
    if(uCav&&o.y>0.&&o.y<33.&&(wNs(o.xz)||(o.y<8.&&wA(o.xz)))){
      if(d.y<-1e-4){float tr=-o.y/d.y;if(tr>0.&&tr<tm){vec2 q=(o+d*tr).xz;if(wNs(o.xz)?!wNs(q):!wA(q))return true;}}
      wyj=true;}
    if(!wyj&&o.z>uZ0&&o.z<uZ0+211.&&length(o.xy-vec2(0.,uYt))<50.5&&o.y>uT){
      if(d.z<-1e-4){float tr=(uZ0-o.z)/d.z;if(tr>0.&&tr<tm&&length((o+d*tr).xy-vec2(0.,uYt))>50.5)return true;}
      wyj=true;}
    if(!wyj){
      if(hBox(o,iv,vec3(-uWB,0.,0.),vec3(uWB,uT,uHB),tm,t,n))return true;
      if(hCab(o,d,iv,tm,t,n))return true;
      if(hBox(o,iv,vec3(-uWB,uT,0.),vec3(uWB,uT+uDC,uB),tm,t,n))return true;}
    if(uGr&&hBox(o,iv,uGa,uGb,tm,t,n))return true;
    if(TERMTYL&&PELNYCIEN){float yB=uT+uDC,zC=uZ0+38.,hwP=min(55.,uWk-12.);
      if(hBox(o,iv,vec3(-hwP,yB-.2,zC-18.),vec3(hwP,yB+2.2,zC+18.),tm,t,n))return true;
      for(int k=ZERO;k<2;k++)if(hCylY(o,d,vec2(k==0?-22.:22.,zC),7.5,yB+2.2,yB+26.2,tm,t,n))return true;}
    if(uNo==0&&wPud(o,iv,vec3(-uWB+15.,10.,ZF),vec3(uWB-15.,uT+uDC-10.,0.),tm))for(int k=ZERO;k<4;k++){
      vec2 c=vec2((k&1)==0?25.-uWB:uWB-25.,k<2?25.:uT+uDC-25.);
      if(hCyl(o,d,c,10.,ZF,0.,tm,t,n))return true;}}
  if(uNo>0&&PELNYCIEN&&wPud(o,iv,vec3(-uWB,-12.,ZF),vec3(uWB,uT+uDC,0.),tm)){
    float D=uT+uDC,rn=(uNo==1?26.5:uNo==2?12.:8.)*nR();
    for(int i=ZERO;i<4;i++){vec2 c=nC(vec2((i&1)==0?-1.:1.,i<2?0.:D));if(hCyl(o,d,c,rn,ZF,0.,tm,t,n))return true;}}
  return false;}
bool otCien(vec3 ro,vec3 rd,float tm){
#if defined(SALON) || defined(ODSLUCH)
  {Hit k=Hit(tm,0,vec3(0.),vec3(0.,0.,1.));return pokoj(ro,rd,true,k);}
#else
  float t;if(rd.z<0.){t=(ZF-ro.z)/rd.z;vec3 p=ro+rd*t-uStyk;if(t>0.&&t<tm&&abs(dot(p,uPrawo))<6000.&&-dot(p,uWglab)<9000.)return true;}
  float g=dot(rd,uWglab);if(g>1e-4){t=dot(uStyk-ro,uWglab)/g;vec3 p=ro+rd*t;float z=p.z-ZF;if(t>0.&&t<tm&&z>0.&&z<3200.&&abs(dot(p-uStyk,uPrawo))<4500.)return true;}
  return false;
#endif
}
bool scenaCien(vec3 ro,vec3 rd,float tm){return kolCien(ro,rd,tm)||otCien(ro,rd,tm);}
#endif

// ---------- materiały
struct Mat{vec3 alb,f0,n,em;float r;bool met;};
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 tx(int k,vec2 m,float l){               // k: deska, m: położenie w mm (w poprzek, wzdłuż słojów)
  int cu=gF?uCut2:uCut;vec3 res;
  if(k==4&&cu<2)res=textureLod(tCzolo,m/vec2(240.,30.),l).rgb;
  else{m/=k<2?uSk.x:k==5?uSk.y:k==7?uSk.w:uSk.z;
    if(cu>0){m=(m+vec2(float(k)*37.,float(k)*71.))/vec2(315.,900.);res=cu==1?textureLod(tProsty,m,l).rgb:gF?textureLod(tKam,m,l).rgb:textureLod(tArk,m,l).rgb;}
    else if(k==0)res=textureLod(tFront,m/vec2(240.,900.),l).rgb;
    else if(k==1)res=textureLod(tKraw,m/vec2(30.,900.),l).rgb;
    else if(k==2)res=textureLod(tPodst,m/vec2(240.,310.),l).rgb;
    else if(k==3)res=textureLod(tBokP,m/vec2(30.,310.),l).rgb;
    else if(k==5)res=textureLod(tBok,m/vec2(310.,490.),l).rgb;
    else if(k==6)res=textureLod(tGora,m/vec2(220.,310.),l).rgb;
    else res=textureLod(tTyl,m/vec2(160.,490.),l).rgb;}
  return res;}
float hWood(vec3 m){return clamp(.8-.55*min(m.g*1.6,1.)*uPor-.19*m.r,0.,1.);}
float szorst(float g){return .035+.715*pow(1.-g,1.5);}
vec3 polysk(float g){return vec3(.04+.035*smoothstep(.6,1.,g));} // gruby lakier odbija dwiema warstwami
vec3 sloje(vec3 c,vec3 j,vec3 s,vec3 k,float kon,float por,float smu){
  float t=clamp(.6-kon*(.36*c.r+.34*min(c.g*1.6,1.4)*por)+(c.b-.5)*.9*smu,0.,1.);return lin(t<.5?mix(k,s,t*2.):mix(s,j,t*2.-1.));}
void fornir(int k,vec2 m,vec3 tu,vec3 tv,float lod,float gl,bool det,inout Mat M){
  float e=.25*exp2(max(lod,0.));vec3 c=vec3(0.),hh=vec3(0.);
  for(int i=ZERO;i<(det?3:1);i++){vec3 q=tx(k,m+(i==0?vec2(0.):i==1?vec2(e,0.):vec2(0.,e)),lod);float w=hWood(q);if(i==0){c=q;hh.x=w;}else if(i==1)hh.y=w;else hh.z=w;}   // punkt i dwa sąsiednie: barwa, a z różnic relief
  M.alb=pow(sloje(c,gF?uJ2:uJ,gF?uS2:uS,gF?uC2:uC,gF?uK2.x:uKon,gF?uK2.y:uPor,gF?uK2.z:uSmu),vec3(1.+.22*(gl-.3)));
  float h=hh.x;M.r=clamp(szorst(gl)+.25*(1.-h)*(1.-gl),.03,1.);M.f0=polysk(gl);
  if(det){float rel=.10*(1.-gl)*1.4/e;
    M.n=normalize(M.n-rel*((hh.y-h)*tu+(hh.z-h)*tv));}}
vec3 faza(vec3 p,vec3 a,vec3 b,float r,vec3 n){ // złamana krawędź: normalna skręca w pasie r od krawędzi
  vec3 c=(a+b)*.5,q=abs(p-c)-((b-a)*.5-r);return normalize(max(q,0.)*sign(p-c)+n*1e-3);}
float krzyz(vec2 q,float k){float c=cos(k),s=sin(k);q=abs(vec2(c*q.x+s*q.y,c*q.y-s*q.x));return min(q.x,q.y)<.42&&max(q.x,q.y)<1.8?1.:0.;}
// jodełka 72 x 432 mm: zwraca (w poprzek klepki, wzdłuż) w mm oraz jej losowy numer
vec3 jodla(vec2 p){p=vec2(p.x+p.y,p.y-p.x)*.70710678/72.;vec2 c=floor(p);float m=mod(c.x-c.y,12.);vec2 f=p-c;
  if(m<6.)return vec3(f.y*72.,(m+f.x)*72.,h1(vec2(c.x-m,c.y)));float v=11.-m;return vec3(f.x*72.,(v+f.y)*72.,h1(vec2(c.x,c.y-v)+400.));}
float szyby(vec2 u,vec2 n){u=(u*.5+.5)*n;vec2 f=abs(fract(u)-.5);vec2 w=vec2(.035)*n/vec2(2.,3.);return step(f.x,.5-w.x)*step(f.y,.5-w.y);}
float a1(float x){return abs(x);}
#ifdef ODSLUCH
// wycinek zbiorczej tekstury: x, y od góry w pikselach, u i v od 0 do 1 (v w górę)
vec3 wyc(vec4 r,vec2 u,float mm,float foot,bool det){u=clamp(u,.004,.996);float l=det?max(log2(foot*r.z/mm)-.6,0.):4.;l=min(l,5.);return lin(textureLod(tWn,vec2(r.x+u.x*r.z,2048.-r.y-r.w+u.y*r.w)/2048.,l).rgb);}
vec3 drewno(vec2 m,float l,vec3 j,vec3 s,vec3 c,float k){return sloje(textureLod(tProsty,m/vec2(315.,900.),l).rgb,j,s,c,k,1.,1.);}
vec3 deska(vec2 m,float l,vec3 j,vec3 s,vec3 c,float k){return sloje(textureLod(tFront,m/vec2(240.,900.),l).rgb,j,s,c,k,1.,1.);}   // rysunek fladrowy
float plama(vec2 p,float l){return textureLod(tPos,p,l).b-.5;}
void matPokoj(Hit h,float foot,bool det,inout Mat M){
  vec3 p=doP(h.p),n=kP(h.n);float l=det?max(log2(foot/.25)-.8,0.):4.5;
  const vec3 DJ=vec3(.81,.715,.59),DS=vec3(.70,.59,.46),DC=vec3(.43,.325,.225);                 // jasny dąb
  if(h.id==DYWAN){vec2 q=dR(p.xy-DS2);float ld=det?max(log2(foot/.156)-.5,0.):6.;M.f0=vec3(.014);M.r=.95;
    if(p.z<4.&&abs(q.y)>DH.y-1.){float y=abs(q.y)-DH.y;M.alb=vec3(.66,.58,.45)*(.82+.18*sin(y*1.9+q.x*.9))*mix(.75,1.,fract(q.x/7.)*(1.-fract(q.x/7.))*4.);}   // frędzle
    else{vec3 c=textureLod(tDyw,q/KAF,ld).rgb;
      // każdy supeł (1,4 mm) ma jeden kolor; sąsiednie lekko na siebie zachodzą
      vec2 k=(vec2(q.x,q.y)+DH)/1.4+(c.b-.5)*.7*(1.-smoothstep(.5,1.6,foot)),f=fract(k-.5);float w=clamp(foot/1.4,.22,.5);k=floor(k-.5)+.5+smoothstep(.5-w,.5+w,f);
      float lw=det?max(log2(foot/1.4),0.):5.;vec3 b=lin(textureLod(tWz,k/vec2(1000.,1685.),lw).rgb);
      vec2 e=DH-abs(q);float br=min(e.x,e.y);if(e.x<7.)b=vec3(.115,.018,.026)*(.75+.35*sin(q.y*1.7));
      M.alb=b*1.16*pow(c.r/.502,mix(1.25,.8,smoothstep(.3,1.5,foot)))*(1.+.20*plama(q/1500.+.3,3.)+.10*plama(q/520.,2.));
      if(det){float s=.156*exp2(ld);vec2 g=vec2(textureLod(tDyw,(q+vec2(s,0.))/KAF,ld).g-c.g,textureLod(tDyw,(q+vec2(0.,s))/KAF,ld).g-c.g)*7./s;g/=1.+length(g);
        vec2 sl=normalize(dR(vec2(dot(uSl,uPrawo),-dot(uSl,uWglab)))+1e-4);M.alb*=1.+.30*dot(-g,sl);vec3 nk=n;if(n.z>.5&&br<6.)nk=normalize(vec3(dRi(e.x<e.y?vec2(sign(q.x),0.):vec2(0.,sign(q.y)))*(1.-br/6.),1.));M.n=normalize(zP(nk)+zP(vec3(dRi(-g*.22),0.)));}}}
  else if(h.id==POKOJ){
    if(n.z>.5&&p.z<1.5){float k=floor(p.x/184.),r=h1(vec2(k,77.)),y=p.y+r*2100.,j=floor(y/2100.),q=h1(vec2(k,j+5.));vec2 m=vec2(mod(p.x,184.),mod(y,2100.));  // deski 184 x 2100 mm
      vec2 v=vec2(m.x+q*50.,m.y*.5+q*900.);M.alb=q<.55?deska(v,l,DJ,DS,DC,1.05):drewno(v+vec2(q*600.,0.),l,DJ,DS,DC,1.1);M.alb*=mix(.80,1.06,fract(q*17.3));
      float e=min(min(m.x,184.-m.x),min(m.y,2100.-m.y));M.alb*=mix(.35,1.,smoothstep(.2,1.+foot*.6,e));M.r=.36+.10*(1.-fract(q*5.1));M.f0=vec3(.04);
      if(det){float t=textureLod(tProsty,v/vec2(315.,900.),l).g,s=.25*exp2(l);M.n=normalize(M.n+.05/s*(textureLod(tProsty,(v+vec2(s,0.))/vec2(315.,900.),l).g-t)*uPrawo);if(m.x<2.5)M.n=normalize(M.n-.25*(1.-m.x/2.5)*uPrawo);if(m.x>181.5)M.n=normalize(M.n+.25*(1.-(184.-m.x)/2.5)*uPrawo);}}
    else if(p.y>14.&&p.y<15.5&&p.z<93.||n.z>.5){M.alb=vec3(.83,.81,.77);M.r=.34;if(det&&p.z>88.)M.n=normalize(h.n+vec3(0,0,(p.z-88.)*.25));}        // listwa
    else if(n.z<-.5){M.alb=vec3(.84,.82,.79);M.r=.9;M.f0=vec3(.02);}
    else{vec2 w=vec2(p.x+p.y,p.z);float c=plama(w/2100.,2.),c2=plama(w/760.+.3,1.);M.alb=lin(vec3(.905,.880,.840))*(1.+.16*c+.07*c2);M.r=.86;M.f0=vec3(.022);  // tynk wapienny
      if(det&&n.y>.5){float s=5.;M.n=normalize(M.n-.05*((plama((w+vec2(s,0.))/760.+.3,1.)-c2)*uPrawo+vec3(0,0,plama((w+vec2(0.,s))/760.+.3,1.)-c2)));}
      if(n.x>.5){vec2 u=(p.yz-vec2(2500.,1250.))/vec2(1500.,1190.);if(max(abs(u.x),abs(u.y))<1.){M.alb=vec3(.1);M.em=szyby(u,vec2(4.,3.))*lE[1]*mix(.75,1.25,u.y*.5+.5);}}
      else if(n.x<-.5&&p.y>500.&&p.y<3400.&&p.z<2300.){vec2 u=vec2((p.y-500.)/725.,p.z/383.),f=fract(u),k=floor(u);
        M.alb=min(min(f.x,1.-f.x)*725.,min(f.y,1.-f.y)*383.)<11.?DS*DS:f.y<.86?wyc(vec4(k.x<2.?0.:1024.,0.,1000.,660.),vec2(fract(f.x+h1(k)),f.y/.86),500.,foot,false):vec3(.05,.04,.035);M.r=.6;}}
  }else if(h.id==KOMODA){vec2 m=abs(n.z)>.5?p.yx:abs(n.x)>.5?p.yz:p.z<82.||p.z>440.?p.zx:vec2(p.x,p.z);M.alb=abs(n.z)>.5||p.z>440.||p.z<82.?drewno(m,l,DJ,DS,DC,1.15):deska(m+vec2(40.,120.),l,DJ,DS,DC,1.);M.r=.42;
    if(p.y<439.){M.alb*=.92;}else if(det){vec2 X=wneka(p.x);float e=min(min(abs(p.x-X.x),abs(p.x-X.y)),min(abs(p.z-82.),abs(p.z-440.)));if(e<1.2)M.n=normalize(M.n+.5*vec3(0,0,1));}
  }
  else if(h.id==PLYTY){vec2 X=wneka(p.x);M.r=.46;
    if(n.y>.5)M.alb=wyc(vec4(X.x<-1380.?0.:1024.,22.,1000.,638.),vec2((p.x-X.x-2.)/(X.y-X.x-5.),(p.z-82.)/316.),480.,foot,det);
    else{float k=floor((p.x-X.x)/3.4);M.alb=mix(vec3(.70,.66,.58),vec3(.10,.10,.11),step(.6,h1(vec2(k,4.))))*.7;}
    if(det&&n.y>.5)M.n=normalize(M.n+uPrawo*.22*(h1(vec2(floor((p.x-X.x)/3.4),8.))-.5));}
  else if(h.id==STOLIK){M.alb=n.y>.5?wyc(vec4(0.,1300.,400.,400.),vec2(p.x+1262.,p.z-468.)/312.,312.,foot,det):vec3(.75,.71,.63);M.r=.38;}
  else if(h.id==WZM){bool w=p.z<250.;M.r=.32;
    if(n.y>.5){vec2 u=vec2((p.x+822.)/430.,w?(p.z-94.)/140.:(p.z-286.)/56.);vec3 c=wyc(w?vec4(0.,672.,1290.,420.):vec4(0.,1104.,1290.,168.),u,430.,foot,det);
      bool sz=w?abs(u.x-.5)<.194&&abs(u.y-.56)<.274:abs(u.x-.5)<.174&&abs(u.y-.5)<.25;
      if(sz){M.alb=c;M.r=.06;M.f0=vec3(.045);if(w)M.em=c*.0;}else{M.met=true;M.alb=vec3(0.);M.f0=c*1.18;M.r=.30;}}
    else{M.alb=vec3(.035,.034,.033);M.r=.5;if(n.z>.5&&w){float k=mod(p.x,14.);if(k<5.&&abs(p.x+607.)<170.&&p.y>140.&&p.y<360.)M.alb=vec3(.004);}}}
  else if(h.id==GALKA){M.met=true;M.alb=vec3(0.);M.f0=vec3(.80,.78,.74);M.r=.24;if(abs(n.y)<.5&&det){vec2 c=p.xz-vec2(p.x<-600.?-759.:-455.,172.);float an=atan(c.y,c.x);M.n=normalize(M.n+.3*sin(an*70.)*zP(vec3(-c.y,0.,c.x)/22.));}else if(p.z>176.&&abs(p.x-(p.x<-600.?-759.:-455.))<1.3)M.f0=vec3(.08);}
  else if(h.id==COKOL){M.alb=vec3(.03,.028,.026);M.r=.45;}
  else if(h.id==WAZON){M.alb=vec3(.80,.755,.68)*(1.+.25*plama(vec2(atan(p.y-235.,p.x+1450.)*.2,p.z/900.),2.));M.r=.62;if(p.z>721.)M.alb=vec3(.02);}
  else if(h.id==KSIAZ){float k=p.z<498.2?0.:p.z<520.2?1.:2.;vec3 c=k<.5?vec3(.17,.26,.28):k<1.5?vec3(.66,.60,.50):vec3(.52,.20,.10);M.alb=c;M.r=.5;float dz=k<.5?abs(p.z-483.)-15.:k<1.5?abs(p.z-509.)-11.:abs(p.z-533.)-13.;
    if(abs(n.z)<.5&&n.y<.5&&dz<-2.4){M.alb=vec3(.80,.76,.67)*(.82+.18*h1(vec2(floor(p.z*3.),k)));M.r=.9;}else if(n.y>.5&&abs(p.x+1105.)<55.&&dz<-.35*(k<.5?15.:k<1.5?11.:13.))M.alb=k>.5&&k<1.5?vec3(.2,.16,.12):vec3(.78,.68,.5);}
  else if(h.id==GRAM||h.id>=TALERZ&&h.id<=CZARNY){p+=GO;vec2 q=p.xy-GP;float r=length(q);
    if(h.id==GRAM){vec2 m=a1(n.z)>.5?p.yx:vec2(p.z,p.x+p.y);M.alb=drewno(m,l,vec3(.50,.33,.22),vec3(.37,.23,.15),vec3(.16,.09,.055),1.15);M.r=.20;M.f0=vec3(.05);if(det)M.n=normalize(zP(faza(p,vec3(-975.,60.,575.),vec3(-525.,410.,620.),3.5,n)));}
    else if(h.id==CZARNY){M.alb=vec3(.022,.021,.021);M.r=.38;M.f0=vec3(.045);
      if(p.z>624.9&&p.z<625.1&&n.z>.5){M.r=.46+.05*plama(p.xy/90.,0.);vec2 e=p.xy-vec2(-940.,366.);if(abs(e.y)<3.&&(abs(e.x+12.)<4.5||abs(e.x-12.)<4.5)&&fract(e.x*.42)<.62)M.alb=vec3(.55);}        // blat i opisy przy przyciskach
      vec2 e=p.xy-vec2(-899.,381.);if(length(e)<10.5&&p.z>629.&&p.z<641.&&a1(n.z)<.5&&dot(normalize(e),normalize(GP-vec2(-899.,381.)))>.35)M.alb=vec3(.32,.02,.012);}
    else if(h.id==TALERZ){M.met=true;M.alb=vec3(0.);M.f0=vec3(.80,.79,.77);M.r=.22;
      if(r<155.&&p.z<645.1){if(a1(n.z)<.5){float an=atan(q.y,q.x)*154.,ri=floor((p.z-631.)/4.3);vec2 e=vec2(fract(an/(4.9+.35*ri))-.5,fract((p.z-631.)/4.3)-.5)*vec2(4.9+.35*ri,4.3);if(length(e)<1.35&&ri<3.){M.f0=vec3(.05);M.r=.5;}}     // kropki stroboskopu
        else if(det)M.n=normalize(M.n+zP(vec3(q/r,0.))*(rnd()-.5)*.5);}
      else if(abs(p.z-PV.z)<15.&&p.z>650.){vec2 e=p.xy-PV.xy;float an=atan(p.z-PV.z,dot(e,RP));if(fract(an*6.4)<.22&&a1(dot(n.xy,RU))<.5)M.f0=vec3(.06);}
      else if(n.z>.5&&length(p.xy-vec2(-947.,92.))<3.7){M.met=false;M.alb=vec3(.004);M.f0=vec3(.01);}}
    else if(h.id==CHROM){M.met=true;M.alb=vec3(0.);M.f0=vec3(.77,.755,.735);M.r=p.z>640.?.10:.17;}
    else if(h.id==WKL){M.alb=vec3(.20,.022,.03);M.r=.16;M.f0=vec3(.05);}
    else{                                                             // płyta: etykieta, ścieżki z przerwami, rozbieg i wybieg
      if(r<50.2&&n.z>.5){M.alb=r<49.6?wyc(vec4(840.,1300.,400.,400.),vec2(.906*q.x+.423*q.y,.423*q.x-.906*q.y)*.01+.5,100.,foot,det):vec3(.01);M.r=.42;if(abs(r-36.)<.5)M.n=normalize(M.n+zP(vec3(q/r,0.))*.12*sign(r-36.));}
      else{M.alb=vec3(.0065);M.f0=vec3(.052);M.r=.13;
        if(n.z>.5&&det){vec3 R=zP(vec3(q/r,0.));float g=1.;for(int i=ZERO;i<5;i++)g=min(g,smoothstep(.5,1.3,abs(r-vec4(129.,112.,95.5,78.)[min(i,3)])));g*=smoothstep(146.8,145.,r)*smoothstep(61.,63.,r);
          float gl=.55+.45*h1(vec2(floor(r*1.3),3.))*h1(vec2(floor(r*.31),8.))+.25*h1(vec2(floor(r*4.),5.));            // głośniejsze fragmenty mają głębsze rowki
          if(rnd()<.5*g){M.n=normalize(M.n+R*(rnd()-.5)*1.9*gl);M.r=.20;}else M.r=g>.5?.07:.04;
          if(r>147.6)M.n=normalize(M.n+R*(r-147.6)*.22);if(r<60.&&abs(fract((r-51.)/4.+atan(q.y,q.x)/6.2832)-.5)<.06)M.n=normalize(M.n+R*.35);}}}}
  else if(h.id==DYF){vec3 q=p-n*.5;vec2 c=floor((q.xz-vec2(340.,330.))/50.),f=fract((q.xz-vec2(340.,330.))/50.)*50.;float r=h1(c+31.),r2=h1(c+57.);
    vec2 m=a1(n.y)>.5?(r2<.5?f:f.yx):a1(n.x)>.5?vec2(f.y,p.y):vec2(f.x,p.y);m+=vec2(r*900.,r2*2400.);
    M.alb=drewno(m,l,r<.62?DJ:r<.84?vec3(.72,.56,.40):vec3(.52,.36,.25),r<.62?DS:r<.84?vec3(.60,.44,.29):vec3(.40,.26,.17),r<.62?DC:r<.84?vec3(.33,.22,.13):vec3(.19,.115,.07),r<.84?1.2:1.1);M.alb*=mix(.86,1.08,r2);M.r=.52;
    if(a1(n.y)>.5){vec2 e=25.-abs(f-25.);float k=min(e.x,e.y);M.alb*=mix(.45,1.,smoothstep(.0,.5+foot*.5,k));if(det&&k<1.6)M.n=normalize(M.n+.55*(1.-k/1.6)*zP(e.x<e.y?vec3(sign(f.x-25.),0.,0.):vec3(0.,0.,sign(f.y-25.))));}}
  else if(h.id==PANEL){vec2 q=abs(p.xz-vec2(-1100.,1275.))-vec2(650.,375.);float e=max(q.x,q.y);
    if(a1(n.y)<.5||e>-13.){M.alb=drewno(q.x>q.y?p.xz:p.zx,l,DJ,DS,DC,1.1);M.r=.45;}
    else{vec2 s=vec2(220.,490.);float lt=det?max(log2(foot/.2)-.8,0.):5.;vec2 c=textureLod(tLen,p.xz*.8/s,lt).rg;float pole=(p.x+1750.)/433.34,sz=(.5-abs(fract(pole)-.5))*433.34;if(pole>.5&&pole<2.5)e=max(e,-19.+max(6.-sz,0.));M.alb=(pole<1.?vec3(.60,.53,.43):pole<2.?vec3(.50,.27,.17):vec3(.66,.60,.51))*(c.r*.8+.6)*mix(.35,1.,smoothstep(-13.,-19.,e));M.r=.95;M.f0=vec3(.012);
      if(det){float k=.2*exp2(lt);M.n=normalize(M.n-.2/k*((textureLod(tLen,(p.xz*.8+vec2(k,0.))/s,lt).g-c.g)*uPrawo+(textureLod(tLen,(p.xz*.8+vec2(0.,k))/s,lt).g-c.g)*vec3(0,0,1)));}}}
  else if(h.id==ZASL){vec2 s=vec2(220.,490.);float lt=det?max(log2(foot/.2)-.8,0.):5.;float c=textureLod(tLen,vec2(p.x*1.5,p.z)/s,lt).r;M.alb=vec3(.80,.735,.63)*(c*.7+.65);M.r=.95;M.f0=vec3(.012);}
  else if(h.id==DONICA){vec3 q=p-vec3(1130.,400.,118.);float r=length(q.xy),an=atan(q.y,q.x),c=plama(vec2(an*.31,q.z/420.),1.),c2=plama(vec2(an*.8+.3,q.z/170.),0.);
    float kr=q.z-(74.+34.*plama(vec2(an*.19,.4),3.)+10.*sin(an*5.+1.)*sin(an*2.3)+7.*plama(vec2(an*.9,.2),1.));                 // szkliwo spływa nierówno na surową glinę
    if(kr>0.||r<136.&&q.z>180.){float kro=0.;for(int w=ZERO;w<2;w++){float S=w==0?15.:6.5;vec2 e=vec2(an*150.,q.z+(r<128.?90.:0.))/S,k=floor(e);float h=h1(k+float(w)*50.);vec2 f=(fract(e)-vec2(.14+.72*h1(k+7.),.14+.72*h1(k+19.)))*S;kro=max(kro,h>(w==0?.62:.42)?1.-smoothstep(0.,.35+foot*.6,length(f)-mix(.15,w==0?1.5:.7,pow(h1(k+31.),2.))):0.);}                    // żelaziste cętki
      float brz=smoothstep(226.,244.,q.z);M.alb=mix(vec3(.70,.655,.565)*(1.+.30*c+.12*c2),vec3(.30,.19,.11),clamp(.75*brz+.45*(1.-smoothstep(0.,13.,kr)),0.,.85));M.alb=mix(M.alb,vec3(.16,.10,.06),kro*.75);M.r=.20+.05*c2;M.f0=vec3(.05);if(kr>0.&&kr<3.&&det)M.n=normalize(M.n-vec3(0,0,.35));}
    else{M.alb=vec3(.40,.255,.165)*(1.+.45*c+.35*c2);M.r=.85;M.f0=vec3(.025);}
    if(det&&a1(n.z)<.8)M.n=normalize(M.n+vec3(0,0,(kr>0.?.045:.085)*sin(q.z*.78+2.2*c+sin(an*2.))+.03*sin(q.z*.21+an)));}        // ślady palców na kole
  else if(h.id==STOJAK){bool nog=p.z>117.5||length(p.xy-vec2(1130.,400.))>153.||a1(p.z-106.)>11.2;M.alb=drewno(nog?vec2(atan(p.y,p.x)*300.+p.x,p.z):vec2(p.z*1.3,p.x+p.y),l,DJ,DS,DC,nog?1.15:1.1);M.r=.40;}
  else if(h.id==PIEN&&p.z<352.&&p.x>900.&&length(p.xy-vec2(1130.,400.))>14.){float k=plama(p.xy/42.,0.),k2=plama(p.yx/95.+.3,1.);M.alb=mix(vec3(.050,.034,.024),vec3(.19,.115,.07),smoothstep(.10,.22,k))*(1.+1.4*k2);M.r=.92;M.f0=vec3(.02);}   // ziemia z korą
  else if(h.id==PIEN){M.alb=vec3(.27,.20,.14)*(1.+.8*plama(vec2(p.x+p.y,p.z*.4)/120.,1.));M.r=.8;}
  else if(h.id==LISC){bool f=p.x>0.;float b=1e9;vec2 u=vec2(.5);float k=0.;int i0=f?0:30,i1=f?30:50;        // który to liść i w jakim miejscu
    for(int i=i0;i<i1;i++){vec3 w=p-uLi[i*3].xyz;vec4 A=uLi[i*3+1],N=uLi[i*3+2];vec3 Y=cross(N.xyz,A.xyz);vec3 q=vec3(dot(w,A.xyz),dot(w,Y),dot(w,N.xyz));float L=uLi[i*3].w;
      if(q.x<-.18*L||q.x>L||abs(q.y)>A.w*1.1)continue;float e=abs(q.z+N.w/L*q.x*q.x-.22/A.w*q.y*q.y);if(e<b){b=e;u=vec2(q.y/(2.*A.w*1.05)+.5,q.x/L);k=float(i);}}
    vec3 c=wyc(vec4(1400.,700.,512.,700.),u,f?200.:60.,foot,det);M.alb=f?c*mix(.8,1.3,h1(vec2(k,2.))):mix(c,vec3(.30,.36,.25),.7);M.r=f?.30:.6;M.f0=vec3(.04);if(u.y<.013)M.alb=f?vec3(.20,.25,.09):vec3(.22,.20,.13);}}

#elif defined(SALON)
void matPokoj(Hit h,float foot,bool det,inout Mat M){
  vec3 p=doP(h.p),n=kP(h.n);float l=det?max(log2(foot/.25)-.8,0.):4.5;
  const vec3 DJ=vec3(.77,.69,.58),DS=vec3(.66,.57,.46),DC=vec3(.38,.30,.22);
  if(h.id==POKOJ){
    if(n.z>.5){vec3 j=jodla(p.xy);vec2 m=j.xy+vec2(floor(j.z*4.)*72.,j.z*330.);vec3 c=textureLod(tProsty,m/vec2(315.,900.),l).rgb;
      M.alb=sloje(c,DJ,DS,DC,1.25,1.,1.)*mix(.62,1.12,fract(j.z*7.31))*.62;float e=min(min(j.x,72.-j.x),min(j.y,432.-j.y));
      M.alb*=mix(.25,1.,smoothstep(.3,.9+foot*.6,e));M.r=.24+.10*c.r;M.f0=vec3(.045);}
    else if(n.z<-.5){M.alb=vec3(.78,.77,.75);M.r=.9;M.f0=vec3(.02);}
    else if(p.x>429.&&p.y<30.){
      if(p.y>3.){float k=floor((p.x-430.)/60.);vec2 m=vec2(mod(p.x-430.,60.)+(n.x!=0.?p.y:0.)+h1(vec2(k,3.))*250.,p.z+h1(vec2(k,9.))*700.);
        vec3 c=textureLod(tProsty,m/vec2(315.,900.),l).rgb;M.alb=sloje(c,vec3(.70,.57,.43),vec3(.58,.45,.33),vec3(.30,.21,.14),1.2,1.,1.)*mix(.8,1.1,h1(vec2(k,5.)));M.r=.48;}
      else{M.alb=vec3(.012);M.r=.95;M.f0=vec3(.01);}}
    else{float c=textureLod(tPos,vec2(p.x+p.y,p.z)/3100.,2.).b-.5;M.alb=lin(vec3(.80,.79,.775))*(1.+.12*c);M.r=.88;M.f0=vec3(.02);
      if(n.y>.5){vec2 q=abs(p.xz-vec2(-1290.,1190.))-vec2(330.,240.);   // grafika nad komodą
        if(max(q.x,q.y)<0.){M.r=.3;M.f0=vec3(.04);if(max(q.x,q.y)>-14.)M.alb=vec3(.012);else if(max(q.x,q.y)>-70.)M.alb=vec3(.80,.78,.73);
          else{vec2 u=p.xz-vec2(-1290.,1190.);M.alb=length(u-vec2(60.,30.))<95.?vec3(.55,.16,.07):u.y<-40.+.25*u.x?vec3(.05,.10,.13):vec3(.62,.54,.42);}}}
      else if(n.x>.5){vec2 u=(p.yz-vec2(2500.,1250.))/vec2(1500.,1190.);if(max(abs(u.x),abs(u.y))<1.){M.alb=vec3(.1);M.em=szyby(u,vec2(4.,3.))*lE[1]*mix(.75,1.25,u.y*.5+.5);}}
      else if(n.x<-.5&&p.y>500.&&p.y<3400.&&p.z<2300.){vec2 u=vec2((p.y-500.)/725.,p.z/383.),f=fract(u),c=floor(u);   // regał z książkami
        float k=floor(f.x*22.),r=h1(vec2(c.x*31.+k,c.y));M.alb=min(min(f.x,1.-f.x)*725.,min(f.y,1.-f.y)*383.)<11.?vec3(.45,.30,.18):f.y<.55+.35*r&&h1(c+3.)>.18?mix(mix(vec3(.5,.42,.32),vec3(.06,.10,.14),h1(vec2(k,c.y*7.+c.x))),vec3(.42,.10,.06),step(.8,r)):vec3(.05,.04,.035);M.r=.6;}}
  }else if(h.id==KOMODA){vec2 m=abs(n.z)>.5?p.yx:vec2(p.z,p.x+p.y);vec3 c=textureLod(tProsty,m/vec2(315.,900.),l).rgb;
    M.alb=sloje(c,vec3(.46,.35,.27),vec3(.34,.25,.19),vec3(.15,.10,.075),1.1,.6,1.8);M.r=.34;
    if(n.y>.5){float q=mod(p.x+2100.,556.67);if(min(q,556.67-q)<2.)M.alb*=.08;}}
  else if(h.id==WAZON){M.alb=vec3(.045,.085,.075);M.r=.12;M.f0=vec3(.055);if(n.z>.9&&p.z>890.)M.alb=vec3(.005);}
  else if(h.id==GRAM){vec2 q=p.xy-GP;float r=length(q);
    if(p.z<573.9){M.alb=vec3(.02);M.r=.5;}
    else if(p.z<626.1&&(r>152.||a1(n.z)<.5)&&length(p.xy-vec2(-575.,125.))>24.){M.alb=vec3(.62,.60,.56);M.r=.3;M.f0=vec3(.05);if(n.z>.5&&length(p.xy-vec2(-930.,105.))<15.)M.alb=vec3(.05);}
    else if(r<150.1&&p.z>644.){if(r<50.){M.alb=r<3.5?vec3(.6):r<49.?vec3(.62,.20,.07):vec3(.02);M.r=.45;if(abs(r-30.)<1.2)M.alb=vec3(.75,.68,.55);}
      else{M.alb=vec3(.010);M.f0=vec3(.055);float k=fract((r-50.)/17.);M.r=k<.10||r>146.||r<58.?.12:.26;if(n.z>.5&&det)M.n=normalize(M.n+vec3(q/r,0.)*.07*sin(r*2.6));}}
    else{M.met=true;M.alb=vec3(0.);M.f0=vec3(.74,.73,.71);M.r=.24;}}
  else if(h.id==PLYTY){M.r=.5;vec2 u=(p.xz-vec2(-1985.,560.))/315.-.5;
    if(n.y>.5){M.alb=vec3(.80,.74,.62);float r=length(u-vec2(.02,.05));if(r<.30)M.alb=mix(vec3(.04,.13,.16),vec3(.72,.26,.10),step(.5,fract(r*12.)));if(u.y<-.34&&abs(u.x)<.36)M.alb=u.y>-.39?vec3(.05,.10,.12):vec3(.80,.74,.62);}
    else{float k=floor((p.y-32.)/3.5);M.alb=mix(vec3(.75,.72,.66),vec3(.15,.17,.2),step(.55,h1(vec2(k,21.))))*mix(1.,.6,h1(vec2(k,5.)));}}
  else if(h.id==COKOL){M.alb=vec3(.01);M.r=.9;}
  else if(h.id==MISA){M.met=true;M.alb=vec3(0.);M.f0=vec3(.88,.62,.36);M.r=.13;}
  else if(h.id==STOLIK){if(p.z>321.&&p.z<350.){float c=textureLod(tPos,p.xy/900.,2.).b-.5;M.alb=vec3(.70,.69,.66)*(1.+.8*c);M.r=.12;M.f0=vec3(.05);}else{M.met=true;M.alb=vec3(0.);M.f0=vec3(.30,.27,.23);M.r=.3;}}}
#else
void matPokoj(Hit h,float foot,bool det,inout Mat M){}
#endif
// 5 faktur tkaniny akustycznej maskownicy: 0 len (tekstura), 1 plecionka (bouclé/relief), 2 jodełka, 3 koszyk (retro cane), 4 melanż (wełna)
float wzorMaski(vec2 p,int tf){
  if(tf==1){
    // Reliefowa organiczna plecionka bouclé z miękką siateczką oczek (wg zdjęcia referencyjnego)
    vec2 w=p*.62+vec2(sin(p.y*.38+p.x*.12),cos(p.x*.36-p.y*.16))*.95;
    float s1=sin(w.x*1.55+sin(w.y*1.75)*.85);
    float s2=sin(w.y*1.50-cos(w.x*1.65)*.85);
    float cord=max(smoothstep(.15,.85,1.-abs(s1)),smoothstep(.15,.85,1.-abs(s2)));
    float grid=smoothstep(.08,.36,length(fract(p/4.2)-.5));
    float cross=smoothstep(.25,.9,abs(sin((w.x-w.y)*1.9)));
    return clamp(mix(.25,1.,max(cord*.92,cross*.55))*mix(.58,1.,grid),0.,1.);
  }else if(tf==2){
    // Klasyczna jodełka akustyczna (herringbone / twill)
    float col=floor(p.x/6.5),dir=mod(col,2.)<1.?1.:-1.;
    float rib=.5+.5*sin((p.y+dir*p.x*.92)*3.3);
    float seam=smoothstep(0.,.65,abs(fract(p.x/6.5)-.5)*2.);
    float mik=.5+.5*sin(p.x*10.5)*sin(p.y*10.5);
    return(.28+.54*rib+.18*mik)*mix(.72,1.,seam);
  }else if(tf==3){
    // Retro koszyk / cane (styl Marshall / Fender / Klipsch)
    vec2 q=p/3.8,ci=floor(q),f=fract(q);bool overX=mod(ci.x+ci.y,2.)<1.;
    float cx=smoothstep(.05,.24,f.y)*smoothstep(.05,.24,1.-f.y)*(.72+.28*sin(f.y*18.85));
    float cy=smoothstep(.05,.24,f.x)*smoothstep(.05,.24,1.-f.x)*(.72+.28*sin(f.x*18.85));
    float ax=sin(f.x*3.14159),ay=sin(f.y*3.14159);
    return overX?max(cx*(.64+.36*ax),cy*.38):max(cy*(.64+.36*ay),cx*.38);
  }else{
    // Wełniany melanż dwutonowy (drobne włókna Kvadrat / Camira, bez kwadratowych pikseli)
    float fx=.5+.5*sin(p.x*8.5+sin(p.y*1.7)*.9),fy=.5+.5*sin(p.y*8.5+cos(p.x*1.5)*.9);
    float s1=sin(p.x*1.9+sin(p.y*2.3)*.7)*cos(p.y*2.1-sin(p.x*1.4)*.6);
    float s2=sin(p.x*4.7+p.y*3.1)*cos(p.y*4.3-p.x*2.9);
    float micro=.5+.5*sin(p.x*17.+sin(p.y*11.));
    return clamp(.42+.24*(fx*.5+fy*.5)+.18*(.5+.5*s1)+.10*(.5+.5*s2)+.06*micro,0.,1.);
  }
}
Mat matStart(Hit h){Mat M;M.met=false;M.f0=vec3(.04);M.n=h.n;M.alb=vec3(.5);M.r=.6;M.em=vec3(0.);return M;}
bool idKol(int i){return i<=6||(i>=9&&i<=11)||i==NOGA||i==NOGC||i==TERM_PL;}
bool idZw(int i){return i>=ZW_PCB&&i<=ZW_MET;}
bool idTlo(int i){return i==PODL||i==SCIANA;}
void matKol(Hit h,float foot,bool det,inout Mat M){
  vec3 p=h.p,a=abs(h.n);float lod=det?max(log2(foot/.25)-.8,0.):4.;
  const vec3 X=vec3(1,0,0),Y=vec3(0,1,0),Z=vec3(0,0,1);
  gF=h.id==FRONT;int fk=-1;vec2 fm=vec2(0.);vec3 fu=X,fv=Z;float fg=gF?uGlF:uGlS;   // fk: która deska forniru; samo fornir() jest wołane raz, za wyborem części
  if(h.id==FRONT){
    M.n=faza(p,vec3(-uWB,0.,0.),vec3(uWB,uT,uHB),uFr==0?.9:1.3,h.n);
    if(uFr==1){M.alb=uLakKol;M.r=szorst(uGlF);M.f0=polysk(uGlF);}
    else if(uFr==2){vec2 m=a.y>.5?vec2(p.x+uWB,p.z):a.x>.5?vec2(uWB+sign(p.x)*(uWB+(h.n.x>0.?p.y:-p.y)),p.z):vec2(p.x+uWB,p.z+p.y);
      M.alb=lin(textureLod(tKam,m/vec2(352.,1104.),det?max(log2(foot/.4)-.8,0.):5.).rgb);M.r=szorst(uGlF);M.f0=polysk(uGlF);}
    else if(a.y>.5){fk=0;fm=vec2(p.x+uWB,p.z);}
    else if(a.x>.5){fk=1;fm=vec2(p.y,p.z);fu=Y;}
    else{fk=4;fm=vec2(p.x+uWB,p.y);fv=Y;}
  }else if(h.id==BAZA){float y=p.y-uT;
    M.n=faza(p,vec3(-uWB,uT,0.),vec3(uWB,uT+uDC,uB),.9,h.n);
    if(uSkL){M.alb=uSkK;M.r=szorst(uGlS);M.f0=polysk(uGlS);}
    else if(a.z>.5){fk=2;fm=vec2(p.x+uWB,y);fv=Y;}
    else if(a.x>.5){fk=3;fm=vec2(p.z,y);fu=Z;fv=Y;}
    else{fk=4;fm=vec2(p.x+uWB,p.z);}
  }else if(h.id==SKRZ){float y=p.y-uT,r=.9;
    vec3 ns=normalize(vec3(sign(p.x),-dwy(p.y),0.));
    M.n=normalize(max(r-(wy(p.y)-abs(p.x)),0.)*ns+max(r-(uZ1-p.z),0.)*Z-max(r-(p.z-uZ0),0.)*Z+max(r-(uDC-y),0.)*Y+h.n*1e-3);
    if(uSkL){M.alb=uSkK;M.r=szorst(uGlS);M.f0=polysk(uGlS);}
    else if(a.z>.5){fk=6;fm=vec2(p.x+uWc,y);fv=Y;}
    else if(a.y>.7){fk=7;fm=vec2(p.x+uWk,p.z-uZ0);}
    else{fk=5;fm=vec2(y,p.z-uZ0);fu=Y;}
  }else if(h.id==MASK){
    if(p.y>uGb.y+.05){M.alb=vec3(.011,.011,.012);M.r=.72;M.f0=vec3(.032);}
    else{vec3 g=p-uGa;
    vec2 m=a.y>.6?g.xz:a.x>.6?g.yz:g.xy;
    vec3 tu=a.x>.6?Y:X,tv=a.z>.6?Y:Z;
    if(uTf==0){
      float l=det?max(log2(foot/.2)-.8,0.):5.;vec2 s=vec2(220.,490.);vec2 c=textureLod(tLen,m/s,l).rg;
      M.alb=lin(clamp(uTk*(c.r*.8+.6),0.,1.));M.r=.92;M.f0=vec3(.014);
      if(det){float e=.2*exp2(l);float rel=.16/e;
        M.n=normalize(M.n-rel*((textureLod(tLen,(m+vec2(e,0.))/s,l).g-c.g)*tu+(textureLod(tLen,(m+vec2(0.,e))/s,l).g-c.g)*tv));}
    }else{
      float e=clamp(foot*.35,.12,.45);vec3 w3=vec3(0.);   // punkt i dwa sąsiednie (relief tylko z bliska)
      for(int i=ZERO;i<(gP&&det&&foot<1.6?3:1);i++){float w=wzorMaski(m+(i==0?vec2(0.):i==1?vec2(e,0.):vec2(0.,e)),uTf);if(i==0)w3.x=w;else if(i==1)w3.y=w;else w3.z=w;}
      float h0=w3.x;
      float ton=uTf==1?mix(.76,1.08,h0):uTf==2?mix(.74,1.08,h0):uTf==3?mix(.36,1.12,h0):mix(.78,1.10,h0);
      if(uTf==4){float he=.5+.5*sin(m.x*3.7+sin(m.y*2.9))*cos(m.y*3.3-cos(m.x*2.4));ton*=mix(.90,1.08,he);}   // miękka melanżowa głębia
      M.alb=lin(clamp(uTk*ton,0.,1.));M.r=uTf==4?.96:uTf==3?.84:.92;M.f0=vec3(.015);
      if(gP&&det&&foot<1.6){float sila=uTf==1?.68:uTf==3?.90:uTf==2?.55:.36;
        float gx=(w3.y-h0)/e,gy=(w3.z-h0)/e;
        M.n=normalize(M.n-sila*(gx*tu+gy*tv));}
    }}
  }else if(h.id==NISKI){vec2 q=vec2(p.x,p.z-uNz);float r=length(q);vec2 w=wkr(q);
    M.alb=vec3(.025,.024,.0235);M.r=.5;
    if(r>100.)M.alb=vec3(.003);
    else if(r>87.2){if(w.x<3.3){M.met=true;M.alb=vec3(0.);M.f0=vec3(.30,.29,.28);M.r=.3;float k=floor((atan(q.y,q.x)-1.9548)/(PI*.5)+.5)*PI*.5+1.9548;if(krzyz(q-95.2*vec2(cos(k),sin(k)),k*1.7)>0.){M.met=false;M.alb=vec3(.01);M.f0=vec3(.01);}}}
    else if(r>73.6){M.alb=vec3(.010,.010,.011);M.r=.36;}
    else if(r>38.4){M.alb=vec3(.014,.015,.017);M.r=.40;M.f0=vec3(.048);}
    else if(r>34.6){M.alb=vec3(.008);M.r=.22;M.f0=vec3(.048);}
    else{M.alb=vec3(.016,.016,.018);M.r=.43;M.f0=vec3(.048);}
  }else if(h.id==AMT){vec2 q=vec2(p.x,p.z-uAz),e=abs(q)-vec2(23.5,58.);M.alb=vec3(.05,.044,.04);M.r=.48;
    if(p.y>4.5){M.met=true;M.alb=vec3(0.);M.f0=abs(q.y)>43.6?vec3(.88,.87,.84):vec3(.95,.67,.37);M.r=.34;}
    else if(p.y>.4)M.alb*=.35;
    else{if(length(max(e,0.))>3.)M.alb=vec3(.003);
      vec2 s=vec2(q.x-sign(q.x)*21.7,q.y-clamp(floor(q.y/56.2+.5),-1.,1.)*56.2);float r=length(s);
      if(r<3.3){M.alb=vec3(.03);M.r=.36;M.f0=vec3(.05);M.n=normalize(vec3(s.x*.28,-1.,s.y*.28));if(krzyz(s,q.x+q.y*.7)>0.)M.alb=vec3(.004);}
      else if(r<3.9)M.alb*=.4;}
  }else if(h.id==TUNEL){M.alb=p.z>uZ0+60.?vec3(.004):vec3(.013,.013,.014);M.r=p.z>uZ0+60.?.9:.42;if(length(p.xy-vec2(0.,uYt))>51.7)M.alb=vec3(.003);
  }else if(h.id==TERM){
    if(uZw==0){
      float yB=uT+uDC,zC=uZ0+38.,yy=p.y-(yB+2.2);vec2 c=vec2(p.x<0.?-22.:22.,zC),q=p.xz-c;
      if(yy<3.6){M.alb=p.x<0.?vec3(.006):vec3(.34,.012,.01);M.r=.32;}
      else if(yy>23.9&&dot(q,q)<4.2){M.alb=vec3(.004);M.r=.75;M.f0=vec3(.01);}
      else{M.met=true;M.alb=vec3(0.);M.f0=uMet;M.r=.22;
        if(yy>10.5&&yy<23.&&a.y<.5){float an=atan(q.y,q.x),k=sin(an*36.);M.n=normalize(M.n+.45*k*vec3(-q.y,0.,q.x)/7.3);}
        if(yy>22.8&&a.y<.5)M.n=normalize(M.n+Y*(yy-22.8)*.8);}
    }else{
      float yT=uT+uDC-23.5,z0=uB+51.,zz=p.z-z0;vec2 c=vec2(p.x<0.?-22.:22.,yT),q=p.xy-c;
      if(zz<3.6){M.alb=p.x<0.?vec3(.006):vec3(.34,.012,.01);M.r=.32;}
      else if(zz>23.9&&dot(q,q)<4.2){M.alb=vec3(.004);M.r=.75;M.f0=vec3(.01);}
      else{M.met=true;M.alb=vec3(0.);M.f0=uMet;M.r=.22;
        if(zz>10.5&&zz<23.&&a.z<.5){float an=atan(q.y,q.x),k=sin(an*36.);M.n=normalize(M.n+.45*k*vec3(-q.y,q.x,0.)/7.3);}
        if(zz>22.8&&a.z<.5)M.n=normalize(M.n+Z*(zz-22.8)*.8);}
    }
  }else if(h.id==TERM_PL){
    float yB=uT+uDC,zC=uZ0+38.,hwP=min(55.,uWk-12.);vec2 q=vec2(p.x,p.z-zC);
    M.n=faza(p,vec3(-hwP,yB-.2,zC-18.),vec3(hwP,yB+2.2,zC+18.),1.2,h.n);
    M.alb=vec3(.011,.011,.012);M.r=.44;M.f0=vec3(.042);
    if(h.n.y>.5){
      float sx=hwP-9.5;
      // Patrząc z tyłu (+y -> -y): lewo to +x ('+'), prawo to -x ('−').
      vec2 qp=q-vec2(sx,0.),qm=q-vec2(-sx,0.);
      bool plus=(abs(qp.x)<3.6&&abs(qp.y)<.75)||(abs(qp.y)<3.6&&abs(qp.x)<.75);
      bool minus=abs(qm.x)<3.6&&abs(qm.y)<.75;
      if(plus||minus){M.alb=vec3(.78,.76,.72);M.r=.45;}
    }
  }else if(h.id==NOGC){M.alb=vec3(.016,.0155,.015);M.r=.62;M.f0=vec3(.042);float z=p.z/nK();
    if(uNo==1&&z>-28.&&a.z<.5&&det)M.n=normalize(M.n+vec3(0,0,.35*sin((z+24.)*2.1)));
  }else if(h.id==NOGA){M.r=.24;if(uNcz){M.alb=vec3(.017,.0165,.016);M.f0=vec3(.05);M.r=.33;}else{M.met=true;M.alb=vec3(0.);M.f0=uMet;}   // toczony metal w kolorze terminali albo czarny
    vec2 q=p.xy-nC(p.xy);float r=max(length(q),1e-3);
    if(det)M.n=normalize(M.n+(a.z>.5?vec3(q/r,0.)*.05*sin(r*5.):Z*.03*sin(p.z/nK()*7.)));
  }else if(h.id==STOP){M.alb=vec3(.01);M.r=.9;}
  if(fk>=0)fornir(fk,fm,fu,fv,lod,fg,det,M);}
#ifdef ZWROTNICA
void matZw(Hit h,float foot,bool det,inout Mat M){
  vec3 p=h.p,a=abs(h.n);const vec3 X=vec3(1,0,0),Y=vec3(0,1,0),Z=vec3(0,0,1);
  if(h.id==ZW_PCB){
    float hwZ=uWB-1.5,yF=uT+1.5,yR=uT+uDC-1.5,yM=.5*(yF+yR),yT=yR-22.;
    float sx=hwZ/118.5,sy=(yR-yF)/307.;
    vec3 baza=uPcb==0?vec3(.74,.68,.58):uPcb==1?vec3(.024,.025,.028):vec3(.018,.125,.052);
    vec3 sciez=uPcb==0?vec3(.66,.41,.19):vec3(.88,.66,.26);
    vec3 napis=uPcb==0?vec3(.12,.10,.08):vec3(.86,.84,.80);
    M.alb=baza;M.r=uPcb==0?.38:.34;M.f0=vec3(.045);
    if(h.n.z>.5){
      vec2 q=vec2((p.x)/sx,(p.y-yM)/sy);
      // Ścieżki miedziane/złocone 2-drożnej zwrotnicy LR4 (LPF + Zobel po lewej; HPF + Bypass + LCR Notch + L-Pad po prawej)
      float tr=0.;
      tr=max(tr,1.-smoothstep(1.4,2.0,abs(q.x-64.)+step(126.,abs(q.y+4.))*9.));         // główna szyna LPF (L1 -> C1 -> L2 -> C2)
      tr=max(tr,1.-smoothstep(1.4,2.0,abs(q.x+64.)+step(126.,abs(q.y+4.))*9.));         // główna szyna HPF (L4 -> C4 -> L3 -> C3)
      tr=max(tr,1.-smoothstep(1.3,1.9,abs(q.x-16.)+step(74.,abs(q.y+10.))*9.));         // tor Zobla (Cz + Rz -> R2)
      tr=max(tr,1.-smoothstep(1.3,1.9,abs(q.x+18.)+step(54.,abs(q.y-56.))*9.));         // tor LCR + L-pad (Cn -> R1 -> Rn)
      tr=max(tr,1.-smoothstep(1.3,1.9,abs(q.y+78.)+step(50.,abs(q.x-16.))*9.));         // mostek Zobel <-> L1
      tr=max(tr,1.-smoothstep(1.3,1.9,abs(q.y+84.)+step(26.,abs(q.x+51.))*9.));         // równoległy mostek C3 <-> Cb (bypass)
      tr=max(tr,1.-smoothstep(1.3,1.9,abs(q.y-60.)+step(48.,abs(q.x-1.))*9.));          // mostek L-pad R1 <-> R2 <-> L2
      tr=max(tr,1.-smoothstep(1.3,1.9,abs(q.y-96.)+step(48.,abs(q.x+42.))*9.));         // mostek LCR L4 <-> Rn
      tr=max(tr,1.-smoothstep(1.3,1.9,abs(q.y+136.)+step(50.,abs(q.x))*9.));           // zbiorcza szyna frontowa wyjść
      tr=max(tr,1.-smoothstep(1.4,2.0,abs(q.y-131.)+step(44.,abs(q.x))*9.));           // wejście z terminali tylnych
      tr=max(tr,1.-smoothstep(1.3,1.9,abs(q.x-22.)+step(133.,q.y)*9.+step(q.y,58.)*9.));
      tr=max(tr,1.-smoothstep(1.3,1.9,abs(q.x+22.)+step(133.,q.y)*9.+step(q.y,58.)*9.));
      if(tr>0.){M.met=true;M.alb=vec3(0.);M.f0=sciez;M.r=.22;}
      // Obrys płytki, linia podziału LPF/HPF oraz oznaczenia + / -
      vec2 qp=p.xy-vec2(22.,yT-15.),qm=p.xy-vec2(-22.,yT-15.);
      bool plus=(abs(qp.x)<3.2&&abs(qp.y)<.7)||(abs(qp.y)<3.2&&abs(qp.x)<.7);
      bool minus=abs(qm.x)<3.2&&abs(qm.y)<.7;
      float ramka=min(abs(abs(p.x)-(hwZ-9.)),abs(p.y-yM)-(yR-yF-18.)*.5);
      float podzial=abs(q.x-0.)+step(110.,abs(q.y))*9.;
      if(plus||minus||abs(ramka)<.6||(podzial<.5&&mod(q.y,10.)<5.)){M.met=false;M.alb=napis;M.r=.5;}
    }
  }else if(h.id==ZW_COIL){
    // Drut miedziany emaliowany z wyraźnymi zwojami na wszystkich 4 cewkach (L1=Z, L2=X, L3=Y, L4=Z)
    float hwZ=uWB-1.5,yF=uT+1.5,yR=uT+uDC-1.5,yM=.5*(yF+yR);
    float sx=hwZ/118.5,sy=(yR-yF)/307.,sk=min(sx,sy);
    vec2 cL1=vec2(64.*sx,yM-76.*sy),cL2=vec2(66.*sx,yM+44.*sy),cL3=vec2(-66.*sx,yM-14.*sy),cL4=vec2(-68.*sx,yM+94.*sy);
    M.met=true;M.alb=vec3(0.);
    float zwoj,grad;vec3 ax;
    if(p.x>0.&&p.y<yM){                                    // L1 (Z)
      if(a.z>.5){vec2 d=p.xy-cL1;float r=length(d);zwoj=sin(r*4.6);grad=cos(r*4.6);ax=vec3(d/max(r,1e-4),0.);}
      else{zwoj=sin((p.z-uB)*4.6);grad=cos((p.z-uB)*4.6);ax=Z;}
    }else if(p.x>0.){                                      // L2 (X)
      float zc=uB+10.8+16.5*sk;
      if(a.x>.5){vec2 d=p.yz-vec2(cL2.y,zc);float r=length(d);zwoj=sin(r*5.0);grad=cos(r*5.0);ax=vec3(0.,d/max(r,1e-4));}
      else{zwoj=sin((p.x-cL2.x)*5.0);grad=cos((p.x-cL2.x)*5.0);ax=X;}
    }else if(p.y<yM+30.*sy){                               // L3 (Y)
      float zc=uB+10.6+15.0*sk;
      if(a.y>.5){vec2 d=p.xz-vec2(cL3.x,zc);float r=length(d);zwoj=sin(r*5.0);grad=cos(r*5.0);ax=vec3(d.x/max(r,1e-4),0.,d.y/max(r,1e-4));}
      else{zwoj=sin((p.y-cL3.y)*5.0);grad=cos((p.y-cL3.y)*5.0);ax=Y;}
    }else{                                                 // L4 (Z)
      if(a.z>.5){vec2 d=p.xy-cL4;float r=length(d);zwoj=sin(r*5.2);grad=cos(r*5.2);ax=vec3(d/max(r,1e-4),0.);}
      else{zwoj=sin((p.z-uB)*5.2);grad=cos((p.z-uB)*5.2);ax=Z;}
    }
    M.f0=vec3(.95,.53,.31)*mix(.44,1.0,.5+.5*zwoj);M.r=mix(.30,.16,.5+.5*zwoj);
    if(det)M.n=normalize(M.n+ax*grad*.48);
  }else if(h.id==ZW_CAP){
    // Flagowe komponenty: C3 = Mundorf MCap Supreme Silver/Gold/Oil (szczotkowane srebro + złoty pasek);
    // Cb = bypass miedziano-złoty; C1, C2, C4 = Duelund CAST (matowy czarny kompozyt + pierścień z prasowanego papieru)
    float hwZ=uWB-1.5,yF=uT+1.5,yR=uT+uDC-1.5,yM=.5*(yF+yR),sx=hwZ/118.5,sy=(yR-yF)/307.,sk=min(sx,sy);
    bool isCb=p.x>-46.*sx&&p.x<-28.*sx&&p.y<yM-50.*sy&&p.z>uB+8.8;
    bool isC3=p.x<-46.*sx&&p.y<yM-50.*sy&&p.z>uB+8.8;
    bool isWire=p.z<uB+6.2;
    if(isCb){M.met=true;M.alb=vec3(0.);M.f0=vec3(.88,.56,.30);M.r=.19;}
    else if(isWire){bool plus=(p.y>uT+uDC-70.)?p.x>0.:(p.x>30.*sx||(p.x>-30.*sx&&p.x<0.));M.alb=plus?vec3(.34,.014,.012):vec3(.018,.018,.020);M.r=.38;M.f0=vec3(.042);}
    else if(isC3){
      float dy=p.y-(yM-84.*sy),lc=21.*sk;
      if(abs(dy+lc*.68)<1.5*sk){M.met=true;M.alb=vec3(0.);M.f0=vec3(.88,.66,.28);M.r=.20;}
      else if(abs(dy)<3.2*sk&&a.y<.5){M.alb=vec3(.025,.025,.028);M.r=.32;}
      else{M.met=true;M.alb=vec3(0.);M.f0=vec3(.84,.85,.87);M.r=.22;}
    }else{
      M.alb=vec3(.015,.015,.017);M.r=.30;M.f0=vec3(.046);
      if(p.z>uB+10.6&&a.y<.5){
        float dy=p.x>0.?(p.y<yM+30.*sy?p.y-(yM-18.*sy):p.y-(yM+96.*sy)):(p.y-(yM+32.*sy));
        float lc=(p.x>0.&&p.y<yM+30.*sy?20.:16.)*sk;
        if(abs(dy+lc*.66)<2.2*sk){M.alb=vec3(.46,.34,.21);M.r=.58;}     // charakterystyczny pierścień z prasowanego papieru Duelund CAST
        else if(abs(dy-lc*.78)<.9*sk){M.met=true;M.alb=vec3(0.);M.f0=vec3(.84,.64,.30);M.r=.24;}
        else if(abs(dy)<1.6*sk&&abs(dy)>.6*sk){M.alb=vec3(.76,.72,.64);M.r=.40;}
      }
    }
  }else if(h.id==ZW_BOX){
    // Kremowe prostokątne kondensatory MKP (Zobel Cz, LCR Notch Cn) z subtelnymi liniami opisu
    M.alb=vec3(.72,.64,.50);M.r=.36;M.f0=vec3(.042);
    if(h.n.z>.5){float hwZ=uWB-1.5,yF=uT+1.5,yR=uT+uDC-1.5,yM=.5*(yF+yR),sx=hwZ/118.5,sy=(yR-yF)/307.,sk=min(sx,sy);
      vec2 cB=p.x>0.?vec2(16.*sx,yM-78.*sy):vec2(-18.*sx,yM+18.*sy);
      vec2 q=(p.xy-cB)/sk;if(abs(q.x)<7.5&&(abs(q.y-2.)<.7||abs(q.y+1.8)<.5))M.alb=vec3(.12,.10,.08);}
  }else if(h.id==ZW_RES){
    // Ceramiczne rezystory cementowe mocy (Rz, R1, R2, Rn)
    M.alb=vec3(.62,.60,.56);M.r=.68;M.f0=vec3(.035);
    if(h.n.z>.5){float hwZ=uWB-1.5,yF=uT+1.5,yR=uT+uDC-1.5,yM=.5*(yF+yR),sx=hwZ/118.5,sy=(yR-yF)/307.,sk=min(sx,sy);
      float cy=p.y<yM?yM-34.*sy:p.y<yM+78.*sy?yM+60.*sy:yM+96.*sy;
      float cx=p.y<yM?16.*sx:p.y>yM+78.*sy?-18.*sx:(p.x<0.?-16.*sx:18.*sx);
      if(abs(p.x-cx)<5.8*sk&&abs(p.y-cy)<1.2*sk)M.alb=vec3(.14,.14,.15);}
  }else if(h.id==ZW_MET){
    // Dystanse, śruby i piny wyjściowe w kolorze terminali; wyprowadzenia osiowe jaśniejsze cynowane
    M.met=true;M.alb=vec3(0.);M.r=.22;
    float hwZ=uWB-1.5,yF=uT+1.5,yR=uT+uDC-1.5;
    bool rog=abs(p.x)>hwZ-20.&&(p.y<yF+20.||p.y>yR-20.);
    bool pin=p.y<yF+22.||p.y>yR-32.;
    M.f0=(rog||pin)?uMet:vec3(.78,.79,.81);
  }}
#else
void matZw(Hit h,float foot,bool det,inout Mat M){}
#endif
void matTlo(Hit h,float foot,bool det,inout Mat M){
  vec3 p=h.p;
  if(h.id==PODL){
    vec2 m=vec2(dot(p,uPrawo),dot(p,uWglab))/2400.+.31;float l=det?max(log2(foot/1.17)-.8,0.):5.;
    vec3 c=textureLod(tPos,m,l).rgb;M.alb=uPodl*(c.r+.5);M.r=uTlo==1?.55:.62;M.f0=vec3(.028);
    if(det){float e=exp2(l)/2048.,k=.45/(1.17*exp2(l));
      M.n=normalize(M.n-k*((textureLod(tPos,m+vec2(e,0.),l).g-c.g)*uPrawo+(textureLod(tPos,m+vec2(0.,e),l).g-c.g)*uWglab));}
  }else if(h.id==SCIANA){vec3 q=p-uStyk;float x=dot(q,uPrawo),z=p.z-ZF;
    float c=textureLod(tPos,vec2(x,z)/3100.,2.).b-.5;
    M.alb=uSc*(1.+(uTlo==1?.0:.10)*c);M.r=.85;M.f0=vec3(.02);
    float s=clamp((x-uLewa.x)/(uLewa.y-uLewa.x),0.,1.);M.alb*=mix(1.-uLewa.z,1.,s*s*s*(s*(s*6.-15.)+10.));
    if(uTlo==1)M.alb*=smoothstep(3.,9.,z);}
}
void matKoniec(Hit h,inout Mat M){
  if(zly(dot(M.n,M.n)))M.n=h.n;                       // kierunek powierzchni nigdy nie może być błędną liczbą
  if(lok(h.id))M.n=dW(M.n);
  if(zly(lum(M.alb)))M.alb=vec3(.5);if(zly(M.r))M.r=.6;}
Mat mat(Hit h,float foot,bool det){Mat M=matStart(h);
  if(idKol(h.id))matKol(h,foot,det,M);else if(idZw(h.id))matZw(h,foot,det,M);else if(idTlo(h.id))matTlo(h,foot,det,M);else matPokoj(h,foot,det,M);
  matKoniec(h,M);return M;}
// ---------- odbicie światła: rozproszone + połysk (GGX)
float p5(float x){float y=x*x;return y*y*x;}
void ev(vec3 n,vec3 v,vec3 l,Mat M,float ps,out float fd,out vec3 fs,out float pdf){
  fd=0.;fs=vec3(0.);pdf=0.;float nl=dot(n,l),nv=max(dot(n,v),1e-3);if(nl<=0.)return;
  vec3 h=normalize(v+l);float nh=max(dot(n,h),0.),vh=max(dot(v,h),1e-4),a=max(M.r*M.r,.0012),a2=a*a;
  float q=nh*nh*(a2-1.)+1.,D=a2/(PI*q*q);
  float gv=sqrt(a2+(1.-a2)*nv*nv),gl=sqrt(a2+(1.-a2)*nl*nl);
  fs=(M.f0+(1.-M.f0)*p5(1.-vh))*D*.5/(nl*gv+nv*gl)*nl;
  if(!M.met)fd=(1.-M.f0.x-max(1.-M.r-M.f0.x,0.)*p5(1.-nv))*nl/PI;
  pdf=mix(nl/PI,D*(2.*nv/(nv+gv))/(4.*nv),ps);
  if(zly(fd+fs.x+fs.y+fs.z+pdf)){fd=0.;fs=vec3(0.);pdf=0.;}}   // min(błędna liczba, 60) daje 60, czyli czystą biel
mat3 baza(vec3 n){float s=n.z>=0.?1.:-1.,a=-1./(s+n.z),b=n.x*n.y*a;return mat3(vec3(1.+s*n.x*n.x*a,s*b,-s*n.x),vec3(b,s+n.y*n.y*a,-n.y),n);}
vec3 losuj(vec3 n,vec3 v,Mat M,float ps,float w,vec2 u){
  mat3 B=baza(n);float f=2.*PI*u.x;
  if(w>=ps){float r=sqrt(u.y);return B*vec3(r*cos(f),r*sin(f),sqrt(max(0.,1.-u.y)));}
  float a=max(M.r*M.r,.0012);vec3 V=v*B;V.z=max(V.z,1e-3);vec3 Vh=normalize(vec3(a*V.xy,V.z));
  float L=dot(Vh.xy,Vh.xy);vec3 T1=L>0.?vec3(-Vh.y,Vh.x,0.)/sqrt(L):vec3(1,0,0),T2=cross(Vh,T1);
  float r=sqrt(u.y),t1=r*cos(f),t2=r*sin(f),s=.5*(1.+Vh.z);t2=(1.-s)*sqrt(1.-t1*t1)+s*t2;
  vec3 N=t1*T1+t2*T2+sqrt(max(0.,1.-t1*t1-t2*t2))*Vh,H=normalize(vec3(a*N.xy,max(0.,N.z)));
  return B*reflect(-V,H);}

vec2 oct(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);return n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);}

vec3 wzorLampy(int i,vec3 q){return lE[i]*(uTlo==2&&i<2?szyby(vec2(dot(q,lU[i])/dot(lU[i],lU[i]),dot(q,lV[i])/dot(lV[i],lV[i])),i==0?vec2(2.,3.):vec2(4.,3.)):1.);}
// co widać w odbiciu poza sceną: jasny pas przy suficie i dwa pionowe panele
float wOdb(vec3 d){float a=atan(dot(d,uPrawo),-dot(d,uWglab));return .5+1.5*smoothstep(.0,.55,d.z)+3.2*(smoothstep(.16,.12,abs(a+1.15))+smoothstep(.10,.07,abs(a-.75)))*smoothstep(-.05,.02,d.z)*smoothstep(.62,.5,d.z);}

bool n0x(Hit h){return h.id==POKOJ&&dot(h.n,uPrawo)>.5;}   // okno w lewej ścianie świeci tylko w odbiciach
`;

// Pełne światło: próbki wielokrotnych odbić
const odbicia = `// K12: mapa otoczenia HDRI CC0 (uHdri = 1) zastępuje syntetyczne wOdb() wyłącznie w odbiciu lustrzanym S. Światło rozproszone I zostaje przy uAmb,
// więc ściany i tło nie jaśnieją. Mapa jest znormalizowana do średniej wOdb() po sferze (uHdriK), zmienia się rysunek odbić, a nie ich energia.
// Bez wygaszania według pb (jak w próbie z Etapu 6, para_06): prawdziwa mapa uśrednia się w odbiciach półmatowych sama, a lampy są przycięte do 30 x średnia.
// Pokój odsłuchowy nie ma mapy: zamknięte wnętrze, promień nigdy nie wychodzi poza scenę (pomiar K12: zmiana 0,0/255), a program ma zajęte 16/16 jednostek tekstur.
#if !defined(ODSLUCH) || defined(KROK)
uniform int uHdri;uniform sampler2D tHdri;uniform float uHdriK,uHdriObr;
vec3 hdri(vec3 d){vec3 q=vec3(dot(d,uPrawo),-dot(d,uWglab),d.z);return textureLod(tHdri,vec2(atan(q.y,q.x)/(2.*PI)+.5+uHdriObr,acos(clamp(q.z,-1.,1.))/PI),0.).rgb*uHdriK;}
#else
const int uHdri=0;vec3 hdri(vec3 d){return vec3(1.);}
#endif
#ifdef ZWROTNICA
bool hAkrylFace(vec3 p,vec3 m,float hw,float yF,float yR,float zA,float yT,out float edge){
  if(m.z<-.5)return false;                                                   // dół otwarty (opiera się na podstawie)
  if(m.y<-.5&&abs(p.x)<hw-5.&&p.z<zA)return false;                           // front otwarty (bez ścianki frontowej)
  if(m.z>.5&&(length(p.xy-vec2(22.,yT))<9.5||length(p.xy-vec2(-22.,yT))<9.5))return false;  // otwory pod terminale
  float e=0.;
  if(m.z>.5){
    e=max(step(hw-5.,abs(p.x)),step(yR-5.,p.y));                             // 5 mm przekrój ścianek bocznych i tylnej widziany z góry
    float dt=min(length(p.xy-vec2(22.,yT)),length(p.xy-vec2(-22.,yT)));
    e=max(e,step(dt,11.2));                                                  // szlifowana krawędź otworów pod terminale
  }else if(abs(m.x)>.5){
    e=max(step(zA,p.z),max(step(yR-5.,p.y),max(step(p.y,yF+1.5),step(p.z,uB+1.5))));
  }else if(m.y>.5){
    e=max(step(zA,p.z),max(step(hw-5.,abs(p.x)),step(p.z,uB+1.5)));
  }else{e=1.;}
  edge=e;return true;}
void fAkryl(vec3 ro,vec3 rd,float tm,inout vec3 S,inout float akrT){
  vec3 ao=toL(ro),ad=dL(rd);ad+=vec3(equal(ad,vec3(0.)))*1e-7;
  float hw=uWB,yF=uT+.05,yR=uT+uDC,yT=uT+uDC-23.5,z0=uB+.02,zA=uB+47.,zB=uB+52.;
  vec3 b0=vec3(-hw,yF,z0),b1=vec3(hw,yR,zB);float a,b;vec3 m;
  if(!slab(ao,1./ad,b0,b1,a,b,m)||b<=.05)return;
  if(a>.05&&a<tm){
    vec3 p=ao+ad*a;float edge;
    if(hAkrylFace(p,m,hw,yF,yR,zA,yT,edge)){
      vec3 ng=dW(m);if(dot(ng,-rd)<0.)ng=-ng;
      float cv=max(dot(ng,-rd),0.),fr=clamp(.04+.78*p5(1.-cv),0.,.78);
      vec3 rf=reflect(rd,ng),reflK=(uHdri>0?uAmb*hdri(rf):uAmb*wOdb(rf))*(edge>.5?1.22:1.08);
      S+=reflK*(edge>.5?.22:fr);
      if(edge>.5){S+=uAmb*vec3(.80,.92,.96)*.14;akrT*=.78;}
      else akrT*=1.-fr;}}
  if(b>.05&&b<tm&&b>a+.2){
    vec3 p2=ao+ad*b,c=(b0+b1)*.5,hs=(b1-b0)*.5,q=abs(p2-c)/hs;
    vec3 m2=q.x>q.y&&q.x>q.z?vec3(sign(p2.x-c.x),0.,0.):q.y>q.z?vec3(0.,sign(p2.y-c.y),0.):vec3(0.,0.,sign(p2.z-c.z));
    float edge2;
    if(hAkrylFace(p2,m2,hw,yF,yR,zA,yT,edge2)){
      vec3 ng2=dW(m2);if(dot(ng2,-rd)<0.)ng2=-ng2;
      float cv2=max(dot(ng2,-rd),0.),fr2=clamp(.025+.42*p5(1.-cv2),0.,.45);
      S+=(uHdri>0?uAmb*hdri(reflect(rd,ng2)):uAmb*wOdb(reflect(rd,ng2)))*(edge2>.5?.14:fr2*.65)*akrT;
      if(edge2>.5){S+=uAmb*vec3(.80,.92,.96)*.10*akrT;akrT*=.84;}
      else akrT*=1.-fr2*.55;}}}
#endif
`;
const sledz = odbicia + `
// Pokój odsłuchowy ze zwrotnicą to najcięższy program. Kompilator Direct3D wkleja scena() w każde miejsce wywołania, a tu były dwa (promień drogi i cień):
// Opera na Windows ARM traciła na nim kontekst. W tym jednym wariancie oba promienie idą więc przez wspólne wywołanie:
// obrót pętli z faza = false śledzi drogę i liczy światło, następny z faza = true sprawdza cień i losuje dalszy kierunek. Kolejność działań i liczb losowych
// jest ta sama, więc obraz też. Rozmiar po rozwinięciu funkcji: 87,6 tys. instrukcji przed zmianami, 44,6 tys. teraz.
// Na Windows (Direct3D) to nie wystarczyło i tam pracują małe kroki (niżej), ten program zostaje dla pozostałych systemów.
// LEKKI: Opera dostaje tak samo złożony także pokój bez zwrotnicy (obraz ten sam, liczenie ok. 10% wolniejsze, program o jedną trzecią mniejszy).
#if defined(ODSLUCH) && (defined(ZWROTNICA) || defined(LEKKI))
#define JEDNA
#endif
float rowno(uint h,int i,float a){return fract(float(h>>8)/16777216.+float(i)*a);}   // kolejne próbki piksela pokrywają przedział 0..1 równomiernie
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;layout(location=3) out vec4 o3;
void main(){
  vec3 sI=vec3(0.),sS=vec3(0.),sA=vec3(0.),sT=vec3(0.);vec2 sN=vec2(0.);float sD=0.,sR=0.;
  uvec3 hp=pcg3(uvec3(FC,uint(uStart)+977u));rs=hp.x;
  float pix=2.*uTan/uRes.y;
  for(int s=0;s<uSpp;s++){int ix=uStart+s;
    vec2 j=q2(0,ix);j=vec2(j.x<.5?sqrt(2.*j.x)-1.:1.-sqrt(2.-2.*j.x),j.y<.5?sqrt(2.*j.y)-1.:1.-sqrt(2.-2.*j.y))*.9*uJs+uJl;
    vec2 c=((FC+j)*2.-uRes)/uRes.y*uTan-uDol;
    vec3 dir=uF+c.x*uR+c.y*uU;vec2 ld=vec2(rnd(),rnd());ld=sqrt(ld.x)*vec2(cos(6.2831853*ld.y),sin(6.2831853*ld.y))*uLens;
    vec3 ro=uCam+ld.x*uR+ld.y*uU,rd=normalize(uCam+dir*uFocus-ro);
    vec3 tD=vec3(1.),tS=vec3(1.),I=vec3(0.),S=vec3(0.),A=vec3(0.);float pb=0.;bool first=true;
#ifdef JEDNA
    bool faza=false,zT=false;int b=0;vec3 zPu=vec3(0.),zV=vec3(0.),zNg=vec3(0.),zN=vec3(0.),zD=vec3(0.),zI=vec3(0.),zS=vec3(0.);float zMx=0.,zPs=0.,akrT=1.;Mat zM;
    for(int kr=ZERO;kr<2*uMaxB;kr++){
      gP=!faza&&b==0;gPix=pix;Hit h=Hit(0.,0,vec3(0.),vec3(0.,0.,1.));bool hit=false;
      if(!faza||zT)hit=scena(faza?zPu:ro,faza?zD:rd,faza?zMx:1e5,faza,h);
      gP=false;
      if(!faza){akrT=1.;
#else
    for(int b=0;b<uMaxB;b++){
      gP=b==0;gPix=pix;Hit h=Hit(0.,0,vec3(0.),vec3(0.,0.,1.));bool hit=scena(ro,rd,1e5,false,h);gP=false;
      float akrT=1.;
#endif
#ifdef ZWROTNICA
      // Krystaliczna skrzynka akrylowa 5 mm bez szumu losowego i bez drugiego wywołania scena(): analityczny Fresnel + zachowanie energii
      if(first)fAkryl(ro,rd,hit?h.t:1e5,S,akrT);
#endif
      if(!first){                                    // promień trafił w lampę
        for(int i=0;i<4;i++){float g=-dot(rd,lN[i]);if(g<=0.||lQ[i]<=0.)continue;vec3 w=lP[i]-ro;float t=-dot(w,lN[i])/g;if(t<=0.||t>=h.t)continue;
          vec3 q=rd*t-w;if(abs(dot(q,lU[i]))>dot(lU[i],lU[i])||abs(dot(q,lV[i]))>dot(lV[i],lV[i]))continue;
          float pl=lQ[i]*t*t/(g*lA[i]),m=pb*pb/(pb*pb+pl*pl);vec3 e=wzorLampy(i,q)*m;
          if(b>1)e=min(e,vec3(1.5));I+=tD*e;S+=min(tS*e,vec3(12.));}}
      if(!hit){if(first){A=vec3(1.);I=uAmb;sD+=1e4;}else{I+=tD*uAmb;S+=uHdri>0?tS*uAmb*hdri(rd):tS*uAmb*mix(1.,wOdb(rd),smoothstep(5.,60.,pb));}break;}
      vec3 P=ro+rd*h.t,v=-rd,ng=h.n;if(lok(h.id))ng=dW(h.n);
      Mat M=mat(h,h.t*pix/sqrt(max(abs(dot(ng,rd)),.08)),first);
      if(first){if(!uBezEm)S+=M.em;}else if(pb>30.)S+=min(tS*M.em*(n0x(h)?1.:0.),vec3(4.));
      vec3 n=M.n;if(dot(n,v)<.02)n=normalize(n+v*(.02-dot(n,v)+.02));
      if(first){sR+=M.r;A=M.alb;sD+=h.t;sN+=oct(ng);}
      P+=ng*.08;
      float fr=M.f0.x+(1.-M.f0.x)*p5(1.-max(dot(n,v),0.)),ps=M.met?1.:clamp(fr/(fr+(1.-fr)*lum(M.alb)),.12,.88);
      if(first&&!M.met)ps=max(ps,mix(.5,.12,smoothstep(.04,.30,M.r)));   // wysoki połysk: co druga próbka idzie w odbicie, inaczej odbicie ziarni
      // światło bezpośrednie z wylosowanej lampy albo słońca (lekkie scenaCien() — bez raymarchingu i bez stożków nóżek)
      vec2 u=q2(b*2+1,ix);float w=b<2?rowno(b==0?hp.y:hp.z,ix,b==0?.5677644:.4031242):rnd(),acc=uSq;float fd,pdf;vec3 fs;
      bool cTest=false;vec3 cDir=vec3(0.),cI=vec3(0.),cS=vec3(0.);float cMax=0.;
      if(w<uSq){vec3 l=normalize(uSl+.011*(u.x*2.-1.)*normalize(lU[0])+.011*(u.y*2.-1.)*normalize(lV[0]));
        if(dot(ng,l)>0.){float g=-dot(l,lN[0]),t=-dot(lP[0]-P,lN[0])/g;vec3 q=P+l*t-lP[0];vec2 k=vec2(dot(q,lU[0])/dot(lU[0],lU[0]),dot(q,lV[0])/dot(lV[0],lV[0]))*.62; // okno, przez które wpada słońce
          if(t>0.&&max(abs(k.x),abs(k.y))<1.&&szyby(k,vec2(2.,3.))>0.){ev(n,v,l,M,ps,fd,fs,pdf);
            if(pdf>0.){vec3 e=uSe/uSq;if(M.r<.2)fs*=0.;cTest=true;cDir=l;cMax=t;if(first){cI=e*fd*akrT;cS=min(e*fs,vec3(6.))*akrT;}else{vec3 f=min(e*(fd*M.alb+fs),vec3(b>1?1.5:3.));cI=tD*f;cS=tS*f;}}}}
      }else{int L=4;for(int i=0;i<5;i++){acc+=lQ[i];if(w<acc){L=i;break;}}
      vec3 ql=(u.x*2.-1.)*lU[L]+(u.y*2.-1.)*lV[L],q=lP[L]+ql-P;float d2=dot(q,q),d=sqrt(d2);vec3 l=q/d;float cl=-dot(l,lN[L]);
      if(cl>0.&&lQ[L]>0.&&dot(ng,l)>0.){ev(n,v,l,M,ps,fd,fs,pdf);
        if(pdf>1e-12){float pl=lQ[L]*d2/(cl*lA[L]),m=L==4?1.:pl*pl/(pl*pl+pdf*pdf);if(L==4)fs=vec3(0.);
          vec3 e=wzorLampy(L,ql)*m/pl;cTest=true;cDir=l;cMax=d-.3;if(first){cI=e*fd*akrT;cS=min(e*fs,vec3(60.))*akrT;}else{vec3 f=min(e*(fd*M.alb+fs),vec3(b>1?1.5:3.));cI=tD*f;cS=tS*f;}}}}
#ifdef JEDNA
      zPu=P;zV=v;zNg=ng;zN=n;zM=M;zPs=ps;zT=cTest;zD=cDir;zMx=cMax;zI=cI;zS=cS;faza=true;continue;}
      vec3 P=zPu,v=zV,ng=zNg,n=zN;Mat M=zM;float ps=zPs,fd,pdf;vec3 fs;
      if(zT&&!hit){I+=zI;S+=zS;}
      faza=false;
#else
      if(cTest&&!scenaCien(P,cDir,cMax)){I+=cI;S+=cS;}
#endif
      // dalszy bieg promienia
      vec3 ld2=losuj(n,v,M,ps,b==0?rowno(hp.x^hp.z,ix,.5574385):rnd(),q2(b*2+2,ix));if(dot(ld2,ng)<=0.)break;
      ev(n,v,ld2,M,ps,fd,fs,pdf);if(pdf<1e-9)break;
      if(first){tD=vec3(M.met?0.:min(fd/pdf,20.))*akrT;tS=min(fs/pdf,vec3(20.))*akrT;}else{vec3 f=min((fd*M.alb+fs)/pdf,vec3(20.));tD*=f;tS*=f;}
      if(uTlo==2&&b==uMaxB-1){I+=tD*uAmb;S+=tS*uAmb;break;}
      if(b>1){float k=min(max(lum(tD)*lum(A),lum(tS)),.95);if(rnd()>k)break;tD/=k;tS/=k;}
#ifdef JEDNA
      b++;
#endif
      ro=P;rd=ld2;pb=pdf;first=false;}
    I=min(czy(I),vec3(40.));S=min(czy(S),vec3(80.));sI+=I;sS+=S;sA+=A;sT+=I*A+S;}
  float k=1./float(uSpp);
  o0=vec4(sI*k,sN.x*k);o1=vec4(sS*k,sN.y*k);o2=vec4(sA*k,min(sD*k,3e4));o3=vec4(sT*k,sR*k);}
`;

// Plan obrazu: co widać w każdym pikselu (barwa, odległość, kierunek powierzchni) i gdzie ten punkt był w poprzedniej klatce. Bez szumu, zawsze ostry.
const rzut = `
layout(location=0) out vec4 g0;layout(location=1) out vec4 g1;layout(location=2) out vec4 g2;
uniform vec2 uJit;uniform vec3 uCamP,uRP,uUP,uFP;uniform vec2 uDolP;uniform float uGaP;uniform vec2 uRotP;
void main(){vec2 f=gl_FragCoord.xy+uJit,c=(f*2.-uRes)/uRes.y*uTan-uDol;vec3 rd=normalize(uF+c.x*uR+c.y*uU);
  gP=true;gPix=2.*uTan/uRes.y;Hit h=Hit(0.,0,vec3(0.),vec3(0.,0.,1.));bool hit=scena(uCam,rd,1e5,false,h);vec3 A=vec3(1.),n=-rd,P=uCam+rd*1e4;float r=1.,em=0.,d=1e4;
  if(hit){n=h.n;if(lok(h.id))n=dW(n);Mat M=mat(h,h.t*2.*uTan/uRes.y/sqrt(max(abs(dot(n,rd)),.08)),true);A=M.alb;r=M.r;em=M.em.g;d=h.t;P=uCam+rd*h.t;
    if(lok(h.id)){vec3 p=h.p;if(h.id==MASK)p.y+=uGaP-uGa.y;p.y-=uOS;p.xy=vec2(uRotP.x*p.x-uRotP.y*p.y,uRotP.y*p.x+uRotP.x*p.y);p.y+=uOS;P=p;}}
  vec3 w=P-uCamP;float z=max(dot(w,uFP),1.);vec2 q=((vec2(dot(w,uRP),dot(w,uUP))/z+uDolP)/uTan*uRes.y+uRes)*.5;
  g0=vec4(A,r);g1=vec4(min(d,3e4),min(length(w),3e4),(f-q)/uRes);g2=vec4(oct(n),em,float(h.id));}
`;
export const trace = (wn, zw = 0, lekki = false) => wspolne(wn, zw) + (lekki ? '#define LEKKI\n' : '') + sledz, plan = (wn, zw = 0) => wspolne(wn, zw) + rzut;   // wn: pokój odsłuchowy; zw: odsłonięta zwrotnica w podstawie

// ---------- to samo śledzenie w małych krokach (Windows, Direct3D)
// Kompilator Direct3D rozwija cały program razem z pętlami próbek i odbić: na Windows ARM trace(1,1) kompilował się 213 s, a przy pierwszym użyciu kontekst przepadał.
// Tutaj każdy krok jednego odbicia to osobny mały program bez tych pętli, a stan promienia leży w teksturach. Kolejność kroków prowadzi strona/kroki.js:
//   start -> [bryla* -> mat* -> (pierwszy, akryl) -> swiatlo -> cien* -> dodaj -> dalej] x liczba odbić -> koniec -> zlozenie
// Bryła i materiał są podzielone na kolumnę, zwrotnicę i otoczenie, więc wnętrza i zwrotnica nie mnożą programów. Najbliższe trafienie wybiera bufor głębi.
// Wzory i kolejność liczb losowych są te same co w trace(): przy jednej próbce na wywołanie obraz zgadza się z trace(). Zmiana w sledz wymaga tej samej zmiany tutaj.
const krok = (wn, zw, tresc) => wspolne(wn, zw, true) + tresc;
const WEJ = 'uniform highp sampler2D ', PX = 'ivec2 p=ivec2(gl_FragCoord.xy);';
const LOSY = `
uniform int uOdb,uIx,uBaza;
uvec3 hpix(){return pcg3(uvec3(FC,uint(uBaza)+977u));}
float rowno(uint h,int i,float a){return fract(float(h>>8)/16777216.+float(i)*a);}
void rsZ(float a,float b){rs=(uint(a)<<16)|uint(b);}
vec2 rsD(){return vec2(float(rs>>16),float(rs&65535u));}
`;
const kStart = WEJ + `tMaska;` + LOSY + `
layout(location=0) out vec4 s0;layout(location=1) out vec4 s1;layout(location=2) out vec4 s2;layout(location=3) out vec4 s3;
void main(){
  s0=s1=s2=s3=vec4(0.);if(texelFetch(tMaska,ivec2(FC),0).r>.5)return;       // piksel już zbiegł (próbkowanie adaptacyjne)
  uvec3 hp=hpix();rs=hp.x;if(uIx!=uBaza)rs=pcg3(uvec3(hp.x,uint(uIx),7u)).x;int ix=uIx;
  vec2 j=q2(0,ix);j=vec2(j.x<.5?sqrt(2.*j.x)-1.:1.-sqrt(2.-2.*j.x),j.y<.5?sqrt(2.*j.y)-1.:1.-sqrt(2.-2.*j.y))*.9*uJs+uJl;
  vec2 c=((FC+j)*2.-uRes)/uRes.y*uTan-uDol;
  vec3 dir=uF+c.x*uR+c.y*uU;vec2 ld=vec2(rnd(),rnd());ld=sqrt(ld.x)*vec2(cos(6.2831853*ld.y),sin(6.2831853*ld.y))*uLens;
  vec3 ro=uCam+ld.x*uR+ld.y*uU,rd=normalize(uCam+dir*uFocus-ro);vec2 r=rsD();
  s0=vec4(ro,0.);s1=vec4(rd,1.);s2=vec4(1.,1.,1.,r.x);s3=vec4(1.,1.,1.,r.y);}`;
const kStartPlan = `uniform vec2 uJit;
layout(location=0) out vec4 s0;layout(location=1) out vec4 s1;layout(location=2) out vec4 s2;layout(location=3) out vec4 s3;
void main(){vec2 f=FC+uJit,c=(f*2.-uRes)/uRes.y*uTan-uDol;s0=vec4(uCam,0.);s1=vec4(normalize(uF+c.x*uR+c.y*uU),1.);s2=s3=vec4(1.);}`;
// promień: droga (tRo = s0, tRd = s1, w = 1) albo cień (tRo = punkt, tRd = kierunek, w = zasięg); w = 0: nie ma czego liczyć.
// Kolumna rysuje pierwsza i zapisuje każdy piksel (także brak trafienia), otoczenie tylko bliższe trafienia; dzięki temu nie trzeba czyścić buforów
const PROM = WEJ + `tRo,tRd;uniform bool uCien,uPierw;
layout(location=0) out vec4 hA;layout(location=1) out vec4 hB;
`;
const kBryla = PROM + `
void main(){${PX}hA=hB=vec4(0.);gl_FragDepth=1.;vec4 R=texelFetch(tRd,p,0);if(R.w<=0.)return;gP=uPierw;gPix=2.*uTan/uRes.y;Hit h=Hit(1e5,0,vec3(0.),vec3(0.,0.,1.));
  int k=kolumna(texelFetch(tRo,p,0).xyz,R.xyz,1e5,false,h);if(k==0&&h.id==0)return;
  hA=vec4(h.p,h.t);hB=vec4(h.n,k==2?-1.:float(h.id));gl_FragDepth=k>0?0.:h.t*1e-5;}`;
const kBrylaOt = PROM + `
void main(){${PX}vec4 R=texelFetch(tRd,p,0);if(R.w<=0.)discard;gP=uPierw;gPix=2.*uTan/uRes.y;float tm=uCien?R.w:1e5;Hit h=Hit(tm,0,vec3(0.),vec3(0.,0.,1.));vec3 ro=texelFetch(tRo,p,0).xyz;
#if defined(ODSLUCH) || defined(SALON)
  if(!otoczenie(ro,R.xyz,uCien,h))discard;
#else
  if(uCien){if(!otCien(ro,R.xyz,tm))discard;}else if(!otoczenie(ro,R.xyz,false,h))discard;
#endif
  if(uCien){hA=hB=vec4(1.);gl_FragDepth=0.;return;}
  hA=vec4(h.p,h.t);hB=vec4(h.n,float(h.id));gl_FragDepth=h.t*1e-5;}`;
const kCien = PROM + `
void main(){${PX}vec4 R=texelFetch(tRd,p,0);hA=hB=vec4(R.w>0.&&kolCien(texelFetch(tRo,p,0).xyz,R.xyz,R.w)?1.:0.);}`;
const TRAF = WEJ + `s0,s1,s2,s3,hA,hB;
Hit traf(ivec2 p){vec4 a=texelFetch(hA,p,0),b=texelFetch(hB,p,0);return Hit(a.w,int(b.w),a.xyz,b.xyz);}
`;
// materiał: każda część rysuje tylko swoje piksele. Materiały pokoju same losują (losuje = 1), wtedy stan losowania idzie dalej w m2.w i m3.w, inaczej m2.w = -1;
// kolumna ma 12 tekstur drewna i tkanin, więc nie starczyłoby jej jednostek na s2 i s3 (limit 16).
const kMat = (czyje, fn, losuje = 0) => TRAF + LOSY + `uniform bool uPlan;
layout(location=0) out vec4 m0;layout(location=1) out vec4 m1;layout(location=2) out vec4 m2;layout(location=3) out vec4 m3;
void main(){${PX}vec4 R=texelFetch(s1,p,0);if(R.w<=0.)discard;Hit h=traf(p);if(h.id<=0||!(${czyje}))discard;
  ${losuje ? 'rsZ(texelFetch(s2,p,0).w,texelFetch(s3,p,0).w);' : ''}gP=uPlan;vec3 ng=h.n;if(lok(h.id))ng=dW(h.n);bool det=uPlan||uOdb==0;
  float foot=h.t*(2.*uTan/uRes.y)/sqrt(max(abs(dot(ng,R.xyz)),.08));Mat M=matStart(h);${fn}(h,foot,det,M);matKoniec(h,M);vec2 r=${losuje ? 'rsD()' : 'vec2(-1.)'};
  m0=vec4(M.alb,M.r);m1=vec4(M.f0,M.met?1.:0.);m2=vec4(M.n,r.x);m3=vec4(M.em,r.y);}`;
const kPierwszy = TRAF + WEJ + `m0;
layout(location=0) out vec4 f0;layout(location=1) out vec4 f1;
void main(){${PX}f0=f1=vec4(0.);if(texelFetch(s1,p,0).w<=0.)return;Hit h=traf(p);if(h.id<=0){f0=vec4(1.,1.,1.,1e4);return;}
  vec4 a=texelFetch(m0,p,0);f0=vec4(a.rgb,h.t);f1=vec4(oct(lok(h.id)?dW(h.n):h.n),a.w,0.);}`;
const kAkryl = odbicia + TRAF + `
layout(location=0) out vec4 k0;
void main(){${PX}k0=vec4(0.,0.,0.,1.);vec4 R=texelFetch(s1,p,0);if(R.w<=0.)return;Hit h=traf(p);fAkryl(texelFetch(s0,p,0).xyz,R.xyz,h.id>0?h.t:1e5,k0.xyz,k0.w);}`;
const MATW = WEJ + `m0,m1,m2,m3,k0;uniform bool uAk;
Mat matW(ivec2 p){vec4 a=texelFetch(m0,p,0),b=texelFetch(m1,p,0),c=texelFetch(m2,p,0),d=texelFetch(m3,p,0);if(c.w<0.)rsZ(texelFetch(s2,p,0).w,texelFetch(s3,p,0).w);else rsZ(c.w,d.w);Mat M;M.alb=a.rgb;M.r=a.w;M.f0=b.rgb;M.met=b.w>.5;M.n=c.xyz;M.em=d.xyz;return M;}
float szansa(Mat M,vec3 n,vec3 v,bool first){float fr=M.f0.x+(1.-M.f0.x)*p5(1.-max(dot(n,v),0.)),ps=M.met?1.:clamp(fr/(fr+(1.-fr)*lum(M.alb)),.12,.88);
  if(first&&!M.met)ps=max(ps,mix(.5,.12,smoothstep(.04,.30,M.r)));return ps;}
vec3 wygladz(vec3 n,vec3 v){return dot(n,v)<.02?normalize(n+v*(.02-dot(n,v)+.02)):n;}
`;
// światło: lampy trafione po drodze, tło, własne świecenie i wylosowana lampa albo słońce; to ostatnie czeka na wynik cienia
const kSwiatlo = odbicia + TRAF + LOSY + MATW + `
layout(location=0) out vec4 l0;layout(location=1) out vec4 l1;layout(location=2) out vec4 l2;layout(location=3) out vec4 l3;layout(location=4) out vec4 l4;layout(location=5) out vec4 l5;
void main(){${PX}l0=l1=l2=l3=l4=l5=vec4(0.);vec4 q0=texelFetch(s0,p,0),q1=texelFetch(s1,p,0);if(q1.w<=0.)return;
  vec3 ro=q0.xyz,rd=q1.xyz,tD=texelFetch(s2,p,0).xyz,tS=texelFetch(s3,p,0).xyz,I=vec3(0.),S=vec3(0.);float pb=q0.w,akrT=1.;int b=uOdb,ix=uIx;bool first=b==0;Hit h=traf(p);bool hit=h.id>0;
  if(!hit)h.t=1e5;
  if(uAk&&first){vec4 k=texelFetch(k0,p,0);S+=k.xyz;akrT=k.w;}
  if(!first){for(int i=0;i<4;i++){float g=-dot(rd,lN[i]);if(g<=0.||lQ[i]<=0.)continue;vec3 w=lP[i]-ro;float t=-dot(w,lN[i])/g;if(t<=0.||t>=h.t)continue;
      vec3 q=rd*t-w;if(abs(dot(q,lU[i]))>dot(lU[i],lU[i])||abs(dot(q,lV[i]))>dot(lV[i],lV[i]))continue;
      float pl=lQ[i]*t*t/(g*lA[i]),m=pb*pb/(pb*pb+pl*pl);vec3 e=wzorLampy(i,q)*m;
      if(b>1)e=min(e,vec3(1.5));I+=tD*e;S+=min(tS*e,vec3(12.));}}
  if(!hit){if(first)I=uAmb;else{I+=tD*uAmb;S+=uHdri>0?tS*uAmb*hdri(rd):tS*uAmb*mix(1.,wOdb(rd),smoothstep(5.,60.,pb));}l2=vec4(I,0.);l3=vec4(S,0.);return;}
  vec3 P=ro+rd*h.t,v=-rd,ng=h.n;if(lok(h.id))ng=dW(h.n);Mat M=matW(p);
  if(first){if(!uBezEm)S+=M.em;}else if(pb>30.)S+=min(tS*M.em*(n0x(h)?1.:0.),vec3(4.));
  vec3 n=wygladz(M.n,v);P+=ng*.08;float ps=szansa(M,n,v,first);uvec3 hp=hpix();
  vec2 u=q2(b*2+1,ix);float w=b<2?rowno(b==0?hp.y:hp.z,ix,b==0?.5677644:.4031242):rnd(),acc=uSq,fd,pdf;vec3 fs;
  bool cTest=false,slon=w<uSq;vec3 l=vec3(0.),e=vec3(0.);float cMax=0.;int L=4;   // kierunek słońca albo lampy, potem jedno wspólne ev()
  if(slon){l=normalize(uSl+.011*(u.x*2.-1.)*normalize(lU[0])+.011*(u.y*2.-1.)*normalize(lV[0]));
    if(dot(ng,l)>0.){float g=-dot(l,lN[0]),t=-dot(lP[0]-P,lN[0])/g;vec3 q=P+l*t-lP[0];vec2 k=vec2(dot(q,lU[0])/dot(lU[0],lU[0]),dot(q,lV[0])/dot(lV[0],lV[0]))*.62;
      if(t>0.&&max(abs(k.x),abs(k.y))<1.&&szyby(k,vec2(2.,3.))>0.){cTest=true;cMax=t;}}
  }else{for(int i=0;i<5;i++){acc+=lQ[i];if(w<acc){L=i;break;}}
    vec3 ql=(u.x*2.-1.)*lU[L]+(u.y*2.-1.)*lV[L],q=lP[L]+ql-P;float d2=dot(q,q),d=sqrt(d2);l=q/d;float cl=-dot(l,lN[L]);
    if(cl>0.&&lQ[L]>0.&&dot(ng,l)>0.){cTest=true;cMax=d-.3;acc=lQ[L]*d2/(cl*lA[L]);e=wzorLampy(L,ql);}}
  if(cTest){ev(n,v,l,M,ps,fd,fs,pdf);
    if(slon){cTest=pdf>0.;e=uSe/uSq;if(M.r<.2)fs*=0.;}
    else{cTest=pdf>1e-12;float m=L==4?1.:acc*acc/(acc*acc+pdf*pdf);if(L==4)fs=vec3(0.);e=e*m/acc;}
    if(cTest){l0=vec4(l,cMax);l1=vec4(P,0.);
      if(first){l4=vec4(e*fd*akrT,0.);l5=vec4(min(e*fs,vec3(slon?6.:60.))*akrT,0.);}
      else{vec3 f=min(e*(fd*M.alb+fs),vec3(b>1?1.5:3.));l4=vec4(tD*f,0.);l5=vec4(tS*f,0.);}}}
  l2=vec4(I,0.);l3=vec4(S,0.);}`;
const kDodaj = WEJ + `l0,l2,l3,l4,l5,tCien;
layout(location=0) out vec4 i0;layout(location=1) out vec4 i1;
void main(){${PX}bool jasno=texelFetch(l0,p,0).w>0.&&texelFetch(tCien,p,0).r<.5;i0=texelFetch(l2,p,0);i1=texelFetch(l3,p,0);if(jasno){i0+=texelFetch(l4,p,0);i1+=texelFetch(l5,p,0);}}`;
const kDalej = TRAF + LOSY + MATW + WEJ + `f0;
layout(location=0) out vec4 n0;layout(location=1) out vec4 n1;layout(location=2) out vec4 n2;layout(location=3) out vec4 n3;
void main(){${PX}n0=n1=n2=n3=vec4(0.);vec4 q1=texelFetch(s1,p,0);if(q1.w<=0.)return;Hit h=traf(p);if(h.id<=0)return;
  vec3 rd=q1.xyz,P=texelFetch(s0,p,0).xyz+rd*h.t,v=-rd,ng=h.n,tD=texelFetch(s2,p,0).xyz,tS=texelFetch(s3,p,0).xyz;if(lok(h.id))ng=dW(h.n);Mat M=matW(p);int b=uOdb,ix=uIx;bool first=b==0;
  vec3 n=wygladz(M.n,v);P+=ng*.08;float ps=szansa(M,n,v,first),akrT=uAk&&first?texelFetch(k0,p,0).w:1.,fd,pdf;vec3 fs;
  if(b>2){rnd();rnd();}if(b>1)rnd();                                        // te same liczby zużył krok światła
  uvec3 hp=hpix();float w=b==0?rowno(hp.x^hp.z,ix,.5574385):rnd();vec2 u=q2(b*2+2,ix);
  vec3 ld2=losuj(n,v,M,ps,w,u);if(dot(ld2,ng)<=0.)return;
  ev(n,v,ld2,M,ps,fd,fs,pdf);if(pdf<1e-9)return;
  if(first){tD=vec3(M.met?0.:min(fd/pdf,20.))*akrT;tS=min(fs/pdf,vec3(20.))*akrT;}else{vec3 f=min((fd*M.alb+fs)/pdf,vec3(20.));tD*=f;tS*=f;}
  if(b>1&&!(uTlo==2&&b==uMaxB-1)){float k=min(max(lum(tD)*lum(texelFetch(f0,p,0).rgb),lum(tS)),.95);if(rnd()>k)return;tD/=k;tS/=k;}
  vec2 r=rsD();n0=vec4(P,pdf);n1=vec4(ld2,1.);n2=vec4(tD,r.x);n3=vec4(tS,r.y);}`;
// zamknięte wnętrza: światło, które zostałoby po ostatnim odbiciu
const kKoniec = WEJ + `s1,s2,s3;
layout(location=0) out vec4 i0;layout(location=1) out vec4 i1;
void main(){${PX}if(texelFetch(s1,p,0).w<=0.)discard;i0=vec4(texelFetch(s2,p,0).rgb*uAmb,0.);i1=vec4(texelFetch(s3,p,0).rgb*uAmb,0.);}`;
const kZlozenie = WEJ + `i0,i1,f0,f1;uniform vec2 uKaf;   // rysuje już do bufora zdjęcia, więc kafel zaczyna się w uKaf
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;layout(location=3) out vec4 o3;
void main(){ivec2 p=ivec2(gl_FragCoord.xy-uKaf);vec3 I=min(czy(texelFetch(i0,p,0).rgb),vec3(40.)),S=min(czy(texelFetch(i1,p,0).rgb),vec3(80.));vec4 a=texelFetch(f0,p,0),n=texelFetch(f1,p,0);
  o0=vec4(I,n.x);o1=vec4(S,n.y);o2=vec4(a.rgb,min(a.w,3e4));o3=vec4(I*a.rgb+S,n.z);}`;
const kZlozPlan = WEJ + `s1,hA,hB,m0,m3;uniform vec2 uKaf,uJit;
layout(location=0) out vec4 g0;layout(location=1) out vec4 g1;layout(location=2) out vec4 g2;
uniform vec3 uCamP,uRP,uUP,uFP;uniform vec2 uDolP;uniform float uGaP;uniform vec2 uRotP;
void main(){ivec2 p=ivec2(gl_FragCoord.xy-uKaf);vec2 f=gl_FragCoord.xy+uJit;vec3 rd=texelFetch(s1,p,0).xyz;vec4 a=texelFetch(hA,p,0),b=texelFetch(hB,p,0);Hit h=Hit(a.w,max(int(b.w),0),a.xyz,b.xyz);
  vec3 A=vec3(1.),n=-rd,P=uCam+rd*1e4;float r=1.,em=0.,d=1e4;
  if(h.id>0){n=h.n;if(lok(h.id))n=dW(n);vec4 M=texelFetch(m0,p,0);A=M.rgb;r=M.w;em=texelFetch(m3,p,0).g;d=h.t;P=uCam+rd*h.t;
    if(lok(h.id)){vec3 p=h.p;if(h.id==MASK)p.y+=uGaP-uGa.y;p.y-=uOS;p.xy=vec2(uRotP.x*p.x-uRotP.y*p.y,uRotP.y*p.x+uRotP.x*p.y);p.y+=uOS;P=p;}}
  vec3 w=P-uCamP;float z=max(dot(w,uFP),1.);vec2 q=((vec2(dot(w,uRP),dot(w,uUP))/z+uDolP)/uTan*uRes.y+uRes)*.5;
  g0=vec4(A,r);g1=vec4(min(d,3e4),min(length(w),3e4),(f-q)/uRes);g2=vec4(oct(n),em,float(h.id));}`;
const kMaska = `precision highp float;precision highp sampler2D;uniform sampler2D tPrev;layout(location=0) out vec4 o;void main(){if(texelFetch(tPrev,ivec2(gl_FragCoord.xy),0).r>=0.)discard;o=vec4(1.);}`;
// nazwa -> treść programu; wspólne są potrzebne zawsze, reszta zależnie od wnętrza i zwrotnicy (kroki.js: CZESCI)
export const kroki = {
  start: () => krok(0, 0, kStart), startPlan: () => krok(0, 0, kStartPlan), pierwszy: () => krok(0, 0, kPierwszy), swiatlo: () => krok(0, 0, kSwiatlo), dodaj: () => krok(0, 0, kDodaj), dalej: () => krok(0, 0, kDalej),
  koniec: () => krok(0, 0, kKoniec), zlozenie: () => krok(0, 0, kZlozenie), zlozPlan: () => krok(0, 0, kZlozPlan), maska: () => kMaska,
  brylaKolumna: () => krok(0, 0, kBryla), brylaZwrotnica: () => krok(0, 1, kBryla), cienKolumna: () => krok(0, 0, kCien), brylaStudio: () => krok(0, 0, kBrylaOt), brylaPokoj: () => krok(1, 0, kBrylaOt), brylaSalon: () => krok(2, 0, kBrylaOt),
  matKolumna: () => krok(0, 0, kMat('idKol(h.id)', 'matKol')), matZwrotnica: () => krok(0, 1, kMat('idZw(h.id)', 'matZw')), matStudio: () => krok(0, 0, kMat('idTlo(h.id)', 'matTlo')),
  matPokoj: () => krok(1, 0, kMat('!idKol(h.id)&&!idZw(h.id)', 'matPokoj', 1)), matSalon: () => krok(2, 0, kMat('!idKol(h.id)&&!idZw(h.id)', 'matPokoj')), akryl: () => krok(0, 1, kAkryl)};

// Pamięć światła: dokłada nową próbkę do tego, co wiadomo z poprzednich klatek o tym samym punkcie sceny
export const pamiec = head + `
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;layout(location=3) out vec4 o3;
uniform vec2 uJl;uniform sampler2D t0,t1,t2,t3,g1,h0,h1,h2;uniform float uCap,uKl,uStart0;uniform bool uRusza;
void main(){ivec2 p=ivec2(gl_FragCoord.xy),R=textureSize(t0,0)-1;vec2 uv=gl_FragCoord.xy/vec2(R+1);
  vec4 a=texelFetch(t0,p,0),b=texelFetch(t1,p,0);float d=texelFetch(t2,p,0).a,r=texelFetch(t3,p,0).a;vec3 n=nor(vec2(a.a,b.a));
  vec3 ma=vec3(0.),mb=ma,va=ma,vb=ma,xa=ma,xb=ma;float w=0.;
  for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ivec2 q=clamp(p+ivec2(x,y),ivec2(0),R);vec4 A=texelFetch(t0,q,0),B=texelFetch(t1,q,0);
    if(x!=0||y!=0){xa=max(xa,A.rgb);xb=max(xb,B.rgb);}
    float k=dot(n,nor(vec2(A.a,B.a)))>.8?1.:.02;ma+=k*A.rgb;mb+=k*B.rgb;va+=k*A.rgb*A.rgb;vb+=k*B.rgb*B.rgb;w+=k;}
  a.rgb=min(a.rgb,xa*4.);b.rgb=min(b.rgb,xb*4.);ma/=w;mb/=w;va=sqrt(max(va/w-ma*ma,0.));vb=sqrt(max(vb/w-mb*mb,0.));
  vec4 G=texelFetch(g1,ivec2((uv+uJl/vec2(R+1))*vec2(textureSize(g1,0))),0);vec2 S=vec2(textureSize(h0,0)),x=(uv-G.zw)*S-.5,f=fract(x);ivec2 i0=ivec2(floor(x));
  float tol=G.y*.012+min(abs(dFdx(d))+abs(dFdy(d)),G.y*.06);vec3 ha=vec3(0.),hb=ha;vec2 hn=vec2(0.);float s=0.;
  if(uCap>0.)for(int i=0;i<4;i++){ivec2 q=i0+ivec2(i&1,i>>1);if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,ivec2(S))))continue;
    vec4 A=texelFetch(h0,q,0),B=texelFetch(h1,q,0),C=texelFetch(h2,q,0);if(abs(C.a-G.y)>tol||uRusza&&dot(n,nor(vec2(A.a,B.a)))<.7)continue;
    float k=((i&1)==1?f.x:1.-f.x)*((i>>1)==1?f.y:1.-f.y)+1e-3;ha+=k*czy(A.rgb);hb+=k*czy(B.rgb);hn+=k*(uStart0>0.?vec2(uStart0):C.rg);s+=k;}
  if(s>.02){ha/=s;hb/=s;hn/=s;}else hn=vec2(0.);
  hn=min(hn,vec2(uCap,uRusza?mix(2.,uCap,smoothstep(.04,.45,r)):uCap));
  if(uKl>0.){ha=clamp(ha,ma-uKl*va,ma+uKl*va);hb=clamp(hb,mb-uKl*vb,mb+uKl*vb);}
  o0=vec4(mix(ha,a.rgb,1./(hn.x+1.)),a.a);o1=vec4(mix(hb,b.rgb,1./(hn.y+1.)),b.a);o2=vec4(hn+1.,r,d);o3=vec4(clamp(vec2(lum(va)/(lum(ma)+1e-4),lum(vb)/(lum(mb)+1e-3)),.08,2.5),0.,0.);}
`;

// Odszumianie: rozmywa samo światło (bez rysunku drewna), z poszanowaniem krawędzi. Słabnie wraz z liczbą próbek.
export const filtr = head + `
layout(location=0) out vec4 a;layout(location=1) out vec4 b;
uniform sampler2D t0,t1,t2,t3;uniform int uK;uniform float uSig,uWl;uniform bool uPer;
void main(){ivec2 p=ivec2(gl_FragCoord.xy),R=textureSize(t0,0)-1;
  vec4 A[9],B[9];float D[9];float mA=0.,mB=0.;
  for(int i=0;i<9;i++){ivec2 q=clamp(p+ivec2(i%3-1,i/3-1)*uK,ivec2(0),R);A[i]=texelFetch(t0,q,0);B[i]=texelFetch(t1,q,0);D[i]=texelFetch(t2,q,0).a;A[i].rgb=czy(A[i].rgb);B[i].rgb=czy(B[i].rgb);}
  vec4 C=texelFetch(t2,p,0);vec2 sg=vec2(uSig),wl=vec2(uWl);float ro=uPer?C.b:texelFetch(t3,p,0).a;if(uPer){sg*=texelFetch(t3,p,0).rg*inversesqrt(C.rg);wl=min(vec2(1.),C.rg/24.);}
  if(uK==1){float m=0.;vec3 z=vec3(0.);for(int i=0;i<9;i++)if(i!=4&&lum(A[i].rgb)>m){m=lum(A[i].rgb);z=A[i].rgb;}if(lum(A[4].rgb)>m*1.15)A[4].rgb=z;m=0.;for(int i=0;i<9;i++)if(i!=4&&lum(B[i].rgb)>m){m=lum(B[i].rgb);z=B[i].rgb;}if(lum(B[4].rgb)>m*1.15)B[4].rgb=z;
    if(ro<.2){m=1e9;for(int i=0;i<9;i++)if(i!=4&&lum(B[i].rgb)<m){m=lum(B[i].rgb);z=B[i].rgb;}if(lum(B[4].rgb)<m*.96)B[4].rgb=z;}} // samotne jasne piksele, a w ostrych odbiciach także samotne ciemne
  vec3 n=nor(vec2(A[4].a,B[4].a));float d=D[4],gx=min(abs(D[5]-d),abs(D[3]-d)),gy=min(abs(D[7]-d),abs(D[1]-d));
  float W[9];float s=0.,sb0=sg.y*mix(.4,.7,smoothstep(.06,.4,ro));if(ro<.2&&!uPer){if(uK<=2){wl.y*=.4;sb0=min(sb0*1.8,.22);}else sb0*=.55;} // w wysokim połysku szum znika z najbliższych pikseli, a odbicia zostają ostre

  for(int i=0;i<9;i++){vec2 o=abs(vec2(i%3-1,i/3-1));float k=(o.x>0.?.5:1.)*(o.y>0.?.5:1.);
    k*=pow(max(dot(n,nor(vec2(A[i].a,B[i].a))),0.),64.)*exp(-abs(D[i]-d)/(dot(o,vec2(gx,gy))*1.5+d*.0012));W[i]=k;s+=k;mA+=k*lum(A[i].rgb);mB+=k*lum(B[i].rgb);}
  mA=mix(mA/s,lum(A[4].rgb),wl.x);mB=mix(mB/s,lum(B[4].rgb),wl.y); // im więcej próbek, tym bardziej ufamy samemu pikselowi
  vec3 sa=vec3(0.),sb=vec3(0.);float wa=0.,wb=0.;
  for(int i=0;i<9;i++){float x=W[i]*exp(-abs(lum(A[i].rgb)-mA)/(sg.x*mA+1e-3)),y=W[i]*exp(-abs(lum(B[i].rgb)-mB)/(sb0*mB+5e-4));
    sa+=x*A[i].rgb;wa+=x;sb+=y*B[i].rgb;wb+=y;}
  a=vec4(sa/max(wa,1e-6),A[4].a);b=vec4(sb/max(wb,1e-6),B[4].a);}
`;

// Wywołanie zdjęcia: odwzorowanie tonów Khronos PBR Neutral, jak w skrypcie
const tony = `uniform float uStopa;
vec3 neutral(vec3 c){float s=.80-.04*uStopa,x=min(c.r,min(c.g,c.b)),f=x<.08?x-6.25*x*x:.04;c-=f*uStopa;float p=max(c.r,max(c.g,c.b));if(p<s)return c;
  float d=1.-s,q=1.-d*d/(p+d-s);c*=q/p;return mix(c,vec3(q),1.-1./(.15*(p-q)+1.));}
vec3 srgb(vec3 c){c=neutral(max(c,0.));return mix(c*12.92,1.055*pow(max(c,1e-6),vec3(1./2.4))-.055,step(.0031308,c));}
`;
export const wywolaj = head + tony + `
out vec4 o;uniform sampler2D t0,t1,t2,t3,r0,r1;uniform float uPas;uniform bool uIsk;
vec3 zl(ivec2 p){return texelFetch(t0,p,0).rgb*texelFetch(t2,p,0).rgb+texelFetch(t1,p,0).rgb;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);
  // na krawędziach iloczyn średnich to nie średnia iloczynu: popraw rozproszone światło o stosunek z surowych próbek
  vec3 al=texelFetch(t2,p,0).rgb,c=texelFetch(t1,p,0).rgb+texelFetch(t0,p,0).rgb*al*clamp((max(texelFetch(t3,p,0).rgb-texelFetch(r1,p,0).rgb,0.)+1e-4)/(texelFetch(r0,p,0).rgb*al+1e-4),.15,6.);
  if(uIsk){ivec2 R=textureSize(t0,0)-1;float m=0.;for(int i=0;i<9;i++)if(i!=4)m=max(m,lum(zl(clamp(p+ivec2(i%3-1,i/3-1),ivec2(0),R))));float l=lum(c);if(l>m*1.6+.01)c*=(m*1.2+.01)/l;} // iskry
  if(uPas>0.){ivec2 R=textureSize(t0,0)-1;vec3 a=vec3(1e3),b=vec3(0.);for(int i=0;i<9;i++){if(i==4)continue;vec3 q=zl(clamp(p+ivec2(i%3-1,i/3-1),ivec2(0),R));a=min(a,q);b=max(b,q);}c=mix(c,clamp(c,a,b),uPas);}
  c=srgb(c);
  float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  o=vec4(clamp(c+(h-.5)/255.,0.,1.),1.);}
`;

// Klatka ruchu: oszczędnie policzone światło nałożone na ostry plan obrazu
export const zloz = head + tony + `
out vec4 o;uniform sampler2D t0,t1,t2,g0,g1,g2;
void main(){ivec2 p=ivec2(gl_FragCoord.xy),R=textureSize(g1,0)-1;vec4 A=texelFetch(g0,p,0),N=texelFetch(g2,p,0);float d=texelFetch(g1,p,0).x;vec3 n=nor(N.xy);
  #define D(X,Y) abs(texelFetch(g1,clamp(p+ivec2(X,Y),ivec2(0),R),0).x-d)
  vec2 S=vec2(textureSize(t0,0)),x=gl_FragCoord.xy/vec2(R+1)*S-.5,f=fract(x);ivec2 i0=ivec2(floor(x)),T=ivec2(S)-1;
  float gd=min(D(1,0),D(-1,0))+min(D(0,1),D(0,-1)),tol=d*.0025+gd*float(R.x)/S.x;vec3 I=vec3(0.),Q=I;float s=0.;
  for(int k=0;k<2;k++){if(k==1&&s>.02)break;I*=0.;Q*=0.;s=0.;int r=k==0?0:1;
    for(int j=-r;j<=1+r;j++)for(int i=-r;i<=1+r;i++){ivec2 q=clamp(i0+ivec2(i,j),ivec2(0),T);vec4 a=texelFetch(t0,q,0),b=texelFetch(t1,q,0);vec2 e=abs(vec2(i,j)-f);
      float w=k==0?(1.-e.x)*(1.-e.y):exp(-dot(e,e));w=w*exp(-abs(texelFetch(t2,q,0).a-d)/tol)*pow(max(dot(n,nor(vec2(a.a,b.a))),0.),24.)+(k==1?1e-5:0.);I+=w*a.rgb;Q+=w*b.rgb;s+=w;}}
  s=max(s,1e-9);vec3 c=I/s*A.rgb+Q/s;if(N.z>0.)c=N.z*vec3(.96,1.,1.03);o=vec4(srgb(c),1.);}
`;
// Wygładzanie krawędzi i resztek szumu przez uśrednianie kolejnych klatek z uwzględnieniem ruchu
export const wygladz = head + `
out vec4 o;uniform sampler2D tC,tH,g1;uniform float uCap,uKl,uStart0;
vec4 hist(vec2 u,vec2 S){vec2 x=u*S,c=floor(x-.5)+.5,f=x-c,f2=f*f,f3=f2*f,w0=f2-.5*(f3+f),w1=1.5*f3-2.5*f2+1.,w3=.5*(f3-f2),w2=1.-w0-w1-w3,w=w1+w2,t=(c+w2/w)/S,a=(c-1.)/S,b=(c+2.)/S;
  vec4 r=texture(tH,vec2(t.x,a.y))*w.x*w0.y+texture(tH,vec2(a.x,t.y))*w0.x*w.y+texture(tH,t)*w.x*w.y+texture(tH,vec2(b.x,t.y))*w3.x*w.y+texture(tH,vec2(t.x,b.y))*w.x*w3.y;
  return r/(w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),R=textureSize(tC,0)-1;vec3 c=texelFetch(tC,p,0).rgb,m=vec3(0.),v=m,mn=c,mx=c;float dm=1e9;vec2 mv=vec2(0.);
  for(int i=0;i<9;i++){ivec2 q=clamp(p+ivec2(i%3-1,i/3-1),ivec2(0),R);vec3 k=texelFetch(tC,q,0).rgb;m+=k;v+=k*k;mn=min(mn,k);mx=max(mx,k);vec4 g=texelFetch(g1,q,0);if(g.x<dm){dm=g.x;mv=g.zw;}}
  m/=9.;v=sqrt(max(v/9.-m*m,0.));vec2 u=gl_FragCoord.xy/vec2(R+1)-mv;float n=0.;vec3 h=c;
  if(uCap>0.&&all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.)))){vec4 H=hist(u,vec2(textureSize(tH,0)));h=uKl>0.?clamp(H.rgb,max(mn,m-uKl*v)-.004,min(mx,m+uKl*v)+.004):H.rgb;n=min(uStart0>0.?uStart0:max(H.a,1.),uCap);}
  o=vec4(czy(mix(h,c,1./(n+1.))),n+1.);}
`;
export const pokaz = head + `
out vec4 o;uniform sampler2D tA,tA2,tB;uniform float uMix,uMix2;uniform vec2 uCan;
void main(){vec2 u=gl_FragCoord.xy/uCan;vec3 c=uMix<1.?texture(tA,u).rgb:vec3(0.);if(uMix2>0.)c=mix(c,texture(tA2,u).rgb,uMix2);
  if(uMix<1.)c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;if(uMix>0.)c=mix(c,texture(tB,u).rgb,uMix);o=vec4(c,1.);}
`;

// Próbkowanie adaptacyjne (K06). Trzy lekkie przebiegi wokół mT; żaden nie dokłada tekstury do mT (w odsłuchu 16/16 jednostek zajętych).
// Bufor stat (RG32F): r = M2 (ważona suma kwadratów odchyleń jasności partii próbek, Welford), g = cnt (dokładna liczba próbek piksela).
// tAcc = acc.o3, czyli średnia I·A+S; tPrev = jasność średniej sprzed przebiegu (R32F) albo -1 = piksel zbiegł, do oznaczenia w szablonie.
// Przed przebiegiem: jasność średniej i ocena zbieżności. Błąd mierzony tam, gdzie widać obraz: w jasności sRGB i dla średniej bloku 3×3
// (odszumianie i tak uśrednia co najmniej tyle; tak liczy błąd na blokach „hierarchical automatic stopping condition”, na której opiera się Cycles).
// Blok zbiegł, gdy błąd standardowy jego średniej w sRGB < uProg · jasność sRGB (+ drobny próg bezwzględny dla czerni).
// Piksel zbiegł, gdy zbiegły wszystkie 9 bloków, które go zawierają (dylatacja 3×3 jak w Cycles), i ma >= uNmin próbek.
// Wariancja próbki ≈ M2/(B-1); B piksela = cnt · uB/uN (dokładne dla pikseli jeszcze liczonych, przybliżone dla już zatrzymanych).
export const adaptPrzed = head + `
out vec4 o;uniform sampler2D tAcc,tStat;uniform float uB,uN,uProg,uNmin;uniform bool uOcen;
float sr(float m){return m<.0031308?m*12.92:1.055*pow(m,1./2.4)-.055;}
float dsr(float m){return m<.0031308?12.92:1.055/2.4*pow(m,1./2.4-1.);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),R=textureSize(tAcc,0)-1;float m0=lum(texelFetch(tAcc,p,0).rgb);bool z=uOcen&&texelFetch(tStat,p,0).g>=uNmin;
  if(z){float invN=1./max(uN,1.);
    for(int b=0;b<9&&z;b++){int bx=b%3-2,by=b/3-2;float m=0.,v=0.;
      for(int j=0;j<9;j++){ivec2 q=clamp(p+ivec2(bx+j%3,by+j/3),ivec2(0),R);vec2 s=texelFetch(tStat,q,0).rg;float c=max(s.g,1.);
        m+=max(lum(texelFetch(tAcc,q,0).rgb),0.);v+=max(s.r,0.)/(max(c*uB*invN-1.,1.)*c);}   // błąd² średniej piksela = wariancja/cnt
      m/=9.;z=sqrt(v)/9.*dsr(m)<uProg*sr(m)+1e-4;}}
  o=vec4(z?-1.:m0,0.,0.,1.);}
`;
// Przebieg bez oceny (ocena jest co kilka przebiegów): tylko jasność średniej sprzed przebiegu.
export const adaptJas = head + `
out vec4 o;uniform sampler2D tAcc;
void main(){o=vec4(lum(texelFetch(tAcc,ivec2(gl_FragCoord.xy),0).rgb),0.,0.,1.);}
`;
// Oznaczenie zbiegłych pikseli w szablonie (stencil = 1, bez zapisu koloru) w acc i w stat: odtąd mT i adaptStat je pomijają.
export const adaptZnacz = head + `
out vec4 o;uniform sampler2D tPrev;
void main(){if(texelFetch(tPrev,ivec2(gl_FragCoord.xy),0).r>=0.)discard;o=vec4(0.);}
`;
// Po przebiegu mT: jasność nowej partii z różnicy średnich x = ((n+w)·nowa − n·stara)/w, ważony Welford.
// Mieszanie addytywne (One, One) w stat: M2 += w(x−stara)(x−nowa), cnt += w. Szablon stat pomija zbiegłe piksele, więc cnt jest dokładne.
export const adaptStat = head + `
out vec4 o;uniform sampler2D tAcc,tPrev;uniform float uN,uW;
void main(){ivec2 p=ivec2(gl_FragCoord.xy);float a=texelFetch(tPrev,p,0).r,b=lum(texelFetch(tAcc,p,0).rgb),x=((uN+uW)*b-uN*a)/uW;
  o=a<0.?vec4(0.):vec4(uW*(x-a)*(x-b),uW,0.,0.);}
`;
