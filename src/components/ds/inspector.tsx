"use client"

/*
 * Inspector — which design-system component is this? Two jobs over one map:
 *   · Inspect: outline the documented component under the pointer; a click
 *     opens its section instead of doing what the control does.
 *   · Show: find a named component on the page and outline it.
 *
 * It finds components through React's own tree, not through markup: from a DOM
 * node up the fibers, until one's type is a component a doc page names as its
 * `source`. Compared by IDENTITY, never by name, because names are minified in
 * the build. So nothing has to be tagged by hand, and a component is found the
 * day its doc exists.
 *
 * The fiber key is React's internals. If an upgrade renames it, Inspect goes
 * quiet; the product does not depend on it.
 */

import * as React from "react"

import { componentDoc, documentedIds } from "@/lib/component-docs"
import { tellShell } from "@/lib/shell-messages"

const COMPONENT_DOCS = documentedIds().filter(id => id !== "README").map(id => componentDoc(id)!)

const MODULES = import.meta.glob(["/src/components/ui/*.tsx", "/src/components/app/*.tsx"], { eager: true }) as Record<string, Record<string, unknown>>

/** Component → section id. */
const SECTION_OF = new Map<unknown, string>()
for (const doc of COMPONENT_DOCS) {
  const exports = Object.entries(MODULES[`/${doc.source}`] ?? {})
    // A provider wraps the whole app and would answer for everything in it.
    .filter(([name]) => /^[A-Z]/.test(name) && !name.endsWith("Provider"))
  // A file can hold more than one documented thing (table.tsx) or a page
  // around it (purchases-view.tsx): the exports carrying the doc's own name
  // are the component. No such export: the file is.
  const prefix = doc.title.replace(/[^A-Za-z]/g, "").toLowerCase()
  const own = exports.filter(([name]) => name.toLowerCase().startsWith(prefix))
  const whole = doc.source?.includes("/ui/") || own.length === 0
  for (const [name, value] of whole ? exports : own) {
    if (own.some(([n]) => n === name) || !SECTION_OF.has(value)) SECTION_OF.set(value, doc.id)
  }
}
const TITLE = new Map(COMPONENT_DOCS.map(d => [d.id, d.title]))

interface Fiber { type: unknown; elementType: unknown; stateNode: unknown; return: Fiber | null }

function fiberOf(el: Element): Fiber | null {
  const key = Object.keys(el).find(k => k.startsWith("__reactFiber$"))
  return key ? (el as unknown as Record<string, Fiber>)[key] : null
}

const sectionOf = (f: Fiber) => SECTION_OF.get(f.type) ?? SECTION_OF.get(f.elementType)

/** The nearest documented component around `el`, and its outermost element. */
function componentAt(el: Element): { id: string; el: Element } | null {
  let box: Element = el
  for (let f = fiberOf(el); f; f = f.return) {
    if (f.stateNode instanceof Element) box = f.stateNode
    const id = sectionOf(f)
    if (id) return { id, el: box }
  }
  return null
}

const onScreen = (el: Element) => {
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"
}

/** The first visible instance of a section's component. */
function findOnPage(id: string): Element | null {
  // An open dialog first: its backdrop belongs to the same component, comes
  // earlier in the document and covers the whole window.
  for (const el of document.querySelectorAll("[role=dialog], [role=alertdialog]")) {
    for (let f = fiberOf(el); f; f = f.return) if (sectionOf(f) === id && onScreen(el)) return el
  }
  for (const el of document.body.querySelectorAll("*")) {
    let box: Element = el
    // Only up to the next element: its own pass covers the rest.
    for (let f = fiberOf(el); f; f = f.return) {
      if (f.stateNode instanceof Element && f.stateNode !== el) break
      if (sectionOf(f) === id && onScreen(box)) return box
    }
    box = el
  }
  return null
}

export default function Inspector({ inspect, show }: { inspect: boolean; show: string | null }) {
  const [hit, setHit] = React.useState<{ id: string; el: Element } | null>(null)
  const boxRef = React.useRef<HTMLDivElement>(null)

  // Show: look now, and keep looking. Many components only exist once a menu
  // or dialog is open, and the outline should appear when it is.
  React.useEffect(() => {
    if (!show || inspect) return
    const look = () => {
      const el = findOnPage(show)
      if (!el) return
      clearInterval(timer)
      el.scrollIntoView({ block: "center" })
      setHit({ id: show, el })
      tellShell({ type: "muza:shown", id: show })
    }
    const timer = setInterval(look, 400)
    look()
    // The first press ends it: from then on this is just the app again.
    const clear = () => setHit(null)
    document.addEventListener("pointerdown", clear, true)
    return () => { clearInterval(timer); document.removeEventListener("pointerdown", clear, true); setHit(null) }
  }, [show, inspect])

  React.useEffect(() => {
    if (!inspect) return
    const pick = (e: Event) => e.target instanceof Element ? componentAt(e.target) : null
    const move = (e: Event) => setHit(prev => {
      const next = pick(e)
      return next && prev?.el === next.el && prev.id === next.id ? prev : next
    })
    const block = (e: Event) => { e.preventDefault(); e.stopPropagation() }
    const click = (e: Event) => {
      block(e)
      const picked = pick(e)
      if (picked) tellShell({ type: "muza:open-section", id: picked.id })
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      block(e)
      tellShell({ type: "muza:inspect-off" })
    }
    const leave = () => setHit(null)
    // `window`, capturing: before any handler of the app, and of anything
    // that closes on an outside press, so an open dialog can be inspected.
    const PRESS = ["pointerdown", "pointerup", "mousedown", "mouseup"]
    window.addEventListener("pointermove", move, true)
    window.addEventListener("click", click, true)
    window.addEventListener("keydown", key, true)
    document.documentElement.addEventListener("pointerleave", leave)
    PRESS.forEach(t => window.addEventListener(t, block, true))
    return () => {
      window.removeEventListener("pointermove", move, true)
      window.removeEventListener("click", click, true)
      window.removeEventListener("keydown", key, true)
      document.documentElement.removeEventListener("pointerleave", leave)
      PRESS.forEach(t => window.removeEventListener(t, block, true))
      setHit(null)
    }
  }, [inspect])

  // Follows its element every frame: the page scrolls and dialogs move under
  // it, and there is no event for "this box is somewhere else now".
  React.useLayoutEffect(() => {
    if (!hit) return
    let frame = 0
    const place = () => {
      const box = boxRef.current
      if (!hit.el.isConnected) { setHit(null); return }
      if (box) {
        const r = hit.el.getBoundingClientRect()
        box.style.transform = `translate(${r.left}px, ${r.top}px)`
        box.style.width = `${r.width}px`
        box.style.height = `${r.height}px`
        box.dataset.label = r.top < 28 ? "inside" : "above"
      }
      frame = requestAnimationFrame(place)
    }
    place()
    return () => cancelAnimationFrame(frame)
  }, [hit])

  if (!hit) return null
  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      className="group/inspect pointer-events-none fixed left-0 top-0 z-[9999] rounded-xs outline-2 outline-offset-2 outline-primary"
    >
      <span className="absolute left-0 whitespace-nowrap rounded-xs bg-primary px-2 py-0.5 text-2xsmall text-primary-foreground group-data-[label=above]/inspect:-top-7 group-data-[label=inside]/inspect:top-0">
        {TITLE.get(hit.id) ?? hit.id}
      </span>
    </div>
  )
}
