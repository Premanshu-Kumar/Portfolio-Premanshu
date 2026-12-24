"use client";

import { useEffect, useRef } from "react";

const SEGMENTS = 17;
const GAP = 6.2;
const SHOULDER = 5;

type Bolt = { pts: number[]; life: number; span: number; width: number };

/** Half-width of the body at segment i: slim neck, deep chest, whip tail. */
const girth = (i: number) =>
  i < SHOULDER ? 2.6 + (i / SHOULDER) * 2.6 : 5.2 * Math.pow(1 - (i - SHOULDER) / (SEGMENTS - 1 - SHOULDER), 0.85);

/** A jagged line from one point to another, as flat x, y pairs. */
function jagged(x0: number, y0: number, x1: number, y1: number, rough: number) {
  const steps = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7));
  const pts = [x0, y0];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    pts.push(x0 + (x1 - x0) * t + (Math.random() - 0.5) * rough, y0 + (y1 - y0) * t + (Math.random() - 0.5) * rough);
  }
  pts.push(x1, y1);
  return pts;
}

/**
 * The pointer is a small dragon made of lightning. Its snout is the exact click
 * point; the body is a chain dragged behind it. It also lights nearby [data-lit] tiles.
 */
export default function DragonCursor() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const light = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const c = canvas.current!, g = c.getContext("2d")!;
    const root = document.documentElement;
    const P = Array.from({ length: SEGMENTS }, () => ({ x: 0, y: 0 }));
    let x = 0, y = 0, lx = 0, ly = 0, raf = 0, last = 0, clock = 0;
    let seen = false, hot = false, typing = false, dirty = true;
    let jaw = 0, speed = 0, travelled = 0, nextJolt = 0;
    let jolt: number[] = new Array(SEGMENTS).fill(0);
    let bolts: Bolt[] = [];

    const size = () => {
      const d = Math.min(devicePixelRatio, 2);
      // measured from the canvas, not the window: a scrollbar makes it narrower
      const w = c.clientWidth, h = c.clientHeight;
      c.width = Math.round(w * d); c.height = Math.round(h * d);
      g.setTransform(c.width / w, 0, 0, c.height / h, 0, 0);
      g.lineJoin = "round"; g.lineCap = "round";
    };

    const lightTiles = () => {
      document.querySelectorAll<HTMLElement>("[data-lit]").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -80 || r.top > innerHeight + 80) return;
        const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
        const near = Math.max(0, 1 - Math.hypot(dx, dy) / 130);
        el.style.setProperty("--lit", near.toFixed(3));
        if (near > 0) {
          el.style.setProperty("--mx", `${x - r.left}px`);
          el.style.setProperty("--my", `${y - r.top}px`);
        }
      });
    };

    /** Lays the body out behind the snout, pointing up-left like an ordinary arrow. */
    const settle = () => P.forEach((p, i) => { p.x = x + i * GAP * 0.72; p.y = y + i * GAP * 0.7; });

    const follow = (dt: number) => {
      P[0].x = x; P[0].y = y;
      const rest = still ? 0 : Math.exp(-speed / 60) * dt * 1.6; // when idle, drift back to the arrow pose
      for (let i = 1; i < SEGMENTS; i++) {
        const a = P[i - 1], b = P[i];
        const curl = 0.77 + Math.sin(clock * 2.2 - i * 0.5) * 0.4;
        b.x += (a.x + Math.cos(curl) * GAP - b.x) * rest;
        b.y += (a.y + Math.sin(curl) * GAP - b.y) * rest;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
        b.x = a.x + (dx / d) * GAP; b.y = a.y + (dy / d) * GAP;
      }
    };

    /** Unit vector along the body, towards the head, at segment i. */
    const along = (i: number) => {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(SEGMENTS - 1, i + 1)];
      const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1;
      return [dx / d, dy / d];
    };

    const line = (pts: number[]) => {
      g.beginPath();
      g.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    };
    /** Wide faint strokes under a thin bright one: a glow without the cost of a blur. */
    const electric = (width: number, alpha: number) => {
      g.strokeStyle = `rgba(60,150,255,${0.16 * alpha})`; g.lineWidth = width * 7; g.stroke();
      g.strokeStyle = `rgba(110,200,255,${0.4 * alpha})`; g.lineWidth = width * 2.8; g.stroke();
      g.strokeStyle = `rgba(236,249,255,${alpha})`; g.lineWidth = width; g.stroke();
    };

    const wings = () => {
      const s = P[SHOULDER], [ux, uy] = along(SHOULDER);
      const beat = still ? 0.8 : 0.68 + 0.32 * Math.sin(clock * (7 + Math.min(9, speed / 90)));
      const flap = beat * (1 - jaw * 0.72); // wings fold over links so the label stays readable
      for (const side of [1, -1]) {
        // out: away from the body; back: towards the tail
        const at = (out: number, back: number): [number, number] => [
          s.x - uy * side * out * flap - ux * back, s.y + ux * side * out * flap - uy * back,
        ];
        const wrist = at(17, -7), tips = [at(36, 6), at(29, 17), at(17, 23)], hip = at(3, 19), base = at(3, 0);
        g.beginPath();
        g.moveTo(...base);
        g.lineTo(...wrist);
        g.lineTo(...tips[0]);
        // scalloped edge back to the body
        [tips[1], tips[2], hip].forEach((to, k) => {
          const from = tips[k];
          g.quadraticCurveTo((from[0] + to[0]) / 2 * 0.8 + wrist[0] * 0.2, (from[1] + to[1]) / 2 * 0.8 + wrist[1] * 0.2, ...to);
        });
        g.closePath();
        g.fillStyle = "rgba(16,62,120,.62)";
        g.fill();
        line([...base, ...wrist, ...tips[0]]);
        electric(1.2, 0.95);
        for (const t of tips.slice(1)) { line([...wrist, ...t]); electric(0.7, 0.7); }
      }
    };

    const body = () => {
      const left: number[] = [], right: number[] = [];
      for (let i = 1; i < SEGMENTS; i++) {
        const [ux, uy] = along(i), w = girth(i);
        left.push(P[i].x - uy * w, P[i].y + ux * w);
        right.unshift(P[i].x + uy * w, P[i].y - ux * w); // unshift keeps each x, y pair in order
      }
      line([...left, ...right]);
      g.closePath();
      g.fillStyle = "#07131f";
      g.fill();
      g.strokeStyle = "rgba(110,200,255,.85)";
      g.lineWidth = 1;
      g.stroke();
      // lightning running down the spine
      const spine: number[] = [];
      for (let i = 1; i < SEGMENTS; i++) {
        const [ux, uy] = along(i), off = jolt[i] * girth(i) * 1.15;
        spine.push(P[i].x - uy * off, P[i].y + ux * off);
      }
      line(spine);
      electric(1.25, 1);
    };

    const head = () => {
      const dx = P[0].x - P[2].x, dy = P[0].y - P[2].y;
      g.save();
      g.translate(x, y);
      g.rotate(Math.atan2(dy, dx));
      const open = jaw * 5;
      // horns first, so the skull sits over their roots
      for (const s of [1, -1]) { line([-11, 3 * s, -17, 6.5 * s, -24, 6 * s]); electric(1.1, 0.9); }
      g.fillStyle = "#07131f";
      g.strokeStyle = "rgba(160,222,255,.95)";
      g.lineWidth = 1.1;
      g.beginPath(); // upper skull, snout at 0,0
      g.moveTo(0, 0);
      g.lineTo(-5, -3.1 - open * 0.3);
      g.lineTo(-9, -5.6 - open * 0.3);
      g.lineTo(-14, -4.8);
      g.lineTo(-16, 0);
      g.lineTo(-14, 4.8);
      g.lineTo(-9, 5.6 + open * 0.3);
      g.lineTo(-5, 3.1 + open * 0.3);
      g.closePath();
      g.fill();
      g.stroke();
      if (open > 0.4) { line([0, 0, -4, open * 0.25, -7, -open * 0.25, -11, 0]); electric(1.1, jaw); }
      g.fillStyle = "#f2fbff";
      for (const s of [1, -1]) { g.beginPath(); g.ellipse(-9.4, 2.9 * s, 1.7, 1, 0.5 * s, 0, 7); g.fill(); }
      g.restore();
    };

    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000 || 0.016);
      last = now;
      clock += dt;
      const k = still ? 1 : 1 - Math.exp(-dt * 11);
      lx += (x - lx) * k; ly += (y - ly) * k;
      speed += (travelled / dt - speed) * Math.min(1, dt * 8);
      travelled = 0;
      jaw += ((hot ? 1 : 0) - jaw) * (still ? 1 : Math.min(1, dt * 14));
      light.current!.style.transform = `translate3d(${lx}px,${ly}px,0)`;
      if (dirty) { dirty = false; lightTiles(); }
      follow(dt);

      if (!still && clock > nextJolt) {
        nextJolt = clock + 0.06 + Math.random() * 0.05;
        jolt = jolt.map((_, i) => (i % 2 ? 1 : -1) * Math.random());
        // stray arcs leap off the body, more often in fast flight
        if (Math.random() < 0.16 + Math.min(0.5, speed / 1400) + jaw * 0.2) {
          const p = P[2 + Math.floor(Math.random() * (SEGMENTS - 4))], a = Math.random() * 6.283, r = 12 + Math.random() * 16;
          bolts.push({ pts: jagged(p.x, p.y, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 8), life: 0, span: 0.16, width: 0.8 });
        }
      }

      g.clearRect(0, 0, innerWidth, innerHeight);
      bolts = bolts.filter((b) => (b.life += dt / b.span) < 1);
      for (const b of bolts) { line(b.pts); electric(b.width, 1 - b.life); }
      if (!typing) { wings(); body(); head(); }
      raf = still || !seen ? 0 : requestAnimationFrame(frame);
    };
    const wake = () => {
      dirty = true;
      if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (seen) travelled += Math.hypot(e.clientX - x, e.clientY - y);
      x = e.clientX; y = e.clientY;
      if (!seen) { seen = true; lx = x; ly = y; settle(); root.classList.add("has-flame"); }
      const t = e.target as Element;
      hot = !!t.closest?.("a,button,label,summary");
      typing = !!t.closest?.("input,textarea,select");
      wake();
    };
    // a click discharges: forked bolts burst out from the snout
    const down = (e: PointerEvent) => {
      if (still || typing || e.pointerType === "touch") return;
      const turn = Math.random() * 6.283;
      for (let i = 0; i < 7; i++) {
        const a = turn + (i / 7) * 6.283 + (Math.random() - 0.5) * 0.5, r = 34 + Math.random() * 38;
        const ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r;
        bolts.push({ pts: jagged(x, y, ex, ey, 15), life: 0, span: 0.34, width: 1.2 });
        const mx = x + Math.cos(a) * r * 0.55, my = y + Math.sin(a) * r * 0.55, f = a + (Math.random() < 0.5 ? 0.7 : -0.7);
        bolts.push({ pts: jagged(mx, my, mx + Math.cos(f) * r * 0.45, my + Math.sin(f) * r * 0.45, 8), life: 0, span: 0.26, width: 0.7 });
      }
      wake();
    };
    const leave = () => { root.classList.remove("has-flame"); seen = false; };

    size();
    const watch = new ResizeObserver(size);
    watch.observe(c);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", down, { passive: true });
    addEventListener("scroll", wake, { passive: true });
    root.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", down);
      removeEventListener("scroll", wake);
      root.removeEventListener("pointerleave", leave);
      leave();
    };
  }, []);

  return (
    <div className="flame" aria-hidden="true">
      <div ref={light} className="flame-light" />
      <canvas ref={canvas} />
    </div>
  );
}
