"use client";

import Team from "./Team";
import { useCallback, useEffect, useRef, useState } from "react";
import { projects } from "@/lib/data";
import Figure from "./Figures";

const fromHash = () => projects.find((p) => `#case-${p.slug}` === location.hash) ?? null;

/** Opens whenever the address ends in #case-<project>, so every case can be linked to. */
export default function CaseWindow() {
  const [slug, setSlug] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => {
      const p = fromHash();
      setClosing(false);
      setSlug(p?.slug ?? null);
    };
    sync();
    addEventListener("hashchange", sync);
    addEventListener("popstate", sync);
    return () => { removeEventListener("hashchange", sync); removeEventListener("popstate", sync); };
  }, []);

  const close = useCallback(() => {
    setClosing(true);
    const wait = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 380;
    setTimeout(() => {
      history.replaceState(null, "", location.pathname + location.search);
      setSlug(null);
      setClosing(false);
    }, wait);
  }, []);

  useEffect(() => {
    if (!slug) return;
    const page = document.getElementById("page")!;
    page.inert = true;
    document.documentElement.classList.add("locked");
    box.current!.scrollTop = 0;
    box.current!.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    addEventListener("keydown", key);
    return () => {
      page.inert = false;
      document.documentElement.classList.remove("locked");
      removeEventListener("keydown", key);
      // hand focus back to the row this case belongs to
      setTimeout(() => {
        if (!page.inert) document.querySelector<HTMLElement>(`[data-case="${slug}"]`)?.focus({ preventScroll: true });
      });
    };
  }, [slug, close]);

  const i = projects.findIndex((p) => p.slug === slug);
  if (i < 0) return null;
  const p = projects[i];
  const next = projects[(i + 1) % projects.length];
  const part = (title: string, text: string[]) => (
    <section><h3>{title}</h3>{text.map((t) => <p key={t}>{t}</p>)}</section>
  );

  return (
    <div className="case" data-closing={closing} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="case-blade" aria-hidden="true" key={p.slug + "b"} />
      <div className="case-window" role="dialog" aria-modal="true" aria-labelledby="case-title" tabIndex={-1} ref={box} key={p.slug}>
        <div className="case-bar">
          <span>{p.name}</span>
          <button type="button" onClick={close}>Close</button>
        </div>
        <div className="case-body">
          <header>
            <h2 id="case-title">{p.title}</h2>
            <p className="lead">{p.summary}</p>
            <Team team={p.team} />
            <div className="actions">
              <a className="button" href={p.repo} target="_blank" rel="noreferrer">Check the code</a>
              {p.live && <a className="button quiet" href={p.live.href} target="_blank" rel="noreferrer">{p.live.label}</a>}
            </div>
          </header>
          <dl className="case-stats">
            {p.stats.map((s) => <div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}
          </dl>
          <Figure slug={p.slug} />
          <div className="case-text">
            {part("The problem", p.problem)}
            {part(p.team ? "What we built" : "What I built", p.built)}
            {part("What happened", p.happened)}
            {part(p.team ? "What we’d fix" : "What I’d fix", p.fix)}
          </div>
          <p className="case-stack"><strong>{p.field}.</strong> Built with {p.stack.join(", ")}.</p>
          <a className="case-next" href={`#case-${next.slug}`}><span>Next case</span>{next.name}: {next.title}</a>
        </div>
      </div>
    </div>
  );
}
