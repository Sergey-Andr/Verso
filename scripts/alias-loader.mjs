import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const SRC = path.resolve(import.meta.dirname, "..", "src");

export async function resolve(specifier, context, nextResolve) {
  if (!specifier.startsWith("@/")) return nextResolve(specifier, context);

  const base = path.join(SRC, specifier.slice(2));
  const candidate =
    [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")].find(
      (p) => existsSync(p) && !p.endsWith(path.sep),
    ) ?? `${base}.ts`;

  return nextResolve(pathToFileURL(candidate).href, context);
}
