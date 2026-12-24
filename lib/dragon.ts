import * as THREE from "three";

/**
 * An undead ice dragon built entirely from code: a muscled spine whose rings
 * are re-posed every frame, a sculpted skull, two torn membrane wings hung on
 * finger bones, and a breath of blue fire.
 * Local axes: +x is forward, +y is up, +z is the dragon's left.
 */

/** What sets one dragon apart from another. */
export type Breed = {
  volcanic: boolean; // whole wings and ram horns, instead of rot and a spined crown
  girth: number;
  hide: [number, number, number]; limb: number; skull: number; bone: number; tooth: number;
  crack: string; crackGlow: string; glow: number; rim: string;
  eye: number; halo: [string, string, string];
  skin: { base: [string, string, string]; vein: string; emissive: number; light: number };
  fire: [string, string, string];
};

/** The undead ice dragon. */
export const RIME: Breed = {
  volcanic: false, girth: 1,
  hide: [1.12, 1.16, 1.18], limb: 0xb3bbc1, skull: 0xd6dcdf, bone: 0x5f666c, tooth: 0xdfe9ee,
  crack: "#bfe8ff", crackGlow: "#3aa8ff", glow: 0.9, rim: "vec3(.5,.68,.82)",
  eye: 0xc9efff, halo: ["rgba(225,246,255,1)", "rgba(110,200,255,.75)", "rgba(30,110,255,0)"],
  skin: { base: ["#6d747a", "#929a9f", "#545a60"], vein: "rgba(20,30,44,.72)", emissive: 0x8fa9ba, light: 0.16 },
  fire: ["vec3(.5,.72,1.)", "vec3(.06,.26,1.)", "vec3(.02,.06,.45)"],
};

/** Cindrath, its rival: an original volcanic dragon of black stone and magma. */
export const CINDRATH: Breed = {
  volcanic: true, girth: 1.22,
  hide: [0.42, 0.33, 0.31], limb: 0x4a3b37, skull: 0x54433e, bone: 0x2b2220, tooth: 0xe8d6bd,
  crack: "#ffc46b", crackGlow: "#ff5a14", glow: 1.7, rim: "vec3(.95,.4,.16)",
  eye: 0xffe2a0, halo: ["rgba(255,240,205,1)", "rgba(255,150,50,.75)", "rgba(255,60,10,0)"],
  skin: { base: ["#2a1512", "#4a1c12", "#1b0f0e"], vein: "rgba(255,122,40,.8)", emissive: 0xffffff, light: 0.75 },
  fire: ["vec3(1.,.8,.42)", "vec3(1.,.36,.06)", "vec3(.42,.05,.01)"],
};

const RINGS = 140;
const SIDES = 26;
const FINGERS = 5; // four finger bones plus the edge that meets the body
const U = 18;
const V = 10;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const bump = (x: number, at: number, width: number) => Math.exp(-Math.pow((x - at) / width, 2));

/** Repeatable random numbers, so the dragon has the same scars on every visit. */
function random(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/** Body thickness from the skull (s = 0) to the tail tip (s = 1). */
function radius(s: number) {
  const neck = 0.23 + 0.13 * smooth(0, 0.22, s);
  const chest = 0.6 * bump(s, 0.355, 0.1);
  return (neck + chest) * (1 - smooth(0.4, 1, s) * 0.97);
}

/** Muscle, bone and starvation, as a multiplier on the radius. */
function anatomy(s: number, angle: number) {
  const side = Math.abs(Math.cos(angle));
  const up = Math.sin(angle);
  const front = 1 - smooth(0.05, 0.28, s);
  let m = 1;
  m += 0.2 * bump(s, 0.305, 0.028) * bump(up, 0.3, 0.55); // shoulder
  m += 0.26 * bump(s, 0.525, 0.032) * bump(up, 0.05, 0.6); // hip
  m -= 0.2 * bump(s, 0.462, 0.034) * side; // hollow flank
  m += 0.055 * Math.sin((s - 0.34) * 224) * smooth(0.345, 0.37, s) * (1 - smooth(0.46, 0.49, s)) * bump(up, -0.05, 0.6); // ribs
  m += 0.13 * Math.pow(Math.max(0, up), 14); // backbone
  m += 0.06 * Math.cos(angle * 4 + 0.6) * front; // neck tendons
  m += 0.05 * Math.sin(s * 300) * Math.pow(Math.max(0, -up), 3) * (1 - smooth(0.4, 0.6, s)); // belly plates
  return m;
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}
function texture(c: HTMLCanvasElement, colour: boolean) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Overlapping scales. One canvas holds height, the other holds stained colour. */
function scales() {
  const r = random(7);
  const [hc, h] = canvas(512, 512);
  const [cc, g] = canvas(512, 512);
  h.fillStyle = "#222";
  h.fillRect(0, 0, 512, 512);
  g.fillStyle = "#56636e";
  g.fillRect(0, 0, 512, 512);
  const n = 16, d = 512 / n;
  const tone = Array.from({ length: n * n }, () => r());
  for (let y = -1; y <= n; y++)
    for (let x = -1; x <= n; x++) {
      const k = tone[((y + n) % n) * n + ((x + n) % n)];
      const cx = x * d + (((y + n) % n) % 2 ? d / 2 : 0), cy = y * d;
      const path = (c: CanvasRenderingContext2D) => {
        c.beginPath();
        c.moveTo(cx + 1, cy);
        c.quadraticCurveTo(cx + 1, cy + d * 0.85, cx + d / 2, cy + d * 1.22);
        c.quadraticCurveTo(cx + d - 1, cy + d * 0.85, cx + d - 1, cy);
        c.fill();
      };
      const hg = h.createRadialGradient(cx + d / 2, cy + d * 0.75, 1, cx + d / 2, cy + d * 0.5, d * 0.8);
      hg.addColorStop(0, "#fff");
      hg.addColorStop(0.65, k > 0.5 ? "#8a8a8a" : "#707070");
      hg.addColorStop(1, "#101010");
      h.fillStyle = hg;
      path(h);
      const v = Math.round(150 + k * 90);
      const cg = g.createLinearGradient(0, cy, 0, cy + d * 1.2);
      cg.addColorStop(0, `rgb(${v * 0.45},${v * 0.52},${v * 0.6})`);
      cg.addColorStop(0.8, `rgb(${v},${v + 4},${v + 8})`);
      cg.addColorStop(1, "#f4fbff");
      g.fillStyle = cg;
      path(g);
    }
  return { height: texture(hc, false), colour: texture(cc, true) };
}

/** Branching light, used for the cracks where the cold shows through the hide. */
function cracks(breed: Breed) {
  const r = random(21);
  const [c, g] = canvas(512, 512);
  g.fillStyle = "#000";
  g.fillRect(0, 0, 512, 512);
  g.lineCap = "round";
  g.shadowColor = breed.crackGlow;
  g.shadowBlur = 5;
  const walk = (x: number, y: number, a: number, w: number, steps: number) => {
    for (let i = 0; i < steps; i++) {
      const nx = x + Math.cos(a) * 13, ny = y + Math.sin(a) * 13;
      g.strokeStyle = breed.crack;
      g.lineWidth = w * (1 - i / steps) + 0.4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(nx, ny);
      g.stroke();
      x = nx; y = ny;
      a += (r() - 0.5) * 1.3;
      if (w > 1 && r() < 0.24) walk(x, y, a + (r() < 0.5 ? 0.9 : -0.9), w * 0.6, steps >> 1);
    }
  };
  for (let i = 0; i < 15; i++) walk(r() * 512, r() * 512, r() * 6.28, 2.4, 14);
  const t = texture(c, true);
  t.repeat.set(0.1, 1 / 3); // stretched over half the body, so no crack repeats in view
  return t;
}

/** Wing skin: four panels side by side, with veins, rot, holes and a ragged edge. */
function wingSkin(seed: number, breed: Breed) {
  const r = random(seed);
  const W = 1024, H = 512, P = W / (FINGERS - 1);
  const [c, g] = canvas(W, H);
  for (let p = 0; p < FINGERS - 1; p++) {
    g.save();
    g.beginPath();
    g.rect(p * P, 0, P, H);
    g.clip();
    g.translate(p * P, 0);
    const base = g.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, breed.skin.base[0]);
    base.addColorStop(0.55, breed.skin.base[1]);
    base.addColorStop(1, breed.skin.base[2]);
    g.fillStyle = base;
    g.fillRect(0, 0, P, H);
    for (let i = 0; i < 46; i++) {
      const x = r() * P, y = r() * H, q = 14 + r() * 52;
      const blot = g.createRadialGradient(x, y, 0, x, y, q);
      blot.addColorStop(0, r() < 0.55 || breed.volcanic ? "rgba(18,20,28,.32)" : "rgba(196,226,244,.2)");
      blot.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = blot;
      g.fillRect(x - q, y - q, q * 2, q * 2);
    }
    const vein = (x: number, y: number, a: number, w: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const nx = x + Math.cos(a) * 15, ny = y + Math.sin(a) * 15;
        g.strokeStyle = breed.skin.vein;
        g.lineWidth = w * (1 - i / n) + 0.5;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(nx, ny);
        g.stroke();
        x = nx; y = ny;
        a += (r() - 0.5) * 0.42;
        if (w > 0.9 && r() < 0.3) vein(x, y, a + (r() < 0.5 ? 0.65 : -0.65), w * 0.58, Math.ceil(n * 0.55));
      }
    };
    for (const x of [0.02, 0.98]) for (let i = 0; i < 5; i++) vein(x * P, 30 + i * 85, x < 0.5 ? 0.75 : Math.PI - 0.75, 3.4, 13);
    // everything below here is torn away
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    const flank = p === FINGERS - 2;
    g.beginPath();
    g.moveTo(0, H);
    for (let i = 0; i <= 15; i++) {
      const x = (i / 15) * P;
      const deep = r() < 0.27 && !breed.volcanic ? 70 + r() * 120 : r() * 30;
      g.lineTo(x, H - 3 - (flank ? 0.4 : 1) * Math.sin((i / 15) * Math.PI) * deep);
    }
    g.lineTo(P, H);
    g.fill();
    const holes = breed.volcanic ? 0 : flank ? 2 : 5 + Math.floor(r() * 3);
    for (let i = 0; i < holes; i++) {
      const x = P * (0.2 + r() * 0.6), y = H * (0.38 + r() * 0.5), q = 6 + r() * 17, long = 1.3 + r() * 2.2;
      g.beginPath();
      for (let k = 0; k < 13; k++) {
        const a = (k / 13) * 6.283, j = q * (0.55 + r() * 0.75);
        g.lineTo(x + Math.cos(a) * j, y + Math.sin(a) * j * long);
      }
      g.fill();
    }
    g.restore();
  }
  const t = texture(c, true);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Adds a coloured rim, like frost or embers catching light; optionally masks emission by the `glow` attribute. */
function edge(m: THREE.MeshStandardMaterial, rim: string, strength: number, masked = false) {
  m.onBeforeCompile = (sh) => {
    if (masked) {
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float glow; varying float vGlow;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = glow;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vGlow;");
    }
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      ${masked ? "totalEmissiveRadiance *= vGlow;" : ""}
      float rim = pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.2);
      totalEmissiveRadiance += ${rim} * rim * ${strength.toFixed(3)};`,
    );
  };
  m.customProgramCacheKey = () => `edge${rim}${strength}${masked}`;
  return m;
}

/** Tube along a list of points. `profile` shapes it; the default tapers to a ridged point. */
function horn(points: number[][], r: number, mat: THREE.Material, profile?: (t: number) => number) {
  const n = 22, sides = 9;
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const geo = new THREE.TubeGeometry(curve, n, r, sides, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const p = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const c = curve.getPointAt(t);
    const k = profile ? profile(t) : (1 - t * 0.96) * (1 + (i % 2) * 0.13 * (1 - t));
    for (let j = 0; j <= sides; j++) {
      const at = i * (sides + 1) + j;
      p.fromBufferAttribute(pos, at).sub(c).multiplyScalar(k).add(c);
      pos.setXYZ(at, p.x, p.y, p.z);
    }
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

/** Smoothly interpolated table of [x, value, value, ...] rows. */
function table(rows: number[][], x: number) {
  let i = 0;
  while (i < rows.length - 2 && x > rows[i + 1][0]) i++;
  const a = rows[i], b = rows[i + 1];
  const t = smooth(a[0], b[0], x);
  return a.map((v, k) => v + (b[k] - v) * t);
}

/** A sculpted shell: superellipse sections pushed in and out by `sculpt`. */
function shell(rows: number[][], sculpt: (x: number, up: number, side: number) => number, mat: THREE.Material) {
  const L = 64, N = 36;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const x0 = rows[0][0], x1 = rows[rows.length - 1][0];
  for (let i = 0; i <= L; i++) {
    const x = x0 + ((x1 - x0) * i) / L;
    const [, y, w, top, bottom] = table(rows, x);
    for (let j = 0; j <= N; j++) {
      const a = (j / N) * Math.PI * 2 - Math.PI / 2;
      const c = Math.cos(a), s = Math.sin(a);
      const k = 1 / Math.pow(Math.pow(Math.abs(c), 2.5) + Math.pow(Math.abs(s), 2.5), 0.4);
      const m = k * (1 + sculpt(x, s, Math.abs(c)));
      pos.push(x, y + s * m * (s > 0 ? top : bottom), c * m * w);
      uv.push(((x - x0) / 2) * 1.1, (j / N) * 0.9);
      if (i < L && j < N) {
        const q = i * (N + 1) + j;
        idx.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

function glowSprite(size: number, opacity: number, halo: Breed["halo"]) {
  const [c, g] = canvas(64, 64);
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, halo[0]);
  grad.addColorStop(0.18, halo[1]);
  grad.addColorStop(1, halo[2]);
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture(c, true), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  }));
  s.scale.setScalar(size);
  return s;
}

type Wing = { side: number; geo: THREE.BufferGeometry; bones: THREE.Mesh[]; claw: THREE.Mesh };

export class Dragon {
  group = new THREE.Group();
  head = new THREE.Group();
  mouth = new THREE.Object3D();
  private jaw = new THREE.Group();
  private bodyGeo = new THREE.BufferGeometry();
  private form = new Float32Array(RINGS * (SIDES + 1));
  private hide: THREE.MeshStandardMaterial;
  private throat: THREE.Sprite;
  private spikes: THREE.InstancedMesh;
  private spikeAt: { s: number; row: number; size: number }[] = [];
  private wings: Wing[] = [];
  private legs: { g: THREE.Group; s: number; side: number }[] = [];
  private fin: THREE.Mesh;
  private P: THREE.Vector3[] = Array.from({ length: RINGS }, () => new THREE.Vector3());
  private m4 = new THREE.Matrix4();
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private c = new THREE.Vector3();
  private d = new THREE.Vector3();
  private up = new THREE.Vector3(0, 1, 0);

  constructor(private breed: Breed = RIME) {
    const frost = (m: THREE.MeshStandardMaterial, strength: number, masked = false) => edge(m, breed.rim, strength, masked);
    const { height, colour } = scales();
    const skin = { map: colour, bumpMap: height, bumpScale: 3, roughness: 0.62, metalness: 0.12, side: THREE.DoubleSide };
    this.hide = frost(new THREE.MeshStandardMaterial({
      ...skin, vertexColors: true, emissive: 0xffffff, emissiveMap: cracks(breed), emissiveIntensity: 1,
    }), 0.34, true);
    const limb = frost(new THREE.MeshStandardMaterial({ ...skin, color: breed.limb }), 0.3);
    const skull = frost(new THREE.MeshStandardMaterial({ ...skin, color: breed.skull, bumpScale: 2.4 }), 0.34);
    const bone = frost(new THREE.MeshStandardMaterial({ color: breed.bone, roughness: 0.34, metalness: 0.1 }), 0.55);
    const tooth = new THREE.MeshStandardMaterial({ color: breed.tooth, roughness: 0.3 });

    // body: colour, glow and muscle are fixed; only positions move
    const count = RINGS * (SIDES + 1);
    const uv = new Float32Array(count * 2), col = new Float32Array(count * 3), glow = new Float32Array(count);
    const idx: number[] = [];
    for (let i = 0; i < RINGS; i++)
      for (let j = 0; j <= SIDES; j++) {
        const k = i * (SIDES + 1) + j;
        const s = i / (RINGS - 1);
        const an = (j / SIDES) * Math.PI * 2 - Math.PI / 2;
        const upness = Math.sin(an);
        this.form[k] = anatomy(s, an);
        uv[k * 2] = s * 20;
        uv[k * 2 + 1] = (j / SIDES) * 3;
        // frosted back, bruised belly, uneven patches of rot
        const rot = 0.5 + 0.5 * Math.sin(s * 37 + Math.cos(an) * 2.2) * Math.sin(s * 71 - upness * 3);
        const v = (0.36 + 0.42 * smooth(-0.7, 0.8, upness)) * (0.72 + 0.4 * rot);
        col.set([v * breed.hide[0], v * breed.hide[1], v * breed.hide[2]], k * 3);
        glow[k] = (1 - smooth(0.33, 0.47, s)) * smooth(0.45, -0.7, upness) * 0.8 + 0.05;
        if (breed.volcanic) glow[k] = 0.3 + 0.55 * (1 - smooth(0.4, 0.95, s)) * smooth(0.9, -0.5, upness);
        if (i < RINGS - 1 && j < SIDES) idx.push(k, k + 1, k + SIDES + 1, k + 1, k + SIDES + 2, k + SIDES + 1);
      }
    this.bodyGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    this.bodyGeo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    this.bodyGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    this.bodyGeo.setAttribute("glow", new THREE.BufferAttribute(glow, 1));
    this.bodyGeo.setIndex(idx);
    this.add(new THREE.Mesh(this.bodyGeo, this.hide));

    // spikes: a tall row on the spine and a low row each side, some broken off
    const r = random(5);
    for (let k = 0; k < 58; k++) {
      if (r() < 0.1) continue;
      this.spikeAt.push({ s: 0.03 + (k / 58) * 0.92, row: 0, size: r() < 0.14 ? 0.45 : 0.8 + r() * 0.45 });
    }
    for (const row of [-1, 1])
      for (let k = 0; k < 34; k++) if (r() > 0.2) this.spikeAt.push({ s: 0.04 + (k / 34) * 0.6, row, size: 0.32 + r() * 0.25 });
    const cone = new THREE.ConeGeometry(0.095, 0.62, 6, 5);
    cone.translate(0, 0.24, 0);
    const cp = cone.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) {
      const y = cp.getY(i);
      cp.setXYZ(i, cp.getX(i) * 1.5 - Math.max(0, y) ** 2 * 0.75, y, cp.getZ(i) * 0.7);
    }
    cone.computeVertexNormals();
    this.spikes = new THREE.InstancedMesh(cone, bone, this.spikeAt.length);
    this.add(this.spikes);

    // skull rows: x, centre height, half width, height above, depth below
    this.head.add(shell(
      [[-0.5, 0.0, 0.2, 0.22, 0.2], [-0.15, 0.04, 0.33, 0.29, 0.22], [0.2, 0.07, 0.36, 0.3, 0.2], [0.5, 0.05, 0.29, 0.26, 0.16], [0.85, 0.01, 0.2, 0.17, 0.12], [1.25, -0.01, 0.175, 0.14, 0.1], [1.52, -0.02, 0.16, 0.15, 0.09], [1.68, -0.05, 0.085, 0.08, 0.06], [1.72, -0.06, 0.01, 0.01, 0.01]],
      (x, up, side) =>
        -0.3 * bump(x, 0.45, 0.12) * bump(up, 0.42, 0.2) * side // eye socket
        + 0.24 * bump(x, 0.42, 0.2) * bump(up, 0.78, 0.13) // brow
        + 0.18 * bump(x, 0.2, 0.17) * bump(up, -0.05, 0.28) // cheekbone
        - 0.14 * bump(x, 0.78, 0.17) * bump(up, 0.25, 0.35) * side // sunken cheek
        + 0.2 * bump(x, 1.48, 0.09) * bump(up, 0.72, 0.18) // nostril rim
        - 0.3 * bump(x, 1.54, 0.045) * bump(up, 0.52, 0.12) // nostril
        + 0.05 * Math.sin(x * 42) * bump(x, 1.05, 0.3) * Math.max(0, up) // wrinkled snout
        + 0.12 * bump(up, -0.55, 0.12) * smooth(0.4, 0.8, x), // lip
      skull,
    ));
    this.jaw.add(shell(
      [[-0.15, 0.02, 0.24, 0.08, 0.13], [0.2, 0, 0.27, 0.07, 0.12], [0.6, -0.02, 0.18, 0.06, 0.1], [1.1, -0.01, 0.135, 0.055, 0.085], [1.38, 0.02, 0.1, 0.05, 0.08], [1.48, 0.03, 0.01, 0.01, 0.01]],
      (x, up) => 0.12 * Math.sin(x * 30) * Math.max(0, -up) * 0.4 + 0.1 * bump(up, 0.4, 0.2),
      skull,
    ));
    this.jaw.position.set(0.1, -0.2, 0);
    this.head.add(this.jaw);

    for (const z of [1, -1]) {
      if (breed.volcanic) {
        // ram horns that sweep back, down and forward past the jaw, over two short upper ones
        this.head.add(horn([[0.0, 0.22, 0.24 * z], [-0.6, 0.5, 0.6 * z], [-1.0, 0.05, 0.92 * z], [-0.6, -0.45, 0.95 * z], [0.1, -0.52, 0.82 * z], [0.55, -0.3, 0.74 * z]], 0.17, bone));
        this.head.add(horn([[-0.15, 0.26, 0.12 * z], [-0.55, 0.62, 0.18 * z], [-0.8, 1.1, 0.2 * z]], 0.1, bone));
        if (z > 0) this.head.add(horn([[1.3, 0.1, 0], [1.36, 0.32, 0], [1.56, 0.56, 0]], 0.1, bone));
      }
      const broken = z < 0 ? 0.62 : 1; // one great horn has snapped short
      const great = [[0.02, 0.27, 0.2], [-0.42, 0.52, 0.36], [-1.05, 0.68, 0.46], [-1.75, 0.55, 0.4], [-2.2, 0.3, 0.3]].map((p) => [0.02 + (p[0] - 0.02) * broken, 0.27 + (p[1] - 0.27) * broken, p[2] * z]);
      if (!breed.volcanic) this.head.add(horn(great, 0.115, bone, broken < 1 ? (t) => (1 - t * 0.5) * (1 + 0.1 * Math.sin(t * 60)) * (t > 0.97 ? 0.3 : 1) : undefined));
      // crown and cheek spines fanning back round the skull
      for (let i = 0; i < 6 && !breed.volcanic; i++) {
        const an = 0.75 - i * 0.36, len = 0.95 - i * 0.09;
        const y = Math.sin(an), w = Math.cos(an) * z;
        this.head.add(horn([[-0.12, y * 0.25, w * 0.3], [-0.12 - len * 0.45, y * 0.42, w * 0.5], [-0.12 - len, y * 0.5 - 0.02, w * 0.6]], 0.062 - i * 0.004, bone));
      }
      for (let i = 0; i < 4; i++) // brow
        this.head.add(horn([[0.55 - i * 0.13, 0.26 + i * 0.015, 0.2 * z], [0.43 - i * 0.14, 0.38 + i * 0.02, 0.24 * z], [0.26 - i * 0.15, 0.43 + i * 0.03, 0.27 * z]], 0.036, bone));
      for (let i = 0; i < 4; i++) // chin and jawline
        this.jaw.add(horn([[0.1 + i * 0.3, -0.08, (0.21 - i * 0.035) * z], [-0.04 + i * 0.3, -0.21, (0.25 - i * 0.035) * z], [-0.2 + i * 0.3, -0.29, (0.26 - i * 0.035) * z]], 0.034, bone));
      for (let i = 0; i < 9; i++) {
        const x = 0.62 + i * 0.115, big = i === 7 || i === 4 ? 1.6 : 0.8 + (i % 3) * 0.2;
        const w = table([[0.6, 0.23], [1.25, 0.155], [1.6, 0.115]], x)[1] * z;
        this.head.add(horn([[x, -0.07, w], [x + 0.015, -0.07 - 0.08 * big, w * 1.03], [x - 0.012, -0.07 - 0.15 * big, w * 0.98]], 0.025, tooth));
        const lx = 0.42 + i * 0.112;
        this.jaw.add(horn([[lx, 0.02, w * 0.84], [lx + 0.012, 0.09, w * 0.88], [lx - 0.01, 0.06 + 0.09 * big, w * 0.84]], 0.021, tooth));
      }
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshBasicMaterial({ color: breed.eye, fog: false }));
      eye.position.set(0.46, 0.165, 0.235 * z);
      const halo = glowSprite(0.5, 0.85, breed.halo);
      halo.position.set(0.47, 0.17, 0.31 * z);
      this.head.add(eye, halo);
    }
    this.throat = glowSprite(1, 0, breed.halo);
    this.throat.position.set(0.95, -0.17, 0);
    this.head.add(this.throat);
    this.mouth.position.set(1.5, -0.2, 0);
    this.head.add(this.mouth);
    this.add(this.head);

    // wings
    const shaft = new THREE.LatheGeometry(
      [[0.5, 0], [1, 0.03], [1.05, 0.09], [0.74, 0.22], [0.64, 0.5], [0.62, 0.78], [0.84, 0.92], [0.8, 0.98], [0.4, 1.02]].map(([x, y]) => new THREE.Vector2(x, y)), 10,
    );
    const su = shaft.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < su.count; i++) su.setXY(i, su.getX(i) * 2, su.getY(i) * 3.5);
    for (const side of [1, -1]) {
      const cells = FINGERS - 1;
      const geo = new THREE.BufferGeometry();
      const wu = new Float32Array(cells * (U + 1) * (V + 1) * 2);
      const wi: number[] = [];
      for (let f = 0; f < cells; f++)
        for (let u = 0; u <= U; u++)
          for (let v = 0; v <= V; v++) {
            const k = f * (U + 1) * (V + 1) + u * (V + 1) + v;
            wu[k * 2] = (f + 0.004 + (v / V) * 0.992) / cells;
            wu[k * 2 + 1] = 1 - u / U;
            if (u < U && v < V) wi.push(k, k + 1, k + V + 1, k + 1, k + V + 2, k + V + 1);
          }
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(cells * (U + 1) * (V + 1) * 3), 3));
      geo.setAttribute("uv", new THREE.BufferAttribute(wu, 2));
      geo.setIndex(wi);
      const skinMap = wingSkin(side > 0 ? 11 : 34, breed);
      const membrane = frost(new THREE.MeshStandardMaterial({
        map: skinMap, bumpMap: skinMap, bumpScale: 5, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7, metalness: 0,
        emissive: breed.skin.emissive, emissiveMap: skinMap, emissiveIntensity: breed.skin.light, // light through thin skin, or magma in the veins
      }), 0.14);
      this.add(new THREE.Mesh(geo, membrane));
      const bones = Array.from({ length: 2 + cells * 3 }, () => {
        const m = new THREE.Mesh(shaft, limb);
        this.add(m);
        return m;
      });
      const claw = horn([[0, 0, 0], [0.42, 0.16, 0.05 * side], [0.78, -0.08, 0.08 * side]], 0.11, bone);
      this.add(claw);
      this.wings.push({ side, geo, bones, claw });

      // legs, tucked for flight: thigh, shin, foot
      const muscle = (t: number) => 0.3 + 0.95 * bump(t, 0.18, 0.2) + 0.28 * bump(t, 0.55, 0.13) + 0.12 * bump(t, 0.95, 0.12);
      for (const s of [0.33, 0.52]) {
        const g = new THREE.Group();
        const k = s < 0.4 ? 0.8 : 1.1;
        g.add(horn([[0.15, 0.2, 0], [-0.25 * k, -0.42 * k, 0.14 * side], [-0.95 * k, -0.36 * k, 0.18 * side], [-1.45 * k, -0.68 * k, 0.15 * side]], 0.25 * k, limb, muscle));
        for (const t of [-0.12, 0, 0.12]) {
          g.add(horn([[-1.38 * k, -0.62 * k, 0.15 * side + t * 0.5], [-1.6 * k, -0.72 * k, 0.15 * side + t * 1.8], [-1.74 * k, -0.8 * k, 0.15 * side + t * 2.3]], 0.062, limb, (q) => 1 - q * 0.35 + 0.2 * Math.sin(q * 9)));
          g.add(horn([[-1.7 * k, -0.77 * k, 0.15 * side + t * 2.2], [-1.86 * k, -0.84 * k, 0.15 * side + t * 2.4], [-1.92 * k, -1.03 * k, 0.15 * side + t * 2.4]], 0.05, bone));
        }
        this.legs.push({ g, s, side });
        this.add(g);
      }
    }

    // tail blade
    const shape = new THREE.Shape();
    shape.moveTo(0.35, 0);
    shape.quadraticCurveTo(-0.1, 0.42, -0.95, 0);
    shape.quadraticCurveTo(-0.1, -0.42, 0.35, 0);
    this.fin = new THREE.Mesh(new THREE.ShapeGeometry(shape, 8), frost(new THREE.MeshStandardMaterial({ color: breed.bone, roughness: 0.6, side: THREE.DoubleSide }), 0.3));
    this.add(this.fin);
    this.group.traverse((o) => { o.frustumCulled = false; });
  }

  private add(o: THREE.Object3D) { this.group.add(o); }

  private setBone(m: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3, r: number) {
    this.c.subVectors(to, from);
    const len = this.c.length() || 0.001;
    m.position.copy(from);
    m.quaternion.setFromUnitVectors(this.up, this.c.divideScalar(len));
    m.scale.set(r, len, r);
  }

  private ring(s: number) { return Math.min(RINGS - 1, Math.round(s * (RINGS - 1))); }

  /** Sets a, b, c to the forward, sideways and upward axes of the spine at ring i. */
  private axes(i: number) {
    const { P, a, b, c } = this;
    a.subVectors(P[Math.max(0, i - 1)], P[Math.min(RINGS - 1, i + 1)]).normalize();
    b.crossVectors(a, this.up).normalize();
    c.crossVectors(b, a);
  }

  /** t: seconds, roar: 0–1 opens the jaw and lifts the neck. */
  update(t: number, roar: number) {
    const beat = t * 2.1;
    const flap = Math.sin(beat);
    const { P, a, b, c, d } = this;

    // spine
    for (let i = 0; i < RINGS; i++) {
      const s = i / (RINGS - 1);
      const behind = smooth(0.36, 1, s);
      const front = 1 - smooth(0.0, 0.32, s);
      P[i].set(
        6.2 - s * 15 - front * front * 0.55,
        front * (1.15 + roar * 0.35) * Math.sin(front * 2.1) + behind * Math.sin(t * 1.5 - s * 8) * 0.85 - behind * 0.5 - flap * 0.16 * (1 - behind),
        behind * behind * Math.sin(t * 0.95 - s * 6.5) * 1.5 + front * Math.sin(t * 0.7) * 0.28,
      );
    }
    const pos = this.bodyGeo.attributes.position as THREE.BufferAttribute;
    const breath = 1 + Math.sin(t * 1.3) * 0.012;
    for (let i = 0; i < RINGS; i++) {
      this.axes(i);
      const s = i / (RINGS - 1);
      const r = radius(s) * (s > 0.25 && s < 0.5 ? breath : 1) * this.breed.girth;
      for (let j = 0; j <= SIDES; j++) {
        const k = i * (SIDES + 1) + j;
        const an = (j / SIDES) * Math.PI * 2 - Math.PI / 2;
        const ca = Math.cos(an) * r * 0.84 * this.form[k];
        const sa = Math.sin(an) * r * 1.05 * this.form[k];
        pos.setXYZ(k, P[i].x + b.x * ca + c.x * sa, P[i].y + b.y * ca + c.y * sa, P[i].z + b.z * ca + c.z * sa);
      }
    }
    pos.needsUpdate = true;
    this.bodyGeo.computeVertexNormals();
    // close the lighting seam where each ring meets itself
    const nor = this.bodyGeo.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < RINGS; i++) {
      const k = i * (SIDES + 1);
      a.fromBufferAttribute(nor, k).add(b.fromBufferAttribute(nor, k + SIDES)).normalize();
      nor.setXYZ(k, a.x, a.y, a.z);
      nor.setXYZ(k + SIDES, a.x, a.y, a.z);
    }

    this.hide.emissiveIntensity = this.breed.glow + Math.sin(t * 1.3) * 0.25 + roar * 3;
    this.throat.material.opacity = 0.25 + roar * 0.75;
    this.throat.scale.setScalar(0.45 + roar * 1.1);

    // spikes lean back along the spine
    this.spikeAt.forEach(({ s, row, size }, k) => {
      const i = this.ring(s);
      this.axes(i);
      const r = radius(s) * this.breed.girth;
      const h = (0.42 + r * 1.05) * size;
      const y = d.copy(c).addScaledVector(b, row * 1.15).normalize();
      const at = P[i].clone().addScaledVector(y, r * (row ? 0.93 : 1.08));
      y.addScaledVector(a, -0.6).normalize();
      const side = b.crossVectors(a, y).normalize();
      const fwd = c.crossVectors(y, side);
      this.m4.makeBasis(fwd.multiplyScalar(h), y.multiplyScalar(h), side.multiplyScalar(h)).setPosition(at);
      this.spikes.setMatrixAt(k, this.m4);
    });
    this.spikes.instanceMatrix.needsUpdate = true;

    // head follows the end of the neck, held level
    a.subVectors(P[0], P[this.ring(0.056)]).normalize();
    this.head.position.copy(P[0]).addScaledVector(a, 0.2);
    this.head.rotation.set(0, Math.sin(t * 0.7 + 0.5) * 0.16, Math.atan2(a.y, a.x) * 0.45 - 0.2 + roar * 0.2);
    this.jaw.rotation.z = -0.13 - roar * 0.5 - Math.max(0, Math.sin(t * 0.8)) * 0.06;

    // wings
    const root = P[this.ring(0.31)];
    const hip = P[this.ring(0.53)];
    const lift = 0.3 + flap * 0.62;
    const tipLift = 0.12 + Math.sin(beat - 0.95) * 0.72; // the outer wing lags the shoulder
    const fold = 0.12 * Math.max(0, Math.cos(beat));
    for (const w of this.wings) {
      const z = w.side;
      const sh = new THREE.Vector3(root.x, root.y + 0.35, root.z + 0.4 * z);
      const el = sh.clone().add(new THREE.Vector3(-0.75, Math.sin(lift) * 2.5, Math.cos(lift) * 2.5 * z));
      const wr = el.clone().add(new THREE.Vector3(1.35, Math.sin(lift * 0.7 + tipLift * 0.3) * 2.6, Math.cos(lift * 0.7 + tipLift * 0.3) * 2.6 * z));
      const inner = new THREE.Vector3(hip.x, hip.y + 0.2, hip.z + 0.25 * z);
      // finger directions sweep from the leading edge back towards the body
      const sweep = [0.22 + fold, 0.72 + fold, 1.2 + fold, 1.72];
      const len = [6.4, 6.3, 5.4, 4.3];
      const finger = (f: number, u: number, out: THREE.Vector3) => {
        if (f === FINGERS - 1) return out.lerpVectors(sh, inner, u); // edge along the flank
        const e = tipLift - 0.1 * f - u * 0.4;
        const L = len[f] * u;
        const back = Math.sin(sweep[f]), outw = Math.cos(sweep[f]);
        return out.set(wr.x - back * L, wr.y + Math.sin(e) * L * (0.45 + outw * 0.55), wr.z + z * outw * Math.cos(e) * L);
      };
      const wp = w.geo.attributes.position as THREE.BufferAttribute;
      for (let f = 0; f < FINGERS - 1; f++)
        for (let u = 0; u <= U; u++)
          for (let v = 0; v <= V; v++) {
            const vv = v / V;
            const sag = Math.sin(Math.PI * vv);
            const uu = (u / U) * (1 - 0.17 * sag); // scalloped trailing edge
            finger(f, uu, a);
            finger(f + 1, uu, b);
            if (f === FINGERS - 2) {
              // last panel runs wrist, elbow, shoulder so the skin follows the arm
              c.lerpVectors(el, inner, uu * 0.92);
              if (vv < 0.5) a.lerp(c, vv * 2);
              else a.copy(c).lerp(b, (vv - 0.5) * 2);
            } else a.lerp(b, vv);
            // loose skin: billow, creases, and a shiver at the torn edge
            const q = u / U;
            a.y += sag * q * (-0.28 - flap * 0.3 + 0.07 * Math.sin(vv * 19 + f * 2)) + q * q * sag * 0.09 * Math.sin(t * 9 + vv * 14 + f * 3);
            wp.setXYZ(f * (U + 1) * (V + 1) + u * (V + 1) + v, a.x, a.y, a.z);
          }
      wp.needsUpdate = true;
      w.geo.computeVertexNormals();

      this.setBone(w.bones[0], sh, el, 0.27);
      this.setBone(w.bones[1], el, wr, 0.18);
      w.claw.position.copy(wr);
      for (let f = 0; f < FINGERS - 1; f++)
        for (let k = 0; k < 3; k++) {
          finger(f, k / 3, a);
          finger(f, (k + 1) / 3, b);
          this.setBone(w.bones[2 + f * 3 + k], a, b, 0.095 - k * 0.026);
        }
    }

    for (const { g, s, side } of this.legs) {
      const p = P[this.ring(s)];
      g.position.set(p.x, p.y - radius(s) * 0.4, p.z + radius(s) * 0.62 * side);
      g.rotation.z = Math.sin(t * 1.2 + s * 5) * 0.07;
    }
    const tip = P[RINGS - 1];
    a.subVectors(P[RINGS - 10], tip);
    this.fin.position.copy(tip);
    this.fin.rotation.set(Math.PI / 2, 0, -Math.atan2(a.z, a.x));
  }
}

/** Fire breath: additive points launched from the mouth. */
export class Fire {
  points: THREE.Points;
  private n = 900;
  private pos = new Float32Array(this.n * 3);
  private vel = new Float32Array(this.n * 3);
  private life = new Float32Array(this.n).fill(1);
  private seed = new Float32Array(this.n);
  private next = 0;
  private range = new Float32Array(this.n).fill(Infinity);
  private mat: THREE.ShaderMaterial;

  constructor(colours: Breed["fire"] = RIME.fire) {
    for (let i = 0; i < this.n; i++) this.seed[i] = Math.random();
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute("life", new THREE.BufferAttribute(this.life, 1));
    g.setAttribute("seed", new THREE.BufferAttribute(this.seed, 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { px: { value: 1 } },
      vertexShader: `attribute float life; attribute float seed; varying float l; varying float s; uniform float px;
        void main(){ l=life; s=seed; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m;
        gl_PointSize=life>=1.?0.:px*(0.35+life*2.6)*(0.6+seed*.8)/-m.z; }`,
      fragmentShader: `varying float l; varying float s;
        void main(){ vec2 p=gl_PointCoord-.5; float d=length(p); float a=smoothstep(.5,.0,d);
        vec3 c=mix(${colours[0]},${colours[1]},smoothstep(0.,.35,l)); c=mix(c,${colours[2]},smoothstep(.35,.95,l));
        gl_FragColor=vec4(c,a*a*(1.-l)*.3); }`,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
  }

  setScale(px: number) { this.mat.uniforms.px.value = px; }

  /** `reach`: how far the stream gets before it splashes against something. */
  update(dt: number, strength: number, from: THREE.Vector3, dir: THREE.Vector3, scale: number, reach = Infinity) {
    const spawn = strength > 0.02 ? Math.min(40, Math.ceil(strength * 720 * dt)) : 0;
    for (let k = 0; k < spawn; k++) {
      const i = this.next;
      this.next = (this.next + 1) % this.n;
      const v = (9 + Math.random() * 7) * scale;
      const spread = 1.5 * scale;
      this.life[i] = 0;
      this.range[i] = reach;
      for (let d = 0; d < 3; d++) {
        const f = d === 0 ? from.x : d === 1 ? from.y : from.z;
        const u = d === 0 ? dir.x : d === 1 ? dir.y : dir.z;
        this.vel[i * 3 + d] = u * v + (Math.random() - 0.5) * spread;
        this.pos[i * 3 + d] = f + u * v * dt * Math.random();
      }
    }
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] >= 1) continue;
      this.life[i] = Math.min(1, this.life[i] + dt * (0.75 + this.seed[i] * 0.6));
      for (let d = 0; d < 3; d++) {
        this.vel[i * 3 + d] *= 1 - dt * 1.1;
        this.pos[i * 3 + d] += this.vel[i * 3 + d] * dt;
      }
      this.vel[i * 3 + 1] += dt * 1.6 * scale;
      this.range[i] -= Math.hypot(this.vel[i * 3], this.vel[i * 3 + 1], this.vel[i * 3 + 2]) * dt;
      if (this.range[i] < 0) { // hit: burst outwards in every direction
        this.range[i] = Infinity;
        const a = Math.random() * 6.283, up = Math.random() * 2 - 1, v = (3 + Math.random() * 6) * scale, w = Math.sqrt(1 - up * up);
        this.vel[i * 3] = this.vel[i * 3] * 0.12 + Math.cos(a) * w * v;
        this.vel[i * 3 + 1] = up * v;
        this.vel[i * 3 + 2] = Math.sin(a) * w * v;
      }
    }
    const g = this.points.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.life.needsUpdate = true;
  }
}
