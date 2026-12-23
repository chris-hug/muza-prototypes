"use client"

/*
 * ShopView — Studio's Shop hub. Internal tabs scope every shop-related
 * concern (products listed, orders received, settings that drive the
 * shop) inside one container, so the Studio sidebar stays focused on
 * top-level workspaces (Pages / Music / Analytics / Shop).
 *
 * Tabs:
 *   - Products   — shop-my-products view (listings management)
 *   - Orders     — orders view (the seller's order queue)
 *   - Settings   — single-scroll settings page (profile, shipping,
 *                  communication, notifications, legal)
 *
 * First-time visit logic: when the shop's onboarding checklist is
 * incomplete AND the URL doesn't pin a specific sub-tab, the default
 * landing tab flips from Products to Settings so the seller is dropped
 * straight onto the onboarding banner. Once they navigate to another
 * tab the URL persists their choice and the auto-route doesn't fire
 * again that session.
 */

import { Badge } from "@/components/ui/badge"

import { Settings } from "lucide-react"
import { useSearchParams } from "react-router"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ShopMyProductsView } from "@/components/app/shop-my-products"
import { OrdersView } from "@/components/app/orders-view"
import { ShopSettingsView } from "@/components/app/shop-settings-view"
import { ShopSettingsProvider, useShopSettings, MANAGED_SHOPS } from "@/lib/shop-settings"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TYPE_LABEL } from "@/components/app/product-type-badge"
import { VinylCreateListing, isRecordKind, type VinylDraft } from "@/components/app/vinyl-create-listing"
import { publishListing } from "@/lib/shop-listings"
import { getArtistProfile } from "@/lib/artist-catalog"
import { slugify } from "@/lib/media-nav"

// Tab order: Orders first — it's the daily-attention surface (new
// payments, shipments to send, refund requests). Products is the
// less-frequent inventory chore. Settings is configured once and
// rarely revisited. Matches Stripe / Shopify / Etsy seller-dashboard
// conventions (action surface leads, config trails).
/* Orders · Products · ⚙ Settings. Settings is a tab again, last and with its
   icon, because an account can run several shops: the switcher in the head
   picks the shop, and all three tabs belong to it — settings included. As a
   separate sub-page behind a button ("← Shop / Shop settings") it read as
   app-level, not as this shop's. */
const TABS = [
  { value: "orders",   label: "Orders"   },
  { value: "products", label: "Products" },
  { value: "settings", label: "Settings" },
] as const

type ShopTab = typeof TABS[number]["value"]

export function ShopView() {
  // Which shop: `&shop=<id>`, so a link opens the right one. Keyed provider —
  // each shop its own settings, orders badge and editing state.
  const [params] = useSearchParams()
  const shop = MANAGED_SHOPS.find(s => s.id === params.get("shop")) ?? MANAGED_SHOPS[0]
  return (
    <ShopSettingsProvider key={shop.id} shop={shop}>
      <ShopChrome />
    </ShopSettingsProvider>
  )
}

/* The account's shops, when it runs more than one: an artist and two labels,
   say. Sits in the Shop head beside "Shop settings" — settings, orders and
   products all belong to the shop chosen here. */
function ShopSwitcher() {
  const [params, setParams] = useSearchParams()
  if (MANAGED_SHOPS.length < 2) return null
  const current = MANAGED_SHOPS.find(s => s.id === params.get("shop")) ?? MANAGED_SHOPS[0]
  return (
    <Select
      value={current.id}
      onValueChange={v => v && setParams(prev => {
        const next = new URLSearchParams(prev)
        next.set("shop", String(v))
        return next
      }, { replace: true })}
    >
      <SelectTrigger size="default" variant="secondary" aria-label="Shop">
        <SelectValue>{(v: string) => MANAGED_SHOPS.find(s => s.id === v)?.name ?? v}</SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        {MANAGED_SHOPS.map(s => (
          <SelectItem key={s.id} value={s.id} description={s.kind === "artist" ? "Artist" : "Label"}>
            {s.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// ─── Inner chrome — needs the settings context to swap layouts ──────────────
//
// When the seller is in the create/edit flow (`editing !== null`), the
// tab bar is hidden entirely. The seller can't switch tabs mid-form
// since (a) it's weird UX and (b) the half-filled form has no defined
// behaviour on tab change. The form's own back / Save draft / Publish
// affordances are the only ways out.

function ShopChrome() {
  const { editing, stopEditing } = useShopSettings()

  if (editing) return <EditingChrome onClose={stopEditing} />
  return <TabsChrome />
}

// ─── Create/edit flow ────────────────────────────────────────────────────────

function EditingChrome({ onClose }: { onClose: () => void }) {
  const { editing } = useShopSettings()
  const [, setParams] = useSearchParams()
  if (!editing) return null

  // Stubbed handlers — wire to real persistence later. The form
  // always exits via the same handler so we don't drift behaviours.
  const handleSave    = (_d: VinylDraft) => onClose()
  // Publishing puts the product on the buyer side and takes the seller
  // there, to the artist's Shop tab, where it is first. The account in the
  // prototype ("Chris Test") has no artist page of its own, so a main artist
  // without one lists on the default artist page, Sun Ra's.
  const handlePublish = (d: VinylDraft) => {
    const slug = slugify(d.artist ?? "")
    const profile = getArtistProfile(slug)
    const images = (d.images ?? []).map(i => ({ src: i.src, crop: i.crop }))
    const amount = Number(d.price ?? "")
    publishListing({
      id:          d.id ?? `listing-${Date.now()}`,
      title:       d.title.trim() || `Untitled ${TYPE_LABEL[d.kind]}`,
      artist:      profile.name,
      artistImage: profile.cover,
      kind:        d.kind,
      images:      images.length ? images : [{ src: "https://picsum.photos/seed/new-listing/1200/900" }],
      price:       Number.isFinite(amount) && amount > 0 ? amount : 1,
      priceMode:   d.nameYourPrice ? "min" : "fixed",
      linkedSong:  d.linkedSong,
      release:     d.linkedSong?.album,
      ...d.details,
    })
    onClose()
    setParams(prev => {
      const next = new URLSearchParams(prev)
      next.set("page", "Artist")
      next.set("artist", slugify(profile.name))
      next.set("artist-tab", "products")
      next.delete("shop-tab")
      // Sold as another of the account's shops: that is the one to come back to.
      if (d.sellerId) next.set("shop", d.sellerId)
      return next
    })
  }

  if (isRecordKind(editing.productType)) {
    return (
      <VinylCreateListing
        kind={editing.productType}
        mode={editing.productId ? "edit" : "create"}
        initial={editing.productId ? {
          id:      editing.productId,
          kind:    editing.productType,
          title:   "",
          type:    "Album",
          year:    "",
          variant: "",
        } : undefined}
        onCancel={onClose}
        onSave={handleSave}
        onPublish={handlePublish}
      />
    )
  }

  // Unknown product type — bail safely.
  return null
}

// ─── Normal Products/Orders/Settings tabs ────────────────────────────────────

function TabsChrome() {
  // Sub-tab persisted in the URL as `?page=Shop&shop-tab=settings` so
  // help articles and onboarding emails can deep-link straight into a
  // section (e.g. legal acknowledgment). If the URL doesn't pin a tab,
  // we fall back to a context-sensitive default: Settings when the
  // shop isn't live yet (drop the seller onto the onboarding banner),
  // Orders in steady state (the daily-attention surface).
  const { isShopLive, actionRequiredCount, settingsDirty } = useShopSettings()
  const [params, setParams] = useSearchParams()
  const raw = params.get("shop-tab")
  const explicit = TABS.some(t => t.value === raw)
  const defaultTab: ShopTab = isShopLive ? "orders" : "settings"
  const active: ShopTab = (explicit ? raw : defaultTab) as ShopTab

  // Action-required count comes from the shared store, so flipping an
  // order's status inside the Orders tab (or anywhere else) decrements
  // the badge live.
  const actionRequired = actionRequiredCount

  const setActive = (v: ShopTab) => {
    setParams(prev => {
      const next = new URLSearchParams(prev)
      // Always write the chosen tab to the URL when the user clicks one
      // — keeps the seller's navigation choice from being overridden
      // by the auto-route logic above on subsequent renders.
      next.set("shop-tab", v)
      return next
    }, { replace: true })
  }

  return (
    <Tabs value={active} onValueChange={(v) => setActive(v as ShopTab)} className="flex flex-col h-full gap-0 [--shop-tabs-h:65px]">

      {/* ── Page head + tabs ─────────────────────────────────────
           The same block as Pages / the other Studio areas (StudioView in
           home.tsx): `px-page pt-4 sm:pt-8`, the title, 20px, the tab strip
           with the border at its foot. The shop's status lives in its
           Settings tab.

           The TAB STRIP is sticky; the title row scrolls away. Settings is
           six sections long and Orders a long table, and the way to the
           other tab should not be a scroll back up. `top` 0 lands right under
           the app's top bar: the scroll area's `pt-[54px]` clears that bar,
           and sticky offsets count from its padding edge. In Studio that bar
           slides away on a scroll down, and `--topbar-shift` (-54px then,
           set by the shell) takes the strip up with it, on the same curve. `py-3` is the air
           around the row once stuck; the top 12px is taken from the title's
           margin (`mb-2`), so at rest the title still sits 20px above the
           tabs. `--shop-tabs-h` is the strip's height (12 + the 40px switcher, which outsizes the 38px pills, + 12
           + 1px border), so what sticks inside a tab (the
           settings' save bar and section nav) sits below it.

           PILL tabs and a SECONDARY Select, not the underline strip and an
           outlined field: one family of filled pills in one row. The outlined
           switcher beside underlined tabs read as a form field that had
           wandered into the navigation.

           The SHOP SWITCHER is in the strip, on the right, so it sticks too:
           with several shops, which one you are editing must stay in view
           while you scroll its orders or settings. */}
      <div className="hidden shrink-0 px-page pt-8 sm:block">
        <h1 className="mb-2 text-2xlarge font-medium tracking-tight text-balance">Shop</h1>
      </div>
      {/* Phone: the strip has room for three tabs and no more, and the
          switcher pushed Settings out of sight. It gets a row of its own above
          the strip there, scrolling away with the page (the phone header
          already names the area). */}
      <div className="shrink-0 px-page pt-4 sm:hidden empty:hidden">
        <ShopSwitcher />
      </div>
      <div className="sticky top-(--topbar-shift,0px) z-30 flex shrink-0 items-center justify-between gap-4 border-b border-border bg-background px-page py-3 transition-[top] duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none">
        <TabsList variant="pill" className="min-w-0">
          {TABS.map(t => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.value === "settings" && <Settings />}
              {t.label}
              {/* Unsaved settings show on the tab, with the system's "needs
                   you" dot: the draft outlives the tab (leave Settings with a
                   change open, and it is still open), and the save bar that
                   would say so lives inside it. */}
              {t.value === "settings" && settingsDirty && (
                <span className="size-1.5 shrink-0 rounded-full bg-warning" role="img" aria-label="Unsaved changes" />
              )}
              {/* Action-required count on Orders: the count a Chip carries
                   (`variant="count"`), since a pill tab is a chip that
                   switches. It was the inverse black pill with a hand-made
                   1px nudge, heavy against the pill's quiet fill. */}
              {t.value === "orders" && actionRequired > 0 && (
                <Badge
                  variant="count"
                  shape="pill"
                  aria-label={`${actionRequired} ${actionRequired === 1 ? "new order" : "new orders"}`}
                >
                  {actionRequired > 99 ? "99+" : actionRequired}
                </Badge>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="hidden shrink-0 sm:block">
          <ShopSwitcher />
        </div>
      </div>

      {/* ── Tab content ─────────────────────────────────────────── */}
      <TabsContent value="products" className="flex-1 overflow-hidden">
        <ShopMyProductsView />
      </TabsContent>
      <TabsContent value="orders" className="flex-1 overflow-hidden">
        <OrdersView />
      </TabsContent>
      {/* `overflow-clip`, not `overflow-hidden`: hidden makes this a scroll
          container that never scrolls (it is as tall as its content), and a
          sticky child sticks to it instead of the screen — the settings'
          "Unsaved changes" bar would not stick. `clip` crops the same
          without creating one. */}
      <TabsContent value="settings" className="flex-1 overflow-clip flex flex-col">
        <ShopSettingsView />
      </TabsContent>
    </Tabs>
  )
}

