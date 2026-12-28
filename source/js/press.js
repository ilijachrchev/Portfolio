import { S, clamp, lerp, seg, E, scene } from './core.js'

// A small printing press. Every picture is a line screen: for each point it knows how dark it has to
// get before it turns to ink, with lines that follow the form. Light pictures from five directions
// say how dark it is right now. So the engraving can be lit again and again, and the lines swell and thin.
export const NOISE = `
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }`
export const HEAD = `out vec4 o; ${NOISE}
uniform vec2 uV; uniform float uU,uT,uInk,uNight; uniform vec3 cP,cW,cI,cL; uniform vec4 uGl[2]; // paper, wash, ink, light. uGl: lamps x,y,radius,strength
float grain(vec2 p){ return (h1(floor(p))-.5)*.030+(vn(p*.035)-.5)*.022+(vn(p*vec2(.16,.9))-.5)*.014; }
float come(vec2 p){ return clamp(uInk*1.7-p.x/uV.x*.35-(1.-p.y/uV.y)*.35,0.,1.); }
uniform vec4 uQb[2]; uniform float uQf,uQs; // words sit here, the drawing steps back
float calm(vec2 p){ float m=0.; if(uQf>0.) for(int k=0;k<2;k++){ vec4 b=uQb[k]; if(b.z<=b.x) continue; vec2 q=max(max(b.xy-p,p-b.zw),0.); m=max(m,1.-smoothstep(0.,1.,length(q)/(uU*uQf))); } return m*uQs; }
float lamp(vec2 p){ float g=0.; for(int k=0;k<2;k++){ vec4 L=uGl[k]; float d=length((p-L.xy)/max(L.z,1.)); g+=L.w*exp(-d*d*2.2); } return min(g,1.); }`
export const QV = `in vec2 a; uniform vec4 uR,uC,uTu; uniform vec2 uV,uO; out vec2 t,p; void main(){ t=uC.xy+a*uC.zw; p=uR.xy+a*uR.zw; if(uTu.w!=0.){ float c=cos(uTu.z),s=sin(uTu.z); vec2 d=p-uTu.xy; p=uTu.xy+vec2(d.x*c-d.y*s,d.x*s+d.y*c); } vec2 q=(p-uO)/uV; gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.); }`
const LAYER = `in vec2 t,p; ${HEAD}
uniform sampler2D uS,uL; uniform vec4 uW,uN; uniform float uSky,uSun,uFar,uLh,uMode,uSway,uWash,uHalo; uniform vec2 uPx; uniform vec4 uCl,uHa; // uCl, uHa: a coloured shirt and dark hair, marked in green and in blue in its picture. uN: frame, frames, -, how lit the windows get
float lt(vec2 q,float k){ float v=texture(uL,vec2((q.x+uN.x)/uN.y,(clamp(q.y,1./uLh,1.-1./uLh)+k)/6.)).r; return v*v; }
vec4 sc(vec2 q){ return texture(uS,vec2((clamp(q.x,.001,.999)+uN.x)/uN.y,q.y)); }
void main(){ vec2 q=t; if(uSway>0.){ float b=(1.-t.x)*(.35+.65*t.y); q.y+=uSway*b*b*sin(uT*.9+t.x*2.2)*.030+uSway*b*.006*sin(uT*2.3+t.y*9.); q.x+=uSway*b*b*sin(uT*.7+1.)*.012; if(q.y<0.||q.y>1.||q.x<0.) discard; }
  float T=uSky*lt(q,0.)+uSun*(uW.x*lt(q,1.)+uW.y*lt(q,2.)+uW.z*lt(q,3.)+uW.w*lt(q,4.)),D=1.-pow(clamp(T/.80,0.,1.),.85); float g=lamp(p); D*=uFar*(1.-.55*g);
  if(uMode>.5){ float al=sc(q).a; o=vec4(D*al*.92,g*al,0.,al); return; }
  float k=come(p)*(1.-.92*calm(p)); D*=smoothstep(.12,1.,k); vec4 s0=sc(q); float w=clamp(fwidth(s0.r)*.62,.085,.5),ink=0.,cov=0.,pre=smoothstep(.02,.07,D); for(int i=0;i<4;i++){ vec2 e=(vec2(float(i&1),float(i>>1))-.5)*vec2(.55,.55); e=vec2(e.x*.92-e.y*.38,e.x*.38+e.y*.92); vec4 s=sc(q+e*uPx); float m=max(clamp((D-s.r)/w+.5,0.,1.)*pre,clamp((.05-s.r)/.06+.5,0.,1.)*smoothstep(0.,.6,k)); ink+=m*s.a; cov+=s.a; } cov*=.25; ink*=.25; float hal=0.; if(uHalo>0.){ for(int i=0;i<10;i++){ float a=float(i)*.6283185; hal=max(hal,sc(q+vec2(cos(a),sin(a))*uPx*uHalo).a); } hal=max(hal*smoothstep(.1,.6,k),cov); } if(max(cov,hal)<.004) discard;
  vec3 P=cP+grain(p),b=mix(P,cW,clamp(D*uWash,0.,1.)),I=mix(cI,cW,(1.-uFar)*.62); b=mix(b,cL,g*.34*uNight); if(uCl.w>0.){ float m=smoothstep(.35,.65,s0.g)*uCl.w; b=mix(b,uCl.rgb+grain(p),m); I=mix(I,uCl.rgb*.45,m); float n=smoothstep(.35,.65,s0.b)*uHa.w; b=mix(b,mix(uHa.rgb,cI,.55),n); I=mix(I,uHa.rgb,n); } vec3 c=b*cov+(I-b)*ink; float li=uN.w>0.?smoothstep(.10,.42,lt(q,5.)*uN.w):0.; c=mix(c,cL*cov,li); if(hal>cov){ c+=cP*(hal-cov); cov=hal; } o=vec4(c,cov); }`
const SKY = `in vec2 t,p; ${HEAD}
uniform vec4 uSu,uMo,uTx,cS; uniform float uHz,uDusk; uniform vec3 cH; // sun and moon: x,y,radius,how much.  uTx: where words are, no stars there
void main(){ float y=p.y/uHz,k=come(p),g=lamp(p); vec3 P=mix(cP,cH,smoothstep(.35,1.05,y)*uDusk)+grain(p); float D=mix(.085*smoothstep(.55,-.1,y),mix(.96,.60,smoothstep(.05,1.,y)),uNight)+uDusk*.10*(1.-y); D+=(vn(vec2(p.x/uU*.006+uT*.01,p.y/uU*.03))-.5)*mix(.05,.10,uNight);
  float tx=smoothstep(uTx.x-1.,uTx.x+50.*uU,p.x+50.*uU)*smoothstep(uTx.z+230.*uU,uTx.z-40.*uU,p.x)*smoothstep(uTx.w+170.*uU,uTx.w-20.*uU,p.y); D*=1.-calm(p)*mix(.95,.28,smoothstep(.3,.9,uNight)); D*=1.-.80*tx*smoothstep(.62,.42,uNight)*smoothstep(.02,.25,uNight+uDusk); float dm=length(p-uMo.xy)/uMo.z,ds=length(p-uSu.xy)/uSu.z; D-=uMo.w*(.62*exp(-(dm-1.)*.42)+.10*exp(-dm*.10)); D-=g*.55;
  float f=p.y/uU/3.7+.10*sin(p.x/uU*.021)+.06*sin(p.x/uU*.057+2.),S=abs(fract(f)-.5)*2.,br=vn(vec2(p.x/uU*.05,floor(f)*3.1)); S+=(br-.5)*.22; float w=max(fwidth(f)*2.2,.12),ink=clamp((D*k-S)/w+.5,0.,1.)*smoothstep(.02,.06,D*k); vec3 b=mix(P,cW,clamp(D*k*.55,0.,1.)); b=mix(b,cL,g*.22*uNight); vec3 c=mix(b,cI,ink);
  // stars, cut out of the ink
  vec2 sp=p/uU/26.,si=floor(sp),sf=fract(sp)-.5; float sr=h1(si+3.7); vec2 so=(vec2(h1(si+1.3),h1(si+7.9))-.5)*.7; float sd=length(sf-so)*26.*uU,tw=.65+.35*sin(uT*(1.+sr*2.)+sr*40.); c=mix(c,cL,clamp((mix(.5,1.5,h1(si+9.1))*sqrt(uU)-sd)+.5,0.,1.)*step(.70,sr)*(1.-step(uTx.x,p.x)*step(p.x,uTx.z)*step(uTx.y,p.y)*step(p.y,uTx.w))*uNight*smoothstep(1.,.45,y)*tw*k);
  // the sun: a clean disc with cut rays, long and short
  if(uSu.w>.001){ vec2 v=p-uSu.xy; float a=atan(v.y,v.x)/6.2831853*28.,n=mod(floor(a),2.),R=ds,ln=mix(2.05,2.75,n)+.10*sin(uT*.8+floor(a)*2.4); float ray=(1.-smoothstep(ln-.05,ln,R))*smoothstep(1.36,1.40,R),aw=abs(fract(a)-.5)*2.,wd=mix(.34,.20,clamp((R-1.3)/1.4,0.,1.)); float m=ray*clamp((wd-aw)/max(fwidth(a)*2.,.02)+.5,0.,1.); float ring=clamp((1.35*uU-abs(R-1.)*uSu.z)+.5,0.,1.),disc=clamp((1.-R)*uSu.z+.5,0.,1.); c=mix(c,mix(P,cS.rgb,cS.a),disc*uSu.w); float hs=abs(fract((v.x+v.y*.35)/uU/4.2)-.5)*2.,sh=clamp((clamp((v.x*.8+v.y)/uSu.z*.5+.05,0.,1.)*.75-hs)/.3+.5,0.,1.)*disc; c=mix(c,cI,max(max(m,ring),sh*.9)*uSu.w*k); }
  if(uMo.w>.001){ vec2 v=(p-uMo.xy)/uMo.z; float disc=clamp((1.-dm)*uMo.z+.5,0.,1.); float cr=vn(v*2.6+3.)*.6+vn(v*5.2)*.4,ph=length(v+vec2(-.62,.10)); float ml=clamp(((cr*.55+smoothstep(.8,1.5,ph)*.5)-abs(fract((v.y*uMo.z)/uU/3.2)-.5)*2.)/.3+.5,0.,1.); c=mix(c,mix(cL,mix(cL,cW,.75),ml*.55),disc*uMo.w); }
  o=vec4(c,1.); }`
const WATER = `in vec2 t,p; ${HEAD}
uniform sampler2D uF; uniform vec4 uSu,uMo; uniform float uHz,uDusk,uBt,uCalm; uniform vec3 cH;
void main(){ float v=(p.y-uHz)/uU; if(v<0.) discard; float g=lamp(p),k=come(p); const float a=2.5,b=.0125; float q=log(1.+b*v/a)/b,r=floor(q),f=fract(q)-.5,X=(p.x-uV.x*.5)/uU,la=16.+v*.62,dir=mod(r,2.)*2.-1.;
  float n=vn(vec2(X/la+uT*.10*dir+r*7.13,r*.61+uT*.16)),n2=vn(vec2(X/la*.45-uT*.05*dir+r*3.7,r*1.3+uT*.12)),n3=vn(vec2(X/la*2.6+uT*.25*dir,r*2.7)); f+=(n-.5)*.62*(1.-.72*uCalm);
  vec4 F=texture(uF,vec2((p.x+(n2-.5)*uU*(5.+v*.10)*(1.-.55*uCalm))/uV.x,1.-clamp((v+(n-.5)*(2.+v*.05))/uBt,0.,1.))); float near=smoothstep(0.,uBt,v);
  float n4=vn(vec2(X/la*.9+uT*.07*dir+r*11.3,floor(r/3.)*1.9+uT*.08)); float D=mix(mix(.16,.40,near),mix(.62,.86,near),uNight)+F.r*mix(.62,.34,uNight)+(n2-.5)*mix(.50,.44,uNight)+(n3-.5)*.22+(n4-.5)*mix(.55,.30,uNight)*near*(1.-.5*uCalm); 
  vec4 L=uNight>.5?uMo:uSu; float gx=exp(-pow((p.x-L.x)/(uU*(26.+v*.42)),2.))*(1.-smoothstep(230.,330.,v)); D-=gx*L.w*mix(.42,.85,uNight)*(.35+1.1*n3)*(1.-F.r*.6); D-=F.g*.8*(.4+n3)+g*.4*(.3+n3);
  D=clamp(D,0.,1.)*k; float S=abs(f)*2.; float w=max(fwidth(q)*2.1,.13),ink=clamp((D-S)/w+.5,0.,1.)*smoothstep(.03,.08,D); vec3 P=mix(cP,cH,uDusk*.55*(1.-near))+grain(p),B=mix(P,cW,clamp(D*mix(.62,.85,uNight)+F.r*.12,0.,1.)); B=mix(B,cL,clamp(gx*L.w*uNight*.55*n3+F.g*.5*n3*uNight+g*.25*n3*uNight,0.,1.)); vec3 c=mix(B,cI,ink); c=mix(c,cL,clamp(gx*L.w*uNight*smoothstep(.62,.80,n3)*(1.-ink)*.8,0.,1.)); o=vec4(c,1.); }`

// plain coloured paper with a little fibre in it
const PAPER = `in vec2 t,p; ${HEAD}
uniform vec3 cB; void main(){ float f=vn(p*vec2(.5,.030)/max(uU,.4)+7.)*.5+vn(p*vec2(.025,.6)/max(uU,.4))*.5; vec3 c=cB*(1.+(f-.5)*.10)+grain(p)*1.5; c*=1.-.16*smoothstep(.55,1.15,length(p/uV-vec2(.5,.62))); o=vec4(c,1.); }`
// space: rings cut around a planet, wider and brighter close to it, and stars with cut rays
const SPACE = `in vec2 t,p; ${HEAD}
uniform vec4 uPl,uTx; void main(){ vec2 d=p-uPl.xy; float r=length(d)/uPl.z,a=atan(d.x,-d.y),k=come(p),h=(r-1.)*uPl.z/uU; float gl=exp(-max(r-1.,0.)*2.5),n=vn(vec2(a*5.+uT*.012,h*.016)),n2=vn(vec2(a*r*26.-uT*.05,floor(h/5.4)*3.7));
  float D=.965-.60*gl+(n-.5)*.17,f=h/5.4+(vn(vec2(a*9.,h*.03))-.5)*.35,S=abs(fract(f)-.5)*2.+(n2-.5)*.26,w=max(fwidth(f)*2.1,.12); float ink=clamp((D-S)/w+.5,0.,1.); vec3 P=mix(cW,cP,clamp(gl*1.25,0.,1.))+grain(p),c=mix(P,cI,mix(1.,ink,k));
  vec2 q=(p-uPl.xy)/uU/19.,qi=floor(q),qf=fract(q)-.5; float s=h1(qi+3.7); vec2 so=(vec2(h1(qi+1.3),h1(qi+7.9))-.5)*.7; float sd=length(qf-so)*19.*uU,tw=.6+.4*sin(uT*(.8+s*2.)+s*40.),words=smoothstep(uTx.x-1.,uTx.x,p.x)*step(p.x,uTx.z)*step(uTx.y,p.y)*step(p.y,uTx.w); c=mix(c,cL,clamp(mix(.5,1.35,h1(qi+9.1))*sqrt(uU)-sd+.5,0.,1.)*step(.66,s)*tw*k*(1.-words)*smoothstep(1.,1.12,r));
  vec2 b=(p-uPl.xy)/uU/150.,bi=floor(b),bf=fract(b)-.5; float bs=h1(bi+21.3); vec2 bo=(vec2(h1(bi+4.1),h1(bi+2.9))-.5)*.62,v=(bf-bo)*150.; float R=mix(5.,11.,h1(bi+6.6))*(.85+.15*sin(uT*1.3+bs*30.)),l=length(v),an=abs(fract(atan(v.y,v.x)/6.2831853*4.+.5)-.5)/4.*6.2831853*l,ray=clamp((1.05*(1.-l/R)+.35-an)*uU+.5,0.,1.)*step(l,R),core=clamp((1.7-l)*uU+.5,0.,1.); c=mix(c,cL,max(ray,core)*step(.58,bs)*k*(1.-words)*smoothstep(1.02,1.2,r)); o=vec4(c,1.); }`
// a handball that is also a moon: real seams, shaded with lines
const MOON = `in vec2 t,p; ${HEAD}
uniform mat3 uB; uniform vec3 uLi; uniform float uRa; const float F=1.61803398875;
void test(vec3 p,vec3 c,float w,inout vec2 b){ float d=dot(p,normalize(c))*w; if(d>b.x){ b.y=b.x; b.x=d; } else if(d>b.y) b.y=d; } void two(vec3 p,vec3 c,float w,inout vec2 b){ test(p,c,w,b); test(p,-c,w,b); }
void main(){ vec2 v=(t-.5)*2.*vec2(1.,-1.)*1.03; float r=length(v),m=clamp((1.-r)*uRa+.5,0.,1.); if(m<=0.) discard; vec3 n=vec3(v,sqrt(max(0.,1.-r*r))),q=uB*n; vec2 b=vec2(-9.); float a=.42966,h=.44106; two(q,vec3(0.,1.,F),a,b); two(q,vec3(0.,1.,-F),a,b); two(q,vec3(1.,F,0.),a,b); two(q,vec3(-1.,F,0.),a,b); two(q,vec3(F,0.,1.),a,b); two(q,vec3(-F,0.,1.),a,b); two(q,vec3(1.,1.,1.),h,b); two(q,vec3(-1.,1.,1.),h,b); two(q,vec3(1.,-1.,1.),h,b); two(q,vec3(1.,1.,-1.),h,b); two(q,vec3(1./F,0.,F),h,b); two(q,vec3(-1./F,0.,F),h,b); two(q,vec3(F,1./F,0.),h,b); two(q,vec3(F,-1./F,0.),h,b); two(q,vec3(0.,F,1./F),h,b); two(q,vec3(0.,F,-1./F),h,b);
  float g=(b.x-b.y)/max(n.z,.25)*uRa,seam=clamp(1.5*sqrt(uU)-g*1.15+.5,0.,1.),puff=smoothstep(0.,.10,b.x-b.y); vec3 nn=normalize(n+(1.-puff)*.0); float li=max(0.,dot(nn,uLi)),D=1.-pow(clamp(.10+li*1.12,0.,1.),.8); D+=(1.-puff)*.18*(1.-li); float f=asin(clamp(dot(n,normalize(vec3(.35,.90,.25))),-1.,1.))*uRa/uU/4.6,S=abs(fract(f)-.5)*2.,w=max(fwidth(f)*2.2,.12),ink=clamp((D-S)/w+.5,0.,1.)*smoothstep(.03,.09,D); float f2=asin(clamp(dot(n,normalize(vec3(-.75,.45,.5))),-1.,1.))*uRa/uU/4.6,S2=abs(fract(f2)-.5)*2.; ink=max(ink,clamp((D*1.5-.95-S2)/max(fwidth(f2)*2.2,.12)+.5,0.,1.)*smoothstep(.6,.7,D)); float rim=clamp(1.3-(1.-r)*uRa+.5,0.,1.); vec3 P=cP+grain(p),c=mix(mix(P,cW,clamp(D*.6,0.,1.)),cI,max(max(ink,seam),rim)); o=vec4(c*m,m); }`
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
export const mixc = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))
// how the light and the colours change over a day. rise and set in hours
export const DAY = { p: hex('#F4EBDC'), w: hex('#A9BEEC'), i: hex('#1C3BB0'), l: hex('#FFFFFF'), h: hex('#F1C9A8') }, NIGHT = { p: hex('#3C62D8'), w: hex('#1B3AAE'), i: hex('#0B1650'), l: hex('#FFF1CF'), h: hex('#3C62D8') }
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export function sky(h, rise, set) {
  const night = 1 - smooth(rise - 0.7, rise + 0.7, h) * (1 - smooth(set - 0.5, set + 0.9, h)), dusk = Math.exp(-(((h - set + 0.35) / 0.85) ** 2)) + 0.6 * Math.exp(-(((h - rise - 0.3) / 0.8) ** 2)), day = h >= rise - 0.2 && h <= set + 0.2, f = day ? clamp((h - rise) / (set - rise)) : clamp(((h < rise ? h + 24 : h) - set) / (24 - set + rise))
  const K = [0.12, 0.42, 0.70, 0.93], w = [0, 0, 0, 0]; let i = 0; while (i < 3 && f > K[i + 1]) i++; const t = clamp((f - K[i]) / ((K[i + 1] || 1) - K[i])); if (i < 3) { w[i] = 1 - t; w[i + 1] = t } else w[3] = 1; if (f < K[0]) { w.fill(0); w[0] = 1 }
  return { night, dusk: clamp(dusk) * (1 - night * 0.55), day, f, w, amb: lerp(0.44, 0.15, night), dir: lerp(0.86, 0.44, night) * (day ? 1 - 0.35 * dusk : 1), pal: Object.fromEntries(['p', 'w', 'i', 'l', 'h'].map(k => [k, mixc(DAY[k], NIGHT[k], night)])) }
}
// sunrise and sunset in Valencia for a date, in local hours
export function sunTimes(d, off, lat = 39.47, lng = -0.376) {
  const n = Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5), g = 2 * Math.PI / 365 * (n - 1), r = Math.PI / 180, eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)), de = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g), ha = Math.acos(Math.cos(90.833 * r) / (Math.cos(lat * r) * Math.cos(de)) - Math.tan(lat * r) * Math.tan(de)) / r
  return [(720 - 4 * (lng + ha) - eq) / 60 + off, (720 - 4 * (lng - ha) - eq) / 60 + off]
}

// all pictures of a scene come in one plain zip, stored one after the other
const unpack = async url => { const b = await (await fetch(url)).arrayBuffer(), v = new DataView(b), out = {}; let p = 0; while (p + 30 < b.byteLength && v.getUint32(p, true) === 0x04034b50) { const l = v.getUint32(p + 18, true), n = v.getUint16(p + 26, true), x = v.getUint16(p + 28, true), k = new TextDecoder().decode(new Uint8Array(b, p + 30, n)); p += 30 + n + x; out[k.replace('.webp', '')] = new Blob([new Uint8Array(b, p, l)], { type: 'image/webp' }); p += l } return out }
export function press(cv, names, url, places, more = [], build, opt = {}) {
  let gl = null, P = null, T = {}, pics = null, fb = null, ft = null, fs = [1, 1], va = null
  const sc = scene(cv, { alpha: !!opt.alpha, premultipliedAlpha: true, antialias: false }, [[QV, LAYER], [QV, SKY], [QV, WATER], [QV, PAPER], [QV, SPACE], [QV, MOON], ...more], q => { gl = q.G.gl; q.drawn = false; P = { layer: q.P[0], sky: q.P[1], water: q.P[2], paper: q.P[3], space: q.P[4], moon: q.P[5], more: q.P.slice(6) }; T = {}; fb = null; const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); q.P.forEach(p => { p.v = gl.createVertexArray(); gl.bindVertexArray(p.v); const l = p.a('a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0) }); gl.bindVertexArray(null); build && build(gl, P.more, q.G) }, () => { T = {}; fb = null })
  cv.style.opacity = 0; cv.style.transition = 'opacity .5s' // nothing black before the first print
  const files = names.flatMap(n => [n, n + '_l'])
  const tex = (p, red) => { const t = gl.createTexture(); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, red ? gl.R8 : gl.RGBA8, red ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, p); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return { t, w: p.width, h: p.height } }
  const X = {
    warm() { if (!pics && !S.gate) { pics = {}; unpack(url).then(async B => { for (const k of files) if (B[k]) pics[k] = await createImageBitmap(B[k], { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) }).catch(() => {}) } sc.warm(); if (sc.dead) cv.style.opacity = 1; return !sc.dead }, sleep: sc.sleep, get dead() { return sc.dead },
    // one picture a frame goes to the graphics card
    ready() { if (!sc.poll() || !pics) return false; const m = files.find(k => !T[k]); if (m) { if (pics[m]) T[m] = tex(pics[m], m.endsWith('_l')); return !files.some(k => !T[k]) } return true },
    begin(W, H, st) { X.st = st; X.W = W; X.H = H; X.gl = gl; gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindFramebuffer(gl.FRAMEBUFFER, X.out || null); gl.viewport(0, 0, W, H) },
    use(p, V, O) { const s = X.st, u = p.u; gl.useProgram(p.p); gl.bindVertexArray(p.v); gl.uniform2f(u.uV, ...V); gl.uniform2f(u.uO, ...O); gl.uniform1f(u.uU, s.u); gl.uniform1f(u.uT, s.t); gl.uniform1f(u.uInk, s.ink); u.uTu && gl.uniform4f(u.uTu, 0, 0, 0, 0); gl.uniform1f(u.uNight, s.night); gl.uniform3f(u.cP, ...s.pal.p); gl.uniform3f(u.cW, ...s.pal.w); gl.uniform3f(u.cI, ...s.pal.i); gl.uniform3f(u.cL, ...s.pal.l); u.cH && gl.uniform3f(u.cH, ...s.pal.h); gl.uniform4fv(u.uGl, s.glow); u.uSu && gl.uniform4f(u.uSu, ...s.sunP); u.uMo && gl.uniform4f(u.uMo, ...s.moonP); u.uHz && gl.uniform1f(u.uHz, s.hz); u.uDusk && gl.uniform1f(u.uDusk, s.dusk); u.uCalm && gl.uniform1f(u.uCalm, s.calm || 0); if (u.uQf) { gl.uniform1f(u.uQf, s.quiet ? s.quietF || 40 : 0); gl.uniform1f(u.uQs, s.quietS ?? 1); if (s.quiet) gl.uniform4fv(u.uQb, s.quiet) } u.cS && gl.uniform4f(u.cS, ...(s.sunC || [0, 0, 0, 0])); u.uTx && gl.uniform4f(u.uTx, ...(s.words || [0, 0, 0, 0])) },
    // o: far (0..1), sway, frame, win, flip (y of the water line), wash, cloth and hair (their colours), ink and tint (printed in another colour)
    layer(n, x, y, w, h, o = {}) {
      const s = X.st, p = P.layer, u = p.u, q = places[n], S_ = T[n], L = T[n + '_l'], N = q[6] || 1; if (!S_ || !L) return; const V = o.V || [X.W, X.H], O = o.O || [0, 0]; X.use(p, V, O)
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S_.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, L.t); gl.uniform1i(u.uS, 0); gl.uniform1i(u.uL, 1)
      if (o.flip !== undefined) { gl.uniform4f(u.uR, x, o.flip + (o.flip - y) * (o.long || 1), w, -h * (o.long || 1)); gl.uniform1f(u.uMode, 1) } else { gl.uniform4f(u.uR, x, y, w, h); gl.uniform1f(u.uMode, 0) }
      o.mirror ? gl.uniform4f(u.uC, 1, 0, -1, 1) : gl.uniform4f(u.uC, 0, 0, 1, 1); o.turn ? gl.uniform4f(u.uTu, o.turn[0], o.turn[1], o.turn[2], 1) : gl.uniform4f(u.uTu, 0, 0, 0, 0); gl.uniform4f(u.uW, ...(o.w || s.w)); gl.uniform4f(u.uN, o.frame || 0, N, 0, (o.win || 0) * s.night); gl.uniform1f(u.uSky, s.amb * (o.amb || 1)); gl.uniform1f(u.uSun, s.dir * (o.dir || 1)); gl.uniform1f(u.uFar, o.far ?? 1); gl.uniform1f(u.uLh, L.h / 6); gl.uniform1f(u.uSway, o.sway || 0); gl.uniform1f(u.uWash, o.wash ?? 0.8); gl.uniform1f(u.uHalo, o.halo || 0); gl.uniform2f(u.uPx, 1 / w, 1 / h); gl.uniform4f(u.uCl, ...(o.cloth || [0, 0, 0]), o.cloth ? 1 : 0); gl.uniform4f(u.uHa, ...(o.hair || [0, 0, 0]), o.hair ? 1 : 0); if (o.ink) { gl.uniform3f(u.cI, ...o.ink); gl.uniform3f(u.cW, ...o.tint) } gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
    sky(y1) { const p = P.sky; X.use(p, [X.W, X.H], [0, 0]); gl.uniform4f(p.u.uR, 0, 0, X.W, y1); gl.uniform4f(p.u.uC, 0, 0, 1, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) },
    // what the water sees: the scene upside down, only as dark and light
    mirror(y0, y1, dark, draw) {
      const w = Math.max(64, Math.round(X.W / 3)), h = Math.max(32, Math.round((y1 - y0) / 3)); if (!fb || fs[0] !== w || fs[1] !== h) { if (ft && gl.isTexture(ft)) gl.deleteTexture(ft); ft = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ft); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); fb = fb || gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ft, 0); fs = [w, h] }
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.clearColor(dark, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); draw({ V: [X.W, y1 - y0], O: [0, y0] }); gl.bindFramebuffer(gl.FRAMEBUFFER, X.out || null); gl.viewport(0, 0, X.W, X.H)
    },
    water(y0, y1, depth) { const p = P.water; X.use(p, [X.W, X.H], [0, 0]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ft); gl.uniform1i(p.u.uF, 0); gl.uniform4f(p.u.uR, 0, y0, X.W, y1 - y0); gl.uniform4f(p.u.uC, 0, 0, 1, 1); gl.uniform1f(p.u.uBt, depth); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) },
    paper(c) { const p = P.paper; X.use(p, [X.W, X.H], [0, 0]); gl.uniform4f(p.u.uR, 0, 0, X.W, X.H); gl.uniform4f(p.u.uC, 0, 0, 1, 1); gl.uniform3f(p.u.cB, ...c); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) },
    space(pl) { const p = P.space; X.use(p, [X.W, X.H], [0, 0]); gl.uniform4f(p.u.uTu, 0, 0, 0, 0); gl.uniform4f(p.u.uR, 0, 0, X.W, X.H); gl.uniform4f(p.u.uC, 0, 0, 1, 1); gl.uniform4f(p.u.uPl, ...pl, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) },
    moon(x, y, r, M, li) { const p = P.moon; X.use(p, [X.W, X.H], [0, 0]); gl.uniform4f(p.u.uTu, 0, 0, 0, 0); gl.uniform4f(p.u.uR, x - r * 1.03, y - r * 1.03, r * 2.06, r * 2.06); gl.uniform4f(p.u.uC, 0, 0, 1, 1); gl.uniformMatrix3fv(p.u.uB, true, M); gl.uniform3f(p.u.uLi, ...li); gl.uniform1f(p.u.uRa, r); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) },
    end() { gl.bindVertexArray(null); sc.drawn = true; if (!X.seen) { X.seen = true; cv.style.opacity = 1 } },
  }
  return X
}
