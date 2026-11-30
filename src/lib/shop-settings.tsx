"use client"

/*
 * Shared shop-settings store — all of the seller's shop-level state
 * lives here so multiple tabs in the Shop hub can both read it and
 * mutate it. ShopSettingsView writes to it; ShopMyProductsView reads
 * the `isShopLive` flag to gate publishing.
 *
 * State surface kept narrow and serialisable so it can lift into a
 * backend call later without touching consumers.
 */

import * as React from "react"

import { DEFAULT_SHIPPING, type ShippingSettings } from "@/lib/shipping"
import { ORDERS, type OrderStatus } from "@/components/app/orders-view"

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ShopProfile {
  displayName:  string
  location:     string
  contactEmail: string
  bio:          string
  /** Persistent URL or data-URL preview of the shop logo. */
  logoUrl?:     string
  /** ISO 4217 — the currency every price in the shop is set in (product
   *  prices, shipping rates). It was "$" everywhere, written into the
   *  fields themselves, which read oddly for a label in Berlin. */
  currency:     string
}

export interface CommTemplates {
  orderConfirmation:    string
  shippingNotification: string
  deliveryConfirmation: string
  refundIssued:         string
}

export interface NotificationPrefs {
  newOrder:        boolean
  paymentFailed:   boolean
  refundRequested: boolean
  dailyDigest:     boolean
}

export interface LegalState {
  /** Has the seller checked the marketplace-facilitator acknowledgment? */
  facilitatorAck:   boolean
  /** ISO timestamp recorded when they checked it. */
  facilitatorAckAt?: string
  /** ISO 3166-1 alpha-2 country code. */
  taxResidency:    string
}

/** Live derived flags — what gates publishing, what shows in the banner. */
export interface OnboardingChecklist {
  profile:   boolean
  legalAck:  boolean
  residency: boolean
  shipping:  boolean
}

// ─── Defaults ────────────────────────────────────────────────────────────────
//
// The prototype defaults to an *onboarded* seller (so the steady-state
// experience is what most visits look like). Manually flip the legal
// ack off in Settings → Legal to see the banner come back and the
// publish gate engage on the Products tab.

const DEFAULT_PROFILE: ShopProfile = {
  displayName:  "Sun Ra Estate",
  location:     "Birmingham, AL",
  contactEmail: "contact@sunraestate.example",
  bio:          "Stewarding Sun Ra's recorded works since 1993 — vinyl reissues, archival cassettes, and the occasional unreleased session.",
  logoUrl:      undefined,
  currency:     "USD",
}

const DEFAULT_TEMPLATES: CommTemplates = {
  orderConfirmation:
    "Thanks so much for your order — it means a lot. I'll let you know as soon as it ships.",
  shippingNotification:
    "Your order is on its way. The tracking link below will show updates as it moves.",
  deliveryConfirmation:
    "Your order should have arrived. I hope you love it — and thank you for supporting the work.",
  refundIssued:
    "Your refund has been issued and will appear on your original payment method within a few business days.",
}

const DEFAULT_NOTIFS: NotificationPrefs = {
  newOrder:        true,
  paymentFailed:   true,
  refundRequested: true,
  dailyDigest:     false,
}

const DEFAULT_LEGAL: LegalState = {
  facilitatorAck:   true,
  facilitatorAckAt: "2025-12-04T10:00:00.000Z",
  taxResidency:     "US",
}

// ─── Shops this account manages ──────────────────────────────────────────────
//
// One account can be admin of several artists and labels, and so run several
// shops side by side. The Shop head switches between them (`&shop=<id>` in
// the URL); each shop has its own settings — the provider is keyed by shop,
// so switching gives that shop's state, not the last one's. Prototype: the
// orders and products shown are the same mock for every shop.

export interface ManagedShop {
  id:   string
  name: string
  kind: "artist" | "label"
  location: string
  /** A shop that was just created: nothing set up yet, so it is not live and
   *  its Settings tab opens on the setup steps. One of the three is like
   *  this on purpose — the first-run state is otherwise unreachable in a
   *  prototype whose seller is already onboarded. */
  fresh?: boolean
}

export const MANAGED_SHOPS: ManagedShop[] = [
  { id: "sun-ra-estate", name: "Sun Ra Estate",     kind: "label",  location: "Birmingham, AL" },
  { id: "benny-golson",  name: "Benny Golson",      kind: "artist", location: "Philadelphia, PA", fresh: true },
  { id: "blue-note",     name: "Blue Note Records", kind: "label",  location: "New York, NY" },
]

// ─── Context ─────────────────────────────────────────────────────────────────

/**
 * Lightweight "editing a listing" state. When set, the shop hub swaps
 * the entire chrome for the create/edit flow so the seller isn't
 * tempted to switch tabs mid-form (and to make it visually clear
 * they're in a sub-flow, not a tab).
 *
 * `productId` present ⇒ edit mode; absent ⇒ create mode.
 */
export interface EditingState {
  productType: string
  productId?: string
}

interface ShopSettingsValue {
  profile:   ShopProfile
  setProfile:   React.Dispatch<React.SetStateAction<ShopProfile>>
  /** Zones + rates per product category — see lib/shipping. */
  shipping:     ShippingSettings
  setShipping:  React.Dispatch<React.SetStateAction<ShippingSettings>>
  /** The seller has looked at the shipping the shop started with. */
  markShippingReviewed: () => void
  templates: CommTemplates
  setTemplates: React.Dispatch<React.SetStateAction<CommTemplates>>
  notifs:    NotificationPrefs
  setNotifs:    React.Dispatch<React.SetStateAction<NotificationPrefs>>
  legal:     LegalState
  setLegal:     React.Dispatch<React.SetStateAction<LegalState>>

  /** Per-field completion booleans, derived from the state above. */
  checklist: OnboardingChecklist
  /** All required fields complete — gates publishing. */
  isShopLive: boolean

  /** Active create/edit flow. Null when the seller is on the regular
   *  Products / Orders / Settings tabs. */
  editing:        EditingState | null
  startEditing:   (state: EditingState) => void
  stopEditing:    () => void

  /** Live per-order status map. Seeded from ORDERS, mutated as the
   *  seller marks orders shipped / delivered / refunded etc. Both the
   *  Orders tab and the Orders-tab badge read from this so the badge
   *  decrements as soon as a status flips. */
  orderStatuses:  Record<string, OrderStatus>
  setOrderStatus: (id: string, status: OrderStatus) => void
  /** Count of orders currently requiring seller action (status `new`). */
  actionRequiredCount: number
}

const ShopSettingsContext = React.createContext<ShopSettingsValue | null>(null)

export function ShopSettingsProvider({ children, shop = MANAGED_SHOPS[0] }: {
  children: React.ReactNode
  /** Which of the account's shops this is; its name and location seed the
   *  profile. Key the provider by `shop.id` so each shop keeps its own. */
  shop?: ManagedShop
}) {
  const [profile,   setProfile]   = React.useState<ShopProfile>(() => ({
    ...DEFAULT_PROFILE,
    displayName: shop.fresh ? "" : shop.name,
    location: shop.location,
    contactEmail: shop.fresh ? "" : `contact@${shop.id}.example`,
  }))
  // Shipping is the one thing a fresh shop already has: every shop starts
  // with the default zones and rates (lib/shipping).
  const [shipping,  setShipping]  = React.useState<ShippingSettings>(DEFAULT_SHIPPING)
  /* A new shop HAS shipping — the default zones and rates — so "there is a
     zone" cannot be the task: it was ticked before the seller had seen a
     number, and those numbers are ours, not theirs. The task is to review
     them, and it is done when the seller SAYS so ("Mark as done", in the
     task's own row on the setup card) — not by visiting the section, and not
     by changing one number in it, neither of which is a review. */
  const [shippingReviewed, setShippingReviewed] = React.useState(!shop.fresh)
  const markShippingReviewed = React.useCallback(() => setShippingReviewed(true), [])
  const [templates, setTemplates] = React.useState<CommTemplates>(DEFAULT_TEMPLATES)
  const [notifs,    setNotifs]    = React.useState<NotificationPrefs>(DEFAULT_NOTIFS)
  const [legal,     setLegal]     = React.useState<LegalState>(
    () => shop.fresh ? { ...DEFAULT_LEGAL, facilitatorAck: false, facilitatorAckAt: undefined, taxResidency: "" } : DEFAULT_LEGAL,
  )
  const [editing,   setEditing]   = React.useState<EditingState | null>(null)
  const [orderStatuses, setOrderStatuses] = React.useState<Record<string, OrderStatus>>(
    () => Object.fromEntries(ORDERS.map(o => [o.id, o.status])),
  )

  const startEditing  = React.useCallback((s: EditingState) => setEditing(s), [])
  const stopEditing   = React.useCallback(() => setEditing(null), [])
  const setOrderStatus = React.useCallback((id: string, status: OrderStatus) => {
    setOrderStatuses(prev => ({ ...prev, [id]: status }))
  }, [])

  const value = React.useMemo<ShopSettingsValue>(() => {
    const checklist: OnboardingChecklist = {
      // A whole address, not "something in the field": with `length > 0`
      // the task ticked itself on the first character typed.
      profile:   profile.displayName.trim().length > 0 && /^\S+@\S+\.\S{2,}$/.test(profile.contactEmail.trim()),
      legalAck:  legal.facilitatorAck,
      residency: legal.taxResidency.length > 0,
      shipping:  (shipping.zones.length > 0 || shipping.shipsEverywhereElse) && shippingReviewed,
    }
    const isShopLive = Object.values(checklist).every(Boolean)
    const actionRequiredCount = Object.values(orderStatuses).filter(s => s === "new").length
    return {
      profile,   setProfile,
      shipping,  setShipping,
      markShippingReviewed,
      templates, setTemplates,
      notifs,    setNotifs,
      legal,     setLegal,
      checklist,
      isShopLive,
      editing,
      startEditing,
      stopEditing,
      orderStatuses,
      setOrderStatus,
      actionRequiredCount,
    }
  }, [profile, shipping, shippingReviewed, markShippingReviewed, templates, notifs, legal, editing, startEditing, stopEditing, orderStatuses, setOrderStatus])

  return (
    <ShopSettingsContext.Provider value={value}>
      {children}
    </ShopSettingsContext.Provider>
  )
}

export function useShopSettings(): ShopSettingsValue {
  const ctx = React.useContext(ShopSettingsContext)
  if (!ctx) {
    throw new Error("useShopSettings must be used inside <ShopSettingsProvider>")
  }
  return ctx
}
