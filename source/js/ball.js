import { scene } from './core.js'

// A screen printed ball: flat inks, halftone shade, real rolling seams.
const FS = `
in vec2 v; out vec4 o;
uniform mat3 uR; uniform int uSkin; uniform vec3 c0,c1,c2,c3,uTo; uniform float uFlat,uPx; uniform vec3 uClk; uniform vec4 uHole;
const float P = 1.61803398875;
void test(vec3 p, vec3 c, float w, float id, inout vec3 b){ float d = dot(p,normalize(c))*w; if(d>b.x){ b.y=b.x; b.x=d; b.z=id; } else if(d>b.y) b.y=d; }
void two(vec3 p, vec3 c, float w, float id, inout vec3 b){ test(p,c,w,id,b); test(p,-c,w,id,b); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.)); }
void main(){
  float r = length(v); float mask = 1.-smoothstep(1.-uPx*1.6,1.-uPx*.2,r);
  if(mask<=0.){ o=vec4(0.); return; }
  vec3 n = vec3(v, sqrt(max(0.,1.-r*r))); vec3 p = uR*n; vec3 col = c0; float e = uPx*1.2;
  if(uSkin==0){
    // 12 pentagons and 20 hexagons, the classic hand stitched ball
    vec3 b = vec3(-9.,-9.,0.); float wp=.42966, wh=.44106;
    two(p,vec3(0.,1.,P),wp,1.,b); two(p,vec3(0.,1.,-P),wp,1.,b); two(p,vec3(1.,P,0.),wp,1.,b); two(p,vec3(-1.,P,0.),wp,1.,b); two(p,vec3(P,0.,1.),wp,1.,b); two(p,vec3(-P,0.,1.),wp,1.,b);
    two(p,vec3(1.,1.,1.),wh,0.,b); two(p,vec3(-1.,1.,1.),wh,0.,b); two(p,vec3(1.,-1.,1.),wh,0.,b); two(p,vec3(1.,1.,-1.),wh,0.,b);
    two(p,vec3(1./P,0.,P),wh,0.,b); two(p,vec3(-1./P,0.,P),wh,0.,b); two(p,vec3(P,1./P,0.),wh,0.,b); two(p,vec3(P,-1./P,0.),wh,0.,b); two(p,vec3(0.,P,1./P),wh,0.,b); two(p,vec3(0.,P,-1./P),wh,0.,b);
    if(b.z>.5) col = c1;
    float g = (b.x-b.y)/max(n.z,.22); col = mix(c2,col,smoothstep(.0075,.0075+e*.55,g));
  } else if(uSkin==1){
    // a float on the Adriatic
    float a = abs(p.y); float k = 1.-smoothstep(.30,.30+e,a); col = mix(c0,c1,k); col = mix(col,c2,smoothstep(.93,.93+e,a));
    float l = abs(a-.30); col = mix(c2,col,smoothstep(.012,.012+e,l));
  } else if(uSkin==2){
    // a globe of dots
    float la = asin(clamp(p.y,-1.,1.)), lo = atan(p.x,p.z); float rows = 15.; float ri = floor(la/3.14159*rows+.5); float lat = ri*3.14159/rows; float cnt = max(1.,floor(cos(lat)*30.+.5));
    float ci = floor(lo/6.28318*cnt+.5); float lon = ci*6.28318/cnt; vec3 c = vec3(cos(lat)*sin(lon),sin(lat),cos(lat)*cos(lon));
    float d = length(p-c); col = mix(c1,c0,smoothstep(.050,.050+e*1.4,d/max(.6,n.z)));
  } else if(uSkin==4){
    // a working clock
    float t = atan(v.x,v.y); 
    float k = abs(fract(t/6.28318*12.+.5)-.5)/12.*6.28318*r; col = mix(c1,col,max(smoothstep(.022,.022+e,k), 1.-step(.76,r)*step(r,.90)));
    vec2 h = vec2(sin(uClk.x),cos(uClk.x)), m = vec2(sin(uClk.y),cos(uClk.y)), s = vec2(sin(uClk.z),cos(uClk.z));
    col = mix(c1,col,smoothstep(.055,.055+e,seg(v,vec2(0.),h*.44))); col = mix(c1,col,smoothstep(.038,.038+e,seg(v,vec2(0.),m*.68)));
    col = mix(c2,col,smoothstep(.013,.013+e,seg(v,-s*.16,s*.78))); col = mix(c2,col,smoothstep(.075,.075+e,r));
  }
  float dark = smoothstep(.60,-.42,dot(n,vec3(-.44,.60,.668)));
  float cells = 21.; vec2 g = mat2(.927,-.375,.375,.927)*v*cells; float d = length(fract(g)-.5); float ra = sqrt(dark)*.60, w = uPx*cells*.9;
  if(uSkin!=4) col = mix(col,c3,(1.-smoothstep(ra-w,ra+w,d))*step(.012,dark));
  if(uSkin!=4) col = mix(col,vec3(1.),smoothstep(.972,.972+e*.35,dot(n,normalize(vec3(-.42,.56,.71))))*.92);
  if(uHole.a>0.){ float h = length(v/vec2(.30,.44)); col = mix(uHole.rgb,col,smoothstep(1.-e*3.,1.+e*3.,h)*uHole.a + (1.-uHole.a)); }
  col = mix(col,uTo,uFlat);
  o = vec4(col*mask,mask);
}`
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
const mul = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return r }
const rx = a => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)]
const ry = a => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)]
const rz = a => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1]

export function makeBall(cv, res = 640) {
  cv.width = cv.height = res
  let key = ''
  const sc = scene(cv, { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false }, [['in vec2 a; out vec2 v; void main(){ v=a; gl_Position=vec4(a,0.,1.); }', FS]], s => {
    const { gl } = s.G, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const l = s.P[0].a('a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); key = ''
  })
  return {
    get dead() { return sc.dead }, get ok() { return sc.ok || sc.poll() }, warm: sc.warm, sleep: sc.sleep, poll: sc.poll,
    draw(s) {
      if (!sc.poll()) return false
      const { gl } = sc.G, pr = sc.P[0]
      const k = [s.ax, s.ay, s.az, s.flat, s.skin, s.px, s.hole || 0, s.clk ? s.clk[2] : 0].map(x => (+x || 0).toFixed(4)).join() + s.c.join() + s.to
      if (k === key) return false; key = k
      const M = mul(rx(s.ax || 0), mul(ry(s.ay || 0), rz(s.az || 0)))
      gl.viewport(0, 0, res, res); gl.useProgram(pr.p)
      gl.uniformMatrix3fv(pr.u.uR, true, M); gl.uniform1i(pr.u.uSkin, s.skin | 0)
      s.c.forEach((h, i) => gl.uniform3f(pr.u['c' + i], ...hex(h)))
      gl.uniform3f(pr.u.uTo, ...hex(s.to || s.c[0])); gl.uniform1f(pr.u.uFlat, s.flat || 0); gl.uniform1f(pr.u.uPx, s.px || 2 / res)
      gl.uniform3f(pr.u.uClk, ...(s.clk || [0, 0, 0])); const h = s.hole ? hex(s.holeCol) : [0, 0, 0]; gl.uniform4f(pr.u.uHole, h[0], h[1], h[2], s.hole || 0)
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return true
    },
  }
}
