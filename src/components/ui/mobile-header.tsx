"use client"

/*
 * MobileHeader — the frosted top bar for phone layouts. Shares the exact
 * glass surface as the bottom FooterNav (`.frosted-glass`), just bordered
 * on the bottom instead of the top, so the two bookend the screen with
 * the same material.
 *
 * It's composed from small primitives so each context (Home / Library /
 * Explore + their search states) is just a different arrangement:
 *   · MobileTitleRow   — big title (or the logo) + trailing (avatar or icon pills)
 *   · MobileSearchBar  — pill search input (+ optional Cancel / clear)
 *   · MobilePillTabs   — horizontal-scroll filter pills
 *   · MobileScopeToggle— 2-segment scope switch (Catalog / Library)
 *   · MobileIconButton — round secondary icon button (+ / search)
 *
 * Figma: file dbSHgvquI2o4TFie2iAJxv › 4973:204176 (+ siblings).
 */

import { Search, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Chip } from "@/components/ui/chip"

// ── Surface ──────────────────────────────────────────────────────────
export function MobileHeader({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <header
      className={cn(
        // Same glass as FooterNav; bottom hairline since it's a top bar.
        "frosted-glass border-b border-border/50 sticky top-0 z-30 select-none",
        // 12px horizontal = the phone page gutter; safe-area top inset.
        "px-3 pt-[max(12px,env(safe-area-inset-top))] pb-3 flex flex-col gap-3",
        className,
      )}
    >
      {children}
    </header>
  )
}

// ── Title row ────────────────────────────────────────────────────────
// `logo` stands in for the title's text (Home shows the brand, not its own
// name). `title` stays required and remains the heading for a screen reader.
// The logo sits outside the h1 because the h1 truncates, and that clips: the
// mark swings past its own box while it spins.
export function MobileTitleRow({ title, logo, trailing }: { title: string; logo?: React.ReactNode; trailing?: React.ReactNode }) {
  return (
    // Fixed, not `min-h`: the title's line box (48px) is taller than anything
    // beside it, so with a minimum the text set the height, and this row was
    // 48 where Library's own (title ⇄ search field) is 40. The title and the
    // avatar hopped on every change of tab. 40 is the search field's height.
    <div className="flex items-center justify-between gap-3 h-10">
      {logo
        ? <><h1 className="sr-only">{title}</h1>{logo}</>
        : <h1 className="text-2xlarge font-medium tracking-tight text-foreground truncate">{title}</h1>}
      {trailing && <div className="flex items-center gap-2 shrink-0">{trailing}</div>}
    </div>
  )
}

// Round secondary icon button (the + / search pills next to a title).
export function MobileIconButton({ label, onClick, children }: { label: string; onClick?: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="relative touch-target flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground transition-[background-color] duration-[130ms] ease-[cubic-bezier(0.2,0,0,1)] hover:bg-secondary-hover active:bg-press-on-secondary outline-none focus-ring [&_svg]:size-[18px] after:absolute after:-inset-0.5 after:content-['']"
    >
      {children}
    </button>
  )
}

// Trailing avatar.
export function MobileAvatar({ src }: { src: string }) {
  return <img src={src} alt="" draggable={false} className="size-9 rounded-full object-cover bg-secondary shrink-0 art-edge" />
}

// ── Search bar ───────────────────────────────────────────────────────
export function MobileSearchBar({
  value, onChange, placeholder = "Search", autoFocus,
  onCancel, onClear, onFocus, onSubmit,
}: {
  value?: string
  onChange?: (v: string) => void
  placeholder?: string
  autoFocus?: boolean
  /** Show a "Cancel" link to the right (focused / search mode). */
  onCancel?: () => void
  /** Show a clear (✕) inside the field when there's a value. */
  onClear?: () => void
  /** Fired when the input gains focus (drives the idle→focused state). */
  onFocus?: () => void
  /** Fired on Enter (drives focused→submitted, reveals result filters). */
  onSubmit?: () => void
}) {
  return (
    <div className="flex items-center gap-1">
      {/* 40 of paint (the ladder's `default`), 44 of target. An input cannot
          carry a pseudo-element, so the pill is a `label` and carries it: a
          tap just outside the paint still focuses the field. It used to grow
          to 44 on a coarse pointer instead, a height on no ladder. The target
          sits BEHIND the content (`isolate` + `-z-10`): on top, it would take
          every tap meant for the text caret and the clear button. */}
      <label className="relative isolate touch-target after:-z-10 flex flex-1 min-w-0 items-center gap-2 h-10 rounded-full bg-secondary pl-4 pr-3">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input
          value={value}
          onChange={e => onChange?.(e.target.value)}
          onFocus={onFocus}
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); onSubmit?.() } }}
          placeholder={placeholder}
          // Explicit, or the wrapping label names the field "Clear" after
          // the button inside it.
          aria-label={placeholder}
          autoFocus={autoFocus}
          className="flex-1 min-w-0 self-stretch bg-transparent outline-none text-base font-normal text-foreground placeholder:text-muted-foreground"
        />
        {onClear && value
          ? <button type="button" onClick={onClear} aria-label="Clear" className="relative touch-target state-fade shrink-0 text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
          : null}
      </label>
      {onCancel && (
        <button type="button" onClick={onCancel} className="relative touch-target shrink-0 px-2 text-base font-normal text-primary-text">
          Cancel
        </button>
      )}
    </div>
  )
}

// ── Pill tabs / filters ──────────────────────────────────────────────
export interface PillTab {
  value: string
  label: string
  /** Optional leading glyph — for tabs that aren't a plain content type
   *  (e.g. the "Selection" tab in the Add-music sheet). */
  icon?: React.ReactNode
  /** Optional trailing count badge (Chip renders it). */
  count?: number | string
  /** Accessible name for a tab with no visible label (an icon-only ✕). */
  ariaLabel?: string
}

export function MobilePillTabs({ tabs, value, onChange, className }: {
  tabs: PillTab[]
  /** More than one tab can be lit: a type and a filter on it. */
  value: string | string[]
  onChange?: (v: string) => void
  /** Override the bleed to match the HOST's gutter (default: the mobile
   *  header's 12px). A strip that stops short of its surface edge crops
   *  scrolled pills on a line that aligns with nothing — e.g. inside a
   *  `p-6` dialog, pass `-mx-6 px-6`. */
  className?: string
}) {
  return (
    // Bleed to the edges so pills scroll under the host's gutter.
    <div className={cn(
      "-mx-3 px-3 flex gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
      // Room for the pills' 44px hit areas INSIDE the scroll box, taken back
      // with a negative margin so the strip occupies the same space as
      // before. Without it the 2px each target hangs past its 40px pill
      // overflows the box on the cross axis — and a scroller that overflows
      // on one axis scrolls on both, which is what made the strip drift up
      // and down under a finger.
      "py-0.5 -my-0.5 overflow-y-hidden",
      className,
    )}>
      {tabs.map(t => (
        <Chip
          key={t.value}
          /* `md`, the height of `MobileSearchBar` and of the desktop's
             `ChipChoice`: the filter row and the search field are the same
             row on neighbouring tabs, and a control at 32 beside one at 40
             read as two systems. It was `sm` for a while so that three tabs
             fit a 375px screen; fewer fit now, and the pill cut off at the
             edge is what says the strip scrolls. */
          size="md"
          selected={Array.isArray(value) ? value.includes(t.value) : t.value === value}
          count={t.count}
          aria-label={t.ariaLabel}
          onClick={() => onChange?.(t.value)}
          className="touch-target shrink-0 [&_svg]:size-4 [&_svg]:shrink-0"
        >
          {t.icon}
          {t.label}
        </Chip>
      ))}
    </div>
  )
}

// ── Scope toggle (segmented) ─────────────────────────────────────────
export function MobileScopeToggle({ options, value, onChange }: {
  options: PillTab[]
  value: string
  onChange?: (v: string) => void
}) {
  return (
    <div className="flex items-center gap-1 rounded-full bg-muted/70 p-1">
      {options.map(o => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange?.(o.value)}
            aria-pressed={active}
            className={cn(
              "relative touch-target flex-1 h-8 rounded-full text-small font-medium transition-colors outline-none focus-ring",
              active ? "bg-background text-foreground shadow-[0_1px_2px_rgba(13,13,4,0.10)]" : "text-muted-foreground",
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
