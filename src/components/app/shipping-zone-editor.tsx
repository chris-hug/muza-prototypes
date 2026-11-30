"use client"

/*
 * Shipping editors — the UI over `lib/shipping.ts` (read that header for
 * the model and why it is shaped this way).
 *
 *   ShippingSettingsEditor  Shop settings › Shipping. Two blocks:
 *     Zones   your own: a name + the countries in it as chips, one row each,
 *             then "Everywhere else" with an on/off switch.
 *     Rates   one tab per product category (the shop's own: Vinyl, Compact
 *             Disc, Cassette, Apparel, Other). Per zone: First item · Each
 *             additional. One category at a time, because five categories
 *             × two prices per zone is ten fields a row, which no phone
 *             fits. Under the table, a worked example in the current
 *             numbers, so the two-price rule explains itself.
 *
 *   RatesTable  the zone × (first, additional) table on its own. The
 *     listing form reuses it for a product that ships differently.
 */

import { useState } from "react"
import { Plus, Trash2, Globe } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Combobox, ComboboxTrigger, ComboboxContent, ComboboxItem } from "@/components/ui/combobox"
import { ChipDismiss, ChipGroup } from "@/components/ui/chip"
import { COUNTRIES, countryName } from "@/lib/countries"
import {
  PRODUCT_CATEGORIES, EVERYWHERE_ELSE, shippingForOrder,
  type ProductCategory, type ShippingSettings, type ShippingZone, type ZoneRates,
} from "@/lib/shipping"

const COUNTRY_CODES_ALL = COUNTRIES.map(c => c.code)

// ─── Shop settings › Shipping ────────────────────────────────────────────────

export function ShippingSettingsEditor({
  value, onChange,
}: {
  value: ShippingSettings
  onChange: (next: ShippingSettings) => void
}) {
  const [category, setCategory] = useState<ProductCategory>("Vinyl")

  const setZones = (zones: ShippingZone[]) => onChange({ ...value, zones })
  const setRates = (cat: ProductCategory, rates: ZoneRates) =>
    onChange({ ...value, rates: { ...value.rates, [cat]: rates } })

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <SubHeading title="Zones" note="Name a zone and pick its countries. A country belongs to one zone." />
        <ZoneList
          zones={value.zones}
          onChange={setZones}
          shipsEverywhereElse={value.shipsEverywhereElse}
          onShipsEverywhereElseChange={(v) => onChange({ ...value, shipsEverywhereElse: v })}
        />
      </div>

      <div className="flex flex-col gap-3">
        <SubHeading
          title="Rates by product type"
          note="Every product of a type uses these rates. Change them here and they change for all of them."
        />
        <Tabs value={category} onValueChange={(v) => setCategory(v as ProductCategory)}>
          <TabsList className="self-start">
            {PRODUCT_CATEGORIES.map(c => (
              <TabsTrigger key={c} value={c}>{c}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <RatesTable
          zones={value.zones}
          shipsEverywhereElse={value.shipsEverywhereElse}
          rates={value.rates[category]}
          onChange={(rates) => setRates(category, rates)}
        />
        <WorkedExample settings={value} />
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
  const update = (id: string, patch: Partial<ShippingZone>) =>
    onChange(zones.map(z => (z.id === id ? { ...z, ...patch } : z)))
  const owner = new Map<string, string>()
  for (const z of zones) for (const c of z.countries) owner.set(c, z.id)

  return (
    <div className="flex flex-col gap-3">
      {zones.map(z => (
        <div key={z.id} className="flex flex-wrap items-start gap-3 sm:flex-nowrap">
          <Input
            size="lg"
            value={z.name}
            onChange={(e) => update(z.id, { name: e.target.value })}
            placeholder="Zone name"
            aria-label="Zone name"
            className="w-full sm:w-44 sm:shrink-0"
          />
          <div className="min-w-0 flex-1">
            <CountryChipsField
              value={z.countries}
              onChange={(countries) => update(z.id, { countries })}
              isTakenElsewhere={(c) => owner.has(c) && owner.get(c) !== z.id}
            />
          </div>
          <div className="flex h-12 items-center">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove ${z.name || "zone"}`}
              onClick={() => onChange(zones.filter(x => x.id !== z.id))}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
      ))}

      {/* The catch-all. Not a zone you edit: it is "every country not in a
          zone above", so it can only be on or off. */}
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-muted px-4 py-3">
        <span className="flex items-center gap-2 text-small text-foreground">
          <Globe className="size-4 text-muted-foreground" />
          Everywhere else
          <span className="text-xsmall text-muted-foreground">every country not in a zone above</span>
        </span>
        <Switch
          checked={shipsEverywhereElse}
          onCheckedChange={onShipsEverywhereElseChange}
          aria-label="Ship everywhere else"
        />
      </div>

      <Button
        variant="ghost"
        size="sm"
        className="self-start -ml-3"
        onClick={() => onChange([...zones, { id: crypto.randomUUID(), name: "", countries: [] }])}
      >
        <Plus className="size-4" />
        Add zone
      </Button>
    </div>
  )
}

// ─── Rates ───────────────────────────────────────────────────────────────────

export function RatesTable({
  zones, shipsEverywhereElse, rates, onChange, readOnly = false,
}: {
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
    ...(shipsEverywhereElse ? [{ id: EVERYWHERE_ELSE, name: "Everywhere else", note: "" }] : []),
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
            startText="$"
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
            startText="$"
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
function WorkedExample({ settings }: { settings: ShippingSettings }) {
  const zone = settings.zones[1] ?? settings.zones[0]
  if (!zone) return null
  const v = settings.rates["Vinyl"]?.[zone.id]
  const c = settings.rates["Compact Disc"]?.[zone.id]
  if (!v || !c) return null
  const total = shippingForOrder(settings.rates, zone.id, [
    { category: "Vinyl", qty: 1 }, { category: "Compact Disc", qty: 2 },
  ])
  const n = (s: string) => `$${Number(s || 0).toFixed(2)}`
  const vinylFirst = Number(v.first || 0) >= Number(c.first || 0)
  const parts = vinylFirst
    ? [n(v.first), `+${n(c.additional)}`, `+${n(c.additional)}`]
    : [n(c.first), `+${n(v.additional)}`, `+${n(c.additional)}`]
  return (
    <p className="rounded-2xl bg-muted px-4 py-3 text-xsmall text-muted-foreground">
      Example: 1 Vinyl + 2 Compact Discs to {zone.name || "this zone"} ={" "}
      <span className="tabular-nums text-foreground">{parts.join(" ")} = ${total.toFixed(2)}</span>.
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
