/*
 * lib-check — the three things every doc check was writing for itself.
 *
 * `walk` existed four times (conformance, sync-usage, and twice in a row in
 * doc-numbers), each with its own extension filter; `sourceOf` twice, as the
 * same regex. Copies of a helper drift the way copies of a rule do: the
 * conformance walk skipped dot-folders and node_modules, the others did not,
 * and nothing said whether that was a decision. It is one function now, and
 * it always skips them.
 *
 * `todo` is the newer part. Each check prints a report written for reading
 * top to bottom, in its own shape. `npm run check:docs` (scripts/check-docs.mjs)
 * wants the same findings as ONE list to work through, so a check also hands
 * each finding over as an item — where, what, how to fix — and the runner
 * collects them. The printed report is unchanged; a check run on its own
 * writes no items at all.
 */

import { appendFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"

/** Every file under `dir` whose path matches `match`, depth first. */
export function* walk(dir, match) {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry.startsWith(".")) continue
    const p = join(dir, entry)
    if (statSync(p).isDirectory()) yield* walk(p, match)
    else if (match.test(p)) yield p
  }
}

/** The `source:` of a component page's front matter, or null. */
export const sourceOf = doc => /^source:\s*(\S+)/m.exec(doc)?.[1] ?? null

/**
 * Hand a finding to the runner. `where` is a path, with `:line` when the
 * check knows it; `what` is the finding in one line; `fix` is the next step.
 * Outside the runner (`CHECK_ITEMS` unset) this does nothing.
 */
export function todo(check, where, what, fix) {
  const file = process.env.CHECK_ITEMS
  if (file) appendFileSync(file, JSON.stringify({ check, where, what, fix }) + "\n")
}
