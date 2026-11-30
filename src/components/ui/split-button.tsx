"use client"

/*
 * SplitButton — one obvious action, and a menu of its siblings.
 *
 * Two Buttons sharing one pill: the left one DOES the main thing on click,
 * the right one (a chevron) opens a `DropdownMenu` with every way of doing
 * it, the main one included. For a primary action that has a common case and
 * a rarer one — "Upload music": a release, or a whole catalog — where a plain
 * menu button would put a choice in front of everybody for the sake of a few.
 *
 * It is built FROM the system's parts and adds no look of its own: both
 * halves are `Button` at the same `variant` and `size`, the menu is
 * `DropdownMenu` (so below the gate it is a bottom sheet with big rows, like
 * every other menu), and rows with a sentence use `DropdownMenuItem`'s
 * `description`. What is SplitButton's own is the join:
 *
 *   · ONE pill. The halves meet with no gap and squared facing corners, so
 *     at rest the fill is continuous and the shape is the Button's own.
 *   · the divider is a hairline in the label's own colour at 30%, running
 *     the full height of the pill. Not a GAP: the first version cut the pill
 *     with 1px of page showing through and gave the chevron a square 48px
 *     block of its own — two buttons pushed together, reported as "does not
 *     look like it comes from our system". (An inset 20px rule was tried in
 *     between; full height reads as the clearer edge of two targets.)
 *   · the chevron zone is narrower than it is tall (28 / 36 / 44), and the
 *     label gives up most of its right padding to it, so the chevron reads
 *     as the end of the pill rather than as a second button.
 *   · hover and press fill one half at a time: that is the moment the two
 *     targets should show, and the only one.
 *
 * Touch: each half is a Button, so each is a 44px target on a coarse
 * pointer whatever it paints; at `lg` the chevron zone is 44 wide already.
 */

import * as React from "react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type ButtonProps = React.ComponentProps<typeof Button>

interface SplitButtonProps {
  /** The main action's label (and icon). */
  children: React.ReactNode
  /** The main action. */
  onClick?: () => void
  /** `DropdownMenuItem`s — every way of doing it, the main one first. */
  menu: React.ReactNode
  /** Accessible name of the chevron half, e.g. "More upload options". */
  menuLabel: string
  variant?: Extract<ButtonProps["variant"], "default" | "secondary" | "outline">
  size?: "sm" | "default" | "lg"
  disabled?: boolean
  className?: string
}

/* Per step: the label half's right padding (its left is Button's own) and
   the chevron zone's width. */
const STEP = {
  sm:      { label: "pr-2",   zone: "w-7 pl-0 pr-1" },
  default: { label: "pr-3",   zone: "w-9 pl-0 pr-1.5" },
  lg:      { label: "pr-5",   zone: "w-11 pl-0 pr-2" },
} as const

function SplitButton({
  children, onClick, menu, menuLabel,
  variant = "default", size = "lg", disabled, className,
}: SplitButtonProps) {
  const step = STEP[size]
  return (
    <div role="group" data-slot="split-button" className={cn("relative inline-flex", className)}>
      <Button
        variant={variant}
        size={size}
        disabled={disabled}
        onClick={onClick}
        className={cn("rounded-r-none border-r-0", step.label)}
      >
        {children}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant={variant}
              size={size}
              disabled={disabled}
              aria-label={menuLabel}
              className={cn("rounded-l-none border-l-0", step.zone)}
            />
          }
        >
          {/* The divider: a child of the chevron half, so it takes that
              half's ink (`currentColor`) on every variant and dims with it
              when disabled. Not a pseudo-element — Button's `::before` is the
              press ripple and `::after` the hit area. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-px bg-current opacity-30"
          />
          <ChevronDown className="transition-transform duration-200 [[aria-expanded=true]_&]:rotate-180" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={6} className="w-[360px] max-w-[calc(100vw-2rem)]">
          {menu}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

export { SplitButton }
