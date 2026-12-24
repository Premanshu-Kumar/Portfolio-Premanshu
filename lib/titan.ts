import * as THREE from "three";

/**
 * Korvhal, the glacier warden: an original creature made for this site. A
 * mountain of dark basalt with a crown of ice antlers, four eyes, mammoth tusks
 * and an icicle beard, lit from inside by aurora light.
 * +z faces the viewer, +y is up.
 */

type V3 = [number, number, number];
type Field = (x: number, y: number, z: number) => number;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
function random(seed: number) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
}

/* --- sculpting: rounded shapes melted together --- */
const melt = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const carve = (a: number, b: number, k: number) => -melt(-a, b, k);
const ball = (x: number, y: number, z: number, c: V3, r: number) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
const egg = (x: number, y: number, z: number, c: V3, r: V3) => {
  const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2];
  const k = Math.hypot(a, b, d), g = Math.hypot(a / r[0], b / r[1], d / r[2]);
  return g < 1e-6 ? -Math.min(...r) : (k * (k - 1)) / g;
};
const bone = (x: number, y: number, z: number, a: V3, b: V3, ra: number, rb = ra) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - ra - (rb - ra) * t;
};
const block = (x: number, y: number, z: number, c: V3, h: V3, r: number) => {
  const a = Math.abs(x - c[0]) - h[0], b = Math.abs(y - c[1]) - h[1], d = Math.abs(z - c[2]) - h[2];
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(Math.max(a, b, d), 0) - r;
};

const EYES: [V3, number][] = [[[0.7, 0.56, 1.13], 0.15], [[1.06, 0.4, 0.62], 0.1]];

const skull: Field = (x, y, z) => {
  x = Math.abs(x);
  let d = egg(x, y, z, [0, 0.55, -0.4], [1.2, 0.95, 1.3]);
  d = melt(d, bone(x, y, z, [0.2, 0.2, 0.4], [0.17, 0.08, 1.72], 0.6, 0.36), 0.4);
  d = melt(d, bone(x, y, z, [0.24, 0.3, 1.55], [0.3, 0.2, 1.95], 0.2, 0.17), 0.12); // nostril flare
  d = melt(d, bone(x, y, z, [0.16, 0.66, 1.42], [1.16, 1.02, 0.42], 0.13, 0.2), 0.2); // brow
  d = melt(d, bone(x, y, z, [0.62, 0.02, 1.05], [1.2, 0.2, -0.2], 0.13, 0.3), 0.3); // cheekbone
  d = melt(d, bone(x, y, z, [0, 0.42, 1.95], [0, 1.45, -0.2], 0.12, 0.22), 0.25); // ridge
  d = carve(d, ball(x, y, z, [0.74, 0.5, 1.22], 0.23), 0.1);
  d = carve(d, ball(x, y, z, [1.13, 0.36, 0.68], 0.16), 0.08);
  d = carve(d, ball(x, y, z, [0.34, 0.2, 2.13], 0.1), 0.06); // nostril
  return carve(d, block(x, y, z, [0, -0.85, 1.2], [0.42, 0.6, 1.4], 0.12), 0.08); // roof of the mouth
};
const jaw: Field = (x, y, z) => {
  x = Math.abs(x);
  let d = bone(x, y, z, [1.05, 0, -0.5], [0.66, -0.3, 0.9], 0.3, 0.24);
  d = melt(d, bone(x, y, z, [0.66, -0.3, 0.9], [0.22, -0.34, 1.78], 0.24, 0.24), 0.12);
  d = melt(d, block(x, y, z, [0, -0.42, 0.75], [0.5, 0.03, 0.85], 0.12), 0.2);
  return melt(d, ball(x, y, z, [0, -0.5, 1.78], 0.24), 0.2);
};
const torso: Field = (x, y, z) => {
  x = Math.abs(x);
  let d = bone(x, y, z, [0, 0.1, -1.3], [0, -2, -1.9], 1.15, 1.6);
  d = melt(d, egg(x, y, z, [2.5, -2.0, -2.1], [1.75, 1.6, 1.5]), 0.7);
  d = melt(d, egg(x, y, z, [0, -3, -1.5], [2.4, 2.1, 1.5]), 0.6);
  d = melt(d, egg(x, y, z, [0, -0.5, -3.5], [2.9, 1.7, 1.5]), 0.8);
  return melt(d, bone(x, y, z, [1.2, -0.7, -1.2], [3.2, -1.0, -2.0], 0.4, 0.55), 0.3);
};
const fist: Field = (x, y, z) => {
  let d = bone(x, y, z, [0.7, 0.35, -2.4], [0, 0.2, -0.3], 0.8, 0.6);
  for (let i = 0; i < 4; i++) {
    const a = (i - 1.5) * 0.44;
    d = melt(d, bone(x, y, z, [a, 0.25, 0], [a * 1.15, 0.2, 0.62], 0.27, 0.25), 0.1);
    d = melt(d, bone(x, y, z, [a * 1.15, 0.2, 0.62], [a * 1.15, -0.4, 0.85], 0.24, 0.17), 0.06);
  }
  return d;
};

/** Shrinks a sphere onto a sculpted shape, and records how enclosed each point is. */
function cast(field: Field, c: V3, reach: number, cols: number, rows: number) {
  const g = new THREE.SphereGeometry(1, cols, rows);
  const p = g.attributes.position, n = g.attributes.normal;
  const shade = new Float32Array(p.count);
  const e = 0.012;
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i), dy = p.getY(i), dz = p.getZ(i);
    let r = reach;
    for (let k = 0; k < 44; k++) {
      const d = field(c[0] + dx * r, c[1] + dy * r, c[2] + dz * r);
      if (d < 0.003 || r < 0.05) break;
      r -= d * 0.85;
    }
    const x = c[0] + dx * r, y = c[1] + dy * r, z = c[2] + dz * r;
    let nx = field(x + e, y, z) - field(x - e, y, z), ny = field(x, y + e, z) - field(x, y - e, z), nz = field(x, y, z + e) - field(x, y, z - e);
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    p.setXYZ(i, x, y, z);
    n.setXYZ(i, nx, ny, nz);
    const near = field(x + nx * 0.12, y + ny * 0.12, z + nz * 0.12) / 0.12, far = field(x + nx * 0.45, y + ny * 0.45, z + nz * 0.45) / 0.45;
    shade[i] = clamp(near * 0.45 + far * 0.55, 0.06, 1);
  }
  g.setAttribute("shade", new THREE.BufferAttribute(shade, 1));
  return g;
}

/* --- shaders --- */
const noise = `
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n3(p); p=p*2.03+7.1; a*=.5; } return s; }
const vec3 MINT=vec3(.28,.95,.72), VIOLET=vec3(.52,.36,1.);
`;

const surfaceVertex = `
attribute float shade; varying vec3 vP,vW,vN; varying float vS;
void main(){ vP=position; vS=shade; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz;
  vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;

const surfaceFragment = `
precision highp float;
uniform float time,charge,ice; uniform vec3 mouth;
varying vec3 vP,vW,vN; varying float vS;
${noise}
float height(vec3 p,float big,out float plates,out float grit){
  plates=abs(n3(p*2.4+big*3.)-.5); grit=n3(p*9.)*.55+n3(p*19.)*.3+n3(p*41.)*.15;
  return smoothstep(0.,.07,plates)*.045+grit*.05; }
void main(){
  vec3 V=normalize(cameraPosition-vW), N=normalize(vN);
  if(ice>.5) N=normalize(mix(N,normalize(cross(dFdx(vW),dFdy(vW))),.75));
  // plates and grit, as a bump on the sculpted form
  float big=fbm(vP*1.7), plates, grit;
  if(ice<.5){
    float e=.004+.0011*length(cameraPosition-vW), p1,g1;
    vec3 T=normalize(cross(vN,vec3(.31,.9,.29))), B=cross(vN,T);
    float h0=height(vP,big,plates,grit), ht=height(vP+T*e,big,p1,g1), hb=height(vP+B*e,big,p1,g1);
    N=normalize(N-(T*(ht-h0)+B*(hb-h0))/e*.8);
  } else { plates=.3; grit=n3(vP*9.); N=normalize(N+(vec3(n3(vP*11.),n3(vP*11.+40.),n3(vP*11.+80.))-.5)*.35); }
  if(dot(N,V)<0.) N=normalize(N-1.1*dot(N,V)*V);
  float fres=pow(1.-max(dot(N,V),0.),3.);
  vec3 moon=normalize(vec3(.55,.75,.35)), back=normalize(vec3(-.7,.35,-.75));
  float dm=max(dot(N,moon),0.), db=max(dot(N,back),0.);
  vec3 toM=mouth-vW; float dist=length(toM); float dl=max(dot(N,toM/dist),0.)*charge*2./(.5+dist*dist*.95);
  float spec=pow(max(dot(N,normalize(moon+V)),0.),ice>.5?70.:22.);
  vec3 col;
  if(ice>.5){
    float depth=.5+.5*dot(N,V), veins=smoothstep(.12,0.,abs(n3(vP*vec3(5.,2.,5.))-.5));
    vec3 body=mix(vec3(.05,.12,.17),vec3(.24,.42,.47),depth*.6+big*.4);
    body+=mix(VIOLET,MINT,smoothstep(-1.,4.,vW.y+big*2.))*(.05+.1*veins)*(1.+charge*1.8);
    col=body*(.45+dm*1.1+db*.4)+vec3(.75,.88,.95)*spec*.9+fres*vec3(.3,.5,.52);
  } else {
    float frost=smoothstep(.35,.8,N.y+big*.75-.25)*smoothstep(.2,.7,vS);
    vec3 rock=mix(vec3(.05,.06,.078),vec3(.15,.165,.19),grit*.7+plates*.8);
    rock=mix(rock,vec3(.52,.59,.64),frost*.75);
    col=rock*(vec3(.16,.2,.25)*(.6+.4*N.y)+vec3(.95,1.02,1.1)*dm*1.35+MINT*db*.45);
    col+=spec*vec3(.35,.42,.47)*(.3+frost); col+=fres*mix(VIOLET,MINT,.5+.5*N.y)*.22;
    // light trapped in the stone
    float seam=smoothstep(.035,.0,abs(n3(vP*2.3+grit*.5)-.5))*smoothstep(.45,.62,n3(vP*.9+4.));
    float pulse=.55+.25*sin(time*1.6-vP.y*1.5);
    col+=mix(VIOLET,MINT,n3(vP*.8+time*.15))*seam*(pulse*1.5+charge*1.3);
    col*=mix(.12,1.,vS);
  }
  col+=mix(MINT,vec3(.85,1.,1.),.4)*dl;
  float fog=smoothstep(12.,26.,length(cameraPosition-vW)*.75+max(0.,-1.2-vW.z)*2.6)+smoothstep(-1.6,-4.4,vW.y)*.45;
  col=mix(col,vec3(.07,.12,.16),clamp(fog,0.,.9));
  gl_FragColor=vec4(pow(1.-exp(-col*1.75),vec3(.86)),1.);
}`;

const skyFragment = `
precision highp float; uniform vec2 res; uniform float time,charge;
${noise}
float curtain(vec2 p,float o){ float w=fbm(vec3(p.x*1.3+o+7.37,time*.05+.4,o+.3))*.9; float y=p.y-.42-w*.45;
  float rays=.45+.55*n3(vec3(p.x*16.+w*9.+63.4,time*.35+.3,o+.5)); return smoothstep(-.12,.1,y)*exp(-max(y,0.)*4.)*rays; }
void main(){
  vec2 uv=gl_FragCoord.xy/res, p=vec2((uv.x-.5)*res.x/res.y,uv.y);
  vec3 col=mix(vec3(.09,.16,.19),vec3(.014,.024,.042),smoothstep(.2,1.,uv.y));
  vec2 s=gl_FragCoord.xy/res.y*150.; float st=h3(vec3(floor(s),1.)); vec2 q=fract(s)-.5;
  col+=step(.985,st)*smoothstep(.22,.0,length(q))*smoothstep(.4,.8,uv.y)*.6;
  float a=curtain(p,2.),b=curtain(p*vec2(.8,1.)+vec2(0.,-.1),9.);
  col+=(MINT*a*.5+VIOLET*b*.38)*(1.+charge*.35);
  // glacier walls either side of the pass
  float m=.4+.3*smoothstep(.1,.9,abs(p.x))+fbm(vec3(p.x*3.,1.,3.))*.3-.1;
  float face=smoothstep(.004,-.004,uv.y-m); float tex=fbm(vec3(p.x*13.,p.y*4.,5.));
  col=mix(col,mix(vec3(.05,.095,.12),vec3(.17,.26,.3),tex*smoothstep(.0,.6,uv.y)),face*.93);
  col+=vec3(.12,.2,.23)*exp(-uv.y*5.)*(.5+.6*fbm(vec3(p*3.+vec2(time*.2,0.),time*.06)));
  gl_FragColor=vec4(col,1.);
}`;

/** The blast and the frost it leaves on the glass. */
const blastFragment = `
precision highp float; uniform vec2 res,from,to; uniform float time,beam,spread,frost,glow;
${noise}
vec2 seed2(vec2 c){ return vec2(h3(vec3(c+40.,1.5)),h3(vec3(c+40.,7.5))); }
float fracture(vec2 p){ vec2 i=floor(p),f=fract(p),near=vec2(0.); float best=9.,edge=9.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y),q=o+seed2(i+o)-f; float d=dot(q,q); if(d<best){best=d;near=q;} }
  for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ vec2 o=vec2(x,y),q=o+seed2(i+o)-f; vec2 k=q-near; if(dot(k,k)>1e-4) edge=min(edge,dot(.5*(near+q),normalize(k))); }
  return edge; }
void main(){
  float asp=res.x/res.y; vec2 uv=gl_FragCoord.xy/res; vec2 p=vec2(uv.x*asp,uv.y),m=vec2(from.x*asp,from.y),t=vec2(to.x*asp,to.y);
  vec2 d=normalize(t-m+1e-4), q=p-m; float along=dot(q,d), off=abs(dot(q,vec2(-d.y,d.x)));
  vec3 col=vec3(0.); float a=0.;
  float r=length(q);
  float halo=glow*(exp(-r*9.)*.9+exp(-r*2.6)*.28); col+=mix(MINT,vec3(.9,1.,1.),exp(-r*12.))*halo; 
  if(beam>.001){
    float w=.016+max(along,0.)*(.1+spread*2.6)+spread*.25;
    float rough=(fbm(vec3(along*7.-time*16.,off*18.,time*3.))-.45)*w*.9;
    float in1=smoothstep(w,w*.35,off+rough)*smoothstep(-.03-spread,.02,along);
    float core=smoothstep(w*.5,0.,off+rough*.5)*smoothstep(-.02-spread,.02,along);
    float streak=n3(vec3(off/w*7.,along*5.-time*22.,2.));
    vec3 bc=mix(mix(VIOLET,MINT,streak),vec3(.93,1.,1.),core*.85+.12);
    a=in1*beam*(.72+.28*streak); col+=bc*a;
    col+=MINT*exp(-max(off-w,0.)*7.)*smoothstep(-.1,.1,along)*beam*.3;
    vec2 hit=p-t; col+=vec3(.7,1.,.95)*exp(-length(hit)*6.)*beam*(1.-spread)*.9;
  }
  if(frost>.001){
    float edge=min(min(uv.x,1.-uv.x)*asp,min(uv.y,1.-uv.y));
    float f=fbm(vec3(p*4.,3.)), fern=abs(n3(vec3(p*9.+f*5.,8.))-.5);
    float cover=smoothstep(0.,.22,frost*1.75-edge*1.7-f*.75);
    vec2 j=p+(vec2(f,n3(vec3(p*30.,2.)))-.5)*.02; float c1=fracture(j*3.1),c2=fracture(j*8.3+3.);
    float cr=smoothstep(.022,.0,c1)+smoothstep(.1,0.,c1)*.22+smoothstep(.03,0.,c2)*.3*smoothstep(.5,.2,c1);
    vec3 sheet=mix(vec3(.2,.36,.42),vec3(.66,.8,.84),f*.9+fern*.5)+cr*vec3(.34,.4,.4)*smoothstep(.55,1.,frost);
    col=mix(col,sheet,cover*.96); a=mix(a,1.,cover*.96);
  }
  gl_FragColor=vec4(col,clamp(a,0.,1.));
}`;

const flat = "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }";

const stone = (ice: boolean, shared: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({ uniforms: { ...shared, ice: { value: ice ? 1 : 0 } }, vertexShader: surfaceVertex, fragmentShader: surfaceFragment, side: ice ? THREE.DoubleSide : THREE.FrontSide });

const lit = (g: THREE.BufferGeometry) => g.setAttribute("shade", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1));

/** A tapering, faceted spike of ice along a curve. */
function spike(points: V3[], r0: number, r1: number, steps = 22, sides = 7) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, steps, 1, sides, false);
  const p = g.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    curve.getPointAt(i / steps, c);
    const r = (r0 + (r1 - r0) * Math.pow(i / steps, 0.8)) * (1 + 0.12 * Math.sin(i * 2.4));
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r);
    }
  }
  return { geometry: lit(g), curve };
}

const ease = (a: number, b: number, t: number) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };

/** Seconds from the click to each beat. */
export const BEATS = { beam: 1.05, turn: 1.75, cover: 2.45, shatter: 3.05, end: 4.35 };

export class TitanScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private back = new THREE.Scene();
  private front = new THREE.Scene();
  private pieces = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  private flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private shared = { time: { value: 0 }, charge: { value: 0 }, mouth: { value: new THREE.Vector3() } };
  private res = { value: new THREE.Vector2() };
  private blast = {
    res: this.res, time: this.shared.time, from: { value: new THREE.Vector2() }, to: { value: new THREE.Vector2() },
    beam: { value: 0 }, spread: { value: 0 }, frost: { value: 0 }, glow: { value: 0 },
  };
  private head = new THREE.Group();
  private jaw = new THREE.Group();
  private body: THREE.Mesh;
  private eyes: THREE.Mesh[] = [];
  private snow: THREE.ShaderMaterial;
  private shards: THREE.ShaderMaterial;
  private frozen: THREE.WebGLRenderTarget | null = null;
  private time = 0;
  private blastAt = -1;
  private look = { x: 0, y: 0, tx: 0, ty: 0 };
  private distance = 11;

  constructor(canvas: HTMLCanvasElement) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }));
    r.autoClear = false;
    r.setClearColor(0, 0);
    const full = () => new THREE.PlaneGeometry(2, 2);
    this.back.add(new THREE.Mesh(full(), new THREE.ShaderMaterial({ uniforms: { ...this.shared, res: this.res }, vertexShader: flat, fragmentShader: skyFragment, depthTest: false, depthWrite: false })));
    this.front.add(new THREE.Mesh(full(), new THREE.ShaderMaterial({
      uniforms: this.blast, vertexShader: flat, fragmentShader: blastFragment, depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true,
    })));

    const rock = stone(false, this.shared), ice = stone(true, this.shared);
    const rand = random(41);
    this.body = new THREE.Mesh(cast(torso, [0, -2, -2], 7, 150, 100), rock);
    this.scene.add(this.body);
    const hand = cast(fist, [0, 0.15, 0], 4, 110, 80);
    for (const side of [1, -1]) {
      const m = new THREE.Mesh(hand, rock);
      m.position.set(side * 3.05, -2.75, 1.5);
      m.rotation.y = side * -0.14;
      // the arm leans outwards on both sides
      if (side < 0) { const g = hand.clone(); g.scale(-1, 1, 1); g.index!.array.reverse(); m.geometry = g; }
      this.scene.add(m);
    }

    // head
    this.head.add(new THREE.Mesh(cast(skull, [0, 0.35, 0.3], 4, 220, 160), rock));
    this.jaw.position.set(0, -0.02, -0.4);
    const jawInner = new THREE.Group();
    jawInner.position.set(0, 0, 0.4);
    jawInner.add(new THREE.Mesh(cast(jaw, [0, -0.36, 0.6], 3, 150, 90), rock));
    this.jaw.add(jawInner);
    this.head.add(this.jaw);

    const cone = lit(new THREE.ConeGeometry(1, 1, 6, 1).translate(0, 0.5, 0));
    const spikes = (parent: THREE.Object3D, list: { at: V3; len: number; r: number; down: boolean; lean?: number }[]) => {
      const mesh = new THREE.Group();
      for (const s of list) {
        const m = new THREE.Mesh(cone, ice);
        m.position.set(...s.at);
        m.scale.set(s.r, s.len, s.r);
        m.rotation.set(s.down ? Math.PI : 0, rand() * 6, s.lean ?? 0);
        mesh.add(m);
      }
      parent.add(mesh);
    };
    const upper = [], lower = [], beard = [];
    for (const s of [1, -1]) {
      for (let i = 0; i < 9; i++) {
        const t = i / 8, x = s * (0.7 - 0.5 * Math.pow(t, 2.4)), z = 0.35 + t * 1.62;
        const long = i === 6 ? 1.7 : 0.75 + rand() * 0.5;
        upper.push({ at: [x, -0.1, z] as V3, len: 0.3 * long, r: 0.06 + 0.02 * long, down: true });
        if (i < 8) lower.push({ at: [x * 0.88, -0.18, z - 0.06] as V3, len: 0.22 * (0.8 + rand() * 0.7), r: 0.06, down: false });
      }
      for (let i = 0; i < 15; i++) {
        const t = rand();
        beard.push({ at: [s * (0.8 - 0.75 * t) + (rand() - 0.5) * 0.15, -0.52 + (1 - t) * 0.16, 0.2 + t * 1.5] as V3, len: 0.35 + rand() * (0.4 + 0.75 * t), r: 0.05 + rand() * 0.05, down: true, lean: (rand() - 0.5) * 0.14 });
      }
    }
    spikes(this.head, upper);
    spikes(jawInner, [...lower, ...beard]);

    for (const s of [1, -1]) {
      const mirror = (p: V3[]): V3[] => p.map(([x, y, z]) => [x * s, y, z]);
      jawInner.add(new THREE.Mesh(spike(mirror([[0.78, -0.25, 0.85], [1.3, -0.62, 1.45], [1.72, -0.25, 2.05], [1.68, 0.55, 2.3]]), 0.19, 0.015).geometry, ice));
      const beam = spike(mirror([[0.72, 1.1, -0.3], [1.45, 1.75, -0.55], [2.45, 2.0, -0.5], [3.2, 2.75, -0.25], [3.35, 3.6, 0]]), 0.27, 0.02, 34);
      this.head.add(new THREE.Mesh(beam.geometry, ice));
      const tines: [number, V3][] = [[0.24, [-0.15, 1.35, 0.35]], [0.45, [0.1, 1.5, 0.1]], [0.62, [0.95, 0.75, 0.25]], [0.3, [0.55, 0.15, 0.95]]];
      for (const [t, v] of tines) {
        const a = beam.curve.getPointAt(t);
        const g = spike([[a.x, a.y, a.z], [a.x + s * v[0] * 0.65, a.y + v[1] * 0.42, a.z + v[2] * 0.5], [a.x + s * v[0], a.y + v[1], a.z + v[2]]], 0.16, 0.012, 14);
        this.head.add(new THREE.Mesh(g.geometry, ice));
      }
      const hanging = [];
      for (let i = 0; i < 13; i++) {
        const a = beam.curve.getPointAt(0.16 + rand() * 0.66);
        hanging.push({ at: [a.x, a.y - 0.1, a.z] as V3, len: 0.2 + rand() * 0.6, r: 0.035 + rand() * 0.03, down: true });
      }
      spikes(this.head, hanging);
      // four eyes
      for (const [c, r] of EYES) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.ShaderMaterial({
          uniforms: this.shared,
          vertexShader: "varying vec3 vN,vV; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-v.xyz; gl_Position=projectionMatrix*v; }",
          fragmentShader: "precision highp float; uniform float charge; varying vec3 vN,vV; void main(){ float f=max(dot(normalize(vN),normalize(vV)),0.); vec3 c=mix(vec3(.1,.5,.42),vec3(.62,1.,.86),smoothstep(.2,.8,f)); c=mix(c,vec3(1.),smoothstep(.86,.99,f)*.9+charge*.3); gl_FragColor=vec4(c*(.4+.6*f+charge*.3),1.); }",
        }));
        eye.position.set(c[0] * s, c[1], c[2]);
        this.eyes.push(eye);
        this.head.add(eye);
      }
    }
    // the light at the back of the throat
    const throat = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), new THREE.ShaderMaterial({
      uniforms: this.shared, vertexShader: "varying float d; void main(){ d=position.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: "precision highp float; uniform float charge; varying float d; void main(){ gl_FragColor=vec4(mix(vec3(.01,.03,.035),vec3(.75,1.,.95),charge*smoothstep(-.1,.5,d)),1.); }",
    }));
    throat.scale.set(1.05, 0.7, 1);
    throat.position.set(0, -0.2, 0.35);
    this.head.add(throat);
    this.head.rotation.order = "YXZ";
    this.scene.add(this.head);

    // the ice shelf it leans on
    const shelf = new THREE.BoxGeometry(26, 2, 5, 150, 8, 26);
    const sp = shelf.attributes.position;
    const wave = (x: number, k: number) => Math.sin(x * 1.3 + k) * 0.5 + Math.sin(x * 3.1 + k * 2) * 0.27 + Math.sin(x * 7.7 + k * 3) * 0.13;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
      const rim = clamp((z + 0.5) / 3);
      sp.setXYZ(i, x + wave(z * 2 + y, 4) * 0.12, y + wave(x + z, 1) * 0.12 - rim * rim * 0.4 + Math.abs(x) * 0.035, z + wave(x + y * 0.7, 2) * 0.4 * rim);
    }
    shelf.computeVertexNormals();
    const ground = new THREE.Mesh(lit(shelf), rock);
    ground.position.set(0, -4.3, 0.6);
    this.scene.add(ground);

    // blizzard
    const flakes = new Float32Array(900 * 3);
    for (let i = 0; i < flakes.length; i++) flakes[i] = rand();
    const fg = new THREE.BufferGeometry();
    fg.setAttribute("position", new THREE.BufferAttribute(flakes, 3));
    this.snow = new THREE.ShaderMaterial({
      uniforms: { ...this.shared, size: { value: 1 }, pull: { value: 0 } }, transparent: true, depthWrite: false,
      vertexShader: `uniform float time,size,pull; uniform vec3 mouth; varying float a;
        void main(){ vec3 s=position; vec3 p=fract(s+vec3(time*(.05+s.z*.05),-time*(.05+s.x*.07),time*.02));
          a=smoothstep(0.,.1,p.y)*smoothstep(1.,.9,p.y); p=(p-.5)*vec3(17.,11.,11.)+vec3(sin(time+s.x*40.)*.2,0.,3.);
          p=mix(p,mouth+vec3(0.,0.,.3),pull*pull*(.35+.65*s.y)); vec4 v=modelViewMatrix*vec4(p,1.);
          gl_PointSize=size*(.5+s.x)/-v.z; gl_Position=projectionMatrix*v; }`,
      fragmentShader: "precision mediump float; varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(.8,.92,.95,smoothstep(.5,.1,d)*a*.6); }",
    });
    const points = new THREE.Points(fg, this.snow);
    points.frustumCulled = false;
    this.scene.add(points);

    // the pane of ice that breaks
    this.shards = new THREE.ShaderMaterial({
      uniforms: { map: { value: null }, t: { value: 0 }, aspect: { value: 1 } }, transparent: true, premultipliedAlpha: true, depthTest: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec2 mid; attribute vec3 rnd; uniform float t,aspect; varying vec2 vUv; varying float vL,vA;
        void main(){ vec2 p=position.xy; vUv=vec2(p.x/aspect,p.y)*.5+.5;
          float go=max(0.,t-length(mid)*.1-rnd.x*.06); vec3 q=vec3(p-mid,0.);
          float a=go*(2.+rnd.y*5.)*(rnd.z>.5?1.:-1.); vec3 k=normalize(vec3(rnd.x-.5,rnd.y-.5,(rnd.z-.5)*.6)+.001);
          q=q*cos(a)+cross(k,q)*sin(a)+k*dot(k,q)*(1.-cos(a));
          vec2 c=mid+normalize(mid+vec2(.001))*go*(.5+rnd.x*.9); c.y-=go*go*(1.7+rnd.y);
          float z=q.z+go*(rnd.y*1.1-.1); vec2 o=(c+q.xy)/max(.25,1.-z*.45);
          vL=1.+sin(a)*.35; vA=1.-smoothstep(.65,1.2,go); gl_Position=vec4(o.x/aspect,o.y,0.,1.); }`,
      fragmentShader: "precision highp float; uniform sampler2D map; varying vec2 vUv; varying float vL,vA; void main(){ gl_FragColor=vec4(texture2D(map,vUv).rgb*vL*vA,vA); }",
    });
    const rings = [0, 0.13, 0.3, 0.52, 0.82, 1.2, 1.7, 2.4, 3.4], sectors = 15;
    const at = rings.map((r, i) => Array.from({ length: sectors }, (_, j) => {
      const a = ((j + (rand() - 0.5) * 0.65 + (i % 2) * 0.5) / sectors) * Math.PI * 2, k = r * (i === rings.length - 1 ? 1 : 0.86 + rand() * 0.28);
      return [Math.cos(a) * k, Math.sin(a) * k];
    }));
    const pos: number[] = [], mid: number[] = [], rnd: number[] = [];
    const tri = (...v: number[][]) => {
      const mx = (v[0][0] + v[1][0] + v[2][0]) / 3, my = (v[0][1] + v[1][1] + v[2][1]) / 3, r = [rand(), rand(), rand()];
      for (const p of v) { pos.push(p[0], p[1], 0); mid.push(mx, my); rnd.push(...r); }
    };
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sectors; j++) {
      const k = (j + 1) % sectors, a = at[i][j], b = at[i][k], c = at[i + 1][j], d = at[i + 1][k];
      if (i > 0) tri(a, c, b);
      tri(b, c, d);
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    pg.setAttribute("mid", new THREE.Float32BufferAttribute(mid, 2));
    pg.setAttribute("rnd", new THREE.Float32BufferAttribute(rnd, 3));
    const pane = new THREE.Mesh(pg, this.shards);
    pane.frustumCulled = false;
    this.pieces.add(pane);
  }

  resize(w: number, h: number, dpr: number) {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.renderer.getDrawingBufferSize(this.res.value);
    const a = (this.cam.aspect = this.shards.uniforms.aspect.value = w / h);
    this.distance = 12.2 * Math.max(1, 0.78 / a);
    this.cam.updateProjectionMatrix();
    this.snow.uniforms.size.value = h * dpr * 0.11;
  }

  /** Compiles the breaking-ice shader early, so the shatter doesn't stall. */
  warm() {
    const tiny = new THREE.WebGLRenderTarget(4, 4);
    this.shards.uniforms.map.value = tiny.texture;
    this.renderer.setRenderTarget(tiny);
    this.paint();
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.pieces, this.flatCam);
    this.shards.uniforms.map.value = null;
    tiny.dispose();
  }

  aim(x: number, y: number) { this.look.tx = x; this.look.ty = y; }
  fire() { if (this.blastAt < 0) this.blastAt = this.time; }

  /** Draws one frame. Returns seconds since the blast began, or -1 before it. */
  draw(dt: number) {
    this.time += dt;
    const t = this.time, k = this.blastAt < 0 ? -1 : t - this.blastAt, L = this.look;
    if (k >= BEATS.shatter) { this.breakIce(k); return k; }

    const follow = 1 - Math.exp(-dt * 3);
    L.x += (L.tx - L.x) * follow;
    L.y += (L.ty - L.y) * follow;
    const wind = ease(0, 0.95, k), out = ease(BEATS.beam - 0.08, BEATS.beam + 0.1, k), turn = ease(BEATS.turn, BEATS.cover, k);
    const awake = 1 - wind, breath = Math.sin(t * 1.1);
    this.shared.time.value = t;
    this.shared.charge.value = wind * 0.75 + out * 0.25 + Math.sin(t * 30) * 0.04 * out;

    // rear back, then lunge down to one side and sweep round to the viewer
    this.head.position.set(0, 0.35 + breath * 0.05 + wind * 0.4 - out * 0.45, 0.2 - wind * 0.7 + out * 1.1);
    this.head.rotation.set(
      0.1 + breath * 0.02 + L.y * 0.1 * awake - wind * 0.3 + out * (0.42 - turn * 0.2),
      L.x * 0.4 * awake - out * 0.55 * (1 - turn),
      Math.sin(t * 0.5) * 0.03 * awake,
    );
    this.jaw.rotation.x = 0.1 + breath * 0.025 + wind * 0.32 + out * 0.3;
    this.body.scale.setScalar(1 + breath * 0.006 + wind * 0.02);

    const shake = out * 0.05 + ease(0.3, 1, k) * 0.012;
    this.cam.position.set(L.x * 0.35 + Math.sin(t * 47) * shake, -1.5 + Math.sin(t * 59) * shake, this.distance);
    this.cam.lookAt(0, 0.3, 0);
    this.cam.updateMatrixWorld();
    this.head.updateMatrixWorld(true);

    const mouth = this.shared.mouth.value.set(0, -0.35, 1.5);
    this.head.localToWorld(mouth);
    const p = mouth.clone().project(this.cam), b = this.blast;
    b.from.value.set(p.x / 2 + 0.5, p.y / 2 + 0.5);
    b.to.value.set(b.from.value.x - 0.36 + turn * 0.34, 0.1 - turn * 0.1);
    b.glow.value = wind;
    b.beam.value = out;
    b.spread.value = turn * turn;
    b.frost.value = ease(BEATS.turn + 0.1, BEATS.shatter - 0.12, k);
    this.snow.uniforms.pull.value = wind * (1 - out);

    this.paint();
    return k;
  }

  private paint() {
    const r = this.renderer;
    r.clear();
    r.render(this.back, this.flatCam);
    r.render(this.scene, this.cam);
    r.render(this.front, this.flatCam);
  }

  private breakIce(k: number) {
    const r = this.renderer;
    if (!this.frozen) {
      this.blast.frost.value = 1;
      this.frozen = new THREE.WebGLRenderTarget(this.res.value.x, this.res.value.y);
      r.setRenderTarget(this.frozen);
      this.paint();
      r.setRenderTarget(null);
      this.shards.uniforms.map.value = this.frozen.texture;
    }
    this.shards.uniforms.t.value = k - BEATS.shatter;
    r.clear();
    r.render(this.pieces, this.flatCam);
  }

  dispose() {
    for (const s of [this.scene, this.back, this.front, this.pieces]) s.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); }
    });
    this.frozen?.dispose();
    this.renderer.dispose();
  }
}
