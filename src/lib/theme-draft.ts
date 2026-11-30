/*
 * theme-draft — the one "unsaved changes" state of the prototyper's themer.
 *
 * Two places edit colours: the token table (any primitive, typed into its
 * cell) and the ramp controller (curves and pinned steps). Both are ONE
 * draft: the header shows it, Save writes it, Discard drops it. Before this,
 * each kept its own state; the table's edits could not be saved at all, and
 * the only Save sat below the table, out of sight while editing in it.
 *
 *   tokenEdits   primitive → value typed into the token table. Applied live as
 *                inline custom properties on <html>, and part of the saved
 *                theme (`overrides`).
 *   rampDirty    whether the ramp controller differs from the theme it loaded.
 *   actions      save / discard, registered by the ramp controller (it owns
 *                the theme name and the ramps), so the header can call them.
 *
 * A module-level store read through useSyncExternalStore, so the header, the
 * table and the controller see the same draft without a provider around them.
 */

import * as React from "react"

/** What the ramp controller hands the shared footer: the theme's whole bar
 *  (which theme, history, name, CSS) besides Save and Discard. The controller
 *  owns this state; the token table's footer is where it is shown, so there
 *  is one bar, docked to the table, instead of two. */
export interface DraftActions {
  save: () => Promise<void>
  discard: () => void
  name: string
  setName: (name: string) => void
  themes: Array<{ name: string; label: string }>
  activeTheme: string
  loadTheme: (name: string) => void
  copyCss: () => void
  /** A line of feedback after a save ("wrote …"), or empty. */
  saved: string
}

interface Draft {
  tokenEdits: Record<string, string>
  /** The overrides the current theme was loaded or saved with. */
  baseEdits: Record<string, string>
  rampDirty: boolean
  actions: DraftActions | null
  /** Steps Undo / Redo can take — across BOTH editors, see `history`. */
  canUndo: number
  canRedo: number
}

/* ONE history for both editors, in the order things happened. Undo used to
   be the ramp controller's alone, so an edit typed into the table could not
   be undone — the arrows sat greyed out next to "1 value changed". A table
   step stores the edits before and after; a ramp step is a marker, and the
   controller keeps its own state stack and is asked to step it. Typing into
   one field is ONE step: keystrokes on the same token within a second and a
   half fold into the entry already on top. */
type Entry =
  | { kind: "edits"; before: Record<string, string>; after: Record<string, string>; token?: string; at: number }
  | { kind: "ramp" }

/* Kept on `globalThis`, not in module scope. A hot reload re-runs this
   module; with module-scope state the reloaded table and the not-reloaded
   controller held two different stores — the bar lost its Save, the header
   said "Review in Tokens" on the Tokens tab — and unsaved edits vanished. One
   object that outlives the module keeps them one draft. */
interface Store {
  draft: Draft
  listeners: Set<() => void>
  past: Entry[]
  future: Entry[]
  ramp: { undo: () => void; redo: () => void } | null
}
const G = globalThis as unknown as { __muzaThemeDraft?: Store }
const store: Store = (G.__muzaThemeDraft ??= {
  draft: { tokenEdits: {}, baseEdits: {}, rampDirty: false, actions: null, canUndo: 0, canRedo: 0 },
  listeners: new Set(),
  past: [],
  future: [],
  ramp: null,
})
const listeners = store.listeners
const emit = (next: Draft) => {
  store.draft = { ...next, canUndo: store.past.length, canRedo: store.future.length }
  listeners.forEach(l => l())
}

function applyEdits(next: Record<string, string>) {
  for (const t of Object.keys(store.draft.tokenEdits)) if (!(t in next)) style().removeProperty(`--${t}`)
  for (const [t, v] of Object.entries(next)) style().setProperty(`--${t}`, v)
}

function record(before: Record<string, string>, after: Record<string, string>, token?: string) {
  const top = store.past[store.past.length - 1]
  const now = Date.now()
  if (token && top?.kind === "edits" && top.token === token && now - top.at < 1500) {
    top.after = after
    top.at = now
  } else {
    store.past.push({ kind: "edits", before, after, token, at: now })
  }
  store.future = []
}

const style = () => document.documentElement.style

export const themeDraft = {
  get: () => store.draft,
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l) } },

  /** A value typed into the token table. */
  setTokenEdit(token: string, value: string) {
    style().setProperty(`--${token}`, value)
    const after = { ...store.draft.tokenEdits, [token]: value }
    record(store.draft.tokenEdits, after, token)
    emit({ ...store.draft, tokenEdits: after })
  },

  /** Undo ONE row: back to what the theme declares (its own override, or
   *  the stylesheet when it has none). */
  revertTokenEdit(token: string) {
    const next = { ...store.draft.tokenEdits }
    const base = store.draft.baseEdits[token]
    if (base != null) { next[token] = base; style().setProperty(`--${token}`, base) }
    else { delete next[token]; style().removeProperty(`--${token}`) }
    record(store.draft.tokenEdits, next)
    emit({ ...store.draft, tokenEdits: next })
  },

  /** Replace every table edit — loading a theme, discarding, after a save. */
  setTokenEdits(next: Record<string, string>, base = store.draft.baseEdits) {
    applyEdits(next)
    emit({ ...store.draft, tokenEdits: next, baseEdits: base })
  },

  /** The ramp controller changed its state: a step in the shared history. */
  pushRamp() {
    store.past.push({ kind: "ramp" })
    store.future = []
    emit(store.draft)
  },

  /** The ramp controller's own stepper, so Undo can reach into it. */
  registerRamp(ramp: Store["ramp"]) { store.ramp = ramp },

  /** Loading a theme, Discard, Save: a new starting point, nothing to undo. */
  clearHistory() {
    store.past = []
    store.future = []
    emit(store.draft)
  },

  undo() {
    const e = store.past.pop()
    if (!e) return
    if (e.kind === "edits") applyEdits(e.before)
    else store.ramp?.undo()
    store.future.push(e)
    emit(e.kind === "edits" ? { ...store.draft, tokenEdits: e.before } : store.draft)
  },

  redo() {
    const e = store.future.pop()
    if (!e) return
    if (e.kind === "edits") applyEdits(e.after)
    else store.ramp?.redo()
    store.past.push(e)
    emit(e.kind === "edits" ? { ...store.draft, tokenEdits: e.after } : store.draft)
  },

  setRampDirty(rampDirty: boolean) {
    if (rampDirty !== store.draft.rampDirty) emit({ ...store.draft, rampDirty })
  },

  register(actions: DraftActions | null) {
    emit({ ...store.draft, actions })
  },
}

const sameEdits = (a: Record<string, string>, b: Record<string, string>) =>
  JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort())

/** Is there anything to save? Ramps changed, or table edits differ from the
 *  theme's own overrides. */
export function isDirty(d: Draft = store.draft): boolean {
  return d.rampDirty || !sameEdits(d.tokenEdits, d.baseEdits)
}

/** Does this row differ from the theme it belongs to? */
export function isTokenChanged(d: Draft, token: string): boolean {
  return d.tokenEdits[token] !== d.baseEdits[token]
}

export function useThemeDraft(): Draft {
  return React.useSyncExternalStore(themeDraft.subscribe, themeDraft.get, themeDraft.get)
}
