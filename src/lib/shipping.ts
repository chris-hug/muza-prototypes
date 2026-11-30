/*
 * Shipping — zones the seller defines, rates per product category.
 *
 * What labels asked for (Alpha feedback, ClickUp 123k99d24rk / -rm / -rn):
 * fewer presets, regions of their own, a different rate for a CD than for
 * an LP, set once and applied to every product.
 *
 *   ZONES are the seller's own: a name and the countries in it, every one
 *   of them visible — summarised in the list ("Austria, Belgium,
 *   Bulgaria +27"), each as a chip in the zone's edit dialog, never
 *   a definition hidden somewhere. "Everywhere else" catches the rest and can be switched
 *   off. An earlier version offered fixed "European Union / United States
 *   / Rest of world" rows; nobody could see which countries "EU" meant, so
 *   it was unusable.
 *
 *   RATES are ONE set for everything the shop sells, plus an exception for
 *   each product type that ships differently. Most of what a label sends
 *   costs the same to post — an LP is an LP — and the few that do not (a CD
 *   or a cassette is lighter) get rates of their own. A product takes its
 *   type's rates if the type has any, otherwise the general ones; one product
 *   that ships differently again (a box set) overrides its own in the
 *   listing form.
 *
 *   The first version gave EVERY category its own full table, behind five
 *   tabs: 5 types × 4 zones × 2 prices = 40 numbers, eight visible at a time,
 *   most of them the same. Nobody clicks through five tabs to check that
 *   they agree ("who clicks through all those tabs?"). The exceptions are
 *   the information; the rest was repetition.
 *
 *   Each rate has two prices, FIRST item and EACH ADDITIONAL item, the
 *   Etsy / Bandcamp model. An order to one zone pays the highest first-item
 *   price among its items, plus the additional price of every other item:
 *   1 LP + 2 CDs to Europe = $12 + $1 + $1 = $14. (Shopify does this with
 *   weight brackets instead; a fixed "each additional" is easier to reason
 *   about for a label packing records.)
 *
 * Prices are strings in the shop currency, as typed. "0" or "0.00" ships
 * free, in the shop currency (Shop profile › Currency).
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
  /** What everything ships at, unless its type has rates of its own. */
  baseRates:           ZoneRates
  /** Only the product types that ship differently. */
  rates:               Partial<Record<ProductCategory, ZoneRates>>
}

/** The rates a product of this type ships at. */
export const ratesFor = (s: ShippingSettings, category: ProductCategory): ZoneRates =>
  s.rates[category] ?? s.baseRates

/** Every category resolved to the rates it actually uses. */
export const resolvedRates = (s: ShippingSettings) =>
  Object.fromEntries(PRODUCT_CATEGORIES.map(c => [c, ratesFor(s, c)])) as Record<ProductCategory, ZoneRates>

// ─── Defaults ────────────────────────────────────────────────────────────────
//
// Every shop starts with Europe and the United States as zones — the two
// places most of a label's parcels go — plus everywhere else, with rates
// filled in for Vinyl, CD and Apparel and one set for everything else. A new shop is therefore never without shipping: the seller
// corrects numbers instead of building the table from nothing. Every country
// is spelled out, so what "Europe" means can be seen and changed. (The first
// defaults were a Berlin label's: Germany as a home zone, Europe, North
// America. A home zone is one seller's; these two are everybody's.)

const EUROPE = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU",
  "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES",
  "SE", "GB", "CH", "NO", "IS",
]

export const DEFAULT_SHIPPING_ZONES: ShippingZone[] = [
  { id: "europe", name: "Europe",        countries: EUROPE },
  { id: "us",     name: "United States", countries: ["US"] },
]

const r = (first: string, additional: string): ShippingRate => ({ first, additional })

export const DEFAULT_SHIPPING: ShippingSettings = {
  zones: DEFAULT_SHIPPING_ZONES,
  shipsEverywhereElse: true,
  // What anything without rates of its own ships at (cassettes, posters,
  // whatever "Other" turns out to be): a middle figure.
  baseRates: {
    europe: r("10.00", "2.00"), us: r("15.00", "3.00"), [EVERYWHERE_ELSE]: r("20.00", "4.00"),
  },
  // The three things a label sells most, each with a parcel of its own
  // kind: an LP mailer, a jewel case, a folded shirt.
  rates: {
    "Vinyl":        { europe: r("12.00", "3.00"), us: r("18.00", "4.00"), [EVERYWHERE_ELSE]: r("22.00", "5.00") },
    "Compact Disc": { europe: r("6.00", "1.00"),  us: r("9.00", "1.50"),  [EVERYWHERE_ELSE]: r("11.00", "2.00") },
    "Apparel":      { europe: r("8.00", "2.00"),  us: r("12.00", "3.00"), [EVERYWHERE_ELSE]: r("15.00", "3.50") },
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
