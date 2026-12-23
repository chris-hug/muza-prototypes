"use client"

/*
 * Muza design system — dedicated route with its own minimal shell.
 * Left sidebar carries the grouped section nav (synced to the
 * `?section=…` URL param so deep links are shareable); main area
 * renders the existing `ExploreView` kitchen sink with its inline
 * chip-nav suppressed.
 *
 * The header holds the App | System switch and "App only", which leaves the
 * shell, so the docs never trap the user away from the product. The light/dark
 * switch sits at its far end — the
 * app's real theme, since every section here is a claim about how something
 * looks and half of those are only checkable in the other mode.
 */

import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"
import { Maximize2, SquareMousePointer, PanelRightClose, PanelRightOpen, Search } from "lucide-react"

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RampController } from "@/components/ds/ramp-controller"
import { Button } from "@/components/ui/button"
import { ThemeSwitch } from "@/components/ds/theme-switch"
import { useResizableWidth } from "@/lib/use-resizable-width"
import { cn } from "@/lib/utils"
import { readAppPlace, rememberAppPlace } from "@/lib/app-place"
import { componentDoc } from "@/lib/component-docs"
import type { AppMessage, ShellState } from "@/lib/shell-messages"
import { Toggle } from "@/components/ui/toggle"
import { ToggleGroup } from "@/components/ui/toggle-group"
import { Input } from "@/components/ui/input"
import { ExploreView } from "./home"
import { SectionFilter, ShowInApp } from "./section-filter"
import { useThemeDraft, isDirty } from "@/lib/theme-draft"
import { Save } from "lucide-react"

// Section groupings. The label has to match the section id used in
// home.tsx (lowercase + whitespace → dashes), which the `idFor`
// helper takes care of.
// Group order + within-group order match the actual section order
// in `ExploreView` so the scroll-spy and click-to-scroll behave
// predictably (no "click later item, jump earlier in the doc").
// `Checkbox & Radio` matches the section title — label "Checkbox"
// alone would silently still resolve to the same id but reads
// inaccurately.
const GROUPS: ReadonlyArray<{ title: string; items: ReadonlyArray<string> }> = [
  { title: "Foundations",      items: ["Responsive", "Colors", "Typography"] },
  { title: "Atoms",            items: ["Button", "Split Button", "Toggle", "ToggleGroup", "Toolbar", "Badge", "Status Badge", "Order Status Badge", "Purchased Badge", "Chips"] },
  { title: "Inputs",           items: ["Input", "Chip Input", "File Field", "NumberField", "Select", "MultiSelect", "SingleSelect", "Combobox", "Menu", "Detail Menu", "Nav Row", "NavigationMenu", "DatePicker", "Checkbox & Radio", "Select Track", "Radio Card", "Switch", "Slider"] },
  { title: "Indicators",       items: ["Progress", "Meter", "Spinner", "Top Progress Bar", "Offline Banner", "Stepper", "Gallery Dots", "Separator", "Avatar", "User Avatar"] },
  { title: "Containers",       items: ["Tabs", "Tooltip", "Collapsible", "Accordion"] },
  { title: "Cards & lists",    items: ["Album Card", "Artist Card", "Playlist Card", "Cover Play Button", "Song List Item", "Media List Item", "Search", "Card Rail", "Song Rail", "Product Card", "Release Shop", "Release Card", "Checkout Card"] },
  { title: "Page composition", items: ["Media Header", "Artist Header", "Mobile Header", "Footer Nav", "Page Section", "Items"] },
  { title: "Overlays",         items: ["Alerts", "AlertDialog", "Dialog", "Purchase Album Dialog", "Paywall", "Login", "Credits Dialog", "Drawer", "Toast"] },
  { title: "Utility",          items: ["Skeleton", "Popover", "Table", "Sort Header", "List Table", "Bulk Action Bar", "Pagination", "Command", "OTP Input", "Form"] },
  { title: "Player",           items: ["Player Bar", "Player Overlay"] },
]

// A handful of section ids don't follow the dasherise-the-label
// convention. Map them explicitly so the sidebar click + scroll-spy
// resolve to real anchors.
const ID_OVERRIDES: Record<string, string> = {
  "Detail Menu":      "detail-more-button",
  "Checkbox & Radio": "checkbox",
  "Card Rail":        "card-rail",
  "MultiSelect":      "multi-select",
  "SingleSelect":     "single-select",
  "User Avatar":      "user-avatar",
  "Purchased Badge":  "purchased-badge",
}
const idFor = (label: string) =>
  ID_OVERRIDES[label] ?? label.toLowerCase().replace(/\s+/g, "-")

/* ── Components tab ───────────────────────────────────────────────────────
 * The kitchen sink and its nav, unchanged in substance: grouped list, search,
 * scroll-spy. What it lost is its chrome — the back button and
 * the light switch moved up into the prototyper's header, where they belong to
 * the window rather than to one of its tabs. */
function ComponentsTab({ target }: { target: string | null }) {
  const navRef  = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLElement>(null)
/*
 * Search aliases — what a section is CALLED in the sidebar is not always what
 * you would type looking for it.
 *
 * The case that prompted this: the sheet is filed under "Drawer" (the base-ui
 * primitive it is built on) while the component you import is `Sheet`, so
 * typing the name of the thing found nothing. Rather than renaming the section
 * and breaking its doc, its anchor and every link into it, the search learns
 * the other words for it.
 *
 * Keep these to real synonyms and to the CODE name — this is a search box, not
 * a tag system.
 */
const ALIASES: Record<string, string[]> = {
  /* Three different things in this app are a bottom sheet, and none of
     them is called one in the sidebar. */
  Drawer:            ["sheet", "bottom sheet", "modal"],
  "Detail Menu":     ["sheet", "bottom sheet", "more", "overflow", "..."],
  Menu:              ["sheet", "bottom sheet", "dropdown", "context menu"],
  Dialog:            ["modal"],
  AlertDialog:       ["confirm", "destructive"],
  "Song List Item":  ["row", "track"],
  "Media List Item": ["row"],
  Toast:             ["snackbar", "notification"],
  Combobox:          ["autocomplete", "typeahead"],
  MultiSelect:       ["tags", "chips"],
  Chips:             ["tag", "filter"],
  Meter:             ["gauge"],
  Spinner:           ["loader", "loading"],
  Skeleton:          ["placeholder", "loading"],
  Popover:           ["tooltip", "flyout"],
  "Cover Play Button": ["artwork", "thumb"],
}

  const [activeId, setActiveId] = useState<string>(() =>
    typeof window === "undefined" ? "colors" : (new URL(window.location.href).hash.slice(1) || "colors")
  )
  // Component search — filters the sidebar nav by label (case-insensitive
  // substring). Enter jumps to the first match.
  const [query, setQuery] = useState("")
  const q = query.trim().toLowerCase()
  const matches = (item: string) =>
    !q || item.toLowerCase().includes(q) || (ALIASES[item] ?? []).some(a => a.includes(q))
  const firstMatchId = () => {
    for (const g of GROUPS) for (const item of g.items) if (matches(item)) return idFor(item)
    return null
  }

  // Sync scroll → active sidebar item. Each <Section> gets `scroll-mt-6`
  // (set inside home.tsx) so anchored scrolls don't tuck under the topbar.
  //
  // This reads rects on scroll rather than using an IntersectionObserver,
  // and the reason is the page itself: a section here is several Examples
  // tall, routinely taller than any band an observer could sensibly watch.
  // So two sections overlap the band for most of a scroll, and an observer
  // can only answer which of them ENTERED first — never which one you are
  // reading. That showed as a highlight one section behind the page: with
  // Tabs at the top of the screen the sidebar still said User Avatar,
  // because User Avatar's tail had not cleared the band yet.
  //
  // The reading line answers it directly: the active section is the LAST
  // one whose top has passed it.
  //
  // Deliberately NOT coalesced through requestAnimationFrame. The browser
  // already caps scroll events at one per frame, so rAF batches nothing that
  // was not batched — it only defers the read by a frame and adds a second
  // way to stall. Reading ~78 rects is one forced layout, once a frame.
  //
  // `visibilitychange` is listened to for the case rAF would have made
  // permanent: a tab throttled to a couple of frames a second drops most of
  // its scroll events, so whatever it last managed to compute is stale by
  // the time the reader looks. Recomputing on the way back fixes it.
  useEffect(() => {
    const scroller = mainRef.current
    if (!scroller) return
    const ids = GROUPS.flatMap(g => g.items.map(idFor))

    const recalc = () => {
      // The line sits just under the topbar — a section counts as "the one
      // being read" from the moment its heading reaches it.
      const line = scroller.getBoundingClientRect().top + 96
      // The deepest heading that has passed the line — "deepest" by rect,
      // not by list position, so this does not quietly depend on GROUPS
      // being in the same order as the sections in `ExploreView`.
      let current: string | null = null
      let best = -Infinity
      for (const id of ids) {
        const top = document.getElementById(id)?.getBoundingClientRect().top
        if (top == null || top > line || top <= best) continue
        best = top
        current = id
      }
      // Above the first heading, the first section is the honest answer.
      setActiveId(current ?? ids[0])
    }

    recalc()
    scroller.addEventListener("scroll", recalc, { passive: true })
    window.addEventListener("resize", recalc)
    // A tab that was throttled while the reader scrolled elsewhere comes
    // back with the right answer instead of the last one it managed.
    document.addEventListener("visibilitychange", recalc)
    return () => {
      scroller.removeEventListener("scroll", recalc)
      window.removeEventListener("resize", recalc)
      document.removeEventListener("visibilitychange", recalc)
    }
  }, [])

  // Keep the active item visible inside the nav, which is its own scroll
  // area and taller than the sidebar. Without this the highlight is correct
  // and invisible — the reader scrolls the page and has to hunt the sidebar
  // to find out where they are, which is the one job this list has.
  //
  // Scrolled by hand rather than with `scrollIntoView`: that walks every
  // scrollable ancestor, so it would drag the CONTENT pane along with it and
  // fight the scroll that triggered this in the first place.
  useEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const el = nav.querySelector<HTMLElement>(`[data-nav-id="${CSS.escape(activeId)}"]`)
    if (!el) return
    const navBox = nav.getBoundingClientRect()
    const box = el.getBoundingClientRect()
    const pad = 48 // keep a couple of neighbours in view on either side
    if (box.top < navBox.top + pad) {
      nav.scrollTop -= navBox.top + pad - box.top
    } else if (box.bottom > navBox.bottom - pad) {
      nav.scrollTop += box.bottom - (navBox.bottom - pad)
    }
  }, [activeId])

  // Opened for one section (picked in Inspect). Twice, because the sections
  // above it are still settling their heights on the first pass.
  useEffect(() => {
    if (!target) return
    const jump = () => document.getElementById(target)?.scrollIntoView({ block: "start" })
    jump()
    const id = setTimeout(jump, 400)
    return () => clearTimeout(id)
  }, [target])

  const goto = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: "smooth", block: "start" })
    history.replaceState(null, "", `#${id}`)
    setActiveId(id)
  }

  return (
    <div className="flex h-full w-full min-h-0">
      {/* The component nav is the tab's OWN column, not the shell's sidebar —
          that slot belongs to the themer now. */}
      <aside className="shrink-0 w-60 border-r border-border bg-background flex flex-col min-h-0">
        {/* Top — back link, title, component search.
            Borderless / minimal; the nav below carries its own spacing. */}
        <div className="shrink-0 px-4 pt-6 pb-4 flex flex-col gap-4 border-b border-border">
          {/* Component search — the catalogue's own `Input`, which already
              draws the leading glyph and the clear button. This used to be a
              hand-built copy: an absolutely positioned `Search`, a bespoke ✕,
              and its own paddings. */}
          <Input
            value={query}
            onChange={e => setQuery(e.target.value)}
            onClear={() => setQuery("")}
            onKeyDown={e => { if (e.key === "Enter") { const id = firstMatchId(); if (id) goto(id) } }}
            placeholder="Search components"
            aria-label="Search components"
            startIcon={<Search />}
          />
        </div>

        {/* Grouped section nav. */}
        <nav ref={navRef} className="flex-1 overflow-y-auto py-2 px-2">
          {!GROUPS.some(g => g.items.some(matches)) && (
            <p className="px-3 py-4 text-xsmall text-muted-foreground">No components match “{query}”.</p>
          )}
          {GROUPS.map(group => {
            const visibleItems = group.items.filter(matches)
            if (visibleItems.length === 0) return null
            return (
            <div key={group.title} className="mb-4 last:mb-0">
              <p className="text-2xsmall font-normal text-muted-foreground px-3 pt-3 pb-1">
                {group.title}
              </p>
              <ul className="flex flex-col">
                {visibleItems.map(item => {
                  const id = idFor(item)
                  const isActive = activeId === id
                  return (
                    <li key={item}>
                      <button
                        type="button"
                        data-nav-id={id}
                        onClick={() => goto(id)}
                        className={
                          "w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-xsmall font-normal text-foreground transition-colors " +
                          (isActive
                            ? "bg-secondary"
                            : "hover:bg-muted")
                        }
                      >
                        <span className="truncate">{item}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
            )
          })}
        </nav>
      </aside>

      {/* Content */}
      <main ref={mainRef} className="flex-1 min-w-0 overflow-auto">
        {/* The foundations have their own tabs now, so the catalogue leaves
            them out — one section, one home. */}
        <SectionFilter.Provider value={id => !FOUNDATION_IDS.has(id)}>
          <ExploreView showHero={false} showQuickNav={false} />
        </SectionFilter.Provider>
      </main>
    </div>
  )
}

/* ── The prototyper ───────────────────────────────────────────────────────
 *
 * Its own application, not a page of the product: a narrow header — App |
 * System · tabs · App only · themer toggle · light switch — one view's worth of
 * content, and a themer down the right that folds away.
 *
 * **App and System are two views of one product**, so they are a switch and not
 * a link. This used to be a back arrow beside the words "muza prototyper", plus
 * a fifth tab called Product: the arrow said "previous page" about something
 * that is a different view, and the same place had two doors. Each view keeps
 * its place while you are in the other.
 *
 * **"App only" leaves the shell** for the product with nothing around it, on
 * the page the App view was showing. That bare product is what `/` serves and
 * what gets shared; this shell is only ever opened on purpose.
 *
 * The four tabs belong to System, in the order a design system gets asked:
 * what the type does, how space is measured, what the tokens are, what the
 * components look like. App is the test that counts: what all of it does to
 * the product.
 *
 * **The themer is a sidebar, not a section.** Colour is not a topic you visit;
 * it is a setting you hold while looking at something else. Parked at the side
 * it stays put across both views, so a hue can be dragged while the
 * Components tab or the app is on screen. That is the whole reason to
 * build this shell instead of leaving the controller inside the Colors
 * section, where it could only ever recolour itself.
 *
 * It sits on the RIGHT and folds away. On the left it pushed every tab's
 * reading edge across the screen and could not be put down: a colour tool you
 * reach for now and then was taking the place of the page you came to read.
 *
 * **App is an iframe**, and deliberately. The product has its own shell —
 * sidebar, top bar, player — and nesting that inside this one would fight for
 * the same edges. An iframe gives it its own window, and because it is
 * same-origin the themer writes its variables into that document too, so the
 * theme is live in the real app rather than in a preview of it.
 *
 * The frame is loaded with `?embed=1`, and that flag closes a loop: inside the
 * product, "Design system" opens this shell — which, in a frame, would be
 * a shell inside a shell, and again, and again. An embedded product
 * hides that entry, because the shell is already the thing around it.
 */

const TABS = [
  { id: "typography", label: "Typography",           sections: (id: string) => id === "typography" },
  { id: "layout",     label: "Layout and Spacings",  sections: (id: string) => id === "responsive" || id === "page-section" },
  { id: "tokens",     label: "Tokens",               sections: (id: string) => id === "colors" },
  { id: "components", label: "Components",           sections: null },
] as const

/** `product` is the App view. It keeps its old name in `?tab=` because links
 *  to it exist. */
type SystemTab = typeof TABS[number]["id"]
type TabId = SystemTab | "product"

const isTab = (id: string | null): id is TabId => id === "product" || TABS.some(t => t.id === id)

/** The sections that belong to a tab of their own, so the catalogue can skip
 *  them. Derived from the tab list rather than typed twice. */
const FOUNDATION_IDS = new Set(
  ["typography", "responsive", "page-section", "colors"],
)

/* The themer's own drag handle — on its LEFT edge, since the panel is docked
 * right. Same shape as the playlist editor's: a 6px strip that tints on hover,
 * holds its tint while dragging, and snaps back to the default on a
 * double-click. */
function ResizeHandle({ onPointerDown, reset, resizing }: {
  onPointerDown: (e: React.PointerEvent) => void
  reset: () => void
  resizing: boolean
}) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the themer"
      onPointerDown={onPointerDown}
      onDoubleClick={reset}
      className={cn(
        "absolute inset-y-0 left-0 z-20 w-1.5 cursor-col-resize state-fade",
        "hover:bg-secondary",
        resizing && "bg-secondary-hover",
      )}
    />
  )
}

export default function Prototyper() {
  const [params, setParams] = useSearchParams()
  const themer = useResizableWidth({
    storageKey: "muza:prototyper-themer-width",
    min: 280,
    max: 640,
    maxViewportShare: 0.5,
    edge: "left",
  })
  // Folded or open, remembered like its width. FOLDED by default (Nov 2026):
  // open, it took a third of the page from the components being read, and
  // the toggle in the tab bar says it is there. Only an explicit "open"
  // ("1") opens it.
  const [themerOpen, setThemerOpen] = useState(() => {
    try { return window.localStorage.getItem("muza:prototyper-themer-open") === "1" } catch { return false }
  })
  const toggleThemer = () => setThemerOpen(open => {
    try { window.localStorage.setItem("muza:prototyper-themer-open", open ? "0" : "1") } catch { /* private mode */ }
    return !open
  })

  /* The tab is REACT state that seeds itself from the URL, not state read back
     out of the URL on every render. Both this shell and the product's own
     `navigate()` write to the same query string, and a value that is only ever
     read back is at the mercy of whoever writes last — which is exactly what
     happened: clicking a tab set `?tab=`, the next write from the shell around
     it dropped the parameter, and the tab snapped back. The URL is kept in
     step as an effect, so a deep link still works and a lost write costs the
     address bar rather than the interface. */
  const [tab, setTabState] = React.useState<TabId>(
    () => { const t = params.get("tab"); return isTab(t) ? t : "components" },
  )
  const inApp = tab === "product"
  // The System tab to come back to from App.
  const systemTab = useRef<SystemTab>("components")
  if (tab !== "product") systemTab.current = tab
  // Once opened, the App frame stays mounted behind System, so an open dialog
  // or a scroll position is still there when you switch back.
  const [appOpened, setAppOpened] = useState(inApp)
  if (inApp && !appOpened) setAppOpened(true)

  React.useEffect(() => {
    if (params.get("tab") === tab) return
    setParams(prev => {
      const p = new URLSearchParams(prev)
      p.set("tab", tab)
      if (tab !== "components") p.delete("section")
      return p
    }, { replace: true })
  }, [tab, params, setParams])

  const setTab = (next: TabId) => { setTarget(null); setTabState(next) }

  /* App ⇄ System, about one component: see `shell-messages`. */
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [inspect, setInspect] = useState(false)
  const [show, setShow] = useState<{ id: string; title: string; label: string; found: boolean } | null>(null)
  // Starts from the link's `#section`: writing `?tab=` below drops the hash.
  const [target, setTarget] = useState<string | null>(() =>
    typeof window === "undefined" ? null : window.location.hash.slice(1) || null)
  const showId = show?.id ?? null

  useEffect(() => {
    const send = () => frameRef.current?.contentWindow?.postMessage(
      { type: "muza:shell", inspect, show: showId } satisfies ShellState, window.location.origin)
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || !frameRef.current || e.source !== frameRef.current.contentWindow) return
      const message = e.data as AppMessage
      if (message.type === "muza:ready") send()
      else if (message.type === "muza:inspect-off") setInspect(false)
      else if (message.type === "muza:shown") setShow(s => s && s.id === message.id ? { ...s, found: true } : s)
      else if (message.type === "muza:open-section") {
        setInspect(false)
        setTarget(message.id)
        setTabState(FOUNDATION_IDS.has(message.id) ? "layout" : "components")
      }
    }
    window.addEventListener("message", onMessage)
    send()
    return () => window.removeEventListener("message", onMessage)
  }, [inspect, showId])

  // Escape ends Inspect wherever the focus is. In the frame its own window
  // hears it; right after pressing the button the focus is still up here.
  useEffect(() => {
    if (!inspect) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setInspect(false) }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [inspect])

  const showInApp = (id: string, usage: { label: string; href: string }) => {
    const place = new URL(usage.href, window.location.origin).searchParams
    // Before the frame mounts it reads its place; after, it is sent there.
    rememberAppPlace(place)
    setInspect(false)
    setShow({ id, title: componentDoc(id)?.title ?? id, label: usage.label, found: false })
    setTab("product")
    place.set("embed", "1")
    frameRef.current?.contentWindow?.location.assign(`/?${place}`)
  }

  const leaveShell = () => setParams(readAppPlace(), { replace: true })

  const active = TABS.find(t => t.id === tab)

  return (
    <div className="flex h-svh w-full flex-col bg-background">
      {/* ── Header ── */}
      <header className="h-14 shrink-0 border-b border-border flex items-center gap-3 px-3">
        <ToggleGroup
          value={[inApp ? "app" : "system"]}
          onValueChange={values => {
            if (values[0]) setTab(values[0] === "app" ? "product" : systemTab.current)
          }}
          aria-label="View"
          className="shrink-0"
        >
          <Toggle value="app">App</Toggle>
          <Toggle value="system">System</Toggle>
        </ToggleGroup>

        {!inApp && (
        <Tabs value={tab} onValueChange={v => setTab(v as TabId)} className="min-w-0">
          <TabsList variant="line" autoCenter={false} className="h-14 gap-1 border-0">
            {TABS.map(t => (
              <TabsTrigger key={t.id} value={t.id} className="flex-none">{t.label}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        )}

        {/* What you were sent here to look at. A component inside a menu or a
            dialog is not there yet, and the label says where to open it. */}
        {inApp && show && !inspect && (
          <p className="min-w-0 truncate text-xsmall text-muted-foreground">
            <span className="text-foreground">{show.title}</span>
            {show.found ? ` · ${show.label}` : ` · not on screen yet. Find it in: ${show.label}`}
          </p>
        )}

        <ThemeDraftStatus onReview={() => setTab("tokens" as TabId)} />

        {inApp && (
          <Button
            variant={inspect ? "secondary" : "ghost"}
            size="sm"
            onClick={() => { setShow(null); setInspect(v => !v) }}
            aria-pressed={inspect}
            aria-label="Inspect"
            title="Point at a component to see its name, click to open its page"
            className="shrink-0"
          >
            <SquareMousePointer />
            <span className="hidden xl:inline">Inspect</span>
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={leaveShell}
          title="Show only the app, without this bar"
          aria-label="App only"
          className="shrink-0"
        >
          <Maximize2 />
          <span className="hidden xl:inline">App only</span>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleThemer}
          aria-pressed={themerOpen}
          aria-label={themerOpen ? "Hide the themer" : "Show the themer"}
          title={themerOpen ? "Hide the themer" : "Show the themer"}
          className="shrink-0"
        >
          {themerOpen ? <PanelRightClose /> : <PanelRightOpen />}
        </Button>
        <ThemeSwitch className="shrink-0" />
      </header>

      {/* ── Themer · content ── */}
      <div className="flex min-h-0 flex-1">
        <main className="flex-1 min-w-0 min-h-0 overflow-hidden">
          {appOpened && (
            <div className={cn("h-full", !inApp && "hidden")}><ProductFrame ref={frameRef} /></div>
          )}
          {tab === "components" ? (
            <ShowInApp.Provider value={showInApp}><ComponentsTab target={target} /></ShowInApp.Provider>
          ) : active && (
            /* The padding lives on an INNER div, not on the scroller. A
               sticky child stops at the scroller's padding edge, so with
               `py-8` here the token editor's sticky header parked 32px below
               the top and the table rows scrolled visibly through the gap
               above it. */
            <div className="h-full overflow-y-auto">
              <div className="px-page py-8">
                <ShowInApp.Provider value={showInApp}>
                  <SectionFilter.Provider value={active.sections!}>
                    <ExploreView showHero={false} showQuickNav={false} />
                  </SectionFilter.Provider>
                </ShowInApp.Provider>
              </div>
            </div>
          )}
        </main>
        {/* The themer is draggable, through the same `useResizableWidth` the
            playlist editor uses — including its localStorage memory, so the
            width survives a reload. A colour tool is looked at beside the
            thing it is colouring, and how much room each deserves depends on
            which tab is open: the ramp rows want width, the product wants
            everything else.

            The handle sits on the WRAPPER, not inside the scrolling panel. An
            absolutely positioned handle inside `overflow-y-auto` scrolls with
            the content and hides under the scrollbar — it was there and
            unusable. The wrapper holds the width and the handle; the panel
            inside it does the scrolling. */}
        {themerOpen && (
        <div
          ref={themer.ref as React.RefObject<HTMLDivElement>}
          style={themer.width != null ? { width: themer.width } : undefined}
          className={cn(
            "relative shrink-0 border-l border-border min-h-0",
            themer.width == null && "w-[340px]",
          )}
        >
          <aside className="h-full overflow-y-auto">
            <div className="px-4 py-4 border-b border-border">
              <p className="text-small font-medium text-foreground">Themer</p>
              <p className="text-xsmall text-muted-foreground">
                The two primitive ramps. Every change is live on whatever tab is open,
                including the product.
              </p>
            </div>
            <div className="p-4">
              <RampController />
            </div>
          </aside>
          <ResizeHandle
            onPointerDown={themer.onPointerDown}
            reset={themer.reset}
            resizing={themer.resizing}
          />
        </div>
        )}
      </div>
    </div>
  )
}

/* The product, in its own window, themed by ours.
 *
 * It opens on the page you were last on (`app-place`), and the themer's inline custom properties are copied
 * into the frame on every change — same origin, so this is allowed, and it is
 * what makes the App view a test of the theme rather than a screenshot. */
function ProductFrame({ ref }: { ref: React.RefObject<HTMLIFrameElement | null> }) {
  // Read once: a new `src` would reload the app under the person using it.
  const [src] = useState(() => {
    const place = readAppPlace()
    place.set("embed", "1")
    return `/?${place}`
  })

  useEffect(() => {
    const copy = () => {
      const doc = ref.current?.contentDocument
      if (!doc) return
      doc.documentElement.setAttribute("style", document.documentElement.getAttribute("style") ?? "")
      doc.documentElement.className = document.documentElement.className
    }
    copy()
    const observer = new MutationObserver(copy)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class"] })
    return () => observer.disconnect()
  }, [])

  return (
    <iframe
      ref={ref}
      title="muza — the product"
      src={src}
      className="h-full w-full border-0"
      onLoad={() => {
        const doc = ref.current?.contentDocument
        if (!doc) return
        doc.documentElement.setAttribute("style", document.documentElement.getAttribute("style") ?? "")
        doc.documentElement.className = document.documentElement.className
      }}
    />
  )
}

/*
 * ThemeDraftStatus — "unsaved theme changes", in the header that is always on
 * screen. Edits come from two places (the token table, the ramp controller)
 * and both sat far from any Save; this is the one place the draft is visible
 * from everywhere. Nothing shows while there is nothing to save. On a tab
 * without the controller (Typography, Components…) Save is not available
 * there, so the button takes you to Tokens instead.
 */
function ThemeDraftStatus({ onReview }: { onReview: () => void }) {
  const draft = useThemeDraft()
  const dirty = isDirty(draft)
  return (
    <div className="ml-auto flex shrink-0 items-center gap-2">
      {dirty && (
        <>
          {/* The words give way on a narrow window (the tabs need the room);
              the warning dot and the two buttons always stay. */}
          <span className="flex items-center gap-1.5 text-xsmall text-foreground whitespace-nowrap">
            <span className="size-2 rounded-full bg-warning" aria-hidden="true" />
            <span className="sr-only xl:not-sr-only">Unsaved theme changes</span>
          </span>
          {draft.actions ? (
            <>
              {/* Discard only on a wide window: on a narrow one the tabs need
                  the room, and Discard is one tap away in the table's bar. */}
              <Button size="sm" variant="ghost" onClick={draft.actions.discard} className="hidden xl:inline-flex">Discard</Button>
              <Button size="sm" onClick={() => void draft.actions!.save()}>
                <Save />
                Save<span className="hidden xl:inline"> as {draft.actions.name || "theme"}</span>
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={onReview}>Review in Tokens</Button>
          )}
        </>
      )}
    </div>
  )
}
