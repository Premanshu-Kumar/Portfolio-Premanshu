// Next's static export writes some preload files as "__next.work/__PAGE__.txt" when built on
// Windows, but the browser asks for "__next.work.__PAGE__.txt". This gives them the right name.
import { cpSync, existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

let fixed = 0;
const flatten = (dir, base, name) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry), flat = `${name}.${entry}`;
    if (statSync(path).isDirectory()) flatten(path, base, flat);
    else if (!existsSync(join(base, flat))) { cpSync(path, join(base, flat)); fixed++; }
  }
};
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (!statSync(path).isDirectory() || entry === "_next") continue;
    if (entry.startsWith("__next.")) flatten(path, dir, entry);
    else walk(path);
  }
};
walk("out");
console.log(`Preload files renamed: ${fixed}`);
