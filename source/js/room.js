import { S, $, $$, clamp, lerp, damp, seg, E, scene, loadBitmap } from './core.js'

// A real room at night, built in 3D. The page knows the colour, the direction and the distance of
// every point in it, so the torch lights it the way a torch would: shadows move, brass shines, dust
// floats in the beam. Behind the light stays the dot pattern a depth camera throws on things.
const LIB = `
uniform sampler2D uA,uG,uK,uZ; uniform vec4 uM,uP; uniform vec3 uL,uTg,uMug,uW; uniform vec2 uR,uPar,uZr; uniform float uT,uOn,uE,uD; // uW: width, height and middle of the picture as slopes
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
vec3 pic(float k,vec2 u){ return texture(uA,vec2(clamp(u.x,.001,.999),(k+clamp(u.y,.002,.998))/3.)).rgb; }
float geo(float k,vec2 u){ return texture(uG,vec2(clamp(u.x,.001,.999),(k+clamp(u.y,.002,.998))/3.)).r; }
float iz(vec2 u){ return texture(uZ,clamp(u,.001,.999)).r*uZr.y+uZr.x; }
vec3 pos(vec2 u,float z){ return vec3((u.x-.5)*uW.x,uW.z+(.5-u.y)*uW.y,1.)*z; }
vec3 L2(vec3 c){ return pow(c,vec3(2.2)); }
vec3 tone(vec3 x){ return pow(clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2)); }`
const FS = `out vec4 o; ${LIB}
float cone(vec3 P){ vec3 q=P-uL; float d=length(q),th=acos(clamp(dot(q/d,normalize(uTg-uL)),-1.,1.)); return exp(-pow(th/.085,2.))*smoothstep(.5,1.9,d); }
float beam(vec3 P,out float d){ vec3 q=P-uL; d=length(q); float th=acos(clamp(dot(q/d,normalize(uTg-uL)),-1.,1.)); float I=1.10*exp(-pow(th/.070,2.))+.66*exp(-pow(th/.150,2.))+.10*smoothstep(.36,.22,th); I*=1.+.07*sin(th*190.)*smoothstep(.20,.05,th)*smoothstep(.01,.05,th); return I*pow(4.6/d,1.6); }
void main(){
  vec2 q=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)/uR,u=uM.xy+q*uM.zw,v=u; for(int i=0;i<4;i++) v=u+uPar*(iz(v)-.19);
  float z=1./iz(v); vec3 P=pos(v,z),V=normalize(-P); vec2 n2=vec2(geo(0.,v),geo(1.,v))*2.-1.; vec3 N=normalize(vec3(n2,-sqrt(max(.02,1.-dot(n2,n2))))); float rm=geo(2.,v),mt=step(.5,rm),ro=clamp((rm-mt*.5)*2.04,.06,1.); vec3 base=L2(pic(2.,v)),lit=pic(0.,v);
  // moonlight through the blinds, and the little light that bounces around
  vec3 c=L2(pic(1.,v))*uD; float d; float I=beam(P,d); vec3 l=(uL-P)/d; float nl=max(dot(N,l),0.),sh=1.;
  if(I>.004&&nl>0.){ float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),tm=clamp((P.z-2.2)/(P.z-uL.z),0.,.97); for(int i=0;i<30;i++){ float t=(float(i)+j)/30.; t=.004+t*t*tm; vec3 Q=mix(P,uL,t); vec2 s=vec2(Q.x/Q.z/uW.x+.5,.5-(Q.y/Q.z-uW.z)/uW.y); if(s.x<0.||s.x>1.||s.y<0.||s.y>1.) break; float dz=Q.z-1./iz(s); if(dz>.035+.05*t&&dz<.5){ sh=0.; break; } } }
  vec3 warm=vec3(1.,.90,.72)*uE,h=normalize(l+V); float a=ro*ro,nh=max(dot(N,h),0.),D=a*a/(3.1416*pow(nh*nh*(a*a-1.)+1.,2.)); vec3 F=mix(vec3(.04),base,mt); vec3 tor=(base*(1.-mt)*nl+min(F*D*.25*nl,vec3(5.)))*I*sh*warm; c+=tor+L2(lit)*warm*.012;
  // dots of the depth camera on everything the light has passed
  vec3 w=P-vec3(-.34,.06,0.); vec2 g=w.xy/w.z*uP.w,id=floor(g),f=fract(g)-.5; float r=h1(id),k=texture(uK,vec2(q.x,q.y)).r,dd=length(P-uP.xyz); 
  float pu=uMug.z<8.?exp(-pow((dd-uMug.z*2.5)/.20,2.))*exp(-uMug.z*1.1):0.; k=clamp(k*(1.-smoothstep(.02,.5,I*nl))+pu*1.6,0.,1.4);
  float dt=smoothstep(.27,.13,length(f-(vec2(r,h1(id+7.7))-.5)*.42))*step(.16,h1(id+3.3)); c+=vec3(.10,.17,1.)*dt*k*(.22+.90*max(dot(N,V),0.))*.86+vec3(.05,.09,.5)*pu*.35;
  // dust and haze in the beam
  float hz=0.; for(int i=0;i<6;i++){ float dz=1.5+float(i)*.62; hz+=cone(pos(v,dz))*step(dz,z)*.0042; }
  for(int i=0;i<3;i++){ float fi=float(i),dz=1.9+fi*.85; vec2 p=q*vec2(uR.x/uR.y,1.)*(9.+fi*5.)+vec2(uT*(.05+.02*fi)+fi*3.7,-uT*(.03+.015*fi)); vec2 ip=floor(p),fp=fract(p)-.5; float rr=h1(ip+fi*13.); vec2 of=(vec2(h1(ip+2.1),h1(ip+9.4))-.5)*.7+.09*vec2(sin(uT*.5+rr*20.),cos(uT*.4+rr*31.)); hz+=smoothstep(.030,.0,length(fp-of))*step(.62,rr)*cone(pos(v,dz))*.24*step(dz,z); } c+=warm*hz;
  // the coffee is still warm
  float zm=1./iz(uMug.xy+vec2(0.,.004)),mx=(v.x-uMug.x)*uW.x*zm,my=(uMug.y-v.y)*uW.y*zm; float st=0.; if(my>0.&&my<.36&&abs(mx)<.14){ vec2 p=vec2(mx*26.,my*11.-uT*.95); float n=vn(p+vn(p*1.7+uT*.2)*1.3); st=smoothstep(.30,.86,n)*exp(-pow((mx-.014*sin(my*19.-uT*1.4))/(.017+my*.12),2.))*smoothstep(0.,.035,my)*smoothstep(.36,.08,my); }
  float ig; c+=st*(warm*min(beam(pos(v,zm),ig),1.)*.20+vec3(.10,.14,.34)*uD*.5);
  vec3 dark=tone(c),full=lit+st*.22*(1.-lit); vec3 x=mix(dark,full,uOn); x*=mix(.34,1.,smoothstep(.01,.19,q.y)); float vg=length((q-.5)*vec2(1.,.8)); x*=1.-.35*smoothstep(.40,.75,vg)*(1.-uOn*.6); x+=(h1(gl_FragCoord.xy+fract(uT)*61.)-.5)*.020*(1.-uOn*.6); o=vec4(x,1.); }`

// where things are in the two pictures, and how each camera looks: width, height, middle (slopes)
const VIEWS = {
  land: { asp: 2.4, cam: [1.52, 0.63333, -0.27], z: [0.165, 0.195], ev: [[0.343, 0.394, 0.377], [0.200, 0.7378], [0.4245, 0.2199], [0.5152, 0.7301]] },
  port: { asp: 0.66667, cam: [0.512, 0.768, -0.322], z: [0.18, 0.27], ev: [[0.308, 0.3514, 0.3357], [0.1847, 0.664], [0.508, 0.185], [0.660, 0.6926]] },
}
const MW = 96, MH = 60

export function roomToy(card) {
  const cv = $('[data-toy]', card), marks = $$('[data-ev]', card), tally = $('[data-tally]', card), stamp = $('[data-stamp]', card), hint = $('[data-find]', card), again = $('[data-again]', card)
  let gl = null, pr = null, T = null, pics = null, view = '', want = '', cpu = null, W = 1, H = 1, w = 1, h = 1, M = [0, 0, 1, 1], tx = 0.5, ty = 0.5, tz = 4.6, px = 0, py = 0, vb = null, found = new Set(), t1 = -1, on = 0, pulse = [0, 0, 0, 9], stay = 0, hot = -1
  const mask = new Uint8Array(MW * MH), mf = new Float32Array(MW * MH)
  // on a very small picture only the numbers fit, so the line at the bottom says what was found
  const lead = hint.firstChild, ask = lead.textContent; let tight = false, tell = 0
  const sc = scene(cv, { alpha: false, antialias: false }, [['in vec2 a; void main(){ gl_Position=vec4(a*2.-1.,0.,1.); }', FS]], q => {
    gl = q.G.gl; pr = q.P[0]; T = null; vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); const l = pr.a('a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0)
  }, () => { T = null })
  const load = () => {
    if (!want || view === want) return; const k = view = want; pics = null; T = null
    Promise.all([k, k + 'N', k + 'Z'].map(n => loadBitmap(cv.dataset[n]))).then(r => {
      if (k !== view) return; pics = r
      // a small copy of the distances, so the torch knows what it points at
      const c = document.createElement('canvas'), b = r[2], sw = 120, sh = Math.round(120 / VIEWS[k].asp); c.width = sw; c.height = sh; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0, sw, sh); cpu = { sw, sh, d: g.getImageData(0, 0, sw, sh).data }
    }).catch(() => { view = ''; setTimeout(load, 1500) }) // the net had a hiccup: ask again
  }
  const far = (u, v) => { if (!cpu) return 4.6; const x = clamp(Math.round(u * cpu.sw), 0, cpu.sw - 1), y = clamp(Math.round(v * cpu.sh), 0, cpu.sh - 1); const r = VIEWS[want].z; return 1 / (cpu.d[(y * cpu.sw + x) * 4] / 255 * r[1] + r[0]) }
  const at = (u, v, z) => { const c = VIEWS[want].cam; return [(u - 0.5) * c[0] * z, (c[2] + (0.5 - v) * c[1]) * z, z] }
  const reset = () => { found.clear(); t1 = -1; marks.forEach(m => m.classList.remove('in')); stamp.classList.remove('in'); if (tally) tally.textContent = 0; hint.hidden = false; again.hidden = true; mf.fill(0); clearTimeout(tell); lead.textContent = ask }
  const find = i => {
    if (found.has(i)) return; found.add(i); marks[i].classList.add('in'); tally.textContent = found.size; const e = VIEWS[want].ev[i], p = at(e[0], e[1], far(e[0], e[1])); pulse = [...p, 0]
    if (tight) { lead.textContent = $('span', marks[i]).textContent + '. '; clearTimeout(tell); tell = setTimeout(() => { lead.textContent = ask }, 2600) }
    if (found.size === marks.length) { t1 = S.t + 0.9; setTimeout(() => { if (found.size === marks.length) { stamp.classList.add('in'); hint.hidden = true; again.hidden = false } }, S.reduced ? 100 : 2000) }
  }
  again.addEventListener('click', () => { const f = again.contains(document.activeElement); reset(); if (f) card.querySelector('.lk').focus({ preventScroll: true }) })
  const api = {
    size(a, b) {
      w = a; h = b; want = a / b < 1.35 ? 'port' : 'land'; const v = VIEWS[want], d = S.cap(w < 700 ? 1.7 : 1.25) * S.quality, sa = w / h; W = Math.round(w * d); H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H }
      const Z = 1.035, sx = (sa > v.asp ? 1 : sa / v.asp) / Z, sy = (sa > v.asp ? v.asp / sa : 1) / Z, my = (1 - sy) * (want === 'land' ? 0.391 : 0.35); M = [0.5 - sx / 2, clamp(my, 0.004, 0.996 - sy), sx, sy]; tight = w < 700 && h < 440
      marks.forEach((m, i) => { const x = (v.ev[i][0] - M[0]) / sx; m.style.left = (x * 100).toFixed(2) + '%'; m.style.top = ((v.ev[i][1] - M[1]) / sy * 100).toFixed(2) + '%'; m.classList.toggle('flip', !tight && (w < 700 ? x > 0.5 : i === 0)); m.classList.toggle('low', w < 700 && (i === 0 || i === 3)); m.classList.toggle('num', tight) })
      if (sc.dead) { hint.hidden = true; const k = Math.max(w / v.asp / h, 1) * h; cv.style.background = `url(${cv.dataset[want]}) 50% ${(-(k - h) * 0.5).toFixed(0)}px / ${(k * v.asp).toFixed(0)}px ${(k * 3).toFixed(0)}px no-repeat` } else if (view || sc.ok) load()
    },
    warm: () => { load(); sc.warm(); if (sc.dead) api.size(w, h) }, sleep: sc.sleep, poll: sc.poll,
    tick(dt, ptr) {
      const v = VIEWS[want]; if (!v) return
      // on its own the torch walks from one odd thing to the next
      const n = v.ev.length, u = S.t * 0.24, i0 = Math.floor(u), f = E.io3(clamp((u % 1) * 1.7 - 0.35)), A = v.ev[i0 % n], B = v.ev[(i0 + 1) % n], ax = (lerp(A[0], B[0], f) - M[0]) / M[2] + Math.sin(S.t * 0.9) * 0.03, ay = (lerp(A[1], B[1], f) - M[1]) / M[3] + Math.sin(S.t * 1.3) * 0.03
      const k = ptr.on ? 12 : 3; tx = S.reduced ? 0.5 : damp(tx, ptr.on ? ptr.x : ax, k, dt); ty = S.reduced ? 0.5 : damp(ty, ptr.on ? ptr.y : ay, k, dt)
      px = damp(px, S.reduced ? 0 : tx - 0.5, 3, dt); py = damp(py, S.reduced ? 0 : ty - 0.5, 3, dt)
      const uu = M[0] + tx * M[2], vv = M[1] + ty * M[3]; tz = damp(tz, far(uu, vv), 9, dt); if (pulse[3] < 9) pulse[3] += dt
      if (ptr.on && t1 < 0) { let best = -1; v.ev.forEach((e, i) => { if (Math.hypot(((e[0] - M[0]) / M[2] - ptr.x) * w, ((e[1] - M[1]) / M[3] - ptr.y) * h) < Math.max(44, Math.min(w, h) * 0.105)) best = i }); if (best >= 0 && !found.has(best)) { stay = best === hot ? stay + dt : 0; hot = best; if (stay > 0.16) { find(best); stay = 0 } } else { hot = -1; stay = 0 } }
      // the switch by the door: a flicker, then light
      const s = t1 > 0 ? S.t - t1 : -1; on = s < 0 ? damp(on, 0, 5, dt) : S.reduced ? 1 : s < 0.07 ? 0.9 : s < 0.20 ? 0.12 : s < 0.27 ? 0.8 : s < 0.42 ? 0.25 : Math.min(1, 0.55 + (s - 0.42) * 1.6)
      if (S.reduced && t1 < 0) on = 0.55
      if (!sc.poll() || !pics) return
      if (!T) {
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); T = [0, 1, 2, 3].map(i => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); if (i < 3) gl.texImage2D(gl.TEXTURE_2D, 0, i ? gl.R8 : gl.RGBA8, i ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, pics[i]); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t })
      }
      const rp = 0.205 / (v.cam[0] * M[2]) * w; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = y * MW + x, d = Math.hypot(((x + 0.5) / MW - tx) * w, ((y + 0.5) / MH - ty) * h), q = clamp((1.3 - d / rp) / 0.45), e = Math.max(q, mf[i] - dt * 0.36); mf[i] = e; mask[i] = e * e * (3 - 2 * e) * 255 }
      gl.viewport(0, 0, W, H); gl.useProgram(pr.p); const U = pr.u; T.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t) }); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, MW, MH, 0, gl.RED, gl.UNSIGNED_BYTE, mask); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
      gl.uniform1i(U.uA, 0); gl.uniform1i(U.uG, 1); gl.uniform1i(U.uZ, 2); gl.uniform1i(U.uK, 3); gl.uniform2f(U.uZr, ...v.z); gl.uniform4f(U.uM, ...M); gl.uniform2f(U.uR, W, H); gl.uniform3f(U.uW, ...v.cam); const sway = S.reduced ? 0 : 1, tg = at(uu + Math.sin(S.t * 2.1) * 0.0012 * sway, vv + Math.sin(S.t * 2.7) * 0.002 * sway, tz)
      gl.uniform3f(U.uTg, ...tg); gl.uniform3f(U.uL, 0.44 + px * 0.9, -0.36 - py * 0.3, 0.40); gl.uniform4f(U.uP, pulse[0], pulse[1], pulse[2], 118 * (1412 / 1.52) / 930 * (want === 'port' ? 1.55 : 1)); gl.uniform3f(U.uMug, v.ev[0][0], v.ev[0][2], pulse[3]); gl.uniform2f(U.uPar, px * 0.085, py * 0.03)
      gl.uniform1f(U.uT, S.reduced ? 9 : S.t % 600); gl.uniform1f(U.uOn, on); gl.uniform1f(U.uE, 3.4 * (1 - on * 0.5)); gl.uniform1f(U.uD, 0.42); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
  }
  return api
}
