import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";

const here = dirname(import.meta.filename);

const { values } = parseArgs({
  options: {
    lang: { type: "string" },
    example: { type: "string" },
    question: { type: "string" },
    template: { type: "string", default: "answer" },
    model: { type: "string", default: "claude-opus-5-5" },
    out: { type: "string" },
    print: { type: "boolean", default: false },
  },
});

if (!values.lang || !values.example || !values.question) {
  console.error(
    "node scripts/dayNote/run.mjs --lang uk|ru|en --example <dK.txt> --question <text> [--template answer|answer-night|answer-tomorrow] [--out <file>] [--model <id>] [--print]",
  );
  process.exit(2);
}

const prompt = readFileSync(join(here, "prompts", `${values.template}-${values.lang}.md`), "utf8")
  .replaceAll("{{FORECAST}}", readFileSync(values.example, "utf8").trim())
  .replaceAll("{{QUESTION}}", values.question.trim());

if (values.print) {
  process.stdout.write(prompt);
  process.exit(0);
}

const config = mkdtempSync(join(tmpdir(), "verso-clean-config-"));
const cwd = mkdtempSync(join(tmpdir(), "verso-clean-run-"));
try {
  copyFileSync(join(homedir(), ".claude", ".credentials.json"), join(config, ".credentials.json"));
  const result = spawnSync("claude", ["-p", "--model", values.model, "--tools", ""], {
    cwd,
    input: prompt,
    encoding: "utf8",
    env: { ...process.env, CLAUDE_CONFIG_DIR: config },
    timeout: 600_000,
  });
  if (result.status !== 0) {
    process.stderr.write(`${result.stderr ?? ""}${result.stdout ?? ""}${result.error ? String(result.error) : ""}`);
    process.exit(result.status ?? 1);
  }
  if (!result.stdout.trim()) {
    process.stderr.write("empty answer\n");
    process.exit(1);
  }
  if (values.out) writeFileSync(values.out, result.stdout);
  else process.stdout.write(result.stdout);
} finally {
  rmSync(config, { recursive: true, force: true });
  rmSync(cwd, { recursive: true, force: true });
}
