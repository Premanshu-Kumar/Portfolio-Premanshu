import type { Metadata } from "next";
import Link from "next/link";
import { AuditCases } from "@/components/Audit";
import { PassageLink } from "@/components/Interactive";
import { method } from "@/lib/data";

export const metadata: Metadata = {
  title: "Work",
  description: "Six data science projects, each with the problem, the rule it must never break, the result and what is still weak.",
};

export default function Work() {
  return (
    <div className="veil">
      <section id="proof" className="wrap first">
        <div className="head">
          <h1>Proof of work</h1>
          <p>Six projects, read the way an auditor would: the problem, the rule each one must never break, the result, and what is still weak.</p>
        </div>
        <AuditCases />
      </section>
      <section id="method" className="wrap">
        <div className="head">
          <h2>From raw data to something people can use</h2>
          <p>Seven steps, each with an example from my own projects.</p>
        </div>
        <ol className="method">
          {method.map(([name, what, example]) => (
            <li key={name}><h3>{name}</h3><p>{what}</p><p className="example">{example}</p></li>
          ))}
        </ol>
        <div className="actions onward">
          <PassageLink href="/stack" by="fire">See the tech stack</PassageLink>
          <PassageLink href="/contact" by="ravens" className="quiet">Open channel</PassageLink>
          <Link className="button quiet" href="/">Back to the lair</Link>
        </div>
      </section>
    </div>
  );
}
