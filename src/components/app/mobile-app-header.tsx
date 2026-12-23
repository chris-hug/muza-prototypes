"use client"

/*
 * MobileAppHeader — the live, route-aware wrapper that swaps in for the
 * desktop `Topbar` below the footer-nav breakpoint. It maps the current
 * `?page=` view to one of the `MobileHeader` contexts and owns the small
 * bits of local state each interactive context needs (library search
 * toggle; the Explore idle→focused→submitted search machine).
 *
 * It renders INSIDE the shell's scroll container as a `sticky top-0`
 * element, so page content scrolls under its frosted glass — the same
 * surface as the bottom FooterNav.
 *
 * Variants:
 *   · Home                         → logo + avatar
 *   · Albums/Artists/Playlists/Songs → "Library" + add/search + tabs
 *   · Explore                      → "Explore" + search (focus → scope
 *                                     toggle, Enter → result filters)
 *   · Album/Playlist/Artist        → slim back-only bar (page carries its
 *                                     own MediaHeader)
 *   · anything else (Purchases/Settings/Studio) → generic title + back
 */

import { useState, useRef, useEffect } from "react"
import { useOfflineFilterShown } from "@/lib/offline"
import { useLocalAlbums } from "@/lib/local-library"
import { Plus, Search, ChevronLeft, MoreHorizontal, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  MobileHeader, MobileTitleRow, MobileIconButton,
  MobileSearchBar, MobilePillTabs, type PillTab,
} from "@/components/ui/mobile-header"
import { ToggleGroup } from "@/components/ui/toggle-group"
import { Toggle } from "@/components/ui/toggle"
import { SearchPanel } from "@/components/ui/search-panel"
import { DetailMoreButton } from "@/components/ui/detail-more-button"
import { useDetailHeader } from "@/lib/detail-actions"
import { useImageLuminance } from "@/lib/use-image-luminance"
import { useSearchNav } from "@/lib/use-search-nav"
import { useLibraryFilter } from "@/lib/use-library-filter"
import { useLibraryStatus } from "@/lib/use-library-status"
import { useCreatePlaylist } from "@/lib/create-playlist-context"
import { LoginButton, ProfileMenu } from "@/components/app/topbar"
import { useSignedIn } from "@/lib/signed-in"
import { LogoHorizontalAnimated } from "@/components/app/logo-animated"
import { useSearchParams } from "react-router"
import { getRailList } from "@/lib/rail-list"

// Same account avatar as the desktop Topbar — but here it's the trigger
// for the shared ProfileMenu, which presents as a bottom sheet on touch
// (Your profile / purchases / Wallet / Settings / Sign out).
// `relative touch-target`: 36 of paint, 44 of target. It stands alone at the
// end of the title row, so the pseudo-element has nothing to reach into.
// Signed out, "Log in" takes its place.
const Account = () => useSignedIn()
  ? <ProfileMenu avatarClassName="size-9" triggerClassName="relative touch-target" />
  : <LoginButton />

// Mobile library filters: ONE row that changes with what is active. At rest
// it offers the types and Local; pick a type and it becomes ✕ · that type ·
// the filters that type has. A second row for the filters read as a second
// kind of navigation and cost a line on a screen that has none to spare. With
// nothing active the row IS "all", so there is no All pill; ✕ returns there.
// Imported (your own files) works from either end: Imported then Albums lands
// on the same state as Albums then Imported, and turning off one lit chip
// leaves the other on. Offline (what plays here with no connection, see
// offline.ts) is a per-type filter on Albums and Songs, shown only where it
// differs from Imported.
// Horizontally swipable (MobilePillTabs scrolls on overflow).
const LIBRARY_PAGES = ["Library", "Albums", "Artists", "Playlists", "Songs"]
const CLEAR_TAB = "__clear"
const LIBRARY_TYPES: PillTab[] = [
  { value: "Albums", label: "Albums" },
  { value: "Artists", label: "Artists" },
  { value: "Playlists", label: "Playlists" },
  { value: "Songs", label: "Songs" },
]
const LIBRARY_LOCAL_TAB: PillTab = { value: "local", label: "Imported" }
const LIBRARY_OFFLINE_TAB: PillTab = { value: "offline", label: "Offline" }
// Local files arrive as albums (a folder) and their songs. No local artists or
// playlists yet: those come with the connect flow, not with a folder.
const LOCAL_SUBFILTERS = LIBRARY_TYPES.filter(t => t.value === "Albums" || t.value === "Songs")
const LIBRARY_FILTERS: Record<string, PillTab[]> = {
  Albums: [{ value: "owned", label: "Owned" }, LIBRARY_LOCAL_TAB],
  Artists: [],
  Playlists: [{ value: "yours", label: "By me" }, { value: "saved", label: "Saved" }],
  Songs: [{ value: "owned", label: "Owned" }, LIBRARY_LOCAL_TAB],
}

const DETAIL_PAGES = ["Album", "Playlist", "Artist"]

// Generic pages whose `?page=` key is not a readable title.
const PAGE_TITLE: Record<string, string> = {
  ArtistSongs: "Top Songs",
  MenuOptions: "Menu options",
  OfflineModel: "Offline concept",
}

interface MobileAppHeaderProps {
  activeNav: string
  onNavChange: (nav: string) => void
  /** Back target for media-detail pages (drives the back chevron). */
  onBack?: () => void
}

export function MobileAppHeader({ activeNav, onNavChange, onBack }: MobileAppHeaderProps) {
  const [params] = useSearchParams()
  const railList = activeNav === "RailList" ? getRailList(params.get("list")) : undefined
  if (activeNav === "Home") {
    return (
      <MobileHeader>
        {/* The brand instead of the word "Home": there is no sidebar on a
            phone, so this is the only place the logo lives in the chrome.
            The lit tab below already says which page this is. It mounts with
            the page, so the mark spins once each time Home is opened. */}
        <MobileTitleRow title="Home" logo={<LogoHorizontalAnimated height={24} />} trailing={<Account />} />
      </MobileHeader>
    )
  }

  if (activeNav === "Explore") return <ExploreHeader onBack={onBack} />

  if (LIBRARY_PAGES.includes(activeNav)) {
    return <LibraryHeader activeNav={activeNav} onNavChange={onNavChange} />
  }

  if (DETAIL_PAGES.includes(activeNav)) return <DetailHeader onBack={onBack} />

  // Generic pages (Purchases / Settings / Studio tabs): title + back-or-avatar.
  return (
    <MobileHeader>
      <MobileTitleRow
        title={railList?.title ?? PAGE_TITLE[activeNav] ?? activeNav}
        trailing={onBack
          ? <MobileIconButton label="Back" onClick={onBack}><ChevronLeft /></MobileIconButton>
          : <Account />}
      />
    </MobileHeader>
  )
}

// ── Detail (Album / Playlist / Artist) — slim back ⇄ "…" row ─────────
// A minimal transparent header that sits ABOVE the cover (never on top
// of the artwork): a small ghost back chevron on the left mirrored by
// the page's "…" overflow on the right. The page publishes its menu via
// usePublishDetailHeader. Figma: 5953:188456.
//
// At rest the bar is TRANSPARENT — just a back chevron (left) and "…"
// (right) flanking the cover beneath; no wasted chrome. Once the page
// scrolls past the title, the bar fades to frosted glass and a small
// centered title appears (Spotify / Apple Music). The bar is sticky
// inside the scroll container, so it tracks that container's scrollTop.
function DetailHeader({ onBack }: { onBack?: () => void }) {
  const config = useDetailHeader()
  const ref = useRef<HTMLElement>(null)
  const [scrolled, setScrolled] = useState(false)
  // Sample the cover's top strip so the buttons flip to the legible mode
  // (light icons over a dark cover, dark over a light one). Only matters
  // while the bar is transparent; once scrolled it sits on light glass.
  const lum = useImageLuminance(config?.coverSrc)

  useEffect(() => {
    // Find the nearest scrollable ancestor (the shell's scroll area).
    let el = ref.current?.parentElement
    while (el) {
      const oy = getComputedStyle(el).overflowY
      if (oy === "auto" || oy === "scroll") break
      el = el.parentElement
    }
    if (!el) return
    const scroller = el
    // Collapse once the title (which sits just below the cover) has
    // scrolled up under the bar — ~ cover height + spacing on a phone.
    const onScroll = () => setScrolled(scroller.scrollTop > 300)
    onScroll()
    scroller.addEventListener("scroll", onScroll, { passive: true })
    return () => scroller.removeEventListener("scroll", onScroll)
  }, [config])

  return (
    <header
      ref={ref}
      className={cn(
        "sticky top-0 z-30 select-none transition-[background-color,backdrop-filter] duration-200",
        "px-3 pt-[max(8px,env(safe-area-inset-top))] pb-2",
        // The round buttons' 44px touch area reaches past the screen's edge
        // and let the page slide 2px sideways. `clip`, not `hidden`: that
        // would make the bar a scroller and cut it at the bottom too.
        "overflow-x-clip",
        // Negative bottom margin → the bar reserves NO band of its own;
        // the cover beneath pulls up so back / "…" sit in the side
        // gutters beside the top of the (centered) cover. Figma uses the
        // same `mb-[-26px]` trick. On scroll the bar turns to glass.
        "-mb-[52px]",
        scrolled ? "frosted-glass border-b border-border/50" : "bg-transparent border-b border-transparent",
      )}
    >
      {/* One bar style for ALL detail pages — bare ghost icons. While the
           bar is transparent the icons must read against the COVER: over a
           dark cover they go light (wrap row in `.dark`), over a light one
           they stay dark. Once the bar collapses to light frosted glass we
           always use dark icons. Same size / position throughout — only
           the colour adapts.
           `-mx-2` is the glyph's inset in its 32px button, so the ARROW
           starts on the page's 12px line, not the invisible button. */}
      {(() => {
        const overDarkCover = lum === "dark" && !scrolled
        return (
          <div className={cn("flex items-center justify-between gap-2 min-h-8 -mx-2", overDarkCover && "dark")}>
            <Button variant="ghost" size="icon-sm" aria-label="Back" onClick={onBack} className="shrink-0">
              <ChevronLeft />
            </Button>

            {/* Small centered title — only shown once collapsed, which is
                 also the only time the row is NOT `.dark`, so it stays the
                 normal dark-on-light foreground. */}
            <p
              className={cn(
                "absolute left-1/2 -translate-x-1/2 max-w-[58%] truncate text-base font-medium text-foreground transition-opacity duration-200",
                scrolled ? "opacity-100" : "opacity-0",
              )}
            >
              {config?.title}
            </p>

            {config?.menu ? (
              <DetailMoreButton
                {...config.menu}
                triggerVariant="ghost"
                triggerSize="icon-sm"
                triggerIcon={<MoreHorizontal />}
                className="shrink-0"
              />
            ) : (
              <span className="size-8 shrink-0" />
            )}
          </div>
        )
      })()}
    </header>
  )
}

// ── Library — title ⇆ search, with a persistent filter-tab row ────────
// Tapping the search icon grows it leftward into a full-width field
// (the title + add button yield their space), all within a fixed-height
// row so the header never jumps.
function LibraryFilterRow({ activeNav, onNavChange }: { activeNav: string; onNavChange: (n: string) => void }) {
  const [libraryStatus, setLibraryStatus] = useLibraryStatus<string>("library")
  const [albumStatus, setAlbumStatus] = useLibraryStatus<string>("albums")
  const [playlistStatus, setPlaylistStatus] = useLibraryStatus<string>("playlists")
  const [songStatus, setSongStatus] = useLibraryStatus<string>("songs")
  const scoped: Record<string, [string, (v: string) => void]> = {
    Albums: [albumStatus, setAlbumStatus],
    Playlists: [playlistStatus, setPlaylistStatus],
    Songs: [songStatus, setSongStatus],
  }
  const clearTab: PillTab = { value: CLEAR_TAB, label: "", icon: <X />, ariaLabel: "Clear filters" }
  const offlineShown = useOfflineFilterShown(useLocalAlbums())

  if (activeNav === "Library") {
    const local = libraryStatus === "local"
    return (
      <MobilePillTabs
        tabs={local ? [clearTab, LIBRARY_LOCAL_TAB, ...LOCAL_SUBFILTERS] : [...LIBRARY_TYPES, LIBRARY_LOCAL_TAB]}
        value={local ? ["local"] : []}
        onChange={v => {
          if (v === CLEAR_TAB || v === "local") { setLibraryStatus(local ? "all" : "local"); return }
          if (local) { scoped[v]?.[1]("local"); setLibraryStatus("all") }
          onNavChange(v)
        }}
      />
    )
  }

  const type = LIBRARY_TYPES.find(t => t.value === activeNav)!
  const [status, setStatus] = scoped[activeNav] ?? ["all", () => {}]
  // "Offline" joins Albums and Songs only where it differs from Imported
  // (see offline.ts) — the same rule as the desktop chips.
  const filters = (activeNav === "Albums" || activeNav === "Songs") && offlineShown
    ? [...LIBRARY_FILTERS[activeNav], LIBRARY_OFFLINE_TAB]
    : LIBRARY_FILTERS[activeNav]
  const clear = () => { setStatus("all"); onNavChange("Library") }
  // The lit type comes off alone: with Local still lit that is the mixed
  // Local view, not everything. ✕ is the one that clears both.
  const dropType = () => { if (status === "local") setLibraryStatus("local"); clear() }
  return (
    <MobilePillTabs
      tabs={[clearTab, type, ...filters]}
      value={status === "all" ? [activeNav] : [activeNav, status]}
      onChange={v => {
        if (v === CLEAR_TAB) clear()
        else if (v === activeNav) dropType()
        else setStatus(v === status ? "all" : v)
      }}
    />
  )
}

function LibraryHeader({ activeNav, onNavChange }: { activeNav: string; onNavChange: (n: string) => void }) {
  const [open, setOpen] = useState(false)
  // Bound to the shared library-filter store, so the active library view
  // (Playlists / Albums / Artists / Songs) filters as you type.
  const [q, setQ] = useLibraryFilter()
  const createPlaylist = useCreatePlaylist()
  const inputRef = useRef<HTMLInputElement>(null)

  const openSearch = () => { setOpen(true); requestAnimationFrame(() => inputRef.current?.focus()) }
  const closeSearch = () => { setOpen(false); setQ(""); inputRef.current?.blur() }

  // Clear the shared query when leaving Library (the header unmounts), so a
  // collapsed mobile field never leaves a hidden filter applied on return.
  useEffect(() => () => setQ(""), [setQ])

  return (
    <MobileHeader>
      {/* Fixed-height row — title, add, and the growing search pill all
           share the same 40px line so toggling search never resizes the
           header. */}
      <div className="flex items-center gap-2 h-10">
        {/* Title + add only exist while NOT searching, so the search
             field can take the full container width when open (no
             leftover items eating space / gaps). */}
        {!open && (
          <>
            <h1 className="flex-1 min-w-0 overflow-hidden whitespace-nowrap text-2xlarge font-medium tracking-tight text-foreground">
              Library
            </h1>
            <MobileIconButton label="New playlist" onClick={createPlaylist.open}><Plus /></MobileIconButton>
          </>
        )}

        {/* Search — a secondary icon button (identical to Add) that grows
             into a full-width secondary field. */}
        <div className={cn(
          // Named rather than `transition-all`: the field grows by flex + width and
          // its padding and gap open with it, and `all` would also sweep the
          // press below into the 300ms grow, so a tap felt sluggish.
          "flex items-center h-9 rounded-full bg-secondary overflow-hidden transition-[flex-grow,flex-basis,width,padding,gap,background-color] duration-300 ease-out",
          open
            ? "flex-1 pl-4 pr-3 gap-2"
            : "flex-none basis-9 w-9 justify-center hover:bg-secondary-hover",
        )}>
          <button
            type="button"
            aria-label="Search"
            onClick={open ? undefined : openSearch}
            // The press lives here, not on the growing wrapper: that one
            // transitions on a 300ms curve for the field opening, which is
            // the wrong timing for a tap — and its property list cannot
            // carry `scale` without dragging it to 300ms too.
            // `focus-ring` and `touch-target`, both missing until an audit
            // went looking: the glyph is 18px, so the button was 18×18 — under
            // WCAG 2.2 AA's 24×24 floor, not merely under the 44 we ask for —
            // and `outline-none` with nothing to replace it left a keyboard
            // user with no focus indicator at all (2.4.7).
            className="shrink-0 relative flex items-center justify-center text-foreground outline-none focus-ring touch-target [&_svg]:size-[18px] transition-[color] duration-[130ms] ease-[cubic-bezier(0.2,0,0,1)] active:text-muted-foreground"
          >
            <Search />
          </button>
          <input
            ref={inputRef}
            value={q}
            onChange={e => setQ(e.target.value)}
            onBlur={() => { if (!q) setOpen(false) }}
            placeholder="Search your library"
            tabIndex={open ? 0 : -1}
            className={cn(
              "min-w-0 bg-transparent outline-none text-base font-normal text-foreground placeholder:text-muted-foreground transition-opacity duration-200",
              open ? "flex-1 opacity-100 delay-100" : "w-0 flex-none opacity-0 pointer-events-none",
            )}
          />
          {/* Trailing: clear the query, or (when empty) close search. */}
          {open && (
            <button
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={() => (q ? setQ("") : closeSearch())}
              aria-label={q ? "Clear" : "Close search"}
              className="shrink-0 text-muted-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      <LibraryFilterRow activeNav={activeNav} onNavChange={onNavChange} />
    </MobileHeader>
  )
}

// ── Explore — search field → recent/suggestions panel → results ───────
// The query lives in the URL (`?q=`); submitting renders the full results
// (heading · scope toggle · tabs · list) in the page body, identical to
// desktop. The scope + category controls therefore live in the body, not
// here — the header is purely the search entry point.
function ExploreHeader({ onBack }: { onBack?: () => void }) {
  const { query, submit, clear, scope, setScope } = useSearchNav()
  const [q, setQ] = useState(query)
  const [focused, setFocused] = useState(false)
  useEffect(() => { setQ(query) }, [query])

  const run = (val: string) => { submit(val); setQ(val); setFocused(false) }

  return (
    <MobileHeader>
      {/* Title only in the idle state (no query, not focused). */}
      {!focused && !query && <MobileTitleRow title="Explore" trailing={<Account />} />}
      <MobileSearchBar
        value={q}
        onChange={setQ}
        placeholder="Search Artists, Albums, Songs or Playlists"
        onFocus={() => setFocused(true)}
        // On the results, X and Cancel are the way OUT of the search: they
        // drop `?q=` and Explore returns to its resting state. They used to
        // only empty the field (X) or close the suggestions (Cancel), so
        // once a search was submitted nothing on screen led back. Opened from
        // a rail, Cancel returns to that rail's page instead.
        onClear={q ? () => { setQ(""); if (!focused && query) clear() } : undefined}
        onCancel={focused
          ? () => setFocused(false)
          : query ? (onBack ?? (() => { setQ(""); clear() })) : undefined}
        onSubmit={() => run(q)}
      />
      {/* Scope switcher — the SAME ToggleGroup used on desktop, stretched
          full-width. In the header with the search field; shown once results
          exist (a query is active and we're not in the suggestions state). */}
      {!focused && query && (
        <ToggleGroup
          size="sm"
          value={[scope]}
          onValueChange={v => { if (v[0]) setScope(v[0] as typeof scope) }}
          aria-label="Search scope"
          className="w-full"
        >
          <Toggle value="catalog">Muza Catalog</Toggle>
          <Toggle value="library">My Library</Toggle>
        </ToggleGroup>
      )}
      {/* Recent searches / suggestions while focused — an OVERLAY anchored
          under the header (absolute, not in flow) so it sits on top of the
          page instead of pushing its content down. */}
      {focused && (
        <div className="absolute inset-x-3 top-full z-40">
          <SearchPanel query={q} onPick={run} className="max-h-[calc(100svh-140px)] overflow-y-auto" />
        </div>
      )}
    </MobileHeader>
  )
}
