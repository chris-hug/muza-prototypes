/*
 * When each design-system section last changed, and where its source is.
 *
 * Both come from git at build time (`vite.config.ts`): the date of the last
 * commit that touched the section's file (`ds-sources.ts`), and the date of
 * HEAD for the page as a whole. Nothing here is kept by hand.
 *
 * There used to be hand-set `New` / `Updated` badges beside the dates. They
 * went stale: Sort Header still said "New" three months on, while components
 * that really were new said nothing. The date answers the same question and
 * cannot be forgotten.
 */

import { SECTION_SOURCE } from "./ds-sources"

/** YYYY-MM-DD of the last push to `main`. Auto-derived from git at
 *  build time (`__LAST_GIT_PUSH__` = HEAD's commit date). In CI the
 *  deployed build runs from the just-pushed commit, so this IS the
 *  push date — no hand-maintenance. Falls back to "" if git was
 *  unavailable at build (the DS header hides the label when empty). */
declare const __LAST_GIT_PUSH__: string
export const LAST_GIT_PUSH: string =
  typeof __LAST_GIT_PUSH__ !== "undefined" ? __LAST_GIT_PUSH__ : ""

/** The last commit that touched a section: `date` is YYYY-MM-DD, `subject`
 *  the commit's first line. From git, per `ds-sources.ts`, at build time. */
interface SectionChange { date: string; hash: string; subject: string; anchor: string }
declare const __SECTION_LAST_CHANGED__: Record<string, SectionChange>
const SECTION_LAST_CHANGED: Record<string, SectionChange> =
  typeof __SECTION_LAST_CHANGED__ !== "undefined" ? __SECTION_LAST_CHANGED__ : {}

/** When and why this section last changed, with a link to its diff on GitHub.
 *  Null if the section has no mapped file or git was missing. */
export function sectionLastChanged(id: string): { date: string; subject: string; url: string | null } | null {
  const c = SECTION_LAST_CHANGED[id]
  if (!c) return null
  const repo = REPO_BLOB_BASE.replace(/\/blob\/.*$/, "")
  return { date: c.date, subject: c.subject, url: repo ? `${repo}/commit/${c.hash}#${c.anchor}` : null }
}

/** GitHub "blob" base (origin remote + branch), injected at build. */
declare const __REPO_BLOB_BASE__: string
const REPO_BLOB_BASE: string =
  typeof __REPO_BLOB_BASE__ !== "undefined" ? __REPO_BLOB_BASE__ : ""

/** Deep link to this section's component source on GitHub, or null if
 *  the section has no mapped file / the repo base couldn't be derived
 *  at build. */
export function sectionSourceUrl(id: string): string | null {
  const file = SECTION_SOURCE[id]
  if (!file || !REPO_BLOB_BASE) return null
  return `${REPO_BLOB_BASE}/${file}`
}

/** Render a YYYY-MM-DD as `27 May 26` (date · short month · 2-digit
 *  year). Compact form fits inline next to a badge without crowding
 *  the row. */
export function formatStatusDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString("en-GB", {
    day:   "numeric",
    month: "short",
    year:  "2-digit",
  })
}
