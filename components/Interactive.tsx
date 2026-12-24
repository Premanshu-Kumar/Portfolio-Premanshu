"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { person, projects, tech } from "@/lib/data";
import { burnThrough, gateThrough, ravensThrough } from "@/lib/burn";
import { breatheFire } from "./DragonSky";

const ways = { fire: burnThrough, gates: gateThrough, ravens: ravensThrough };
let crossing = false; // one effect at a time, whichever link started it

/** A link that reaches its page through a full-screen effect. Still a normal link for new tabs and reduced motion. */
export function PassageLink({ href, by, className = "", children }: { href: "/work" | "/stack" | "/contact"; by: keyof typeof ways; className?: string; children: React.ReactNode }) {
  const router = useRouter();
  const open = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    if (crossing) return;
    crossing = true;
    if (by === "fire") breatheFire();
    const section = { "/work": "proof", "/stack": "stack", "/contact": "channel" }[href];
    const arrived = () => location.pathname === href && !!document.getElementById(section);
    ways[by](() => router.push(href), arrived, () => {
      crossing = false;
      if (arrived()) document.getElementById("main")!.focus({ preventScroll: true });
    });
  };
  return <Link className={`button ${className}`} href={href} onClick={open}>{children}</Link>;
}

const usedIn = (name: string) => projects.filter((p) => p.stack.includes(name));

export function TechStack() {
  const [picked, setPicked] = useState("Python");
  const used = usedIn(picked);
  return (
    <div className="tech">
      <div className="tech-groups">
        {tech.map((g) => (
          <div key={g.group} className="tech-group">
            <h3>{g.group}</h3>
            <ul>
              {g.items.map((t) => (
                <li key={t.name}>
                  <button type="button" className="tile" data-lit aria-pressed={picked === t.name} onClick={() => setPicked(t.name)}>
                    {t.icon
                      ? <img src={`/tech/${t.icon}.svg`} alt="" width={40} height={40} className={t.mono ? "mono" : ""} loading="lazy" />
                      : <span className="glyph" aria-hidden="true">{t.name.slice(0, t.name === "SQL" ? 3 : 2)}</span>}
                    {t.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <aside className="tech-proof" aria-live="polite">
        <h3>{picked}</h3>
        <p>{used.length ? `Used in ${used.length} ${used.length === 1 ? "project" : "projects"}` : "Used across my work"}</p>
        <ul>{used.map((p) => <li key={p.slug}><a href={`#case-${p.slug}`}><strong>{p.name}</strong>{p.title}</a></li>)}</ul>
      </aside>
    </div>
  );
}

export function Channel() {
  const [from, setFrom] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState("");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(person.email);
      setCopied("Address copied");
    } catch {
      setCopied("Copying is blocked here. Select the address instead.");
    }
    setTimeout(() => setCopied(""), 3000);
  };
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    breatheFire();
    const body = `${message}\n\nReply to: ${from}`;
    location.href = `mailto:${person.email}?subject=${encodeURIComponent("Message from your portfolio")}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div className="channel">
      <div className="channel-direct">
        <a className="address" href={`mailto:${person.email}`}>{person.email}</a>
        <div className="actions">
          <button type="button" className="button quiet" onClick={copy}>Copy address</button>
          <span role="status">{copied}</span>
        </div>
        <ul>
          {person.links.map((l) => <li key={l.label}><a href={l.href} target="_blank" rel="noreferrer">{l.label}</a></li>)}
        </ul>
      </div>
      <form onSubmit={send} data-lit className="raven">
        <label>Your email
          <input type="email" name="email" autoComplete="email" required value={from} onChange={(e) => setFrom(e.target.value)} placeholder="you@company.com" />
        </label>
        <label>Message
          <textarea name="message" required rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="What data do you have, and what do you need to decide?" />
        </label>
        <button className="button" type="submit">Send a raven</button>
        <p>Opens your email app with the message filled in.</p>
      </form>
    </div>
  );
}
