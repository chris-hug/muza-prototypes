---
title: Mobile Header
source: src/components/ui/mobile-header.tsx
related: [footer-nav, responsive, dialog, search]
usage:
  - Phone layouts (< 608px) — Home | /?page=Home
  - Library (Albums / Artists / …) | /?page=Albums
  - Explore search | /?page=Explore
---

The frosted top bar for phone layouts. It is the **same glass** as the bottom
`FooterNav` — `.frosted-glass` with a hairline — bordered on the bottom
instead of the top, so the two bookend the screen with one material while
the page scrolls under both.

`MobileHeader` is a surface, not a layout: each screen is a different
arrangement of small primitives inside it. The route-aware arrangement the
app actually mounts is `MobileAppHeader`
([`mobile-app-header.tsx`](src/components/app/mobile-app-header.tsx)).

## When it replaces the Topbar

The desktop `Topbar` gives way to `MobileAppHeader` at the **same instant**
the sidebar gives way to the footer tab bar: below `FOOTER_NAV_BELOW`, read
through `useFooterNav()`. That width is arithmetic, not taste — the point
where the `MediaHeader` stacks plus twice the page gutter — so it is
imported from [`use-media-query.ts`](src/lib/use-media-query.ts) and never
written as a literal. The full ladder and the derivation live in
[Responsive](responsive.md).

```tsx
const footerNav = useFooterNav()
{footerNav && <MobileAppHeader activeNav={activeNav} onNavChange={navigate} />}
```

It renders **inside the shell's scroll container** as a `sticky top-0`
element, not above it: that is what lets page content pass under the glass.
A header outside the scroller would sit on a solid strip and the blur would
have nothing to blur.

## Sizing

**Window, chrome gate only.** The header exists below `useFooterNav()` —
608, `FOOTER_NAV_BELOW = 560 + 2 × 24` — and from 608 up the `Topbar`
replaces it in the same instant. Inside, it is **fixed, no steps**: one
gutter (`px-3`), one title size, one pill height; the only thing that
changes with width is how many pills fit before the strip scrolls.

In the frame the chip is the window, so at 375 the header is drawn
window-wide with no gutters (it bleeds, as chrome does); at 608 and above
the frame still renders it inside the column, which is a state the app
never shows — there the desktop `Topbar` would be.

## The glass, and the two insets

```tsx
<header className="frosted-glass border-b border-border/50 sticky top-0 z-30 select-none
                   px-3 pt-[max(12px,env(safe-area-inset-top))] pb-3 flex flex-col gap-3">
```

- **`.frosted-glass`** ([`app.css`](app/app.css)) is a single `blur(10px)`
  over a `color-mix` of `--background` — 58% in light, 92% in dark, where a
  lighter tint read as washed-out grey rather than deep glass. It bakes in
  **no border**: every consumer adds its own hairline (`border-b` here,
  `border-t` on the footer nav) so the edge never reads as heavy.
- **`px-3`** is the phone page gutter (`--page-px` is 12px below 584), so
  the title, the pills and the rows beneath share one left edge.
- **`pt-[max(12px,env(safe-area-inset-top))]`** — the status-bar inset on a
  notched phone, and the ordinary 12px everywhere else. `max()` rather than
  a sum: on a phone without a notch the inset is 0 and a bare `env()` would
  collapse the top pad to nothing.
- **`z-30`** matches the footer nav so the two bars share one layer above
  the page.

**`viewport-fit=cover` is what makes any `env(safe-area-inset-*)` resolve at
all.** It is set once in the viewport meta in [`root.tsx`](app/root.tsx).
Without it every such value in the app — this header, the footer nav, the
player shell, sheet footers, toasts — is silently `0`, and every safe-area
pad is a no-op that only shows up on a real notched phone.

## Composed, not configured

| Primitive | What it is | Metrics |
|---|---|---|
| `MobileTitleRow` | `h1` + optional `trailing` cluster; an optional `logo` takes the text's place | `text-2xlarge font-medium tracking-tight truncate`; row `h-10`, cluster `gap-2` |
| `MobileIconButton` | round secondary action (the `+` / search pills) | `size-9 rounded-full bg-secondary`, glyph `18px`, `active:scale-[0.96]` |
| `MobileAvatar` | trailing account image | `size-9 rounded-full`, `alt=""` |
| `MobileSearchBar` | pill search field, optional Cancel / clear | `h-10 rounded-full bg-secondary pl-4 pr-3`, a `label` carrying `touch-target` (40 of paint, 44 of target), `text-base`, Cancel in `text-primary-text` |
| `MobilePillTabs` | horizontal-scroll filter strip | see below |
| `MobileScopeToggle` | two-segment switch | `bg-muted/70 p-1`, segments `h-8 text-small font-medium`, active `bg-background` + shadow, `aria-pressed` |

The account avatar that `MobileAppHeader` mounts is the `ProfileMenu` trigger
with `triggerClassName="relative touch-target"`: 36 of paint, 44 of target on
a coarse pointer. It stands alone at the end of the title row, and the pseudo
ends 10px above the Explore field. The Topbar does not pass it, because there
the avatar sits 8px from the cart.

**The title row is `h-10` on every page**, Library's title ⇄ search row
included, so switching tabs never moves the title or the avatar. It is a
fixed height on purpose. It was `min-h-9`, and the title's own line box,
taller than that, set the height instead: the row was 8px taller everywhere
than on Library.

**The second row is one height too.** Library's filter pills and Explore's
search field are both `h-10`, so the header's bottom edge and the page under
it stay put between those two tabs. While the pills were 32px they jumped. So
the header has two resting heights: one row (Home and the generic pages) or two (Library,
Explore).

**Home shows the logo, not the word "Home".** Below the chrome gate there is
no sidebar, so this is the one place the brand sits in the phone's chrome;
the lit tab in the footer already names the page. It is
`LogoHorizontalAnimated` ([`logo-animated.tsx`](src/components/app/logo-animated.tsx)),
passed as `logo`: the mark spins once each time Home opens, then stands as
the static logo, and does not move at all under `prefers-reduced-motion`.
`title` stays the page's `h1` for a screen reader, visually hidden. The logo
is not a control: tapping it does nothing. It sits beside the `h1` rather
than in it because the `h1` truncates, and the spinning mark reaches past
its own box and would be clipped.

**`MobileSearchBar` is 40 on every pointer.** It used to grow to 44 on a
coarse one, because an input cannot carry the pseudo-element that gives other
controls their target, and so it stood on no step of the size ladder. The
pill is now a `label` that carries it, behind the content, so the text caret
and the clear button still get their own taps. The input has an `aria-label`
from the placeholder; without it the label would name the field "Clear".

`MobileSearchBar` shows its clear `✕` only while it has both an `onClear`
**and** a value, and the Cancel link only while it has an `onCancel` — the
host decides the state by which callbacks it passes. Enter calls `onSubmit`
and prevents the default so a wrapping form never submits twice.

## Pill tabs

```tsx
const TABS: PillTab[] = [
  { value: "all",       label: "All" },
  { value: "albums",    label: "Albums", count: 12 },
  { value: "selection", label: "Selection", icon: <Check /> },
]
<MobilePillTabs tabs={TABS} value={tab} onChange={setTab} />
```

- Each tab is a `Chip` at `size="md"` — `h-10 px-4 text-small` — carrying
  `touch-target`, so the finger area is 44px. That is the height of
  `MobileSearchBar` and the size of the desktop's `ChipChoice`: filters and
  search field are the same row on neighbouring tabs. It was `sm` for a
  while, so that more tabs fit a phone: at `md` three of Library's five are
  fully visible at rest on a 375px screen. That is accepted: one
  control height across the header matters more, and the pill cut off at the
  edge shows that the strip scrolls.
- The strip carries `py-0.5 -my-0.5 overflow-y-hidden` for those targets: the
  2px each one hangs past its pill has to live INSIDE the scroll box, or the
  box overflows on the cross axis — and a scroller that overflows on one axis
  scrolls on both, which made every pill bar in the product drift up and down
  under a finger. The negative margin gives the space back to the layout.
- **`count`** renders as a pill `Badge` in the `count` variant after the
  label; it restyles itself when the chip is selected, so no per-tab colour
  is needed. **`icon`** is a leading glyph for a tab that is not a plain
  content type — the "Selection" tab in the Add-music sheet — and is forced
  to `size-4 shrink-0` so a stray SVG cannot resize the pill.
- The strip **bleeds to the edge**: `-mx-3 px-3` cancels the header's gutter
  and restores it as padding, so scrolled pills slide under the gutter
  instead of being cropped on a line that aligns with nothing. The scrollbar
  is hidden in every engine (`[scrollbar-width:none]` plus the WebKit
  pseudo-element).
- **`className` overrides the bleed to match the host.** The default only
  fits a 12px gutter. Inside a dialog the gutter is 12px on phones and 24px
  from `sm`, so the Add-music sheet passes `-mx-3 px-3 sm:-mx-6 sm:px-6`;
  `SearchResultsView` uses the strip in the page body under `sm:hidden`.

## The search panel floats

Focusing the Explore field opens the recent-searches / suggestions panel
**over** the page instead of pushing it down:

```tsx
<div className="absolute inset-x-3 top-full z-40">
  <SearchPanel query={q} onPick={run} className="max-h-[calc(100svh-140px)] overflow-y-auto" />
</div>
```

- The header is `sticky`, which is a positioned box, so `top-full` lands the
  panel exactly on the header's bottom edge and `inset-x-3` keeps it on the
  gutter line. In flow it would displace the results underneath — and jump
  every time the suggestion count changed.
- `z-40` sits above the header's own `z-30` and above the footer nav.
- The height cap is **`svh`, not `dvh`**. On iOS the dynamic unit reports
  the height with the browser chrome collapsed, so a `dvh` cap is taller
  than the visible screen while the URL bar is showing and the panel's
  bottom rows would be unreachable. `100svh` is the small viewport and
  always fits. Same rule as a [Dialog](dialog.md) sheet.

## The arrangements in the app

Signed out, a small "Log in" button stands where the account avatar stands in
the table below, and opens the [Login](login.md) dialog. The desktop `Topbar`
does the same and keeps "Install app"; cart and profile menu are gone, both
belong to an account.

| Route | Arrangement |
|---|---|
| Home | logo (mark and wordmark) + account avatar (the trigger for the shared `ProfileMenu`, a bottom sheet on touch) |
| Library | title + `New playlist` + search, then **one filter row that changes with what is active**. At rest: Albums · Artists · Playlists · Songs · Local. With a type picked: ✕ · that type · its filters (Albums: Owned, Local; Playlists: By me, Saved; Songs: Owned, Local — a saved song is owned when its album is bought). With nothing active the row is "all", so there is no All pill; ✕ or the lit type returns there. It was two rows, the types over the filters, and the second read as more navigation. Local (the listener's own files; it replaced Offline, which muza will not offer) at rest is the cross-source view narrowed to local albums, in the usual grid or list; without it, local albums sit among the catalog ones with a `Local` badge. Local first also offers Albums · Songs as subfilters (a folder arrives as albums and their songs; no local playlists or artists yet), landing on the same state as type-then-Local: ✕ clears both, the lit type comes off alone and returns to the mixed list |
| Explore | title + avatar + search field; the title steps aside while the field is focused or a query is active; the scope `ToggleGroup` appears under the field once results exist. On the results, **Cancel** and `✕` drop `?q=` and return Explore to rest — they used to only empty the field, so a submitted search had no way back on screen. The desktop `Topbar` field has the same `✕` |
| Album / Playlist / Artist | a slim back ⇄ `…` bar (the page carries its own `MediaHeader`). Back retraces the path you took and restores the scroll position, in the Topbar too; the fixed `DETAIL_BACK` map only applies to a page opened directly |
| anything else | title + back-or-avatar |

Two of them carry rules worth knowing:

- **Library's search never resizes the header.** Title, `+` and the search
  pill share one fixed `h-10` row; tapping search hides the title and the
  `+` and the pill grows to the full width in place. The field drives the
  shared library-filter store, and the header **clears it on unmount** so a
  collapsed phone field can never leave a hidden filter applied when you
  come back.
- **The detail bar reserves no band.** It is transparent at rest with
  `-mb-[52px]`, so the cover pulls up under it and the back chevron and `…`
  sit in the gutters beside it; past `scrollTop > 300` it fades to glass and
  a small centred title appears. Its icons flip to light over a dark cover
  (the row is wrapped in `.dark`) — but only while transparent, since once it
  is glass they always sit on the light surface.

## Artwork, focus and motion

**Artwork carries `art-edge`** — a 1px outline inset by 1px, pure black at 10% in light and pure white at 10% in dark. Pure, never a tinted neutral: a tinted edge picks up the surface beneath it and reads as dirt along the image. It is an `outline`, so it costs no layout and follows the corner radius. On the `size-9` avatar in the header's leading slot.

**Keyboard focus is `focus-ring`** — a 2px `outline` at 20% of `--ring`, no offset, the same one every control in the app draws; pointer clicks show nothing.

**Colour changes fade through `state-fade`** — 440ms in, 100ms out, on `cubic-bezier(0.2,0,0,1)`. The clear button in the search field carries it.

## Open questions

- mobile-header.tsx:9–13 lists five primitives · the file exports six —
  `MobileAvatar` (mobile-header.tsx:66) is missing from its own header
  comment
- `MobileScopeToggle` (mobile-header.tsx:159) has no call site outside the
  design-system page · the live `ExploreHeader` uses the shared
  `ToggleGroup` for the Catalog / Library scope (mobile-app-header.tsx:310)
- mobile-app-header.tsx:17 says Explore is "focus → scope toggle, Enter →
  result filters" in the header · the code shows the `ToggleGroup` only
  when `!focused && query`, shows the `SearchPanel` while focused, and the
  result filter pills render in the page body via `SearchResultsView`
  (mobile-app-header.tsx:310, :326; search-results-view.tsx:121)
- app.css:280–281 says the glass background is "~80%" · it is 58% in
  light and 92% in dark (app.css:293, :310), and deliberately has no
  `saturate()` (app.css:289)
- search-panel.tsx:12 says the host places the panel "inline below the
  mobile search bar" · the host positions it `absolute … top-full` as an
  overlay (mobile-app-header.tsx:326)
- the `140px` in `max-h-[calc(100svh-140px)]` has no derivation anywhere
  in source (mobile-app-header.tsx:326)
