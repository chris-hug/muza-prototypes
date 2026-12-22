/*
 * release-visibility — which of the owner's releases are private right now.
 *
 * Studio › My Music writes it; search and the album page read it. Listeners
 * find no private release: it is not in the search results and its page says it
 * is not available, however they got there. The owner opens a preview from the
 * Studio, which travels in the history entry's state (`usePreview`) and not in
 * the URL, so it survives a reload and a copied link does not carry it.
 *
 * In memory: a reload is back to the demo data. In the product this is the
 * server's decision, not the page's.
 */

import { useSyncExternalStore } from "react"
import { useLocation } from "react-router"

import { slugify } from "@/lib/media-nav"

interface Entry { title: string; artist: string; isPrivate: boolean }

/** By title and artist, the way the catalogue finds an album. Two releases can
 *  share both (Milestones, the album and the single) and then share a page: it
 *  is private only when both are. */
let hidden: ReadonlySet<string> = new Set()
const listeners = new Set<() => void>()
const keyOf = (title: string, artist: string) => `${slugify(title)}|${slugify(artist)}`

export function publishVisibility(releases: Entry[]) {
  const open = new Set(releases.filter(r => !r.isPrivate).map(r => keyOf(r.title, r.artist)))
  hidden = new Set(releases.map(r => keyOf(r.title, r.artist)).filter(k => !open.has(k)))
  listeners.forEach(fn => fn())
}

export const isPrivateRelease = (title: string, artist: string) => hidden.has(keyOf(title, artist))

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

export function useIsPrivateRelease(title: string, artist: string): boolean {
  const read = () => isPrivateRelease(title, artist)
  return useSyncExternalStore(subscribe, read, read)
}

const never = () => () => {}

/** Did the owner open this page from the Studio? The server cannot see the
 *  history state, so it renders without it and the client corrects. */
export function usePreview(): boolean {
  const state = useLocation().state as { preview?: boolean } | null
  return useSyncExternalStore(never, () => state?.preview === true, () => false)
}
