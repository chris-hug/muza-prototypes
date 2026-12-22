"use client"

import { Badge } from "@/components/ui/badge"
import { CONTROL_GLYPH_NUDGE, CONTROL_LABEL_LIFT } from "@/lib/control-size"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

// ─── Shared filter trigger styling ────────────────────────────────────────────

export const filterTriggerCls = (active: boolean) =>
  cn(
    // Button's label lift for this height, not the field one. The Select + Input variant (`pt-[6px] pb-[10px]`)
    // sits too high for chips because the lighter `font-normal` weight
    // exposes more empty space above the glyphs than below.
    "press-ripple relative touch-target [--press-fill:var(--press-on-muted)]",
    "inline-flex items-center gap-1.5 h-10 pl-4 pr-3 rounded-full border",
    CONTROL_LABEL_LIFT.default,
    // House press: colour, 90ms, same curve as Button and Chip.
    "text-small font-normal whitespace-nowrap select-none cursor-pointer",
    "transition-[color,background-color,border-color] duration-[130ms] ease-[cubic-bezier(0.2,0,0,1)]",
    "focus-visible:outline-none focus-visible:border-ring focus-ring",
    active
      ? "border-foreground/40 bg-muted text-foreground"
      : "border-border bg-background text-foreground hover:border-foreground/30",
  )

// ─── FilterChevron ────────────────────────────────────────────────────────────

export function FilterChevron() {
  // The shared glyph nudge (`lib/control-size`), measured here against the
  // label's cap height: at 2px the chevron sat 1.35px LOW, at 1px 0.35.
  // A `top` offset, kept separate from the
  // `transform` used for the open-state rotation so the two don't compose
  // into a rotated translate that visually jumps the icon mid-animation.
  return (
    <ChevronDown className={cn(CONTROL_GLYPH_NUDGE.default, "pointer-events-none size-4 text-muted-foreground transition-transform duration-200 [[aria-expanded=true]_&]:rotate-180")} />
  )
}

// ─── FilterCount ──────────────────────────────────────────────────────────────

export function FilterCount({ count }: { count: number }) {
  if (count <= 0) return null
  return (
    <Badge variant="inverse" shape="pill">{count}</Badge>
  )
}
