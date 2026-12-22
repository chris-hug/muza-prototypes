"use client"

/*
 * EditReleaseDialog — the one place a release is changed. Opens from the Edit
 * button on each release row in StudioMusicView, and over a product listing
 * that is linked to the release (vinyl-create-listing.tsx): what is saved here
 * is the release, which the stream and every linked product read.
 *
 * The header (always there): cover, title, and privacy (public / private).
 * Tabs under it, named and ordered as on staging:
 *
 *   · Pricing        Listen + download, each with a "name your price" switch.
 *   · General info   Title / Artist / Band / Year. Editable only when
 *                    release.isNew — i.e. no MusicBrainz match exists; catalog
 *                    metadata is managed centrally and locked for consistency.
 *   · Musicians      Who plays or sings. Open on every release.
 *   · Songs          The tracklist; titles are editable on every release.
 *   · Products       The vinyl, CD and cassette of this release. Only where the
 *                    caller passes `productIds`: over a product listing the
 *                    listing IS the product, so the tab is not there.
 *
 * Save is mocked: the dialog just calls onSave(updated) and closes. The
 * parent decides what to do with the patch.
 */

import { useEffect, useRef, useState } from "react"
import { Eye, Pencil, Radio as RadioIcon, ShoppingBag, Globe, Lock, GripVertical, Search } from "lucide-react"
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
  DialogDescription, DialogClose, DialogActionBar,
} from "@/components/ui/dialog"
import { useIsMobile } from "@/lib/use-media-query"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { SellerShare } from "@/components/app/seller-share"
import { FormItem, FormLabel, FormControl } from "@/components/ui/form"
import { Switch } from "@/components/ui/switch"
import { InputSelect } from "@/components/ui/input-select"
import { ContentTypeBadge } from "@/components/ui/badge"
import { RadioCard, RadioCardGroup } from "@/components/ui/radio-card"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { MusiciansField, type ReleaseMusician } from "@/components/app/musicians-field"
import { ProductTypeBadge, TYPE_LABEL } from "@/components/app/product-type-badge"
import { MUSIC_PRODUCTS, linkedReleaseTitle } from "@/components/app/shop-my-products"
import type { ProductCategory } from "@/lib/shipping"
import { Chip, ChipGroup } from "@/components/ui/chip"
import { SelectTrackButton } from "@/components/ui/select-track-button"
import { useReleaseLinks } from "@/lib/release-links"
import { cn } from "@/lib/utils"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface EditableRelease {
  id:      string
  cover:   string
  title:   string
  artist:  string
  band?:   string
  year:    number
  type:    "album" | "single" | "ep"
  tracks?: number
  /** The tracks themselves, where the caller has them: the Details tab lists
   *  them, and an own upload can correct a title or a length. */
  trackList?: ReleaseTrack[]
  musicians?: ReleaseMusician[]
  /** Shop products linked to the release. Passing it shows the Products tab. */
  productIds?: string[]
  label?:  string
  catalog?: string
  status:  "public" | "private"
  isNew?:  boolean
}

/** One track of a release, as the Details tab shows it. */
export interface ReleaseTrack { title: string; duration: string }

/** The dialog's tabs, in staging's order and under staging's names; Products
 *  is ours. */
export type EditReleaseTab = "pricing" | "general" | "musicians" | "songs" | "products"

export type MonetizationType = "streaming" | "purchase"

export interface EditReleasePatch {
  cover:         string
  title:         string
  artist:        string
  band:          string
  year:          number
  trackList:     ReleaseTrack[]
  musicians:     ReleaseMusician[]
  productIds:    string[]
  status:        "public" | "private"
  monetization:  MonetizationType
  listenPrice:   string
  nameYourPriceListen:   boolean
  downloadPrice: string
  nameYourPriceDownload: boolean
  currency:      string
}

interface EditReleaseDialogProps {
  release:      EditableRelease | null
  open:         boolean
  onOpenChange: (open: boolean) => void
  onSave:       (patch: EditReleasePatch) => void
  /** Opens the release's page as listeners see it. Omit where leaving would
   *  lose something: a half-filled product listing sits under this dialog. */
  onViewPage?:  () => void
  /** Optional defaults for the monetisation section (e.g. current prices
   *  resolved from the demo `mockMonetisation`). */
  initialMonetization?:  MonetizationType
  initialListenPrice?:   string
  initialDownloadPrice?: string
  /** The tab it opens on. Studio › Music opens on Pricing, as on staging; a
   *  product listing opens on General info, the part a pressing shares with
   *  its release. */
  initialTab?: EditReleaseTab
}

const CURRENCY_OPTIONS = [
  { value: "USD", label: "USD" },
  { value: "EUR", label: "EUR" },
  { value: "GBP", label: "GBP" },
]

// ─── InfoField — single read-only labelled value (used in the
//   MusicBrainz-matched metadata card).
// ─────────────────────────────────────────────────────────────────────────────

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-2xsmall text-muted-foreground">{label}</span>
      <span className="text-small font-normal text-foreground">{value}</span>
    </div>
  )
}

const TYPE_LABELS: Record<"album" | "single" | "ep", string> = {
  album:  "Album",
  single: "Single",
  ep:     "EP",
}

// ─── EditReleaseDialog ────────────────────────────────────────────────────────

export function EditReleaseDialog({
  release, open, onOpenChange, onSave, onViewPage,
  initialMonetization  = "purchase",
  initialListenPrice   = "8.50",
  initialDownloadPrice = "",
  initialTab = "pricing",
}: EditReleaseDialogProps) {
  const [tab, setTab] = useState<EditReleaseTab>(initialTab)
  const [trackList, setTrackList] = useState<ReleaseTrack[]>([])
  const [musicians, setMusicians] = useState<ReleaseMusician[]>([])
  const [productIds, setProductIds] = useState<string[]>([])
  const [productQuery, setProductQuery] = useState("")
  const [productType, setProductType] = useState<"All" | ProductCategory>("All")
  const releaseLinks = useReleaseLinks()
  const [cover,   setCover]   = useState("")
  const [title,   setTitle]   = useState("")
  const [artist,  setArtist]  = useState("")
  const [band,    setBand]    = useState("")
  const [year,    setYear]    = useState(new Date().getFullYear())
  const [status,  setStatus]  = useState<"public" | "private">("public")
  const [monetization,          setMonetization]          = useState<MonetizationType>(initialMonetization)
  const [listenPrice,           setListenPrice]           = useState(initialListenPrice)
  const [nameYourPriceListen,   setNameYourPriceListen]   = useState(false)
  const [downloadPrice,         setDownloadPrice]         = useState(initialDownloadPrice)
  const [nameYourPriceDownload, setNameYourPriceDownload] = useState(false)
  const [currency,              setCurrency]              = useState("USD")
  const isMobile = useIsMobile()

  const patch: EditReleasePatch = {
    cover, title, artist, band, year, trackList, musicians, productIds, status, monetization,
    listenPrice, nameYourPriceListen,
    downloadPrice, nameYourPriceDownload,
    currency,
  }
  // What the form held right after it was filled, to tell whether anything
  // changed since. Read one render after the seeding, when the state has it.
  const patchKey = JSON.stringify(patch)
  const [seeded, setSeeded] = useState(0)
  const [baseline, setBaseline] = useState(patchKey)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setBaseline(patchKey) }, [seeded])
  const changed = patchKey !== baseline

  // Seed form state whenever a release is opened.
  useEffect(() => {
    if (!release) return
    setTab(initialTab)
    setTrackList(release.trackList ?? [])
    setMusicians(release.musicians ?? [])
    setProductIds(release.productIds ?? [])
    setProductQuery("")
    setProductType("All")
    setCover(release.cover)
    setTitle(release.title)
    setArtist(release.artist)
    setBand(release.band ?? "")
    setYear(release.year)
    setStatus(release.status)
    setMonetization(initialMonetization)
    setListenPrice(initialListenPrice)
    setDownloadPrice(initialDownloadPrice)
    setNameYourPriceListen(false)
    setNameYourPriceDownload(false)
    setSeeded(n => n + 1)
  }, [release, initialMonetization, initialListenPrice, initialDownloadPrice, initialTab])

  // Reordering songs, as on staging: a grip per row. Dragging moves a row
  // with the pointer; on the focused grip the arrow keys move it one place,
  // and focus goes with the song so it can be moved again. A row is only
  // `draggable` while its grip is held, or selecting text in a title would
  // start a drag.
  const [armed, setArmed] = useState<number | null>(null)
  const [dragging, setDragging] = useState<number | null>(null)
  // The SLOT the song would land in (0 = before the first row, n = after the
  // last), not the row under the pointer: a row highlight says "onto this",
  // and a song is dropped between two others. Upper half of a row is the slot
  // above it, lower half the one below.
  const [slot, setSlot] = useState<number | null>(null)
  const grips = useRef<(HTMLButtonElement | null)[]>([])
  const rows = useRef<(HTMLLIElement | null)[]>([])
  // A finger has no HTML drag-and-drop: `draggable` never fires from a touch.
  // So on a touch pointer the grip tracks the finger itself and reads the slot
  // from the rows' positions — same slot, same line, same drop.
  const slotAt = (y: number) => {
    const i = rows.current.slice(0, trackList.length).findIndex(el => {
      if (!el) return false
      const box = el.getBoundingClientRect()
      return y < box.top + box.height / 2
    })
    return i === -1 ? trackList.length : i
  }
  const endDrag = () => { setDragging(null); setSlot(null); setArmed(null) }
  const focusGrip = useRef<number | null>(null)
  const moveSong = (from: number, to: number) => {
    if (to < 0 || to >= trackList.length || from === to) return
    setTrackList(l => {
      const next = [...l]
      const [song] = next.splice(from, 1)
      next.splice(to, 0, song)
      return next
    })
  }
  useEffect(() => {
    if (focusGrip.current == null) return
    grips.current[focusGrip.current]?.focus()
    focusGrip.current = null
  }, [trackList])

  if (!release) return null
  const canEditMetadata = release.isNew === true
  // The ✕ and the footer are the desktop's way out and way forward; on a
  // phone the bar carries Save and the sheet is dismissed by pulling it down.
  const phone = isMobile

  const save = () => {
    onSave(patch)
    onOpenChange(false)
  }

  const startedLinked = release.productIds ?? []
  const shownProducts = MUSIC_PRODUCTS
    .filter(p => productType === "All" || p.type === productType)
    .filter(p => p.title.toLowerCase().includes(productQuery.trim().toLowerCase()))
    .sort((a, b) => Number(startedLinked.includes(b.id)) - Number(startedLinked.includes(a.id)))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Dialog layout:
            · Header slot     — fixed (shrink-0); holds title, description,
                                and the release-info card. Never scrolls so
                                the user always sees which release they're
                                editing.
            · Middle slot     — `flex-1 overflow-y-auto min-h-0`. Contains
                                Visibility + Monetisation. Scrolls when the
                                content exceeds the viewport budget.
            · Footer slot     — fixed (shrink-0); Cancel + Save stay reachable
                                without scrolling to the bottom.
          Height is 80svh (see `fixedHeight` below); on a phone the sheet
          also keeps DialogContent's own keyboard-aware cap. */}
      <DialogContent
        showCloseButton={!phone}
        // One height, 80% of the window, whatever the tab holds, on a phone
        // too — the Dialog's own (`dialogTabsHeightClass`). It was desktop
        // only, and the phone sheet jumped on every tab change.
        fixedHeight="tabs"
        className={cn(
          // Mobile bottom sheet / desktop centered modal come from the base
          // DialogContent. Here: the desktop width. 760, not the 600 it had and
          // staging has: four tabs, a songs list with a grip, a number, a
          // title and a length, and two price fields side by side with their
          // switches were all squeezed at 600, and a desktop has the room.
          "sm:max-w-[760px]",
          // No mobile `max-h`: the bottom sheet's own cap is
          // `100svh - var(--kb) - 8px`, and a `max-h-[90vh]` here would win
          // (twMerge, last class) — 90% of the LAYOUT viewport, which iOS does
          // not shrink for the keyboard, so an open keyboard would push the
          // header off the top of the screen. Desktop still caps.
          "p-0 gap-0 shadow-none flex flex-col",
        )}
      >
        {/* ── Fixed header ─────────────────────────────────────────────
             The release identity IS the dialog title — no redundant
             "Edit release" heading. Cover thumb on the left, release
             title + badge/artist/year subline in the middle, "Change
             cover" action on the right. Stays locked to the top while
             the rest of the form scrolls. */}
        {/* Cover thumb (128px) on the left, with a small pencil button
            overlaid on its bottom-right corner for "change cover". Right
            column: title + visibility switch on one line, badge + artist
            · year on the second line. Top-aligned. */}
        {/* Phone paddings are the page's gutter, not the desktop dialog's
            32px: at 375 this header was 251px — a third of the sheet — before
            a single field. Measured after: 150. */}
        {/* ── The bar: Save, and nothing else ──────────────────────────
             Top-right, where the ✕ used to be, and the ✕ goes with it: a
             sheet is dismissed by pulling it down, so a phone does not need
             a control that repeats the gesture — and the footer it replaces
             was 61px of a screen with ~169 above the keyboard. iOS puts the
             confirming action of a sheet in this corner for the same reason.

             No title in the bar: the identity below carries the one
             `DialogTitle`, and a second would be both a duplicate landmark
             and a repetition of what is just underneath it. `sm:hidden` comes
             with the bar — desktop keeps its header and footer — and so does
             the overlay: a sheet's bar is positioned over its content by
             app.css, and the band below pays for it with
             `pt-[var(--sheet-bar-h)]`. */}
        <DialogActionBar
          trailing={
            <Button onClick={save} className="touch-target shrink-0">
              Save
            </Button>
          }
        />

        {/* ── The one scrolling band: identity + form ───────────────────
             The release identity does NOT hold the top. It is a label saying
             which release this is, not a control, and holding it there costs
             121px of a phone that has ~169 left once the keyboard is up —
             which is how this sheet came to show a header, a footer, and
             nothing at all between them while a price field was focused.
             It scrolls away with everything else; the ✕ is positioned on the
             popup, so the way out stays where it was. */}
        {/* The scroll area takes what the fixed dialog height leaves between
             the header and the footer, whatever the tab holds. */}
        <Tabs value={tab} onValueChange={v => setTab(v as EditReleaseTab)} className="flex-1 min-h-0 overflow-y-auto max-sm:pt-[var(--sheet-bar-h)] gap-0">
        <DialogHeader className="shrink-0 px-3 pt-3 pb-4 sm:px-8 sm:pt-8 sm:pb-6">
          {/* DialogHeader STACKS its children (`dialogHeaderStackClass` is a
              column) — a cover passed as a sibling of the title lands under it.
              The identity is one row, so it is one child. */}
          <div className="flex flex-row items-start gap-3 sm:items-center sm:gap-5 min-w-0">
          <div className="relative shrink-0">
            <img
              src={cover}
              alt=""
              // 80px on a phone, 128 from `sm`: as tall as the three lines
              // beside it, so it adds no height of its own. At 64 and 96 it
              // was too small to judge the artwork that is changed here.
              className="rounded-xs object-cover shadow-sm size-20 sm:size-32 art-edge"
            />
            <button
              type="button"
              aria-label="Change cover"
              className={cn(
                "touch-target",
                // Sized to the cover it sits on: 24 on the phone's 80px thumb,
                // 28 on the 128px one.
                "absolute bottom-1 right-1 size-6 sm:bottom-1.5 sm:right-1.5 sm:size-7 rounded-full",
                "bg-background/90 backdrop-blur-sm text-foreground",
                "border border-border shadow-sm",
                "flex items-center justify-center",
                "transition-colors hover:bg-background",
                "focus-visible:outline-none focus-ring",
              )}
            >
              <Pencil className="size-3 sm:size-3.5" />
            </button>
          </div>

          {/* `gap-2`, and the title truncates in a span of its own with room
              for its descenders. `truncate` clips at the line box, and the
              title's line height is 1 (the Dialog's, not this call site's to
              change): the box was shorter than the letters, so the "g" of
              "Night Dreamer" lost its tail and the badge row sat against it. */}
          <div className="flex flex-col gap-2 flex-1 min-w-0">
            <DialogTitle className="sm:text-large font-semibold leading-none min-w-0">
              <span className="block truncate leading-tight">{title}</span>
            </DialogTitle>
            <DialogDescription className="flex items-center gap-1.5 text-small text-muted-foreground font-normal min-w-0">
              <ContentTypeBadge type={release.type} />
              <span className="truncate">{artist}{year ? ` · ${year}` : ""}</span>
            </DialogDescription>
            {/* One row: visibility, and the page it applies to. It wraps on a
                phone. */}
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              {status === "public"
                ? <Globe className="size-4 text-muted-foreground" />
                : <Lock  className="size-4 text-muted-foreground" />}
              <span className="text-small font-normal text-foreground w-[52px]">
                {status === "public" ? "Public" : "Private"}
              </span>
              <Switch
                size="sm"
                checked={status === "public"}
                onCheckedChange={v => setStatus(v ? "public" : "private")}
              />
            </label>
            {/* To the page listeners see. It leaves the editor, so with
                changes open it saves them first, and says so: they would be
                lost, and the page would not show them. A private release has
                no page for listeners, only a preview for its owner. */}
            {onViewPage && (
              <Button
                variant="outline" size="sm"
                onClick={() => { if (changed) save(); else onOpenChange(false); onViewPage() }}
              >
                <Eye />{status === "public"
                  ? changed ? "Save and view page" : "View page"
                  : changed ? "Save and preview page" : "Preview page"}
              </Button>
            )}
            </div>
          </div>
          </div>
        </DialogHeader>

        {/* Tabs, as staging has them (Pricing · General info · Musicians ·
             Songs), instead of one long column: a listing that opens this
             dialog to check the release used to land on stream prices with
             the details below the fold. Same names and order as staging so
             the two do not drift.
             The strip is the `line` variant as it ships, and it
             STICKS: the identity above scrolls away on purpose (see the note
             on it), the way to the other tabs should not. */}
        <div className="sticky top-0 z-10 bg-background px-3 sm:px-8">
          <TabsList variant="line">
            <TabsTrigger value="pricing">Pricing</TabsTrigger>
            <TabsTrigger value="general">General info</TabsTrigger>
            <TabsTrigger value="musicians">Musicians</TabsTrigger>
            <TabsTrigger value="songs">Songs</TabsTrigger>
            {release.productIds && <TabsTrigger value="products">Products</TabsTrigger>}
          </TabsList>
        </div>
        <div className="px-3 pt-4 pb-4 sm:px-8 sm:pt-6 sm:pb-6">

          <TabsContent value="pricing">

          {/* ── Monetisation ─────────────────────────────────────────────
               Two radio cards — both cards are fully expanded so the user
               can see both options' details at a glance. The "For purchase"
               card always shows its price inputs; the selected radio is
               the only thing that changes when the user picks. */}
          <div className="flex flex-col gap-3">
            {/* A private release is not listened to and not sold, so neither
                option is available to it — offering both and letting the user
                set a price that can never be charged is the kind of form that
                lies. The section states the condition and the switch above is
                the way out of it, rather than the cards sitting there greyed
                with no explanation. */}
            {status === "private" ? (
              <p className="text-xsmall font-normal text-muted-foreground">
                A private release is not streamed and not sold. Make it public
                to earn from it.
              </p>
            ) : (
            <RadioCardGroup
              value={monetization}
              onValueChange={v => setMonetization(v as MonetizationType)}
            >
              <RadioCard
                value="streaming"
                selected={monetization === "streaming"}
                onSelect={() => setMonetization("streaming")}
                icon={<RadioIcon />}
                title="For streaming"
                description="Anyone on Muza can listen · per-stream royalties distributed monthly"
              />
              <RadioCard
                value="purchase"
                selected={monetization === "purchase"}
                onSelect={() => setMonetization("purchase")}
                icon={<ShoppingBag />}
                title="For purchase"
                description="Fans pay to unlock · you set your price"
              >
                <FormItem className="gap-3">
                  {/* Wraps rather than squeezes: at 375 the price label and the
                      "name your price" caption both broke into two ragged lines
                      trying to share one. Given the chance to wrap, the caption
                      takes the second line whole and stays on the right. */}
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <FormLabel className="shrink-0">Price for listening</FormLabel>
                    <label className="flex shrink-0 items-center gap-1.5 ml-auto cursor-pointer">
                      <span className="text-xsmall text-muted-foreground font-normal">Let fans pay more if they want</span>
                      <Switch
                        size="sm"
                        checked={nameYourPriceListen}
                        onCheckedChange={setNameYourPriceListen}
                      />
                    </label>
                  </div>
                  <FormControl><InputSelect
                    value={listenPrice}
                    onChange={e => setListenPrice((e.target as HTMLInputElement).value)}
                    placeholder={nameYourPriceListen ? "0.00 (leave blank for free)" : "1.00"}
                    selectValue={currency}
                    onSelectChange={setCurrency}
                    options={CURRENCY_OPTIONS}
                  /></FormControl>
                  <SellerShare price={listenPrice} currency={currency} />
                </FormItem>

                <FormItem className="gap-3">
                  {/* Wraps rather than squeezes: at 375 the price label and the
                      "name your price" caption both broke into two ragged lines
                      trying to share one. Given the chance to wrap, the caption
                      takes the second line whole and stays on the right. */}
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <FormLabel className="shrink-0">
                      Price for files <span className="opacity-60">(optional)</span>
                    </FormLabel>
                    <label className="flex shrink-0 items-center gap-1.5 ml-auto cursor-pointer">
                      <span className="text-xsmall text-muted-foreground font-normal">Let fans pay more if they want</span>
                      <Switch
                        size="sm"
                        checked={nameYourPriceDownload}
                        onCheckedChange={setNameYourPriceDownload}
                      />
                    </label>
                  </div>
                  <FormControl><InputSelect
                    value={downloadPrice}
                    onChange={e => setDownloadPrice((e.target as HTMLInputElement).value)}
                    placeholder="Leave blank to skip"
                    selectValue={currency}
                    onSelectChange={setCurrency}
                    options={CURRENCY_OPTIONS}
                  /></FormControl>
                  <SellerShare price={downloadPrice} currency={currency} />
                </FormItem>
              </RadioCard>
            </RadioCardGroup>
            )}
          </div>
          </TabsContent>

          <TabsContent value="general">
          {/* ── General info ────────────────────────────────────────────
               Read-only for MusicBrainz-matched releases; editable inputs
               for original uploads (`isNew`). */}
          <div className="flex flex-col gap-3">
            {canEditMetadata ? (
              <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                <div className="flex flex-col gap-1.5 col-span-2">
                  <Label htmlFor="edit-title">Release title</Label>
                  <Input
                    id="edit-title"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-artist">Main Artist</Label>
                  <Input
                    id="edit-artist"
                    value={artist}
                    onChange={e => setArtist(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-band">Band Name</Label>
                  <Input
                    id="edit-band"
                    value={band}
                    onChange={e => setBand(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-year">Year</Label>
                  <Input
                    id="edit-year"
                    type="number"
                    value={year}
                    onChange={e => setYear(parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                <InfoField label="Main Artist"    value={release.artist} />
                <InfoField label="Band Name"      value={release.band ?? "—"} />
                <InfoField label="Release title"  value={release.title} />
                <InfoField label="Label"          value={release.label ?? "—"} />
                <InfoField label="Catalog Number" value={release.catalog ?? "—"} />
                <InfoField label="Release Type"   value={TYPE_LABELS[release.type]} />
                <InfoField label="Year"           value={String(release.year)} />
                <InfoField label="Tracks"         value={release.tracks != null ? String(release.tracks) : "—"} />
              </div>
            )}
          </div>

          </TabsContent>

          {/* ── Musicians ───────────────────────────────────────────────
               Who plays or sings on the release. Open on every release, a
               catalogue match included, as on staging: the catalogue knows
               the title and the label, the uploader knows the band. */}
          <TabsContent value="musicians">
            <MusiciansField
              musicians={musicians}
              onChange={setMusicians}
              emptyText="Nobody on this release plays or sings yet. Add the musicians here."
            />
          </TabsContent>

          {/* ── Products ────────────────────────────────────────────────
               The pressings of this release in the shop. A link here is what
               puts the product on the album page. A product belongs to one
               release, so the picker says where one is linked already, and
               picking it moves it. */}
          <TabsContent value="products">
            {/* The whole list, not a field that opens one: the tab has the
                room, and what is linked reads at a glance. A row picks like
                the tracks in Add music, plus to check. Linked products start
                on top and stay put while picking, so no row moves away from
                under the finger. The other half of "Use a release from Muza"
                on a listing: same link, made from the release's side. */}
            <div className="flex flex-col gap-4">
              <p className="text-xsmall font-normal text-muted-foreground">
                {status === "public"
                  ? "Link your products to this release. They appear on its page, where listeners can buy them."
                  : "This release is private. Make it public to link products to it."}
              </p>
              <Input
                startIcon={<Search />}
                value={productQuery}
                onChange={e => setProductQuery(e.target.value)}
                onClear={() => setProductQuery("")}
                placeholder="Search your products"
                aria-label="Search your products"
              />
              <ChipGroup>
                {(["All", "Vinyl", "Compact Disc", "Cassette"] as const).map(t => (
                  <Chip key={t} selected={productType === t} activeStyle="outline" onClick={() => setProductType(t)}>
                    {t === "All" ? "All" : TYPE_LABEL[t]}
                  </Chip>
                ))}
              </ChipGroup>
              {shownProducts.length === 0 ? (
                <p className="text-xsmall font-normal text-muted-foreground">No products match.</p>
              ) : (
                <ul className="-mx-2 flex flex-col gap-1">
                  {shownProducts.map(p => {
                    const on = productIds.includes(p.id)
                    const other = linkedReleaseTitle(p, releaseLinks)
                    return (
                      <li key={p.id}>
                        <button
                          type="button"
                          aria-pressed={on}
                          disabled={status !== "public"}
                          onClick={() => setProductIds(l => on ? l.filter(id => id !== p.id) : [...l, p.id])}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-lg p-2 text-left text-small outline-none transition-colors focus-ring hover:bg-muted disabled:pointer-events-none disabled:opacity-50",
                            on && "bg-muted",
                          )}
                        >
                          <img src={p.image} alt="" className="size-11 shrink-0 rounded-xs object-cover art-edge" />
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate text-foreground">{p.title}</span>
                            {/* A product belongs to one release: picking it here moves it. */}
                            {other && other !== release.title && (
                              <span className="truncate text-2xsmall text-muted-foreground">
                                {on ? `Moves here from ${other}` : `Linked to ${other}`}
                              </span>
                            )}
                          </span>
                          <ProductTypeBadge type={p.type} />
                          <SelectTrackButton selected={on} />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </TabsContent>

          {/* ── Songs ───────────────────────────────────────────────────
               The release's tracks: what the stream plays and what every
               linked product prints on its sleeve. A title is editable on
               every release, as on staging; the length is the file's. */}
          <TabsContent value="songs">
            {trackList.length === 0 ? (
              <p className="text-xsmall font-normal text-muted-foreground">No songs on this release yet.</p>
            ) : (
              <ol className="flex flex-col gap-2">
                {trackList.map((t, i) => (
                  <li
                    key={i}
                    ref={el => { rows.current[i] = el }}
                    draggable={armed === i}
                    onDragStart={e => { e.dataTransfer.effectAllowed = "move"; setDragging(i) }}
                    onDragEnd={() => { setDragging(null); setSlot(null); setArmed(null) }}
                    onDragOver={e => {
                      if (dragging == null) return
                      e.preventDefault()
                      const box = e.currentTarget.getBoundingClientRect()
                      setSlot(e.clientY < box.top + box.height / 2 ? i : i + 1)
                    }}
                    onDrop={e => {
                      e.preventDefault()
                      // The slot counts the dragged row; taking it out first
                      // moves every slot below it up by one.
                      if (dragging != null && slot != null) moveSong(dragging, slot > dragging ? slot - 1 : slot)
                      setDragging(null); setSlot(null); setArmed(null)
                    }}
                    className={cn("relative flex items-center gap-2", dragging === i && "opacity-40")}
                  >
                    {/* The drop line, in the 8px gap between two rows (-5px =
                        half the gap plus half the line). Not drawn on either
                        side of the dragged row itself: dropping there moves
                        nothing. */}
                    {dragging != null && slot != null && slot !== dragging && slot !== dragging + 1 && (slot === i || (slot === trackList.length && i === trackList.length - 1)) && (
                      <span
                        aria-hidden
                        className={cn("pointer-events-none absolute inset-x-0 h-0.5 rounded-full bg-primary", slot === i ? "-top-[5px]" : "-bottom-[5px]")}
                      />
                    )}
                    <Button
                      ref={el => { grips.current[i] = el }}
                      variant="ghost" size="icon-sm"
                      aria-label={`Move ${t.title || `song ${i + 1}`}`}
                      // `touch-none`: without it the browser takes the
                      // finger for a scroll and cancels the pointer after a
                      // few pixels.
                      className="touch-none"
                      onMouseDown={() => setArmed(i)}
                      onMouseUp={() => setArmed(null)}
                      onPointerDown={e => {
                        if (e.pointerType === "mouse") return
                        e.currentTarget.setPointerCapture(e.pointerId)
                        setDragging(i)
                      }}
                      onPointerMove={e => {
                        if (e.pointerType === "mouse" || dragging !== i) return
                        setSlot(slotAt(e.clientY))
                      }}
                      onPointerUp={e => {
                        if (e.pointerType === "mouse" || dragging !== i) return
                        if (slot != null) moveSong(i, slot > i ? slot - 1 : slot)
                        endDrag()
                      }}
                      onPointerCancel={e => { if (e.pointerType !== "mouse") endDrag() }}
                      onKeyDown={e => {
                        const to = e.key === "ArrowUp" ? i - 1 : e.key === "ArrowDown" ? i + 1 : null
                        if (to == null || to < 0 || to >= trackList.length) return
                        e.preventDefault()
                        focusGrip.current = to
                        moveSong(i, to)
                      }}
                    >
                      <GripVertical />
                    </Button>
                    <span className="w-5 shrink-0 text-small text-muted-foreground tabular-nums">{i + 1}</span>
                    <Input
                      aria-label={`Title of song ${i + 1}`}
                      placeholder="Song title"
                      value={t.title}
                      onChange={e => setTrackList(l => l.map((x, j) => j === i ? { ...x, title: e.target.value } : x))}
                      className="min-w-0 flex-1"
                    />
                    {t.duration && <span className="w-12 shrink-0 text-right text-small text-muted-foreground tabular-nums">{t.duration}</span>}
                  </li>
                ))}
              </ol>
            )}
          </TabsContent>
        </div>
        </Tabs>

        {/* Bigger dialog → footer padding scales up to match the section
            padding. DialogContent here uses p-0 so no negative-margin bleed is
            needed. On a phone: the sheet's own gutter, and NO Cancel — the ✕
            in the corner is how every other sheet in the app is dismissed, and
            two stacked full-width buttons were 153px of the 731 the sheet
            had. Measured after: 72. */}
        <DialogFooter className="hidden sm:flex shrink-0 mx-0 mb-0 p-3 sm:p-8">
          {/* `lg` (48px) is the house default for a form's own actions — the
              same rung `Input` and `InputSelect` already default to, so the
              button that submits a stack of 48px fields is not 40. */}
          <DialogClose className="hidden sm:inline-flex" render={<Button variant="outline" size="lg" />}>Cancel</DialogClose>
          <Button size="lg" onClick={save} className="w-full sm:w-auto">Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
