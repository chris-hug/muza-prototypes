/*
 * release-links — which shop product belongs to which release, as changed in
 * the Studio. Upload music (on Publish) and the release editor's Products tab
 * write it; the "Muza link" column in Shop › My products and the album page
 * read it, so one link shows everywhere.
 *
 * It holds only what was CHANGED. A product that is not in here still has the
 * link its record came with (`muzaLink`), and `null` means that link was
 * removed. A product belongs to one release: linking it again moves it.
 *
 * In memory, like shop-listings: a reload is back to the demo data.
 */

import { useSyncExternalStore } from "react"

/** `id` as well as the title: two releases in the catalogue can share one
 *  (Milestones, the album and the single). */
export interface ReleaseLink { id: string; title: string }

export type ReleaseLinks = Record<string, ReleaseLink | null>

let links: ReleaseLinks = {}
const listeners = new Set<() => void>()

export function saveReleaseLinks(changed: ReleaseLinks) {
  if (Object.keys(changed).length === 0) return
  links = { ...links, ...changed }
  listeners.forEach(fn => fn())
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

export function useReleaseLinks(): ReleaseLinks {
  return useSyncExternalStore(subscribe, () => links, () => links)
}
