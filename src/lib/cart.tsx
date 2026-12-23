"use client"

/*
 * Cart store — single global shopping cart for the buyer side of Muza.
 *
 * Lines are grouped by `shopId` (one shop = one artist) because shipping is
 * computed per shop. Each line carries:
 *   - `kind`        : "physical" or "digital" — digital lines never show
 *                     shipping/address fields; a shop with only digital
 *                     lines suppresses the shipping line entirely.
 *   - `minPrice` /  : Bandcamp-style "name your price". The buyer can pay
 *     `unitPrice`     above the floor; the store enforces ≥ minPrice.
 *   - `stock`       : optional cap. `undefined` = unlimited; a number means
 *                     "only N available" (drives the stock pill + qty cap).
 *   - `preorderShipDate` : if set, the line is a pre-order; the pill reads
 *                     "Pre-order — ships [date]" and the shop card uses the
 *                     pre-order ship window instead of the standard one.
 *
 * Cart-level state adds:
 *   - `shipsTo` on a line: the countries the seller ships it to. A line that
 *     does not ship to the buyer's address stays in the cart but is left out
 *     of every sum (see `shipsToCountry`).
 *   - `promoCode`     — global promo input. `MUZA10` = 10% off the
 *   subtotal, shipping excluded. Anything else = no discount.
 *
 * Persistence is intentionally skipped — this is a UI scaffold with mock
 * seed so the drawer is always populated. When the real commerce layer
 * lands, swap the seed for an API hook here without touching consumers.
 */

import * as React from "react"

import { countryName } from "@/lib/countries"

// ─── Types ───────────────────────────────────────────────────────────────────

export type LineKind = "physical" | "digital"

export interface CartLine {
  id:           string  // unique line id (productId + variant key)
  shopId:       string
  shopName:     string
  productTitle: string
  /** "Vinyl", "CD", "Cassette" for a record. The LP and the tape of one
   *  release share its title, so the line has to say which one it is. */
  format?: "Vinyl" | "CD" | "Cassette"
  image:        string
  kind:         LineKind
  /** Available variant axes — undefined axes are simply not shown. */
  variants?: {
    colors?: string[]
    sizes?:  string[]
  }
  /** Selected variant. */
  selected: {
    color?: string
    size?:  string
  }
  /** The seller's "$X or more" minimum. The ARTIST's price, tax
   *  included; the buyer sees `useCart().price(…)`. */
  minPrice:  number
  /** Current per-unit price (≥ minPrice). */
  unitPrice: number
  /** When true, the price is locked at `unitPrice` — no name-your-price
   *  input. The minimum-hint switches to "Fixed price". */
  fixedPrice?: boolean
  qty:       number
  /** Optional cap on available quantity (undefined = unlimited). */
  stock?: number
  /** ISO date — set means line is a pre-order, ships on/after that date. */
  preorderShipDate?: string
  /** ISO country codes the seller ships this to (undefined = everywhere).
   *  Ignored for digital lines. */
  shipsTo?: string[]
}

/** Can this line be delivered to that country? Digital always can. */
export function shipsToCountry(line: CartLine, country: string): boolean {
  return line.kind === "digital" || !line.shipsTo || line.shipsTo.includes(country)
}

export interface ShopGroup {
  shopId:        string
  shopName:      string
  /** Empty when the shop has not said. */
  shipsFromCity: string
  /** Estimated delivery window in business days [min, max]. */
  estDeliveryDays: [number, number]
  lines:         CartLine[]
  /** Tax and fee included. 0 = free or digital-only. */
  shippingFee:   number
  /** "physical" if any line is physical; else "digital". */
  kind:          LineKind
  /** At least one physical line reaches the buyer, so shipping applies. */
  ships:         boolean
}

// ─── Currency ────────────────────────────────────────────────────────────────

export interface Currency {
  code:   string  // ISO 4217
  symbol: string
  /** Mock exchange rate from USD. 1 USD = `rate` units of this currency. */
  rate:   number
  /** Where the currency symbol sits relative to the amount. */
  side:   "prefix" | "suffix"
  /** How many decimals to show. JPY shows 0; most others 2. */
  decimals: number
}

export const CURRENCIES: Record<string, Currency> = {
  USD: { code: "USD", symbol: "US$", rate: 1.00,    side: "prefix", decimals: 2 },
  EUR: { code: "EUR", symbol: "€",  rate: 0.92,    side: "prefix", decimals: 2 },
  GBP: { code: "GBP", symbol: "£",  rate: 0.79,    side: "prefix", decimals: 2 },
  JPY: { code: "JPY", symbol: "¥",  rate: 152.0,   side: "prefix", decimals: 0 },
  CAD: { code: "CAD", symbol: "C$", rate: 1.36,    side: "prefix", decimals: 2 },
  AUD: { code: "AUD", symbol: "A$", rate: 1.52,    side: "prefix", decimals: 2 },
}

/** What each country pays with, for the "≈ € 31.86" line under the total. The
 *  card is always charged in US dollars (Square); this is an estimate only. */
const LOCAL_CURRENCY: Record<string, string> = {
  DE: "EUR", FR: "EUR", ES: "EUR", NL: "EUR", IT: "EUR", AT: "EUR", BE: "EUR",
  IE: "EUR", PT: "EUR", FI: "EUR", GR: "EUR",
  GB: "GBP", JP: "JPY", CA: "CAD", AU: "AUD",
}

// ─── Tax (destination-based VAT/GST mock) ────────────────────────────────────
//
// Realistic-feeling rates by country. Where the law wants consumer prices with
// the tax in them (EU, UK, Japan, Australia) the rate is part of every price
// shown. In the US and Canada (`addedAtCheckout`) prices are quoted without
// it, and the tax is a line of its own in the cart, on physical goods only.

interface TaxRule { code: string; label: string; rate: number; name: string; addedAtCheckout?: boolean }

const TAX_RULES: TaxRule[] = [
  { code: "DE", name: "Germany",        label: "VAT",  rate: 0.19  },
  { code: "FR", name: "France",         label: "VAT",  rate: 0.20  },
  { code: "GB", name: "United Kingdom", label: "VAT",  rate: 0.20  },
  { code: "ES", name: "Spain",          label: "IVA",  rate: 0.21  },
  { code: "NL", name: "Netherlands",    label: "VAT",  rate: 0.21  },
  { code: "IT", name: "Italy",          label: "IVA",  rate: 0.22  },
  { code: "JP", name: "Japan",          label: "JCT",  rate: 0.10  },
  { code: "AU", name: "Australia",      label: "GST",  rate: 0.10  },
  { code: "CA", name: "Canada",         label: "GST",  rate: 0.05, addedAtCheckout: true },
  { code: "US", name: "United States",  label: "Tax",  rate: 0.0875, addedAtCheckout: true }, // NY-ish
]

/** Resolve the tax rule for a country code. Countries not in the
 *  TAX_RULES table get a zero-rate fallback so totals never NaN —
 *  international shipping outside the known VAT/GST jurisdictions
 *  simply doesn't apply destination tax in the prototype. */
function taxRuleFor(country: string): TaxRule {
  return TAX_RULES.find(r => r.code === country)
    ?? { code: country, name: country, label: "Tax", rate: 0 }
}

// ─── Service fee ─────────────────────────────────────────────────────────────
//
// Muza's service fee: 5% of the TOTAL plus a flat $0.30, charged once per
// PAYMENT, not per item (Assif, ClickUp 86ca8pmye: ".30 per transaction +
// 5%"). THE BUYER PAYS IT. The artist gets the price they typed, whole; that
// price has their VAT in it, and the tax is theirs to pay, as in any shop.
//
// How it is shown follows the EU rule on price display (Price Indication
// Directive 98/6/EC; in Germany PAngV § 3): the final price, with VAT and every
// charge the buyer cannot avoid. This fee is on every order, so it cannot be
// avoided, and a line that adds it at checkout is not allowed (OLG Bamberg,
// 3 UKl 4/25 e, on a "system fee"). Only shipping may stand apart.
//
// So there is ONE conversion from the artist's price to the buyer's,
// `buyerPrice`, and every price a buyer meets goes through it: album tiles,
// product cards, dialogs, cart lines, shipping. The Studio shows the artist's
// own figure, and what buyers pay for it under the field
// (components/app/seller-share.tsx). The $0.30 is in each item's price and is
// due once per payment, so the cart takes the rest off again.
//
// The 5% is of what is paid, not of the artist's price, so the price is
// (artist + 0.30) / 0.95. Taking 5% + $0.30 off that leaves the artist exactly
// what they typed; with 5% put on the artist's price ($1.35 for a $1.00 album)
// they came out two cents short. The live app shows the same figures: $1.00
// is $1.37.
//
// Tried before: VAT on top as well, which made a $32 record $40.28 and a
// different price in every country; and the fee taken out of the artist's
// price, which made the artist pay it.

export const FEE_RATE        = 0.05
export const TRANSACTION_FEE = 0.30

const cents = (n: number) => Math.round(n * 100) / 100

/** The tax that is part of the shown price in this country. */
const includedRate = (rule: TaxRule) => rule.addedAtCheckout ? 0 : rule.rate

/** The artist's price as the buyer pays it, bought on its own: with the
 *  service fee. `usdRate`: units of the price's currency per dollar, for the
 *  flat $0.30. */
export function buyerPrice(artistPrice: number, usdRate = 1): number {
  if (artistPrice <= 0) return 0
  return cents((artistPrice + TRANSACTION_FEE * usdRate) / (1 - FEE_RATE))
}

/** What the flat $0.30 comes to inside a price, with the 5% on it: $0.32. It is
 *  what each further item saves when paid together. */
export const FLAT_FEE_IN_PRICE = TRANSACTION_FEE / (1 - FEE_RATE)

/** The way back, for a buyer who types their own price. Not rounded, so the
 *  typed amount comes back to the cent. */
function artistPrice(paid: number): number {
  return Math.max(0, paid * (1 - FEE_RATE) - TRANSACTION_FEE)
}

/** What a payment contains: the service fee, and the tax in the artist's part. */
function contained(paid: number, rule: TaxRule): { tax: number; fee: number } {
  if (paid <= 0) return { tax: 0, fee: 0 }
  const artist = artistPrice(paid)
  return {
    tax: cents(artist - artist / (1 + includedRate(rule))),
    fee: cents(paid - artist),
  }
}

/** Where a visitor is assumed to be until an address says otherwise. */
const DEFAULT_COUNTRY = "DE"

function pricing(country: string) {
  const rule = taxRuleFor(country)
  const included = includedRate(rule) > 0
  return {
    /** Artist's price → what the buyer pays. */
    price:    (artist: number) => buyerPrice(artist),
    /** What the buyer typed → the artist's price. */
    toSeller: (paid: number) => artistPrice(paid),
    contained: (paid: number) => contained(paid, rule),
    /** A catalogue price string ("$2.49") as the buyer pays it. */
    priceText: (price: string | null | undefined): string => {
      const n = Number((price ?? "").replace(/[^0-9.]/g, ""))
      if (!price || !Number.isFinite(n) || n <= 0) return price ?? ""
      return formatMoney(buyerPrice(n))
    },
    /** What the card is really charged, for a buyer whose money is not US
     *  dollars: the estimate, the currency, and why the two can differ. Goes
     *  under a total. Null where that is US dollars. */
    chargeNote: (usd: number): string | null => {
      const local = CURRENCIES[LOCAL_CURRENCY[country] ?? "USD"]
      if (local.code === "USD") return null
      return `≈ ${formatMoney(usd * local.rate, local)} · Charged in US dollars. Your bank sets the exact amount.`
    },
    /** "VAT 19%". */
    taxLabel: `${rule.label} ${Math.round(rule.rate * 10000) / 100}%`,
    /** Goes with the price of something that is shipped. */
    priceTerms: included
      ? `Incl. ${rule.label}, plus shipping`
      : rule.rate > 0 ? "Plus tax and shipping" : "Plus shipping",
  }
}

/** Prices as this buyer pays them. Works outside the cart too (a tile in the
 *  design system); inside it, the shipping address decides the tax. */
export function useBuyerPricing() {
  const country = React.useContext(CartContext)?.shippingAddress.country ?? DEFAULT_COUNTRY
  return React.useMemo(() => pricing(country), [country])
}

// ─── Shipping address ────────────────────────────────────────────────────────
//
// Structured form so downstream consumers (tax lookup, checkout
// validation, order detail rendering) don't have to reparse a free-form
// string. Country is an ISO 3166-1 alpha-2 code; UI surfaces the long
// name via `countryName(code)` from "@/lib/countries".
//
// Street + house number are separate fields — most non-US address
// formats keep them apart, and the apartment / suite line stays
// optional below.

export interface ShippingAddress {
  /** ISO 3166-1 alpha-2 country code. */
  country:    string
  postalCode: string
  city:       string
  street:     string
  number:     string
  apt?:       string
}

export function formatAddress(a: ShippingAddress): string {
  const streetLine = [a.street, a.number].filter(Boolean).join(" ")
  const cityLine   = [a.postalCode, a.city].filter(Boolean).join(" ")
  const country    = countryName(a.country)
  return [streetLine, a.apt, cityLine, country].filter(Boolean).join(", ")
}

interface CartContextValue extends ReturnType<typeof pricing> {
  lines:           CartLine[]
  groups:          ShopGroup[]
  count:           number
  /** Sum of the shown prices × qty, before discounts and shipping. */
  itemsSubtotal:   number
  /** Promo discount applied across the entire cart. */
  promoDiscount:   number
  /** Sum of per-shop shipping fees. */
  shippingTotal:   number
  /** Tax put on top at checkout (US, Canada). 0 where prices include it. */
  addedTax:        number
  /** Tax contained in the total. 0 where it is added. */
  includedTax:     number
  /** The service fee contained in the total. */
  includedFee:     number
  /** What paying once takes off: every item's price holds the flat fee, and
   *  one is due. (paid items − 1) × `FLAT_FEE_IN_PRICE`. */
  feeSaving:       number
  /** itemsSubtotal − promoDiscount − feeSaving + shippingTotal + addedTax. */
  grandTotal:      number

  /** Structured shipping address. Display strings are derived via
   *  `formatAddress(cart.shippingAddress)` so consumers don't reparse. */
  shippingAddress: ShippingAddress
  setShippingAddress: (next: ShippingAddress) => void

  /** Lines that ship to the address (or are digital). Every sum is over
   *  these, and they are what paying buys. */
  payableLines:    CartLine[]
  /** Physical lines the seller does not ship to the address. */
  blockedLines:    CartLine[]

  /** The currency the card is charged in. Always US dollars. */
  currency:        Currency
  format:          (usd: number) => string

  promoCode:       string
  promoApplied:    boolean
  applyPromo:      (code: string) => void
  clearPromo:      () => void

  setQty:    (lineId: string, qty: number) => void
  setPrice:  (lineId: string, unitPrice: number) => void
  setColor:  (lineId: string, color: string) => void
  setSize:   (lineId: string, size: string) => void
  remove:    (lineId: string) => void
  add:       (line: CartLine) => void
  /** After paying: what was bought leaves, what could not ship stays. */
  clearPaid: () => void
}

// ─── Mock seed ───────────────────────────────────────────────────────────────
//
// Two shops — one mixed (apparel + vinyl + a digital download) and one
// physical-only — to exercise both shipping branches and the digital
// suppression of the shipping line.

const SEED: CartLine[] = [
  {
    id: "sun-ra-shirt-green-s",
    shopId: "sun-ra", shopName: "Sun Ra",
    productTitle: "Sun Ra — Space Is The Place Unisex Longsleeve",
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&q=80",
    kind: "physical",
    variants: { colors: ["Green", "Black", "Cream"], sizes: ["XS", "S", "M", "L", "XL"] },
    selected: { color: "Green", size: "S" },
    minPrice: 20, unitPrice: 30, qty: 1,
    stock: 8,
  },
  {
    id: "sun-ra-shirt-cream-m",
    shopId: "sun-ra", shopName: "Sun Ra",
    productTitle: "Sun Ra — Lanquidity Tour Tee",
    image: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=400&q=80",
    kind: "physical",
    variants: { colors: ["Cream", "Black"], sizes: ["S", "M", "L"] },
    selected: { color: "Cream", size: "S" },
    minPrice: 20, unitPrice: 30, qty: 1,
    stock: 2,  // exercises "Last 2"
  },
  {
    id: "sun-ra-disc-27-11",
    shopId: "sun-ra", shopName: "Sun Ra",
    productTitle: "Discipline 27-II",
    format: "Vinyl",
    image: "https://images.unsplash.com/photo-1542728928-1413d1894ed1?w=400&q=80",
    kind: "physical",
    selected: {},
    minPrice: 20, unitPrice: 30, qty: 1,
    preorderShipDate: "2026-06-14",
  },
  {
    id: "sun-ra-book",
    shopId: "sun-ra", shopName: "Sun Ra",
    productTitle: "Sun Ra: Art on Saturn — Hardcover Photo Book",
    image: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&q=80",
    kind: "physical",
    selected: {},
    // Fixed-price item — no name-your-price; the buyer sees `$45` flat.
    minPrice: 45, unitPrice: 45, fixedPrice: true, qty: 1,
    stock: 6,
    // Exercises "Doesn't ship to Germany" (the seeded address).
    shipsTo: ["US", "CA"],
  },
  {
    id: "pharoah-meditations",
    shopId: "pharoah", shopName: "Pharoah Sanders",
    productTitle: "Karma (50th Anniversary Edition)",
    format: "Vinyl",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80",
    kind: "physical",
    selected: {},
    minPrice: 28, unitPrice: 32, qty: 2,
    stock: 12,
  },
  {
    id: "pharoah-cassette",
    shopId: "pharoah", shopName: "Pharoah Sanders",
    productTitle: "Live in San Francisco — Digital Download",
    image: "https://images.unsplash.com/photo-1494232410401-ad00d5433cfa?w=400&q=80",
    kind: "digital",
    selected: {},
    minPrice: 8, unitPrice: 10, qty: 1,
  },
]

/** Static metadata per shop — ship-from city + delivery window. */
const SHOP_META: Record<string, { city: string; eta: [number, number] }> = {
  "sun-ra":  { city: "Berlin",      eta: [4, 7] },
  "pharoah": { city: "Brooklyn, NY", eta: [3, 5] },
}

// ─── Store ───────────────────────────────────────────────────────────────────

const CartContext = React.createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = React.useState<CartLine[]>(SEED)
  const [shippingAddress, setShippingAddress] = React.useState<ShippingAddress>({
    country:    DEFAULT_COUNTRY,
    postalCode: "10961",
    city:       "Berlin",
    street:     "Blücherstr.",
    number:     "37a",
  })
  const [promoCode, setPromoCode] = React.useState("")
  const currency = CURRENCIES.USD
  const format = React.useCallback((usd: number) => formatMoney(usd, currency), [currency])

  // Mutators — all keep `unitPrice` ≥ `minPrice`, `qty` ≥ 1, `qty` ≤ stock.
  const setQty = React.useCallback((lineId: string, qty: number) => {
    setLines(prev => prev.map(l => {
      if (l.id !== lineId) return l
      const cap = l.stock ?? Number.POSITIVE_INFINITY
      return { ...l, qty: Math.min(cap, Math.max(1, Math.floor(qty))) }
    }))
  }, [])

  const setPrice = React.useCallback((lineId: string, unitPrice: number) => {
    setLines(prev => prev.map(l =>
      l.id === lineId ? { ...l, unitPrice: Math.max(l.minPrice, unitPrice) } : l,
    ))
  }, [])

  const setColor = React.useCallback((lineId: string, color: string) => {
    setLines(prev => prev.map(l =>
      l.id === lineId ? { ...l, selected: { ...l.selected, color } } : l,
    ))
  }, [])

  const setSize = React.useCallback((lineId: string, size: string) => {
    setLines(prev => prev.map(l =>
      l.id === lineId ? { ...l, selected: { ...l.selected, size } } : l,
    ))
  }, [])

  const remove = React.useCallback((lineId: string) => {
    setLines(prev => prev.filter(l => l.id !== lineId))
  }, [])

  const add = React.useCallback((line: CartLine) => {
    setLines(prev => {
      const i = prev.findIndex(l => l.id === line.id)
      if (i === -1) return [...prev, line]
      return prev.map((l, idx) => idx === i ? { ...l, qty: l.qty + line.qty } : l)
    })
  }, [])

  const country = shippingAddress.country
  const payableLines = React.useMemo(
    () => lines.filter(l => shipsToCountry(l, country)), [lines, country],
  )
  const blockedLines = React.useMemo(
    () => lines.filter(l => !shipsToCountry(l, country)), [lines, country],
  )
  const clearPaid = React.useCallback(
    () => setLines(prev => prev.filter(l => !shipsToCountry(l, country))), [country],
  )

  // Promo: only "MUZA10" works for the demo, applied to itemsSubtotal.
  const promoApplied = promoCode.trim().toUpperCase() === "MUZA10"
  const applyPromo  = React.useCallback((code: string) => setPromoCode(code), [])
  const clearPromo  = React.useCallback(() => setPromoCode(""), [])

  // Group by shopId, compute per-shop money. Shipping is a heuristic:
  // - if every line in the shop is digital → no shipping
  // - else free over $50 physical subtotal, $8 flat otherwise
  const buyer = React.useMemo(() => pricing(country), [country])
  const itemsSubtotal = React.useMemo(
    () => cents(payableLines.reduce((s, l) => s + buyerPrice(l.unitPrice) * l.qty, 0)), [payableLines],
  )
  const promoDiscount = promoApplied ? cents(itemsSubtotal * 0.10) : 0

  // Tax rule resolved once per address change (destination-based VAT/GST).
  const taxRule = React.useMemo(() => taxRuleFor(country), [country])

  const groups: ShopGroup[] = React.useMemo(() => {
    const byShop = new Map<string, CartLine[]>()
    for (const line of lines) {
      const list = byShop.get(line.shopId) ?? []
      list.push(line)
      byShop.set(line.shopId, list)
    }
    return Array.from(byShop.entries()).map(([shopId, ls]) => {
      const meta     = SHOP_META[shopId] ?? { city: "", eta: [5, 10] }
      const physical = ls
        .filter(l => l.kind === "physical" && shipsToCountry(l, country))
        .reduce((s, l) => s + l.unitPrice * l.qty, 0)
      const ships    = physical > 0
      // The seller's rate with the 5% the buyer pays on it, so shipping is a
      // final figure too. No $0.30: that is in the items.
      const rate     = !ships || physical >= 50 ? 0 : 8
      return {
        shopId, shopName: ls[0].shopName, lines: ls,
        shipsFromCity: meta.city,
        estDeliveryDays: meta.eta,
        shippingFee: cents(rate / (1 - FEE_RATE)),
        kind: ls.some(l => l.kind === "physical") ? "physical" : "digital",
        ships,
      }
    })
  }, [lines, country])

  const count         = React.useMemo(() => lines.reduce((s, l) => s + l.qty, 0), [lines])
  const shippingTotal = React.useMemo(() => cents(groups.reduce((s, g) => s + g.shippingFee, 0)), [groups])
  const units         = payableLines.reduce((s, l) => s + (l.unitPrice > 0 ? l.qty : 0), 0)
  const feeSaving     = cents(Math.max(0, units - 1) * FLAT_FEE_IN_PRICE)
  const priced        = cents(itemsSubtotal - promoDiscount - feeSaving + shippingTotal)
  const addedTax      = !taxRule.addedAtCheckout ? 0 : cents(
    payableLines.filter(l => l.kind === "physical").reduce((s, l) => s + l.unitPrice * l.qty, 0)
      * (promoApplied ? 0.9 : 1) * taxRule.rate,
  )
  const inside        = buyer.contained(priced)
  const grandTotal    = cents(priced + addedTax)

  const value: CartContextValue = {
    lines, groups, count,
    ...buyer,
    itemsSubtotal, promoDiscount, shippingTotal, addedTax,
    includedTax: inside.tax, includedFee: inside.fee, feeSaving, grandTotal,
    shippingAddress, setShippingAddress,
    payableLines, blockedLines,
    currency, format,
    promoCode, promoApplied, applyPromo, clearPromo,
    setQty, setPrice, setColor, setSize, remove, add, clearPaid,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = React.useContext(CartContext)
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>")
  return ctx
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Every price in the app: symbol, space, amount ("US$ 34.00", the way a price
 *  FIELD shows it). The space does not break, so an amount never leaves its
 *  currency at a line end. A price written by hand uses the same `\u00a0`. */
export function formatMoney(n: number, currency: Currency = CURRENCIES.USD): string {
  // Render with the currency's preferred decimal count and symbol position.
  // For mocked rates we don't bother with locale-specific thousand separators.
  const fixed = n.toFixed(currency.decimals)
  return currency.side === "prefix"
    ? `${currency.symbol}\u00a0${fixed}`
    : `${fixed}\u00a0${currency.symbol}`
}

/** Human-readable date for pre-order ship dates. e.g. "14 Jun" */
export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
}
