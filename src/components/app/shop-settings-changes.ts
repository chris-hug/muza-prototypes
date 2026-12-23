/*
 * shop-settings-changes — the unsaved changes of the Shop settings, in words.
 *
 * "Unsaved changes" says THAT something differs from what is saved. This says
 * WHAT: one line per change, as a seller would say it — "Vinyl to Europe:
 * $12 → $3", "Zone added: Japan", "Currency: USD → EUR".
 *
 * Why it exists: a change can arrive from outside the settings page (the
 * listing form handing a rate to the shop), and the first answer to that was
 * a "Changed" badge on the section title. A badge on "Shipping" points at
 * forty numbers and two lists; the seller who had changed one price still had
 * to find it ("must be more specific. I changed the rate for vinyl to EU").
 * A change is a sentence, so it is written as one.
 *
 * Pure: (saved, current) → lines. Each line knows its section, so the page
 * can show it under that section's title, and the save bar can show them all.
 */

import { countryName } from "@/lib/countries"
import { EVERYWHERE_ELSE, type RateGroup, type ShippingSettings, type ZoneRates } from "@/lib/shipping"
import type { SettingsSnapshot } from "@/lib/shop-settings"
import { TYPE_LABEL } from "@/components/app/product-type-badge"

export type SettingsSection =
  | "shop-status" | "shop-profile" | "shipping" | "communication" | "notifications" | "legal"

export interface SettingsChange {
  section: SettingsSection
  text: string
}

const list = (names: string[]) =>
  names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`

const rateName = (g: RateGroup) => list(g.types.map(t => TYPE_LABEL[t]))

/** The shipping part on its own — also used by the listing form, to say
 *  what its take-over changed. */
export function shippingChanges(was: ShippingSettings, now: ShippingSettings, symbol: string): string[] {
  const out: string[] = []
  const money = (v?: string) => {
    const n = Number(v || 0)
    return `${symbol}\u00a0${Number.isInteger(n) ? n : n.toFixed(2)}`
  }
  const rest = now.zones.length ? "Everywhere else" : "Worldwide"
  const zoneName = (id: string) =>
    id === EVERYWHERE_ELSE ? rest : (now.zones.find(z => z.id === id) ?? was.zones.find(z => z.id === id))?.name || "a zone"

  // Zones.
  for (const z of now.zones) {
    const old = was.zones.find(x => x.id === z.id)
    if (!old) { out.push(`Zone added: ${z.name || "Unnamed zone"}`); continue }
    if (old.name !== z.name) out.push(`Zone renamed: ${old.name} → ${z.name}`)
    const added = z.countries.filter(c => !old.countries.includes(c))
    const gone = old.countries.filter(c => !z.countries.includes(c))
    const names = (cs: string[]) => cs.length <= 3 ? list(cs.map(countryName)) : `${cs.length} countries`
    if (added.length) out.push(`${z.name}: added ${names(added)}`)
    if (gone.length) out.push(`${z.name}: removed ${names(gone)}`)
  }
  for (const z of was.zones) if (!now.zones.some(x => x.id === z.id)) out.push(`Zone removed: ${z.name}`)
  if (was.shipsEverywhereElse !== now.shipsEverywhereElse)
    out.push(`${rest}: shipping turned ${now.shipsEverywhereElse ? "on" : "off"}`)

  // Rates. A price that changed reads "<what> to <zone>: old → new".
  const prices = (what: string, old: ZoneRates, cur: ZoneRates) => {
    const ids = [...now.zones.map(z => z.id), ...(now.shipsEverywhereElse ? [EVERYWHERE_ELSE] : [])]
    for (const id of ids) {
      const a = old[id], b = cur[id]
      if ((a?.first ?? "") !== (b?.first ?? ""))
        out.push(`${what} to ${zoneName(id)}: ${money(a?.first)} → ${money(b?.first)}`)
      if ((a?.additional ?? "") !== (b?.additional ?? ""))
        out.push(`${what} to ${zoneName(id)}, each additional: ${money(a?.additional)} → ${money(b?.additional)}`)
    }
  }
  for (const g of now.groups) {
    const old = was.groups.find(x => x.id === g.id)
    if (!old) { out.push(`New rate for ${rateName(g)}`); continue }
    if (old.types.join() !== g.types.join()) out.push(`Rate for ${rateName(old)} now covers ${rateName(g)}`)
    prices(rateName(g), old.rates, g.rates)
  }
  for (const g of was.groups) if (!now.groups.some(x => x.id === g.id)) out.push(`Rate removed: ${rateName(g)}`)
  prices(now.groups.length ? "Everything else" : "Everything you sell", was.baseRates, now.baseRates)
  return out
}

const STATUS_NAME = { open: "Open", paused: "Paused", closed: "Closed" } as const
const TEMPLATE_NAME = {
  orderConfirmation: "Order confirmation", shippingNotification: "Shipping notification",
  deliveryConfirmation: "Delivery confirmation", refundIssued: "Refund issued",
} as const
const NOTIF_NAME = {
  newOrder: "New order", paymentFailed: "Payment failed",
  refundRequested: "Refund requested by buyer", dailyDigest: "Daily order digest",
} as const

export function describeChanges(was: SettingsSnapshot, now: SettingsSnapshot, symbol: string): SettingsChange[] {
  const out: SettingsChange[] = []
  const add = (section: SettingsSection, text: string) => out.push({ section, text })
  const short = (v: string) => (v.length > 28 ? `${v.slice(0, 27)}…` : v) || "empty"

  if (was.status.status !== now.status.status)
    add("shop-status", `Shop status: ${STATUS_NAME[was.status.status]} → ${STATUS_NAME[now.status.status]}`)
  if (was.status.pauseMessage !== now.status.pauseMessage) add("shop-status", "Message to buyers edited")
  if (was.status.returnDate !== now.status.returnDate) add("shop-status", "Return date changed")

  const p = was.profile, q = now.profile
  if (p.displayName !== q.displayName) add("shop-profile", `Display name: ${short(p.displayName)} → ${short(q.displayName)}`)
  if (p.contactEmail !== q.contactEmail) add("shop-profile", `Contact email: ${short(p.contactEmail)} → ${short(q.contactEmail)}`)
  if (p.bio !== q.bio) add("shop-profile", "Bio edited")
  if (p.location !== q.location) add("shop-profile", `Location: ${short(p.location)} → ${short(q.location)}`)
  if (p.currency !== q.currency) add("shop-profile", `Currency: ${p.currency} → ${q.currency}`)
  if (p.logoUrl !== q.logoUrl) add("shop-profile", "Logo changed")

  for (const text of shippingChanges(was.shipping, now.shipping, symbol)) add("shipping", text)

  for (const k of Object.keys(TEMPLATE_NAME) as (keyof typeof TEMPLATE_NAME)[])
    if (was.templates[k] !== now.templates[k]) add("communication", `${TEMPLATE_NAME[k]} message edited`)
  for (const k of Object.keys(NOTIF_NAME) as (keyof typeof NOTIF_NAME)[])
    if (was.notifs[k] !== now.notifs[k]) add("notifications", `${NOTIF_NAME[k]}: turned ${now.notifs[k] ? "on" : "off"}`)

  if (was.legal.facilitatorAck !== now.legal.facilitatorAck)
    add("legal", `Marketplace terms: ${now.legal.facilitatorAck ? "accepted" : "no longer accepted"}`)
  if (was.legal.taxResidency !== now.legal.taxResidency)
    add("legal", `Tax residency: ${was.legal.taxResidency ? countryName(was.legal.taxResidency) : "not set"} → ${now.legal.taxResidency ? countryName(now.legal.taxResidency) : "not set"}`)

  return out
}
