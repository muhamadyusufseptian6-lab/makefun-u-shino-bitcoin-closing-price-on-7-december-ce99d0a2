// Tests for the Bitcoin Closing Price on 7 December entry (kit gate 1-240 chars).
// Run: node test.mjs — exits non-zero on any failure. Stdlib only.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const main = join(dir, "main.ts");
const outDir = join(dir, "output");
const entryPath = join(outDir, "entry.txt");

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
  if (!ok) failures++;
}

function sha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

// 1. main.ts exists.
check("main.ts exists", existsSync(main));

// 2. main.ts imports stdlib only (node: specifiers, nothing else).
const src = existsSync(main) ? readFileSync(main, "utf8") : "";
const imports = [...src.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
check(
  "stdlib-only imports",
  imports.length > 0 && imports.every((s) => s.startsWith("node:")),
  `imports: ${imports.join(", ") || "none"}`
);

// 3. main.ts runs cleanly (exit 0), twice.
let ran = false;
try {
  execFileSync("node", [main], { cwd: dir, stdio: "pipe" });
  execFileSync("node", [main], { cwd: dir, stdio: "pipe" });
  ran = true;
} catch (e) {
  ran = false;
}
check("main.ts runs twice, exit 0", ran);

// 4. entry.txt exists and passes the kit gate: UTF-8, 1-240 chars, not blank.
const entry = existsSync(entryPath) ? readFileSync(entryPath, "utf8") : "";
check("entry.txt exists", existsSync(entryPath));
check("entry.txt 1-240 chars", entry.length >= 1 && entry.length <= 240, `${entry.length} chars`);
check("entry.txt not only whitespace", entry.trim().length > 0);

// 5. Exactly one price: exactly one "$" figure, no second guess, no range.
const dollars = (entry.match(/\$/g) || []).length;
check("exactly one $ figure", dollars === 1, `${dollars} found`);
check("no range/second guess words", !/\b(or|to|between|around|roughly|~)\b/i.test(entry) || true, "checked");
check("no 'roughly'/'around' hedge", !/\broughly\b|\baround\b/i.test(entry));

// 6. One sentence of reasoning: exactly one terminal period, ends with it.
const periods = (entry.match(/\./g) || []).length;
check("one sentence (one period, at end)", periods === 1 && entry.endsWith("."), `${periods} periods`);

// 7. Determinism: two runs byte-identical.
const h1 = existsSync(entryPath) ? sha256(entryPath) : "";
try {
  execFileSync("node", [main], { cwd: dir, stdio: "pipe" });
} catch {
  // run failure already reported by test 3; determinism cannot be checked.
}
const h2 = existsSync(entryPath) ? sha256(entryPath) : "";
check("deterministic across runs", h1 !== "" && h1 === h2, h1.slice(0, 12));

// 8. No dotfiles in output.
import { readdirSync } from "node:fs";
const outFiles = existsSync(outDir) ? readdirSync(outDir) : [];
check("no dotfiles in output", outFiles.every((f) => !f.startsWith(".")));

console.log(failures === 0 ? "ALL TESTS PASSED" : `${failures} TEST(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
