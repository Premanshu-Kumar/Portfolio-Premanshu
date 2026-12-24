"use client";

import { useEffect, useRef, useState } from "react";
import { playMusic, stopMusic } from "@/lib/music";

const saved = () => { try { return localStorage.getItem("music"); } catch { return null; } };

/** Music starts with the visitor's first click or key press, unless they muted it before. */
export default function MusicButton() {
  const [on, setOn] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (saved() === "off") return;
    const stop = () => { removeEventListener("click", first, true); removeEventListener("keydown", first, true); };
    const first = (e: Event) => {
      if (!navigator.userActivation?.isActive && navigator.userActivation) return; // Escape and the like don't count
      stop();
      if (button.current?.contains(e.target as Node)) return; // the button handles itself
      playMusic();
      setOn(true);
    };
    addEventListener("click", first, true);
    addEventListener("keydown", first, true);
    return stop;
  }, []);

  const toggle = () => {
    if (on) stopMusic();
    else playMusic();
    try { localStorage.setItem("music", on ? "off" : "on"); } catch {}
    setOn(!on);
  };

  return (
    <button ref={button} type="button" className="music" data-on={on} onClick={toggle}>
      <span className="music-bars" aria-hidden="true"><i /><i /><i /></span>
      {on ? "Mute music" : "Play music"}
    </button>
  );
}
