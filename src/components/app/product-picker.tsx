"use client"

/*
 * ProductPicker — picks the vinyl, CDs and cassettes that belong to a release.
 * Used where a release is made (Upload music, step Monetisation) and where it
 * is changed (the release editor's Products tab), so a link is made the same
 * way before and after publishing.
 *
 * The whole list, not a field that opens one: both places have the room, and
 * what is linked reads at a glance. A row picks like the tracks in Add music,
 * plus to check. `pinned` products (the ones linked when it opened) start on
 * top and stay put while picking, so no row moves away from under the finger.
 *
 * A product belongs to one release, so a row says where it is linked already,
 * and picking it moves it. It only reports the picks; the caller saves them
 * (`saveReleaseLinks`).
 */

import { useState } from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Chip, ChipGroup } from "@/components/ui/chip"
import { SelectTrackButton } from "@/components/ui/select-track-button"
import { ProductTypeBadge, TYPE_LABEL } from "@/components/app/product-type-badge"
import { MUSIC_PRODUCTS, linkedReleaseTitle } from "@/components/app/shop-my-products"
import type { ProductCategory } from "@/lib/shipping"
import { useReleaseLinks } from "@/lib/release-links"
import { cn } from "@/lib/utils"

export function ProductPicker({ releaseTitle, selected, onChange, pinned = [], disabled = false }: {
  releaseTitle: string
  selected:     string[]
  onChange:     (ids: string[]) => void
  pinned?:      string[]
  disabled?:    boolean
}) {
  const [query, setQuery] = useState("")
  const [type, setType] = useState<"All" | ProductCategory>("All")
  const links = useReleaseLinks()
  const shown = MUSIC_PRODUCTS
    .filter(p => type === "All" || p.type === type)
    .filter(p => p.title.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Number(pinned.includes(b.id)) - Number(pinned.includes(a.id)))

  return (
    <div className="flex flex-col gap-4">
      <Input
        startIcon={<Search />}
        value={query}
        onChange={e => setQuery(e.target.value)}
        onClear={() => setQuery("")}
        placeholder="Search your products"
        aria-label="Search your products"
      />
      <ChipGroup>
        {(["All", "Vinyl", "Compact Disc", "Cassette"] as const).map(t => (
          <Chip key={t} selected={type === t} activeStyle="outline" onClick={() => setType(t)}>
            {t === "All" ? "All" : TYPE_LABEL[t]}
          </Chip>
        ))}
      </ChipGroup>
      {shown.length === 0 ? (
        <p className="text-xsmall font-normal text-muted-foreground">No products match.</p>
      ) : (
        <ul className="-mx-2 flex flex-col gap-1">
          {shown.map(p => {
            const on = selected.includes(p.id)
            const other = linkedReleaseTitle(p, links)
            return (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  disabled={disabled}
                  onClick={() => onChange(on ? selected.filter(id => id !== p.id) : [...selected, p.id])}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg p-2 text-left text-small outline-none transition-colors focus-ring hover:bg-muted disabled:pointer-events-none disabled:opacity-50",
                    on && "bg-muted",
                  )}
                >
                  <img src={p.image} alt="" className="size-11 shrink-0 rounded-xs object-cover art-edge" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-foreground">{p.title}</span>
                    {other && other !== releaseTitle && (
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
  )
}
