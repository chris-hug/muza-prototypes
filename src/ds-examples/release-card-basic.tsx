"use client"

/*
 * Release Card — three releases as Studio › My Music lists them on a phone:
 * public, private, and one that is still missing something.
 *
 * This file is a CALL SITE, not a copy: it renders the real `ReleaseCard`.
 * The status badge works here; opening a card is a no-op.
 *
 * My Music swaps the cards for its table from 640 up, so this does not draw a
 * card there either ("free" on a wide screen). `useIsMobile()` reads the
 * frame's own window chip.
 */

import { useState } from "react"

import { ReleaseCard } from "@/components/ui/release-card"
import { useIsMobile } from "@/lib/use-media-query"

const RELEASES = [
  { id: "1", title: "Duke Ellington & John Coltrane", meta: "John Coltrane · 1962", type: "album",  price: "US$\u00a08.50", seed: "ep45",    issues: [] },
  { id: "2", title: "Focus",                          meta: "Stan Getz · 1961",     type: "ep",     price: "US$\u00a08.50", seed: "focus",   issues: [] },
  { id: "3", title: "The Sidewinder",                 meta: "Lee Morgan · 1964",    type: "single", price: "Streaming", seed: "sidewinder", issues: ["Artist without image"] },
] as const

export default function ReleaseCardBasicExample() {
  const [status, setStatus] = useState<Record<string, "public" | "private">>({ "1": "public", "2": "private", "3": "public" })
  if (!useIsMobile()) {
    return (
      <p className="py-6 text-center text-small text-muted-foreground">
        No card at this width. From 640 up, My Music shows a table.
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-2">
      {RELEASES.map(r => (
        <ReleaseCard
          key={r.id}
          cover={`https://picsum.photos/seed/${r.seed}/112/112`}
          title={r.title}
          meta={r.meta}
          type={r.type}
          status={status[r.id]}
          onStatusChange={next => setStatus(s => ({ ...s, [r.id]: next }))}
          issues={[...r.issues]}
          price={r.price}
          onOpen={() => {}}
        />
      ))}
    </div>
  )
}
