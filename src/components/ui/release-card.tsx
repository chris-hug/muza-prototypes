"use client"

/*
 * ReleaseCard — one release in Studio › My Music on a phone, where the desktop
 * shows a table row.
 *
 * The cover sits at the TOP of the card, not in its middle. The text column is
 * three to five lines, depending on the badges wrapping and on a warning line,
 * so a centred cover stood at a different height on every card in the list.
 *
 * The whole card opens the release. It is a `div role="button"` and not a
 * `<button>`: it holds one (the status badge is a menu trigger), and a button
 * inside a button is invalid markup. Same arrangement as `SongListItem`: the
 * card takes the click and declines any press that landed on a control in it.
 */

import * as React from "react"

import { cn } from "@/lib/utils"
import { ContentTypeBadge, type ContentType } from "@/components/ui/badge"
import { StatusBadge } from "@/components/ui/status-badge"

interface ReleaseCardProps {
  cover:  string
  title:  string
  /** "Artist · year". */
  meta:   string
  type:   ContentType
  /** `private` dims the cover and the title. */
  status: "public" | "private"
  onStatusChange: (status: "public" | "private") => void
  /** What is still missing, in a word or two each. */
  issues?: string[]
  /** The price, or how the release is monetised. */
  price?: React.ReactNode
  onOpen: () => void
  className?: string
}

function ReleaseCard({
  cover, title, meta, type, status, onStatusChange, issues = [], price, onOpen, className,
}: ReleaseCardProps) {
  const dimmed = status === "private"
  return (
    <div
      data-slot="release-card"
      role="button"
      tabIndex={0}
      onClick={e => {
        if ((e.target as Element).closest("button, a")) return
        onOpen()
      }}
      onKeyDown={e => {
        if (e.target !== e.currentTarget) return
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen() }
      }}
      className={cn(
        "w-full flex items-start gap-3 px-3 py-3 rounded-xl border border-border bg-background text-left cursor-pointer",
        "transition-colors hover:bg-muted active:bg-muted",
        "outline-none focus-ring",
        className,
      )}
    >
      <img
        src={cover}
        alt=""
        draggable={false}
        className={cn("size-14 shrink-0 rounded-xs object-cover art-edge transition-opacity", dimmed && "opacity-50")}
      />
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        {/* The capitals line up with the cover's top edge. The line box carries
            about 9px above them, so with both boxes at the top the title still
            looked lower than the picture. `text-box` trims that to the font's
            own cap height; a browser without it (Firefox) keeps the 9px.
            Not `truncate`: its `overflow: hidden` would cut the dots off an Ä,
            which now stand above the box. `overflow-x: clip` cuts sideways only. */}
        <p className={cn(
          "text-small font-medium [text-box:trim-start_cap_alphabetic]",
          "overflow-x-clip text-ellipsis whitespace-nowrap",
          dimmed ? "text-muted-foreground" : "text-foreground",
        )}>
          {title}
        </p>
        <p className="text-xsmall text-muted-foreground truncate">{meta}</p>
        {/* Written out: the table's dot explains itself on hover, and there is
            no hover on a touch screen. */}
        {issues.length > 0 && (
          <p className="flex items-center gap-1.5 text-xsmall font-normal text-warning-ink">
            <span className="size-1.5 shrink-0 rounded-full bg-warning" aria-hidden="true" />
            <span className="truncate">{issues.join(" · ")}</span>
          </p>
        )}
        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          <ContentTypeBadge type={type} />
          {/* `touch-target` because the badge paints at 27px and this is a phone. */}
          <StatusBadge status={status} onStatusChange={onStatusChange} className="relative touch-target" />
          {price && <span className="text-2xsmall text-muted-foreground">{price}</span>}
        </div>
      </div>
    </div>
  )
}

export { ReleaseCard }
export type { ReleaseCardProps }
