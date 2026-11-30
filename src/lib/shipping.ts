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
 *   each product type that ships differently — or for several types at
 *   once: a rate is a GROUP of types, as a zone is a group of countries, so
 *   CDs and cassettes that cost the same are one rate, entered and changed
 *   once. (It was one rate per type first, which meant typing the same
 *   numbers twice and keeping them in step by hand.) Most of what a label sends
 *   costs the same to post — an LP is an LP — and the few that do not (a CD
 *   or a cassette is lighter) get rates of their own. A product takes its
 *   type's rates if the type has any, otherwise the general ones; one product
 *   that ships differently again (a box set) overrides its own in the
 *   listing form — prices, and which of the shop's zones it goes to — and
 *   can hand its prices back as the shop's rate, on request.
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
 *   1 LP + 2 CDs to the EU = $12 + $1 + $1 = $14. (Shopify does this with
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

/** A set of rates shared by one or more product types — the way a zone is a
 *  set of countries. A type is in at most one group. */
export interface RateGroup {
  id:    string
  types: ProductCategory[]
  rates: ZoneRates
}

export interface ShippingSettings {
  zones:               ShippingZone[]
  shipsEverywhereElse: boolean
  /** What everything ships at, unless its type is in a group. */
  baseRates:           ZoneRates
  /** Only the product types that ship differently, grouped where several
   *  share one set of rates. */
  groups:              RateGroup[]
}

/** The rates a product of this type ships at. */
export const ratesFor = (s: ShippingSettings, category: ProductCategory): ZoneRates =>
  s.groups.find(g => g.types.includes(category))?.rates ?? s.baseRates

/** Every category resolved to the rates it actually uses. */
export const resolvedRates = (s: ShippingSettings) =>
  Object.fromEntries(PRODUCT_CATEGORIES.map(c => [c, ratesFor(s, c)])) as Record<ProductCategory, ZoneRates>

// ─── Defaults ────────────────────────────────────────────────────────────────
//
// Every shop starts with the EU and the United States as zones — the two
// places most of a label's parcels go — plus everywhere else, with rates
// filled in for Vinyl, CD and Apparel and one set for everything else. A new
// shop is therefore never without shipping: the seller corrects numbers
// instead of building the table from nothing. Every country is spelled out,
// so what a zone means can be seen and changed.
//
// "EU" is the 27 member states, and only those. The zone was "Europe" first,
// with the United Kingdom, Switzerland, Norway and Iceland in it — a map's
// idea of the region. For a parcel it is the wrong line: inside the EU there
// is no customs border, no declaration and no import VAT for the buyer;
// to those four there is all of it, with other postage and other paperwork.
// A zone is a set of countries that cost the same to ship to, so the customs
// union is the zone, and the four fall under "Everywhere else" until the
// seller gives them a zone of their own. (The very first defaults were a
// Berlin label's: Germany as a home zone, Europe, North America.)

const EU = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU",
  "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES",
  "SE",
]

export const DEFAULT_SHIPPING_ZONES: ShippingZone[] = [
  { id: "eu", name: "EU",            countries: EU },
  { id: "us", name: "United States", countries: ["US"] },
]

const r = (first: string, additional: string): ShippingRate => ({ first, additional })

export const DEFAULT_SHIPPING: ShippingSettings = {
  zones: DEFAULT_SHIPPING_ZONES,
  shipsEverywhereElse: true,
  // What anything without rates of its own ships at (cassettes, posters,
  // whatever "Other" turns out to be): a middle figure.
  baseRates: {
    eu: r("10.00", "2.00"), us: r("15.00", "3.00"), [EVERYWHERE_ELSE]: r("20.00", "4.00"),
  },
  // The three things a label sells most, each with a parcel of its own
  // kind: an LP mailer, a jewel case, a folded shirt.
  groups: [
    { id: "vinyl",   types: ["Vinyl"],        rates: { eu: r("12.00", "3.00"), us: r("18.00", "4.00"), [EVERYWHERE_ELSE]: r("22.00", "5.00") } },
    { id: "cd",      types: ["Compact Disc"], rates: { eu: r("6.00", "1.00"),  us: r("9.00", "1.50"),  [EVERYWHERE_ELSE]: r("11.00", "2.00") } },
    { id: "apparel", types: ["Apparel"],      rates: { eu: r("8.00", "2.00"),  us: r("12.00", "3.00"), [EVERYWHERE_ELSE]: r("15.00", "3.50") } },
  ],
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
