"use client"

/*
 * FilterSheet — the phone form of a filter toolbar: one icon button that
 * opens a bottom sheet with every filter in it, one section per category.
 *
 * Why not the toolbar's own dropdowns: a row of five pills wraps to three
 * lines on a phone and pushes the list off the first screen. Folding those
 * same pills out under the button was tried and cost a tap for nothing —
 * button, then pill, then a sheet with one category in it. Here every option
 * is one tap from the button.
 *
 * It applies as you tap, like the desktop dropdowns: the list behind the
 * sheet and the count on the closing button follow each pick, so there is no
 * draft to lose when the sheet is pulled down instead of confirmed.
 *
 * Below 640 only (`useIsMobile()`); the caller renders its toolbar above it.
 */

import { useId } from "react"
import { ListFilter } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Chip, ChipGroup } from "@/components/ui/chip"
import {
  Sheet, SheetClose, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet"

export interface FilterSection {
  label: string
  options: { value: string; label: string }[]
  selected: ReadonlySet<string>
  onToggle: (value: string) => void
}

function Section({ label, options, selected, onToggle }: FilterSection) {
  const id = useId()
  return (
    <section role="group" aria-labelledby={id} className="flex flex-col gap-3">
      <h3 id={id} className="text-small font-medium text-foreground">{label}</h3>
      <ChipGroup className="gap-2">
        {options.map(o => (
          <Chip
            key={o.value}
            size="md"
            selected={selected.has(o.value)}
            aria-pressed={selected.has(o.value)}
            onClick={() => onToggle(o.value)}
            className="touch-target"
          >
            {o.label}
          </Chip>
        ))}
      </ChipGroup>
    </section>
  )
}

export function FilterSheet({ sections, onClear, resultLabel }: {
  sections: FilterSection[]
  onClear: () => void
  /** The closing button, with what is left: "Show 12 releases". */
  resultLabel: string
}) {
  const count = sections.reduce((n, s) => n + s.selected.size, 0)
  return (
    <Sheet>
      {/* `ListFilter`, not the sliders: those are the Studio tab in the
          footer, on screen at the same time. */}
      <SheetTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            aria-label={count > 0 ? `Filter (${count} active)` : "Filter"}
            className="relative shrink-0"
          />
        }
      >
        <ListFilter />
        {count > 0 && (
          <Badge aria-hidden="true" variant="inverse" shape="pill" className="absolute -top-1 -right-1">
            {count}
          </Badge>
        )}
      </SheetTrigger>
      {/* Capped so a strip of the page stays visible above: the sheet is a
          layer, and the list it filters is still there. */}
      <SheetContent side="bottom" className="max-h-[calc(100svh-8px-env(safe-area-inset-top))]">
        {/* "Clear all" is always there, disabled while nothing is picked:
            mounted on the first pick, it made the header 8px taller and
            moved every chip from under the finger. */}
        <SheetHeader className="flex-row items-center justify-between">
          <SheetTitle>Filter</SheetTitle>
          <Button variant="ghost" size="sm" disabled={count === 0} onClick={onClear}>Clear all</Button>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-3 py-5">
          {sections.map(s => <Section key={s.label} {...s} />)}
        </div>
        <SheetFooter className="pb-[max(16px,env(safe-area-inset-bottom))]">
          <SheetClose render={<Button size="lg" />}>{resultLabel}</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
