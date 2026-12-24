"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { CINDRATH, Dragon, Fire } from "@/lib/dragon";
import { Flock } from "@/lib/flock";

/** Anything on the page can ask the dragon for fire. */
export const breatheFire = () => window.dispatchEvent(new Event("dracarys"));

const skyFragment = `
precision highp float;
uniform vec2 res; uniform float time; uniform float scroll; uniform float heat;
uniform float bolt; uniform float boltX; uniform float seed;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
float ridge(float x,float k,float o){ return fbm(vec2(x*k+o,o))*.6+abs(n(vec2(x*k*2.3+o,3.))-.5)*.35; }
float path(float y){ return boltX+(fbm(vec2(y*3.,seed))-.47)*.6+(n(vec2(y*21.,seed+9.))-.5)*.06+(n(vec2(y*75.,seed+5.))-.5)*.016; }
float streak(float d){ return exp(-d*620.)+exp(-d*70.)*.3; }
void main(){
  vec2 uv=gl_FragCoord.xy/res; float asp=res.x/res.y; vec2 p=vec2(uv.x*asp,uv.y+scroll*.35);
  vec3 cold=vec3(.075,.105,.145), slate=vec3(.21,.27,.335), ice=vec3(.16,.52,.86);
  float drift=time*.012;
  float a=fbm(p*vec2(1.5,2.6)+vec2(drift,0.));
  float b=fbm(p*vec2(2.6,4.6)+a*1.5+vec2(-drift*1.7,time*.006));
  float cloud=smoothstep(.28,.85,b);
  vec3 col=mix(cold,slate,cloud*(.45+.55*uv.y));
  // break in the cloud behind the dragon
  vec2 m=vec2((uv.x-.74)*asp,uv.y-.68+scroll*.25); float glow=exp(-dot(m,m)*3.6);
  col+=vec3(.36,.43,.5)*glow*(.35+.65*cloud)*.75;
  // cold light on the horizon
  float hor=exp(-max(uv.y-.05,0.)*5.2);
  col+=ice*hor*(.13+.3*heat)*(.35+cloud);
  col+=ice*heat*glow*.2;
  // lightning: the clouds light up around the bolt, then the bolt and one fork
  if(bolt>.001){
    float x=uv.x*asp, d=abs(x-path(uv.y));
    col+=vec3(.42,.56,.78)*bolt*(.12+.88*cloud)*(exp(-d*2.6)*.75+.12);
    float fy=.66-uv.y, fork=path(.66)+fy*.62+(n(vec2(uv.y*34.,seed+2.))-.5)*.07;
    float s=streak(d)+streak(abs(x-fork))*.55*step(0.,fy)*smoothstep(.3,.05,fy);
    col+=vec3(.78,.9,1.)*s*bolt*bolt*smoothstep(1.02,.8,uv.y);
  }
  // two ranges of mountains
  float r1=.05+ridge(uv.x*asp,1.6,4.)*.2-scroll*.06, r2=-.01+ridge(uv.x*asp,2.4,11.)*.19-scroll*.1;
  vec3 far=mix(vec3(.085,.105,.135),ice*.3,.18+.2*heat);
  col=mix(col,far,smoothstep(.004,-.004,uv.y-r1)*.85);
  col=mix(col,vec3(.03,.04,.052),smoothstep(.003,-.003,uv.y-r2));
  col+=(h(gl_FragCoord.xy+fract(time))-.5)*.014;
  gl_FragColor=vec4(col,1.);
}`;

/** Where the dragon is at each point of the page: x, y, z, yaw, pitch, roll. */
const flight: [number, number[]][] = [
  [0.0, [3.6, 1.5, -3, -2.5, 0.1, 0.12]],
  [0.12, [2.4, 3.0, -8, -2.75, 0.18, 0.3]],
  [0.3, [-9.5, 4.6, -24, -2.9, 0.05, 0.1]],
  [0.5, [10, 5.2, -30, -0.35, 0.0, -0.2]],
  [0.72, [9, 4.6, -22, -2.4, 0.1, 0.25]],
  [1.0, [9.5, 6.2, -20, -2.35, 0.02, 0.1]],
];
const pose = (p: number) => {
  let i = 0;
  while (i < flight.length - 2 && p > flight[i + 1][0]) i++;
  const [a, A] = flight[i], [b, B] = flight[i + 1];
  let t = Math.min(1, Math.max(0, (p - a) / (b - a)));
  t = t * t * (3 - 2 * t);
  return A.map((v, k) => v + (B[k] - v) * t);
};

/** The part of the flight path that each page scrolls through. */
const stretch: Record<string, [number, number]> = { "/": [0, 0.3], "/work": [0.3, 0.72], "/stack": [0.72, 0.9], "/contact": [1, 1] };

/** One round of the fight, in seconds: each breathes in turn, then both at once. */
const ROUND = 13;
const during = (t: number, a: number, b: number) => (t > a && t < b ? 1 : 0);
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Shortest way round from one heading to another. */
const turn = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

export default function DragonSky() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    } catch {
      return; // the CSS sky behind the canvas stays visible
    }
    renderer.autoClear = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    const skyScene = new THREE.Scene();
    const skyCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const sky = new THREE.ShaderMaterial({
      uniforms: { res: { value: new THREE.Vector2() }, time: { value: 0 }, scroll: { value: 0 }, heat: { value: 0 }, bolt: { value: 0 }, boltX: { value: 0 }, seed: { value: 0 } },
      vertexShader: "void main(){ gl_Position=vec4(position.xy,0.,1.); }",
      fragmentShader: skyFragment, depthTest: false, depthWrite: false, toneMapped: false,
    });
    skyScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sky));

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x2c3843, 14, 52);
    const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    cam.position.set(0, 0, 13);
    scene.add(new THREE.HemisphereLight(0xc3cdd6, 0x27323c, 1.1));
    const moon = new THREE.DirectionalLight(0xf0f5fa, 3.4);
    moon.position.set(5, 9, -5);
    const key = new THREE.DirectionalLight(0xccd6de, 1.5);
    key.position.set(-6, 4, 9);
    const under = new THREE.DirectionalLight(0x86a9c2, 0.7);
    under.position.set(-3, -7, 2);
    const flame = new THREE.PointLight(0x55b8ff, 0, 26, 1.4);
    const flash = new THREE.DirectionalLight(0xd4e8ff, 0);
    scene.add(moon, key, under, flame, flash);

    const dragon = new Dragon();
    dragon.group.rotation.order = "YXZ";
    scene.add(dragon.group);
    const fire = new Fire();
    scene.add(fire.points);
    // Cindrath only appears on the first screen, where the two fight
    const rival = new Dragon(CINDRATH);
    rival.group.rotation.order = "YXZ";
    const magma = new Fire(CINDRATH.fire);
    const blaze = new THREE.PointLight(0xff7a2a, 0, 26, 1.4);
    scene.add(rival.group, magma.points, blaze);
    const flock = new Flock();
    scene.add(flock.mesh);

    let w = 0, h = 0, narrow = false;
    const resize = () => {
      w = innerWidth; h = innerHeight; narrow = w < 768;
      const dpr = Math.min(devicePixelRatio, narrow ? 1.25 : 1.5);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(sky.uniforms.res.value);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      fire.setScale(h * dpr * 0.62);
      magma.setScale(h * dpr * 0.62);
      if (still) draw(0);
    };

    let progress = 0, px = 0, py = 0, mx = 0, my = 0, roar = 0, roarUntil = 0, time = 0;
    let struck = -9, nextStrike = 5;
    const from = new THREE.Vector3(), dir = new THREE.Vector3(), quat = new THREE.Quaternion();
    const from2 = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();
    let fight = -1, rage = 0, clock = 0;
    /** 1 on the main page's first screen, 0 once it has scrolled away and on other pages. */
    const readFight = () => location.pathname === "/" ? 1 - smoothstep(0.3, 1, scrollY / innerHeight) : 0;
    const readScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const [a, b] = stretch[location.pathname] ?? stretch["/"];
      return a + (b - a) * (max > 0 ? Math.min(1, scrollY / max) : 0);
    };

    // One strike: a quick swell and a single dimmer echo, never a strobe.
    const strike = () => {
      struck = time;
      nextStrike = time + 7 + Math.random() * 9;
      const at = 0.12 + Math.random() * 0.8;
      sky.uniforms.boltX.value = at * cam.aspect;
      sky.uniforms.seed.value = Math.random() * 90;
      flash.position.set((at - 0.5) * 22, 8, -7);
    };
    const brightness = () => {
      const k = time - struck;
      const echo = k - 0.42;
      return Math.min(1, k * 16) * Math.exp(-k * 5.5) * 1.15 + (echo > 0 ? Math.min(1, echo * 12) * Math.exp(-echo * 4.5) * 0.5 : 0);
    };

    const draw = (dt: number) => {
      time += dt;
      if (!still && time > nextStrike) strike();
      const bolt = still ? 0 : brightness();
      sky.uniforms.bolt.value = bolt;
      flash.intensity = bolt * 7;
      flock.update(time, bolt, Math.min(1.15, Math.max(0.34, cam.aspect / 1.55)));
      const target = readScroll();
      progress += (target - progress) * (still ? 1 : 1 - Math.exp(-dt * 3.5));
      mx += (px - mx) * Math.min(1, dt * 2);
      my += (py - my) * Math.min(1, dt * 2);
      fight = fight < 0 || still ? readFight() : fight + (readFight() - fight) * (1 - Math.exp(-dt * 4));
      const fighting = fight > 0.02;
      if (fighting) clock += dt;
      const beat = clock % ROUND, both = time < roarUntil ? 1 : during(beat, 9, 11.2);
      const iceFires = Math.max(both, during(beat, 5.4, 7)), magmaFires = Math.max(both, during(beat, 1.8, 3.4));
      roar += ((time < roarUntil || (fighting && iceFires) ? 1 : 0) - roar) * Math.min(1, dt * 5);
      rage += ((fighting && magmaFires ? 1 : 0) - rage) * Math.min(1, dt * 5);

      const [x, y, z, yaw, pitch, roll] = pose(progress);
      const g = dragon.group;
      const s = narrow ? 0.5 - 0.12 * fight : 0.8 - 0.06 * fight;
      g.scale.setScalar(s);
      g.position.set(narrow ? x * 0.28 : x, y + (narrow ? 1.6 : 0) + Math.sin(time * 0.6) * 0.22, z);
      g.rotation.set(roll + my * 0.05, yaw + mx * 0.14, pitch + Math.sin(time * 0.45) * 0.04);

      // the fight: they circle a point in the sky, always turning to face each other,
      // and slow down when side by side, where the shape of the duel reads best
      rival.group.visible = magma.points.visible = fighting;
      if (fighting) {
        const phi = clock * 0.17 - 0.25, th = phi - 0.4 * Math.sin(phi * 2);
        const close = 1 - 0.08 * Math.max(roar, rage), rx = (narrow ? 3 : 7.3) * close, rz = (narrow ? 5 : 6) * close;
        const cx = narrow ? 0.2 : 3.6 + Math.min(3.4, Math.max(0, cam.aspect - 1.1) * 5.5), cy = narrow ? 5.8 : 2.4, cz = narrow ? -15 : -14;
        const rise = narrow ? 1.7 : 1.1 + Math.sin(clock * 0.43) * 0.7;
        // whoever is under fire jinks out of the way
        const dodgeA = rage * (1 - roar) * Math.sin(clock * 3) * 0.7, dodgeB = roar * (1 - rage) * Math.sin(clock * 3) * 0.7;
        A.set(cx - Math.cos(th) * rx, cy - rise + Math.sin(clock * 0.8) * 0.3 + dodgeA, cz + Math.sin(th) * rz);
        B.set(cx + Math.cos(th) * rx, cy + rise + Math.sin(clock * 0.7 + 2) * 0.3 + dodgeB, cz - Math.sin(th) * rz);
        const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, flatD = Math.hypot(dx, dz);
        const yaw1 = Math.atan2(-dz, dx), climb = Math.atan2(dy, flatD) * 0.8;
        const bank = (yw: number, k: number) => 0.42 * Math.cos(yw) + Math.sin(clock * 0.9 + k) * 0.12;
        g.position.lerp(A, fight);
        g.rotation.set(g.rotation.x + (bank(yaw1, 0) - g.rotation.x) * fight, turn(g.rotation.y, yaw1, fight), g.rotation.z + (climb - g.rotation.z) * fight);
        const yaw2 = yaw1 + Math.PI, away = 1 - fight, q = rival.group;
        q.scale.setScalar(s);
        q.position.copy(B).add(dir.set(away * 16, away * 11, -away * 8)); // breaks off as the page scrolls
        q.rotation.set(bank(yaw2, 2), yaw2, -climb);
        rival.update(still ? 1.9 : time * 0.93 + 1.7, rage);
        q.updateMatrixWorld(true);
      }
      dragon.update(still ? 0.55 : time, roar);
      g.updateMatrixWorld(true);

      dragon.mouth.getWorldPosition(from);
      dragon.mouth.getWorldQuaternion(quat);
      dir.set(1, -0.12, 0).applyQuaternion(quat).normalize();
      let reach = Infinity;
      if (fighting) {
        rival.mouth.getWorldPosition(from2);
        A.subVectors(from2, from);
        // a lone breath lands on the other dragon; two breaths meet half way
        reach = A.length() * (roar > 0.35 && rage > 0.35 ? 0.5 : 1.12);
        A.normalize();
        if (!still) magma.update(dt, rage > 0.35 ? rage : 0, from2, B.copy(A).negate(), s, reach);
        blaze.position.copy(from2).addScaledVector(A, -1.6);
        dir.lerp(A, fight).normalize();
      }
      blaze.intensity = fighting ? rage * (80 + Math.sin(time * 27) * 14) : 0;
      if (!still) fire.update(dt, roar > 0.35 ? roar : 0, from, dir, s, reach);
      flame.position.copy(from).addScaledVector(dir, 1.6);
      flame.intensity = roar * (70 + Math.sin(time * 31) * 14);

      sky.uniforms.time.value = time;
      sky.uniforms.scroll.value = progress;
      sky.uniforms.heat.value = roar;
      renderer.clear();
      renderer.render(skyScene, skyCam);
      renderer.render(scene, cam);
    };

    let raf = 0, last = 0, warm = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      // rest while the opening hides the sky, after two frames (one with fire) to compile everything
      if (document.documentElement.dataset.covered) {
        if (warm++ > 1) return;
        if (warm === 2) { roarUntil = time + 1; roar = 1; }
      }
      draw(dt);
    };
    const onVisible = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !still) { last = performance.now(); raf = requestAnimationFrame(loop); }
    };
    const onMove = (e: PointerEvent) => { px = (e.clientX / w) * 2 - 1; py = (e.clientY / h) * 2 - 1; };
    const onFire = () => { roarUntil = time + 2.4; if (!still) strike(); };
    const onStillScroll = () => draw(0);

    renderer.compile(scene, cam); // both dragons, even when a visit starts on another page
    resize();
    addEventListener("resize", resize);
    addEventListener("dracarys", onFire);
    if (still) addEventListener("scroll", onStillScroll, { passive: true });
    else {
      addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("visibilitychange", onVisible);
      onVisible();
    }
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      removeEventListener("dracarys", onFire);
      removeEventListener("scroll", onStillScroll);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisible);
      scene.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      renderer.dispose();
    };
  }, []);

  return (
    <div className="sky" aria-hidden="true">
      <canvas ref={ref} />
    </div>
  );
}
