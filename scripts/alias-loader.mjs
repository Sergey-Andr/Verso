import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC = path.resolve(import.meta.dirname, "..", "src");

const relativeTs = (specifier, parentURL) => {
  if (!/^\.\.?\//.test(specifier) || path.extname(specifier)) return null;
  if (!parentURL?.startsWith("file:") || !/\.tsx?$/.test(parentURL)) return null;
  const base = path.resolve(path.dirname(fileURLToPath(parentURL)), specifier);
  return [`${base}.ts`, `${base}.tsx`].find((p) => existsSync(p)) ?? null;
};

export async function resolve(specifier, context, nextResolve) {
  const relative = relativeTs(specifier, context.parentURL);
  if (relative) return nextResolve(pathToFileURL(relative).href, context);
  if (!specifier.startsWith("@/")) return nextResolve(specifier, context);

  const base = path.join(SRC, specifier.slice(2));
  const candidate =
    [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")].find(
      (p) => existsSync(p) && !p.endsWith(path.sep),
    ) ?? `${base}.ts`;

  return nextResolve(pathToFileURL(candidate).href, context);
}
