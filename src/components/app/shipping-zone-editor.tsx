"use client"

/*
 * Shipping editors — the UI over `lib/shipping.ts` (read that header for
 * the model and why it is shaped this way).
 *
 *   ShippingSettingsEditor  Shop settings › Shipping. Two blocks:
 *     Zones   your own, as a compact list (name, the first three
 *             countries and "+N" for the rest) with Edit opening a dialog of chips; then "Everywhere
 *             else" with an on/off switch.
 *     Rates   a list too: one row per rate — a group of product types
 *             that ship at the same prices, shown as their badges — then
 *             the rest ("Everything else", last, like "Everywhere else" in
 *             the zones). Each row writes out the first-item price to every
 *             zone; Edit opens the types (toggle chips) and the zone ×
 *             (first, additional) table in a dialog, which is also where
 *             the two-price rule is said. (It was one tab per category. A
 *             worked example in the seller's numbers stood under the list
 *             for a while — "1 Vinyl + 2 CDs to Europe = $12 + $1 + $1" —
 *             and made a simple list look like arithmetic homework.)
 *
 *   RatesTable  the zone × (first, additional) table on its own. The
 *     listing form reuses it for a product that ships differently.
 */

import { useEffect, useState } from "react"
import { Plus, Trash2, Globe, Package } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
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
import { Combobox, ComboboxTrigger, ComboboxContent, ComboboxItem } from "@/components/ui/combobox"
import { Chip, ChipDismiss, ChipGroup } from "@/components/ui/chip"
import { COUNTRIES, countryName } from "@/lib/countries"
import { ProductTypeBadge, TYPE_LABEL } from "@/components/app/product-type-badge"
import {
  PRODUCT_CATEGORIES, EVERYWHERE_ELSE,
  type ProductCategory, type RateGroup, type ShippingSettings, type ShippingZone, type ZoneRates,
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
  value, onChange, currencySymbol = "US$", saved, recent, onRecentSeen,
}: {
  /** A rate that was changed and saved from somewhere else a moment ago (the
   *  listing form's take-over): its row is marked "Updated" and shows the
   *  price it had, until the notice is dismissed. Without it the change sat
   *  in the list looking like any other row — found only by opening Edit. */
  recent?: { rateId: string; before: ZoneRates } | null
  /** The seller has opened that rate — seen is seen, the mark can go. */
  onRecentSeen?: () => void
  /** The shipping settings as last saved. Given, a rate whose prices differ
   *  shows the old price beside the new one ("Europe $14 (was $12)") and a
   *  rate that is not saved yet says "New". */
  saved?: ShippingSettings
  value: ShippingSettings
  onChange: (next: ShippingSettings) => void
  /** The shop currency's symbol (Shop profile › Currency). */
  currencySymbol?: string
}) {
  const setZones = (zones: ShippingZone[]) => onChange({ ...value, zones })

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <SubHeading title="Zones" note="Groups of countries that share rates." />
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
        <RatesList value={value} onChange={onChange} currencySymbol={currencySymbol} saved={saved} recent={recent} onRecentSeen={onRecentSeen} />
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
          <DialogDescription>The countries in a zone share the same rates.</DialogDescription>
        </DialogHeader>
        {draft && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="zone-name">Name</Label>
              <Input
                id="zone-name"
                value={draft.name}
                onChange={e => setDraft({ ...draft, name: e.target.value })}
                placeholder="e.g. United Kingdom"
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

/* What the dialog edits: the general set (no types — it is whatever is
   left), or a group of product types. */
type RateSet = { key: "base"; rates: ZoneRates } | ({ key: "group" } & RateGroup)

/** "CD", "CD and Cassette", "Vinyl, CD and Apparel". */
export const typeNames = (types: ProductCategory[]) => {
  const n = types.map(t => TYPE_LABEL[t])
  return n.length <= 1 ? (n[0] ?? "") : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`
}

function RatesList({
  value, onChange, currencySymbol, saved, recent, onRecentSeen,
}: {
  recent?: { rateId: string; before: ZoneRates } | null
  onRecentSeen?: () => void
  saved?: ShippingSettings
  value: ShippingSettings
  onChange: (next: ShippingSettings) => void
  currencySymbol: string
}) {
  const [editing, setEditing] = useState<RateSet | null>(null)
  const [removing, setRemoving] = useState<RateGroup | null>(null)

  const taken = new Map<ProductCategory, string>()
  for (const g of value.groups) for (const t of g.types) taken.set(t, g.id)
  const free = PRODUCT_CATEGORIES.filter(c => !taken.has(c))
  const restName = value.groups.length ? "Everything else" : "Everything you sell"
  const zoneRows = [
    ...value.zones.map(z => ({ id: z.id, name: z.name || "Unnamed zone" })),
    ...(value.shipsEverywhereElse ? [{ id: EVERYWHERE_ELSE, name: catchAllName(value.zones) }] : []),
  ]
  /* "Europe $12 · United States $18 · …": the first-item price per zone. The
     additional price is the detail; it lives in the dialog. */
  /* With `was` — the same rate as last saved — a price that changed is
     followed by its old value, in the foreground so the eye lands on it:
     "Europe $14 (was $12)". Only the first-item price is in the row, so a
     change to "each additional" alone is flagged without a number. */
  const summary = (rates: ZoneRates, was?: ZoneRates) => zoneRows.length === 0
    ? "Create a zone to set your rates"
    : zoneRows.map((z, i) => {
        const now = rates[z.id], old = was?.[z.id]
        const firstChanged = !!was && old?.first !== now?.first
        const addChanged = !!was && !firstChanged && old?.additional !== now?.additional
        return (
          <span key={z.id}>
            {i > 0 && " · "}
            {z.name} {money(now?.first)}
            {firstChanged && <span className="text-foreground"> (was {money(old?.first)})</span>}
            {addChanged && (
              <span className="text-foreground"> (each additional {money(now?.additional)}, was {money(old?.additional)})</span>
            )}
          </span>
        )
      })
  /* Whole amounts without the ".00": the zones have to fit a row, and "$5"
     reads faster than "$5.00" in a list. The dialog keeps the decimals. */
  const money = (v?: string) => {
    const n = Number(v || 0)
    return `${currencySymbol}\u00a0${Number.isInteger(n) ? n : n.toFixed(2)}`
  }

  const save = (set: RateSet) => {
    if (set.key === "base") onChange({ ...value, baseRates: set.rates })
    else {
      const { key: _k, ...group } = set
      const exists = value.groups.some(g => g.id === group.id)
      onChange({ ...value, groups: exists ? value.groups.map(g => (g.id === group.id ? group : g)) : [...value.groups, group] })
    }
    setEditing(null)
  }

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border">
        {value.groups.map(g => (
          <li key={g.id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              {/* The types' own labels, as in the Products table — one badge
                  per type the rate covers. */}
              <div className="flex flex-wrap items-center gap-1.5">
                {g.types.map(t => <ProductTypeBadge key={t} type={t} />)}
                {saved && !saved.groups.some(x => x.id === g.id) && (
                  <Badge variant="new" shape="square-xs">New</Badge>
                )}
                {recent?.rateId === g.id && <Badge variant="updated" shape="square-xs">Updated</Badge>}
              </div>
              <p className="mt-1 text-xsmall text-muted-foreground tabular-nums">
                {summary(g.rates, recent?.rateId === g.id ? recent.before : saved?.groups.find(x => x.id === g.id)?.rates)}
              </p>
            </div>
            {/* Opening the rate is what ends its "Updated" mark: the seller
                has looked at the numbers, which is all the mark asked for. It
                had no end at all at first, and a badge that still says
                "Updated" three weeks later is no longer true. */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setEditing({ key: "group", ...g }); if (recent?.rateId === g.id) onRecentSeen?.() }}
            >
              Edit
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label={`Remove the rate for ${typeNames(g.types)}`} onClick={() => setRemoving(g)}>
              <Trash2 />
            </Button>
          </li>
        ))}

        {/* The REST, last and with an icon — the same place and the same shape
            as "Everywhere else" in the zones above, because it is the same
            idea on the other axis: there, every country without a zone of
            its own; here, every product type without a rate of its own. They
            used to look unrelated: that one last, named for what is left,
            with a globe; this one FIRST, called "Your rates", with nothing
            ("they belong together somehow, but have completely different
            names and sit in different places"). Named in parallel:
            Everywhere else · Everything else — and Worldwide · Everything
            you sell while there is nothing to be else to. */}
        {/* Only while something is left for it: with a rate for every product
            type, "Everything else" would be a row of prices that apply to
            nothing. It returns the moment a type is taken out of a rate. */}
        {free.length > 0 && (
          <li className="flex items-center gap-3 px-4 py-3">
            <Package className="size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-small text-foreground">
                <span className="truncate">{restName}</span>
                {recent?.rateId === "base" && <Badge variant="updated" shape="square-xs">Updated</Badge>}
              </p>
              <p className="text-xsmall text-muted-foreground tabular-nums">
                {summary(value.baseRates, recent?.rateId === "base" ? recent.before : saved?.baseRates)}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setEditing({ key: "base", rates: value.baseRates }); if (recent?.rateId === "base") onRecentSeen?.() }}
            >
              Edit
            </Button>
          </li>
        )}

        {/* Last row of the list, the same row as "New zone". A new rate
            starts as a copy of the general one — the change is usually one or
            two numbers, not a blank table — and with no product type chosen
            yet: which types it is for is the first thing its dialog asks.
            Gone when every type already has a rate. */}
        {free.length > 0 && (
          <li>
            <button
              type="button"
              className={LIST_ACTION_ROW}
              onClick={() => setEditing({ key: "group", id: crypto.randomUUID(), types: [], rates: value.baseRates })}
            >
              <Plus />
              New rate
            </button>
          </li>
        )}
      </ul>

      <RatesDialog
        restName={restName}
        set={editing}
        isNew={!!editing && editing.key === "group" && !value.groups.some(g => g.id === editing.id)}
        isTakenElsewhere={(t) => !!editing && editing.key === "group" && taken.has(t) && taken.get(t) !== editing.id}
        zones={value.zones}
        shipsEverywhereElse={value.shipsEverywhereElse}
        currencySymbol={currencySymbol}
        onCancel={() => setEditing(null)}
        onSave={save}
      />

      <AlertDialog open={!!removing} onOpenChange={o => { if (!o) setRemoving(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove the rate for {removing && typeNames(removing.types)}?</AlertDialogTitle>
            <AlertDialogDescription>
              {removing && typeNames(removing.types)} products will ship at your "Everything else" rates again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep rate</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (removing) onChange({ ...value, groups: value.groups.filter(g => g.id !== removing.id) })
                setRemoving(null)
              }}
            >
              Remove rate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/* One rate, edited on its own. For a group: WHICH product types it covers
   first — toggle chips, five of them, so no search field like the zones'
   250 countries need — then the table. A type that already has a rate
   elsewhere is disabled: a type is in one rate, as a country is in one zone.
   A draft; Cancel leaves the rate as it was. */
function RatesDialog({
  set, isNew, restName, isTakenElsewhere, zones, shipsEverywhereElse, currencySymbol, onCancel, onSave,
}: {
  restName: string
  set: RateSet | null
  isNew: boolean
  isTakenElsewhere: (type: ProductCategory) => boolean
  zones: ShippingZone[]
  shipsEverywhereElse: boolean
  currencySymbol: string
  onCancel: () => void
  onSave: (set: RateSet) => void
}) {
  const [draft, setDraft] = useState<RateSet | null>(set)
  useEffect(() => { setDraft(set) }, [set])
  const group = draft?.key === "group" ? draft : null
  const canSave = !!draft && (draft.key === "base" || draft.types.length > 0)
  const toggle = (t: ProductCategory) => group && setDraft({
    ...group,
    // Kept in the catalogue's order, whatever order they were ticked in.
    types: PRODUCT_CATEGORIES.filter(c => (c === t ? !group.types.includes(t) : group.types.includes(c))),
  })

  return (
    <Dialog open={!!set} onOpenChange={o => { if (!o) onCancel() }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {!draft ? "" : draft.key === "base" ? `Rates for ${restName.toLowerCase()}` : isNew ? "New rate" : "Edit rate"}
          </DialogTitle>
          <DialogDescription>
            {draft?.key === "base"
              ? "What buyers pay for shipping to each zone: one price for the first item, one for each additional item."
              : `The product types you pick ship at these rates instead of your "Everything else" rates.`}
          </DialogDescription>
        </DialogHeader>
        {draft && (
          <div className="flex flex-col gap-6">
            {group && (
              <div className="flex flex-col gap-1.5">
                <Label>Product types</Label>
                <ChipGroup>
                  {PRODUCT_CATEGORIES.map(t => (
                    <Chip
                      key={t}
                      selected={group.types.includes(t)}
                      aria-pressed={group.types.includes(t)}
                      disabled={isTakenElsewhere(t)}
                      onClick={() => toggle(t)}
                    >
                      {TYPE_LABEL[t]}
                    </Chip>
                  ))}
                </ChipGroup>
                {PRODUCT_CATEGORIES.some(isTakenElsewhere) && (
                  <p className="text-2xsmall text-muted-foreground">
                    Greyed-out types already have a rate. A type can be in one rate only.
                  </p>
                )}
              </div>
            )}
            <RatesTable
              zones={zones}
              shipsEverywhereElse={shipsEverywhereElse}
              rates={draft.rates}
              onChange={rates => setDraft({ ...draft, rates })}
              currencySymbol={currencySymbol}
            />
          </div>
        )}
        <DialogFooter>
          <DialogClose render={<Button size="lg" variant="outline" />}>Cancel</DialogClose>
          <Button size="lg" disabled={!canSave} onClick={() => draft && onSave(draft)}>
            {isNew ? "Create rate" : "Save rate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Rates ───────────────────────────────────────────────────────────────────

export function RatesTable({
  zones, shipsEverywhereElse, rates, onChange, readOnly = false, currencySymbol = "US$",
  excluded, onExcludedChange,
}: {
  currencySymbol?: string
  /** Zone ids this table does NOT ship to. Pass it (with its setter) and
   *  every row gets a "ships here" switch: a single product that goes less
   *  far than the shop — a heavy box set that stays in Europe. The zones
   *  themselves are always the shop's; a product can drop one, never add
   *  one. Left out, the table has no switches (Shop settings). */
  excluded?: string[]
  onExcludedChange?: (next: string[]) => void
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
    <div className="flex flex-col gap-5 sm:gap-2">
      <div className="hidden items-center gap-3 sm:flex">
        <span className="flex-1 text-2xsmall text-muted-foreground">Zone</span>
        <span className="w-32 text-2xsmall text-muted-foreground">First item</span>
        <span className="w-32 text-2xsmall text-muted-foreground">Each additional</span>
        {excluded && <span className="w-9 text-right text-2xsmall text-muted-foreground">Ships</span>}
      </div>
      {rows.map(row => (
        /* Phone: two lines — the zone's name with its "ships" switch at the
           end of the line, then the two prices side by side, each under its
           own caption (the column heads are `sm` and up). Desktop: one row;
           both wrappers dissolve (`sm:contents`) and the switch goes last
           (`sm:order-last`). Left to wrap, the switch fell onto a line of its
           own under the fields, a toggle with nothing to say what it
           toggled; in a two-column grid the name got half the width and
           "Everywhere else" was cut off. */
        <div key={row.id} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <div className="flex items-center justify-between gap-3 sm:contents">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-small text-foreground">{row.name}</span>
              {row.note && <span className="truncate text-2xsmall text-muted-foreground">{row.note}</span>}
            </div>
            {excluded && (
              <div className="flex shrink-0 justify-end sm:order-last sm:w-9">
                <Switch
                  checked={!excluded.includes(row.id)}
                  disabled={readOnly}
                  onCheckedChange={(on) => onExcludedChange?.(
                    on ? excluded.filter(id => id !== row.id) : [...excluded, row.id],
                  )}
                  aria-label={`Ship to ${row.name}`}
                />
              </div>
            )}
          </div>
          {/* Wrappers carry the width: Input renders its own wrapper, so a
              width on the Input itself never reaches the row's layout. */}
          <div className="grid grid-cols-2 gap-3 sm:contents">
            <div className="min-w-0 sm:w-32 sm:shrink-0">
              <span className="mb-1 block text-2xsmall text-muted-foreground sm:hidden">First item</span>
              <Input
                size="lg"
                inputMode="decimal"
                value={rates[row.id]?.first ?? ""}
                onChange={(e) => set(row.id, "first", e.target.value)}
                startText={currencySymbol}
                placeholder="0.00"
                aria-label={`${row.name}: first item`}
                disabled={readOnly || excluded?.includes(row.id)}
                className="tabular-nums"
              />
            </div>
            <div className="min-w-0 sm:w-32 sm:shrink-0">
              <span className="mb-1 block text-2xsmall text-muted-foreground sm:hidden">Each additional</span>
              <Input
                size="lg"
                inputMode="decimal"
                value={rates[row.id]?.additional ?? ""}
                onChange={(e) => set(row.id, "additional", e.target.value)}
                startText={currencySymbol}
                placeholder="0.00"
                aria-label={`${row.name}: each additional item`}
                disabled={readOnly || excluded?.includes(row.id)}
                className="tabular-nums"
              />
            </div>
          </div>
        </div>
      ))}
    </div>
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
