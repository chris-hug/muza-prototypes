/*
 * Shipping — zones the seller defines, rates per product category.
 *
 * What labels asked for (Alpha feedback, ClickUp 123k99d24rk / -rm / -rn):
 * fewer presets, regions of their own, a different rate for a CD than for
 * an LP, set once and applied to every product.
 *
 *   ZONES are the seller's own: a name and the countries in it, every one
 *   of them visible ("Europe" = these chips, not a definition hidden
 *   somewhere). "Everywhere else" catches the rest and can be switched
 *   off. An earlier version offered fixed "European Union / United States
 *   / Rest of world" rows; nobody could see which countries "EU" meant, so
 *   it was unusable.
 *
 *   RATES hang off the product categories the shop already has (Vinyl,
 *   Compact Disc, Cassette, Apparel, Other), not off a second layer of
 *   "shipping profiles" that would say nearly the same thing. A new product
 *   takes its category's rates; editing the table changes every product in
 *   that category. One product that ships differently (a box set) overrides
 *   its own rates in the listing form.
 *
 *   Each rate has two prices, FIRST item and EACH ADDITIONAL item, the
 *   Etsy / Bandcamp model. An order to one zone pays the highest first-item
 *   price among its items, plus the additional price of every other item:
 *   1 LP + 2 CDs to Europe = $12 + $1 + $1 = $14. (Shopify does this with
 *   weight brackets instead; a fixed "each additional" is easier to reason
 *   about for a label packing records.)
 *
 * Prices are strings in the shop currency, as typed. "0" or "0.00" ships
 * free. Prototype: USD only.
 */

export const PRODUCT_CATEGORIES = ["Vinyl", "Compact Disc", "Cassette", "Apparel", "Other"] as const
export type ProductCategory = typeof PRODUCT_CATEGORIES[number]

/** Key of the catch-all zone in `rates`. */
export const EVERYWHERE_ELSE = "everywhere-else"

export interface ShippingZone {
  id:        string
  name:      string
  /** ISO 3166-1 alpha-2 codes. A country is in at most one zone. */
  countries: string[]
}

export interface ShippingRate {
  first:      string
  additional: string
}

/** zone id (or EVERYWHERE_ELSE) → rate */
export type ZoneRates = Record<string, ShippingRate>

export interface ShippingSettings {
  zones:               ShippingZone[]
  shipsEverywhereElse: boolean
  rates:               Record<ProductCategory, ZoneRates>
}

// ─── Defaults ────────────────────────────────────────────────────────────────
//
// A starting point a Berlin label would recognise, every country spelled
// out so the seller can see and change it: home, Europe, North America,
// everywhere else.

const EUROPE = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "GR", "HU", "IE",
  "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
  "GB", "CH", "NO", "IS",
]

export const DEFAULT_SHIPPING_ZONES: ShippingZone[] = [
  { id: "home",          name: "Germany",       countries: ["DE"] },
  { id: "europe",        name: "Europe",        countries: EUROPE },
  { id: "north-america", name: "North America", countries: ["US", "CA"] },
]

const r = (first: string, additional: string): ShippingRate => ({ first, additional })

export const DEFAULT_SHIPPING: ShippingSettings = {
  zones: DEFAULT_SHIPPING_ZONES,
  shipsEverywhereElse: true,
  rates: {
    "Vinyl": {
      home: r("5.00", "1.50"), europe: r("12.00", "3.00"),
      "north-america": r("18.00", "4.00"), [EVERYWHERE_ELSE]: r("22.00", "5.00"),
    },
    "Compact Disc": {
      home: r("3.00", "0.50"), europe: r("6.00", "1.00"),
      "north-america": r("9.00", "1.50"), [EVERYWHERE_ELSE]: r("11.00", "2.00"),
    },
    "Cassette": {
      home: r("3.00", "0.50"), europe: r("6.00", "1.00"),
      "north-america": r("9.00", "1.50"), [EVERYWHERE_ELSE]: r("11.00", "2.00"),
    },
    "Apparel": {
      home: r("4.00", "1.00"), europe: r("8.00", "2.00"),
      "north-america": r("12.00", "3.00"), [EVERYWHERE_ELSE]: r("15.00", "3.50"),
    },
    "Other": {
      home: r("5.00", "1.50"), europe: r("12.00", "3.00"),
      "north-america": r("18.00", "4.00"), [EVERYWHERE_ELSE]: r("22.00", "5.00"),
    },
  },
}

// ─── Lookups ─────────────────────────────────────────────────────────────────

/** The zone a buyer's country falls in, or EVERYWHERE_ELSE (or null when
 *  the seller does not ship everywhere else). */
export function zoneForCountry(s: ShippingSettings, country: string): string | null {
  const z = s.zones.find(z => z.countries.includes(country))
  if (z) return z.id
  return s.shipsEverywhereElse ? EVERYWHERE_ELSE : null
}

const num = (v: string | undefined) => {
  const n = Number((v ?? "").replace(/[^0-9.]/g, ""))
  return Number.isFinite(n) ? n : 0
}

/**
 * Shipping for one order to one zone: the highest first-item price among
 * the items, plus the additional price of every other unit.
 */
export function shippingForOrder(
  rates: Record<ProductCategory, ZoneRates>,
  zoneId: string,
  items: { category: ProductCategory; qty: number }[],
): number {
  const units = items.flatMap(i => Array.from({ length: i.qty }, () => rates[i.category]?.[zoneId]))
    .filter((x): x is ShippingRate => x != null)
  if (units.length === 0) return 0
  let firstIdx = 0
  units.forEach((u, i) => { if (num(u.first) > num(units[firstIdx].first)) firstIdx = i })
  return units.reduce((sum, u, i) => sum + (i === firstIdx ? num(u.first) : num(u.additional)), 0)
}
