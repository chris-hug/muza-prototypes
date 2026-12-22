"use client"

import * as React from "react"
import { XIcon } from "lucide-react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { CONTROL_LABEL_LIFT } from "@/lib/control-size"
import { Badge } from "@/components/ui/badge"

// ─── Chip ─────────────────────────────────────────────────────────────────────
//
// Figma source: L9yw4Yaec9YtAXGxP8q4fu › node 21232:6353 (filter) · 21232:6420 (dismissable)
//
// Chips are interactive filter/selection pills. Used for:
//   - Genre filters ("Hip-Hop", "Electronic")
//   - Tag selectors in music uploads
//   - Multi-select values in form fields
//
// Variants (from Figma):
//   default   — filter chip unselected: outline button style (bg-background, border-border, hover:bg-secondary)
//   secondary — dismissable chip: secondary fill (bg-secondary, border-border, hover:bg-accent) · node 21232:6353
//   selected  — active/selected: primary fill, border-primary
//
// Anatomy:
//   <Chip>           — filter chip (toggle), defaults to "default" variant
//   <ChipDismiss>    — dismissable chip with X button, defaults to "secondary" variant
//   <ChipChoice>     — a toolbar row of 40px chips, exactly one of them on
// ─────────────────────────────────────────────────────────────────────────────

const chipVariants = cva(
  [
    // Common: rounded pill, single-line, gap between label and any
    // inner adornment (count badge, leading icon). Size-specific
    // metrics live in the `size` variant below.
    "group/chip inline-flex items-center gap-2",
    "press-ripple relative [--press-fill:var(--press-on-muted)] rounded-full border pb-px",
    "font-normal whitespace-nowrap",
    "transition-[color,background-color,border-color,outline-color] duration-[130ms] ease-[cubic-bezier(0.2,0,0,1)] cursor-pointer select-none outline-none",
    "focus-ring",
    "disabled:pointer-events-none disabled:opacity-50",
  ],
  {
    variants: {
      variant: {
        // Filter chip unselected — outline button style (node 4971:83324)
        default:
          "border-border bg-background text-foreground hover:bg-muted",
        // Dismissable chip — muted fill, hover stays muted
        secondary:
          "border-border bg-muted text-foreground hover:bg-muted",
        // Selected state — primary fill
        selected:
          "border-primary bg-primary text-primary-foreground active:bg-primary-active",
        // Selected state — dark outline only (secondary toggle)
        "selected-outline":
          "border-foreground bg-muted text-foreground",
        // Ghost — no border/fill, just text. Used in header filter
        // bars (Discography) where the bar itself is visual chrome
        // and individual chips should read as lightweight nav.
        ghost:
          "border-transparent bg-transparent text-foreground hover:bg-muted",
      },
      size: {
        // sm — compact filter chip (default genres, tags). Figma: h-8 · px-3 · text-2xsmall.
        sm: "h-8 px-3 text-2xsmall",
        // md — header filter chip with count badge (Artist Discography,
        //      Library filter bars). h-10 matches Button `default`
        //      so it can sit in a toolbar next to a sort button +
        //      view toggle and read as one row.
        md: `h-10 px-4 text-small ${CONTROL_LABEL_LIFT.default}`,
      },
    },
    defaultVariants: {
      variant: "default",
      size:    "sm",
    },
  }
)

interface ChipProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof chipVariants> {
  selected?: boolean
  activeStyle?: "fill" | "outline"
  /** Optional count rendered as a pill `Badge` after the label. */
  count?: number | string
}

function Chip({
  className, variant, size, selected, activeStyle = "fill",
  count, children, ...props
}: ChipProps) {
  const resolvedVariant = selected
    ? (activeStyle === "outline" ? "selected-outline" : "selected")
    : (variant ?? "default")
  // One count size at every chip step (see Badge's `pill`): on the 32px chip
  // a larger count put the number above its own label, and the 40px chip
  // with a count is not used in the product.

  return (
    <button
      type="button"
      data-slot="chip"
      data-selected={selected || undefined}
      className={cn(chipVariants({ variant: resolvedVariant, size }), className)}
      {...props}
    >
      {children}
      {count !== undefined && (
        // The `count` variant owns both states (resting on the chip's fill,
        // and inverted while the chip is selected) — no colour patching here.
        <Badge shape="pill" variant="count">{count}</Badge>
      )}
    </button>
  )
}

// ── ChipDismiss — chip with X remove button ───────────────────────────────────

interface ChipDismissProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof chipVariants> {
  onDismiss?: () => void
  selected?: boolean
}

function ChipDismiss({
  className,
  variant,
  selected,
  onDismiss,
  children,
  ...props
}: ChipDismissProps) {
  const resolvedVariant = selected ? "selected" : (variant ?? "secondary")

  return (
    <span
      data-slot="chip-dismiss"
      className={cn(chipVariants({ variant: resolvedVariant }), "pr-1.5", className)}
      {...props}
    >
      <span className="truncate">{children}</span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onDismiss?.()
        }}
        aria-label={`Remove ${children}`}
        className={cn(
          "flex size-3.5 shrink-0 items-center justify-center rounded-full",
          "transition-colors focus-visible:outline-none focus-ring",
          selected
            ? "hover:bg-primary-foreground/20 text-primary-foreground/80"
            : "hover:bg-foreground/10 text-muted-foreground",
        )}
      >
        <XIcon className="size-2.5" />
      </button>
    </span>
  )
}

// ── ChipGroup — wraps chips in a flex row ─────────────────────────────────────

function ChipGroup({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="chip-group"
      className={cn("flex flex-wrap gap-1.5", className)}
      {...props}
    />
  )
}

// ── ChipChoice — pick one of a fixed set, in a toolbar ────────────────────────
//
// The desktop form of the filter row phones get from `MobilePillTabs`. It is
// the same Chip so the two cannot drift: this row used to be `Tabs`, first
// underlined and then `variant="pill"`, and the pill variant shares nothing
// with a Chip but the corner radius (pale `accent` against `primary`, no
// border against a border, medium against normal).
//
// `md`, so it reads as one row with the search field and the view toggle.
// It does not wrap: a Search with every category scrolls sideways instead.

function ChipChoice<T extends string>({
  options, value, onChange, className, ...props
}: Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> & {
  options: { value: T; label: React.ReactNode }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div
      role="group"
      data-slot="chip-choice"
      className={cn(
        "flex min-w-0 gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
        // A scroller clips both axes, and each chip needs 2px outside its
        // box: the focus ring, and the hit area that takes 40px up to 44.
        // The padding keeps both inside; the margin gives the space back so
        // the row still starts flush with the page heading. No `max-w-full`:
        // a shrink-wrapped parent measures this row WITH the negative margin,
        // 4px short, and 100% of that cut the last chip's right edge off.
        "p-0.5 -m-0.5 overflow-y-hidden",
        className,
      )}
      {...props}
    >
      {options.map(o => (
        <Chip
          key={o.value}
          size="md"
          selected={o.value === value}
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className="touch-target shrink-0"
        >
          {o.label}
        </Chip>
      ))}
    </div>
  )
}

export { Chip, ChipChoice, ChipDismiss, ChipGroup, chipVariants }
