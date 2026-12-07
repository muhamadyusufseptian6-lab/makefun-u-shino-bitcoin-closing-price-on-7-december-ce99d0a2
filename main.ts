// Bitcoin Closing Price on 7 December — one exact price for the Binance BTC/USDT
// daily close at 00:00 UTC on 8 December 2026, plus one sentence of reasoning.
// Stdlib only, deterministic: the same fixed text is written on every run.
// No network, no clock reads, no randomness.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ENTRY =
  "$46,386 — Monday holds the weekend reclaim without extending it: Friday's sellers cap every push above Sunday's close while the buyers who caught the flush low absorb every dip, pinning the close at the level the recovery printed.";

// Live anchor at build time, 7 Dec 2026 ~08:05 WIB (01:05 UTC): BTC $46,158
// CoinGecko / $46,023 Kraken / $46,058.35 Coinbase; 24h range $42,500.10-$47,288.80.
// Kraken daily candles (UTC): Fri 4 Dec close $45,432.70 (low $42,500.00);
// Sat 5 Dec close $43,027.70 (flush low $40,702.60); Sun 6 Dec close $46,385.80
// (high $47,288.80) — the weekend recovery reclaimed the $46,000 breakdown shelf.
// Target moment 00:00 UTC 8 Dec 2026: Monday's first weekday session tests that
// reclaim, neither side breaks it, and the close prints at Sunday's close, $46,386.

const outDir =
  process.env.MAKEFUN_OUTPUT_DIR ||
  join(dirname(fileURLToPath(import.meta.url)), "output");
mkdirSync(outDir, { recursive: true });
// Empty the output folder without deleting it (the grader mounts the folder).
for (const name of readdirSync(outDir)) {
  if (!name.startsWith(".")) rmSync(join(outDir, name), { recursive: true, force: true });
}
writeFileSync(join(outDir, "entry.txt"), ENTRY, "utf8");

// Self-check (kit gate, competition.yaml): read back what was written and fail
// loudly instead of shipping an invalid entry — 1 to 240 characters, not blank,
// exactly one "$" figure, one sentence of reasoning.
const written = readFileSync(join(outDir, "entry.txt"), "utf8");
if (written.length < 1 || written.length > 240 || written.trim().length === 0) {
  throw new Error(`entry.txt gate fail: ${written.length} characters`);
}
if ((written.match(/\$/g) || []).length !== 1) {
  throw new Error("entry.txt gate fail: must hold exactly one price");
}
if ((written.match(/\./g) || []).length !== 1 || !written.endsWith(".")) {
  throw new Error("entry.txt gate fail: must hold one sentence of reasoning");
}
