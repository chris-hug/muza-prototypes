import * as React from "react"

/*
 * Which design-system sections a tab shows: the prototyper's tabs (Tokens,
 * Typography, Layout…) render the one long `ExploreView` and provide a
 * predicate; `null` shows everything.
 *
 * It lives in its own module ON PURPOSE. It used to be declared in home.tsx,
 * next to the sections. Every save of home.tsx (or of anything it imports,
 * the token editor included) made Vite's hot reload re-run that module and
 * create a NEW context object: the sections read the new one, the tab still
 * provided the old one, so no filter reached them and the Tokens tab showed
 * all 80 sections, the components among them, until a full reload. A module
 * with nothing in it that changes is never re-run, so the identity holds.
 */
export const SectionFilter = React.createContext<((id: string) => boolean) | null>(null)

/** Opens a component where the product uses it, in the shell's App view. Null
 *  outside the shell. Here for the same reason as the filter above. */
export const ShowInApp = React.createContext<((id: string, usage: { label: string; href: string }) => void) | null>(null)
