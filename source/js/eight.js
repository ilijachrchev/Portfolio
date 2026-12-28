// One pipe, bent into an 8. Stand it up and it is the 8 of 8x, lay it down and it is infinity.
// Inside each loop sits the next one, a quarter turn behind, so diving in never ends.
const CC = 0.60, RO = 0.40, SEG = 260, SIDE = 22 // loop centre and radius, in half widths
const LN = Math.sqrt(CC * CC - RO * RO), PHI = Math.asin(RO / CC), ARC = RO * (Math.PI + 2 * PHI), LOBE = 2 * LN + ARC, TOT = LOBE * 2
const n = v => v.toFixed(6)
const CURVE = `
const float LN=${n(LN)},PHI=${n(PHI)},ARC=${n(ARC)},LOBE=${n(LOBE)},TOT=${n(TOT)};
uniform vec4 uS; // lobe size right, left, pipe radius, crossing height
// walk along the line: out over the crossing, round the right loop, back under it, round the left loop
vec3 lobe(float s,out vec2 d){ // s in 0..LOBE for the right loop, leaving the crossing upwards
  float sp=sin(PHI),cp=cos(PHI); if(s<LN){ d=vec2(cp,sp); return vec3(d*s,0.); } if(s>LOBE-LN){ d=vec2(-cp,sp); return vec3(vec2(cp,-sp)*(LOBE-s),0.); }
  float a=1.5707963+PHI-(s-LN)/${n(RO)}; d=vec2(sin(a),-cos(a)); return vec3(${n(CC)}+${n(RO)}*cos(a),${n(RO)}*sin(a),0.); }
vec3 walk(float s,out vec2 d){ s=mod(s,TOT); vec3 p; if(s<LOBE){ p=lobe(s,d); p.xy*=uS.x; } else { p=lobe(s-LOBE,d); p.xy*=vec2(-uS.y,uS.y); d.x=-d.x; } p.z=uS.w*cos(6.2831853*s/TOT); return p; }
`
const TV = `in vec2 a; ${CURVE} uniform vec4 uM,uF; uniform vec4 uK,uT3; out vec3 nr; out vec3 lp; out float sv; out float dep;
// uM: a,b,tx,ty of the flat move to the screen.  uK: how much is drawn, first s, last s, squash.  uT3: tilt x,y, scale in px
void main(){ float s=mix(uK.y,uK.z,a.x)*TOT,g=uK.x*TOT,r=uS.z; float full=step(.9999,uK.x); float s2=full>.5?s:min(s,g); vec2 d; vec3 p=walk(s2+.0001,d); float rr=r; if(full<.5){ float q=max(0.,(s2-(g-r))/r),q0=max(0.,(r-s2)/r); rr*=sqrt(max(0.,1.-q*q))*sqrt(max(0.,1.-q0*q0)); }
  float t=a.y*6.2831853; vec3 T=normalize(vec3(d,-uS.w*6.2831853/TOT*sin(6.2831853*s2/TOT))),B=normalize(vec3(-d.y,d.x,0.)),Z=cross(T,B); float c=cos(t),q=sin(t); float e=uK.w; vec2 pr=vec2(sign(c)*pow(abs(c),e),sign(q)*pow(abs(q),e)); vec2 nn=normalize(vec2(sign(c)*pow(abs(c)+1e-4,2.-e),sign(q)*pow(abs(q)+1e-4,2.-e)));
  vec3 P=p+rr*(pr.x*B+pr.y*Z); nr=nn.x*B+nn.y*Z; lp=p; sv=s2/TOT;
  float cx=cos(uT3.x),sx=sin(uT3.x),cy=cos(uT3.y),sy=sin(uT3.y); mat3 Q=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy)*mat3(1.,0.,0.,0.,cx,sx,0.,-sx,cx);
  float sc=length(uM.xy); vec2 u=uM.xy/sc; vec3 w=vec3(P.x*u.x-P.y*u.y,P.x*u.y+P.y*u.x,P.z); nr=vec3(nr.x*u.x-nr.y*u.y,nr.x*u.y+nr.y*u.x,nr.z); w=Q*w; nr=Q*nr; dep=w.z; w.xy*=sc*(1.+w.z*.10); vec2 o=w.xy+uM.zw;
  gl_Position=vec4(o.x/uF.x*2.-1.,1.-o.y/uF.y*2.,0.,1.); nr.y=-nr.y; }`
const TF = `in vec3 nr,lp; in float sv,dep; ${CURVE} uniform vec4 uK,uB; uniform vec3 uA,uH,uD3; uniform float uT; out vec4 o;
float soft(vec3 r,vec3 c,vec2 s){ vec3 x=normalize(cross(vec3(0.,1.,0.),c)),y=cross(c,x); float d=dot(r,c); vec2 q=vec2(dot(r,x),dot(r,y))/max(d,.001); vec2 e=smoothstep(s+.22,s-.10,abs(q)); return e.x*e.y*step(0.,d); }
// uA: colour, uH: colour of the light side, uD3: colour of the shade.  uB: pulse place, pulse strength, alpha, own shadow
void main(){ vec3 N=normalize(nr); float nz=N.z; if(nz<=0.) discard; vec3 V=vec3(0.,0.,1.),R=reflect(-V,N); vec3 L=normalize(vec3(-.45,.75,.62)); float d=dot(N,L)*.5+.5;
  vec3 c=mix(uD3,uA,smoothstep(.12,.62,d)); c=mix(c,uH,smoothstep(.62,1.02,d)*.75);
  c+=uH*.16*pow(1.-nz,2.5); // light from behind
  float box=soft(R,normalize(vec3(-.35,.80,.50)),vec2(.62,.20)),strip=soft(R,normalize(vec3(.92,.10,.38)),vec2(.10,.80)),low=soft(R,normalize(vec3(-.2,-.95,.25)),vec2(.9,.12)); float fr=.05+.95*pow(1.-nz,5.);
  c+=vec3(1.)*(box*.52+strip*.22+low*.10)*(.55+fr);
  // where the pipe passes under itself it is in its own shade
  float cp=cos(PHI),sp=sin(PHI); float under=smoothstep(-.02,-.09,lp.z)*uB.w; float ds=abs(lp.x*sp-lp.y*cp); c*=1.-under*.72*exp(-ds*ds/(uS.z*uS.z*2.1));
  // something keeps running through it
  float q=fract(sv-uB.x+.5)-.5; float head=exp(-pow(max(q,0.)*70.,2.))*exp(min(q,0.)*16.); c+=(uH*.55+vec3(.35))*head*uB.y*(.35+.65*nz);
  float al=clamp(nz/max(fwidth(nz),.0001)*.9,0.,1.)*uB.z; o=vec4(min(c,1.)*al,al); }`
const FV = `in vec2 a; ${CURVE} uniform vec4 uM,uF; uniform float uSide; void main(){ vec2 d; vec3 p=a.y<.5?vec3(0.):lobe(a.x*LOBE,d); p.xy*=uSide>0.?vec2(uS.x):vec2(-uS.y,uS.y); vec2 o=vec2(p.x*uM.x-p.y*uM.y,p.x*uM.y+p.y*uM.x)+uM.zw; gl_Position=vec4(o.x/uF.x*2.-1.,1.-o.y/uF.y*2.,0.,1.); }`
const FF = `uniform vec4 uCol; out vec4 o; void main(){ o=vec4(uCol.rgb*uCol.a,uCol.a); }`
export const EIGHT = [[TV, TF], [FV, FF]]

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
// pipe colour, light side, shade, and what lies behind the loop
const WORLD = [
  { a: '#1D3BFF', h: '#8FA8FF', d: '#0A1A9A', in: '#6E1028' },
  { a: '#EADDC8', h: '#FFFFFF', d: '#A97B77', in: '#1D3BFF' },
  { a: '#C9D2FF', h: '#F6F8FF', d: '#4C61E6', in: '#F4EBDC' },
].map(w => ({ a: hex(w.a), h: hex(w.h), d: hex(w.d), in: hex(w.in) }))
export const DEEP = WORLD.length
const PIPE = 0.165, Q = 0.196 // how small the next one is

export function eight(gl, [TP, FP]) {
  const vao = gl.createVertexArray(), ib = gl.createBuffer(), vb = gl.createBuffer(); gl.bindVertexArray(vao)
  const v = new Float32Array((SEG + 1) * (SIDE + 1) * 2); let k = 0; for (let i = 0; i <= SEG; i++) for (let j = 0; j <= SIDE; j++) { v[k++] = i / SEG; v[k++] = j / SIDE }
  const ix = new Uint16Array(SEG * SIDE * 6); k = 0; for (let i = 0; i < SEG; i++) for (let j = 0; j < SIDE; j++) { const a = i * (SIDE + 1) + j, b = a + SIDE + 1; ix[k++] = a; ix[k++] = b; ix[k++] = a + 1; ix[k++] = a + 1; ix[k++] = b; ix[k++] = b + 1 }
  gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(TP.a('a')); gl.vertexAttribPointer(TP.a('a'), 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW)
  const fao = gl.createVertexArray(), fb = gl.createBuffer(), fn = 98; gl.bindVertexArray(fao); const fv = new Float32Array(fn * 2); for (let i = 0; i < fn - 1; i++) { fv[(i + 1) * 2] = i / (fn - 2); fv[(i + 1) * 2 + 1] = 1 } gl.bindBuffer(gl.ARRAY_BUFFER, fb); gl.bufferData(gl.ARRAY_BUFFER, fv, gl.STATIC_DRAW); gl.enableVertexAttribArray(FP.a('a')); gl.vertexAttribPointer(FP.a('a'), 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null)
  // plane geometry with turn and scale in one: complex numbers
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], pw = z => { const m = Q ** z, t = -Math.PI / 2 * z; return [m * Math.cos(t), m * Math.sin(t)] }
  const st = pw(1), den = [1 - st[0], -st[1]], m2 = den[0] ** 2 + den[1] ** 2, FIX = [CC * den[0] / m2, -CC * den[1] / m2] // the point everything dives into
  return {
    // e: x,y centre, r half width in px, turn (0 lying, -90 deg standing), grow, z dive depth, pulse, tilt x,y, uneven loops, inside: how far the next ones have grown
    draw(e, W, H, d, t) {
      const base = [e.r * Math.cos(e.turn), e.r * Math.sin(e.turn)], a = e.a === undefined ? 1 : e.a, ins = e.inside || 0
      const move = (lv, left) => { // from the plane of ring lv to the screen
        const k = pw(lv - e.z), off = left ? mul([-CC - FIX[0], -FIX[1]], pw(lv - 1 - e.z)) : mul([-FIX[0], -FIX[1]], k), c = [off[0] + FIX[0], off[1] + FIX[1]], q = mul(base, k), o = mul(base, c); return [q[0], q[1], e.x + o[0], e.y + o[1]] }
      const pipe = (M, w, o) => {
        if (o.grow <= 0) return; const p = TP; gl.bindVertexArray(vao); gl.useProgram(p.p); gl.uniform4f(p.u.uF, W, H, 0, 0); gl.uniform4f(p.u.uM, ...M); gl.uniform4f(p.u.uS, o.s1, o.s2, PIPE, PIPE * 1.02); gl.uniform4f(p.u.uT3, o.tx, o.ty, 0, 0); gl.uniform3f(p.u.uA, ...w.a); gl.uniform3f(p.u.uH, ...w.h); gl.uniform3f(p.u.uD3, ...w.d); gl.uniform4f(p.u.uB, o.pulse, o.ps, a, clamp01((o.grow - 0.5) * 3))
        // the far half first, the strand on top last
        const run = (s0, s1) => { gl.uniform4f(p.u.uK, o.grow, s0, s1, 0.86); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0) }
        run(0.25, 0.75); if (o.grow < 1) { run(0.75, 1); run(0, 0.25) } else run(0.75, 1.25) }
      const hole = (M, side, col, al, o) => { const p = FP; gl.bindVertexArray(fao); gl.useProgram(p.p); gl.uniform4f(p.u.uF, W, H, 0, 0); gl.uniform4f(p.u.uM, ...M); gl.uniform4f(p.u.uS, o.s1, o.s2, PIPE, 0); gl.uniform1f(p.u.uSide, side); gl.uniform4f(p.u.uCol, ...col, al * a); gl.drawArrays(gl.TRIANGLE_FAN, 0, fn) }
      const big = M => Math.hypot(M[0], M[1]), lv0 = Math.max(0, Math.min(DEEP - 1, Math.floor(e.z - 0.7)))
      for (let lv = lv0; lv < DEEP; lv++) {
        if (lv && ins <= 0) break; const M = move(lv), w = WORLD[lv]; if (big(M) < 4) break
        const own = lv ? { s1: 1, s2: 1, tx: 0, ty: 0, grow: lv === 1 ? ins : 1, pulse: t * 0.16 + lv * 0.3, ps: 0.6 } : { s1: e.s1, s2: e.s2, tx: e.tx || 0, ty: e.ty || 0, grow: e.grow, pulse: t * 0.16, ps: e.pulse }, al = lv ? 1 : clamp01(ins * 2.4)
        if (al > 0) { hole(M, 1, w.in, al, own); hole(M, -1, w.in, al, own); if (lv + 1 < DEEP) { const ML = move(lv + 1, true); if (big(ML) > 4 && e.z - lv < 0.6) pipe(ML, WORLD[lv + 1], { s1: 1, s2: 1, tx: 0, ty: 0, grow: lv ? 1 : ins, pulse: t * 0.16 + 0.6, ps: 0.6 }) } }
        pipe(M, w, own)
      }
    },
  }
}
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v)
