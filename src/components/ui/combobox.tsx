"use client"

import * as React from "react"
import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox"
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { CONTROL_SIZE, CONTROL_PAD_Y, CONTROL_PAD_GLYPH, CONTROL_GLYPH_NUDGE, type ControlSize } from "@/lib/control-size"
import { useIsMobile } from "@/lib/use-media-query"
import { sheetPositionerClass, sheetPopupClass } from "@/components/ui/dialog"

// ─── Combobox ─────────────────────────────────────────────────────────────────
//
// Figma source: L9yw4Yaec9YtAXGxP8q4fu › node 430:4114
//
// A searchable dropdown select. Built on @base-ui/react/combobox.
//
// Usage:
//   <Combobox>
//     <ComboboxTrigger placeholder="Select genre…" />
//     <ComboboxContent>
//       <ComboboxItem value="hip-hop">Hip-Hop</ComboboxItem>
//       <ComboboxItem value="electronic">Electronic</ComboboxItem>
//     </ComboboxContent>
//   </Combobox>
// ─────────────────────────────────────────────────────────────────────────────

const Combobox = ComboboxPrimitive.Root

const ComboboxValue = ComboboxPrimitive.Value

interface ComboboxTriggerProps {
  /** Lands on the text field, so a `<Label htmlFor>` names it and a click
   *  on the label focuses it. Without it the label pointed at nothing. */
  id?: string
  placeholder?: string
  className?: string
  showSearchIcon?: boolean
  /** Height + type step — the shared control ladder (`sm` 32 · `default` 40 ·
   *  `lg` 48), so the field lines up with the Button beside it. */
  size?: ControlSize
}

function ComboboxTrigger({ id, className, placeholder, showSearchIcon = true, size = "lg" }: ComboboxTriggerProps) {
  return (
    <ComboboxPrimitive.InputGroup
      data-size={size}
      className={cn(
        "relative flex w-full items-center",
        "rounded-full border border-border bg-background",
        "gap-2",
        // A search icon on the left and a chevron on the right, so the padding
        // is the shared glyph inset on both sides (`lib/control-size`).
        CONTROL_SIZE[size],
        CONTROL_PAD_Y[size],
        CONTROL_PAD_GLYPH[size].both,
        "hover:border-foreground/30",
        "focus-within:border-ring focus-ring-within",
        "transition-colors",
        className
      )}
    >
      {showSearchIcon && <SearchIcon className={cn(CONTROL_GLYPH_NUDGE[size], "size-4 shrink-0 text-muted-foreground pointer-events-none")} />}
      <ComboboxPrimitive.Input
        id={id}
        data-slot="combobox-input"
        placeholder={placeholder}
        className={cn(
          // `min-w-0` is load-bearing, not tidiness. A flex item's `min-width` is
          // `auto`, and an `<input>`'s intrinsic width is ~189px, so `flex-1`
          // alone could not shrink it: every Combobox narrower than ~230px had
          // its own input and chevron hanging out past the pill's right edge.
          "min-w-0 flex-1 bg-transparent font-normal text-foreground outline-none",
          "placeholder:text-muted-foreground",
          "disabled:cursor-not-allowed disabled:opacity-50",
        )}
      />
      <ComboboxPrimitive.Trigger
        className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
        tabIndex={-1}
      >
        <ChevronDownIcon className={cn(CONTROL_GLYPH_NUDGE[size], "size-4 transition-transform duration-200 [[aria-expanded=true]_&]:rotate-180")} />
      </ComboboxPrimitive.Trigger>
    </ComboboxPrimitive.InputGroup>
  )
}

type ComboboxContentProps =
  Omit<ComboboxPrimitive.Popup.Props, "children"> &
  Pick<ComboboxPrimitive.Positioner.Props, "sideOffset" | "side"> & {
    /** Either plain JSX (renders unfiltered — every child shown) or a
     *  function `(item, index) => ReactNode`. The function-child form
     *  is required for live filtering: base-ui only filters when the
     *  parent Combobox has `items` set AND children is a function. */
    children?: React.ReactNode | ((item: any, index: number) => React.ReactNode)
  }

function ComboboxContent({
  className,
  children,
  sideOffset = 4,
  side = "bottom",
  ...props
}: ComboboxContentProps) {
  const mobile = useIsMobile()
  return (
    <ComboboxPrimitive.Portal keepMounted>
      {/* Below the presentation gate the list is a BOTTOM SHEET, like Select
          and DatePicker. A `w-(--anchor-width)` popup is a desktop shape: it
          inherits the field's width and opens next to it, which on a phone
          means a narrow list halfway up the screen, away from the thumb, with
          the keyboard about to cover whatever is left. Same two class strings
          the other two import from `dialog.tsx`. */}
      {mobile && (
        <ComboboxPrimitive.Backdrop className="fixed inset-0 z-40 bg-foreground/20 data-open:animate-in data-open:fade-in-0" />
      )}
      <ComboboxPrimitive.Positioner
        className={cn("isolate z-50", mobile && sheetPositionerClass)}
        sideOffset={mobile ? 0 : sideOffset}
        /* The side is the CALLER's, because the popup never flips (below):
           a field at the foot of a page — Shop settings › Tax residency, the
           last thing on it — has no room under it, and a list that only
           shrinks there is a list of one row. Such a field passes
           `side="top"`. Default `bottom`. */
        side={mobile ? undefined : side}
        /* Never FLIP sides; stay on the side given and shrink instead (the popup's
           max-height reads `--available-height`). With the default flip a
           long list near the viewport edge ping-ponged top ↔ bottom about a
           thousand times a second (measured: data-side writes alternating
           without end) and froze the tab: Shop settings → Tax residency.
           Flip with `fallbackAxisSide: "none"` still looped; only shift is
           stable. */
        collisionAvoidance={{ side: "shift", align: "shift", fallbackAxisSide: "none" }}
      >
        <ComboboxPrimitive.Popup
          data-slot="combobox-content"
          className={cn(
            "isolate z-50 w-(--anchor-width) min-w-48",
            // Fit the space actually left on its side, so with flipping off
            // (see the Positioner) it shrinks rather than covering the field.
            "max-h-[min(var(--available-height),20rem)]",
            /* Scrolls vertically, clips horizontally. It was `overflow-hidden`
               on one line and `overflow-y-auto` on the line before: tailwind-
               merge keeps the LATER of the two, so the list could not scroll
               — 250 countries and no way past the first six. */
            "origin-(--transform-origin) overflow-x-hidden overflow-y-auto",
            "rounded-xl bg-popover p-1 text-popover-foreground",
            "shadow-md ring-1 ring-foreground/10",
            "duration-100",
            "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
            "data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2",
            mobile && cn(sheetPopupClass, "data-open:zoom-in-100 data-open:slide-in-from-bottom-4"),
            className
          )}
          {...props}
        >
          <ComboboxPrimitive.List>{children}</ComboboxPrimitive.List>
          {/* Always mounted, so a screen reader hears it change; empty while
              there are results, and then its padding was a blank strip under
              the last row. */}
          <ComboboxPrimitive.Empty className="py-4 empty:py-0 text-center text-small text-muted-foreground">
            No results found.
          </ComboboxPrimitive.Empty>
        </ComboboxPrimitive.Popup>
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  )
}

function ComboboxGroup({ className, ...props }: ComboboxPrimitive.Group.Props) {
  return (
    <ComboboxPrimitive.Group
      data-slot="combobox-group"
      className={cn("", className)}
      {...props}
    />
  )
}

function ComboboxGroupLabel({
  className,
  ...props
}: ComboboxPrimitive.GroupLabel.Props) {
  return (
    <ComboboxPrimitive.GroupLabel
      data-slot="combobox-group-label"
      className={cn("px-2.5 py-1.5 text-xsmall font-normal text-muted-foreground", className)}
      {...props}
    />
  )
}

function ComboboxItem({
  className,
  children,
  hideIndicator,
  ...props
}: ComboboxPrimitive.Item.Props & { hideIndicator?: boolean }) {
  return (
    <ComboboxPrimitive.Item
      data-slot="combobox-item"
      className={cn(
        "state-fade relative flex w-full cursor-default items-center gap-2",
        "rounded-lg px-2.5 py-1.5",
        "text-small font-normal outline-none select-none",
        "focus:bg-accent focus:text-accent-foreground",
        "data-highlighted:bg-accent data-highlighted:text-accent-foreground",
        "data-disabled:pointer-events-none data-disabled:opacity-50",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      {children}
      {!hideIndicator && (
        <ComboboxPrimitive.ItemIndicator className="ml-auto">
          <CheckIcon className="size-4" />
        </ComboboxPrimitive.ItemIndicator>
      )}
    </ComboboxPrimitive.Item>
  )
}

function ComboboxSeparator({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="combobox-separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  )
}

export {
  Combobox,
  ComboboxValue,
  ComboboxTrigger,
  ComboboxContent,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxItem,
  ComboboxSeparator,
}
