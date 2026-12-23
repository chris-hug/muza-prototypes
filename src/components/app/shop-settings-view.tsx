"use client"

/*
 * ShopSettingsView — single-scroll settings page hosted inside the Shop
 * tab on Studio. Replaces the old `shop-settings-sheet.tsx` drawer once
 * the surface area grew past 3-4 fields.
 *
 * Sections (in scroll order):
 *   1. Shop profile          — display name, location, contact, bio, logo
 *   2. Shipping              — zone editor (ported from the sheet)
 *   3. Communication         — per-email-type personal-message templates
 *   4. Notifications         — when Muza pings the seller about orders
 *   5. Legal                 — marketplace-facilitator ack + tax residency
 *
 * Until the required setup is done, the status box at the top is the
 * SetupPanel: progress, and the steps still open as links to their fields;
 * the section nav marks which sections hold a step. Once all pass, the same
 * box is the Open / Paused / Closed status.
 */

import { useEffect, useMemo, useRef, useState } from "react"
import {
  CheckCircle2, Circle, Info, X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Alert, AlertTitle, AlertDescription, AlertAction } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Combobox, ComboboxTrigger, ComboboxContent, ComboboxItem,
} from "@/components/ui/combobox"
import { CheckboxField } from "@/components/ui/checkbox"
import { useToast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import { DatePicker } from "@/components/ui/date-picker"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { CURRENCIES } from "@/lib/cart"
import { useShopStatus, shopStatus, returnLabel, type ShopStatus } from "@/lib/shop-status"
import { ShippingSettingsEditor } from "@/components/app/shipping-zone-editor"
import { describeChanges, type SettingsSection } from "@/components/app/shop-settings-changes"
import { COUNTRY_CODES, countryName } from "@/lib/countries"
import {
  useShopSettings,
  type ShopProfile, type CommTemplates, type NotificationPrefs, type LegalState,
  type OnboardingChecklist,
} from "@/lib/shop-settings"

/** What a finished setup task is called in its toast. */
const TASK_DONE: Record<keyof OnboardingChecklist, string> = {
  profile:   "Shop details added",
  shipping:  "Shipping rates confirmed",
  legalAck:  "Marketplace terms accepted",
  residency: "Tax residency set",
}

// ─── Component ───────────────────────────────────────────────────────────────

export function ShopSettingsView() {
  const { add: toast } = useToast()
  const {
    profile,   setProfile,
    shipping,  setShipping, markShippingReviewed,
    templates, setTemplates,
    notifs,    setNotifs,
    legal,     setLegal,
    checklist, isShopLive,
    settingsDirty, savedSettings, saveSettings, discardSettings,
    shippingNotice, dismissShippingNotice,
  } = useShopSettings()

  const completedCount = Object.values(checklist).filter(Boolean).length
  const allComplete    = isShopLive

  /* Save only when there is something to save. The page used to end in a
     Discard / Save pair that was always there, at the bottom of six long
     sections, with or without a change. Now a snapshot of the settings as
     last saved is the baseline: equal, no bar; different, a bar sticky to the
     bottom of the screen with the state, Discard (back to the snapshot) and
     Save (the snapshot moves). The shop status, its message and return date
     are part of it too: they show live while you set them, and Discard takes
     them back like any other field. (They used to apply at once with no bar,
     so a change there had no Save and no way back.) The snapshot itself is
     the provider's, so the bar also answers for changes made elsewhere. */
  /* A task that gets done says so. Most are finished far down the page —
     the terms in Legal, the rates in Shipping — with the task card out of
     sight, so the tick happened where nobody was looking. A toast names what
     was done and how far along the shop is; the last one says it is live.
     Held for 0.8s, because "name and a valid email" becomes true in the
     middle of typing and a toast should not interrupt a keystroke. */
  const prevChecklist = useRef(checklist)
  const doneTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    const before = prevChecklist.current
    const done = (Object.keys(checklist) as (keyof OnboardingChecklist)[]).filter(k => checklist[k] && !before[k])
    prevChecklist.current = checklist
    if (!done.length) return
    // Not cleared by the next render: the keystrokes that follow a tick must
    // not cancel its toast. Only a newer tick replaces it.
    if (doneTimer.current) clearTimeout(doneTimer.current)
    const last = done[done.length - 1]
    doneTimer.current = setTimeout(() => {
      const now = prevChecklist.current
      if (!now[last]) return                      // undone again meanwhile
      const n = Object.values(now).filter(Boolean).length
      toast({
        type: "success",
        title: n === 4 ? "Your shop is live" : TASK_DONE[last],
        description: n === 4 ? "Buyers can see it and order." : `${n} of 4 tasks done`,
      } as never)
    }, 800)
  }, [checklist, toast])
  useEffect(() => () => { if (doneTimer.current) clearTimeout(doneTimer.current) }, [])

  // The draft and its saved baseline live in the provider (lib/shop-settings):
  // a change made outside this page, or before it was opened, is unsaved too.
  const status = useShopStatus()
  const dirty = settingsDirty
  /* WHAT changed, in words — one line per change ("Vinyl to Europe: $12 →
     $3"), from `describeChanges`. The save bar shows them, and each section
     lists its own under its title. A "Changed" badge on the section title
     stood here for a day: it pointed at a whole section and left the seller
     to find the one number ("must be more specific"). */
  const changes = useMemo(
    () => describeChanges(savedSettings, { profile, shipping, templates, notifs, legal, status },
      CURRENCIES[profile.currency]?.symbol ?? "US$"),
    [savedSettings, profile, shipping, templates, notifs, legal, status],
  )
  const changesIn = (section: SettingsSection) => changes.filter(c => c.section === section).map(c => c.text)
  const discard = discardSettings
  const save = () => {
    saveSettings()
    toast({ type: "success", title: "Shop settings saved" } as never)
  }

  return (
    /* No `overflow-auto`: the app's <main> is the scroller. This div never
       scrolled, but as an overflow box it captured the sticky save bar. */
    <div className="@container flex-1">
      {/* The form is capped at 720px: fields wider than that are hard to
          scan, and the page is a form, not a table like Orders, so the extra
          width carries nothing. That column and the section nav beside it
          are centred as one block in the space under the tabs. (It sat on
          the left gutter for a while, to line up with the title; at desktop
          widths that left a strip of empty page on the right as wide as the
          form.) The nav shows when THIS view is 768px wide (`@3xl`, a
          container query), not at a viewport breakpoint: the app sidebar
          takes 52 or 208px, so `lg` hid the nav in a 1000px window with
          room to spare. Narrower than that the form needs the width, and a
          phone scrolls six sections fast enough without it. */}
      <div className="mx-auto grid max-w-[calc(720px+2.5rem+11rem+2*var(--page-px))] grid-cols-1 gap-10 px-page py-8 @3xl:grid-cols-[minmax(0,720px)_11rem]">
      <div className="flex min-w-0 flex-col gap-10">

        {/* The save bar, at the TOP: 12px under the Shop's sticky tab strip
            (`--shop-tabs-h`, set in shop-view), which itself sticks under the
            app's 54px top bar — the scroll area's own `pt-[54px]` clears that
            bar, and sticky offsets count from that padding edge. At the
            bottom it floated mid-page — the scroll area keeps 128px free for
            the player, so "bottom" was 144px up, over the content — and it
            competed with the player there. Top is also where Shopify puts its
            save bar. Only with something to save. */}
        {dirty && (
          <div
            role="status"
            className="sticky top-[calc(var(--shop-tabs-h,0px)+var(--topbar-shift,0px)+0.75rem)] z-20 flex items-center gap-2.5 rounded-full border border-border bg-background py-1.5 pl-4 pr-1.5 shadow-lg transition-[top] duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none"
          >
            <span className="size-1.5 shrink-0 rounded-full bg-warning" aria-hidden="true" />
            {/* One change: say it. Several: the count, and the first ones,
                cut off by the bar's width — the full list is under each
                section's title. */}
            <span className="min-w-0 truncate text-xsmall text-foreground">
              {changes.length === 1 ? "Unsaved: " : `${changes.length} unsaved changes: `}
              <span className="text-muted-foreground">{changes.map(c => c.text).join(" · ")}</span>
            </span>
            {/* `sm` buttons, argued: the bar floats over the form for as long
                as there is a change, so it should cost as little of the page
                as it can — 46px tall instead of the 66 it was with the lg
                pair, which read as a second header. It is a bar's control
                size, not a form's; the 44px touch target is the Button's own. */}
            <span className="ml-auto flex items-center gap-1.5">
              <Button size="sm" variant="ghost" onClick={discard}>Discard</Button>
              <Button size="sm" onClick={save}>Save changes</Button>
            </span>
          </div>
        )}

        <div id="shop-status" className="scroll-mt-[calc(var(--shop-tabs-h,0px)+6rem)]">
          {allComplete ? (
            <ShopStatusPanel />
          ) : (
            <SetupPanel checklist={checklist} completedCount={completedCount} onShippingDone={markShippingReviewed} />
          )}
        </div>

        <SectionShell id="shop-profile" title="Shop profile" changes={changesIn("shop-profile")}
          description="How buyers see your shop. Display name and contact email are required to go live.">
          <ProfileSection profile={profile} onChange={setProfile} />
        </SectionShell>

        <SectionShell id="shipping" title="Shipping" changes={changesIn("shipping")}
          description="Your own zones, and what each product type costs to ship there. A new product uses the rates for its type.">
          {/* A rate taken over from a listing is saved at once, so no bar
              and no dot announce it here. This is its trace: what changed and
              where from, until it is dismissed. An Alert, the system's own
              notice — not a warning, nothing is wrong. */}
          {shippingNotice && (
            <Alert>
              <Info />
              <AlertTitle>Updated from {shippingNotice.source}</AlertTitle>
              <AlertDescription>
                {shippingNotice.changes.length ? `${shippingNotice.changes.join(" · ")}.` : "Shipping rates changed."} Already saved.
              </AlertDescription>
              <AlertAction>
                <Button variant="ghost" size="icon-sm" aria-label="Dismiss" onClick={dismissShippingNotice}>
                  <X />
                </Button>
              </AlertAction>
            </Alert>
          )}
          <ShippingSettingsEditor
            value={shipping}
            onChange={setShipping}
            currencySymbol={CURRENCIES[profile.currency]?.symbol ?? "US$"}
            saved={savedSettings.shipping}
            recent={shippingNotice}
            onRecentSeen={dismissShippingNotice}
          />
        </SectionShell>

        <SectionShell id="communication" title="Communication" changes={changesIn("communication")}
          description="Your personal message appears at the top of every email Muza sends to your buyers. The receipt, shipping address, and tracking info render automatically underneath.">
          <CommunicationSection templates={templates} onChange={setTemplates} />
        </SectionShell>

        <SectionShell id="notifications" title="Notifications" changes={changesIn("notifications")}
          description="Choose which events ping you. Email and in-app pings fire together — split routing is on the roadmap.">
          <NotificationsSection prefs={notifs} onChange={setNotifs} />
        </SectionShell>

        <SectionShell id="legal" title="Legal" changes={changesIn("legal")}
          description="Muza is the merchant of record for sales through Muza. Your responsibility is income tax in your jurisdiction.">
          <LegalSection legal={legal} onChange={setLegal} />
        </SectionShell>
      </div>

      <SectionNav
        sections={[
          { id: "shop-status",   label: allComplete ? "Status" : "Setup" },
          // `done` only while the shop is not live: then the nav doubles as
          // the setup checklist, marking the sections that hold a step.
          { id: "shop-profile",  label: "Shop profile", done: allComplete ? undefined : checklist.profile },
          { id: "shipping",      label: "Shipping",     done: allComplete ? undefined : checklist.shipping },
          { id: "communication", label: "Communication" },
          { id: "notifications", label: "Notifications" },
          { id: "legal",         label: "Legal",        done: allComplete ? undefined : checklist.legalAck && checklist.residency },
        ]}
      />
      </div>
    </div>
  )
}

// ─── Section nav ─────────────────────────────────────────────────────────────
//
// "On this page", sticky beside the form once the view is 768px wide. Six sections, the
// last ones several screens down: the nav says where you are and jumps.
//
// The active entry is the LAST section whose top has passed a reading line
// just under the top bar, read from rects on scroll — the same method as the
// design-system page's sidebar, for the same reason: Shipping is taller than
// any band an IntersectionObserver could watch, so an observer could only say
// which section entered first, not which one is being read. At the very
// bottom the last section wins, since Legal is too short to ever reach the
// line. Listening in the capture phase on `window` catches the scroll of
// <main>, the element that actually scrolls, without reaching for it.

function SectionNav({ sections }: { sections: { id: string; label: string; done?: boolean }[] }) {
  const [active, setActive] = useState(sections[0]?.id)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const recalc = () => {
      // The nearest ancestor that actually scrolls. Not `closest("main")`:
      // <main> is a fixed-height frame whose inner div scrolls, so <main>
      // always counted as "scrolled to the bottom" and Legal lit up on load.
      let scroller: Element | null = navRef.current?.parentElement ?? null
      while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) {
        scroller = scroller.parentElement
      }
      scroller ??= document.scrollingElement
      if (!scroller) return
      if (scroller.scrollHeight > scroller.clientHeight
          && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) {
        setActive(sections[sections.length - 1].id)
        return
      }
      const line = scroller.getBoundingClientRect().top + 180
      let current = sections[0].id
      for (const s of sections) {
        const top = document.getElementById(s.id)?.getBoundingClientRect().top
        if (top != null && top <= line) current = s.id
      }
      setActive(current)
    }
    recalc()
    window.addEventListener("scroll", recalc, true)
    window.addEventListener("resize", recalc)
    return () => {
      window.removeEventListener("scroll", recalc, true)
      window.removeEventListener("resize", recalc)
    }
  }, [sections.map(s => s.id).join()])

  return (
    <nav ref={navRef} aria-label="Settings sections" className="hidden @3xl:block">
      <div className="sticky top-[calc(var(--shop-tabs-h,0px)+var(--topbar-shift,0px)+2rem)] flex flex-col gap-3 transition-[top] duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none">
        <p className="text-xsmall text-muted-foreground">On this page</p>
        <ul className="flex flex-col border-l border-border">
          {sections.map(s => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                aria-current={active === s.id ? "location" : undefined}
                onClick={e => {
                  e.preventDefault()
                  document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth", block: "start" })
                }}
                className={cn(
                  // The active mark is a 2px bar laid over the rail's 1px
                  // line (`-ml-px`), not a second border beside it.
                  "-ml-px block border-l-2 py-1.5 pl-4 text-small outline-none state-fade-quick",
                  "focus-visible:text-foreground focus-visible:underline",
                  active === s.id
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  {s.label}
                  {/* "Still needs you" is the system's warning dot — the 6px
                      `bg-warning` mark LocalBadge uses for an entry that
                      needs action. An empty circle stood here first: it
                      reads as an unticked radio, a control, not a state. In
                      a 16px box so it lines up with the tick of a done one. */}
                  {s.done === true && <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="done" />}
                  {s.done === false && (
                    <span className="flex size-4 shrink-0 items-center justify-center" role="img" aria-label="to do">
                      <span className="size-1.5 rounded-full bg-warning" />
                    </span>
                  )}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}

// ─── Onboarding banner ───────────────────────────────────────────────────────

// ─── Shop status ─────────────────────────────────────────────────────────────
//
// Open · Paused · Closed, the seller's own switch (lib/shop-status). Shown
// once the required setup is complete — before that the onboarding checklist
// stands here, because a shop that cannot take orders cannot be "open".

const STATUS_COPY: Record<ShopStatus, { label: string; title: string; detail: string; caption: string; dot: string }> = {
  open: {
    label: "Open", title: "Your shop is open.", dot: "bg-success",
    detail: "Buyers can order everything you have published.",
    caption: "Everything you have published can be bought.",
  },
  paused: {
    label: "Paused", title: "Your shop is paused.", dot: "bg-warning",
    detail: "Products stay visible; buying is off. Orders already placed carry on.",
    caption: "Products stay visible, buying is off. Buyers see your message and return date. Open orders carry on.",
  },
  closed: {
    label: "Closed", title: "Your shop is closed.", dot: "bg-muted-foreground",
    detail: "Your shop is hidden from buyers.",
    caption: "Your shop is hidden from buyers: no Shop tab, no products.",
  },
}

function ShopStatusPanel() {
  const { status, pauseMessage, returnDate } = useShopStatus()
  const copy = STATUS_COPY[status]
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-background px-5 py-4">
      <div className="flex flex-wrap items-start gap-3">
        {/* Top-aligned with the title line, not centred on the two lines. */}
        <span className={cn("mt-2 size-2 shrink-0 rounded-full", copy.dot)} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-small text-foreground">{copy.title}</p>
          <p className="text-xsmall text-muted-foreground">{copy.detail}</p>
        </div>
        {/* A dropdown, not a segmented control: each state needs a line of
            what it does to buyers, and three captions do not fit a toggle. The
            field shows the dot and the name; the open menu explains. */}
        <Select value={status} onValueChange={v => v && shopStatus.set({ status: v as ShopStatus })}>
          <SelectTrigger size="default" className="self-center" aria-label="Shop status">
            <SelectValue>
              {(v: ShopStatus) => (
                <span className="flex items-center gap-2">
                  <span className={cn("size-2 rounded-full", STATUS_COPY[v].dot)} aria-hidden="true" />
                  {STATUS_COPY[v].label}
                </span>
              )}
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="w-80" align="end">
            {(["open", "paused", "closed"] as const).map(v => (
              <SelectItem key={v} value={v} description={STATUS_COPY[v].caption}>
                <span className={cn("size-2 shrink-0 rounded-full", STATUS_COPY[v].dot)} aria-hidden="true" />
                {STATUS_COPY[v].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {status === "paused" && (
        <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-[1fr_12rem]">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pause-message">Message to buyers</Label>
            <Textarea
              id="pause-message"
              rows={2}
              value={pauseMessage}
              onChange={e => shopStatus.set({ pauseMessage: e.target.value })}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pause-return">Back on (optional)</Label>
            <DatePicker
              id="pause-return"
              value={returnDate ? new Date(returnDate) : undefined}
              onChange={d => shopStatus.set({ returnDate: d ? d.toISOString() : undefined })}
              placeholder="No date"
              className="w-full"
            />
            {returnDate && (
              <p className="text-2xsmall text-muted-foreground">Buyers see "{returnLabel(returnDate)}".</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* Before the shop can go live: the tasks, in the place the status will take.

   TASKS, so each one reads as a thing to do: a mark that gets ticked, what
   to do, one line of why, and a button that names the action and takes you
   to the field. A done task stays, ticked and struck through — the list is
   also how far you are. They are independent and can be done in any order,
   which is why this is not the Stepper (fixed order, unreached steps locked).

   In the page's ordinary outlined card; the tasks themselves stand on one
   tinted block inside it.

   How it got here: a separate "Welcome to Muza" card with its own checklist;
   then the open steps as `Button variant="link"` — four lines of bold primary
   blue; then `NavRow`s (mark · label · section name · chevron), which were
   calm but read as navigation, a table of contents with circles in front
   ("it has to feel more like tasks"). A task needs its own verb.

   When the last one is done this card gives way to the Open / Paused /
   Closed status. */
const SETUP_STEPS: {
  key: keyof OnboardingChecklist; label: string; why: string; action: string; target: string
}[] = [
  { key: "profile",   label: "Add a display name and contact email", why: "The name buyers see, and where we reach you.",     action: "Add details",    target: "shop-profile" },
  // Not "create a zone": every shop starts with the EU, the United States
  // and rates. What is left for the seller is to check OUR numbers.
  { key: "shipping",  label: "Review your shipping rates",           why: "The EU and the United States are set up. Check the prices, then mark this done.", action: "Review rates", target: "shipping" },
  { key: "legalAck",  label: "Accept the marketplace terms",         why: "Muza is the merchant of record for your sales.",    action: "Review terms",   target: "legal" },
  { key: "residency", label: "Set your tax residency",               why: "The country you pay income tax in.",                action: "Choose country", target: "legal" },
]

function SetupPanel({
  checklist, completedCount, onShippingDone,
}: {
  checklist: OnboardingChecklist
  completedCount: number
  /** The seller says the shipping rates are fine. */
  onShippingDone: () => void
}) {
  /* The review task is the one a fact cannot tick: the rates are there from
     the start, so only the seller can say they have been looked at. Its
     button does that in two steps, in this row: "Review rates" goes to the
     Shipping section; once it has, the same button reads "Mark as done". A
     confirm button at the foot of the Shipping section was tried and was in
     the way there ("the button down by the rates is annoying") — the task
     is ticked where the tasks are. */
  const [shippingVisited, setShippingVisited] = useState(false)
  const jump = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })

  return (
    <div className="flex flex-col gap-4 overflow-hidden rounded-xl border border-border bg-background px-8 py-6">
      {/* The title is the sections' own (`h2`, `text-base font-medium`, the
          same 32px gutter), so this card heads the column like the ones
          below it. It was the Progress's label first — `text-small`, a step
          smaller than every other title on the page, and 12px further left.
          The bar keeps its name for a screen reader through `aria-label`. */}
      <header className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-medium text-foreground">Get your shop live</h2>
        <span className="shrink-0 text-xsmall text-muted-foreground tabular-nums">
          {completedCount} of {SETUP_STEPS.length} tasks done
        </span>
      </header>
      <Progress value={(completedCount / SETUP_STEPS.length) * 100} aria-label="Shop setup" />
      <p className="text-xsmall text-muted-foreground">
        Buyers cannot see your shop until all four are done. You can draft products meanwhile.
      </p>
      {/* The card is the page's ordinary one — white, outlined, the chrome
          of the status it turns into and of every section below. What sets
          the tasks apart is ONE tinted band in it (`bg-muted`): no border of
          its own, no rules between the rows. Two versions were wrong in opposite
          directions: the whole card tinted, which made it a different kind
          of thing from everything else on the page; and a white bordered
          list with dividers on that tint — card, card in the card, lines in
          that ("too many layers and cards and lines"). */}
      {/* Full bleed: the tint runs to the card's left, right and bottom edges
          (`-mx-8 -mb-6`, the card's own padding; the card clips it to its
          corners), so it is the card's lower half, not a box floating in it.
          The rows keep the card's 32px gutter, in line with the title. */}
      <ul className="-mx-8 -mb-6 flex flex-col gap-4 bg-muted px-8 py-6">
        {SETUP_STEPS.map(s => {
          const done = checklist[s.key]
          return (
            // Circle, name and button share ONE axis: the first line. Centred on
            // the row, the explanation pulled circle and button below the name.
            // Each side sits in a box one line of the name high. The 2px on the
            // circle is optical: it aims at the middle of the lowercase letters,
            // which make up the line, not at the capitals (there it looked high).
            <li key={s.key} className="flex items-start gap-3">
              <span className="flex h-[1lh] shrink-0 translate-y-0.5 items-center text-small">
                {done
                  ? <CheckCircle2 className="size-5 text-success" aria-label="Done" />
                  : <Circle className="size-5 text-muted-foreground" aria-label="To do" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn("text-small", done ? "text-muted-foreground line-through" : "text-foreground")}>
                  {s.label}
                </p>
                {!done && <p className="text-xsmall text-muted-foreground">{s.why}</p>}
              </div>
              {/* `sm`: a row action in a list, like Edit on a zone — not the
                  form's own lg action. */}
              <span className="flex h-[1lh] shrink-0 translate-y-px items-center text-small">
              {done
                ? <span className="text-xsmall text-muted-foreground">Done</span>
                : (
                  s.key === "shipping" && shippingVisited ? (
                    <Button variant="outline" size="sm" onClick={onShippingDone}>Mark as done</Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => { jump(s.target); if (s.key === "shipping") setShippingVisited(true) }}
                    >
                      {s.action}
                    </Button>
                  )
                )}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// ─── Section shell ───────────────────────────────────────────────────────────
//
// A FLAT section: a rule above, a plain h2, an optional description, the
// content. No card. Each section used to be a bordered box (the chrome of
// the create-listing flow), and inside the boxes sat more boxes — the zone
// list, the rates list — so the page was frames in
// frames from top to bottom ("too many boxes in the settings area"). The
// frames that are left hold something: the status / setup card at the top,
// and the lists. A section is a heading, and a heading needs a line, not a
// box.

function SectionShell({
  id, title, description, changes, children,
}: {
  id:           string
  /** This section's unsaved changes, in words: listed under the title. */
  changes?:     string[]
  title:        string
  description?: string
  children:     React.ReactNode
}) {
  return (
    <section
      id={id}
      // No rule above the FIRST section: it follows the status card, whose
      // own bottom edge is already a line, and the two read as a double one.
      className="scroll-mt-[calc(var(--shop-tabs-h,0px)+5rem)] flex flex-col gap-6 border-t border-border pt-8 first-of-type:border-t-0 first-of-type:pt-0"
    >
      <header className="flex flex-col gap-1">
        <h2 className="text-base font-medium text-foreground">{title}</h2>
        {description && (
          <p className="text-xsmall text-muted-foreground max-w-prose">{description}</p>
        )}
      </header>
      {/* Unsaved changes of THIS section, each as a line with the system's
          "needs you" dot. Under the header and above the content, so the
          section opens on what is different in it. */}
      {changes && changes.length > 0 && (
        <ul className="flex flex-col gap-1" aria-label="Unsaved changes in this section">
          {changes.map(c => (
            <li key={c} className="flex items-baseline gap-2 text-xsmall text-foreground">
              <span className="size-1.5 shrink-0 -translate-y-px rounded-full bg-warning" aria-hidden="true" />
              {c}
            </li>
          ))}
        </ul>
      )}
      {children}
    </section>
  )
}

// ─── Shop profile section ────────────────────────────────────────────────────

function ProfileSection({ profile, onChange }: {
  profile:  ShopProfile
  onChange: (next: ShopProfile) => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const update = <K extends keyof ShopProfile>(key: K, value: ShopProfile[K]) =>
    onChange({ ...profile, [key]: value })

  return (
    <div className="flex flex-col gap-5">

      {/* Logo + uploader */}
      <div className="flex items-center gap-4">
        <Avatar className="size-16 shrink-0">
          {profile.logoUrl && <AvatarImage src={profile.logoUrl} alt="Shop logo" />}
          <AvatarFallback className="text-base font-medium">
            {profile.displayName.slice(0, 2).toUpperCase() || "?"}
          </AvatarFallback>
        </Avatar>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              Upload logo
            </Button>
            {profile.logoUrl && (
              <Button variant="ghost" size="sm" onClick={() => update("logoUrl", undefined)}>
                Remove
              </Button>
            )}
          </div>
          <p className="text-2xsmall text-muted-foreground">PNG or JPG, square aspect, ≥ 256×256.</p>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) update("logoUrl", URL.createObjectURL(f))
          }}
        />
      </div>

      {/* Display name alone, full width: it is the shop's name, the one
          field buyers see everywhere. Location and currency share the next
          row — both are short, and both are about where the shop is. */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="profile-name">Display name</Label>
        <Input
          id="profile-name"
          value={profile.displayName}
          onChange={(e) => update("displayName", e.target.value)}
          placeholder="Your shop name"
        />
      </div>

      {/* Order: who you are (name, contact, bio), then where and in what
          currency you sell. */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="profile-email">Contact email</Label>
        <Input
          id="profile-email"
          type="email"
          value={profile.contactEmail}
          onChange={(e) => update("contactEmail", e.target.value)}
          placeholder="contact@yourshop.com"
          hint="Private. We email you here about new orders and buyer messages."
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="profile-bio">Bio</Label>
        <Textarea
          id="profile-bio"
          value={profile.bio}
          onChange={(e) => update("bio", e.target.value)}
          rows={3}
          placeholder="One or two sentences about your shop."
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="profile-location">Location</Label>
          <Input
            id="profile-location"
            value={profile.location}
            onChange={(e) => update("location", e.target.value)}
            placeholder="City, region"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="profile-currency">Currency</Label>
          <Select value={profile.currency} onValueChange={v => v && update("currency", String(v))}>
            <SelectTrigger id="profile-currency" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.values(CURRENCIES).map(c => (
                <SelectItem key={c.code} value={c.code}>{c.symbol} {c.code}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xsmall text-muted-foreground">Every price in your shop, shipping included.</p>
        </div>
      </div>
    </div>
  )
}

// ─── Communication section ───────────────────────────────────────────────────

const TEMPLATE_FIELDS: Array<{ key: keyof CommTemplates; label: string; hint: string }> = [
  { key: "orderConfirmation",    label: "Order confirmation",    hint: "Sent immediately after payment succeeds." },
  { key: "shippingNotification", label: "Shipping notification", hint: "Sent when you mark an order as shipped." },
  { key: "deliveryConfirmation", label: "Delivery confirmation", hint: "Sent when you mark an order as delivered." },
  { key: "refundIssued",         label: "Refund issued",         hint: "Sent when you issue a refund on an order." },
]

function CommunicationSection({ templates, onChange }: {
  templates: CommTemplates
  onChange:  (next: CommTemplates) => void
}) {
  return (
    <div className="flex flex-col gap-5">
      {TEMPLATE_FIELDS.map(f => (
        <div key={f.key} className="flex flex-col gap-1.5">
          <Label htmlFor={`tpl-${f.key}`}>{f.label}</Label>
          <Textarea
            id={`tpl-${f.key}`}
            value={templates[f.key]}
            onChange={(e) => onChange({ ...templates, [f.key]: e.target.value })}
            rows={3}
            hint={f.hint}
          />
        </div>
      ))}
    </div>
  )
}

// ─── Notifications section ───────────────────────────────────────────────────

const NOTIF_FIELDS: Array<{ key: keyof NotificationPrefs; label: string; hint: string }> = [
  { key: "newOrder",        label: "New order",                hint: "Ping me whenever a buyer pays." },
  { key: "paymentFailed",   label: "Payment failed",           hint: "Ping me when a capture fails so I can follow up." },
  { key: "refundRequested", label: "Refund requested by buyer",hint: "Ping me when a buyer submits a refund request." },
  { key: "dailyDigest",     label: "Daily order digest",       hint: "One summary email per day with everything that happened." },
]

function NotificationsSection({ prefs, onChange }: {
  prefs:    NotificationPrefs
  onChange: (next: NotificationPrefs) => void
}) {
  return (
    <ul className="flex flex-col">
      {NOTIF_FIELDS.map((f, i) => (
        <li
          key={f.key}
          className={cn(
            "flex items-start justify-between gap-4 py-4",
            i > 0 && "border-t border-border/60",
          )}
        >
          <div className="min-w-0">
            {/* Capitals on the switch's top edge, or the two read as two rows. */}
            <p className="text-small text-foreground [text-box:trim-start_cap_alphabetic]">{f.label}</p>
            <p className="text-xsmall text-muted-foreground mt-0.5">{f.hint}</p>
          </div>
          <Switch
            checked={prefs[f.key]}
            onCheckedChange={(v) => onChange({ ...prefs, [f.key]: v === true })}
            aria-label={f.label}
          />
        </li>
      ))}
    </ul>
  )
}

// ─── Legal section ───────────────────────────────────────────────────────────

function LegalSection({ legal, onChange }: {
  legal:    LegalState
  onChange: (next: LegalState) => void
}) {
  // Once accepted, the acknowledgment is read-only — re-acceptance only
  // triggers on terms-version bumps (not modeled in the prototype).
  const ackLocked = legal.facilitatorAck && !!legal.facilitatorAckAt

  return (
    <div className="flex flex-col gap-5">

      {/* Facilitator acknowledgment */}
      <div className={cn(
        "rounded-xl border border-border bg-background p-5 flex flex-col gap-3",
        ackLocked && "bg-muted/30",
      )}>
        <CheckboxField
          id="facilitator-ack"
          checked={legal.facilitatorAck}
          disabled={ackLocked}
          onCheckedChange={(v) => {
            const checked = v === true
            onChange({
              ...legal,
              facilitatorAck:   checked,
              facilitatorAckAt: checked ? new Date().toISOString() : undefined,
            })
          }}
          label="I acknowledge Muza is the merchant of record."
          description="Muza issues receipts to buyers in its own name and, where required, collects and remits taxes on those sales. I'm responsible for filing my own income tax on payouts I receive from Muza in my jurisdiction."
        />
        {ackLocked && (
          <p className="text-2xsmall text-muted-foreground pl-7 tabular-nums">
            Accepted {new Date(legal.facilitatorAckAt!).toLocaleString("en-GB", {
              day: "numeric", month: "short", year: "numeric",
            })}
          </p>
        )}
      </div>

      {/* Tax residency */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="tax-residency">Tax residency</Label>
        <Combobox
          items={COUNTRY_CODES}
          itemToStringLabel={(c) => countryName(String(c))}
          value={legal.taxResidency}
          onValueChange={(v) => v && onChange({ ...legal, taxResidency: String(v) })}
        >
          <ComboboxTrigger id="tax-residency" placeholder="Search countries…" />
          {/* Opens UPWARD: this is the last field on the page, and below it
              there is no room for a list of 250 countries. */}
          <ComboboxContent side="top" className="max-h-[min(var(--available-height),280px)]">
            {(code: string) => (
              <ComboboxItem key={code} value={code}>{countryName(code)}</ComboboxItem>
            )}
          </ComboboxContent>
        </Combobox>
        <p className="text-xsmall text-muted-foreground">
          Used to determine which annual sales-report format Muza issues to you
          (1099-K for US sellers, DAC7 for EU, etc.).
        </p>
      </div>
    </div>
  )
}

