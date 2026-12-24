import { Fragment } from "react";
import { IdCard, ResultsStrip } from "@/components/Audit";
import { PassageLink } from "@/components/Interactive";
import { TitanButton } from "@/components/Opening";
import { fields, person, projects } from "@/lib/data";

export default function Home() {
  return (
    <>
      <section className="hero" id="top" aria-label="Introduction">
        <h1>Premanshu<br />Kumar</h1>
        <p className="hero-line">{person.line}</p>
        <p className="hero-sub">{person.sub}</p>
        <div className="actions">
          <PassageLink href="/work" by="gates" className="fire">Dracarys</PassageLink>
          <PassageLink href="/contact" by="ravens" className="quiet">Open channel</PassageLink>
          <TitanButton />
        </div>
      </section>
      <ResultsStrip />
      <div className="veil">
        <section id="about" className="wrap about">
          <h2>About me</h2>
          <div className="about-text">
            <p>I’m studying computer science at Lovely Professional University, and I work across four fields: data science, AI and machine learning, full stack development and digital marketing.</p>
            <p>They fit together. Data shows what is happening, a model suggests what comes next, a web app puts it in someone’s hands, and marketing helps the right people find it.</p>
            <p>My goal is to work on problems where a good model, or a good product, changes what someone does next.</p>
          </div>
          <IdCard />
          <ul className="fields">
            {fields.map(({ name, text, proof }) => (
              <li key={name}>
                <h3>{name}</h3>
                <p>{text}</p>
                {proof.length > 0 && (
                  <p className="seen">See it in {proof.map((slug, i) => (
                    <Fragment key={slug}>{i > 0 && " and "}<a href={`#case-${slug}`}>{projects.find((p) => p.slug === slug)!.name}</a></Fragment>
                  ))}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
