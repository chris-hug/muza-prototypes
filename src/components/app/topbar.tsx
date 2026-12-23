"use client"

import { Badge } from "@/components/ui/badge"
import { useState, useRef, useEffect } from "react"
import { useSearchParams } from "react-router"
import { ArrowDownToLine, Search, ShoppingCart, User, Receipt, Wallet, Settings, LogOut, ChevronLeft, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toast"
import { SearchPanel } from "@/components/ui/search-panel"
import { useSearchNav } from "@/lib/use-search-nav"
import { useCart } from "@/lib/cart"
import { setSignedIn, useSignedIn } from "@/lib/signed-in"
import { LoginDialog } from "@/components/app/login-dialog"
import { CartDrawer } from "@/components/app/cart-drawer"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { UserAvatar } from "@/components/ui/user-avatar"
import { CURRENT_USERNAME } from "@/components/app/settings-view"

// ─── Figma source: L9yw4Yaec9YtAXGxP8q4fu node 20458:305 ─────────────────────
// States: default | focus | filled
// Background: always --background (#FEFFFB)
// Search area: on focus/filled → bg-muted + dark underline
// Placeholder: muted-foreground (rgba(84,84,69,0.75) in light)

interface TopbarProps {
  placeholder?: string
  /** Right-side slot — pass avatar, studio button, etc. */
  actions?: React.ReactNode
  /** When set, a ◀ back chevron appears at the far left (detail pages).
   *  Back lives in the chrome — not in the page gutter — so it's
   *  unaffected by the responsive `px-page` gutter. */
  onBack?: () => void
  className?: string
}

export function Topbar({
  placeholder = "Search for Artists, Albums or Songs",
  actions,
  onBack,
  className,
}: TopbarProps) {
  const [focused, setFocused] = useState(false)
  const { query, submit, clear } = useSearchNav()
  const [value, setValue] = useState(query)
  const inputRef = useRef<HTMLInputElement>(null)

  // Keep the field in sync with the active query (navigations, deep links).
  useEffect(() => { setValue(query) }, [query])

  const isFocusOrFilled = focused || value.length > 0

  const runSearch = (q: string) => {
    submit(q)
    setValue(q)
    setFocused(false)
    inputRef.current?.blur()
  }

  // Search field — left padding tightens when the back button precedes it
  // (the button + gap already supply the left inset).
  const searchEl = (
    <div className="relative flex flex-1 h-full min-w-0">
    <div
      className={cn(
        "flex flex-1 min-w-0 h-full items-center gap-2 pr-4 transition-colors cursor-text",
        onBack ? "pl-2" : "pl-[18px]",
        // Transparent at rest so the frosted-glass header shows through;
        // opaque muted only when focused/filled (the active input field).
        // The active black underline is pulled down 1px (`-mb-px`) so it
        // sits ON the header's bottom hairline instead of stacking above
        // it — one line, not a double underline.
        isFocusOrFilled ? "bg-muted border-b border-foreground -mb-px" : "bg-transparent",
      )}
      onClick={() => inputRef.current?.focus()}
    >
      <Search className="size-5 shrink-0 text-muted-foreground" />
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); runSearch(value) } }}
        placeholder={placeholder}
        className={cn(
          // `min-w-0` — without it the input's intrinsic size wins over
          // `flex-1` and the placeholder runs out under the right actions.
          "flex-1 min-w-0 bg-transparent border-none outline-none text-base font-normal",
          "text-foreground placeholder:text-muted-foreground",
        )}
      />
      {/* Clear — also the way OUT of a search. Submitting puts the query in
          the URL and the results replace the Explore page; without this
          there was no control that took you back, only the browser's.
          Clearing empties the field and, when results are showing, drops
          `?q=` so Explore returns to its resting state. `onMouseDown`
          prevents the blur that would otherwise close the suggestions
          panel before the click lands. */}
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onMouseDown={e => e.preventDefault()}
          onClick={e => { e.stopPropagation(); setValue(""); if (query) clear() }}
          className="state-fade shrink-0 text-muted-foreground hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
      {/* Recent searches / suggestions — anchored under the field. */}
      {focused && (
        <SearchPanel
          query={value}
          onPick={runSearch}
          className="absolute left-2 right-2 top-full z-50 mt-2 max-h-[60vh] overflow-y-auto"
        />
      )}
    </div>
  )

  return (
    <header
      className={cn(
        // Frosted-glass surface — same material as the mobile FooterNav
        // (`.frosted-glass`): translucent, backdrop-blurred, with a simple
        // bottom hairline. `pr-3` gives 12px right gutter so the profile
        // icon aligns with the right-edge chevrons in detail-view headers.
        "h-[54px] w-full frosted-glass border-b border-border/50 flex items-center gap-6 pr-3 shrink-0",
        className
      )}
    >
      {/* ── Search area (+ optional back chevron) ───────────────────── */}
      {onBack ? (
        <div className="flex flex-1 h-full items-center min-w-0">
          <Button variant="ghost" size="icon-sm" aria-label="Back" onClick={onBack} className="ml-2 mr-1 shrink-0">
            <ChevronLeft />
          </Button>
          {searchEl}
        </div>
      ) : searchEl}

      {/* ── Right actions slot ──────────────────────────────────────── */}
      {actions && (
        <div className="flex items-center gap-2 shrink-0">
          {actions}
        </div>
      )}
    </header>
  )
}

// ─── Mode toggle ──────────────────────────────────────────────────────────────
//
// ─── Cart icon ──────────────────────────────────────────────────────────────
//
// Renders a 40×40 hit-area icon button (visually 32px) that opens the
// CartDrawer. A small count badge sits top-right when the cart isn't empty;
// the icon hides the badge entirely at count=0 to stay quiet.

function CartButton({ onOpen }: { onOpen: () => void }) {
  const cart = useCart()

  return (
    /* `Button variant="ghost" size="icon"` — 40px, ghost's own hover, the
       press and the focus ring — instead of a hand-drawn 40px circle that had
       the geometry right and everything else missing. The count badge sits on
       top of it, which is why the `relative` stays. */
    <Button
      variant="ghost"
      size="icon"
      onClick={onOpen}
      aria-label={`Open cart${cart.count > 0 ? ` (${cart.count} items)` : ""}`}
      className="relative text-foreground"
    >
      <ShoppingCart className="size-[18px]" />
      {cart.count > 0 && (
        <Badge
          aria-hidden="true"
          variant="inverse"
          shape="pill"
          // Anchored by its LEFT edge at the icon's upper-right corner, so a
          // second digit grows outward. Pinned by its right edge, "12" grew
          // inward and covered most of the 18px cart.
          className="absolute top-0 left-6"
        >
          {cart.count > 99 ? "99+" : cart.count}
        </Badge>
      )}
    </Button>
  )
}

/*
 * The topbar narrows with the shell (the playlist editor docks beside it), so
 * the trigger is the HEADER's width, not the viewport's — below this the search
 * field would run under the actions. The cart then folds into the profile menu.
 */
const COMPACT_HEADER = 560

function useCompactHeader(ref: React.RefObject<HTMLElement | null>) {
  const [compact, setCompact] = useState(false)
  useEffect(() => {
    const header = ref.current?.closest("header")
    if (!header) return
    const ro = new ResizeObserver(([entry]) =>
      setCompact(entry.contentRect.width < COMPACT_HEADER))
    ro.observe(header)
    return () => ro.disconnect()
  }, [ref])
  return compact
}

// ─── Profile menu (avatar dropdown) ─────────────────────────────────────────
//
// Identity-side actions only — no "Switch to Studio". Studio access lives in
// the sidebar where the user's role-switching mental model already sits.
// Exported so the mobile header reuses the SAME menu (which auto-presents as
// a bottom sheet on touch via the responsive DropdownMenu).

export function ProfileMenu({ avatarClassName, triggerClassName, onOpenCart }: {
  avatarClassName?: string
  /** Extra classes on the trigger button itself — the mobile header's target
   *  growth. Not on by default: in the Topbar the avatar sits 8px from the
   *  cart, and a pseudo-element on one would reach into the other. */
  triggerClassName?: string
  /** Set only when the cart button is hidden — the cart folds in here instead. */
  onOpenCart?: () => void
}) {
  const [, setParams] = useSearchParams()
  const cart = useCart()
  const go = (view: string) => {
    setParams(prev => {
      const next = new URLSearchParams(prev)
      if (view === "Home") next.delete("page")
      else next.set("page", view)
      return next
    }, { replace: true })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open profile menu"
        className={cn("rounded-full shrink-0 hover:opacity-90 transition-opacity outline-none focus-ring", triggerClassName)}
      >
        <UserAvatar username={CURRENT_USERNAME} className={avatarClassName} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="min-w-[200px]">
        {/* Cart leads the menu only when the topbar dropped its own button. */}
        {onOpenCart && (
          <>
            <DropdownMenuItem onClick={onOpenCart}>
              <ShoppingCart className="size-4" />
              Cart
              {cart.count > 0 && (
                <span className="ms-auto text-small text-muted-foreground tabular-nums">
                  {cart.count > 99 ? "99+" : cart.count}
                </span>
              )}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem>
          <User className="size-4" />
          Your profile
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => go("Purchases")}>
          <Receipt className="size-4" />
          Your purchases
        </DropdownMenuItem>
        {/* Wallet is per-user (buying + receiving sales both flow
             through it), so it lives here rather than inside Studio →
             Shop. From here the user can top-up for purchases AND, if
             they're a seller, wire payouts to their bank. */}
        <DropdownMenuItem onClick={() => go("Wallet")}>
          <Wallet className="size-4" />
          Wallet
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => go("Settings")}>
          <Settings className="size-4" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => setSignedIn(false)}>
          <LogOut className="size-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// ─── Default actions used in demo ─────────────────────────────────────────────

/*
 * "Install app" — the way to get muza as an installed app (a PWA), left of
 * the cart, as on staging. A ghost `sm` Button: it is an offer, not an
 * action of the page, so it is the quietest thing in the bar.
 *
 * In the app it calls the browser's install prompt. The prototype has no web
 * app manifest, so nothing can be installed: if a browser offers a prompt
 * anyway it is used, otherwise the button says so. Hidden once the page runs
 * as an installed app, and in the compact header, where the bar keeps only
 * the search and the profile menu.
 */
function InstallAppButton() {
  const { add: toast } = useToast()
  const [prompt, setPrompt] = useState<{ prompt: () => void } | null>(null)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    setInstalled(window.matchMedia("(display-mode: standalone)").matches)
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as unknown as { prompt: () => void }) }
    window.addEventListener("beforeinstallprompt", onPrompt)
    return () => window.removeEventListener("beforeinstallprompt", onPrompt)
  }, [])

  if (installed) return null
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => {
        if (prompt) prompt.prompt()
        else toast({ type: "info", title: "Installing the app is not in the prototype yet" } as never)
      }}
    >
      <ArrowDownToLine />
      Install app
    </Button>
  )
}

/*
 * "Log in" — what stands where the avatar stands once you are in. `sm`, the
 * height of "Install app" beside it: the fill already makes it the first thing
 * in the bar, and a 48px button in a 54px bar left 3px above and below. The
 * phone header uses the same one, with a 44px target around it.
 */
export function LoginButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size="sm" className={className} onClick={() => setOpen(true)}>Log in</Button>
      <LoginDialog open={open} onOpenChange={setOpen} onSubmitted={() => setSignedIn(true)} />
    </>
  )
}

export function TopbarDefaultActions() {
  const signedIn = useSignedIn()
  const ref = useRef<HTMLDivElement>(null)
  const compact = useCompactHeader(ref)
  // The drawer is owned here so BOTH triggers (button and menu item) open the
  // same one — swapping trigger must not swap drawer state.
  const [cartOpen, setCartOpen] = useState(false)

  // Signed out: no cart and no profile menu, both belong to an account.
  if (!signedIn) return (
    <div ref={ref} className="flex items-center gap-2">
      {!compact && <InstallAppButton />}
      <LoginButton />
    </div>
  )

  return (
    <div ref={ref} className="flex items-center gap-2">
      {!compact && <InstallAppButton />}
      {!compact && <CartButton onOpen={() => setCartOpen(true)} />}
      <ProfileMenu onOpenCart={compact ? () => setCartOpen(true) : undefined} />
      <CartDrawer open={cartOpen} onOpenChange={setCartOpen} />
    </div>
  )
}
