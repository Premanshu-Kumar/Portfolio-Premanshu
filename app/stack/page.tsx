import type { Metadata } from "next";
import Link from "next/link";
import { PassageLink, TechStack } from "@/components/Interactive";

export const metadata: Metadata = {
  title: "Tech stack",
  description: "The tools Premanshu Kumar works with, and the projects each one was used in.",
};

export default function Stack() {
  return (
    <div className="veil">
      <section id="stack" className="wrap first">
        <div className="head">
          <h1>Tech stack</h1>
          <p>Pick a tool to see where I’ve used it.</p>
        </div>
        <TechStack />
        <p className="also">I also work in C++ and Java, and I’ve used Power BI, DAX, Excel, CatBoost, MLflow and Optuna in other projects. I’m building up statistics, data structures and algorithms, and database management.</p>
        <div className="actions onward">
          <PassageLink href="/contact" by="ravens">Open channel</PassageLink>
          <Link className="button quiet" href="/work">See the proof</Link>
          <Link className="button quiet" href="/">Back to the lair</Link>
        </div>
      </section>
    </div>
  );
}
