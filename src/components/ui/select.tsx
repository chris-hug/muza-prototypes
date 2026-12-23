"use client"

import * as React from "react"
import { Select as SelectPrimitive } from "@base-ui/react/select"

import { cn } from "@/lib/utils"
import { sheetPositionerClass, sheetPopupClass } from "@/components/ui/dialog"
import { CONTROL_SIZE, CONTROL_PAD_Y, CONTROL_PAD_GLYPH, CONTROL_GLYPH_NUDGE, type ControlSize } from "@/lib/control-size"
import { useIsMobile } from "@/lib/use-media-query"
import { ChevronDownIcon, CheckIcon, ChevronUpIcon } from "lucide-react"

/*
 * Below the presentation gate a Select opens as a BOTTOM SHEET, the way every
 * menu in the app does. It used to be the exception: a 9rem dropdown anchored
 * to its trigger, with 1.5-line rows, on a touch screen.
 *
 * Unlike `DropdownMenu`, this is done by RESTYLING the primitive rather than
 * swapping the root for a `Sheet`. A menu is a list of commands, so swapping
 * it costs nothing; a Select owns a VALUE — `Select.Value` renders the chosen
 * item's text, typeahead jumps to it, `ItemIndicator` ticks it. Re-housing all
 * of that in a Sheet would mean re-implementing it, and the copy would drift.
 *
 * The one thing in the way is that Base UI positions the popup with an inline
 * `style`. An `!important` declaration in a stylesheet beats a non-important
 * inline style, which is what these arbitrary utilities are for — the sheet
 * geometry wins, the behaviour is untouched.
 */

/*
 * Label map — why the trigger showed "a01" instead of "A Love Supreme".
 *
 * Base UI's `Select.Value` renders the raw VALUE unless the root is given an
 * `items` map of value → label. Not one of the eleven `Select`s in this repo
 * passed one, so every trigger printed its own id back at you the moment
 * something was picked — and a `defaultValue` showed an id from the start.
 *
 * Fixing it at eleven call sites would fix it eleven times and let the twelfth
 * bring it back, so the map is built here instead, by walking the elements
 * handed to `<Select>` and reading each `SelectItem`'s `value` and children.
 *
 * It has to be the ELEMENT TREE and not a mount-time registry: the popup is
 * not rendered while the Select is closed (`keepMounted` on the Portal does
 * not change that), so items have never mounted when the trigger first paints.
 * JSX children exist as objects either way, so this sees them all — including
 * the ones inside a `SelectGroup`, hence the recursion.
 */
function collectItemLabels(
  node: React.ReactNode,
  into: Record<string, React.ReactNode> = {},
): Record<string, React.ReactNode> {
  React.Children.forEach(node, child => {
    if (!React.isValidElement(child)) return
    const props = child.props as { value?: unknown; children?: React.ReactNode }
    if (child.type === SelectItem && props.value != null) {
      into[String(props.value)] = props.children
    }
    if (props.children) collectItemLabels(props.children, into)
  })
  return into
}

const SelectLabelsContext = React.createContext<Record<string, React.ReactNode>>({})

/*
 * Every Select in this app picks a STRING. Base UI's Root is generic and
 * types the value as `unknown`, so `onValueChange={v => setCarrier(v)}` did
 * not compile at any of the four call sites that wrote the obvious thing —
 * each of which would otherwise need its own cast. Narrowed once, here.
 *
 * `value` / `defaultValue` stay as the primitive types them (they accept
 * `null` for "nothing selected"); it is only the CALLBACK that is pinned.
 */
type SelectRootProps = Omit<
  SelectPrimitive.Root.Props<string, false>,
  "onValueChange"
> & {
  /** `null` means "cleared"; every call site in this app wants a string, so
   *  it arrives as `""` rather than as something to null-check. */
  onValueChange?: (
    value: string,
    eventDetails: SelectPrimitive.Root.ChangeEventDetails,
  ) => void
}

function Select({ children, onValueChange, ...props }: SelectRootProps) {
  const items = React.useMemo(() => collectItemLabels(children), [children])
  return (
    <SelectLabelsContext.Provider value={items}>
      {/* `items` is passed too, and not only for the label: it is what lets
          typeahead match on "A Love Supreme" rather than on "a03". */}
      <SelectPrimitive.Root<string, false>
        items={items}
        onValueChange={
          onValueChange && ((value, details) => onValueChange(value ?? "", details))
        }
        {...props}
      >
        {children}
      </SelectPrimitive.Root>
    </SelectLabelsContext.Provider>
  )
}

function SelectGroup({ className, ...props }: SelectPrimitive.Group.Props) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      className={cn("scroll-my-1 p-1", className)}
      {...props}
    />
  )
}

function SelectValue({ className, children, placeholder, ...props }: SelectPrimitive.Value.Props) {
  const labels = React.useContext(SelectLabelsContext)
  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      className={cn("flex flex-1 text-left", className)}
      placeholder={placeholder}
      {...props}
    >
      {/* `items` alone is not enough. It resolves the value the Select STARTS
          with, but once the user picks something the primitive reads the label
          off the selected item — and that item unmounts with the popup, so the
          trigger fell back to the raw id the moment the list closed. Resolving
          it here works in both cases, because the map comes from the element
          tree rather than from anything mounted.

          Passing a render function takes placeholder duty over from the
          primitive, so the empty case is handled first. A caller's own node or
          function still wins over all of it. */}
      {children ?? ((value: unknown) => {
        if (value == null || value === "") return placeholder
        const key = String(value)
        return key in labels ? labels[key] : (value as React.ReactNode)
      })}
    </SelectPrimitive.Value>
  )
}

function SelectTrigger({
  className,
  size = "lg",
  variant = "outline",
  children,
  ...props
}: SelectPrimitive.Trigger.Props & {
  size?: ControlSize
  /** `outline` (default) is a form field. `secondary` is a filled pill,
   *  Button's `secondary`, for a Select that acts as a control in a bar
   *  rather than a field in a form (the Shop switcher next to the tabs). */
  variant?: "outline" | "secondary"
}) {
  const mobile = useIsMobile()
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        // The shared form-control recipe — see the "Form controls" section of
        // DESIGN_SYSTEM.md. (This line claimed `rounded-xl, text-base` for years
        // while the class beside it said `rounded-full` and `text-small`.)
        "flex w-fit items-center justify-between gap-1.5 rounded-full border border-border hover:border-foreground/30 bg-background font-normal whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive invalid-ring data-placeholder:text-muted-foreground *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 [&_[data-slot=select-value]>[aria-hidden]]:relative [&_[data-slot=select-value]>[aria-hidden]]:top-px dark:aria-invalid:border-destructive/50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        /* A mark in front of the value (a colour dot) sits on the capitals,
           like the chevron: the text is lifted, the mark goes 1px back down. */
        /* Height, type, the optical lift and the chevron's inset all come
           from the shared ladder (`lib/control-size`), so a trigger is the
           same row as the Input and the Button beside it. Only the LEFT
           padding is Select's own: text starts on Input's line. */
        CONTROL_SIZE[size],
        CONTROL_PAD_Y[size],
        CONTROL_PAD_GLYPH[size].end,
        { sm: "pl-3", default: "pl-4", lg: "pl-5" }[size],
        /* Button's secondary fill: no stroke, `bg-secondary`, one step up on
           hover. After the base string, so tailwind-merge drops the outline's
           border colour and `bg-background`. The focus ring stays. */
        variant === "secondary" &&
          "border-transparent bg-secondary text-secondary-foreground hover:border-transparent hover:bg-secondary-hover",
        /* Full width on a phone. `w-fit` above is a desktop habit: it sizes
           the control to its longest option, which on a 296px column leaves a
           stubby pill in a form whose every other field runs edge to edge —
           and a tap target narrower than it needs to be. Placed AFTER the base
           string so tailwind-merge drops `w-fit`, and BEFORE `className` so a
           caller can still override it. */
        mobile && "w-full",
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon
        render={
          <ChevronDownIcon className={cn(CONTROL_GLYPH_NUDGE[size], "pointer-events-none size-4 text-muted-foreground transition-transform duration-200 [[aria-expanded=true]_&]:rotate-180")} />
        }
      />
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  alignItemWithTrigger = false,
  ...props
}: SelectPrimitive.Popup.Props &
  Pick<
    SelectPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset" | "alignItemWithTrigger"
  >) {
  const mobile = useIsMobile()
  return (
    /* No `keepMounted`. It was on the Portal and it never did anything: Base
       UI's `SelectPortal` takes no such prop (it lives on the anchor
       positioning options), so it was a type error that also explained why a
       mount-time label registry could never fill — the items are simply not
       rendered while the Select is closed. The labels come from walking the
       element tree instead, which needs nothing mounted. */
    <SelectPrimitive.Portal>
      <>
      {/* The scrim, and the primitive's own — not a hand-rolled div, so it
          keeps the open/close state and the click-to-dismiss that come with
          it. A sheet covers most of the screen, so the page behind it has to
          recede; a dropdown anchored to its trigger needs no separation, so
          on desktop this renders nothing. */}
      {mobile && (
        <SelectPrimitive.Backdrop className="fixed inset-0 z-40 bg-black/40 transition-opacity duration-150 data-open:opacity-100 data-closed:opacity-0" />
      )}
      <SelectPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
        className={cn("isolate z-50", mobile && sheetPositionerClass)}
      >
        {/* Width: at LEAST the trigger, never exactly the trigger. It was
            `w-(--anchor-width)`, so the list inherited the trigger's width —
            and the trigger is `w-fit`, sized to whatever happens to be
            selected. Pick a short album and the popup shrank to it, clipping
            "A Love Supreme" and "Maiden Voyage" mid-word, because the item
            text is `whitespace-nowrap` inside an `overflow-x-hidden` popup.
            The floor keeps it from being narrower than its trigger; the cap
            keeps a long title from running to the screen edge. */}
        <SelectPrimitive.Popup
          data-slot="select-content"
          data-align-trigger={alignItemWithTrigger}
          className={cn("relative isolate z-50 max-h-(--available-height) min-w-[max(9rem,var(--anchor-width))] max-w-[min(28rem,var(--available-width))] origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-xl bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 transition-none data-[align-trigger=true]:animate-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
            mobile && sheetPopupClass,
            className)}
          {...props}
        >
          <SelectScrollUpButton />
          <SelectPrimitive.List>{children}</SelectPrimitive.List>
          <SelectScrollDownButton />
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
      </>
    </SelectPrimitive.Portal>
  )
}

function SelectLabel({
  className,
  ...props
}: SelectPrimitive.GroupLabel.Props) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-label"
      className={cn("px-1.5 py-1 text-xsmall text-muted-foreground", className)}
      {...props}
    />
  )
}

function SelectItem({
  className,
  children,
  description,
  ...props
}: SelectPrimitive.Item.Props & {
  /** A line under the label saying what the option does — the same two-line
   *  recipe as CheckboxField and RadioCard (label `text-small`, description
   *  `text-xsmall` muted, both `leading-snug`). Only the label is the item's
   *  text, so the trigger shows the label alone. */
  description?: React.ReactNode
}) {
  const mobile = useIsMobile()
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "state-fade relative flex w-full cursor-default items-center gap-1.5 rounded-lg py-1.5 pr-8 pl-3 text-small font-normal outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        /* A finger needs more than a 1.5-line row. Same 44px-ish target the
           bottom-sheet menu rows use, so the two surfaces feel like one. */
        mobile && "min-h-11 py-2.5 pl-4 pr-10",
        /* Two lines: the row aligns to the top (a leading dot or icon sits on
           the label's line, not between the two) and takes a little more
           air. The item's, not the call site's — Shop status passed these two
           classes itself until `ds/no-restyle` existed. */
        description != null && "items-start py-2 [&>svg]:mt-1",
        className
      )}
      {...props}
    >
      {description ? (
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <SelectPrimitive.ItemText className="flex items-center gap-2 leading-snug">
            {children}
          </SelectPrimitive.ItemText>
          <span className="text-xsmall leading-snug text-muted-foreground">{description}</span>
        </span>
      ) : (
        <SelectPrimitive.ItemText className="flex flex-1 shrink-0 items-center gap-2 whitespace-nowrap">
          {children}
        </SelectPrimitive.ItemText>
      )}
      <SelectPrimitive.ItemIndicator
        render={
          <span className="pointer-events-none absolute right-2 flex size-4 items-center justify-center" />
        }
      >
        <CheckIcon className="pointer-events-none" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({
  className,
  ...props
}: SelectPrimitive.Separator.Props) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("pointer-events-none -mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  )
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpArrow>) {
  return (
    <SelectPrimitive.ScrollUpArrow
      data-slot="select-scroll-up-button"
      className={cn(
        "top-0 z-10 flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronUpIcon
      />
    </SelectPrimitive.ScrollUpArrow>
  )
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownArrow>) {
  return (
    <SelectPrimitive.ScrollDownArrow
      data-slot="select-scroll-down-button"
      className={cn(
        "bottom-0 z-10 flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronDownIcon
      />
    </SelectPrimitive.ScrollDownArrow>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
