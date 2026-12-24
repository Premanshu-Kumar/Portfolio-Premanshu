import type { Metadata } from "next";
import Link from "next/link";
import { Channel } from "@/components/Interactive";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Premanshu Kumar about data science and analytics roles.",
};

export default function Contact() {
  return (
    <section id="channel" className="wrap first">
      <div className="head">
        <h1>Have data that needs a second look?</h1>
        <p>The channel is open. I’m looking for data science and analytics roles, and I’m happy to talk about any project here.</p>
      </div>
      <Channel />
      <div className="actions onward">
        <Link className="button quiet" href="/">Back to the lair</Link>
      </div>
    </section>
  );
}
