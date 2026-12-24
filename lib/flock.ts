import * as THREE from "three";

/**
 * A flock of far-off dragons, drawn in a single call: one simple body shared by
 * all of them, with the wingbeat done on the graphics card.
 * Local axes match the big dragons: +x forward, +y up.
 */

type Bird = { size: number; at: [number, number, number]; sweep: [number, number]; pace: number; phase: number; tint: number };

// size, centre of the circle, its width and depth, speed (sign = direction), start, colour
const birds: Bird[] = [
  { size: 0.62, at: [-7, 8.5, -26], sweep: [13, 6], pace: 0.11, phase: 0.4, tint: 0x8fb4cc },
  { size: 0.55, at: [8, 6.5, -30], sweep: [14, 7], pace: -0.1, phase: 2.2, tint: 0xb06a48 },
  { size: 0.5, at: [2, 11, -34], sweep: [17, 6], pace: 0.085, phase: 4.1, tint: 0x8d86b8 },
  { size: 0.44, at: [-10, 5.5, -38], sweep: [12, 5], pace: -0.12, phase: 5.2, tint: 0xa9b2b8 },
  { size: 0.42, at: [13, 12, -40], sweep: [13, 6], pace: 0.1, phase: 1.3, tint: 0x6fa39a },
  { size: 0.4, at: [-3, 13.5, -44], sweep: [20, 5], pace: -0.075, phase: 3.3, tint: 0x9aa7b5 },
  { size: 0.36, at: [5, 8, -46], sweep: [22, 5], pace: 0.07, phase: 0.1, tint: 0xa87b5e },
  { size: 0.34, at: [-15, 11, -47], sweep: [11, 4], pace: 0.12, phase: 2.9, tint: 0x8fa3c0 },
  { size: 0.32, at: [16, 7, -48], sweep: [10, 4], pace: -0.12, phase: 4.8, tint: 0x9a9fa6 },
];

function shape() {
  const pos: number[] = [], span: number[] = [], idx: number[] = [];
  const put = (x: number, y: number, z: number, w = 0) => { pos.push(x, y, z); span.push(w); return pos.length / 3 - 1; };

  // body: neck raised, deep chest, long whip of a tail
  const rings = 30, sides = 8;
  for (let i = 0; i <= rings; i++) {
    const s = i / rings, front = Math.max(0, 1 - s / 0.32);
    const r = s < 0.36 ? 0.13 + 0.3 * Math.pow(s / 0.36, 1.6) : 0.43 * Math.pow(1 - (s - 0.36) / 0.64, 1.35) + 0.012;
    const y = 0.75 * Math.sin(front * 1.9) - 0.25 * Math.pow(Math.max(0, s - 0.5), 2) + 0.12 * Math.sin(s * 9);
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      put(3.1 - s * 7.4, y + Math.sin(a) * r * 1.1, Math.cos(a) * r * 0.85);
      if (i < rings) {
        const k = i * sides + j, n = i * sides + ((j + 1) % sides);
        idx.push(k, n, k + sides, n, n + sides, k + sides);
      }
    }
  }
  const spike = (a: number[], b: number[], c: number[], d: number[]) => {
    const [p, q, r, t] = [a, b, c, d].map((v) => put(v[0], v[1], v[2]));
    idx.push(p, q, t, q, r, t, r, p, t);
  };
  const hy = 0.72;
  spike([3.0, hy + 0.17, 0.17], [3.0, hy + 0.17, -0.17], [3.0, hy - 0.14, 0], [4.0, hy - 0.16, 0]); // muzzle
  for (const z of [1, -1]) spike([3.15, hy + 0.12, 0.05 * z], [3.0, hy + 0.12, 0.16 * z], [3.05, hy, 0.12 * z], [2.3, hy + 0.5, 0.3 * z]); // horns
  for (let i = 0; i < 9; i++) { // back spines
    const x = 1.6 - i * 0.46, y = 0.42 - i * 0.03;
    spike([x + 0.13, y - 0.14, 0.03], [x + 0.13, y - 0.14, -0.03], [x - 0.13, y - 0.14, 0], [x - 0.2, y + 0.24, 0]);
  }
  spike([-4.1, -0.1, 0.02], [-4.1, -0.1, -0.02], [-4.3, -0.1, 0.32], [-4.9, -0.1, 0]); // tail blade
  spike([-4.1, -0.1, 0.02], [-4.1, -0.1, -0.02], [-4.3, -0.1, -0.32], [-4.9, -0.1, 0]);

  // wings: an arm out to the wrist, then fingers with skin scalloped between them
  for (const z of [1, -1]) {
    const shoulder = [0.95, 0.25, 0.25], wrist = [1.55, 0.25, 2.1];
    const tips = [[0.7, 0.25, 5.2], [-0.75, 0.25, 4.5], [-1.6, 0.25, 3.2], [-1.75, 0.25, 1.8], [-1.35, 0.15, 0.2]];
    const at = (p: number[]) => put(p[0], p[1], p[2] * z, p[2] / 5.2);
    const mix = (p: number[], q: number[], t: number) => p.map((v, k) => v + (q[k] - v) * t);
    const face = (a: number[], b: number[], c: number[]) => idx.push(at(a), at(b), at(c));
    for (let f = 0; f < 4; f++) {
      const hub = f === 3 ? mix(wrist, shoulder, 0.55) : wrist;
      const dip = mix(mix(tips[f], tips[f + 1], 0.5), hub, 0.2);
      for (const [p, q] of [[tips[f], dip], [dip, tips[f + 1]]]) {
        const a = mix(hub, p, 0.5), b = mix(hub, q, 0.5);
        face(hub, a, b); face(a, p, b); face(b, p, q);
      }
    }
    face(wrist, tips[3], mix(wrist, shoulder, 0.55));
    face(mix(wrist, shoulder, 0.55), tips[4], shoulder);
    // the arm and leading finger, as a thin wedge so the front edge has weight
    const thick = (a: number[], b: number[], w: number) => {
      const up = (p: number[], d: number, y: number) => [p[0] + d, p[1] + y, p[2]];
      face(up(a, w, 0), up(b, w * 0.5, 0), up(a, -w, w)); face(up(b, w * 0.5, 0), up(b, -w * 0.5, w * 0.5), up(a, -w, w));
    };
    thick(shoulder, wrist, 0.12);
    thick(wrist, tips[0], 0.08);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("span", new THREE.Float32BufferAttribute(span, 1));
  g.setIndex(idx);
  return g;
}

export class Flock {
  mesh: THREE.InstancedMesh;
  private uniforms = { time: { value: 0 }, bolt: { value: 0 } };
  private o = new THREE.Object3D();

  constructor() {
    const g = shape();
    g.setAttribute("tint", new THREE.InstancedBufferAttribute(new Float32Array(birds.flatMap((b) => new THREE.Color(b.tint).toArray())), 3));
    g.setAttribute("beat", new THREE.InstancedBufferAttribute(new Float32Array(birds.flatMap((b) => [b.phase * 3, 2.1 + (0.62 - b.size) * 3])), 2));
    this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      uniforms: this.uniforms, side: THREE.DoubleSide,
      vertexShader: `attribute float span; attribute vec3 tint; attribute vec2 beat; uniform float time;
        varying vec3 vW,vT; varying float vS,vD;
        void main(){ vec3 p=position; float t=time*beat.y+beat.x;
          float glide=.45+.55*smoothstep(-.3,.5,sin(time*.35+beat.x)); // beats for a while, then glides
          p.y+=span*2.1*sin(t-span*1.1)*glide+span*.55; p.z*=1.-.16*span*abs(sin(t-span))*glide;
          p.y-=(1.-step(.001,span))*sin(t)*.1*glide; p.z+=step(span,.001)*sin(time*1.3+p.x*.9+beat.x)*.05*max(0.,1.-p.x)*max(0.,1.-p.x)*.3;
          vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vW=w.xyz; vT=tint; vS=span; vec4 v=viewMatrix*w; vD=-v.z; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `precision highp float; uniform float bolt; varying vec3 vW,vT; varying float vS,vD;
        void main(){ vec3 N=normalize(cross(dFdx(vW),dFdy(vW))), V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N;
          float moon=max(dot(N,normalize(vec3(.45,.8,-.2))),0.), key=max(dot(N,normalize(vec3(-.4,.3,.8))),0.);
          vec3 c=vT*(.2+moon*.75+key*.5)*(1.-.25*step(.01,vS)); c+=vec3(.55,.7,.85)*pow(1.-max(dot(N,V),0.),3.)*.22;
          c+=vec3(.5,.65,.85)*bolt*.35;
          c=mix(c,vec3(.17,.225,.29),smoothstep(34.,105.,vD)); gl_FragColor=vec4(pow(c,vec3(.8)),1.); }`,
    }), birds.length);
    this.mesh.frustumCulled = false;
  }

  /** `width`: how far the circles stretch sideways, so narrow screens keep them in view. */
  update(time: number, bolt: number, width: number) {
    this.uniforms.time.value = time;
    this.uniforms.bolt.value = bolt;
    birds.forEach((b, i) => {
      const a = time * b.pace + b.phase, o = this.o;
      const vx = -Math.sin(a) * b.sweep[0] * width * b.pace, vz = Math.cos(a) * b.sweep[1] * b.pace;
      o.position.set((b.at[0] + Math.cos(a) * b.sweep[0]) * width, b.at[1] + Math.sin(a * 2.3 + b.phase) * 0.9, b.at[2] + Math.sin(a) * b.sweep[1]);
      o.rotation.set(-0.4 * Math.sign(b.pace), Math.atan2(-vz, vx), Math.cos(a * 2.3 + b.phase) * 0.12, "YXZ"); // leans into the turn
      o.scale.setScalar(b.size * 1.45 * (0.75 + 0.25 * width));
      o.updateMatrix();
      this.mesh.setMatrixAt(i, o.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
