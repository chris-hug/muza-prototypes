/*
 * api-surface — what a component file lets a caller choose: its cva variant
 * values, the string-literal options of its props, and the props its
 * components destructure. Shared by doc-sweep (is each one documented?) and
 * sync-usage (where is each one used?), so the two cannot disagree about
 * what a component's surface is.
 *
 * Read from source text, not from types: the question is "what did someone
 * write into this file", and a regex answers that without a compiler. It
 * misses props that are only spread through (`...props`) — those belong to
 * the primitive underneath, and its docs.
 */

/** Strip comments, keep strings. */
export const stripComments = src =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1")

/** Text of the `{ … }` that starts at `open` (index of the `{`). */
function block(code, open) {
  let depth = 0, quote = null
  for (let i = open; i < code.length; i++) {
    const c = code[i]
    if (quote) { if (c === "\\") i++; else if (c === quote) quote = null; continue }
    if (c === '"' || c === "'" || c === "`") { quote = c; continue }
    if (c === "{") depth++
    else if (c === "}" && --depth === 0) return code.slice(open + 1, i)
  }
  return ""
}

/** Keys written at the top level of an object literal's text. */
function topKeys(text) {
  const keys = []
  let depth = 0, quote = null, atKey = true, i = 0
  while (i < text.length) {
    const c = text[i]
    if (quote) { if (c === "\\") i++; else if (c === quote) quote = null; i++; continue }
    if (depth === 0 && atKey) {
      const m = /^\s*(?:"([\w-]+)"|'([\w-]+)'|([A-Za-z_$][\w$]*))\s*:/.exec(text.slice(i))
      if (m) { keys.push({ key: m[1] ?? m[2] ?? m[3], at: i + m[0].length }); i += m[0].length; atKey = false; continue }
    }
    if (c === '"' || c === "'" || c === "`") quote = c
    else if (c === "{" || c === "[" || c === "(") depth++
    else if (c === "}" || c === "]" || c === ")") depth--
    else if (c === "," && depth === 0) atKey = true
    i++
  }
  return keys
}

/** { group: [value, …] } for every `variants: { … }` in the file. */
export function cvaVariants(code) {
  const out = {}
  for (const m of code.matchAll(/\bvariants\s*:\s*\{/g)) {
    const body = block(code, m.index + m[0].length - 1)
    for (const g of topKeys(body)) {
      const open = body.indexOf("{", g.at)
      if (open < 0 || /\S/.test(body.slice(g.at, open))) continue
      const values = topKeys(block(body, open)).map(k => k.key)
      out[g.key] = [...new Set([...(out[g.key] ?? []), ...values])]
    }
  }
  return out
}

/** { prop: [literal, …] } for props typed as a union of string literals. */
export function literalProps(code) {
  const out = {}
  for (const m of code.matchAll(/\b([a-z][A-Za-z0-9]*)\??\s*:\s*((?:"[\w-]+"\s*\|\s*)+"[\w-]+")/g)) {
    out[m[1]] = [...new Set([...(out[m[1]] ?? []), ...m[2].match(/"([\w-]+)"/g).map(s => s.slice(1, -1))])]
  }
  return out
}

const NOT_API = new Set(["className", "children", "props", "ref", "key", "style", "render"])

/** Props a top-level component function destructures: { Component: [prop, …] }. */
export function destructuredProps(code) {
  const out = {}
  for (const m of code.matchAll(/^(?:export\s+)?(?:default\s+)?function\s+([A-Z]\w*)\s*\(\s*\{/gm)) {
    const body = block(code, m.index + m[0].length - 1)
    const names = []
    let depth = 0
    for (const part of body.split(/,(?![^{[(]*[}\])])/)) {
      const n = /^\s*(?:\.\.\.)?([A-Za-z_$][\w$]*)/.exec(part)
      if (n && !part.trim().startsWith("...") && !NOT_API.has(n[1])) names.push(n[1])
    }
    if (names.length) out[m[1]] = [...new Set(names)]
  }
  return out
}
