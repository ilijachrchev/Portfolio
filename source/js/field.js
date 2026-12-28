import { S, clamp, lerp, seg, E, scene, loadBitmap, caps, rng } from './core.js'
import { CODE } from './code.js'
import { EIGHT, eight } from './eight.js'

// One picture that never cuts. The bay of Koper printed in dots, with the Alps, the old town, the
// port and the beach. At sunset the dots turn into characters, the characters into real hackathon
// code, the O is the world, its night side is the sky of 8x, and the 8 falls over into infinity.
const SH = 1308, SW = 1360, KS = SW / 1800
const L = { alps: [0, 196, 196, 180], hills: [392, 445, 53, 370], head: [498, 558, 60, 366], town: [618, 746, 128, 276], beach: [874, 1091, 217, 726] } // tone row, mask row, height, first source row
const V4 = a => `vec4(${a.map(v => v.toFixed(1)).join(',')})`
const NOISE = `
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float r=0.,a=.5; for(int i=0;i<4;i++){ r+=a*vn(p); p=p*2.03+vec2(17.3,9.1); a*=.5; } return r/.94; }
vec3 C(float a,float b,float c){ return vec3(a,b,c)/255.; }`
// places where text sits stay quiet
const CALM = `
uniform vec4 uBox[8]; uniform float uBa[8];
float calm(vec2 P,float f){ float m=0.; for(int i=0;i<8;i++){ float w=uBa[i]; if(w<=0.) continue; vec4 b=uBox[i]; vec2 q=max(max(b.xy-P,P-b.zw),0.); m=max(m,(1.-smoothstep(0.,1.,length(q/vec2(1.3,.8))/f))*w); } return m; }`
// the grid of characters. uG: progress, row offset left, row offset right, columns.  uGs: cell w,h, first x, chars in a column
const CELL = `
uniform vec4 uG,uGs;
vec2 cellOf(vec2 P,out vec2 f,out vec2 cell,out float bl){ float cw=uGs.w*uGs.x; bl=clamp(floor((P.x-uGs.z)/cw),0.,uG.w-1.); float sh=bl<.5?uG.y:uG.z; vec2 Q=vec2(P.x-uGs.z-bl*cw,P.y-sh)/uGs.xy; cell=floor(Q); f=fract(Q); return vec2(uGs.z+bl*cw,sh)+(cell+.5)*uGs.xy; }
float flip(vec2 c,float a,float s){ return clamp((a*2.05-abs(c.y-uC.x)/uF.y*.95-abs(c.x/uF.x-.5)*.4-h1(floor(c)+s)*.42)/.22,0.,1.); }`

// ---- 1. how much ink does each dot get. runs once per dot, not once per pixel
const QUAD = 'in vec2 a; void main(){ gl_Position=vec4(a*2.-1.,0.,1.); }'
const TONE = `
uniform sampler2D uSheet,uWord; uniform vec4 uF,uC,uSun,uPar; uniform float uT,uFront,uBase; out vec4 o;
// uF: screen w,h, dot pitch, scene width.  uC: horizon y, centre u, day to dusk, how far the beach has come.  uPar: pointer x,y, dolly
${NOISE}${CALM}
vec2 lay(float u,float row,vec4 m){ float h=(row-m.w)*${KS.toFixed(5)}; if(h<1.||h>m.z-1.2||u<.002||u>.998) return vec2(0.); return vec2(textureLod(uSheet,vec2(u,(m.x+h)/${SH}.),.8).r, smoothstep(.30,.70,textureLod(uSheet,vec2(u,(m.y+h)/${SH}.),.8).r)); }
const vec4 ALPS=${V4(L.alps)},HILLS=${V4(L.hills)},HEAD=${V4(L.head)},TOWN=${V4(L.town)},BEACH=${V4(L.beach)};
float rowOf(float y,float k){ return 429.-(uC.x-y)/uF.w*1800./(k*uPar.w); }
void main(){
  vec2 ij=floor(gl_FragCoord.xy); float s=uF.z; vec2 P=vec2((ij.x+.5+.5*mod(ij.y,2.))*s,(ij.y+.5)*s*.8660254); float SC=uF.w*uPar.z;
  float X=(P.x-uF.x*.5)/SC+uC.y; float hy=uC.x; vec2 mp=uPar.xy;
  if(uFront>.5){ // pebbles, and the foam that runs up to them
    float bx=(P.x-uF.x*.5)/SC+.5+mp.x*.016, row=1013.-(uF.y*1.045+mp.y*8.+uC.w-P.y)/(SC*uPar.w)*1800.; vec2 b=lay(bx,row,BEACH);
    float reach=13.+9.*sin(uT*.55+bx*9.)+5.*sin(uT*.9+bx*23.); vec2 dn=lay(bx,row+reach,BEACH),dn2=lay(bx,row+reach+30.+8.*sin(uT*.4+bx*14.),BEACH),up=lay(bx,row-15.-reach*.4,BEACH);
    float n=fb(vec2(bx*150.,row*.11-uT*.35)); float foam=dn.y*(1.-b.y)*smoothstep(.34,.62,n+.10)+dn2.y*(1.-dn.y)*(1.-b.y)*smoothstep(.56,.72,n)*.9; foam=clamp(foam,0.,1.);
    float sh=1.-b.x, wet=1.-up.y; float ink=mix(.10,.98,pow(sh,1.12)); ink=mix(ink,min(1.,ink*1.25+.22),wet*.75);
    float e=min(uF.y-34.,uF.y*1.045+uC.w-12.), deep=smoothstep(e-uF.y*.136-(uF.y-34.-e)*.4,e,P.y); ink=mix(ink,1.,deep*(e<uF.y-35.?1.:.93)); // the shore runs into the dark, the timeline sits there
    float a=max(b.y,foam); o=vec4(mix(.03,ink,b.y),mix(.1,max(mix(.80,1.,sh),deep),b.y)*.5,b.y,a); return; }
  float up=(hy-P.y)/uF.w; float ink,c;
  // sky: almost empty at the top, where the text sits
  float t=clamp((hy-P.y)/hy,0.,1.); float cl=fb(vec2(X*5.-uT*.008,t*9.+uT*.005)); ink=mix(.26,.020,smoothstep(.0,.62,t))+(.17*smoothstep(.48,.80,cl))*smoothstep(1.,.35,t)*smoothstep(.0,.25,t); c=.05;
  float ds=length(P-uSun.xy); ink*=smoothstep(uSun.z*.9,uSun.z*2.6,ds)*.8+.2; if(ds<uSun.z*1.02){ ink=smoothstep(uSun.z*1.02,uSun.z*.90,ds); c=2.; }
  if(P.y<hy+s){
    vec2 a=lay(X+mp.x*.0045,rowOf(P.y,1.42),ALPS); float sh=1.-a.x, hb=clamp(up/.19,0.,1.);
    float ia=mix(.03,.84,smoothstep(.10,.92,sh)); ia=mix(ia,ia*.55+.10,1.-smoothstep(.0,.55,hb)); ink=mix(ink,ia,a.y); c=mix(c,.10+.30*sh+.10*(1.-hb),a.y);
    float m1=smoothstep(.40,.74,fb(vec2(X*4.2-uT*.026,up*17.+uT*.014)))*exp(-max(up,0.)*15.)*1.15+smoothstep(.52,.80,fb(vec2(X*3.+uT*.017+7.,up*30.)))*smoothstep(.17,.06,up)*.7; ink*=1.-clamp(m1,0.,.96);
    // mist gathers wherever there is something to read
    float q=calm(P,uF.y*.15); q=clamp(q*1.35+(fb(vec2(X*8.-uT*.02,up*26.))-.60)*1.7*step(.001,q)*(1.-q),0.,1.); ink*=1.-(c>1.9?smoothstep(.15,.7,q):q*mix(.97,.80,a.y));
    vec2 h=lay(X+mp.x*.008,rowOf(P.y,1.30),HILLS); sh=1.-h.x; ink=mix(ink,mix(.30,.80,sh),h.y); c=mix(c,.34+.24*sh,h.y);
    float m2=smoothstep(.44,.72,fb(vec2(X*7.+uT*.033,up*46.)))*exp(-max(up,0.)*38.); ink*=1.-clamp(m2,0.,.9);
    vec2 g=lay(X+mp.x*.015,rowOf(P.y,1.16),HEAD); sh=1.-g.x; ink=mix(ink,mix(.60,1.,sh),g.y); c=mix(c,.70+.26*sh,g.y);
    vec2 w=lay(X+mp.x*.012,rowOf(P.y,1.16),TOWN); sh=1.-w.x; ink=mix(ink,smoothstep(.26,.80,sh),w.y); c=mix(c,.58+.38*sh,w.y);
  }
  // the bay
  float sea=smoothstep(hy-.5,hy+s*.6,P.y);
  if(sea>0.){
    float d=(P.y-hy)/uF.w, z=1./(d+.012); float wob=(fb(vec2(X*26.,d*230.+uT*.5))-.5);
    float si=mix(.46,.98,smoothstep(.0,.20,d)), sc=mix(.34,1.,smoothstep(.0,.24,d));
    float ry=hy-(P.y-hy)*.92, rx=X+wob*.012*(1.+d*20.); vec2 ra=lay(rx,rowOf(ry,1.42),ALPS), rt=lay(rx,rowOf(ry,1.16),TOWN), rh=lay(rx,rowOf(ry,1.16),HEAD); float k=exp(-d*7.);
    si=mix(si,si*.70+.02,(1.-ra.y)*k*.8); si=mix(si,mix(.38,.92,1.-ra.x),ra.y*k*.55); si=mix(si,mix(.25,1.,1.-rt.x),rt.y*k*.7); si=mix(si,1.,rh.y*k*.55);
    float n1=fb(vec2(X*mix(70.,22.,smoothstep(.0,.2,d)),d*330.-uT*.55)), n2=vn(vec2(X*160.+uT*.5,d*620.+uT*.8)); float gl=smoothstep(.56,.80,n1)*(.45+.9*n2);
    float px=(P.x-uSun.x)/uF.w, path=exp(-px*px/pow(.018+d*.34,2.)); si*=1.-clamp(gl*(.30+.95*path)+path*.16*smoothstep(.35,.7,n1),0.,.97);
    float sw=sin(z*1.05+uT*.55+wob*5.+X*3.); si*=1.-.20*smoothstep(.72,1.,sw)*smoothstep(.03,.10,d); // long swells, closer together far away
    if(P.y>uBase){ vec2 q=vec2(P.x+wob*26.,uBase-(P.y-uBase)*.95)/uF.xy; float w=texture(uWord,q).a*exp(-(P.y-uBase)/uF.y*11.); si=mix(si,.05,w*.62*(.6+.6*n1)); } // the word shows in the water
    ink=mix(ink,si,sea); c=mix(c,sc,sea);
  }
  // two sails and a freighter, far out
  for(int i=0;i<3;i++){ float fi=float(i), sp=i==2?.0035:.006+.002*fi, ux=fract(.17+fi*.29+uT*sp*(i==1?-1.:1.)), bx=(ux*1.3-.15-uC.y)*SC+uF.x*.5, by=hy+(i==2?.006:.018+.014*fi)*uF.w, sz=(i==2?.034:.014+.007*fi)*uF.w; vec2 q=(P-vec2(bx,by))/sz;
    if(i<2){ float hull=step(abs(q.x),.42-.22*q.y)*step(-.02,q.y)*step(q.y,.20); float sail=step(-1.5,q.y)*step(q.y,-.06)*(step(-.02,q.x)*step(q.x,.52*(1.+q.y/1.5)))+step(-1.2,q.y)*step(q.y,-.06)*step(q.x,-.05)*step(-.36*(1.+q.y/1.2),q.x); if(hull>.5){ ink=1.; c=1.; } else if(sail>.5){ ink=.0; c=0.; } }
    else { float hull=step(abs(q.x+.04*q.y),1.)*step(-.02,q.y)*step(q.y,.20); float box=step(-.34,q.y)*step(q.y,-.02)*step(-.86,q.x)*step(q.x,.52)*step(.12,fract(q.x*5.5)); float br=step(-.56,q.y)*step(q.y,-.02)*step(.62,q.x)*step(q.x,.86); if(hull>.5){ ink=1.; c=1.; } else if(box>.5){ ink=.35+.6*h1(floor(vec2(q.x*5.5,q.y*7.))); c=1.6; } else if(br>.5){ ink=.05; c=.4; } } }
  o=vec4(clamp(ink,0.,1.),c*.5,0.,1.);
}`
// ---- 2. the printed sheet
const INKS = `
vec3 pal(float c,float k){ vec3 d=c<.35?mix(C(150.,168.,255.),C(70.,96.,255.),c/.35):c<.62?mix(C(70.,96.,255.),C(29.,59.,255.),(c-.35)/.27):mix(C(29.,59.,255.),C(11.,20.,55.),clamp((c-.62)/.38,0.,1.));
  vec3 e=c<.35?mix(C(226.,160.,160.),C(176.,62.,86.),c/.35):c<.62?mix(C(176.,62.,86.),C(128.,20.,48.),(c-.35)/.27):mix(C(128.,20.,48.),C(52.,6.,20.),clamp((c-.62)/.38,0.,1.));
  vec3 r=mix(d,e,k); if(c>1.8) r=mix(C(110.,16.,40.),C(196.,30.,58.),k); else if(c>1.4) r=mix(C(110.,16.,40.),C(29.,59.,255.),k); return r; }
vec3 paper(float k){ return mix(vec3(1.),C(244.,235.,220.),k); }`
const SHEETF = `
uniform sampler2D uTone,uFore,uCode,uFont,uSheet,uWord; uniform vec4 uF,uC,uPar,uIn,uPtr,uRow; uniform float uT,uFront,uD,uBase; uniform vec2 uHot; out vec4 o;
// uIn: how far the sheet has arrived, then the beach.  uRow: line being typed left, right, letters typed left, right
${NOISE}${INKS}${CALM}${CELL}
const int RAMP[14]=int[14](0,14,13,26,29,11,10,15,28,21,5,35,3,32);
float glyph(float ch,vec2 f){ if(ch<.5) return 0.; return smoothstep(.30,.70,textureLod(uFont,(vec2(mod(ch,16.),floor(ch/16.))+clamp(f,.01,.99))/vec2(16.,6.),uGs.w<0.?0.:max(0.,log2(26./(uGs.x*uD)))).r); }
float ring(vec2 P,out vec3 col){ // the nearest dots of the staggered grid
  float s=uF.z,h=s*.8660254,j0=floor(P.y/h),a=0.; col=vec3(0.); for(int dj=-1;dj<=1;dj++){ float j=j0+float(dj),ox=.5*mod(j,2.),i0=floor(P.x/s-ox); for(int di=-1;di<=1;di++){ float i=i0+float(di); vec2 c=vec2((i+.5+ox)*s,(j+.5)*h); vec4 t=texelFetch(uTone,ivec2(clamp(vec2(i,j),vec2(0.),vec2(textureSize(uTone,0)-1))),0); float r=s*.62*sqrt(t.r); float e=smoothstep(r+.65/uD,r-.65/uD,length(P-c))*step(.02,t.r); if(e>a){ a=e; col=pal(t.g*2.,uC.z); } } } return a; }
void main(){
  vec2 P=vec2(gl_FragCoord.x,uF.y*uD-gl_FragCoord.y)/uD; vec3 col,pp=paper(uC.z); vec2 f,cell,cc; float bl; cc=cellOf(P,f,cell,bl); float a1=clamp(uG.x/.60,0.,1.),q1=uG.x>0.?flip(cc,a1,3.7):0.;
  if(uFront>.5){
    float SC=uF.w*uPar.z,bx=(P.x-uF.x*.5)/SC+.5+uPar.x*.016,row=1013.-(uF.y*1.045+uPar.y*8.+uC.w-P.y)/(SC*uPar.w)*1800.,h=(row-${L.beach[3]}.)*${KS.toFixed(5)}; float m=h<1.?0.:h>${L.beach[2] - 1.2}?1.:smoothstep(.38,.62,texture(uSheet,vec2(bx,(${L.beach[1]}.+h)/${SH}.)).r);
    vec4 t=texture(uTone,vec2(P.x/uF.z,P.y/(uF.z*.8660254))/vec2(textureSize(uTone,0))); float fo=smoothstep(.42,.60,t.a)*(1.-m),a=ring(P,col); if(h>${L.beach[2] - 6}.){ a=1.; col=pal(1.,uC.z); } float ed=uF.y*1.045+uC.w-12.,sol=ed<uF.y-1.?smoothstep(ed-uF.y*.075,ed-4.,P.y):0.; a=mix(a,1.,sol); col=mix(col,pal(1.,uC.z),sol); vec3 r=mix(pp,col,a*m); float al=max(m,fo)*step(q1,.0)*uIn.y; o=vec4(r*al,al); return; }
  vec3 r=pp; if(q1<1.){ float a=ring(P,col); r=mix(pp,col,a); }
  if(q1>0.){ // a cell gives up its dots, prints the bay as characters, and then settles into code
    float s=uF.z,h=s*.8660254; vec4 t=vec4(0.),fr=vec4(0.); for(int k=0;k<4;k++){ vec2 q=cc+vec2(k<2?-.22:.22,mod(float(k),2.)<.5?-.26:.26)*uGs.xy; ivec2 ix=ivec2(clamp(vec2(q.x/s,q.y/h),vec2(0.),vec2(textureSize(uTone,0)-1))); t+=texelFetch(uTone,ix,0)*.25; fr+=texelFetch(uFore,ix,0)*.25; }
    float ink=mix(t.r,fr.r,fr.b*uIn.y),cx=mix(t.g,fr.g,fr.b*uIn.y)*2.; float wd=texture(uWord,cc/uF.xy).a; if(cc.y<uBase) ink*=1.-smoothstep(.35,.65,wd)*(1.-fr.b);
    float q2=flip(cc,clamp((uG.x-.46)/.54,0.,1.),9.1); float pick=h1(cc*.37+floor(uT*16.));
    float ch=float(RAMP[int(clamp(pow(ink,.85)*14.,0.,13.))]); if(q1<1.&&pick>q1*q1) ch=floor(pick*71.)+14.; vec3 gc=pal(min(cx,1.)*.8+.2,uC.z); float al=smoothstep(.02,.10,ink);
    if(q2>0.){
      int R=textureSize(uCode,0).y; bool A=bl<.5; float ln=A?uRow.x:uRow.y,ty=A?uRow.z:uRow.w; int cr=int(cell.y+ln); cr=((cr%R)+R)%R; vec4 k=texelFetch(uCode,ivec2(int(cell.x)+(A?0:96),cr),0);
      float kc=floor(k.r*255.+.5),cls=floor(k.g*255.+.5),pr=floor(k.b*255.+.5); float show=cell.x<0.||cell.x>=uGs.w||cell.x>95.||cell.y>.5||(cell.y>-.5&&cell.x>=ty)?0.:1.; kc*=show;
      vec3 cc2=cls<.5?C(120.,58.,74.):cls<1.5?C(29.,59.,255.):cls<2.5?C(110.,16.,40.):cls<3.5?C(166.,130.,120.):C(11.,20.,55.);
      float near=exp(-dot(P-uPtr.xy,P-uPtr.xy)/(2.*uPtr.w*uPtr.w))*uPtr.z,hot=abs(pr-uHot.x)<.5?uHot.y:0.; float fade=smoothstep(-34.,-4.,cell.y); float base=mix(.16,.42,fade)*(uG.w<1.5?.58:1.); float ka=mix(base,.95,clamp(near+hot*.6,0.,1.))*(1.-calm(P,56.))*smoothstep(34.,96.,P.y);
      if(q2<1.&&pick>q2) kc=ch; else { gc=mix(gc,cc2,smoothstep(.5,1.,q2)); }
      al=mix(al,ka,q2); if(q2>=1.||pick<=q2) ch=kc;
      if(q2>=1.&&abs(cell.y)<.5&&abs(cell.x-floor(ty))<.5&&uPtr.z>-1.){ ch=-1.; gc=C(29.,59.,255.); al=(1.-calm(P,56.))*(uG.w<1.5?.42:.9)*uRow.w/max(uRow.w,.001); }
    }
    float gl=ch<-.5?step(.10,f.y)*step(f.y,.86):glyph(ch,f); vec3 gp=mix(paper(uC.z),gc,max(gl*al,ink*.17*(1.-q2)*q1)); r=mix(r,gp,step(.0001,q1)); }
  // arriving: the paper itself comes in as growing dots, from the horizon outwards
  float cov=1.; if(uIn.x<1.){ float s=uIn.z,h=s*.8660254,j=floor(P.y/h),ox; cov=0.; for(int dj=-1;dj<=1;dj++){ float jj=j+float(dj); ox=.5*mod(jj,2.); float i=floor(P.x/s-ox); for(int di=-1;di<=1;di++){ vec2 c=vec2((i+float(di)+.5+ox)*s,(jj+.5)*h); float th=abs(c.y-uC.x)/uF.y*1.05+h1(vec2(i+float(di),jj))*.12+abs(c.x/uF.x-.5)*.18,g=clamp((uIn.x*1.75-th)/.42,0.,1.),rr=s*.64*g; cov=max(cov,smoothstep(rr+.7/uD,rr-.7/uD,length(P-c))*step(.001,g)); } } }
  o=vec4(r*cov,cov);
}`
// ---- 3. letters standing in the water
const WV = `in vec2 a; uniform vec4 uF,uQ,uU,uM; out vec2 v,p; void main(){ vec2 q=(a-.5)*uQ.zw; float c=cos(uM.x),s=sin(uM.x); p=vec2(q.x*c-q.y*s,q.x*s+q.y*c)+uQ.xy; v=uU.xy+a*uU.zw; gl_Position=vec4(p.x/uF.x*2.-1.,1.-p.y/uF.y*2.,0.,1.); }`
const WF = `in vec2 v,p; uniform sampler2D uAtlas; uniform vec4 uF,uC,uM; uniform vec3 uCol; out vec4 o; ${NOISE}${CELL} void main(){ float a=texture(uAtlas,v).a*uM.y; if(uG.x>0.){ vec2 f,c; float b; vec2 cc=cellOf(p,f,c,b); a*=step(flip(cc,clamp(uG.x/.60,0.,1.),3.7),0.); } o=vec4(uCol*a,a); }`
// ---- 4. the world
const GV = `in vec2 a; uniform vec4 uF,uO; out vec2 v; void main(){ vec2 p=(a*2.-1.)*1.45; v=p; p=p*uO.z+uO.xy; gl_Position=vec4(p.x/uF.x*2.-1.,1.-p.y/uF.y*2.,0.,1.); }`
const GF = `
in vec2 v; uniform sampler2D uLand; uniform mat3 uR; uniform vec4 uO,uHit; uniform vec3 uP[3],uL; uniform float uT; out vec4 o; ${NOISE}
float fb3(vec3 p){ return fb(p.xy*1.0+p.z*1.7)*.5+fb(p.yz*1.1-p.x*1.3)*.5; }
void main(){ // uO: x,y,radius, night
  float px=1./uO.z,r2=dot(v,v),r=sqrt(r2); vec4 c=vec4(0.);
  if(r<1.){
    vec3 n=vec3(v,sqrt(1.-r2)),w=uR*n; float la=asin(clamp(-w.y,-1.,1.)),lo=atan(w.x,w.z); vec2 uv=vec2(lo/6.2831853+.5,.5-la/3.14159265);
    float lod=log2(max(1.,2048.*px*.24)),l=smoothstep(.42,.58,textureLod(uLand,uv,lod).r),l2=smoothstep(.2,.8,textureLod(uLand,uv,lod+3.5).r);
    float li=dot(n,uL),day=smoothstep(-.10,.42,li),re=fb(uv*vec2(150.,75.));
    vec3 sea=mix(C(14.,30.,120.),C(29.,59.,255.),smoothstep(-.1,.9,li)); sea=mix(sea,C(92.,120.,255.),(1.-l)*l2*.55); vec3 H=normalize(uL+vec3(0.,0.,1.)); sea+=vec3(.55,.62,.75)*pow(max(dot(n,H),0.),60.)*.8;
    float ice=smoothstep(1.12,1.24,abs(la)); vec3 land=mix(mix(C(214.,190.,158.),C(244.,235.,220.),smoothstep(.30,.72,re)),vec3(1.),ice); land*=.86+.28*li;
    vec3 k=mix(sea,land,l); float gr=min(abs(fract(uv.x*24.+.5)-.5)/fwidth(uv.x*24.),abs(fract(uv.y*12.+.5)-.5)/fwidth(uv.y*12.)); k=mix(k,k+.10,(1.-smoothstep(.4,1.3,gr))*.45*(1.-l*.6)*smoothstep(1.25,.9,abs(la)));
    float cl=smoothstep(.52,.76,fb3(w*3.1+vec3(uT*.012,0.,uT*.008))); k=mix(k,vec3(1.),cl*.78);
    vec3 dark=C(11.,20.,55.)*.92+C(20.,30.,70.)*l*.55; k=mix(dark,k,day*.97+.03*(1.-uO.w)); // night, the lights are drawn on top
    float rim=pow(1.-n.z,3.2); k+=C(120.,150.,255.)*rim*(.35+.65*smoothstep(-.4,.5,li))*.9;
    for(int i=0;i<3;i++){ float dd=acos(clamp(dot(normalize(w),uP[i]),-1.,1.)),rr=.034,on=uHit[i],pu=fract(uT*.55+float(i)*.33); vec3 pc=C(196.,24.,56.); float ra=smoothstep(.012,.004,abs(dd-(rr+pu*(.09+.13*on))))*(1.-pu)*(.35+.65*on); float dayp=1.-smoothstep(.12,.45,uO.w); ra*=dayp; k=mix(k,pc,ra); k=mix(k,vec3(1.),smoothstep(rr*(1.+on*.5)+.006,rr*(1.+on*.5),dd)*dayp); k=mix(k,pc,smoothstep(rr*(.72+on*.4)+.005,rr*(.72+on*.4),dd)*dayp); }
    k=mix(k,C(11.,20.,55.),smoothstep(.75,1.,uO.w)); float al=smoothstep(1.,1.-2.*px,r); c=vec4(k,1.)*al;
  }
  float at=exp(-max(r-1.,0.)*17.)*step(1.,r)*.50*(.4+.6*smoothstep(-1.,1.,dot(v/r,uL.xy)*1.3))*(1.-uO.w*.5); c+=vec4(C(110.,140.,255.)*at,at)*(1.-c.a);
  o=c;
}`
// ---- 5. city lights that turn out to be users
const DV = `in vec4 a; in vec3 b; uniform vec4 uF,uO,uK,uPtr; uniform mat3 uR; uniform float uD,uT; out vec4 c; out float e;
// a: place in the grid x,y, order, random.  uK: spread, lit, dot radius, fade
void main(){ vec3 n=b*uR; vec2 g=n.xy*uO.z+uO.xy; float k=clamp((uK.x*1.5-a.w*.5),0.,1.); k=k*k*(3.-2.*k); vec2 q=mix(g,a.xy,k); float back=smoothstep(.02,.22,n.z);
  float lit=smoothstep(0.,.012,uK.y-a.z),front=lit*smoothstep(.05,.0,uK.y-a.z)*step(uK.y,.999); float r=mix(clamp(uO.z*.0075*(.5+a.w),.55,uK.z*1.2),uK.z,k); float d=length(q-uPtr.xy); r*=1.+uPtr.z*k*1.25*exp(-d*d/(2.*uPtr.w*uPtr.w)); r*=1.+front*.7;
  float al=mix(back*(.55+.45*sin(uT*(1.+a.w*2.)+a.w*40.)),1.,k)*uK.w; float tw=.5+.5*sin(uT*(.7+a.w*1.9)+a.w*91.); vec3 on=mix(vec3(.957,.922,.863)*(.70+.30*tw*tw),vec3(.36,.45,1.),front),off=vec3(.125,.18,.42); c=vec4(mix(vec3(1.,.86,.66),mix(off,on,lit),k),al);
  r*=smoothstep(0.,.35,uK.w-a.z*.6); e=1./(r*uD+1.); gl_PointSize=(r*uD+1.)*2.; gl_Position=vec4(q.x/uF.x*2.-1.,1.-q.y/uF.y*2.,0.,1.); }`
const DF = `in vec4 c; in float e; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,1.-e*1.6,d)*c.a; o=vec4(c.rgb*a,a); }`

const NCH = 96, KW = /\b(def|return|if|else|for|in|import|from|const|let|function|await|async|public|private|class|new|var|foreach|using|namespace|None|null|not|and|or|try|catch|typeof|int|string|true|false|List)\b/g
const COLS = [['gdg', 'famnit'], ['dragon', 'nasa']]
export const PID = { gdg: 1, dragon: 2, famnit: 3, nasa: 4 }
function codeTexture() { // characters, colour class and project, two columns side by side
  const lines = COLS.map(c => c.flatMap(k => [...CODE[k].map(l => [l, PID[k]]), ['', 0], ['', 0]])), R = Math.max(...lines.map(l => l.length)), d = new Uint8Array(NCH * 2 * R * 4), at = {}, len = [[], []], ind = [[], []]
  lines.forEach((ls, c) => { for (let y = 0; y < R; y++) { const [t, p] = ls[y % ls.length], cls = new Uint8Array(t.length); if (p && at[p] === undefined) at[p] = [c, y]; len[c].push(t.length); ind[c].push(t.length - t.trimStart().length); for (const m of t.matchAll(KW)) cls.fill(1, m.index, m.index + m[0].length); for (const m of t.matchAll(/\b[A-Za-z_]\w*(?=\()/g)) if (!cls[m.index]) cls.fill(4, m.index, m.index + m[0].length); for (const m of t.matchAll(/\b\d[\d.]*\b/g)) cls.fill(1, m.index, m.index + m[0].length); for (const m of t.matchAll(/"[^"]*"|'[^']*'|`[^`]*`/g)) cls.fill(2, m.index, m.index + m[0].length); const cm = t.search(/#|\/\//); if (cm >= 0) cls.fill(3, cm); for (let x = 0; x < Math.min(NCH, t.length); x++) { const i = (y * NCH * 2 + c * NCH + x) * 4, ch = t.charCodeAt(x) - 32; d[i] = ch > 0 && ch < 96 ? ch : 0; d[i + 1] = cls[x]; d[i + 2] = p; d[i + 3] = 255 } } })
  return { d, w: NCH * 2, h: R, at, len, ind }
}
function fontSheet() { const c = document.createElement('canvas'), w = 26, h = 54; c.width = w * 16; c.height = h * 6; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.font = '500 42px "Geist Mono", ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; for (let i = 1; i < 95; i++) g.fillText(String.fromCharCode(32 + i), (i % 16 + 0.5) * w, Math.floor(i / 16) * h + h * 0.72); return c }
export const place = (lat, lon) => { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return [Math.cos(a) * Math.sin(b), -Math.sin(a), Math.cos(a) * Math.cos(b)] }
const CITY = [place(45.55, 13.73), place(46.05, 14.51), place(39.47, -0.38)] // Koper, Ljubljana, Valencia

export function field(cv, el, onLost) {
  let G = null, gl = null, P = [], W = 1, H = 1, d = 1, s = 4, sheet = null, land = null, lights = null, T = {}, fbo = [], vao = null, dvao = null, dbuf = null, ready = false, dirtyText = true, dirtyDots = true, N = [1, 1], oct = null, code = null
  const f = { ok: false, letters: [], base: 0, hy: 0, cu: 0.5, scale: 1, hit: [0, 0, 0], boxes: [], dots: null, cols: 2, gs: [8.6, 18], yc: 500 }
  const sc = scene(cv, { alpha: true, premultipliedAlpha: true, antialias: false }, [[QUAD, TONE], [QUAD, SHEETF], [WV, WF], [GV, GF], [DV, DF], ...EIGHT], q => {
    q.drawn = false;
    G = q.G; gl = G.gl; P = q.P; vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
    for (const i of new Set([0, 1, 2, 3].map(k => P[k].a('a')))) if (i >= 0) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 2, gl.FLOAT, false, 0, 0) }
    dvao = gl.createVertexArray(); dbuf = gl.createBuffer(); gl.bindVertexArray(dvao); gl.bindBuffer(gl.ARRAY_BUFFER, dbuf); const p = P[4]; gl.enableVertexAttribArray(p.a('a')); gl.vertexAttribPointer(p.a('a'), 4, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(p.a('b')); gl.vertexAttribPointer(p.a('b'), 3, gl.FLOAT, false, 28, 16); gl.bindVertexArray(null)
    oct = eight(gl, P.slice(5)); T = {}; fbo = [0, 1].map(() => ({ f: gl.createFramebuffer(), t: gl.createTexture() })); ready = false; todo = null; target(); dirtyText = dirtyDots = true
  }, () => { ready = false; todo = null; onLost && onLost() })
  const par = (min, mag, wrap) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE) }
  let todo = null // one picture per frame, so nobody feels it
  const upload = () => {
    if (!gl || !sheet || !land || !S.fonts) return; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    const img = (k, src, wrap) => { T[k] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T[k]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); par(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, wrap) }
    todo = todo || [() => img('sheet', sheet), () => img('land', land, gl.REPEAT), () => img('font', fontSheet()), () => { code = code || codeTexture() },
      () => { T.code = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T.code); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, code.w, code.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, code.d); par(gl.NEAREST, gl.NEAREST); T.word = gl.createTexture(); T.atlas = gl.createTexture(); ready = true }]
    todo.shift()(); if (!todo.length) todo = null
  }
  const target = () => { if (!gl) return; N = [Math.ceil(W / s) + 2, Math.ceil(H / (s * 0.8660254)) + 2]; fbo.forEach((q, i) => { gl.bindTexture(gl.TEXTURE_2D, q.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N[0], N[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null); par(i ? gl.LINEAR : gl.NEAREST, i ? gl.LINEAR : gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, q.t, 0) }); gl.bindFramebuffer(gl.FRAMEBUFFER, null) }
  const texts = () => { // the letters at full size, and the whole word small for its mirror image
    dirtyText = false; const empty = !f.letters.length, fs = f.fs || 100, pad = 6, h = Math.ceil(fs * 1.02), wd = f.letters.map(l => Math.ceil(l.w) + pad * 2), sum = Math.max(1, wd.reduce((a, b) => a + b, 0)), c = document.createElement('canvas'), k0 = Math.min(d, 4000 / sum); c.width = Math.ceil(sum * k0); c.height = Math.ceil(h * k0); const g = c.getContext('2d'); g.scale(k0, k0); g.font = `${fs}px Tanker, Impact, sans-serif`; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'
    let x = 0; f.letters.forEach((l, i) => { g.fillText(caps(l.c), x + pad, fs * f.cap + fs * 0.02); l.uv = [x / sum, 0, wd[i] / sum, 1]; l.qw = wd[i]; l.qh = h; x += wd[i] })
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, T.atlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); par(gl.LINEAR, gl.LINEAR)
    const m = document.createElement('canvas'), k = 512 / W; m.width = 512; m.height = Math.max(2, Math.round(H * k)); const q = m.getContext('2d'); q.scale(k, k); q.font = g.font; q.textBaseline = 'alphabetic'; q.fillStyle = '#fff'; if (!empty) f.letters.forEach(l => q.fillText(caps(l.c), l.hx - l.w / 2, f.base)); gl.bindTexture(gl.TEXTURE_2D, T.word); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, m); par(gl.LINEAR, gl.LINEAR); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  }
  // where people live, roughly: spots on land, denser in the middle latitudes
  const makeLights = n => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(land, 0, 0, 512, 256); const px = g.getImageData(0, 0, 512, 256).data, R = rng(11), out = new Float32Array(n * 3); let i = 0, tries = 0; while (i < n && tries++ < n * 400) { const lat = Math.asin(R() * 2 - 1) * 180 / Math.PI, lon = R() * 360 - 180, x = Math.floor((lon + 180) / 360 * 512) & 511, y = clamp(Math.floor((90 - lat) / 180 * 256), 0, 255); const w = px[(y * 512 + x) * 4] > 90 ? Math.exp(-(((Math.abs(lat) - 36) / 24) ** 2)) * (lat > 0 ? 1 : 0.7) : 0.02; if (R() < w) { const p = place(lat, lon); out.set(p, i * 3); i++ } } return out }
  const putDots = () => { dirtyDots = false; const a = f.dots; if (!a) return; if (!lights || lights.length !== a.length * 3) lights = makeLights(a.length); const R = rng(5), b = new Float32Array(a.length * 7); a.forEach((p, i) => { b[i * 7] = p[0]; b[i * 7 + 1] = p[1]; b[i * 7 + 2] = i / a.length; b[i * 7 + 3] = R(); b.set(lights.subarray(i * 3, i * 3 + 3), i * 7 + 4) }); gl.bindBuffer(gl.ARRAY_BUFFER, dbuf); gl.bufferData(gl.ARRAY_BUFFER, b, gl.STATIC_DRAW) }
  // two terminals typing. each finished line pushes the text up by one row
  const tt = [0, 1].map(k => ({ L: 26 + k * 9, n: 0, sm: 26 + k * 9, wait: k * 0.6, on: 0 }))
  const typing = (dt, hot) => { if (!code) return; tt.forEach((q, c) => { const R = code.h, l = ((q.L % R) + R) % R; if (q.wait > 0) q.wait -= dt; else { q.n = Math.max(q.n, code.ind[c][l]) + dt * (hot ? 90 : 46) * (0.6 + 0.8 * Math.abs(Math.sin(S.t * 3.1 + c * 2))); if (q.n >= code.len[c][l]) { q.L++; q.n = 0; q.wait = code.len[c][l] ? 0.10 + Math.random() * 0.24 : 0.03 } } q.sm += (q.L - q.sm) * (1 - Math.exp(-15 * dt)) }) }
  Promise.all([loadBitmap(el.dataset.koper), loadBitmap(el.dataset.land)]).then(r => { [sheet, land] = r }).catch(() => {})
  Object.assign(f, {
    warm: sc.warm, sleep: () => { sc.sleep(); ready = false; todo = null }, poll: () => { const k = sc.poll(); if (k && !ready) upload(); else if (k && dirtyText && f.letters.length) texts(); else if (k && dirtyDots && f.dots) putDots(); f.ok = !!(k && ready); return f.ok }, // one thing per frame, well before anybody sees it
    // horizon, scale of the scene and where the feet of the letters are
    frame(w, h) { const tall = w / h < 0.9, k = tall ? Math.max(w * 1.04, h * 1.12) : Math.max(w * 1.04, h * 1.60), vf = tall ? 1 : clamp(h * 1.66 / k, 0.62, 1); return { tall, k, vf, hy: tall ? h * 0.625 : h * 0.508, foot: tall ? h - 102 + (1013 - 836) / 1800 * k : h * 1.045, base: tall ? h - 102 : h * 1.045 - (1013 - 836) / 1800 * k * vf } },
    size(w, h, o) { // o: letters, fs, cap, boxes, dots, yc
      W = w; H = h; d = S.cap(1.5) * S.quality; const pw = Math.round(W * d), ph = Math.round(H * d); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph }
      const q = f.frame(w, h); s = clamp(W / 352, 3.4, 4.9); f.scale = q.k; f.hy = q.hy; f.base = q.base; f.foot = q.foot; f.vf = q.vf; f.cu = q.tall ? 0.60 : 0.5; f.tall = q.tall
      Object.assign(f, o); f.cols = W < 821 ? 1 : 2; const gx = clamp(W * 0.0061, 7.3, 11); f.gs = [gx, Math.round(gx * 2.12)]; f.x0 = W < 821 ? 20 : 32; f.cw = Math.floor((W - f.x0) / f.cols / gx); dirtyText = dirtyDots = true; if (sc.ok) target()
    },
    jump(id) { if (!code || !code.at[id]) return; const [c, y] = code.at[id]; if (c === 1 && f.cols === 1) return; const q = tt[c], R = code.h, l = ((q.L % R) + R) % R; if (l >= y + 6 && l < y + 44) return; q.L = y + 12; q.sm = q.L; q.n = 0; q.wait = 0 },
    draw(o) {
      if (!f.ok) return; if (dirtyText) texts(); else if (dirtyDots) putDots(); const k = f.scale, t = S.reduced ? 12 : S.t, mx = S.reduced ? 0 : S.px - 0.5, my = S.reduced ? 0 : S.py - 0.5
      const u = (p, n, v) => { const l = p.u[n]; if (l === undefined) return; v.length === undefined ? gl.uniform1f(l, v) : v.length === 2 ? gl.uniform2f(l, ...v) : v.length === 3 ? gl.uniform3f(l, ...v) : gl.uniform4f(l, ...v) }
      const tx = (p, n, x, i) => { if (p.u[n] === undefined) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(p.u[n], i) }
      const dusk = o.dusk || 0, cg = o.code || 0, F = [W, H, s, k], beach = (1 - (o.feet === undefined ? 1 : o.feet)) * H * 0.30 + f.foot - H * 1.045, C = [f.hy, f.cu, dusk, beach], Pa = [mx, my, 1 + (o.dolly || 0) * 0.05, f.vf], sx = f.tall ? 0.24 : 0.405
      const sun = [W * sx - mx * 6, f.hy - k * f.vf * lerp(f.tall ? 0.235 : 0.222, 0.118, E.ioS(clamp(o.day || 0))), k * (f.tall ? 0.030 : 0.033 * Math.sqrt(f.vf)), 0]
      const box = new Float32Array(32), ba = new Float32Array(8); f.boxes.slice(0, 8).forEach((b, i) => { if (b) { box.set(b, i * 4); ba[i] = o.calm ? o.calm[i] || 0 : 1 } })
      const boxes = p => { if (p.u.uBox) { gl.uniform4fv(p.u.uBox, box); gl.uniform1fv(p.u.uBa, ba) } }
      const sheetOn = !(o.globe && o.globe.night >= 1) && !(o.eight && o.eight.only), landOn = sheetOn && cg < 1
      if (cg > 0.72 && !S.reduced) typing(S.dt, (o.hot || [0, 0])[1] > 0.3)
      gl.bindVertexArray(vao); gl.disable(gl.BLEND)
      if (landOn) for (const i of [0, 1]) { const p = P[0]; gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[i].f); gl.viewport(0, 0, N[0], N[1]); gl.useProgram(p.p); tx(p, 'uSheet', T.sheet, 0); tx(p, 'uWord', T.word, 1); u(p, 'uF', F); u(p, 'uC', C); u(p, 'uSun', sun); u(p, 'uPar', Pa); u(p, 'uT', t); u(p, 'uFront', i); u(p, 'uBase', f.base); boxes(p); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); sheetOn ? gl.clearColor(0, 0, 0, 0) : gl.clearColor(11 / 255, 20 / 255, 55 / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      const grid = p => { const [a, b] = tt; u(p, 'uG', [cg, f.yc + (a.L - a.sm) * f.gs[1], f.yc + (b.L - b.sm) * f.gs[1], f.cols]); u(p, 'uGs', [f.gs[0], f.gs[1], f.x0, f.cw]) }
      const sheetPass = i => { const p = P[1]; gl.useProgram(p.p); tx(p, 'uTone', fbo[i].t, 0); tx(p, 'uFore', fbo[1].t, 4); tx(p, 'uCode', T.code, 1); tx(p, 'uFont', T.font, 2); tx(p, 'uSheet', T.sheet, 3); tx(p, 'uWord', T.word, 5); u(p, 'uF', F); u(p, 'uC', C); u(p, 'uPar', Pa); grid(p); boxes(p); u(p, 'uBase', f.base); const [a, b] = tt; u(p, 'uRow', [a.L, b.L, S.reduced ? 99 : Math.floor(a.n), S.reduced ? 99 : Math.floor(b.n)]); u(p, 'uIn', [o.come === undefined ? 1 : o.come, 1, clamp(W / 70, 14, 26), 0]); u(p, 'uPtr', [o.px === undefined ? -999 : o.px, o.py === undefined ? -999 : o.py, o.near || 0, clamp(W * 0.085, 70, 150)]); u(p, 'uHot', o.hot || [0, 0]); u(p, 'uT', t); u(p, 'uFront', i); u(p, 'uD', d); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
      if (sheetOn) {
        sheetPass(0)
        if (o.word > 0 && cg < 0.75) { const p = P[2]; gl.useProgram(p.p); tx(p, 'uAtlas', T.atlas, 0); u(p, 'uF', F); u(p, 'uC', C); grid(p); u(p, 'uCol', [lerp(1, 0.957, dusk), lerp(1, 0.922, dusk), lerp(1, 0.863, dusk)]); for (const l of f.letters) { if (!l.uv) continue; u(p, 'uQ', [l.hx + l.x, f.base - f.fs * f.cap + l.qh / 2 - f.fs * 0.02 + l.gy, l.qw, l.qh]); u(p, 'uU', l.uv); u(p, 'uM', [l.gr * Math.PI / 180, o.word, 0, 0]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) } }
        if (landOn && cg < 0.75) sheetPass(1)
      }
      const g = o.globe; let R = null
      if (g) { const a = g.lon, b = -g.lat, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); R = [ca, 0, -sa, -sa * sb, cb, -ca * sb, sa * cb, sb, ca * cb] }
      if (g && g.r > 1 && g.night < 1) {
        const p = P[3]; gl.useProgram(p.p); tx(p, 'uLand', T.land, 0); u(p, 'uF', F); u(p, 'uO', [g.x, g.y, g.r, g.night || 0]); gl.uniformMatrix3fv(p.u.uR, false, R); gl.uniform3fv(p.u.uP, CITY.flat()); u(p, 'uHit', [...f.hit, 0]); u(p, 'uT', t); const an = (g.night || 0) * 2.6, v = [-0.55 * Math.cos(an) - 0.67 * Math.sin(an) * 0.8, -0.50, 0.67 * Math.cos(an) - 0.55 * Math.sin(an)], m = Math.hypot(...v); u(p, 'uL', v.map(x => x / m)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
      if (o.users && f.dots && !dirtyDots && R) {
        const p = P[4]; gl.bindVertexArray(dvao); gl.useProgram(p.p); u(p, 'uF', F); u(p, 'uO', [g.x, g.y, g.r, 0]); gl.uniformMatrix3fv(p.u.uR, false, R); u(p, 'uK', [o.users.spread, o.users.lit, f.dotR, o.users.a]); u(p, 'uPtr', [o.px === undefined ? -999 : o.px, o.py === undefined ? -999 : o.py, o.near || 0, 46]); u(p, 'uD', d); u(p, 'uT', S.reduced ? 1 : t); gl.drawArrays(gl.POINTS, 0, f.dots.length)
      }
      if (o.eight) oct.draw(o.eight, W, H, d, t)
      gl.bindVertexArray(null); sc.drawn = true
    },
  })
  Object.defineProperty(f, 'dead', { get: () => sc.dead })
  return f
}
