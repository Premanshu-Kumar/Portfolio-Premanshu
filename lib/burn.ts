import * as THREE from "three";

const fragment = `
precision highp float; uniform vec2 res; uniform float time,rise,clear;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
void main(){
  vec2 uv=gl_FragCoord.xy/res, p=vec2(uv.x*res.x/res.y,uv.y);
  float lick=fbm(vec2(p.x*4.,p.y*2.2-time*2.4)), fine=fbm(p*vec2(9.,5.)-vec2(0.,time*4.));
  float y=uv.y+lick*.42;
  float front=rise*1.6-.1-y, back=clear*1.6-.1-y;           // two edges climb the screen
  float a=smoothstep(0.,.05,front)*(1.-smoothstep(0.,.05,back));
  float heat=exp(-max(front,0.)*3.2)+exp(-max(-back,0.)*5.)*step(.001,clear)+fine*.5*(1.-uv.y*.5);
  float side=smoothstep(.3,.7,uv.x+(lick-.5)*.5);           // ice on the left, magma on the right
  vec3 deep=mix(vec3(.01,.03,.1),vec3(.1,.02,.01),side), mid=mix(vec3(.06,.35,1.),vec3(1.,.34,.05),side), hot=mix(vec3(.8,.95,1.),vec3(1.,.9,.6),side);
  vec3 col=mix(deep,mid,smoothstep(.2,.85,heat)); col=mix(col,hot,smoothstep(.85,1.45,heat));
  gl_FragColor=vec4(col*a,a);
}`;

/** Two castle gates of oak and iron, with a dragon crest that burns once they shut. */
const gateFragment = `
precision highp float; uniform vec2 res; uniform float time,rise,clear; uniform sampler2D crest;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
float band(float y,float at,float w){ return smoothstep(w,w-.004,abs(y-at)); }
// surface height, and how much of it is iron, at a point on the closed gate (q.x is 0 at the seam)
float relief(vec2 q,float A,out float iron){
  float x=abs(q.x), plank=fract(x/.105), wood=smoothstep(0.,.07,plank)*smoothstep(1.,.93,plank)*.5+fbm(vec2(x*46.+floor(x/.105)*7.,q.y*3.))*.3;
  iron=max(max(band(q.y,.33,.034),band(q.y,-.33,.034)),smoothstep(.03,.026,x));
  iron=max(iron,smoothstep(A-.045,A-.041,x));
  float ring=length(q-vec2(0.,.02)); iron=max(iron,smoothstep(.262,.258,ring));
  float k=mix(wood,.85+fbm(q*34.)*.14,iron);
  k+=smoothstep(.2,.192,abs(ring-.02))*0.; k+=(smoothstep(.236,.232,ring)-smoothstep(.224,.22,ring))*-.35*step(ring,.3);
  // rivets along the bands and round the crest
  vec2 r=vec2(fract(x/.105)-.5,(abs(q.y)-.33)/.105); k+=smoothstep(.17,.05,length(r))*.7*step(abs(abs(q.y)-.33),.034);
  float a=atan(q.y-.02,q.x)/6.28318*20.; k+=smoothstep(.011,.004,length(vec2((fract(a)-.5)*ring*.314,ring-.246)))*.6;
  return k;
}
void main(){
  float asp=res.x/res.y, A=asp*.5, f=max(1.7,A*1.7);
  vec2 p=gl_FragCoord.xy/res; p=vec2((p.x-.5)*asp,p.y-.5);
  float slam=max(0.,time-.78); p.y+=sin(slam*46.)*.009*exp(-slam*7.)*step(.78,time);
  p/=1.+clear*clear*1.5;                                          // walk forward through the opening
  // the gates swing shut from beside the viewer, then open away from them
  float th=(1.-rise)*1.5708-clear*1.45, c=cos(th), s=sin(th), mx=-abs(p.x);
  float den=c*f+mx*s, u=f*(mx+A)/den, k=(f-u*s)/f;
  float on=step(.0001,den)*step(0.,u)*step(u,A)*step(abs(p.y*k),.66);
  vec2 q=vec2((A-u)*(p.x<0.?-1.:1.),p.y*k);
  float iron,i2,e=.0018, k0=relief(q,A,iron), kx=relief(q+vec2(e,0.),A,i2), ky=relief(q+vec2(0.,e),A,i2);
  vec3 N=normalize(vec3((k0-kx)/e*.0085,(k0-ky)/e*.0085,1.));
  // torches either side, cold sky above
  vec2 L=vec2(A*.62*(q.x<0.?-1.:1.),.02); float fl=.88+.12*n(vec2(time*5.,q.x<0.?1.:7.)), dl=length(q-L);
  vec3 toL=normalize(vec3(L-q,.3)); float torch=max(dot(N,toL),0.)*fl*1.25/(1.+dl*dl*9.);
  vec3 wood=mix(vec3(.13,.075,.045),vec3(.27,.165,.1),fbm(vec2(abs(q.x)*46.,q.y*3.))), metal=vec3(.17,.185,.205)*(.7+.6*fbm(q*12.));
  vec3 base=mix(wood,metal,iron);
  vec3 col=base*(vec3(.24,.32,.42)*(.55+N.y*.6+q.y*.4)+vec3(1.5,1.02,.62)*torch);
  col+=iron*pow(max(dot(N,normalize(toL+vec3(0.,0.,1.))),0.),26.)*vec3(1.,.7,.42)*.5*fl/(1.+dl*4.);
  col*=smoothstep(.0,.35,k0)*.7+.3;
  // the crest: cold iron, then fire spreading out from its heart
  vec2 cq=(q-vec2(0.,.02))/.41+.5; float mark=texture2D(crest,cq).r*step(abs(cq.x-.5),.5)*step(abs(cq.y-.5),.5);
  float soft=texture2D(crest,cq,4.5).r*step(abs(cq.x-.5),.5)*step(abs(cq.y-.5),.5);
  float lit=smoothstep(0.,.12,smoothstep(.85,1.75,time)*.42-length(q-vec2(0.,.02))+fbm(q*14.)*.06);
  float burn=fbm(vec2(q.x*16.,q.y*11.-time*2.2));
  col=mix(col,vec3(.05,.055,.065),mark*.8);
  col+=mark*lit*mix(vec3(1.,.28,.03),vec3(1.,.86,.45),smoothstep(.3,.7,burn))*1.25+soft*lit*vec3(1.,.33,.06)*.5;
  col*=.35+.65*c;
  // sparks thrown up when the gates meet, and snow blowing past
  float seam=exp(-abs(q.x)*60.)*exp(-slam*3.5)*step(.78,time); col+=vec3(1.,.62,.25)*seam*1.1;
  float al=on; col*=on;
  float glow=exp(-abs(p.x)*9.)*clear*(1.-clear)*2.2; col+=vec3(1.,.6,.28)*glow*.5; al=max(al,glow*.3);
  float snow=0.; for(int i=0;i<3;i++){ float z=1.+float(i)*.8; vec2 g=p*z*9.+vec2(time*(1.8+z*.5),time*(2.4+z)); vec2 id=floor(g);
    vec2 o=fract(g)-.5-(vec2(h(id),h(id+7.))-.5)*.7; snow+=smoothstep(.07,.0,length(o))*step(.55,h(id+3.)); }
  float air=smoothstep(0.,.5,rise)*(1.-smoothstep(.4,1.,clear)); col+=vec3(.8,.88,.95)*snow*.5*air; al=max(al,snow*.5*air);
  gl_FragColor=vec4(col,clamp(al,0.,1.));
}`;

/** A great flock of ravens crossing the screen from left to right, dense enough to hide it. */
const ravenFragment = `
precision highp float; uniform vec2 res; uniform float time,rise,clear;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
// a raven seen from below, heading along +x. x: shape, y: distance out along the wing
vec2 raven(vec2 p,float span,float aa){
  float y=abs(p.y), s=y/span;
  float body=smoothstep(aa,-aa,length(vec2(p.x-.01,y*4.4))-.23);
  body=max(body,smoothstep(aa,-aa,length(vec2(p.x-.225,y*1.15))-.046));                                       // head
  body=max(body,smoothstep(aa,-aa,y-(.35-p.x)*.26)*step(.24,p.x)*step(p.x,.35));                       // beak
  body=max(body,smoothstep(aa,-aa,y-.022-(-.16-p.x)*.36)*step(-.36-.02*cos(y*80.),p.x)*step(p.x,-.14));  // fanned tail
  float lead=.1+.13*sin(s*2.7)-.26*s*s*s, back=-.07+.07*sin(s*2.7)-.17*s*s-.075*abs(sin(s*15.))*smoothstep(.4,.8,s);        // fingered wing tips
  back=mix(back,lead-.015,smoothstep(.8,1.,s));
  float wing=smoothstep(aa,-aa,p.x-lead)*smoothstep(aa,-aa,back-p.x)*step(s,1.);
  return vec2(max(body,wing),s*wing);
}
void main(){
  float asp=res.x/res.y; vec2 p=gl_FragCoord.xy/res.y;
  float reach=asp+1.5, slant=(p.y-.5)*.3;
  float ragged=(fbm(vec2(p.x*2.2-time*2.,p.y*5.))-.47)*.7+(fbm(vec2(p.x*7.-time*6.,p.y*26.))-.47)*.22;
  float front=rise*reach-.75, back=clear*reach-.75;                      // leading and trailing edge of the flock
  float mass=smoothstep(0.,.05,front-p.x+slant+ragged)*(1.-smoothstep(0.,.05,back-p.x+slant+ragged));
  float barbs=fbm(vec2(p.x*9.-time*9.,p.y*46.));
  vec3 col=vec3(.022,.03,.043)*(.6+barbs*.9); float al=mass;
  // birds, from far and small to near and large
  for(int i=0;i<7;i++){
    float L=float(i), size=mix(9.,2.1,pow(L/6.,.8)), speed=1.1+L*.16;
    vec2 g=vec2(p.x-time*speed,p.y+.05*sin(p.x*3.+time*2.+L))*size+L*17.3; vec2 id=floor(g); float r=h(id+L);
    vec2 c=fract(g)-.5-(vec2(h(id+3.),h(id+5.))-.5)*.16;
    float x=p.x-c.x/size, y=p.y-c.y/size, off=(y-.5)*.3+(h(id+8.)-.5)*.75;
    float here=smoothstep(-.42,-.08,front-x+off)*(1.-smoothstep(-.1,.3,back-x+off))*step(r,.8);
    if(here<.01) continue;
    float t=(h(id+11.)-.5)*.9; c=mat2(cos(t),-sin(t),sin(t),cos(t))*c/(.98*(.35+.65*here));
    vec2 b=raven(c,.27+.21*abs(sin(time*(11.-L*.7)+r*40.)),size/res.y*1.3);
    vec3 ink=mix(vec3(.075,.1,.14),vec3(.018,.024,.036),L/6.);
    ink+=vec3(.2,.32,.45)*(b.y*b.y*.5+smoothstep(.0,.16,c.x)*.16)*(1.-L*.06);        // moonlight on the wings
    ink+=vec3(.55,.85,1.)*smoothstep(.013,.004,length(vec2(c.x-.243,abs(c.y)-.024)))*.8; // eyes
    col=mix(col,ink,b.x); al=max(al,b.x);
  }
  gl_FragColor=vec4(col*al,al);
}`;

/** The crest on the gates: a horned dragon, wings spread, tail curled. White on black. */
function crestTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 512, 512);
  const wing = new Path2D("M240 290 L152 178 L146 146 L130 176 L18 148 Q70 212 50 286 Q98 254 116 330 Q152 290 176 362 Q204 326 246 352Z");
  for (const side of [1, -1]) {
    g.save();
    if (side < 0) { g.translate(512, 0); g.scale(-1, 1); }
    g.fillStyle = "#fff";
    g.fill(wing);
    g.strokeStyle = "#000"; // finger bones
    g.lineWidth = 5;
    for (const [x, y] of [[50, 286], [116, 330], [176, 362]]) { g.beginPath(); g.moveTo(146, 190); g.lineTo(x, y); g.stroke(); }
    g.restore();
  }
  const body = new Path2D("M222 350 C196 280 258 226 246 146 C242 118 228 108 212 114 L160 126 L156 104 L206 66 L196 34 L232 56 L318 26 L268 74 C306 100 302 160 290 206 C282 244 318 284 290 350 C276 384 236 384 222 350Z");
  g.strokeStyle = "#000"; // keeps the body clear of the wings
  g.lineWidth = 14;
  g.stroke(body);
  g.fillStyle = "#fff";
  g.fill(body);
  for (let i = 0; i <= 90; i++) { // tail, tapering
    const t = i / 90, u = 1 - t;
    const x = u ** 3 * 256 + 3 * u * u * t * 250 + 3 * u * t * t * 392 + t ** 3 * 318, y = u ** 3 * 350 + 3 * u * u * t * 440 + 3 * u * t * t * 380 + t ** 3 * 478;
    g.beginPath(); g.arc(x, y, 30 * u + 5, 0, 7); g.fill();
  }
  g.fill(new Path2D("M330 456 L340 492 L276 498 L300 462Z"));
  g.fillStyle = "#000";
  g.fill(new Path2D("M204 84 L226 78 L218 92Z")); // eye
  return new THREE.CanvasTexture(c);
}

/** Seconds: when the cover starts and how long it takes, when the page changes, and how it lifts. */
type Beats = { rise: [number, number]; change: number; clear: [number, number]; end: number };

const ease = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

/** Fire climbs the screen, then burns away. The dragons get a moment first. */
export const burnThrough = (hidden: () => void, ready: () => boolean, done: () => void) =>
  play(fragment, { rise: [0.8, 0.75], change: 1.6, clear: [1.75, 0.95], end: 2.75 }, hidden, ready, done);

/** Castle gates slam shut, their crest catches fire, and they open on the new page. */
export const gateThrough = (hidden: () => void, ready: () => boolean, done: () => void) =>
  play(gateFragment, { rise: [0.05, 0.75], change: 0.95, clear: [1.95, 1.05], end: 3 }, hidden, ready, done, crestTexture());

/** Ravens stream across, hide the page, and fly on to leave the new one behind. */
export const ravensThrough = (hidden: () => void, ready: () => boolean, done: () => void) =>
  play(ravenFragment, { rise: [0, 1.05], change: 1.1, clear: [1.3, 1.1], end: 2.4 }, hidden, ready, done);

/**
 * Covers the screen and runs `hidden` while nothing else can be seen. It lifts
 * once `ready` says the new page has arrived (or after four seconds).
 */
function play(shader: string, beats: Beats, hidden: () => void, ready: () => boolean, done: () => void, crest: THREE.Texture | null = null) {
  const canvas = document.createElement("canvas");
  canvas.className = "burn";
  canvas.setAttribute("aria-hidden", "true");
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true });
  } catch {
    hidden();
    done();
    return;
  }
  document.body.append(canvas);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1)); // soft flames don't need more
  renderer.setSize(innerWidth, innerHeight, false);
  const uniforms = { res: { value: renderer.getDrawingBufferSize(new THREE.Vector2()) }, time: { value: 0 }, rise: { value: 0 }, clear: { value: 0 }, crest: { value: crest } };
  const material = new THREE.ShaderMaterial({
    uniforms, fragmentShader: shader, vertexShader: "void main(){ gl_Position=vec4(position.xy,0.,1.); }", transparent: true, premultipliedAlpha: true, depthTest: false,
  });
  const plane = new THREE.PlaneGeometry(2, 2), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(new THREE.Mesh(plane, material));

  let t = 0, held = 0, last = performance.now(), switched = false;
  const frame = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    if (switched && t > beats.clear[0] - 0.1 && held < 4 && !ready()) held += dt;
    else t += dt;
    uniforms.time.value = t + held;
    uniforms.rise.value = ease((t - beats.rise[0]) / beats.rise[1]);
    uniforms.clear.value = ease((t - beats.clear[0]) / beats.clear[1]);
    renderer.render(scene, cam);
    if (t > beats.change && !switched) { switched = true; hidden(); }
    if (t < beats.end) { requestAnimationFrame(frame); return; }
    plane.dispose();
    material.dispose();
    crest?.dispose();
    renderer.dispose();
    canvas.remove();
    done();
  };
  // build the shader in the background first, so the page never freezes on the first click
  const start = () => { last = performance.now(); requestAnimationFrame(frame); };
  renderer.compileAsync(scene, cam).then(start, start);
}
