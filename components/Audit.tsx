"use client";

import Team from "./Team";
import { useEffect, useRef, useState } from "react";
import { audit, EMBLEM, person, projects, tally } from "@/lib/data";

/** A slow band of real results. Each one opens the case it came from. */
export function ResultsStrip() {
  const [paused, setPaused] = useState(false);
  const items = projects.flatMap((p) => p.stats.slice(0, 2).map((s) => ({ ...s, slug: p.slug, name: p.name, against: false })));
  items.splice(2, 0, { value: "86.6%", label: "from a simple baseline that beat our model", slug: "astra", name: "ASTRA", against: true });
  const run = (copy: boolean) => (
    <ul aria-hidden={copy || undefined}>
      {items.map((s) => (
        <li key={s.slug + s.label} className={s.against ? "against" : ""}>
          <a href={`#case-${s.slug}`} tabIndex={copy ? -1 : undefined}>
            <strong>{s.value}</strong> {s.label} <span>{s.name}</span>
          </a>
        </li>
      ))}
    </ul>
  );
  return (
    <section className="strip" aria-label="Results at a glance" data-paused={paused}>
      <div className="strip-window"><div className="strip-track">{run(false)}{run(true)}</div></div>
      <button type="button" onClick={() => setPaused(!paused)}>{paused ? "Play" : "Pause"}</button>
    </section>
  );
}

/** Six cases read in order, with a side list that fills in as you reach each one's weakness. */
export function AuditCases() {
  const [read, setRead] = useState<string[]>([]);
  const [current, setCurrent] = useState(projects[0].slug);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // a case counts as read once its last line, the weakness, has been on screen
    const ends = new IntersectionObserver((entries) => {
      const seen = entries.filter((e) => e.isIntersecting).map((e) => (e.target as HTMLElement).dataset.end!);
      if (seen.length) setRead((r) => [...new Set([...r, ...seen])]);
    }, { threshold: 0.6 });
    const middle = new IntersectionObserver((entries) => {
      const e = entries.find((x) => x.isIntersecting);
      if (e) setCurrent((e.target as HTMLElement).dataset.slug!);
    }, { rootMargin: "-45% 0px -50% 0px" });
    root.current!.querySelectorAll("[data-end]").forEach((el) => ends.observe(el));
    root.current!.querySelectorAll("[data-slug]").forEach((el) => middle.observe(el));
    return () => { ends.disconnect(); middle.disconnect(); };
  }, []);

  return (
    <div className="audit" ref={root}>
      <nav className="audit-side" aria-label="Audited projects">
        <p><strong>{read.length} of {projects.length}</strong> cases read</p>
        <ol>
          {projects.map((p) => (
            <li key={p.slug} data-read={read.includes(p.slug)}>
              <a href={`#audit-${p.slug}`} aria-current={current === p.slug ? "true" : undefined}>
                {p.name}{read.includes(p.slug) && <span className="sr">, read</span>}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className="audit-cases">
        {projects.map((p) => (
          <article key={p.slug} id={`audit-${p.slug}`} data-slug={p.slug} data-lit aria-labelledby={`audit-${p.slug}-name`}>
            <header>
              <h3 id={`audit-${p.slug}-name`}>{p.name}</h3>
              <p>{p.title}</p><Team team={p.team} />
            </header>
            <div className="audit-text">
              <section><h4>The problem</h4><p>{p.problem[0]}</p></section>
              <section><h4>The rule it must never break</h4><p className="rule">{audit[p.slug].rule}</p></section>
              <section className="wide"><h4>How it works</h4><p>{p.built[0]}</p></section>
            </div>
            <h4>The result</h4>
            <dl className="audit-stats">
              {p.stats.map((s) => <div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}
            </dl>
            <div className="audit-weak" data-end={p.slug}>
              <h4>What is still weak</h4>
              <p>{audit[p.slug].weakness}</p>
            </div>
            <div className="actions">
              <a className="button" href={`#case-${p.slug}`} data-case={p.slug}>Open full case</a>
              <a className="button quiet" href={p.repo} target="_blank" rel="noreferrer">Check the code</a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function IdCard() {
  const [back, setBack] = useState(false);
  return (
    <div className="id-wrap">
      <button type="button" className="id-card" data-back={back} onClick={() => setBack(!back)}
        aria-label={back ? "Identity card, back. Turn over to the front" : "Identity card, front. Turn over to the back"}>
        <span className="id-face id-front" aria-hidden={back}>
          <svg viewBox="0 0 32 32" aria-hidden="true"><path d={EMBLEM} /></svg>
          <span className="id-name">{person.name}</span>
          <span className="id-role">Data science, AI/ML, full stack and digital marketing</span>
          <span className="id-row"><b>Studying</b>B.Tech in Computer Science Engineering</span>
          <span className="id-row"><b>At</b>Lovely Professional University, since 2024</span>
          <span className="id-row"><b>Based in</b>India, open to remote work and relocation</span>
        </span>
        <span className="id-face id-back" aria-hidden={!back}>
          <span className="id-row big"><b>Projects audited</b>{tally.projects}</span>
          <span className="id-row big"><b>Weaknesses published</b>{tally.weaknesses}</span>
          <span className="id-row big"><b>Unseen examples scored</b>{tally.unseen.toLocaleString("en-US")}</span>
          <span className="id-row big"><b>Tools with evidence</b>{tally.tools}</span>
          <span className="id-return">If found, return to<br />{person.email}</span>
        </span>
      </button>
      <p aria-hidden="true">Click the card to turn it over</p>
    </div>
  );
}
