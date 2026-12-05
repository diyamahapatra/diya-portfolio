/* Liquid swirl — a holographic band and two soft pills that smear like liquid under the cursor,
   with red/cyan fringes where it bends. Interaction study rebuilt from a screen recording.
   Usage: <canvas class="liquid-swirl"></canvas> (the canvas fills its parent). */
(function () {
  var VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FRAG = [
    'precision highp float;',
    'uniform vec2 res;uniform float t;uniform vec4 pts[16];uniform float life[16];',
    'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}',
    'float sdPill(vec2 p,vec2 c,vec2 b){vec2 d=abs(p-c)-b+vec2(b.y);return length(max(d,0.))+min(max(d.x,d.y),0.)-b.y;}',
    'vec3 scene(vec2 uv){',
    '  float asp=res.x/res.y;vec2 p=vec2(uv.x*asp,uv.y);float v=1.-uv.y;float tt=t*.05;',
    '  vec2 q=vec2(fbm(p*1.4+vec2(0.,tt)),fbm(p*1.4+vec2(5.2,1.3)-tt));',
    '  vec2 r=vec2(fbm(p*1.8+3.5*q+vec2(1.7,9.2)+tt*.7),fbm(p*1.8+3.5*q+vec2(8.3,2.8)-tt*.5));',
    '  float f=fbm(vec2(p.x*.8+r.y*.6,p.y*7.)+2.4*r);',
    '  float edge=.60-.30*pow(uv.x,.75)+.05*(q.x-.5);',
    '  float band=smoothstep(edge+.015,edge-.015,v);',
    '  vec3 lav=vec3(.66,.6,1.),cy=vec3(.36,.94,.88),pale=vec3(.9,1.,.98),peri=vec3(.48,.55,1.),org=vec3(1.,.48,.27);',
    '  vec3 holo=mix(peri,lav,smoothstep(.25,.42,f));holo=mix(holo,cy,smoothstep(.44,.56,f));holo=mix(holo,pale,smoothstep(.6,.72,f));',
    '  holo=mix(holo,org,smoothstep(.55,.85,r.y)*.55*(1.-smoothstep(.0,.25,edge-v)));',
    '  vec3 base=mix(vec3(.10,.11,.08),vec3(.17,.14,.21),clamp(uv.x*.5+v*.6,0.,1.));',
    '  base+=(fbm(p*2.2+q)-.5)*.05;',
    '  vec3 col=mix(base,holo,band);',
    '  float rim=exp(-abs(v-edge+.012)*55.);',
    '  col+=vec3(1.,.36,.22)*rim*.55*(1.-band*.6)+vec3(1.,.45,.62)*exp(-abs(v-edge+.03)*30.)*.18;',
    '  float d1=sdPill(p,vec2(.5*asp,.20),vec2(.27,.052));',
    '  vec3 g=mix(vec3(1.,.42,.36),vec3(.6,.55,1.),smoothstep(.25*asp,.75*asp,p.x+.08*sin(p.y*20.+t*.6)));',
    '  col=mix(col,g,smoothstep(.004,-.004,d1));',
    '  col+=vec3(1.,.6,.7)*exp(-max(d1,0.)*90.)*.12;',
    '  float d2=sdPill(p,vec2(.5*asp,.095),vec2(.27,.052));',
    '  col=mix(col,vec3(.12,.11,.12),smoothstep(.004,-.004,d2)*.85);',
    '  col=mix(col,vec3(.88,.55,.6),smoothstep(.006,.0,abs(d2))*.9);',
    '  return col;',
    '}',
    'void main(){',
    '  vec2 uv=gl_FragCoord.xy/res;float asp=res.x/res.y;vec2 d=vec2(0.);',
    '  for(int i=0;i<16;i++){vec2 dp=(uv-pts[i].xy)*vec2(asp,1.);float fall=exp(-dot(dp,dp)/.012)*life[i];',
    '    d+=pts[i].zw*fall*2.4;d+=(vec2(noise(uv*9.+float(i)),noise(uv*9.+float(i)+7.))-.5)*fall*.03;}',
    '  vec3 c;',
    '  if(dot(d,d)<1e-7){c=scene(uv);}',
    '  else{c=vec3(scene(uv-d*1.35).r,scene(uv-d).g,scene(uv-d*.68).b);}',
    '  c+=(hash(gl_FragCoord.xy+fract(t))-.5)*.035;',
    '  gl_FragColor=vec4(c,1.);',
    '}'
  ].join('\n');

  function start(canvas) {
    var gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    if (!gl) return;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    var uRes = gl.getUniformLocation(prog, 'res'), uT = gl.getUniformLocation(prog, 't');
    var uPts = gl.getUniformLocation(prog, 'pts'), uLife = gl.getUniformLocation(prog, 'life');

    var N = 16, pts = new Float32Array(N * 4), life = new Float32Array(N), head = 0, last = null;
    function push(x, y) {
      if (last) {
        var vx = x - last.x, vy = y - last.y;
        if (vx * vx + vy * vy < 1e-6) return;
        pts.set([x, y, vx, vy], head * 4); life[head] = 1; head = (head + 1) % N;
      }
      last = { x: x, y: y };
    }
    function toUV(e) { var r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; }
    canvas.addEventListener('pointermove', function (e) { var u = toUV(e); push(u[0], u[1]); });
    canvas.addEventListener('pointerleave', function () { last = null; });

    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5), r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    size(); if ('ResizeObserver' in window) new ResizeObserver(size).observe(canvas);

    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var noHover = window.matchMedia && matchMedia('(hover: none)').matches;
    var visible = true, t0 = performance.now(), raf = 0;
    function frame(now) {
      raf = 0;
      var t = (now - t0) / 1000;
      if (noHover && !reduce) { // touch screens: a slow wandering touch so the effect still shows
        var wx = 0.5 + 0.32 * Math.sin(t * 0.7), wy = 0.62 + 0.2 * Math.sin(t * 1.13 + 1);
        push(wx, wy);
      }
      for (var i = 0; i < N; i++) life[i] *= 0.93;
      gl.uniform2f(uRes, canvas.width, canvas.height); gl.uniform1f(uT, reduce ? 4 : t);
      gl.uniform4fv(uPts, pts); gl.uniform1fv(uLife, life);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (visible && !reduce) raf = requestAnimationFrame(frame);
    }
    function play() { if (!raf) raf = requestAnimationFrame(frame); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) play(); }, { rootMargin: '100px' }).observe(canvas);
    }
    document.addEventListener('visibilitychange', function () { visible = !document.hidden; if (visible) play(); });
    if (reduce) canvas.addEventListener('pointermove', play);
    play();
  }
  function init() { Array.prototype.forEach.call(document.querySelectorAll('canvas.liquid-swirl'), start); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
