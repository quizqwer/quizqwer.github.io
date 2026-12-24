// Rainbow foil laid over one card: a small WebGL canvas that adds light only where the "film" would flash.
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform vec2 T;uniform float t,K;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 hue(float x){return clamp(abs(mod(x*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
float flake(vec2 p){float r=length(p),a=atan(p.y,p.x);a=abs(mod(a+.5236,1.0472)-.5236);vec2 q=r*vec2(cos(a),sin(a));
 float arm=step(q.y,.035)*step(r,.42);float tw=step(abs(q.y-(q.x-.2)*.8),.028)*step(.2,q.x)*step(q.x,.33);return max(arm,tw);}
void main(){vec2 p=v*vec2(1.,1.4);
 // grooves: long diagonal bands that slide with the tilt
 float g=p.x*.9+p.y*.75+dot(T,vec2(1.1,.9));
 vec3 band=hue(fract(g*1.15))*(.35+.65*pow(.5+.5*sin(g*9.),2.));
 // embossed snowflakes catch the light half a turn later
 vec2 c=p*4.2;c.x+=mod(floor(c.y),2.)*.5;float f=flake(fract(c)-.5);
 band=mix(vec3(.8),band,.72);band=mix(band*.8,mix(vec3(1.),hue(fract(g*1.15+.45)),.7),f*.8);
 vec2 L=vec2(.5+T.x*.55,.72+T.y*.6);float gl=exp(-4.5*dot(p-L,p-L));
 float edge=smoothstep(.62,.22,length((v-vec2(.5,.6))*vec2(1.,1.15)));
 float text=smoothstep(.33,.2,v.y);
 float k=mix(1.,.22,edge)*mix(1.,.5,text)*K;
 vec3 o=band*(.1+.4*gl)*k+vec3(1.,.97,.88)*gl*.2*k;
 gl_FragColor=vec4(o,clamp(max(o.r,max(o.g,o.b))*.5,0.,.55));}`;
export function makeFoil() {
  const cv = document.createElement('canvas'); cv.className = 'holo'; cv.width = 600; cv.height = 840; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  let U = null, x = .12, y = .1, tx = .12, ty = .1, on = false, raf = 0;
  if (gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0); U = { T: gl.getUniformLocation(pr, 'T'), t: gl.getUniformLocation(pr, 't'), K: gl.getUniformLocation(pr, 'K') }; }
  }
  if (!U) cv.classList.add('plain'); // CSS sheen instead
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const draw = t => { if (!U) return; gl.uniform2f(U.T, x, y); gl.uniform1f(U.t, t); gl.uniform1f(U.K, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const loop = ms => { raf = 0; if (!on || !cv.isConnected) return; const t = still.matches ? 0 : ms / 1000; x += (tx + (still.matches ? 0 : Math.sin(t * .8) * .1) - x) * .12; y += (ty - y) * .12; draw(t); raf = requestAnimationFrame(loop); };
  return { el: cv, tilt(a, b) { tx = a; ty = b; }, start() { on = true; draw(0); if (!raf) raf = requestAnimationFrame(loop); }, stop() { on = false; } };
}
