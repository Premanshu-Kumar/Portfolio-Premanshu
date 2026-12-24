"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import MusicButton from "./MusicButton";

const pages = [["/", "Lair"], ["/work", "Proof"], ["/stack", "Arsenal"], ["/contact", "Channel"]];

export default function Nav() {
  const path = usePathname();
  return (
    <header className="nav" data-home={path === "/"}>
      <Link href="/" className="nav-name">Premanshu Kumar</Link>
      <nav aria-label="Pages">
        {pages.map(([href, name]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{name}</Link>
        ))}
      </nav>
      <MusicButton />
    </header>
  );
}
