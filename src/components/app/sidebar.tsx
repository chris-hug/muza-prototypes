"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Collapsible } from "@base-ui/react/collapsible"
import { useSearchParams } from "react-router"
import { cn } from "@/lib/utils"

/* The sidebar's controls stay bespoke, and the reason is the palette: every
   surface here is `--sidebar-*` (`--sidebar-accent`, `--sidebar-primary`,
   `--sidebar-foreground`), a family `Button`'s variants do not speak — a ghost
   Button would hover in `--accent` and quietly break the one part of the app
   that has its own colours. What they do NOT get to invent is the behaviour:
   the fade, the press ripple and the focus ring come from the system, with the
   press pointed at the sidebar's own accent. */
import { useCreatePlaylist } from "@/lib/create-playlist-context"
import { Button } from "@/components/ui/button"
import { LogoHorizontalAnimated, LogoMarkAnimated } from "@/components/app/logo-animated"
import { FeedbackDialog } from "@/components/app/feedback-dialog"
import {
  Home, Compass, ListMusic, Disc3, Mic, Music2,
  Sliders, FileText, ShoppingCart, Library,
  Plus, PanelLeftClose, PanelLeftOpen, ChevronRight, BarChart2,
} from "lucide-react"

import {
  ContextMenu, ContextMenuTitle, ContextMenuItem,
} from "@/components/ui/context-menu"

// ─── Types ────────────────────────────────────────────────────────────────────

interface NavItem  { label: string; icon: React.ReactNode }
/** Separator row — an inline divider between groups of children in the
 *  accordion panel. Ignored in the collapsed flyout (items only). */
interface NavSeparator { separator: true }
type NavChild = NavItem | NavSeparator
interface NavGroup { label: string; icon: React.ReactNode; children: NavChild[] }
interface Playlist { id: string; title: string }

interface SidebarProps {
  collapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  activeNav?: string
  onNavChange?: (nav: string) => void
  playlists?: Playlist[]
  className?: string
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const NAV_TOP: NavItem[] = [
  { label: "Home",    icon: <Home    className="size-4" /> },
  { label: "Explore", icon: <Compass className="size-4" /> },
]

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Library",
    icon: <Library className="size-4" />,
    children: [
      { label: "Albums",    icon: <Disc3     className="size-4" /> },
      { label: "Artists",   icon: <Mic       className="size-4" /> },
      { label: "Songs",     icon: <Music2    className="size-4" /> },
      { label: "Playlists", icon: <ListMusic className="size-4" /> },
    ],
  },
  {
    // Studio sidebar trimmed to four top-level surfaces: Pages, Music,
    // Analytics, Shop. Shop owns its own internal tabs for Orders and
    // Products — the day-to-day — with Shop settings behind a button in
    // their tab row, a page of its own (muza is a streaming platform; the
    // shop is one area of several, so it stays one entry here). Wallet moved out of Studio into the avatar
    // dropdown (it's a per-user concept, not per-shop).
    label: "Studio",
    icon: <Sliders className="size-4" />,
    children: [
      { label: "Pages",     icon: <FileText    className="size-4" /> },
      { label: "Music",     icon: <Music2      className="size-4" /> },
      { label: "Analytics", icon: <BarChart2   className="size-4" /> },
      { label: "Shop",      icon: <ShoppingCart className="size-4" /> },
    ],
  },
]

// Sidebar playlist list — themed around the five labels surfaced in
// LibraryPlaylistsView (Blue Note, Impulse!, Strata-East, Justin Time,
// Evidence) plus a few cross-label moods. Kept as a flat array since
// the sidebar doesn't (yet) share state with the playlists view.
const DEFAULT_PLAYLISTS: Playlist[] = [
  // ── Blue Note ────────────────────────────────────────────────────────────
  { id: "1",  title: "Blue Note Essentials" },
  { id: "2",  title: "Blue Note Late Night" },
  { id: "3",  title: "Hancock & Shorter Sessions" },
  // ── Impulse! ─────────────────────────────────────────────────────────────
  { id: "4",  title: "Impulse! Spiritual Jazz" },
  { id: "5",  title: "Coltrane Years on Impulse" },
  { id: "6",  title: "Pharoah & Alice — Impulse Era" },
  // ── Strata-East ──────────────────────────────────────────────────────────
  { id: "7",  title: "Strata-East Deep Cuts" },
  { id: "8",  title: "Gil Scott-Heron Brian Jackson" },
  // ── Justin Time ──────────────────────────────────────────────────────────
  { id: "9",  title: "Justin Time — Canadian Jazz" },
  { id: "10", title: "Diana Krall Early Years" },
  // ── Evidence ─────────────────────────────────────────────────────────────
  { id: "11", title: "Evidence Reissues" },
  { id: "12", title: "Monk on Evidence" },
  // ── Cross-label moods ────────────────────────────────────────────────────
  { id: "13", title: "Modal Jazz Meditations" },
  { id: "14", title: "Hard Bop Hustle" },
  { id: "15", title: "Late Night Improvisation" },
  { id: "16", title: "Modern Jazz Discoveries" },
  { id: "17", title: "Vibes for Stargazing" },
  { id: "18", title: "Chill Beats for Rainy Days" },
]

// ─── NavButton ────────────────────────────────────────────────────────────────

function NavButton({
  item, collapsed, active, onClick,
}: { item: NavItem; collapsed: boolean; active: boolean; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      title={collapsed ? item.label : undefined}
      className={cn(
        "press-ripple relative [--press-fill:var(--sidebar-accent)] outline-none focus-ring flex items-center gap-2.5 w-full font-medium text-sidebar-foreground state-fade rounded-lg text-left",
        collapsed ? "size-11 justify-center rounded-full" : "h-9 px-3",
        active ? "bg-sidebar-primary" : "hover:bg-sidebar-accent",
      )}
    >
      <span className="shrink-0">{item.icon}</span>
      {!collapsed && <span className="text-small truncate">{item.label}</span>}
    </button>
  )
}

// ─── GroupTrigger (expanded) ──────────────────────────────────────────────────

function GroupTrigger({
  group, open, active,
}: { group: NavGroup; open: boolean; active: boolean }) {
  return (
    <Collapsible.Trigger
      className={cn(
        "press-ripple relative [--press-fill:var(--sidebar-accent)] outline-none focus-ring flex items-center gap-2.5 h-9 px-3 w-full font-medium text-sidebar-foreground state-fade rounded-lg text-left",
        active ? "bg-sidebar-primary" : "hover:bg-sidebar-accent",
      )}
    >
      <span className="shrink-0">{group.icon}</span>
      <span className="text-small truncate flex-1">{group.label}</span>
      <ChevronRight
        className={cn(
          "size-3.5 shrink-0 text-sidebar-foreground/50 transition-transform duration-200",
          open && "rotate-90",
        )}
      />
    </Collapsible.Trigger>
  )
}

// ─── CollapsedGroupFlyout ─────────────────────────────────────────────────────

function CollapsedGroupFlyout({
  group, onNavChange, currentActive,
}: { group: NavGroup; onNavChange: (l: string) => void; currentActive: string }) {
  const [show, setShow] = useState(false)
  const [top,  setTop]  = useState(0)
  const btnRef          = useRef<HTMLButtonElement>(null)
  const hideTimer       = useRef<ReturnType<typeof setTimeout> | null>(null)
  const items           = group.children.filter((c): c is NavItem => !("separator" in c))
  const hasActive       = items.some(c => c.label === currentActive)

  const cancelHide = () => {
    if (hideTimer.current) { clearTimeout(hideTimer.current); hideTimer.current = null }
  }

  const scheduleHide = () => {
    hideTimer.current = setTimeout(() => setShow(false), 120)
  }

  const handleEnter = () => {
    cancelHide()
    const rect = btnRef.current?.getBoundingClientRect()
    if (rect) setTop(rect.top)
    setShow(true)
  }

  return (
    <>
      <button
        ref={btnRef}
        onMouseEnter={handleEnter}
        onMouseLeave={scheduleHide}
        title={group.label}
        className={cn(
          "press-ripple relative [--press-fill:var(--sidebar-accent)] outline-none focus-ring size-11 flex items-center justify-center rounded-full text-sidebar-foreground state-fade",
          hasActive ? "bg-sidebar-primary" : "hover:bg-sidebar-accent",
        )}
      >
        {group.icon}
      </button>

      {show && (
        <div
          className="fixed left-[56px] z-50"
          style={{ top }}
          onMouseEnter={cancelHide}
          onMouseLeave={scheduleHide}
        >
          <ContextMenu>
            <ContextMenuTitle>{group.label}</ContextMenuTitle>
            {items.map(child => (
              <ContextMenuItem
                key={child.label}
                icon={child.icon}
                onClick={() => { onNavChange(child.label); setShow(false) }}
                className={currentActive === child.label ? "bg-sidebar-accent" : ""}
              >
                {child.label}
              </ContextMenuItem>
            ))}
          </ContextMenu>
        </div>
      )}
    </>
  )
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

const MIN_W = 208
const MAX_W = Math.round(208 * 1.4) // 291px — 40% wider

/* `?embed=1` — set by the design-system shell's App frame. Read here rather
   than threaded as a prop: it is a fact about the WINDOW, not about this
   component, and every consumer of the sidebar would otherwise have to pass it
   along. Read ONCE, for the same reason: some navigations (the back chevron)
   replace the whole query string and drop the flag, and the window is still
   framed. */
function useEmbedded() {
  const [params] = useSearchParams()
  const [embedded] = useState(() => params.get("embed") === "1")
  return embedded
}

export function Sidebar({
  collapsed: controlledCollapsed,
  onCollapsedChange,
  activeNav = "Home",
  onNavChange,
  playlists = DEFAULT_PLAYLISTS,
  className,
}: SidebarProps) {
  const embedded = useEmbedded()
  const [internalCollapsed, setInternalCollapsed] = useState(false)
  // Same flow the mobile Library header "+" and the grid tile start.
  const createPlaylist = useCreatePlaylist()
  const [activeItem, setActiveItem] = useState(activeNav)
  const [openGroup,  setOpenGroup]  = useState<string>("Library")
  const [sidebarWidth, setSidebarWidth] = useState(MIN_W)
  const [resizing, setResizing] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  const isResizingRef  = useRef(false)
  const resizeStartX   = useRef(0)
  const resizeStartW   = useRef(MIN_W)

  const collapsed     = controlledCollapsed ?? internalCollapsed
  const currentActive = activeNav ?? activeItem

  // ── Resize logic ────────────────────────────────────────────────
  const startResize = useCallback((e: React.MouseEvent) => {
    isResizingRef.current = true
    resizeStartX.current  = e.clientX
    resizeStartW.current  = sidebarWidth
    setResizing(true)
    e.preventDefault()
  }, [sidebarWidth])

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isResizingRef.current) return
      const delta = e.clientX - resizeStartX.current
      const newW  = Math.min(MAX_W, Math.max(MIN_W, resizeStartW.current + delta))
      setSidebarWidth(newW)
    }
    const onUp = () => {
      if (!isResizingRef.current) return
      isResizingRef.current = false
      setResizing(false)
    }
    document.addEventListener("mousemove", onMove)
    document.addEventListener("mouseup",   onUp)
    return () => {
      document.removeEventListener("mousemove", onMove)
      document.removeEventListener("mouseup",   onUp)
    }
  }, [])

  // ── Nav handlers ────────────────────────────────────────────────
  const toggle = () => {
    const next = !collapsed
    setInternalCollapsed(next)
    onCollapsedChange?.(next)
  }

  const handleNavChange = (label: string) => {
    setActiveItem(label)
    onNavChange?.(label)
  }

  const groupHasActive = (group: NavGroup) =>
    group.children.some(c => !("separator" in c) && c.label === currentActive)

  return (
    <aside
      className={cn(
        "relative flex flex-col h-full bg-sidebar border-r border-sidebar-border overflow-hidden shrink-0",
        !resizing && "transition-[width] duration-200",
        className,
      )}
      style={{ width: collapsed ? 52 : sidebarWidth }}
    >
      {/* ── Main scroll body ─────────────────────────────────────── */}
      <div className={cn(
        "flex flex-col flex-1 min-h-0 py-5",
        collapsed ? "px-1 items-center" : "px-3",
      )}>

        {/* Logo — collapsed mark nudged up (`-mt-1.5`) so it reads as
             vertically centred against the 54px topbar's search text, and
             shrunk to ~98% (h-7 → h-[27px]).
             Expanded, 13px puts the mark on the nav icons' left edge. */}
        <div className={cn("mb-6 flex items-center", collapsed ? "justify-center -mt-1.5" : "pl-[13px] pr-1")}>
          {collapsed
            ? <LogoMarkAnimated height={27} spinKey={currentActive} className="text-foreground" />
            : <LogoHorizontalAnimated height={22} spinKey={currentActive} />
          }
        </div>

        {/* Top nav: Home / Explore */}
        <nav className={cn("flex flex-col gap-1 mb-1", collapsed && "items-center w-full")}>
          {NAV_TOP.map(item => (
            <NavButton
              key={item.label}
              item={item}
              collapsed={collapsed}
              active={currentActive === item.label}
              onClick={() => handleNavChange(item.label)}
            />
          ))}
        </nav>

        {/* Accordion groups: Studio + Library */}
        <div className={cn("flex flex-col gap-1", collapsed && "items-center w-full")}>
          {NAV_GROUPS.map(group => {
            const isOpen = !collapsed && openGroup === group.label

            if (collapsed) {
              return (
                <CollapsedGroupFlyout
                  key={group.label}
                  group={group}
                  onNavChange={handleNavChange}
                  currentActive={currentActive}
                />
              )
            }

            return (
              <Collapsible.Root
                key={group.label}
                open={isOpen}
                onOpenChange={open => setOpenGroup(open ? group.label : "")}
                className="flex flex-col"
              >
                <GroupTrigger
                  group={group}
                  open={isOpen}
                  active={groupHasActive(group)}
                />
                <Collapsible.Panel className="sidebar-panel overflow-hidden">
                  <div className="flex flex-col gap-0.5 pt-0.5 pb-1 pl-3">
                    {/* Studio-only action — feedback straight to the team.
                        First thing in the (already Studio-gated) group, so only
                        Studio users ever see it. */}
                    {group.label === "Studio" && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full my-1"
                        onClick={() => setFeedbackOpen(true)}
                      >
                        Send Feedback
                      </Button>
                    )}
                    {group.children.map((child, i) =>
                      "separator" in child ? (
                        <div
                          key={`sep-${i}`}
                          className="my-1 mx-3 h-px bg-sidebar-border"
                        />
                      ) : (
                        <button
                          key={child.label}
                          onClick={() => handleNavChange(child.label)}
                          className={cn(
                            "h-9 px-3 w-full text-left rounded-lg font-normal text-xsmall text-sidebar-foreground state-fade",
                            currentActive === child.label ? "bg-sidebar-primary" : "hover:bg-sidebar-accent",
                          )}
                        >
                          {child.label}
                        </button>
                      ),
                    )}
                  </div>
                </Collapsible.Panel>
              </Collapsible.Root>
            )
          })}
        </div>

        {/* My Playlists — always open, fills remaining space */}
        <div className={cn("border-t border-sidebar-border", collapsed ? "w-7 my-3" : "mx-1 my-2")} />
        {collapsed ? (
          /* Collapsed: single "+" create button */
          <button
            title="Create playlist"
            onClick={createPlaylist.open}
            className="press-ripple relative [--press-fill:var(--sidebar-accent)] outline-none focus-ring size-11 flex items-center justify-center rounded-full text-sidebar-foreground hover:bg-sidebar-accent state-fade"
          >
            <Plus className="size-4" />
          </button>
        ) : (
          <div className="flex flex-col flex-1 min-h-0">
            {/* Header row: section label + create button */}
            <div className="flex items-center px-3 py-1.5 gap-2">
              <span className="text-xsmall font-medium text-muted-foreground flex-1 truncate">
                My Playlists
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                title="Create playlist"
                onClick={createPlaylist.open}
                className="-mr-2"
              >
                <Plus />
              </Button>
            </div>

            {/* Scrollable list — fills remaining height, fades at bottom */}
            <div className="relative flex-1 min-h-0 pl-3">
              <div className="h-full overflow-y-auto pr-1 -mr-1 pb-10">
                <div className="flex flex-col gap-0.5">
                  {/* Design system — lives as the first "playlist" entry
                       (moved out of the top bar). Routes to the DS view.
                       
                       Hidden when the product is EMBEDDED: the shell's
                       App view renders the app in an iframe, and this entry
                       would open a prototyper inside it — then another inside
                       that one. The way out of a loop is not to offer the
                       door. */}
                  {!embedded && (
                  <button
                    onClick={() => handleNavChange("DesignSystem")}
                    className={cn(
                      "flex h-8 px-3 w-full text-left rounded-lg state-fade items-center",
                      currentActive === "DesignSystem"
                        ? "bg-sidebar-primary text-sidebar-foreground"
                        : "text-sidebar-foreground hover:bg-sidebar-accent",
                    )}
                  >
                    <span className="text-xsmall font-normal truncate">Design system</span>
                  </button>
                  )}
                  {/* Experiments — scratch page for in-progress ideas
                       (motion studies etc.), sibling of the DS entry. */}
                  <button
                    onClick={() => handleNavChange("Experiments")}
                    className={cn(
                      "flex h-8 px-3 w-full text-left rounded-lg state-fade items-center",
                      currentActive === "Experiments"
                        ? "bg-sidebar-primary text-sidebar-foreground"
                        : "text-sidebar-foreground hover:bg-sidebar-accent",
                    )}
                  >
                    <span className="text-xsmall font-normal truncate">Experiments</span>
                  </button>
                  {playlists.map(pl => (
                    <button
                      key={pl.id}
                      className="flex h-8 px-3 w-full text-left rounded-lg text-sidebar-foreground hover:bg-sidebar-accent state-fade items-center"
                    >
                      <span className="text-xsmall font-normal truncate">{pl.title}</span>
                    </button>
                  ))}
                </div>
              </div>
              {/* Gradient fade — no border */}
              <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-14 bg-gradient-to-t from-sidebar to-transparent" />
            </div>
          </div>
        )}

      </div>

      {/* ── Collapse toggle ───────────────────────────────────────── */}
      <div className={cn(
        "shrink-0 py-3 border-t border-sidebar-border flex",
        collapsed ? "justify-center px-1" : "px-3",
      )}>
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed
            ? <PanelLeftOpen  className="size-4" />
            : <PanelLeftClose className="size-4" />
          }
        </Button>
      </div>

      {/* ── Resize handle ─────────────────────────────────────────── */}
      {!collapsed && (
        <div
          onMouseDown={startResize}
          className="absolute top-0 right-0 w-1 h-full cursor-col-resize group"
        >
          {/* Subtle visible indicator on hover */}
          <div className="h-full w-full group-hover:bg-sidebar-border state-fade" />
        </div>
      )}

      <FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </aside>
  )
}
