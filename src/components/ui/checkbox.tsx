"use client"

import * as React from "react"
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox"
import { CheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { useTick, TICK_CLASS } from "@/lib/use-tick"

// ─── Checkbox ─────────────────────────────────────────────────────────────────
//
// Figma source: L9yw4Yaec9YtAXGxP8q4fu › node 46:112
//
// Has optional description text below the label (handled by the consumer via
// the CheckboxField helper below, or manually with Label + p).
//
// States: unchecked · checked · indeterminate · disabled
// ─────────────────────────────────────────────────────────────────────────────

function Checkbox({ className, onCheckedChange, ...props }: CheckboxPrimitive.Root.Props) {
  const { tickProps, tick } = useTick()

  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      {...tickProps}
      onCheckedChange={(checked, details) => {
        tick()
        onCheckedChange?.(checked, details)
      }}
      className={cn(
        // Layout
        "peer relative flex size-4 shrink-0 items-center justify-center",
        // Shape — Figma: 3px radius, muted-foreground border at 0.5px
        // Fixed px value — must NOT scale with --radius (would become a circle)
        "rounded-[3px] border border-muted-foreground",
        // Transitions + outline
        "transition-colors outline-none",
        // Touch target expansion
        "after:absolute after:-inset-x-3 after:-inset-y-2",
        // Focus ring
        "focus-visible:border-ring focus-ring",
        // Disabled
        "disabled:cursor-not-allowed disabled:opacity-50",
        "group-has-disabled/field:opacity-50",
        // Invalid
        "aria-invalid:border-destructive invalid-ring",
        "aria-invalid:aria-checked:border-primary",
        // Dark mode default bg
        "dark:bg-input/30",
        // Checked state
        "data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground",
        "dark:data-checked:bg-primary",
        /* The spring, from `useTick` — driven by the CHANGE, not the state.
           `muzaTick` is the pick mark's bounce at half amplitude: a checkbox
           is ticked in rows of six, and the louder curve repeated down a form
           reads as fidgeting. */
        TICK_CLASS,
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        // The glyph rides the box's spring rather than fading in on its own:
        // two animations on one mark read as a stutter.
        className="grid place-content-center text-current transition-none [&>svg]:size-3.5"
      >
        <CheckIcon />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

// ─── CheckboxField ─────────────────────────────────────────────────────────────
//
// Convenience wrapper that renders Checkbox + label + optional description.
// Mirrors the Figma checkbox component which shows label and optional
// description text below.
//
// Usage:
//   <CheckboxField
//     id="terms"
//     label="Accept terms & conditions"
//     description="By checking this you agree to our ToS."
//     defaultChecked
//   />
// ─────────────────────────────────────────────────────────────────────────────

interface CheckboxFieldProps extends CheckboxPrimitive.Root.Props {
  id: string
  label: React.ReactNode
  description?: React.ReactNode
}

function CheckboxField({ id, label, description, className, ...props }: CheckboxFieldProps) {
  return (
    <div className={cn("flex items-start gap-2.5", className)}>
      {/* `mt-1.5` centres the box on the first line's capitals, not on its line
          box: Founders Grotesk sits low in its line, and at `mt-0.5` the box
          stood 4px above the words. */}
      <Checkbox id={id} className="mt-1.5" {...props} />
      <div className="flex flex-col gap-0.5">
        <label
          htmlFor={id}
          className="text-small font-normal text-foreground leading-snug cursor-pointer peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
        >
          {label}
        </label>
        {description && (
          <p className="text-xsmall text-muted-foreground leading-snug">{description}</p>
        )}
      </div>
    </div>
  )
}

export { Checkbox, CheckboxField }
