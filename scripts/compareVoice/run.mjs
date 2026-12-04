import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";

const ROLES = {
  worse: "хуже, чем во втором городе",
  better: "лучше, чем во втором городе",
  same: "примерно такая же, как во втором городе",
};

const LIMITS = { 80: "восьмидесяти", 110: "ста десяти" };

const here = dirname(import.meta.filename);

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    forecast: { type: "string" },
    role: { type: "string" },
    limit: { type: "string", default: "80" },
    messages: { type: "string" },
    topics: { type: "string" },
    audience: { type: "string" },
    model: { type: "string", default: "claude-opus-5-5" },
    out: { type: "string" },
    print: { type: "boolean", default: false },
  },
});

const [template] = positionals;
if (!template || !values.forecast) {
  console.error(
    "node scripts/compareVoice/run.mjs <template> --forecast <file> [--role worse|better|same] [--limit 80|110] [--messages <file>] [--topics <file>] [--audience <file>] [--out <file>] [--model <id>] [--print]",
  );
  process.exit(2);
}

const read = (path) => readFileSync(path, "utf8");

const fill = (text, key, value) => {
  if (!text.includes(`{{${key}}}`)) return text;
  if (value === undefined) {
    console.error(`template needs ${key}`);
    process.exit(2);
  }
  return text.replaceAll(`{{${key}}}`, value);
};

let prompt = read(join(here, "prompts", `${template}.md`));
prompt = fill(prompt, "FORECAST", read(values.forecast).trim());
prompt = fill(prompt, "ROLE", values.role && ROLES[values.role]);
prompt = fill(prompt, "LIMIT", LIMITS[values.limit]);
prompt = fill(prompt, "MESSAGES", values.messages && read(values.messages).trimEnd());
prompt = fill(prompt, "TOPICS", values.topics && read(values.topics).trimEnd());
if (values.audience) {
  const note = fill(read(join(here, "prompts", "audience-note.md")).trim(), "AUDIENCE", read(values.audience).trim());
  prompt = `${prompt.trimEnd()}\n\n${note}\n`;
}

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
  if (values.out) writeFileSync(values.out, result.stdout);
  else process.stdout.write(result.stdout);
} finally {
  rmSync(config, { recursive: true, force: true });
  rmSync(cwd, { recursive: true, force: true });
}
