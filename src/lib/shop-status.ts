/*
 * shop-status — whether the shop takes orders, and what buyers are told.
 *
 * "Live" used to mean only "setup complete", a state the seller could not
 * choose. Taking a shop offline is the seller's call — holidays, a fair, an
 * empty warehouse, a move — so it is its own setting, with three states:
 *
 *   open    everything can be bought. Needs the required setup (the
 *           onboarding checklist) to be complete.
 *   paused  products stay visible, buying is off (Etsy's "vacation mode").
 *           Buyers see the seller's message and, if set, the return date.
 *           Orders already placed carry on as normal. The common case: it
 *           costs the shop nothing in visibility.
 *   closed  the shop is hidden from buyers. For a label still preparing, or
 *           stopping.
 *
 * Changes show live while they are made, and belong to the settings page's
 * draft: "Unsaved changes" appears, Discard takes them back, Save keeps them.
 *
 * A module store (useSyncExternalStore) rather than the shop-settings
 * context, because the buyer side — an artist's shop, the product dialog —
 * renders outside the Shop hub where that provider lives. Prototype: one
 * seller, so one status for every shop product.
 */

import * as React from "react"

export type ShopStatus = "open" | "paused" | "closed"

export interface ShopStatusState {
  status: ShopStatus
  /** Shown to buyers while paused. */
  pauseMessage: string
  /** ISO date, optional: "back on …". */
  returnDate?: string
}

interface Store { state: ShopStatusState; listeners: Set<() => void> }
// On globalThis so a hot reload does not split it into two stores.
const G = globalThis as unknown as { __muzaShopStatus?: Store }
const store: Store = (G.__muzaShopStatus ??= {
  state: {
    status: "open",
    pauseMessage: "We're away for a short while. Have a look around — orders open again soon.",
  },
  listeners: new Set(),
})

export const shopStatus = {
  get: () => store.state,
  subscribe(l: () => void) { store.listeners.add(l); return () => { store.listeners.delete(l) } },
  set(patch: Partial<ShopStatusState>) {
    store.state = { ...store.state, ...patch }
    store.listeners.forEach(l => l())
  },
}

export function useShopStatus(): ShopStatusState {
  return React.useSyncExternalStore(shopStatus.subscribe, shopStatus.get, shopStatus.get)
}

/** "Back on 14 Jan", or nothing without a date. */
export function returnLabel(iso?: string): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return `Back on ${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`
}
