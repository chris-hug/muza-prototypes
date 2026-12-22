"use client"

import * as React from "react"
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"

import { cn } from "@/lib/utils"
import { CONTROL_LABEL_LIFT } from "@/lib/control-size"

// ─── Toggle ───────────────────────────────────────────────────────────────────
//
// A two-state pressed/unpressed button. Standalone metrics match Button sm
// (h-8, px-3, text-2xsmall, font-normal) so a Toggle drops cleanly into a
// row of small buttons. When nested in a ToggleGroup, it inherits height
// and padding from the group's `data-size` (matching TabsTrigger behavior).
//
// Pressed state: `bg-background` lifted pill with `shadow-sm` — same look
// as the topbar's theme picker. Unpressed = transparent + muted text.
// ─────────────────────────────────────────────────────────────────────────────

interface ToggleProps extends TogglePrimitive.Props {
  /** Standalone size — ignored when nested in a ToggleGroup (group wins). */
  size?: "sm" | "default" | "lg"
}

const STANDALONE_SIZE = {
  sm:      `h-8 px-3 text-2xsmall font-normal ${CONTROL_LABEL_LIFT.sm}`,
  default: `h-10 px-[18px] text-small font-medium ${CONTROL_LABEL_LIFT.default}`,
  lg:      `h-12 px-10 text-small font-medium ${CONTROL_LABEL_LIFT.lg}`,
} as const

function Toggle({ className, size = "sm", ...props }: ToggleProps) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(
        // Base — shared by standalone + grouped uses. `relative z-10` keeps
        // the label above the group's travelling pill, which is `z-0`.
        "relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full outline-none",
        "transition-[color,background-color,border-color,outline-color] duration-[130ms] ease-[cubic-bezier(0.2,0,0,1)]",
        // Press is colour, never geometry — a segmented control that moves
        // fights the pill travelling underneath it.
        "active:bg-press-on-muted",
        "text-muted-foreground hover:text-foreground",
        "focus-ring",
        "disabled:pointer-events-none disabled:opacity-50",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",

        // Standalone defaults — applied when NOT inside a ToggleGroup. The
        // group context overrides via more-specific group-data selectors
        // below, so these only "win" for bare <Toggle/> usage.
        STANDALONE_SIZE[size],

        // Inside ToggleGroup — fill the group's height + read size from the
        // group's data-size. Mirrors how TabsTrigger reads from TabsList.
        "group-data-[size]/toggle-group:h-full group-data-[size]/toggle-group:flex-1",
        "group-data-[size=sm]/toggle-group:px-3 group-data-[size=sm]/toggle-group:text-2xsmall group-data-[size=sm]/toggle-group:font-normal",
        // `pb-[3px]` is CONTROL_LABEL_LIFT.default, spelled out because
        // Tailwind needs the whole class: the item is 40px in a 48px group.
        "group-data-[size=default]/toggle-group:pb-[3px]",
        "group-data-[size=default]/toggle-group:px-6 group-data-[size=default]/toggle-group:text-small group-data-[size=default]/toggle-group:font-normal",
        "group-data-[size=lg]/toggle-group:px-8 group-data-[size=lg]/toggle-group:text-small group-data-[size=lg]/toggle-group:font-medium",

        // Pressed — soft "lifted pill" matching the topbar theme toggle.
        "data-pressed:bg-background data-pressed:text-foreground data-pressed:shadow-sm",
        // …except inside a single-select ToggleGroup, where the group draws
        // ONE pill and slides it between items. The fill moves to that
        // element so the mark travels instead of switching on in one place
        // and off in another — the same swap `TabsTrigger` made for its
        // underline. `multiple` groups set no `data-travel`, so every pressed
        // item keeps its own pill, which is what multi-select means.
        "group-data-[travel=true]/toggle-group:data-pressed:bg-transparent",
        "group-data-[travel=true]/toggle-group:data-pressed:shadow-none",

        className,
      )}
      {...props}
    />
  )
}

export { Toggle }
export type { ToggleProps }
