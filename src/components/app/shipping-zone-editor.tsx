"use client"

/*
 * Shipping editors — the UI over `lib/shipping.ts` (read that header for
 * the model and why it is shaped this way).
 *
 *   ShippingSettingsEditor  Shop settings › Shipping. Two blocks:
 *     Zones   your own, as a compact list (name, the first three
 *             countries and "+N" for the rest) with Edit opening a dialog of chips; then "Everywhere
 *             else" with an on/off switch.
 *     Rates   a list too: one row per product type that ships
 *             differently, then the rest ("Everything else", last, like
 *             "Everywhere else" in the zones), each with its
 *             first-item price to every zone written out; Edit opens the
 *             zone × (first, additional) table in a dialog. Under it, a
 *             worked example in the current numbers, so the two-price rule
 *             explains itself. (It was one tab per category.)
 *
 *   RatesTable  the zone × (first, additional) table on its own. The
 *     listing form reuses it for a product that ships differently.
 */

import { useEffect, useState } from "react"
import { Plus, Trash2, Globe, Package } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
  DialogFooter, DialogClose,
} from "@/components/ui/dialog"
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Combobox, ComboboxTrigger, ComboboxContent, ComboboxItem } from "@/components/ui/combobox"
import { ChipDismiss, ChipGroup } from "@/components/ui/chip"
import { COUNTRIES, countryName } from "@/lib/countries"
import { ProductTypeBadge, TYPE_ICON, TYPE_LABEL } from "@/components/app/product-type-badge"
import {
  PRODUCT_CATEGORIES, EVERYWHERE_ELSE, shippingForOrder, ratesFor, resolvedRates,
  type ProductCategory, type ShippingSettings, type ShippingZone, type ZoneRates,
} from "@/lib/shipping"

const COUNTRY_CODES_ALL = COUNTRIES.map(c => c.code)

/* The catch-all's name depends on whether there is anything to be "else"
   to. With zones it is "Everywhere else"; with none — a new shop — it is
   the whole world, and "every country not in a zone above" pointed at an
   empty list ("above? there is no above yet"). */
const catchAllName = (zones: ShippingZone[]) => (zones.length ? "Everywhere else" : "Worldwide")

/* The "create one more" row that ends a list here (zones, rates): a full-
   bleed row button. Same states as NavRow (fill on hover, press and focus —
   the fill is the focus indicator), but edge to edge and right-aligned. */
const LIST_ACTION_ROW =
  "flex w-full items-center justify-end gap-2 px-4 py-3 text-small text-foreground state-fade outline-none hover:bg-muted active:bg-muted focus-visible:bg-muted [&_svg]:size-4 [&_svg]:shrink-0"

// ─── Shop settings › Shipping ────────────────────────────────────────────────

export function ShippingSettingsEditor({
  value, onChange, currencySymbol = "$",
}: {
  value: ShippingSettings
  onChange: (next: ShippingSettings) => void
  /** The shop currency's symbol (Shop profile › Currency). */
  currencySymbol?: string
}) {
  const setZones = (zones: ShippingZone[]) => onChange({ ...value, zones })

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <SubHeading title="Zones" note="Groups of countries that share rates. A country belongs to one zone." />
        <ZoneList
          zones={value.zones}
          onChange={setZones}
          shipsEverywhereElse={value.shipsEverywhereElse}
          onShipsEverywhereElseChange={(v) => onChange({ ...value, shipsEverywhereElse: v })}
        />
      </div>

      <div className="flex flex-col gap-3">
        <SubHeading
          title="Rates"
          note="What shipping costs to each zone. Add rates for a product type that costs more or less to ship; everything else shares one set."
        />
        <RatesList value={value} onChange={onChange} currencySymbol={currencySymbol} />
        <WorkedExample settings={value} currencySymbol={currencySymbol} />
      </div>
    </div>
  )
}

function SubHeading({ title, note }: { title: string; note: string }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-small font-medium leading-none text-foreground">{title}</p>
      <p className="text-xsmall text-muted-foreground">{note}</p>
    </div>
  )
}

// ─── Zones ───────────────────────────────────────────────────────────────────

function ZoneList({
  zones, onChange, shipsEverywhereElse, onShipsEverywhereElseChange,
}: {
  zones: ShippingZone[]
  onChange: (next: ShippingZone[]) => void
  shipsEverywhereElse: boolean
  onShipsEverywhereElseChange: (v: boolean) => void
}) {
  /* The list is a SUMMARY; editing happens in a dialog. With every country
     as a chip on the page, Europe alone took half a screen, and five zones of
     your own made the section endless. Each zone is now one row — name, how
     many countries, the first few — and Edit opens it. Shopify does the same
     (zones list, a modal per zone). An accordion was the other option, but
     opening one put the 30 chips back in the middle of the page. */
  const [editing, setEditing] = useState<ShippingZone | null>(null)
  /* Removing asks first. One tap on the bin took the zone, its countries and
     its rate for every product type, with no way back but Discard — which
     also throws away everything else changed on the page. */
  const [removing, setRemoving] = useState<ShippingZone | null>(null)
  const owner = new Map<string, string>()
  for (const z of zones) for (const c of z.countries) owner.set(c, z.id)

  const saveZone = (z: ShippingZone) => {
    const exists = zones.some(x => x.id === z.id)
    onChange(exists ? zones.map(x => (x.id === z.id ? z : x)) : [...zones, z])
    setEditing(null)
  }

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border">
        {zones.map(z => (
          <li key={z.id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-small text-foreground">{z.name || "Unnamed zone"}</p>
              {zoneSummary(z) && <p className="truncate text-xsmall text-muted-foreground">{zoneSummary(z)}</p>}
            </div>
            <Button variant="ghost" size="sm" onClick={() => setEditing(z)}>Edit</Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove ${z.name || "zone"}`}
              onClick={() => setRemoving(z)}
            >
              <Trash2 className="size-4" />
            </Button>
          </li>
        ))}

        {/* The catch-all. Not a zone you edit: it is "every country not in a
            zone above", so it can only be on or off. */}
        <li className="flex items-center gap-3 px-4 py-3">
          <Globe className="size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="text-small text-foreground">{catchAllName(zones)}</p>
            <p className="text-xsmall text-muted-foreground">
              {zones.length
                ? "Every country that is not in one of your zones"
                : "Every country, at one set of rates. Create zones to charge some countries differently."}
            </p>
          </div>
          <Switch
            checked={shipsEverywhereElse}
            onCheckedChange={onShipsEverywhereElseChange}
            aria-label={zones.length ? "Ship everywhere else" : "Ship worldwide"}
          />
        </li>

        {/* The way to make another one is the list's last ROW, and the row is
            the button: the WHOLE row fills on hover, edge to edge (the list
            clips it to its own corners), with the label on the right, in the
            column where the rows above keep their actions. Three wrong turns
            before it: a ghost pill floating under the list, where it read as
            the start of the next block; that pill inside the list with a
            negative margin, which on hover hung off the list's border; then
            an inset rounded row with the label on the left — a second,
            smaller box inside the row, and its label in the column of the
            zone names, as if it were one. */}
        <li>
          <button
            type="button"
            className={LIST_ACTION_ROW}
            onClick={() => setEditing({ id: crypto.randomUUID(), name: "", countries: [] })}
          >
            <Plus />
            New zone
          </button>
        </li>
      </ul>

      <ZoneDialog
        zone={editing}
        isNew={!!editing && !zones.some(z => z.id === editing.id)}
        isTakenElsewhere={(c) => !!editing && owner.has(c) && owner.get(c) !== editing.id}
        onCancel={() => setEditing(null)}
        onSave={saveZone}
      />

      <AlertDialog open={!!removing} onOpenChange={o => { if (!o) setRemoving(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.name || "this zone"}?</AlertDialogTitle>
            <AlertDialogDescription>
              Its rates go with it.{" "}
              {shipsEverywhereElse
                ? `${removing?.countries.length === 1 ? "Its country ships" : "Its countries ship"} at your "Everywhere else" rates from now on.`
                : `You will no longer ship to ${removing?.countries.length === 1 ? "its country" : "its countries"}.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep zone</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (removing) onChange(zones.filter(x => x.id !== removing.id))
                setRemoving(null)
              }}
            >
              Remove zone
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** The countries by name: "Austria, Belgium, Bulgaria +27". The first
 *  three, then how many more. No count in front — "30 countries · Austria,
 *  Belgium, Bulgaria +27" said the same number twice (3 + 27), and a one-
 *  country zone said "1 country" where it could just name it. */
function zoneSummary(z: ShippingZone): string {
  const n = z.countries.length
  if (n === 0) return "No countries yet"
  // A zone that IS its one country ("United States") needs no second line
  // saying "United States" again.
  if (n === 1 && countryName(z.countries[0]) === z.name) return ""
  const names = z.countries.slice(0, 3).map(countryName).join(", ")
  return `${names}${n > 3 ? ` +${n - 3}` : ""}`
}

/* One zone, edited on its own: name, then its countries as chips with a
   search field to add more. A draft — Cancel leaves the zone as it was. */
function ZoneDialog({
  zone, isNew, isTakenElsewhere, onCancel, onSave,
}: {
  zone: ShippingZone | null
  isNew: boolean
  isTakenElsewhere: (code: string) => boolean
  onCancel: () => void
  onSave: (z: ShippingZone) => void
}) {
  const [draft, setDraft] = useState<ShippingZone | null>(zone)
  useEffect(() => { setDraft(zone) }, [zone])
  const canSave = !!draft && draft.name.trim().length > 0 && draft.countries.length > 0

  return (
    <Dialog open={!!zone} onOpenChange={o => { if (!o) onCancel() }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isNew ? "New zone" : "Edit zone"}</DialogTitle>
          <DialogDescription>A country belongs to one zone. Rates are set per product type below the zones.</DialogDescription>
        </DialogHeader>
        {draft && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="zone-name">Name</Label>
              <Input
                id="zone-name"
                value={draft.name}
                onChange={e => setDraft({ ...draft, name: e.target.value })}
                placeholder="e.g. Europe"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Countries</Label>
              <CountryChipsField
                value={draft.countries}
                onChange={countries => setDraft({ ...draft, countries })}
                isTakenElsewhere={isTakenElsewhere}
              />
            </div>
          </div>
        )}
        <DialogFooter>
          <DialogClose render={<Button size="lg" variant="outline" />}>Cancel</DialogClose>
          <Button size="lg" disabled={!canSave} onClick={() => draft && onSave({ ...draft, name: draft.name.trim() })}>
            {isNew ? "Create zone" : "Save zone"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Rates: the general set, and the exceptions ──────────────────────────────
//
// A LIST, like the zones above it: one row per set of rates, the first-item
// price to every zone written out in the row, Edit opens the table in a
// dialog. So everything the shop charges is on the page at once, and a
// number is changed where it is read.
//
// It was five tabs, one per product type, each with the full table: forty
// numbers, eight on screen, the rest behind a click each — and most of them
// equal to their neighbours'. The model changed with the layout (lib/shipping):
// one general set, plus only the types that differ.

type RateSet = { key: "base" | ProductCategory; rates: ZoneRates }

function TypeIcon({ type }: { type: ProductCategory }) {
  const Icon = TYPE_ICON[type]
  return <Icon />
}

function RatesList({
  value, onChange, currencySymbol,
}: {
  value: ShippingSettings
  onChange: (next: ShippingSettings) => void
  currencySymbol: string
}) {
  const [editing, setEditing] = useState<RateSet | null>(null)
  const [removing, setRemoving] = useState<ProductCategory | null>(null)

  const own = PRODUCT_CATEGORIES.filter(c => value.rates[c])
  const free = PRODUCT_CATEGORIES.filter(c => !value.rates[c])
  const restName = own.length ? "Everything else" : "Everything you sell"
  const zoneRows = [
    ...value.zones.map(z => ({ id: z.id, name: z.name || "Unnamed zone" })),
    ...(value.shipsEverywhereElse ? [{ id: EVERYWHERE_ELSE, name: catchAllName(value.zones) }] : []),
  ]
  /* "Germany $5.00 · Europe $12.00 · …": the first-item price per zone. The
     additional price is the detail; it lives in the dialog. */
  const summary = (rates: ZoneRates) => zoneRows.length === 0
    ? "Create a zone to set your rates"
    : zoneRows.map(z => `${z.name} ${money(rates[z.id]?.first)}`).join(" · ")
  /* Whole amounts without the ".00": four zones have to fit a row, and
     "$5" reads faster than "$5.00" in a list. The dialog keeps the decimals. */
  const money = (v?: string) => {
    const n = Number(v || 0)
    return `${currencySymbol}${Number.isInteger(n) ? n : n.toFixed(2)}`
  }

  const save = (set: RateSet) => {
    onChange(set.key === "base"
      ? { ...value, baseRates: set.rates }
      : { ...value, rates: { ...value.rates, [set.key]: set.rates } })
    setEditing(null)
  }
  const remove = (c: ProductCategory) => {
    const { [c]: _gone, ...rest } = value.rates
    onChange({ ...value, rates: rest })
  }

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border">
        {own.map(c => (
          <li key={c} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              {/* The type's own label, as in the Products table. */}
              <ProductTypeBadge type={c} />
              <p className="mt-1 text-xsmall text-muted-foreground tabular-nums">{summary(value.rates[c]!)}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setEditing({ key: c, rates: value.rates[c]! })}>Edit</Button>
            <Button variant="ghost" size="icon-sm" aria-label={`Remove ${TYPE_LABEL[c]} rates`} onClick={() => setRemoving(c)}>
              <Trash2 />
            </Button>
          </li>
        ))}

        {/* The REST, last and with an icon — the same place and the same shape
            as "Everywhere else" in the zones above, because it is the same
            idea on the other axis: there, every country without a zone of
            its own; here, every product type without rates of its own. They
            used to look unrelated: that one last, named for what is left,
            with a globe; this one FIRST, called "Your rates", with nothing
            ("they belong together somehow, but have completely different
            names and sit in different places"). Named in parallel:
            Everywhere else · Everything else — and Worldwide · Everything
            you sell while there is nothing to be else to. */}
        <li className="flex items-center gap-3 px-4 py-3">
          <Package className="size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-small text-foreground">{restName}</p>
            <p className="text-xsmall text-muted-foreground tabular-nums">{summary(value.baseRates)}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setEditing({ key: "base", rates: value.baseRates })}>Edit</Button>
        </li>

        {/* Last row of the list, the same row as "New zone". A type's own
            rates start as a copy of the general ones: the change is usually
            one or two numbers, not a blank table. */}
        {free.length > 0 && (
          <li>
            <DropdownMenu>
              <DropdownMenuTrigger render={<button type="button" className={LIST_ACTION_ROW} />}>
                <Plus />
                New rate
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {free.map(c => (
                  <DropdownMenuItem key={c} onClick={() => setEditing({ key: c, rates: value.baseRates })}>
                    <TypeIcon type={c} />
                    {TYPE_LABEL[c]}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        )}
      </ul>

      <RatesDialog
        restName={restName}
        set={editing}
        isNew={!!editing && editing.key !== "base" && !value.rates[editing.key]}
        zones={value.zones}
        shipsEverywhereElse={value.shipsEverywhereElse}
        currencySymbol={currencySymbol}
        onCancel={() => setEditing(null)}
        onSave={save}
      />

      <AlertDialog open={!!removing} onOpenChange={o => { if (!o) setRemoving(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing && TYPE_LABEL[removing]} rates?</AlertDialogTitle>
            <AlertDialogDescription>
              {removing && TYPE_LABEL[removing]} products will ship at your "Everything else" rates again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep rates</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (removing) remove(removing); setRemoving(null) }}>
              Remove rates
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function RatesDialog({
  set, isNew, restName, zones, shipsEverywhereElse, currencySymbol, onCancel, onSave,
}: {
  restName: string
  set: RateSet | null
  isNew: boolean
  zones: ShippingZone[]
  shipsEverywhereElse: boolean
  currencySymbol: string
  onCancel: () => void
  onSave: (set: RateSet) => void
}) {
  const [draft, setDraft] = useState<RateSet | null>(set)
  useEffect(() => { setDraft(set) }, [set])
  const what = !draft ? "" : draft.key === "base" ? restName.toLowerCase() : TYPE_LABEL[draft.key]

  return (
    <Dialog open={!!set} onOpenChange={o => { if (!o) onCancel() }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isNew ? `New rate for ${what}` : `Rates for ${what}`}</DialogTitle>
          <DialogDescription>
            {draft?.key === "base"
              ? "What buyers pay for shipping to each zone: one price for the first item, one for each additional item."
              : `${what} products ship at these rates instead of your "Everything else" rates.`}
          </DialogDescription>
        </DialogHeader>
        {draft && (
          <RatesTable
            zones={zones}
            shipsEverywhereElse={shipsEverywhereElse}
            rates={draft.rates}
            onChange={rates => setDraft({ ...draft, rates })}
            currencySymbol={currencySymbol}
          />
        )}
        <DialogFooter>
          <DialogClose render={<Button size="lg" variant="outline" />}>Cancel</DialogClose>
          <Button size="lg" onClick={() => draft && onSave(draft)}>{isNew ? "Add rates" : "Save rates"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Rates ───────────────────────────────────────────────────────────────────

export function RatesTable({
  zones, shipsEverywhereElse, rates, onChange, readOnly = false, currencySymbol = "$",
}: {
  currencySymbol?: string
  zones: ShippingZone[]
  shipsEverywhereElse: boolean
  rates: ZoneRates
  onChange: (next: ZoneRates) => void
  /** Show the rates without letting them be edited here (a listing that
   *  follows its type's rates). */
  readOnly?: boolean
}) {
  const rows = [
    ...zones.map(z => ({
      id: z.id,
      name: z.name || "Unnamed zone",
      // The countries under the name, unless the name already says it
      // ("Germany" = Germany).
      note: z.countries.length === 1
        ? (countryName(z.countries[0]) === z.name ? "" : countryName(z.countries[0]))
        : `${z.countries.length} countries`,
    })),
    ...(shipsEverywhereElse ? [{ id: EVERYWHERE_ELSE, name: catchAllName(zones), note: "" }] : []),
  ]
  const set = (id: string, key: "first" | "additional", v: string) =>
    onChange({ ...rates, [id]: { ...(rates[id] ?? { first: "", additional: "" }), [key]: v } })

  return (
    <div className="flex flex-col gap-2">
      <div className="hidden items-center gap-3 sm:flex">
        <span className="flex-1 text-2xsmall text-muted-foreground">Zone</span>
        <span className="w-32 text-2xsmall text-muted-foreground">First item</span>
        <span className="w-32 text-2xsmall text-muted-foreground">Each additional</span>
      </div>
      {rows.map(row => (
        <div key={row.id} className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
          <div className="flex min-w-0 flex-1 basis-full flex-col sm:basis-auto">
            <span className="truncate text-small text-foreground">{row.name}</span>
            {row.note && <span className="truncate text-2xsmall text-muted-foreground">{row.note}</span>}
          </div>
          {/* Fixed-width wrappers: Input renders its own wrapper, so a width
              on the Input itself never reaches the row's flex layout. */}
          <div className="w-32 shrink-0">
          <Input
            size="lg"
            inputMode="decimal"
            value={rates[row.id]?.first ?? ""}
            onChange={(e) => set(row.id, "first", e.target.value)}
            startText={currencySymbol}
            placeholder="0.00"
            aria-label={`${row.name}: first item`}
            disabled={readOnly}
            className="tabular-nums"
          />
          </div>
          <div className="w-32 shrink-0">
          <Input
            size="lg"
            inputMode="decimal"
            value={rates[row.id]?.additional ?? ""}
            onChange={(e) => set(row.id, "additional", e.target.value)}
            startText={currencySymbol}
            placeholder="0.00"
            aria-label={`${row.name}: each additional item`}
            disabled={readOnly}
            className="tabular-nums"
          />
          </div>
        </div>
      ))}
    </div>
  )
}

/* The rule, in the seller's own numbers: 1 LP + 2 CDs to the second zone
   (or the first, if there is only one). Recomputed as rates change, so the
   two-price model never needs explaining in prose. */
function WorkedExample({ settings, currencySymbol }: { settings: ShippingSettings; currencySymbol: string }) {
  const zone = settings.zones[1] ?? settings.zones[0]
  if (!zone) return null
  const v = ratesFor(settings, "Vinyl")[zone.id]
  const c = ratesFor(settings, "Compact Disc")[zone.id]
  if (!v || !c) return null
  const total = shippingForOrder(resolvedRates(settings), zone.id, [
    { category: "Vinyl", qty: 1 }, { category: "Compact Disc", qty: 2 },
  ])
  const n = (s: string) => `${currencySymbol}${Number(s || 0).toFixed(2)}`
  const vinylFirst = Number(v.first || 0) >= Number(c.first || 0)
  const parts = vinylFirst
    ? [n(v.first), `+${n(c.additional)}`, `+${n(c.additional)}`]
    : [n(c.first), `+${n(v.additional)}`, `+${n(c.additional)}`]
  return (
    <p className="rounded-2xl bg-muted px-4 py-3 text-xsmall text-muted-foreground">
      Example: 1 Vinyl + 2 CDs to {zone.name || "this zone"} ={" "}
      <span className="tabular-nums text-foreground">{parts.join(" ")} = {currencySymbol}{total.toFixed(2)}</span>.
      An order pays the highest first-item price once, then the additional price for everything else.
    </p>
  )
}

// ─── Countries of a zone ─────────────────────────────────────────────────────
//
// The house pattern for a multi-value field (Artists in the Vinyl listing):
// `ChipDismiss` chips ABOVE, one ordinary field BELOW to add the next value.
// The field is the design-system Combobox, so typing "ita" finds Italy;
// picking adds a chip and empties the field for the next one. A country
// already in another zone is disabled ("In use").
//
// An earlier version hand-built chips INSIDE the field (Base UI's Chips
// parts with ad-hoc classes). It skipped the Chip's optical offset and the
// field's padding recipe, so the type sat visibly off in both.

function CountryChipsField({
  value, onChange, isTakenElsewhere,
}: {
  value: string[]
  onChange: (next: string[]) => void
  isTakenElsewhere: (code: string) => boolean
}) {
  const [query, setQuery] = useState("")
  return (
    <div className="flex flex-col gap-2">
      {value.length > 0 && (
        <ChipGroup>
          {value.map(code => (
            <ChipDismiss key={code} onDismiss={() => onChange(value.filter(c => c !== code))}>
              {countryName(code)}
            </ChipDismiss>
          ))}
        </ChipGroup>
      )}
      <Combobox
        items={COUNTRY_CODES_ALL}
        itemToStringLabel={(c) => countryName(String(c))}
        value={null}
        onValueChange={(v) => {
          if (v && !value.includes(String(v))) onChange([...value, String(v)])
          setQuery("")
        }}
        inputValue={query}
        onInputValueChange={setQuery}
      >
        <ComboboxTrigger placeholder={value.length ? "Add country" : "Pick countries"} />
        <ComboboxContent className="max-h-[min(var(--available-height),280px)]">
          {(code: string) => {
            const taken = isTakenElsewhere(code) || value.includes(code)
            return (
              <ComboboxItem key={code} value={code} disabled={taken}>
                {countryName(code)}
                {taken && (
                  <span className="ml-auto text-2xsmall text-muted-foreground">
                    {value.includes(code) ? "Added" : "In use"}
                  </span>
                )}
              </ComboboxItem>
            )
          }}
        </ComboboxContent>
      </Combobox>
    </div>
  )
}
