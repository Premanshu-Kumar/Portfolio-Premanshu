"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { tally } from "@/lib/data";
import { BEATS, TitanScene } from "@/lib/titan";
import { breatheFire } from "./DragonSky";

const checks = [
  ["Checking projects", `${tally.projects} found`],
  ["Counting unseen examples", `${tally.unseen.toLocaleString("en-US")} scored`],
  ["Comparing with baselines", "1 beat the model"],
  ["Publishing weaknesses", `${tally.weaknesses} of ${tally.projects}`],
];

/** Takes the visitor back to the titan. */
export function TitanButton() {
  return <button type="button" className="button quiet" id="titan-button" onClick={() => window.dispatchEvent(new Event("titan"))}>Back to Korvhal</button>;
}

/**
 * Opening scene: Korvhal, an ice titan, guards the page. Frost Blast freezes the
 * screen, and the ice shatters to show the portfolio.
 * If this script never runs, CSS clears the scene by itself.
 */
export default function Opening() {
  const [stage, setStage] = useState<"wait" | "blast" | "open" | "done">("wait");
  const [visit, setVisit] = useState(0); // goes up each time the visitor comes back
  const canvas = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const blast = useRef<() => void>(() => {});

  const finish = useCallback(() => {
    document.documentElement.dataset.opening = "done";
    try { sessionStorage.setItem("opened", "1"); } catch {}
    setStage("done");
  }, []);

  useEffect(() => {
    const back = () => {
      delete document.documentElement.dataset.opening;
      scrollTo({ top: 0, behavior: "instant" });
      setStage("wait");
      setVisit((v) => v + 1);
    };
    addEventListener("titan", back);
    return () => removeEventListener("titan", back);
  }, []);

  useEffect(() => {
    const html = document.documentElement, page = document.getElementById("page");
    // decided before first paint in layout.tsx; decided again here in case the page was rebuilt since
    let seen = false;
    try { seen = !!sessionStorage.getItem("opened"); } catch {}
    if (visit === 0 && (seen || location.pathname !== "/" || location.hash || matchMedia("(prefers-reduced-motion: reduce)").matches)) html.dataset.opening = "done";
    if (html.dataset.opening === "done") { setStage("done"); return; }
    root.current!.dataset.live = "true";
    html.dataset.covered = "true"; // the sky behind rests until it can be seen
    html.classList.add("locked");
    page?.setAttribute("inert", "");
    const uncover = () => {
      delete html.dataset.covered;
      html.classList.remove("locked");
      page?.removeAttribute("inert");
    };

    let titan: TitanScene | null = null, raf = 0, last = 0, opened = false;
    try { titan = new TitanScene(canvas.current!); } catch { /* no WebGL: the button simply opens the page */ }
    const size = () => titan?.resize(innerWidth, innerHeight, Math.min(devicePixelRatio, innerWidth < 768 ? 1.25 : 1.5));
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const k = titan!.draw(dt);
      if (k >= BEATS.shatter && !opened) { opened = true; uncover(); setStage("open"); breatheFire(); }
      if (k >= BEATS.end) { finish(); return; }
      raf = requestAnimationFrame(loop);
    };
    blast.current = () => {
      if (!titan) { finish(); return; }
      titan.fire();
      setStage("blast");
    };
    const move = (e: PointerEvent) => titan?.aim((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    const key = (e: KeyboardEvent) => {
      if (html.dataset.opening === "done") return;
      if (e.key === "Escape") finish();
      // Enter works straight away, without having to tab to the button first
      if (e.key === "Enter" && !(e.target as Element).closest?.("button")) blast.current();
    };
    if (visit) root.current!.querySelector<HTMLElement>(".frost")?.focus({ preventScroll: true });
    size();
    titan?.warm();
    if (titan) raf = requestAnimationFrame(loop);
    addEventListener("resize", size);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("keydown", key);
    const stop = new MutationObserver(() => { if (html.dataset.opening !== "done") return;
      uncover();
      if (visit) document.getElementById("titan-button")?.focus({ preventScroll: true });
    });
    stop.observe(html, { attributes: true, attributeFilter: ["data-opening"] });
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", size);
      removeEventListener("pointermove", move);
      removeEventListener("keydown", key);
      stop.disconnect();
      uncover();
      titan?.dispose();
    };
  }, [finish, visit]);

  if (stage === "done") return null;
  return (
    <div className="opening" data-stage={stage} ref={root} role="dialog" aria-modal="true" aria-label="Opening scene">
      <canvas ref={canvas} aria-hidden="true" />
      <div className="opening-front">
        <p>Korvhal guards the way in. Break the ice.</p>
        <button type="button" className="button frost" onClick={() => blast.current()}>Frost Blast</button>
      </div>
      <ul className="opening-checks" aria-hidden="true">
        {checks.map(([what, found]) => <li key={what}>{what}: <b>{found}</b></li>)}
      </ul>
      <button type="button" className="opening-skip" onClick={finish}>Skip intro</button>
    </div>
  );
}
