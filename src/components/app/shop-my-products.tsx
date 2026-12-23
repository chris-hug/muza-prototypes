"use client"

import React, { useState } from "react"
import { LOW_STOCK } from "@/lib/shop-product"
import {
  Globe, MoreHorizontal, Pencil, Copy, Trash2,
  Ghost, Disc3, Disc, CassetteTape, Shirt,
  Plus, Search, X, Package } from "lucide-react"
import { AlertCircle } from "lucide-react"
import { Alert, AlertTitle, AlertDescription, AlertAction } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { StatusBadge } from "@/components/ui/status-badge"
import { Button } from "@/components/ui/button"
import { BulkActionBar, BulkActionButton } from "@/components/ui/bulk-action-bar"
import { Checkbox } from "@/components/ui/checkbox"
import { ChipDismiss } from "@/components/ui/chip"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
  DialogFooter, DialogClose } from "@/components/ui/dialog"
import { RadioCard, RadioCardGroup } from "@/components/ui/radio-card"
import { ProductTypeBadge, TYPE_ICON, TYPE_LABEL } from "@/components/app/product-type-badge"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { filterTriggerCls, FilterChevron, FilterCount } from "@/components/ui/filter-button"
import { TableHead, SortHeader as TableSortHeader } from "@/components/ui/table"
import { useShopSettings } from "@/lib/shop-settings"
import { useReleaseLinks, type ReleaseLinks } from "@/lib/release-links"
import { useToast } from "@/components/ui/toast"
import { useSearchParams } from "react-router"

// ─── Types ────────────────────────────────────────────────────────────────────

type ProductType   = "Vinyl" | "Compact Disc" | "Cassette" | "Apparel" | "Other"
type ProductStatus = "public" | "private"
type SortKey       = "title" | "lastEdited" | "stock" | "price" | "sold"
type SortDir       = "asc" | "desc"

export interface Product {
  id:              string
  type:            ProductType
  status:          ProductStatus
  title:           string
  image:           string
  price:           number
  priceMode:       "fixed" | "min"
  stock:           number | null   // null = unlimited
  sold:            number
  shippingRegions: number
  muzaLink:        string | null
  lastEdited:      string
  variants?:       number
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const PIC = (seed: string) =>
  `https://picsum.photos/seed/${seed}/80/80`

export const PRODUCTS: Product[] = [
  { id: "1",  type: "Vinyl",        status: "public",  title: "City Lights",       image: PIC("citylights"),   price: 28, priceMode: "fixed", stock: 48,   sold: 142, shippingRegions: 3, muzaLink: "City Lights",        lastEdited: "2026-04-14" },
  { id: "2",  type: "Cassette",     status: "public",  title: "City Lights", image: PIC("cassette12"),   price: 14, priceMode: "fixed", stock: 30,   sold: 89,  shippingRegions: 2, muzaLink: "City Lights",        lastEdited: "2026-04-14" },
  { id: "3",  type: "Compact Disc", status: "public",  title: "Echoes of Tomorrow",     image: PIC("echoes"),       price: 16, priceMode: "fixed", stock: 65,   sold: 204, shippingRegions: 3, muzaLink: "Echoes of Tomorrow", lastEdited: "2026-03-28" },
  { id: "4",  type: "Compact Disc", status: "private", title: "Night Sessions",         image: PIC("nightsess"),    price: 16, priceMode: "fixed", stock: 20,   sold: 0,   shippingRegions: 3, muzaLink: "Night Sessions",     lastEdited: "2026-03-10" },
  { id: "5",  type: "Vinyl",        status: "public",  title: "Golden Hour",     image: PIC("goldenhour"),   price: 32, priceMode: "fixed", stock: 7,    sold: 318, shippingRegions: 2, muzaLink: "Golden Hour",        lastEdited: "2026-02-19" },
  { id: "6",  type: "Apparel",      status: "public",  title: "Logo Tee",               image: PIC("logotee"),      price: 30, priceMode: "fixed", stock: null, sold: 521, shippingRegions: 2, muzaLink: null,                 lastEdited: "2026-04-01", variants: 6 },
  { id: "7",  type: "Apparel",      status: "public",  title: "Golden Hour Hoodie",     image: PIC("hoodie77"),     price: 55, priceMode: "fixed", stock: 12,   sold: 76,  shippingRegions: 1, muzaLink: null,                 lastEdited: "2026-03-22", variants: 4 },
  { id: "8",  type: "Apparel",      status: "private", title: "Tour Cap",               image: PIC("tourcap"),      price: 25, priceMode: "min",   stock: 4,    sold: 38,  shippingRegions: 2, muzaLink: null,                 lastEdited: "2026-01-15", variants: 3 },
  { id: "9",  type: "Other",        status: "public",  title: "Limited Edition Poster", image: PIC("poster99"),     price: 18, priceMode: "fixed", stock: 3,    sold: 97,  shippingRegions: 2, muzaLink: null,                 lastEdited: "2026-04-10" },
  { id: "10", type: "Other",        status: "public",  title: "Enamel Pin Set",         image: PIC("pinset"),       price: 12, priceMode: "fixed", stock: 100,  sold: 183, shippingRegions: 3, muzaLink: null,                 lastEdited: "2026-02-05" },
  { id: "11", type: "Vinyl",        status: "public",  title: "Autumn Leaves",     image: PIC("autumnleaves"), price: 30, priceMode: "fixed", stock: 22,   sold: 67,  shippingRegions: 2, muzaLink: "Autumn Leaves",      lastEdited: "2026-03-15" },
  { id: "12", type: "Apparel",      status: "public",  title: "Jazz Club Hoodie",       image: PIC("jazzclub"),     price: 60, priceMode: "fixed", stock: 8,    sold: 34,  shippingRegions: 1, muzaLink: null,                 lastEdited: "2026-02-28", variants: 3 },
  { id: "13", type: "Other",        status: "public",  title: "Blue Note Enamel Pin",   image: PIC("bluenote"),     price: 10, priceMode: "fixed", stock: 150,  sold: 211, shippingRegions: 3, muzaLink: null,                 lastEdited: "2026-04-08" },

  { id: "14", type: "Vinyl",        status: "public",  title: "Kind of Blue",             image: PIC("kindofblue"),   price: 34, priceMode: "fixed", stock: 15,   sold: 94,  shippingRegions: 3, muzaLink: "Kind of Blue",        lastEdited: "2026-04-02" },
  { id: "15", type: "Vinyl",        status: "public",  title: "Blue Train",               image: PIC("bluetrain"),    price: 34, priceMode: "fixed", stock: 18,   sold: 78,  shippingRegions: 2, muzaLink: "Blue Train",          lastEdited: "2026-03-20" },
  { id: "16", type: "Vinyl",        status: "public",  title: "Giant Steps",              image: PIC("giantsteps"),   price: 36, priceMode: "fixed", stock: 10,   sold: 55,  shippingRegions: 2, muzaLink: "Giant Steps",         lastEdited: "2026-03-05" },
  { id: "17", type: "Vinyl",        status: "public",  title: "A Love Supreme",           image: PIC("lovesupreme"),  price: 38, priceMode: "fixed", stock: 5,    sold: 43,  shippingRegions: 2, muzaLink: "A Love Supreme",      lastEdited: "2026-02-14" },
  { id: "18", type: "Vinyl",        status: "public",  title: "Mingus Ah Um",             image: PIC("mingus"),       price: 32, priceMode: "fixed", stock: 12,   sold: 61,  shippingRegions: 3, muzaLink: "Mingus Ah Um",        lastEdited: "2026-02-08" },
  { id: "19", type: "Vinyl",        status: "public",  title: "Maiden Voyage",            image: PIC("maidenvoyage"), price: 30, priceMode: "fixed", stock: 9,    sold: 48,  shippingRegions: 2, muzaLink: "Maiden Voyage",       lastEdited: "2026-01-29" },
  { id: "20", type: "Vinyl",        status: "public",  title: "Speak No Evil",            image: PIC("speaknoevil"),  price: 34, priceMode: "fixed", stock: 14,   sold: 52,  shippingRegions: 2, muzaLink: "Speak No Evil",       lastEdited: "2026-01-12" },
  { id: "21", type: "Vinyl",        status: "public",  title: "Moanin'",                  image: PIC("moanin"),       price: 32, priceMode: "fixed", stock: 7,    sold: 37,  shippingRegions: 2, muzaLink: "Moanin'",             lastEdited: "2025-12-20" },
  { id: "22", type: "Vinyl",        status: "public",  title: "Modal Jazz",       image: PIC("modaljazz"),    price: 18, priceMode: "fixed", stock: 40,   sold: 129, shippingRegions: 2, muzaLink: "Modal Jazz",          lastEdited: "2026-04-11" },
  { id: "23", type: "Cassette",     status: "public",  title: "Kind of Blue",       image: PIC("kobcassette"),  price: 12, priceMode: "fixed", stock: 25,   sold: 72,  shippingRegions: 2, muzaLink: "Kind of Blue",        lastEdited: "2026-03-18" },
  { id: "24", type: "Cassette",     status: "public",  title: "Autumn Leaves",      image: PIC("alcassette"),   price: 12, priceMode: "fixed", stock: 20,   sold: 45,  shippingRegions: 2, muzaLink: "Autumn Leaves",       lastEdited: "2026-03-01" },
  { id: "25", type: "Compact Disc", status: "public",  title: "Modal Moods",                   image: PIC("modalmoods"),   price: 15, priceMode: "fixed", stock: 40,   sold: 88,  shippingRegions: 3, muzaLink: "Modal Moods",         lastEdited: "2026-02-22" },
  { id: "26", type: "Compact Disc", status: "public",  title: "Bossa Nova Midnight",           image: PIC("bossanova"),    price: 15, priceMode: "fixed", stock: 35,   sold: 102, shippingRegions: 3, muzaLink: "Bossa Nova Midnight",  lastEdited: "2026-02-10" },
  { id: "27", type: "Apparel",      status: "public",  title: "Blue Note Crewneck",            image: PIC("crewneck"),     price: 65, priceMode: "fixed", stock: 6,    sold: 28,  shippingRegions: 2, muzaLink: null,                  lastEdited: "2026-03-30", variants: 4 },
  { id: "28", type: "Apparel",      status: "public",  title: "Bebop Dad Hat",                 image: PIC("dadhat"),       price: 28, priceMode: "fixed", stock: 20,   sold: 59,  shippingRegions: 2, muzaLink: null,                  lastEdited: "2026-03-12", variants: 2 },
  { id: "29", type: "Apparel",      status: "public",  title: "Muza Jazz Scarf",               image: PIC("scarf"),        price: 35, priceMode: "fixed", stock: 15,   sold: 41,  shippingRegions: 1, muzaLink: null,                  lastEdited: "2026-02-25" },
  { id: "30", type: "Apparel",      status: "private", title: "Studio Fleece Jacket",          image: PIC("fleece"),       price: 90, priceMode: "fixed", stock: 4,    sold: 12,  shippingRegions: 1, muzaLink: null,                  lastEdited: "2026-01-08", variants: 3 },
  { id: "31", type: "Apparel",      status: "public",  title: "Night Cap",                     image: PIC("nightcap"),     price: 22, priceMode: "fixed", stock: 18,   sold: 63,  shippingRegions: 2, muzaLink: null,                  lastEdited: "2026-03-08", variants: 2 },
  { id: "32", type: "Other",        status: "public",  title: "Jazz Club Tote Bag",            image: PIC("totebag"),      price: 22, priceMode: "fixed", stock: 50,   sold: 134, shippingRegions: 2, muzaLink: null,                  lastEdited: "2026-04-06" },
  { id: "33", type: "Other",        status: "public",  title: "Vinyl Slipmat",                 image: PIC("slipmat"),      price: 20, priceMode: "fixed", stock: 80,   sold: 167, shippingRegions: 3, muzaLink: null,                  lastEdited: "2026-03-25" },
  { id: "34", type: "Other",        status: "public",  title: "Album Art Print — City Lights", image: PIC("printcl"),      price: 25, priceMode: "fixed", stock: 8,    sold: 73,  shippingRegions: 2, muzaLink: null,                  lastEdited: "2026-03-14" },
  { id: "35", type: "Other",        status: "public",  title: "Album Art Print — Golden Hour", image: PIC("printgh"),      price: 25, priceMode: "fixed", stock: 5,    sold: 61,  shippingRegions: 2, muzaLink: null,                  lastEdited: "2026-03-14" },
  { id: "36", type: "Other",        status: "public",  title: "Jazz Notebook",                 image: PIC("notebook"),     price: 16, priceMode: "fixed", stock: 200,  sold: 289, shippingRegions: 3, muzaLink: null,                  lastEdited: "2026-02-18" },
  { id: "37", type: "Other",        status: "public",  title: "Wax Seal Sticker Set",          image: PIC("stickers"),     price: 8,  priceMode: "fixed", stock: 300,  sold: 412, shippingRegions: 3, muzaLink: null,                  lastEdited: "2026-02-01" },
  { id: "38", type: "Other",        status: "public",  title: "Embroidered Jazz Patch",        image: PIC("patch"),        price: 9,  priceMode: "fixed", stock: 150,  sold: 188, shippingRegions: 3, muzaLink: null,                  lastEdited: "2026-01-20" },
  { id: "39", type: "Other",        status: "public",  title: "Canvas Tote — City Lights",     image: PIC("canvastote"),   price: 28, priceMode: "fixed", stock: 30,   sold: 95,  shippingRegions: 2, muzaLink: null,                  lastEdited: "2026-04-09" },
]

/** The products that carry music, so the ones a release can be linked to. */
export const MUSIC_PRODUCTS = PRODUCTS.filter(p =>
  p.type === "Vinyl" || p.type === "Compact Disc" || p.type === "Cassette")

/** The title of the release a product is linked to: the Studio's change if
 *  there is one, else the link the record came with. */
export function linkedReleaseTitle(p: Product, links: ReleaseLinks): string | null {
  return p.id in links ? links[p.id]?.title ?? null : p.muzaLink
}

// ─── Aggregated stats (consumed by parent views) ──────────────────────────────

/** How many products there are of each type — what a change to a type's
 *  shipping rate touches. */
export const PRODUCT_COUNT = PRODUCTS.reduce<Record<string, number>>(
  (acc, p) => ({ ...acc, [p.type]: (acc[p.type] ?? 0) + 1 }), {})

export const SHOP_STATS = {
  listings: PRODUCTS.length,
  orders:   PRODUCTS.reduce((sum, p) => sum + p.sold, 0) }

// ─── Config ───────────────────────────────────────────────────────────────────


// ─── Product type picker options ──────────────────────────────────────────────

interface ProductTypeOption {
  type:        ProductType
  icon:        React.ElementType
  description: string
}

const PRODUCT_TYPE_OPTIONS: ProductTypeOption[] = [
  { type: "Vinyl",        icon: Disc3,        description: "LPs, EPs, singles and limited pressings."      },
  { type: "Compact Disc", icon: Disc,         description: "Albums, EPs and special editions on CD."       },
  { type: "Cassette",     icon: CassetteTape, description: "Full releases and limited runs on tape."       },
  { type: "Apparel",      icon: Shirt,        description: "T-shirts, hoodies, longsleeves and more."      },
  { type: "Other",        icon: Ghost,        description: "Posters, zines, accessories or anything else." },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatPrice(p: Product) {
  const base = `US$\u00a0${p.price}`
  return p.priceMode === "min" ? `from ${base}` : base
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric" })
}

function sortProducts(products: Product[], key: SortKey, dir: SortDir): Product[] {
  return [...products].sort((a, b) => {
    let cmp = 0
    switch (key) {
      case "title":      cmp = a.title.localeCompare(b.title); break
      case "lastEdited": cmp = a.lastEdited.localeCompare(b.lastEdited); break
      case "stock":      cmp = (a.stock ?? Infinity) - (b.stock ?? Infinity); break
      case "price":      cmp = a.price - b.price; break
      case "sold":       cmp = a.sold - b.sold; break
    }
    return dir === "desc" ? -cmp : cmp
  })
}

// ─── Filter UI primitives ─────────────────────────────────────────────────────

function FilterClearAll({ onClear, label = "Clear all" }: { onClear: () => void; label?: string }) {
  return (
    <>
      <div className="-mx-1 my-1 h-px bg-border" />
      <button
        type="button"
        onClick={e => { e.stopPropagation(); onClear() }}
        className="flex w-full items-center justify-center rounded-lg px-2.5 py-1.5 text-xsmall text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
      >
        {label}
      </button>
    </>
  )
}

function RadioIndicator({ checked }: { checked: boolean }) {
  return (
    <span className={cn(
      "flex size-4 shrink-0 rounded-full border items-center justify-center transition-colors",
      checked ? "border-primary bg-primary" : "border-muted-foreground dark:bg-input/30",
    )}>
      {checked && <span className="size-1.5 rounded-full bg-primary-foreground" />}
    </span>
  )
}

// ─── StatusFilter ─────────────────────────────────────────────────────────────

function StatusFilter({ value, onChange }: {
  value:    ProductStatus | "all"
  onChange: (v: ProductStatus | "all") => void
}) {
  const active = value !== "all"
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={filterTriggerCls(active)}>
        Status
        <FilterChevron />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {(["public", "private"] as ProductStatus[]).map(s => (
          <div
            key={s}
            role="option"
            aria-selected={value === s}
            tabIndex={0}
            onClick={() => onChange(value === s ? "all" : s)}
            onKeyDown={e => { if (e.key === "Enter" || e.key === " ") onChange(value === s ? "all" : s) }}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xsmall text-foreground hover:bg-accent hover:text-accent-foreground transition-colors cursor-default select-none"
          >
            <RadioIndicator checked={value === s} />
            {s === "public" ? "Public" : "Private"}
          </div>
        ))}
        {active && <FilterClearAll onClear={() => onChange("all")} />}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// ─── TypeMultiSelect ──────────────────────────────────────────────────────────

function TypeMultiSelect({ selected, onChange }: {
  selected: Set<ProductType>
  onChange:  (next: Set<ProductType>) => void
}) {
  const toggle = (t: ProductType) => {
    const next = new Set(selected)
    if (next.has(t)) next.delete(t)
    else next.add(t)
    onChange(next)
  }

  const active = selected.size > 0

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={filterTriggerCls(active)}>
        Type
        <FilterCount count={selected.size} />
        <FilterChevron />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {(["Vinyl", "Compact Disc", "Cassette", "Apparel", "Other"] as ProductType[]).map(t => (
          <DropdownMenuItem
            key={t}
            onClick={() => toggle(t)}
            closeOnClick={false}
            className="text-foreground text-xsmall"
          >
            <Checkbox
              checked={selected.has(t)}
              onCheckedChange={() => {}}
              tabIndex={-1}
              className="pointer-events-none shrink-0 after:hidden"
            />
            {t}
          </DropdownMenuItem>
        ))}
        {active && <FilterClearAll onClear={() => onChange(new Set())} />}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// ─── Column layout ────────────────────────────────────────────────────────────

// Initial column widths (px) — TableHead manages resize from here via DOM
const COL = {
  checkbox: 40,
  cover:    60,
  title:    200,
  type:     88,
  status:   96,
  price:    80,
  stock:    72,
  sold:     72,
  muzaLink: 140,
  edited:   104,
  actions:  48 } as const

// ─── SortHeader ───────────────────────────────────────────────────────────────

/* The catalogued `SortHeader` from `ui/table`, wrapped to keep this view's
   prop shape (it passes a sort KEY and compares, rather than a boolean). */
function SortHeader({ label, sortKey: sk, activeSortKey, sortDir, onSort, style, className }: {
  label: string; sortKey: SortKey; activeSortKey: SortKey; sortDir: "asc" | "desc"
  onSort: (k: SortKey) => void; style?: React.CSSProperties; className?: string
}) {
  return (
    <TableSortHeader
      label={label}
      active={sk === activeSortKey}
      dir={sortDir}
      onClick={() => onSort(sk)}
      style={style}
      className={cn("shrink-0", className)}
    />
  )
}

// ─── ProductRow ───────────────────────────────────────────────────────────────

function ProductRow({ product, isSelected, onSelect, status, onStatusChange, onEdit }: {
  product:        Product
  isSelected:     boolean
  onSelect:       () => void
  status:         ProductStatus
  onStatusChange: (s: ProductStatus) => void
  onEdit:         () => void
}) {
  const [hovered, setHovered] = useState(false)
  const muzaLink   = linkedReleaseTitle(product, useReleaseLinks())
  const isLowStock = product.stock !== null && product.stock <= LOW_STOCK
  const isDimmed   = status === "private"

  return (
    <tr
      className={cn("border-b border-border transition-colors cursor-pointer", hovered || isSelected ? "bg-muted" : "bg-background")}
      style={{ height: 56 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Checkbox */}
      <td className="w-10 px-2 py-0">
        <div className={cn("flex items-center justify-center transition-opacity", hovered || isSelected ? "opacity-100" : "opacity-0 pointer-events-none")}>
          <Checkbox checked={isSelected} onCheckedChange={onSelect} onClick={e => e.stopPropagation()} className="after:hidden" />
        </div>
      </td>

      {/* Cover */}
      <td className="px-2 py-0" style={{ width: COL.cover }}>
        <div className={cn("rounded-xs bg-neutral-200 overflow-hidden transition-opacity art-edge", isDimmed && "opacity-50")} style={{ width: 44, height: 44 }}>
          <img src={product.image} alt={product.title} className="size-full object-cover" draggable={false} />
        </div>
      </td>

      {/* Title + variants */}
      <td className="px-4 py-0">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className={cn("text-xsmall font-normal truncate", isDimmed ? "text-muted-foreground" : "text-foreground")}>{product.title}</span>
          {product.variants !== undefined && <span className="text-2xsmall text-muted-foreground">{product.variants} variants</span>}
        </div>
      </td>

      {/* Type badge */}
      <td className="px-4 py-0">
        <ProductTypeBadge type={product.type} />
      </td>

      {/* Status */}
      <td className="px-4 py-0">
        <StatusBadge status={status} onStatusChange={onStatusChange} />
      </td>

      {/* Price */}
      <td className={cn("px-4 py-0 text-xsmall font-normal tabular-nums", isDimmed ? "text-muted-foreground" : "text-foreground")}>
        {formatPrice(product)}
      </td>

      {/* Stock */}
      <td className="px-4 py-0">
        {product.stock === null ? (
          <span className="text-xsmall font-normal text-muted-foreground tabular-nums">∞</span>
        ) : isLowStock ? (
          <span className="text-xsmall font-medium text-warning-ink tabular-nums">{product.stock}</span>
        ) : (
          <span className="text-xsmall font-normal text-muted-foreground tabular-nums">{product.stock}</span>
        )}
      </td>

      {/* Orders */}
      <td className="px-4 py-0 text-xsmall font-normal text-muted-foreground tabular-nums">
        {product.sold > 0 ? product.sold.toLocaleString() : <span className="text-muted-foreground/40">—</span>}
      </td>

      {/* Muza link */}
      <td className="px-4 py-0 text-xsmall text-muted-foreground max-w-0">
        <span className="block truncate">
          {product.type !== "Apparel" && muzaLink ? muzaLink : <span className="text-muted-foreground/40">—</span>}
        </span>
      </td>

      {/* Last edited */}
      <td className="px-4 py-0 text-xsmall font-normal text-muted-foreground tabular-nums whitespace-nowrap">
        {formatDate(product.lastEdited)}
      </td>

      {/* Actions */}
      <td className="px-2 py-0 text-right">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" className={cn("transition-opacity", hovered ? "opacity-100" : "opacity-0")} />}>
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onEdit}><Pencil className="size-4" />Edit</DropdownMenuItem>
            <DropdownMenuItem><Copy className="size-4" />Duplicate</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive"><Trash2 className="size-4" />Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  )
}

// ─── AddProductDialog ─────────────────────────────────────────────────────────

function AddProductDialog({ open, onOpenChange, onSelect }: {
  open: boolean; onOpenChange: (open: boolean) => void; onSelect: (type: ProductType) => void
}) {
  const [selected, setSelected] = useState<ProductType>("Vinyl")

  function handleConfirm() {
    onSelect(selected)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* The Dialog as it ships: only its width is set here. This used to
          re-pad the content (`p-8 gap-0 shadow-none`), re-set the title and
          description type, and pull the footer out with its own negative
          margins — a second dialog design living in one call site. */}
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Create listing</DialogTitle>
          <DialogDescription>Choose what you want to sell.</DialogDescription>
        </DialogHeader>

        <RadioCardGroup
          value={selected}
          onValueChange={v => setSelected(v as ProductType)}
        >
          {PRODUCT_TYPE_OPTIONS.map(opt => {
            const Icon = opt.icon
            return (
              <RadioCard
                key={opt.type}
                value={opt.type}
                selected={selected === opt.type}
                onSelect={() => setSelected(opt.type)}
                icon={<Icon />}
                title={opt.type}
                description={opt.description}
              />
            )
          })}
        </RadioCardGroup>

        <DialogFooter>
          <DialogClose render={<Button variant="outline" size="lg" />}>Cancel</DialogClose>
          <Button size="lg" onClick={handleConfirm}>Create listing</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** The types the listing editor covers. Not imported from it: it imports
 *  this file for the product counts. */
const RECORDS: ProductType[] = ["Vinyl", "Compact Disc", "Cassette"]

// ─── ShopMyProductsView ───────────────────────────────────────────────────────

export function ShopMyProductsView() {
  const [statuses,     setStatuses]     = useState<Record<string, ProductStatus>>(
    () => Object.fromEntries(PRODUCTS.map(p => [p.id, p.status]))
  )
  const [typeFilters,  setTypeFilters]  = useState<Set<ProductType>>(new Set())
  const [statusFilter, setStatusFilter] = useState<ProductStatus | "all">("all")
  const [searchQuery,  setSearchQuery]  = useState("")
  const [sortKey,      setSortKey]      = useState<SortKey>("lastEdited")
  const [sortDir,      setSortDir]      = useState<SortDir>("desc")
  const [selectedIds,  setSelectedIds]  = useState<Set<string>>(new Set())
  const [dialogOpen,   setDialogOpen]   = useState(false)
  // Editing state is lifted to the Shop hub — when the seller starts a
  // create/edit flow, the entire tab chrome above is swapped out for
  // the form. Local state would keep tabs visible (and editable
  // mid-form), which is what we explicitly don't want.

  // Publishing gate: sellers can draft / edit products freely, but
  // flipping a listing to `public` requires their shop to be live —
  // i.e. the onboarding checklist (profile, legal ack, tax residency,
  // shipping zones) must pass. Going PRIVATE is always allowed; only
  // promotions to public are gated.
  const { isShopLive, checklist, startEditing } = useShopSettings()
  const { add: toast } = useToast()
  const [, setParams] = useSearchParams()

  const goToSettings = () => {
    setParams(prev => {
      const next = new URLSearchParams(prev)
      next.set("page", "Shop")
      next.set("shop-tab", "settings")
      return next
    }, { replace: true })
  }

  function setProductStatus(id: string, s: ProductStatus) {
    if (s === "public" && !isShopLive) {
      const missing = [
        !checklist.profile   && "profile",
        !checklist.legalAck  && "legal acknowledgment",
        !checklist.residency && "tax residency",
        !checklist.shipping  && "shipping rates review",
      ].filter(Boolean).join(", ")
      toast({
        type: "warning",
        title: "Finish shop setup before publishing",
        description: `Missing: ${missing}. Open Settings to complete.`,
        data: { actionLabel: "Open settings", onAction: goToSettings } } as never)
      return
    }
    setStatuses(prev => ({ ...prev, [id]: s }))
  }

  function toggleSelect(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function handleSortChange(key: SortKey) {
    if (key === sortKey) setSortDir(d => d === "asc" ? "desc" : "asc")
    else { setSortKey(key); setSortDir("asc") }
  }

  function handleProductTypeSelected(type: ProductType) {
    // Records share one form. Apparel and Other have none yet.
    if (RECORDS.includes(type)) startEditing({ productType: type })
  }

  function handleEditProduct(product: Product) {
    if (RECORDS.includes(product.type)) startEditing({ productType: product.type, productId: product.id })
  }

  const q = searchQuery.trim().toLowerCase()
  const filtered = sortProducts(
    PRODUCTS.filter(p => {
      if (typeFilters.size > 0   && !typeFilters.has(p.type))                     return false
      if (statusFilter !== "all" && (statuses[p.id] ?? p.status) !== statusFilter) return false
      if (q && !p.title.toLowerCase().includes(q))                                return false
      return true
    }),
    sortKey,
    sortDir,
  )

  const anyFilter    = typeFilters.size > 0 || statusFilter !== "all" || q.length > 0
  const allSelected  = filtered.length > 0 && filtered.every(p => selectedIds.has(p.id))
  const someSelected = filtered.some(p => selectedIds.has(p.id))

  function toggleSelectAll() {
    if (allSelected) setSelectedIds(new Set())
    else setSelectedIds(new Set(filtered.map(p => p.id)))
  }

  function clearAllFilters() {
    setTypeFilters(new Set())
    setStatusFilter("all")
    setSearchQuery("")
  }

  // Create/edit handled at the Shop-hub level — when `editing` is set
  // up there, the entire tab chrome is swapped for the form. Nothing
  // to render inline here.

  return (
    <div className="relative flex flex-col h-full">

      {/* No title of its own: the page is "Shop" and this is one of its tabs. */}

      {/* ── Setup-required alert ────────────────────────────────────────
           Sits above the toolbar whenever the shop isn't live yet.
           Sellers can still draft listings — the gate fires only when
           they try to flip a row to public. Uses the design-system
           Alert primitive in its destructive variant so it reads
           consistently with every other "action required" surface. */}
      {!isShopLive && (
        <div className="shrink-0 px-page pt-6">
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Shop not live yet</AlertTitle>
            <AlertDescription>
              You can draft listings, but publishing requires finishing setup.
            </AlertDescription>
            <AlertAction>
              <Button variant="outline" size="sm" onClick={goToSettings}>
                Open settings
              </Button>
            </AlertAction>
          </Alert>
        </div>
      )}

      {/* ── Toolbar ──────────────────────────────────────────────────── */}
      {/* On a phone: filters and search take the full width (the search a
          line of its own), Add product a full-width line under them —
          squeezed beside the action, the filters stacked one per line. */}
      {/* One row, one height. Filters, search and Add product are all the
          40px step the filter triggers are built on: it was 40 · 48 · 56
          (Add product a hand-sized h-14), three heights in one line. Add
          product sits at the row's end, where Orders keeps Set columns. */}
      <div className="shrink-0 flex flex-wrap items-start gap-3 px-page pt-6 pb-4">
        <div className="flex w-full min-w-0 flex-wrap items-start gap-2 sm:w-auto sm:flex-1">

          {/* Status filter */}
          <StatusFilter value={statusFilter} onChange={setStatusFilter} />

          {/* Type filter */}
          <TypeMultiSelect selected={typeFilters} onChange={setTypeFilters} />

          {/* Search */}
          {/* The catalogue's `Input`, not a hand-built pill. It already owns the
               leading glyph (`startIcon`), the ✕ (`onClear`), the border and
               focus states and the size ladder — this call site keeps only what
               is genuinely local: the width that grows when the filter is in
               use. Three views carried three copies of the same field, which is
               how one of them ends up a step behind the other two. */}
          {/* The width lives on this box, not on the Input: with an icon the
              Input sits in a `w-full` wrapper, so a width on the field never
              reached the row, and in this wrapping toolbar the wrapper took a
              line of its own — the search sat under the filters. */}
          {/* Full width on a phone: a 192px search beside two filters does
              not fit 375, and a field cut off at the edge cannot be used. */}
          <div className={cn("w-full shrink-0 transition-[width] sm:w-48", searchQuery ? "sm:w-56" : "sm:focus-within:w-56")}>
            <Input
              size="default"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onClear={() => setSearchQuery("")}
              placeholder="Search products"
              startIcon={<Search />}
              className={cn("transition-[background-color,border-color]", searchQuery && "bg-muted border-foreground/40")}
            />
          </div>
        </div>
        <Button className="w-full shrink-0 sm:w-auto" onClick={() => setDialogOpen(true)}>
          <Plus />
          Add product
        </Button>
      </div>

      {/* The figures, UNDER the filters: they count what the list below
          shows, so they sit with the list, and the page opens on the
          controls. (Above the filters they read as a page subtitle.) */}
      <div className="shrink-0 px-page pb-4">
        <p className="text-small font-normal text-muted-foreground">
          {SHOP_STATS.listings} listings · {SHOP_STATS.orders.toLocaleString()} orders
        </p>
      </div>

      {/* ── Active filter chips ───────────────────────────────────────── */}
      {anyFilter && (
        <div className="shrink-0 flex items-center gap-1.5 px-page pb-3 flex-wrap">
          <button
            onClick={clearAllFilters}
            className="text-xsmall font-normal text-muted-foreground hover:text-foreground transition-colors mr-1 shrink-0"
          >
            Clear all
          </button>
          {statusFilter !== "all" && (
            <ChipDismiss onDismiss={() => setStatusFilter("all")}>
              {statusFilter === "public" ? "Public" : "Private"}
            </ChipDismiss>
          )}
          {[...typeFilters].map(t => (
            <ChipDismiss
              key={t}
              onDismiss={() => {
                const next = new Set(typeFilters)
                next.delete(t)
                setTypeFilters(next)
              }}
            >
              {t}
            </ChipDismiss>
          ))}
          {searchQuery && (
            <ChipDismiss onDismiss={() => setSearchQuery("")}>
              &ldquo;{searchQuery}&rdquo;
            </ChipDismiss>
          )}
        </div>
      )}

      {/* ── Table ────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto px-page">
        <table className="w-full">

          {/* Sticky header */}
          <thead className="sticky top-0 z-10 bg-background [&_tr]:border-b [&_tr]:border-border [&_tr]:hover:bg-transparent">
            <tr>
              <TableHead resizable={false} className="w-10 px-2">
                <div className="flex items-center justify-center">
                  <Checkbox checked={allSelected} indeterminate={!allSelected && someSelected} onCheckedChange={toggleSelectAll} className="after:hidden" />
                </div>
              </TableHead>
              <TableHead resizable={false} className="px-2" style={{ width: COL.cover }} />
              <TableHead style={{ width: COL.title }}>
                <SortHeader label="Product" sortKey="title" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSortChange} />
              </TableHead>
              <TableHead style={{ width: COL.type }}>Type</TableHead>
              <TableHead style={{ width: COL.status }}>Status</TableHead>
              <TableHead style={{ width: COL.price }}>
                <SortHeader label="Price" sortKey="price" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSortChange} />
              </TableHead>
              <TableHead style={{ width: COL.stock }}>
                <SortHeader label="Stock" sortKey="stock" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSortChange} />
              </TableHead>
              <TableHead style={{ width: COL.sold }}>
                <SortHeader label="Orders" sortKey="sold" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSortChange} />
              </TableHead>
              <TableHead style={{ width: COL.muzaLink }}>Muza link</TableHead>
              <TableHead style={{ width: COL.edited }}>
                <SortHeader label="Last edited" sortKey="lastEdited" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSortChange} />
              </TableHead>
              <TableHead resizable={false} className="w-12 px-2" />
            </tr>
          </thead>

          {/* Empty state — no products at all */}
          {PRODUCTS.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={11} className="h-64 text-center">
                  <div className="flex flex-col items-center justify-center h-full gap-4">
                    <div className="flex items-center justify-center size-14 rounded-full bg-muted">
                      <Package className="size-6 text-muted-foreground" />
                    </div>
                    <div className="flex flex-col items-center gap-1 text-center">
                      <p className="text-small font-medium text-foreground">No products yet</p>
                      <p className="text-small text-muted-foreground">Add your first listing to start selling.</p>
                    </div>
                    <Button size="sm" onClick={() => setDialogOpen(true)}>
                      <Plus className="size-4" />
                      Add product
                    </Button>
                  </div>
                </td>
              </tr>
            </tbody>

          /* Empty state — filters returned nothing */
          ) : filtered.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={11} className="h-40 text-center">
                  <div className="flex flex-col items-center justify-center h-full gap-2">
                    <p className="text-small font-normal text-muted-foreground">No products match the current filters.</p>
                    <button
                      onClick={clearAllFilters}
                      className="text-xsmall font-normal text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors"
                    >
                      Clear filters
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>

          /* Rows */
          ) : (
            <tbody className="[&_tr:last-child]:border-0">
              {filtered.map(product => (
                <ProductRow
                  key={product.id}
                  product={product}
                  isSelected={selectedIds.has(product.id)}
                  onSelect={() => toggleSelect(product.id)}
                  status={statuses[product.id] ?? product.status}
                  onStatusChange={s => setProductStatus(product.id, s)}
                  onEdit={() => handleEditProduct(product)}
                />
              ))}
            </tbody>
          )}
        </table>
      </div>

      {/* ── Bulk actions toolbar ──────────────────────────────────────── */}
      <BulkActionBar count={selectedIds.size} onClear={() => setSelectedIds(new Set())}>
        <BulkActionButton onClick={() => { selectedIds.forEach(id => setProductStatus(id, "public")); setSelectedIds(new Set()) }}>
          Publish
        </BulkActionButton>
        <BulkActionButton onClick={() => { selectedIds.forEach(id => setProductStatus(id, "private")); setSelectedIds(new Set()) }}>
          Unpublish
        </BulkActionButton>
      </BulkActionBar>

      {/* ── Add product dialog ──────────────────────────────────────── */}
      <AddProductDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSelect={handleProductTypeSelected}
      />
    </div>
  )
}
