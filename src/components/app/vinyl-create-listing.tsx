"use client"

/*
 * VinylCreateListing — full-page form for creating or editing a record: Vinyl,
 * Compact Disc or Cassette. It began as the vinyl form and kept its name; what
 * differs per format (`FORMATS`) is wording, the variant chips and how the
 * tracklist is split.
 *
 * Mirrors the Figma flow (node 7860:211319) with eight stacked sections:
 *   0. Already on Muza?        — optional: link a release, and title, type,
 *                                artist, musicians and tracklist come from it
 *   1. Release Information     — title, type, year
 *   2. Images                  — up to eight, cover first, drag to reorder
 *   3. About this record       — description, variant, edition, shipping time,
 *                                digital version, and how buyers see it
 *   4. Artists & Credits       — main artist chips, featured search, credits
 *   5. Tracklist               — disk-grouped track rows with variable-length disks
 *   6. Pricing & Inventory     — fixed-price / name-your-price tabs, stock
 *   7. Shipping                — per-region pricing rows with Free override
 *   8. Visibility & Publishing — publish state, schedule, pre-order
 *
 * Entry points live in ShopMyProductsView:
 *   - "Add product" → AddProductDialog → a record → <VinylCreateListing mode="create" kind={…} />
 *   - Row dropdown → "Edit" → <VinylCreateListing mode="edit" product={…} />
 */

import React, { useEffect, useMemo, useRef, useState } from "react"
import {
  Upload, Plus, Minus, X, Link2, GripVertical, Trash2, Crop,
} from "lucide-react"

import { Badge, ContentTypeBadge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { SellerShare } from "@/components/app/seller-share"
import { FormItem, FormLabel, FormControl, FormDescription } from "@/components/ui/form"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/components/ui/toast"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
  DialogFooter, DialogClose,
} from "@/components/ui/dialog"
import { Chip, ChipDismiss, ChipGroup } from "@/components/ui/chip"
import { InputSelect } from "@/components/ui/input-select"
import { RatesTable, typeNames } from "@/components/app/shipping-zone-editor"
import { PRODUCT_COUNT } from "@/components/app/shop-my-products"
import { RELEASES, mockLabel, seedMusicians } from "@/components/app/studio-music"
import { MusiciansField, type ReleaseMusician } from "@/components/app/musicians-field"
import { getAlbumDetail, hasAlbumDetail } from "@/lib/album-catalog"
import { slugify } from "@/lib/media-nav"
import { shippingChanges } from "@/components/app/shop-settings-changes"
import { PRODUCT_CATEGORIES, ratesFor, type ShippingSettings, type ZoneRates } from "@/lib/shipping"
import { CURRENCIES as SHOP_CURRENCIES } from "@/lib/cart"
import { DatePicker } from "@/components/ui/date-picker"
import { EditReleaseDialog, type EditableRelease } from "@/components/app/edit-release-dialog"
import { cn } from "@/lib/utils"
import { TYPE_ICON, TYPE_LABEL } from "@/components/app/product-type-badge"
import { ProductFacts } from "@/components/app/product-facts"
import { cropStyle, LOW_STOCK, SHIPS_IN, type ImageCrop, type ProductDetails, type ShopProduct } from "@/lib/shop-product"
import { ImageCropDialog } from "@/components/app/image-crop-dialog"
import {
  Tabs, TabsList, TabsTrigger, TabsContent,
} from "@/components/ui/tabs"
import {
  Combobox, ComboboxTrigger, ComboboxContent,
  ComboboxItem,
} from "@/components/ui/combobox"
import {
  Tooltip, TooltipTrigger, TooltipContent, TooltipProvider,
} from "@/components/ui/tooltip"
import { MANAGED_SHOPS, ShopSettingsProvider, useShopSettings, type ManagedShop } from "@/lib/shop-settings"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft } from "lucide-react"

// ─── Section wrapper ──────────────────────────────────────────────────────────

function FormSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="bg-background border border-border rounded-xl px-8 py-6 flex flex-col gap-6">
      <h2 className="text-base font-medium text-foreground">{title}</h2>
      {children}
    </section>
  )
}

function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string
  hint?: string
  children: React.ReactNode
  className?: string
}) {
  /* `FormItem` / `FormLabel` / `FormControl` without react-hook-form: the id
     is generated and put in the label's `htmlFor` and on the control, so the
     label actually labels something. `children` is typed as an element rather
     than a node because `FormControl` clones exactly one child. */
  return (
    <FormItem className={`gap-2 ${className ?? ""}`}>
      <FormLabel>{label}</FormLabel>
      {/* `FormControl` clones exactly one child, so it only wraps when the
          field IS one control. Two fields here are "chips above, input below"
          and pass several children — those wrap their own input, so the label
          still points at something. */}
      {React.isValidElement(children) && React.Children.count(children) === 1
        ? <FormControl>{children}</FormControl>
        : children}
      {hint && <FormDescription>{hint}</FormDescription>}
    </FormItem>
  )
}

// ─── Formats ──────────────────────────────────────────────────────────────────

export type RecordKind = "Vinyl" | "Compact Disc" | "Cassette"
export const isRecordKind = (k: string): k is RecordKind => k in FORMATS

const FORMATS: Record<RecordKind, {
  /** "Year of this …": vinyl is pressed, a CD or tape comes in an edition. */
  issue: string
  variants: string[]
  /** What `A` and `B` are called, and the button that adds the second. */
  parts: [string, string]
  addPart: string
  /** One disc holds the whole album, so a linked release is not split. */
  onePart?: boolean
}> = {
  "Vinyl":        { issue: "pressing", variants: ["2LP", "180g", "Colored vinyl", "Gatefold", "Remastered", "Numbered"], parts: ["Disk A", "Disk B"], addPart: "Add disk" },
  "Compact Disc": { issue: "edition",  variants: ["2CD", "Digipak", "Gatefold sleeve", "Booklet", "Remastered", "Numbered"], parts: ["Disc 1", "Disc 2"], addPart: "Add disc", onePart: true },
  "Cassette":     { issue: "edition",  variants: ["Double cassette", "Colored shell", "Clear shell", "Fold-out sleeve", "Numbered"], parts: ["Side A", "Side B"], addPart: "Add side B" },
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const RELEASE_TYPES = ["Album", "Single", "EP", "Compilation"] as const
type ReleaseType = (typeof RELEASE_TYPES)[number]

const CURRENCIES = [
  { value: "USD", label: "USD" },
  { value: "EUR", label: "EUR" },
  { value: "GBP", label: "GBP" },
]

/** A release the seller can link the product to. */
interface ExistingRelease {
  value:  string
  title:  string
  artist: string
  year:   number
  type:   "album" | "single" | "ep"
  cover:  string
  tracks: { side: string; title: string; duration: string }[]
  musicians: ReleaseMusician[]
  /** The record label it came out on. */
  label: string
}

/** The seller's own releases, the public ones: the list Studio › My Music
 *  shows. A buyer follows the link to listen, so a private release has nothing
 *  behind it yet. This was a list of its own, with a release by somebody else
 *  in it and none of those in My Music. */
const EXISTING_RELEASES: ExistingRelease[] = RELEASES
  .filter(r => r.status === "public")
  .map(r => {
    const album = hasAlbumDetail(slugify(r.title)) ? getAlbumDetail(slugify(r.title)) : null
    const tracks = album
      ? album.tracks.map(t => ({ title: t.title, duration: t.duration }))
      : Array.from({ length: r.tracks }, (_, i) => ({ title: r.tracks === 1 ? r.title : `Track ${i + 1}`, duration: "" }))
    return {
      value: r.id, title: r.title, artist: r.artist, year: r.year, type: r.type, cover: r.cover,
      musicians: seedMusicians(r), label: mockLabel(r.catalog),
      tracks: tracks.map((t, i) => ({ ...t, side: i < Math.ceil(tracks.length / 2) ? "A" : "B" })),
    }
  })

/** An artist's releases are the ones they lead, a label's the ones it put out. */
function releasesOf(seller: ManagedShop): ExistingRelease[] {
  return EXISTING_RELEASES.filter(r =>
    seller.kind === "artist" ? r.artist === seller.name : seller.name.startsWith(r.label))
}

/** The artist list for a seller: an artist comes first, and the account's other
 *  artists, who were only there as the seller, go. */
function withSeller(artists: string[], seller: ManagedShop): string[] {
  const others = artists.filter(a => !MANAGED_SHOPS.some(s => s.kind === "artist" && s.name === a))
  return seller.kind === "artist" ? [seller.name, ...others] : others
}

// ─── Sell as ──────────────────────────────────────────────────────────────────
//
// An account can manage several artists and labels, and a product is sold by
// one of them. The form starts from the shop it was opened in, and says so
// first, because the rest follows from it: which shop lists the product, whose
// releases can be linked, which shipping rates apply. It can be changed here
// without losing what is filled in. A saved product stays with its shop.

function SellAsSection({ seller, onChange, locked }: {
  seller:   ManagedShop
  onChange: (s: ManagedShop) => void
  locked:   boolean
}) {
  if (MANAGED_SHOPS.length < 2) return null
  return (
    <FormItem className="gap-2">
      <Label htmlFor="sell-as">Sell as</Label>
      <Select
        value={seller.id}
        disabled={locked}
        onValueChange={id => {
          const next = MANAGED_SHOPS.find(s => s.id === id)
          if (next) onChange(next)
        }}
      >
        <SelectTrigger id="sell-as" className="w-full">
          <SelectValue>{() => seller.name}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {MANAGED_SHOPS.map(s => (
            <SelectItem key={s.id} value={s.id} description={s.kind === "artist" ? "Artist" : "Label"}>
              {s.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FormDescription>
        {locked
          ? "A product stays with the shop it was created in."
          : `Listed in the ${seller.name} shop.`}
      </FormDescription>
    </FormItem>
  )
}

/** The chosen seller's settings for the parts of the form that read them. Only
 *  mounted when it is not the shop the page is in, which already provides its
 *  own; switching the page's shop instead would remount the form empty. */
function SellerSettings({ seller, children }: { seller: ManagedShop; children: React.ReactNode }) {
  const { shop } = useShopSettings()
  return seller.id === shop.id
    ? children
    : <ShopSettingsProvider key={seller.id} shop={seller}>{children}</ShopSettingsProvider>
}

// ─── Link a release ───────────────────────────────────────────────────────────
//
// An optional shortcut under the title, not a step before it. It was a section
// of its own at the top of the form, which asked about Muza before the seller
// had named the record they came to sell. The title is a plain field, so a
// record that is not on Muza is the normal case; the shortcut offers itself
// when the typed title is one of the seller's public releases, and is a button
// otherwise. Linked, the release stands in place of the title and type.

function LinkedRelease({ release, onUnlink, onEdit }: {
  release:  ExistingRelease
  onUnlink: () => void
  onEdit:   () => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <ReleaseRow release={release} />
      <p className="text-xsmall text-muted-foreground">
        Title, artist, musicians and tracklist come from this release. Buyers can listen before they buy.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={onEdit}>Edit release details</Button>
        <Button variant="ghost" size="sm" onClick={onUnlink}>Unlink</Button>
      </div>
    </div>
  )
}

function ReleaseRow({ release, children }: { release: ExistingRelease; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <img src={release.cover} alt="" className="size-12 shrink-0 rounded-xs object-cover shadow-sm art-edge" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-small leading-none text-foreground">{release.title}</span>
        <span className="flex items-center gap-1.5">
          <ContentTypeBadge type={release.type} />
          <span className="truncate text-small text-muted-foreground">{release.artist} · {release.year}</span>
        </span>
      </div>
      {children}
    </div>
  )
}

function LinkReleaseOption({ seller, title, onLink }: {
  seller: ManagedShop
  title:  string
  onLink: (release: ExistingRelease) => void
}) {
  const [picking, setPicking] = useState(false)
  const fieldRef = useRef<HTMLDivElement>(null)
  // The button that opened the field is gone; carry the focus into it.
  useEffect(() => {
    if (picking) fieldRef.current?.querySelector("input")?.focus()
  }, [picking])

  const releases = releasesOf(seller)
  if (releases.length === 0) return null

  const typed = title.trim().toLowerCase()
  const match = typed.length >= 3 ? releases.find(r => r.title.toLowerCase().startsWith(typed)) : undefined

  if (!picking && match) return (
    <div className="flex flex-col gap-3" role="status">
      <p className="text-xsmall text-muted-foreground">
        Is it this one? Link it to fill in the details and let buyers listen first.
      </p>
      <ReleaseRow release={match}>
        <Button variant="secondary" size="sm" onClick={() => onLink(match)}>Link</Button>
      </ReleaseRow>
    </div>
  )
  if (!picking) return (
    <Button variant="ghost" size="sm" className="self-start -ml-3" onClick={() => setPicking(true)}>
      <Link2 />Already on Muza? Link the release
    </Button>
  )
  return (
    <div ref={fieldRef}>
      <Field
        label="Link a release on Muza (optional)"
        hint="Fills in title, artist, musicians and tracklist, and buyers can listen first. Only your public releases are listed."
      >
        <Combobox
          items={releases.map(r => r.value)}
          // Title and artist, so either finds it. Never shown: a pick swaps
          // the field for the linked release.
          itemToStringLabel={id => {
            const r = EXISTING_RELEASES.find(r => r.value === id)
            return r ? `${r.title} ${r.artist}` : ""
          }}
          value={null}
          onValueChange={id => {
            const r = EXISTING_RELEASES.find(r => r.value === id)
            if (r) onLink(r)
          }}
        >
          <ComboboxTrigger placeholder="Search your releases…" />
          <ComboboxContent>
            {(id: string) => {
              const r = EXISTING_RELEASES.find(r => r.value === id)!
              return (
                <ComboboxItem key={id} value={id} hideIndicator className="gap-3 py-2">
                  <img src={r.cover} alt="" className="size-12 rounded-xs shrink-0 object-cover shadow-sm art-edge" />
                  <span className="flex flex-col gap-1 flex-1 min-w-0">
                    <span className="text-small font-normal leading-none truncate">{r.title}</span>
                    <span className="flex items-center gap-1.5">
                      <ContentTypeBadge type={r.type} />
                      <span className="text-small text-muted-foreground font-normal truncate">{r.artist} · {r.year}</span>
                    </span>
                  </span>
                </ComboboxItem>
              )
            }}
          </ComboboxContent>
        </Combobox>
      </Field>
    </div>
  )
}

// ─── Release Information ──────────────────────────────────────────────────────

function ReleaseInformationSection({
  title, onTitleChange,
  type, onTypeChange,
  year, onYearChange,
  seller, release, onLink, onUnlink, onEditRelease, issue,
}: {
  issue: string
  title: string
  onTitleChange: (v: string) => void
  type: ReleaseType
  onTypeChange: (t: ReleaseType) => void
  year: string
  onYearChange: (v: string) => void
  seller: ManagedShop
  /** The linked release. It stands in for title and type, which are its own,
   *  so only the pressing's fields stay. */
  release: ExistingRelease | null
  onLink: (release: ExistingRelease) => void
  onUnlink: () => void
  onEditRelease: () => void
}) {
  const linked = release !== null
  const [showMore, setShowMore] = useState(false)

  return (
    <FormSection title="Release Information">
      {/* Two kinds of data once a release is linked. Title, type, artist,
           musicians and tracklist are the release's: one record that the
           stream and every product read. Year, variant, label, catalogue
           number and country are this pressing's: a 2026 repress on the
           seller's own label of a 1999 album is right about itself, and so is
           the album. Those start from the release and stay free. */}
      {release ? (
        <LinkedRelease release={release} onUnlink={onUnlink} onEdit={onEditRelease} />
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <Field label="Release Title">
              <Input
                placeholder="Enter Release Title"
                value={title}
                onChange={e => onTitleChange(e.target.value)}
              />
            </Field>
            <LinkReleaseOption key={seller.id} seller={seller} title={title} onLink={onLink} />
          </div>
          <Field label="Release Type">
            <ChipGroup>
              {RELEASE_TYPES.map(t => (
                <Chip key={t} selected={type === t} activeStyle="outline" onClick={() => onTypeChange(t)}>
                  {t}
                </Chip>
              ))}
            </ChipGroup>
          </Field>
        </>
      )}

      <Field
        label={linked ? `Year of this ${issue}` : "Release Year"}
        hint={release ? `The release is from ${release.year}. Change this if your ${issue} came out later.` : undefined}
      >
        <Input
          placeholder="Enter Release Year"
          value={year}
          onChange={e => onYearChange(e.target.value)}
          inputMode="numeric"
          maxLength={4}
        />
      </Field>

      {/* Open by themselves on a linked product: label and catalogue number
           are where a repress differs from the release it is a pressing of. */}
      {(showMore || linked) && (
        <div className="pt-2 border-t border-border flex flex-col gap-6">
          <Field label="Label" hint={linked ? `Of this ${issue}, if it differs from the release.` : undefined}>
            <Input placeholder="e.g. your own label" />
          </Field>
          <Field label="Catalog Number">
            <Input placeholder="e.g. MUZ-001" />
          </Field>
          <Field label="Country of Origin">
            <Input placeholder="e.g. United States" />
          </Field>
        </div>
      )}

      {!linked && (
      <Button
        variant="ghost"
        size="sm"
        className="self-start -ml-3"
        onClick={() => setShowMore(s => !s)}
      >
        {showMore ? <Minus className="size-4" /> : <Plus className="size-4" />}
        {showMore ? "Fewer options" : "More options"}
      </Button>
      )}
    </FormSection>
  )
}

// ─── Image Upload ─────────────────────────────────────────────────────────────
//
// Up to eight images per product, in the order the buyer will see them: the
// first is the cover on the tile, in the cart and at the head of the product
// page's gallery. Before this the section took one picture and the product
// page had nothing to show.
//
// Reordering is pointer events, not HTML drag-and-drop. The tracklist below
// uses the native API and it does nothing on a phone or tablet, because no
// mobile browser fires `dragstart` from a touch. Pointer events cover mouse,
// pen and finger with one code path:
//   · mouse: press anywhere on a tile and drag (4px before it counts, so a
//     click on the ✕ is still a click);
//   · touch: drag by the grip. Only the grip is `touch-none`; the rest of the
//     tile still scrolls the form, which a whole-tile grab would have taken
//     away on a page that is mostly scrolling;
//   · keyboard: focus the grip, arrow keys move the image one place.
// The tile under the pointer follows it, the others slide aside to show
// where it will land, and the order is written once, on release. The first
// version reordered the list live as the pointer crossed a tile: React moves
// DOM nodes to do that, and moving the node that holds pointer capture
// releases it, so the drag dropped events mid-gesture and tiles jumped.

export interface ListingImage { id: string; src: string; name: string; crop?: ImageCrop }

export const MAX_LISTING_IMAGES = 8
const ACCEPTED_IMAGE = /^image\/(jpeg|png|webp)$/

function moveItem<T>(xs: T[], from: number, to: number): T[] {
  if (from === to || to < 0 || to >= xs.length) return xs
  const next = xs.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

function ImageUploadSection({
  images, setImages,
}: {
  images: ListingImage[]
  setImages: React.Dispatch<React.SetStateAction<ListingImage[]>>
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const tileRefs = useRef(new Map<string, HTMLElement>())
  const [fileOver, setFileOver] = useState(false)
  const [cropping, setCropping] = useState<ListingImage | null>(null)
  /** The gesture. `slots` are the tiles' places at the start, relative to
   *  the list, so a scroll during the drag does not move the targets. */
  const press = useRef<{
    id: string; from: number; pointerId: number; x: number; y: number
    slots: { x: number; y: number }[]
  } | null>(null)
  const [drag, setDrag] = useState<{ id: string; from: number; to: number; dx: number; dy: number } | null>(null)
  // True for the two frames after a drop. The tiles are re-rendered in their
  // new order AND lose their offsets in the same commit; with the transition
  // on, each would animate from its offset measured against its OLD slot and
  // fly in from the wrong place.
  const [settling, setSettling] = useState(false)
  const room = MAX_LISTING_IMAGES - images.length

  function addFiles(files: FileList | null) {
    if (!files) return
    const picked = Array.from(files)
      .filter(f => ACCEPTED_IMAGE.test(f.type))
      .slice(0, room)
      .map(f => ({ id: crypto.randomUUID(), src: URL.createObjectURL(f), name: f.name }))
    if (picked.length) setImages(xs => [...xs, ...picked])
  }

  function remove(id: string) {
    setImages(xs => {
      const gone = xs.find(x => x.id === id)
      // Only URLs this tab minted; the seeded ones are remote.
      if (gone?.src.startsWith("blob:")) URL.revokeObjectURL(gone.src)
      return xs.filter(x => x.id !== id)
    })
  }

  function onPointerDown(e: React.PointerEvent, index: number, viaGrip: boolean) {
    if (e.button !== 0 || images.length < 2) return
    if (e.pointerType !== "mouse" && !viaGrip) return
    const list = listRef.current?.getBoundingClientRect()
    if (!list) return
    const slots = images.map(img => {
      const r = tileRefs.current.get(img.id)!.getBoundingClientRect()
      return { x: r.left - list.left + r.width / 2, y: r.top - list.top + r.height / 2 }
    })
    press.current = { id: images[index].id, from: index, pointerId: e.pointerId, x: e.clientX, y: e.clientY, slots }
    // Capture on the TILE, whichever part was pressed: it is the node that
    // receives the moves, and nothing moves it in the DOM until release.
    tileRefs.current.get(images[index].id)?.setPointerCapture(e.pointerId)
    // The grip starts at once; a mouse press on the tile waits for 4px, so a
    // click on the ✕ is still a click.
    if (viaGrip) setDrag({ id: images[index].id, from: index, to: index, dx: 0, dy: 0 })
  }

  function onPointerMove(e: React.PointerEvent) {
    const p = press.current
    if (!p || e.pointerId !== p.pointerId) return
    const dx = e.clientX - p.x
    const dy = e.clientY - p.y
    if (!drag && Math.hypot(dx, dy) < 4) return
    // The landing slot is the one whose centre is nearest to where the
    // dragged tile's centre now is.
    const cx = p.slots[p.from].x + dx
    const cy = p.slots[p.from].y + dy
    let to = p.from
    let best = Infinity
    p.slots.forEach((s, i) => {
      const d = Math.hypot(s.x - cx, s.y - cy)
      if (d < best) { best = d; to = i }
    })
    setDrag({ id: p.id, from: p.from, to, dx, dy })
  }

  function onPointerUp(e: React.PointerEvent) {
    const p = press.current
    if (!p || e.pointerId !== p.pointerId) return
    if (drag && drag.to !== drag.from) setImages(xs => moveItem(xs, drag.from, drag.to))
    press.current = null
    setDrag(null)
    setSettling(true)
    requestAnimationFrame(() => requestAnimationFrame(() => setSettling(false)))
  }

  function onPointerCancel() {
    press.current = null
    setDrag(null)
  }

  /** Where a tile is drawn while a drag is on: the dragged one under the
   *  pointer, the ones between its old and new place one slot over. */
  function offsetFor(index: number): { x: number; y: number } | null {
    const p = press.current
    if (!drag || !p) return null
    if (index === drag.from) return { x: drag.dx, y: drag.dy }
    let shown = index
    if (drag.from < drag.to && index > drag.from && index <= drag.to) shown = index - 1
    if (drag.to < drag.from && index >= drag.to && index < drag.from) shown = index + 1
    if (shown === index) return null
    return { x: p.slots[shown].x - p.slots[index].x, y: p.slots[shown].y - p.slots[index].y }
  }

  function onGripKey(e: React.KeyboardEvent, index: number) {
    const step = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1
      : e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : 0
    if (!step) return
    e.preventDefault()
    setImages(xs => moveItem(xs, index, index + step))
  }

  const dropZoneHandlers = {
    onDragOver: (e: React.DragEvent) => {
      if (!e.dataTransfer.types.includes("Files")) return
      e.preventDefault()
      setFileOver(true)
    },
    onDragLeave: () => setFileOver(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      setFileOver(false)
      addFiles(e.dataTransfer.files)
    },
  }

  return (
    <FormSection title="Images">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={e => { addFiles(e.target.files); e.target.value = "" }}
      />

      {images.length === 0 ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          {...dropZoneHandlers}
          className={cn(
            "border border-dashed border-border rounded-xl flex flex-col items-center justify-center gap-2 py-12 cursor-pointer transition-colors outline-none focus-ring",
            fileOver ? "bg-muted" : "bg-muted/40 hover:bg-muted",
          )}
        >
          <span className="size-10 rounded-full bg-background border border-border flex items-center justify-center">
            <Upload className="size-4 text-foreground" />
          </span>
          <span className="text-small text-foreground">Drag images here</span>
          <span className="text-xsmall text-muted-foreground">
            or <span className="text-primary-text">browse files</span>
          </span>
        </button>
      ) : (
        <ul
          ref={listRef}
          aria-label="Product images"
          {...dropZoneHandlers}
          className={cn(
            "grid grid-cols-3 sm:grid-cols-4 gap-3 rounded-xl transition-colors",
            fileOver && "bg-muted",
          )}
        >
          {images.map((img, i) => {
            const off = offsetFor(i)
            const dragging = drag?.id === img.id
            // The cover badge follows where the image will LAND, so the
            // seller sees which one becomes the cover before letting go.
            const landsAt = drag ? (dragging ? drag.to : (off ? i + (drag.from < drag.to ? -1 : 1) : i)) : i
            return (
              <li
                key={img.id}
                ref={el => { if (el) tileRefs.current.set(img.id, el); else tileRefs.current.delete(img.id) }}
                onPointerDown={e => onPointerDown(e, i, false)}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerCancel}
                style={off ? { transform: `translate(${off.x}px, ${off.y}px)` } : undefined}
                className={cn(
                  "relative aspect-square rounded-lg overflow-hidden bg-accent select-none",
                  dragging
                    // Under the pointer: no transition, or it trails behind.
                    ? "z-10 cursor-grabbing shadow-lg scale-105 transition-[scale,box-shadow] duration-150"
                    : cn("cursor-grab", !settling && "transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)]"),
                )}
              >
                <img src={img.src} alt={img.name} draggable={false} style={cropStyle(img.crop)} className="size-full object-cover art-edge pointer-events-none" />
                {landsAt === 0 && (
                  <Badge variant="secondary" className="absolute left-2 top-2">Cover</Badge>
                )}
                <button
                  type="button"
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => remove(img.id)}
                  aria-label={`Remove image ${i + 1}`}
                  className="touch-target absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-background/90 text-foreground outline-none focus-ring hover:bg-background cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
                {/* Frame this image: where it is cropped on the tile and in
                     the gallery. Per image, because a cover and a detail
                     shot want different crops. */}
                <button
                  type="button"
                  onPointerDown={e => e.stopPropagation()}
                  onClick={() => setCropping(img)}
                  aria-label={`Adjust image ${i + 1}`}
                  className="touch-target absolute right-2 bottom-2 flex size-7 items-center justify-center rounded-full bg-background/90 text-foreground outline-none focus-ring hover:bg-background cursor-pointer"
                >
                  <Crop className="size-3.5" />
                </button>
                {images.length > 1 && (
                  <button
                    type="button"
                    onPointerDown={e => {
                      // Handled by the tile, flagged as the grip: the tile
                      // owns capture and every later event of the gesture.
                      e.stopPropagation()
                      onPointerDown(e, i, true)
                    }}
                    onKeyDown={e => onGripKey(e, i)}
                    aria-label={`Move image ${i + 1} of ${images.length}. Use the arrow keys.`}
                    className="touch-target touch-none absolute left-2 bottom-2 flex size-7 items-center justify-center rounded-full bg-background/90 text-foreground outline-none focus-ring hover:bg-background cursor-grab"
                  >
                    <GripVertical className="size-3.5" />
                  </button>
                )}
              </li>
            )
          })}
          {room > 0 && (
            <li className="aspect-square">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                aria-label="Add images"
                className="size-full rounded-lg border border-dashed border-border bg-muted/40 hover:bg-muted transition-colors flex flex-col items-center justify-center gap-1 text-muted-foreground outline-none focus-ring cursor-pointer"
              >
                <Plus className="size-5" />
                <span className="text-2xsmall">Add</span>
              </button>
            </li>
          )}
        </ul>
      )}

      <ImageCropDialog
        image={cropping}
        onOpenChange={o => { if (!o) setCropping(null) }}
        onSave={crop => {
          const id = cropping?.id
          setImages(xs => xs.map(x => x.id === id ? { ...x, crop } : x))
        }}
      />

      <p className="text-2xsmall text-muted-foreground">
        {images.length > 1
          ? `The first image is the cover. Drag to change the order. ${images.length} of ${MAX_LISTING_IMAGES}.`
          : `Up to ${MAX_LISTING_IMAGES} images. JPG, PNG or WEBP, min 1600×1600px.`}
      </p>
    </FormSection>
  )
}

// ─── Artists & Credits ────────────────────────────────────────────────────────

function ArtistsCreditsSection({
  mainArtists, setMainArtists, ownArtist, musicians, setMusicians, linked,
}: {
  mainArtists: string[]
  setMainArtists: React.Dispatch<React.SetStateAction<string[]>>
  /** The artist selling the product: always named first and not removable. A
   *  label is not an artist, so for a label every name is typed. */
  ownArtist: string | null
  musicians: ReleaseMusician[]
  setMusicians: (m: ReleaseMusician[]) => void
  /** True when the release is linked — main artist and musicians are pulled from the
   *  release and can't be edited here. Featured artists and credits stay
   *  editable since they're product-level, not release-level. */
  linked: boolean
}) {
  const [featured, setFeatured] = useState<string[]>([])
  const [credits,  setCredits]  = useState<{ role: string; name: string }[]>([])

  return (
    <FormSection title="Artists & Credits">
      <Field
        label="Main Artist(s)"
        hint={
          linked
            ? "Pulled from the linked release."
            : ownArtist
              ? `${ownArtist} always appears first. Add more if this release is by multiple artists.`
              : "Who the record is by. Press Enter after each name."
        }
      >
        {/* Chips row — primary artist is always shown and is not dismissable
             (it's the uploading account). Additional collaborators render as
             dismissable chips. Row is hidden when nothing is present. */}
        {mainArtists.length > 0 && (
          <ChipGroup className="mb-1">
            {mainArtists.map((a, i) =>
              linked || (i === 0 && a === ownArtist) ? (
                <span
                  key={a}
                  className="inline-flex items-center rounded-full border border-border bg-muted px-3 h-8 text-2xsmall font-normal pb-px"
                >
                  {a}
                </span>
              ) : (
                <ChipDismiss
                  key={a}
                  onDismiss={() => setMainArtists(xs => xs.filter((_, j) => j !== i))}
                >
                  {a}
                </ChipDismiss>
              ),
            )}
          </ChipGroup>
        )}
        {/* Separate input for adding collaborators. Disabled while linked. */}
        {!linked && (
          <Input
            placeholder={mainArtists.length ? "Add another artist…" : "Add an artist…"}
            onKeyDown={e => {
              const v = (e.target as HTMLInputElement).value.trim()
              if (e.key === "Enter" && v) {
                e.preventDefault()
                setMainArtists(xs => [...xs, v])
                ;(e.target as HTMLInputElement).value = ""
              }
            }}
          />
        )}
      </Field>

      <Field
        label="Featured Artist(s)"
        hint="Optional — add guest performers or collaborators."
      >
        {/* Same pattern as Main Artist: chips above, input below. Featured
             artists are optional, so no default chip — the row is hidden
             until the user adds one. All chips are dismissable. */}
        {featured.length > 0 && (
          <ChipGroup className="mb-1">
            {featured.map((name, i) => (
              <ChipDismiss
                key={i}
                onDismiss={() => setFeatured(xs => xs.filter((_, j) => j !== i))}
              >
                {name}
              </ChipDismiss>
            ))}
          </ChipGroup>
        )}
        <Input
          placeholder="Add a featured artist…"
          onKeyDown={e => {
            const v = (e.target as HTMLInputElement).value.trim()
            if (e.key === "Enter" && v) {
              e.preventDefault()
              setFeatured(xs => [...xs, v])
              ;(e.target as HTMLInputElement).value = ""
            }
          }}
        />
      </Field>

      <div className="flex flex-col gap-2">
        <Label>Musicians</Label>
        <MusiciansField
          musicians={musicians}
          onChange={setMusicians}
          readOnly={linked}
          emptyText={linked ? "The linked release has no musicians yet. Add them in its details." : undefined}
        />
        <p className="text-xsmall text-muted-foreground">
          {linked ? "Pulled from the linked release." : "Who plays or sings on this record."}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <Button
          variant="ghost"
          size="sm"
          className="self-start -ml-3"
          onClick={() => setCredits(xs => [...xs, { role: "", name: "" }])}
        >
          <Plus className="size-4" />
          Add Credits
        </Button>
        {credits.map((c, i) => (
          <div key={i} className="flex gap-2">
            <Input
              placeholder="Role (e.g. Producer)"
              value={c.role}
              onChange={e =>
                setCredits(xs =>
                  xs.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)),
                )
              }
            />
            <Input
              placeholder="Name"
              value={c.name}
              onChange={e =>
                setCredits(xs =>
                  xs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)),
                )
              }
            />
            <Button
              variant="ghost"
              /* `icon-lg`: it sits in the row with a credit's name field. */
              size="icon-lg"
              aria-label="Remove credit"
              onClick={() => setCredits(xs => xs.filter((_, j) => j !== i))}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
      </div>
    </FormSection>
  )
}

// ─── Tracklist ────────────────────────────────────────────────────────────────

export interface Track {
  id:       string
  side:     string  // "A", "B", …
  title:    string
  duration: string
  linked?:  boolean
}

export const DEFAULT_TRACKS: Track[] = [
  { id: "1", side: "A", title: "", duration: "" },
  { id: "2", side: "A", title: "", duration: "" },
  { id: "3", side: "B", title: "", duration: "" },
]

function TracklistSection({
  tracks, setTracks, linked, format,
}: {
  format: (typeof FORMATS)[RecordKind]
  tracks: Track[]
  setTracks: React.Dispatch<React.SetStateAction<Track[]>>
  /** When linked, tracks come from the release database — rows are read-only
   *  and the add/remove affordances are hidden. */
  linked: boolean
}) {
  // Disks are derived from the flat `tracks` array — each side filters the
  // same source. This lets the parent prefill the whole tracklist in one go
  // when the user links an existing release.
  const sides = useMemo(() => {
    const byS: Record<string, Track[]> = {}
    tracks.forEach(t => {
      (byS[t.side] ??= []).push(t)
    })
    return byS
  }, [tracks])
  const sideKeys = Object.keys(sides).sort()
  const hasDiskB = sideKeys.includes("B")

  function updateTrack(id: string, patch: Partial<Track>) {
    setTracks(xs => xs.map(x => (x.id === id ? { ...x, ...patch } : x)))
  }
  function removeTrack(id: string) {
    setTracks(xs => xs.filter(x => x.id !== id))
  }
  function addTrack(side: string) {
    setTracks(xs => [...xs, { id: crypto.randomUUID(), side, title: "", duration: "" }])
  }

  /** Reorder: move `sourceId` before `targetId`. If the drop target is on a
   *  track of a different side, the moved track adopts the target's side so
   *  the disks stay consistent. */
  const [draggingId, setDraggingId] = useState<string | null>(null)
  function reorder(sourceId: string, targetId: string) {
    if (sourceId === targetId) return
    setTracks(xs => {
      const src  = xs.find(t => t.id === sourceId)
      const dst  = xs.find(t => t.id === targetId)
      if (!src || !dst) return xs
      const without = xs.filter(t => t.id !== sourceId)
      const idx     = without.findIndex(t => t.id === targetId)
      const moved   = { ...src, side: dst.side }
      return [...without.slice(0, idx), moved, ...without.slice(idx)]
    })
  }

  // `draggable` only while a row's grip is held, or selecting text in a title
  // would start a drag.
  const [armedId, setArmedId] = useState<string | null>(null)

  // `renderRow` and `renderDisk` are called, not mounted as components. They
  // were components defined in here, so every keystroke made a new type, React
  // remounted the rows, and the field lost focus after one letter.
  function renderRow({
    track, index, onChange, onRemove,
  }: {
    track: Track
    index: number
    onChange: (t: Track) => void
    onRemove: () => void
  }) {
    const isDragging = draggingId === track.id
    return (
      <div
        key={track.id}
        draggable={!linked && armedId === track.id}
        onDragStart={e => {
          e.dataTransfer.effectAllowed = "move"
          e.dataTransfer.setData("text/plain", track.id)
          setDraggingId(track.id)
        }}
        onDragEnd={() => {
          setDraggingId(null)
          setArmedId(null)
        }}
        onDragOver={e => {
          if (draggingId && draggingId !== track.id) {
            e.preventDefault()
            e.dataTransfer.dropEffect = "move"
          }
        }}
        onDrop={e => {
          e.preventDefault()
          const src = e.dataTransfer.getData("text/plain") || draggingId
          if (src) reorder(src, track.id)
          setDraggingId(null)
          setArmedId(null)
        }}
        className={cn(
          "flex items-center gap-2 py-2 rounded-md transition-colors",
          isDragging && "opacity-40",
          !linked && "hover:bg-muted/40",
        )}
      >
        {!linked && (
          <GripVertical
            onMouseDown={() => setArmedId(track.id)}
            onMouseUp={() => setArmedId(null)}
            className="size-4 text-muted-foreground/60 cursor-grab shrink-0 active:cursor-grabbing"
          />
        )}
        <span className="w-6 text-xsmall text-muted-foreground tabular-nums text-right">
          {index + 1}
        </span>
        {/* One disc: its number on every row says nothing. */}
        {!(format.onePart && !hasDiskB) && (
          <span className="w-6 text-xsmall text-muted-foreground text-center">
            {format.onePart ? (track.side === "A" ? 1 : 2) : track.side}
          </span>
        )}
        <Input
          placeholder="Individual Track name"
          value={track.title}
          onChange={e => onChange({ ...track, title: e.target.value })}
          className="flex-1"
          disabled={linked}
        />
        <Input
          placeholder="00:00"
          value={track.duration}
          onChange={e => onChange({ ...track, duration: e.target.value })}
          className="w-[96px] tabular-nums text-center"
          disabled={linked}
        />
        {track.linked && (
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-1 text-2xsmall text-muted-foreground shrink-0">
            <Link2 className="size-3" />
            Linked
          </span>
        )}
        {!linked && (
          <Button variant="ghost" size="icon-sm" onClick={onRemove}>
            <X className="size-4" />
          </Button>
        )}
      </div>
    )
  }

  function renderDisk(label: string, side: string) {
    const items = sides[side] ?? []
    return (
      <div className="flex flex-col">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-small font-medium text-foreground">{format.parts[label === "A" ? 0 : 1]}</span>
        </div>
        <div className="flex flex-col divide-y divide-border">
          {items.map((t, i) => renderRow({
            track: t,
            index: i,
            onChange: u => updateTrack(t.id, u),
            onRemove: () => removeTrack(t.id),
          }))}
        </div>
        {!linked && (
          <Button
            variant="ghost"
            size="sm"
            className="self-start -ml-3 mt-1"
            onClick={() => addTrack(side)}
          >
            <Plus className="size-4" />
            Add Track
          </Button>
        )}
      </div>
    )
  }

  return (
    <FormSection title="Tracklist">
      {sideKeys.map((k, i) => (
        <div key={k} className={i > 0 ? "pt-6" : undefined}>
          {renderDisk(k, k)}
        </div>
      ))}

      {!linked && !hasDiskB && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start -ml-3"
          onClick={() => addTrack("B")}
        >
          <Plus className="size-4" />
          {format.addPart}
        </Button>
      )}
    </FormSection>
  )
}

// ─── Pricing & Inventory ──────────────────────────────────────────────────────

// `price` and the price mode are lifted: publishing hands them to the buyer
// side, where they decide whether the dialog shows a price or asks for one.
function PricingInventorySection({ price, setPrice, nameYourPrice, setNameYourPrice, stock, setStock }: {
  stock: string; setStock: (v: string) => void
  price: string; setPrice: (v: string) => void
  nameYourPrice: boolean; setNameYourPrice: (v: boolean) => void
}) {
  const [currency, setCurrency] = useState("USD")
  const [sku,      setSku]      = useState("")
  const [showMore, setShowMore] = useState(true)

  return (
    <FormSection title="Pricing & Inventory">
      {/* Single-column layout — price, stock, optional extras all stack
           flush to match the rest of the form's rhythm. */}
      <FormItem className="gap-2">
        {/* Header row — label left, "Let fans pay more if they want" switch
             right. Flipping the switch turns "Price" into "Minimum Price". */}
        <div className="flex items-center justify-between">
          <FormLabel>{nameYourPrice ? "Minimum Price" : "Price"}</FormLabel>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <span className="text-xsmall text-muted-foreground font-normal">
              Let fans pay more if they want
            </span>
            <Switch
              checked={nameYourPrice}
              onCheckedChange={setNameYourPrice}
            />
          </label>
        </div>
        <FormControl><InputSelect
          placeholder={nameYourPrice ? "0.00 (leave blank for free)" : "1.00"}
          value={price}
          onChange={e => setPrice(e.target.value)}
          selectValue={currency}
          onSelectChange={setCurrency}
          options={CURRENCIES}
        /></FormControl>
        <SellerShare price={price} currency={currency} />
      </FormItem>

      <Field label="Stock Quantity" hint={`Buyers see how many are left once there are ${LOW_STOCK} or fewer.`}>
        <Input
          placeholder="Available units"
          value={stock}
          onChange={e => setStock(e.target.value)}
          inputMode="numeric"
        />
      </Field>

      {showMore && (
        <>
          <Field label="Stock Keeping Number">
            <Input
              placeholder="Enter SKU"
              value={sku}
              onChange={e => setSku(e.target.value)}
            />
          </Field>
        </>
      )}

      <Button
        variant="ghost"
        size="sm"
        className="self-start -ml-3"
        onClick={() => setShowMore(s => !s)}
      >
        {showMore ? "Show less" : "Show more"}
      </Button>
    </FormSection>
  )
}

// ─── Shipping ─────────────────────────────────────────────────────────────────

function ShippingSection({ listingTitle, kind }: { listingTitle: string; kind: RecordKind }) {
  // A listing ships at the shop's rates for its product type, set once
  // under Shop settings › Shipping (see lib/shipping): the rate its type is
  // in — alone or grouped with others — or "Everything else". So the switch
  // says "your shop's rates", not "Vinyl rates": Vinyl may share its rate,
  // or have none of its own.
  //
  // One that ships differently — a box set, a 10" with a hard mailer — turns
  // the switch off and gets its own copy of the table. There it can change
  // PRICES and switch off ZONES it does not go to. It cannot add a zone:
  // zones are the shop's, one list for everything, or nobody could say where
  // the shop ships.
  //
  // And the other way round: rates worked out here can be made the shop's.
  // Asked for, never assumed — a button, then a dialog that says which rate
  // changes and how many other products it carries with it. A seller pricing
  // one odd parcel must not be asked on every save whether that is the new
  // rule; a seller who has just found the right numbers should not have to
  // retype them in Settings.
  const { shipping, applyShipping, profile } = useShopSettings()
  const [useTypeRates, setUseTypeRates] = useState(true)
  const [ownRates, setOwnRates] = useState<ZoneRates>(() => ratesFor(shipping, kind))
  const [excluded, setExcluded] = useState<string[]>([])
  const [confirming, setConfirming] = useState(false)
  const { add: toast } = useToast()

  const group = shipping.groups.find(g => g.types.includes(kind))
  const rateName = group ? typeNames(group.types) : "everything else"
  const others = (group ? group.types : PRODUCT_CATEGORIES.filter(c => !shipping.groups.some(g => g.types.includes(c))))
    .reduce((n, t) => n + (PRODUCT_COUNT[t] ?? 0), 0)
  const differs = JSON.stringify(ownRates) !== JSON.stringify(ratesFor(shipping, kind))

  const applyToShop = () => {
    const before = ratesFor(shipping, kind)
    const write = (rates: ZoneRates) => (s: ShippingSettings): ShippingSettings => group
      ? { ...s, groups: s.groups.map(g => (g.id === group.id ? { ...g, rates } : g)) }
      : { ...s, baseRates: rates }
    /* Taken over means SAVED. The dialog asked, the seller said yes; a
       second "Save changes" over in Shop settings would be the same question
       again, in a place they are not looking ("when I say take this over I
       expect it to be taken over, not that I have to save it again"). So
       the change goes into the shop's settings and its saved baseline
       together (`applyShipping`), and what is owed instead is a NOTICE: a
       toast that names the rate, says it is saved, and offers Undo. */
    // What exactly changed, in words — for the notice Settings keeps.
    const symbol = SHOP_CURRENCIES[profile.currency]?.symbol ?? "US$"
    const changes = shippingChanges(shipping, write(ownRates)(shipping), symbol)
    applyShipping(write(ownRates), {
      source: `the listing "${listingTitle}"`, changes,
      rateId: group ? group.id : "base", before,
    })
    // Back on the shop's rates — they are these now. Unless this product
    // also skips a zone: that part is its own and stays.
    const wasCustom = !useTypeRates
    if (excluded.length === 0) setUseTypeRates(true)
    setConfirming(false)
    toast({
      type: "success",
      title: `Rate for ${rateName} updated`,
      description: "Saved in Shop settings.",
      data: {
        actionLabel: "Undo",
        // Undo also takes the notice away: there is nothing left to notice.
        onAction: () => { applyShipping(write(before), null); if (wasCustom) setUseTypeRates(false) },
      },
    } as never)
  }

  return (
    <FormSection title="Shipping">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <Label htmlFor="use-type-rates" className="cursor-pointer">
            Use your shop's shipping rates
          </Label>
          <p className="text-xsmall text-muted-foreground">
            The rates set in Shop settings, and they follow when you change
            them there. Turn off to set prices for this product only, or to
            stop shipping it to a zone.
          </p>
        </div>
        <Switch
          id="use-type-rates"
          checked={useTypeRates}
          onCheckedChange={(v) => {
            if (!v) { setOwnRates(ratesFor(shipping, kind)); setExcluded([]) }
            setUseTypeRates(v)
          }}
        />
      </div>

      <RatesTable
        zones={shipping.zones}
        shipsEverywhereElse={shipping.shipsEverywhereElse}
        rates={useTypeRates ? ratesFor(shipping, kind) : ownRates}
        currencySymbol={SHOP_CURRENCIES[profile.currency]?.symbol ?? "US$"}
        onChange={setOwnRates}
        readOnly={useTypeRates}
        excluded={useTypeRates ? undefined : excluded}
        onExcludedChange={setExcluded}
      />

      {/* Only with prices that differ from the shop's: there is nothing to
          take over otherwise. */}
      {!useTypeRates && differs && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xsmall text-muted-foreground">
            These prices apply to this product only.
          </p>
          <Button variant="outline" size="sm" onClick={() => setConfirming(true)}>
            Use these rates for all {rateName}
          </Button>
        </div>
      )}

      {/* A Dialog, not an AlertDialog: its action is fixed to the destructive
          button, and changing a rate deletes nothing. */}
      <Dialog open={confirming} onOpenChange={setConfirming}>
        {/* `max-w-lg` and a short decline label: at `max-w-md` the two lg
            buttons ("Keep for this product only" + "Change rate") were wider
            than the dialog and the primary one was cut off. */}
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Change your rate for {rateName}?</DialogTitle>
            <DialogDescription>
              This changes the prices for {rateName} in Shop settings.{" "}
              {others > 0
                ? `${others} ${others === 1 ? "product ships" : "products ship"} at that rate and will change with it.`
                : "No other product uses that rate yet."}
              {excluded.length > 0 && " The zones switched off here stay off for this product only."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button size="lg" variant="outline" />}>This product only</DialogClose>
            <Button size="lg" onClick={applyToShop}>Change rate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </FormSection>
  )
}

// ─── About this record ────────────────────────────────────────────────────────
//
// Everything a buyer reads about the object itself, in one place and next to
// its pictures. It was spread over three sections (variant up top, the download
// code under Pricing, the description near the end) and no buyer ever saw any
// of it. All optional, and built so that most of it is a tap: common variants
// are chips that write into the field, the digital version is on by itself once
// a release is linked (and only then: it goes to the buyer's library, so there
// is no download code to type, share or leak), and the shipping time is the one chosen last time. The
// box at the end is the buyer's own view of it (`ProductFacts`), not a mock-up.

const SHIPS_IN_KEY = "muza:ships-in"

function lastShipsIn(): string {
  try { return window.localStorage.getItem(SHIPS_IN_KEY) ?? "3 to 5 days" } catch { return "3 to 5 days" }
}

const parts = (variant: string) => variant.split(",").map(v => v.trim()).filter(Boolean)
const count = (typed: string) => Number(typed.replace(/\D/g, "")) || undefined

function AboutRecordSection({
  description, setDescription, variant, setVariant, edition, setEdition,
  digital, setDigital, shipsIn, setShipsIn, release, details, variants,
}: {
  variants: string[]
  description: string; setDescription: (v: string) => void
  variant: string; setVariant: (v: string) => void
  edition: string; setEdition: (v: string) => void
  digital: boolean; setDigital: (v: boolean) => void
  shipsIn: string; setShipsIn: (v: string) => void
  release: ExistingRelease | null
  /** What will be published, for the preview. */
  details: ProductDetails
}) {
  const chosen = parts(variant)
  return (
    <FormSection title="About this record">
      <Field label="Description (optional)">
        <Textarea
          placeholder="What makes this record special? For example the pressing, the artwork or what else is in the sleeve."
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={3}
        />
      </Field>

      <Field label="Variant (optional)">
        <FormControl>
          <Input placeholder={`e.g. ${variants.slice(0, 2).join(", ")}`} value={variant} onChange={e => setVariant(e.target.value)} />
        </FormControl>
        <ChipGroup>
          {variants.map(v => {
            const on = chosen.some(c => c.toLowerCase() === v.toLowerCase())
            return (
              <Chip
                key={v} selected={on} aria-pressed={on} activeStyle="outline"
                onClick={() => setVariant((on ? chosen.filter(c => c.toLowerCase() !== v.toLowerCase()) : [...chosen, v]).join(", "))}
              >
                {v}
              </Chip>
            )
          })}
        </ChipGroup>
      </Field>

      <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
        <Field label="Limited edition (optional)" hint="How many copies were made.">
          <Input placeholder="e.g. 500" value={edition} onChange={e => setEdition(e.target.value)} inputMode="numeric" />
        </Field>
        <FormItem className="gap-2">
          <Label htmlFor="ships-in">Ships in</Label>
          <Select value={shipsIn} onValueChange={v => {
            if (!v) return
            setShipsIn(String(v))
            try { window.localStorage.setItem(SHIPS_IN_KEY, String(v)) } catch { /* private mode */ }
          }}>
            <SelectTrigger id="ships-in" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {SHIPS_IN.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
          <FormDescription>
            {details.preorder ? "Buyers see the pre-order date instead." : "Your next listing starts with this."}
          </FormDescription>
        </FormItem>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <Label htmlFor="include-digital" className="cursor-pointer">Include the digital version</Label>
          <p className="text-xsmall text-muted-foreground">
            {release
              ? `${release.title} is added to the buyer's Muza library after payment.`
              : "Only for releases on Muza. Link yours above to include it."}
          </p>
        </div>
        <Switch id="include-digital" checked={digital && !!release} disabled={!release} onCheckedChange={setDigital} />
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-6">
        <p className="text-small text-foreground">What buyers see</p>
        {details.description && <p className="text-small text-muted-foreground text-pretty whitespace-pre-line">{details.description}</p>}
        <ProductFacts product={details} />
      </div>
    </FormSection>
  )
}

// ─── Visibility & Publishing ──────────────────────────────────────────────────

function VisibilityPublishingSection({
  sellerName, preorder, setPreorder, preDate, setPreDate,
}: {
  /** Lifted: buyers read both. */
  preorder: boolean; setPreorder: (v: boolean) => void
  preDate: Date | undefined; setPreDate: (v: Date | undefined) => void
  /** Whose shop the product goes into. */
  sellerName: string
}) {
  const [isPublic,   setIsPublic]       = useState(true)
  const [showOnShop, setShowOnShop]     = useState(true)
  const [scheduled,  setScheduled]      = useState(false)
  const [scheduleDate, setScheduleDate] = useState<Date | undefined>(undefined)
  const [scheduleTime, setScheduleTime] = useState("")
  const [preTime,    setPreTime]        = useState("")

  return (
    <FormSection title="Visibility & Publishing">
      <div className="flex items-center gap-3">
        <Switch id="public" checked={isPublic} onCheckedChange={setIsPublic} />
        <Label htmlFor="public" className="cursor-pointer">
          Public · anyone can find this listing
        </Label>
      </div>

      <div className="flex items-center gap-3">
        <Switch id="show-on-shop" checked={showOnShop} onCheckedChange={setShowOnShop} />
        <Label htmlFor="show-on-shop" className="cursor-pointer">
          Show in the {sellerName} shop
        </Label>
      </div>

      <ScheduleRow
        id="schedule"
        label="Schedule for later"
        enabled={scheduled}
        onToggle={setScheduled}
        date={scheduleDate}
        onDateChange={setScheduleDate}
        time={scheduleTime}
        onTimeChange={setScheduleTime}
      />

      <ScheduleRow
        id="preorder"
        label="Available for pre-order"
        enabled={preorder}
        onToggle={setPreorder}
        date={preDate}
        onDateChange={setPreDate}
        time={preTime}
        onTimeChange={setPreTime}
      />
    </FormSection>
  )
}

function ScheduleRow({
  id, label, enabled, onToggle,
  date, onDateChange, time, onTimeChange,
}: {
  id: string
  label: string
  enabled: boolean
  onToggle: (v: boolean) => void
  date: Date | undefined
  onDateChange: (v: Date | undefined) => void
  time: string
  onTimeChange: (v: string) => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Switch id={id} checked={enabled} onCheckedChange={onToggle} />
        <Label htmlFor={id} className="cursor-pointer">{label}</Label>
      </div>
      {enabled && (
        <div className="grid grid-cols-2 gap-4 pl-11">
          <Field label="Date">
            <DatePicker value={date} onChange={onDateChange} placeholder="Pick a date" />
          </Field>
          <Field label="Time">
            <Input
              type="time"
              value={time}
              onChange={e => onTimeChange(e.target.value)}
            />
          </Field>
        </div>
      )}
    </div>
  )
}

// ─── VinylCreateListing ───────────────────────────────────────────────────────

function seedImages(id: string): ListingImage[] {
  return ["front", "back", "record"].map(side => ({
    id: `${id}-${side}`,
    src: `https://picsum.photos/seed/${id}-${side}/800/800`,
    name: `${side}.jpg`,
  }))
}

export interface VinylDraft {
  kind:     RecordKind
  id?:      string
  title:    string
  type:     ReleaseType
  year:     string
  variant:  string
  /** Cover first, in the order set in Images. */
  images?:  ListingImage[]
  /** Fixed price or the minimum, as typed (USD). */
  price?:   string
  /** The first main artist — whose page the product is listed on. */
  artist?:  string
  /** The managed shop it is sold by. */
  sellerId?: string
  nameYourPrice?: boolean
  linkedSong?: ShopProduct["linkedSong"]
  /** What buyers read about the record. */
  details?: ProductDetails
}

interface VinylCreateListingProps {
  kind:     RecordKind
  mode:     "create" | "edit"
  initial?: Partial<VinylDraft>
  onCancel: () => void
  onSave:   (draft: VinylDraft) => void
  onPublish:(draft: VinylDraft) => void
}

export function VinylCreateListing({
  mode, kind, initial, onCancel, onSave, onPublish,
}: VinylCreateListingProps) {
  const format = FORMATS[kind]
  const [linkedRelease, setLinkedRelease] = useState<ExistingRelease | null>(null)
  const [title,   setTitle]   = useState(initial?.title ?? "")
  const [type,    setType]    = useState<ReleaseType>(initial?.type ?? "Album")
  const [year,    setYear]    = useState(initial?.year ?? "")
  const [variant, setVariant] = useState(initial?.variant ?? "")
  const [description, setDescription] = useState("")
  const [edition, setEdition] = useState("")
  const [stock,   setStock]   = useState("")
  const [digital, setDigital] = useState(false)
  const [shipsIn, setShipsIn] = useState(lastShipsIn)
  const [preorder, setPreorder] = useState(false)
  const [preDate, setPreDate] = useState<Date | undefined>(undefined)
  const details: ProductDetails = {
    description: description.trim() || undefined,
    variant: parts(variant).join(", ") || undefined,
    edition: count(edition), stock: count(stock),
    includesDigital: digital && !!linkedRelease, shipsIn,
    // Noon, so the day stays the same in every time zone.
    preorder: preorder ? { ships: preDate && new Date(preDate.getFullYear(), preDate.getMonth(), preDate.getDate(), 12).toISOString() } : undefined,
  }
  const { shop } = useShopSettings()
  const [seller, setSeller] = useState<ManagedShop>(shop)
  const ownArtist = seller.kind === "artist" ? seller.name : null
  // Starts with the seller when that is an artist. The rest are typed in, or
  // pulled from a linked release.
  const [mainArtists, setMainArtists] = useState<string[]>(ownArtist ? [ownArtist] : [])
  const [tracks,  setTracks]  = useState<Track[]>(() => format.onePart ? DEFAULT_TRACKS.map(t => ({ ...t, side: "A" })) : DEFAULT_TRACKS)
  // Editing an existing product opens with its pictures; a new one is empty.
  const [images,  setImages]  = useState<ListingImage[]>(() => initial?.id ? seedImages(initial.id) : [])
  const [musicians, setMusicians] = useState<ReleaseMusician[]>([])

  const [price,   setPrice]   = useState("1.00")
  const [nameYourPrice, setNameYourPrice] = useState(false)
  // The release this pressing is of, when picked from the catalogue. Its
  // first track becomes the product's play row: the buyer can listen first.
  const linked = linkedRelease !== null
  // What the form held before linking, so unlinking gives it back instead of
  // leaving somebody else's artist and tracklist behind.
  const beforeLink = useRef<(() => void) | null>(null)
  // The release's own editor, opened over the listing. It is the one place a
  // release is changed, so what is saved there is the release: the stream and
  // every product linked to it read the same record.
  const [editingRelease, setEditingRelease] = useState(false)
  const editable: EditableRelease | null = linkedRelease && {
    id: linkedRelease.value, cover: linkedRelease.cover, title: linkedRelease.title,
    artist: linkedRelease.artist, year: linkedRelease.year, type: linkedRelease.type,
    tracks: linkedRelease.tracks.length, status: "public",
    trackList: linkedRelease.tracks.map(t => ({ title: t.title, duration: t.duration })),
    musicians: linkedRelease.musicians,
    // The seller's own upload, so its details are theirs to correct.
    isNew: true,
  }
  const draft: VinylDraft = {
    id: initial?.id, kind, title, type, year, variant, details, images, price, nameYourPrice,
    artist: mainArtists[0], sellerId: seller.id,
    linkedSong: linked && linkedRelease?.tracks[0] ? {
      title: linkedRelease.tracks[0].title, artist: linkedRelease.artist,
      album: linkedRelease.title, year: linkedRelease.year, cover: linkedRelease.cover,
      duration: linkedRelease.tracks[0].duration,
    } : undefined,
  }

  function handleLinkedRelease(r: ExistingRelease) {
    beforeLink.current = () => {
      setTitle(title); setType(type); setYear(year)
      setMainArtists(mainArtists); setTracks(tracks); setMusicians(musicians); setDigital(digital)
    }
    setLinkedRelease(r)
    setDigital(true)
    setTitle(r.title)
    setMusicians(r.musicians)
    setYear(String(r.year))
    setMainArtists([r.artist])
    setTracks(
      r.tracks.map((t, i) => ({
        id:       `linked-${r.value}-${i}`,
        side:     format.onePart ? "A" : t.side,
        title:    t.title,
        duration: t.duration,
        linked:   true,
      })),
    )
    const typeMap: Record<ExistingRelease["type"], ReleaseType> = {
      album:  "Album",
      single: "Single",
      ep:     "EP",
    }
    setType(typeMap[r.type])
  }

  /** Another seller keeps the form. Only what belonged to the last one goes:
   *  its own name as the artist, and a linked release that is not the new
   *  seller's. */
  function handleSeller(next: ManagedShop) {
    if (linkedRelease && releasesOf(next).some(r => r.value === linkedRelease.value)) {
      setSeller(next)
      return
    }
    if (linkedRelease) handleUnlink()
    setMainArtists(xs => withSeller(xs, next))
    setSeller(next)
  }

  function handleUnlink() {
    setLinkedRelease(null)
    beforeLink.current?.()
    // The seller may have changed since the names were put aside.
    setMainArtists(xs => withSeller(xs, seller))
    beforeLink.current = null
  }

  const KindIcon = TYPE_ICON[kind]
  const heading = mode === "create" ? "Create Listing" : "Edit Listing"

  return (
    <div className="flex flex-col">

      {/* ── Top bar ──────────────────────────────────────────────────────
           Back-arrow icon-button on the left replaces the old "Cancel"
           button. The seller is in a focused sub-flow (tabs above are
           intentionally hidden); the arrow communicates "step out and
           go back" more clearly than a generic Cancel, and matches the
           same affordance used on the buyer-side purchase-detail page.

           Sticky, because the form is long and the way out is up here: at
           the end of Visibility & Publishing there was no action in sight.
           The layout meant this bar to stay put with the body scrolling
           under it (`h-full overflow-hidden` + an `overflow-auto` body), but
           nothing above gives the editor a height, so the page scrolled and
           took the bar with it. Sticky works against whichever ancestor
           scrolls, so it does not depend on that height.

           `--topbar-shift`: in Studio the app's top bar slides away on a
           scroll down (see the shell, home.tsx), and anything stuck under it
           has to follow. With plain `top-0` this bar stayed 54px down and the
           form scrolled through the gap above it. */}
      {/* On a phone the bar is two lines and does NOT stick: back, title
          and type on the first, the two actions sharing the second. As one
          sticky row it had no room — the title wrapped, "Save draft" ran off
          the right edge — and it stuck at the same `top` as the phone's own
          sticky header, underneath it. From `sm` up it is the one sticky row
          described above. */}
      <div className="z-20 flex shrink-0 flex-col gap-4 border-b border-border bg-background px-page pt-4 pb-4 sm:sticky sm:top-(--topbar-shift,0px) sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:pt-8 sm:pb-6 sm:transition-[top] sm:duration-200 sm:ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="ghost" size="icon-sm" onClick={onCancel} aria-label="Back to products">
            <ArrowLeft className="size-4" />
          </Button>
          <h1 className="min-w-0 truncate text-xlarge font-medium text-foreground">{heading}</h1>
          <Badge variant="secondary"><KindIcon />{TYPE_LABEL[kind]}</Badge>
        </div>
        {/* The two actions split the row on a phone (`*:flex-1`) and take
            their own width from `sm`. */}
        <div className="flex items-center gap-3 *:flex-1 sm:*:flex-none">
          <Button size="lg" variant="outline" onClick={() => onSave(draft)}>Save draft</Button>
          <SellerSettings seller={seller}>
            <PublishButton mode={mode} onPublish={() => onPublish(draft)} />
          </SellerSettings>
        </div>
      </div>

      {/* ── Form body ────────────────────────────────────────────────── */}
      <div className="flex-1">
        <div className="max-w-[720px] mx-auto px-8 py-10 flex flex-col gap-6">
          <SellAsSection seller={seller} onChange={handleSeller} locked={mode === "edit"} />
          <ReleaseInformationSection
            title={title}    onTitleChange={setTitle}
            type={type}      onTypeChange={setType}
            year={year}      onYearChange={setYear}
            seller={seller}
            release={linkedRelease}
            onLink={handleLinkedRelease}
            onUnlink={handleUnlink}
            onEditRelease={() => setEditingRelease(true)}
            issue={format.issue}
          />
          <ImageUploadSection images={images} setImages={setImages} />
          <AboutRecordSection
            description={description} setDescription={setDescription}
            variant={variant} setVariant={setVariant}
            edition={edition} setEdition={setEdition}
            digital={digital} setDigital={setDigital}
            shipsIn={shipsIn} setShipsIn={setShipsIn}
            release={linkedRelease}
            details={details}
            variants={format.variants}
          />
          <ArtistsCreditsSection
            mainArtists={mainArtists}
            setMainArtists={setMainArtists}
            ownArtist={ownArtist}
            musicians={musicians}
            setMusicians={setMusicians}
            linked={linked}
          />
          <TracklistSection tracks={tracks} setTracks={setTracks} linked={linked} format={format} />
          <PricingInventorySection price={price} setPrice={setPrice} nameYourPrice={nameYourPrice} setNameYourPrice={setNameYourPrice} stock={stock} setStock={setStock} />
          <SellerSettings seller={seller}>
            <ShippingSection kind={kind} listingTitle={title.trim() || `Untitled ${TYPE_LABEL[kind]}`} />
          </SellerSettings>
          <VisibilityPublishingSection sellerName={seller.name} preorder={preorder} setPreorder={setPreorder} preDate={preDate} setPreDate={setPreDate} />
        </div>
      </div>
      <EditReleaseDialog
        release={editable}
        open={editingRelease && linked}
        initialTab="general"
        onOpenChange={setEditingRelease}
        onSave={patch => {
          if (!linkedRelease) return
          // The pressing's year follows only while it was still the release's.
          if (year === String(linkedRelease.year)) setYear(String(patch.year))
          const releaseTracks = linkedRelease.tracks.map((t, i) => ({ ...t, ...patch.trackList[i] }))
          setLinkedRelease({ ...linkedRelease, title: patch.title, artist: patch.artist, year: patch.year, cover: patch.cover, tracks: releaseTracks, musicians: patch.musicians })
          setMusicians(patch.musicians)
          setTracks(ts => ts.map((t, i) => patch.trackList[i] ? { ...t, ...patch.trackList[i] } : t))
          setTitle(patch.title)
          setMainArtists(a => [patch.artist, ...a.slice(1)])
        }}
      />
    </div>
  )
}

// ─── Publish button (gated on shop-live) ─────────────────────────────────────
//
// Wraps the primary submit button with the shop-live check so creating
// a listing pre-onboarding gracefully degrades:
//   · Edit mode ("Save changes") — always enabled. Saving an existing
//     listing doesn't promote it; status stays as-is.
//   · Create mode ("Publish") — disabled when the shop isn't
//     live. A tooltip explains why and points back at the saved-draft
//     path. The disabled button has pointer-events:none on the
//     <button>, so we wrap it in a span trigger that captures hover.

function PublishButton({ mode, onPublish }: {
  mode:      "create" | "edit"
  onPublish: () => void
}) {
  const { isShopLive } = useShopSettings()
  const isCreate  = mode === "create"
  const disabled  = isCreate && !isShopLive
  const label     = isCreate ? "Publish" : "Save changes"

  const button = (
    <Button size="lg" onClick={onPublish} disabled={disabled}>
      {label}
    </Button>
  )

  if (!disabled) return button

  return (
    <TooltipProvider delay={200}>
      <Tooltip>
        <TooltipTrigger render={<span className="inline-flex *:flex-1" />}>
          {button}
        </TooltipTrigger>
        <TooltipContent side="bottom">
          Finish shop setup to publish. Save a draft in the meantime.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
