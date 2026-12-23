---
title: Dialog
source: src/components/ui/dialog.tsx
related: [drawer, toast, detail-more-button]
usage:
  - Library › + / create tile — New Playlist (full-screen form on phones) | /?page=Playlists
  - Playlist detail › … → Edit info (same form) | /?page=Playlist
contract:
  - "[sheet] **On a phone a bottom sheet's ✕ is invisible, not gone.** The grabber, the pull-down, the backdrop and Escape are the visible way out; the ✕ stays in the accessibility tree and the tab order (`max-sm:sr-only`, shown on keyboard focus), because VoiceOver, Switch Control and a keyboard cannot drag. Desktop keeps the visible ✕; a `mobile=\"form\"` sheet hides it outright, its bar carries the way out."
  - "[touch] **Sheet chrome is shared, and breaks quietly from a call site.** `.sheet-glass` only works because the bar OVERLAYS the content — glass over nothing is a colour — and `--sheet-bar-h` must equal the bar's real height, or the list under an absolute bar loses its first rows."
  - "[sheet] **Every Dialog and AlertDialog is a bottom sheet on mobile and a centred modal from 640.** It is baked into the base content component — an individual dialog sets its desktop width and height only, and must not re-declare the positioning."
  - "[sheet] **Forms go full-screen on phones** (`mobile=\"form\"`). A bottom sheet cannot hold a form once the keyboard is up, so any dialog whose primary action must survive typing anchors to the top, gives only its body a scroll, and puts the confirming action where the keyboard cannot reach it."
  - "[sheet] **A full-bleed footer's negative margins must match the gutter at BOTH sizes** (`-mx-3 sm:-mx-6`), or the bar stops short of the edges at one of them — the kind of thing that looks like a rendering bug and is arithmetic."
---

**Every** `Dialog` and `AlertDialog` is a bottom sheet on mobile and a centred
modal on desktop — there is no per-dialog opt-in. It is baked into the base
`DialogContent` / `AlertDialogContent`, so an individual dialog sets only its
desktop width and must **not** re-declare the positioning.

On a phone there are two presentations: the default **bottom sheet**, and a
**full-screen** one for a dialog whose primary action must survive typing.

## The two presentations

```tsx
// Pickers, lists, confirms — the default. No opt-in needed.
<DialogContent className="sm:max-w-[max(32rem,50vw)]">…</DialogContent>

// A form whose primary action must survive the keyboard.
<DialogContent mobile="form">…</DialogContent>
```

A bottom sheet cannot hold a form once the keyboard is up: on a 12 mini in
Brave the keyboard plus accessory bar leave about 200px, and title + field +
toggle + footer need about 240.

```text
viewport (with browser chrome)   ~629px
keyboard + accessory bar         ~420px
usable                           ~209px
needed by a form sheet           ~240px
```

Lifting the sheet, capping it, or hiding content while typing only relocates
the overlap. The form presentation anchors to the top and fills the screen,
which removes the budget instead of negotiating with it.

## Header — one structure everywhere

`DialogHeader` is a column: an optional `leading` control on its own line,
then the title stack. Everything starts on the sheet's gutter line — the same
left edge as the rows, the field and the footer below it.

```tsx
<DialogHeader leading={<Button variant="ghost" size="icon-sm" aria-label="Back"><ChevronLeft /></Button>}>
  <DialogTitle className="sm:text-large">Add to “Smoky Ballads”</DialogTitle>
</DialogHeader>
```

- A back control takes its **own line** rather than sitting beside the title.
  Inline it would indent the title by its own width and nothing underneath
  would line up.
- Titles are left-aligned in `DialogHeader`. A centred title reads as a screen
  header but breaks the one vertical edge the sheet otherwise holds, and it
  shifts as the title grows.
- **On a phone a sheet with a back control uses the BAR instead**
  (`DialogActionBar`: back · title · ✕ on one line, title centred on the bar
  so it can't drift). `AddMusicDialog` renders the bar below 640 and the
  header above it, gated by `useIsMobile` so only one `DialogTitle` is ever
  mounted, and passes `showCloseButton={!isMobile}` so the corner ✕ doesn't
  double up with the bar's. Two reasons it wins there: the controls already
  occupied a line of their own above the title, which is pure cost at a
  keyboard height, and a sheet that chains into a form sheet should not change
  the shape of its head halfway through the flow.
- The header carries the control's optical offset itself (`-ml-2`): an icon
  button is 32px around a 16px glyph, so its box hangs 8px left for the glyph
  to land on the line.
- **One back control per sheet.** A drilled-in screen does not add its own —
  it fills the header's `leading` slot. Two identical controls on screen is
  the failure this replaced.
- Dismissal on **desktop** is the **✕ at the top right**. On a **phone**
  bottom sheet the ✕ is **invisible but present** (Nov 2026, see below);
  a `mobile="form"` sheet's bar carries the way out.

Titles are `text-small` (19px), `sm:text-large` where a dialog wants the
larger desktop title — never a bare `text-large`. 21px crowded the line the
✕ shares.

## The keyboard is part of the layout

iOS does not shrink the layout viewport when the on-screen keyboard opens — it
shrinks the *visual* viewport — so a `fixed; bottom: 0` sheet sits **behind**
the keyboard. Every sheet therefore sits at `bottom: var(--kb, 0px)` and is
capped against what that leaves.

Ending exactly at the keyboard is not enough, though: iOS draws its accessory
bar as a floating pill with transparent margins around it, so the page shows
through those margins as a strip of blurred backdrop between the sheet and the
bar. Both presentations continue their surface down behind the keyboard, by
different means:

- the **form sheet** keeps `bottom: 0` and holds the keyboard off with
  `padding-bottom: var(--kb)`. Content lands in the same place; the surface
  carries on underneath.
- the **bottom sheet** can't do that — the popup is also the scroll box, and
  its footer positions against the padding edge — so it gets a **keyboard
  skirt**: `[data-slot="dialog-keyboard-skirt"]`, a `fixed inset-x-0 bottom-0
  h-[var(--kb,0px)] bg-popover` sibling rendered just under the popup. Zero
  height, and so invisible, whenever there is no keyboard.

`scroll-padding` keeps the browser's own "scroll the focused field into view"
honest: `scroll-padding-bottom: 8rem` on a bottom sheet so a field never lands
under the sticky footer, `scroll-padding-top: 4rem` on a form sheet so it never
lands under the action bar.

`--kb` is published by [`useKeyboardInset`](src/lib/use-keyboard-inset.ts),
mounted once in the app shell. Chrome and Android are handled declaratively by
`interactive-widget=resizes-content` in the viewport meta, so `--kb` stays 0
there.

**A sheet longer than the screen reaches almost to the top**: 8px short of it.
The base class does this. A call site that caps the height for the desktop
scopes it to `sm:`, or the phone sheet stops early too.

**`svh`, never `dvh`.** On iOS the *dynamic* viewport unit reports the height
with the browser chrome collapsed, so while the URL bar is expanded a sheet
sized to `100dvh` is taller than the screen and its top — title, tabs, ✕ —
sits above the visible area. `100svh` is the small (chrome-visible) viewport
and always fits. Subtract `env(safe-area-inset-top)` too on a sheet that fills
the height.

**`viewport-fit=cover` is mandatory** in the viewport meta. Without it every
`env(safe-area-inset-*)` in the app resolves to 0 and every safe-area pad —
mobile header, footer nav, player shell, dialog footers, toasts — is silently
a no-op.

## Sizing the bands

A sheet's scroll body is a **flex child**, never a `vh` cap.

```tsx
<DialogContent className="flex flex-col h-[calc(100svh-var(--kb,0px)-8px-env(safe-area-inset-top))] sm:h-auto sm:max-h-[85vh]">
  <DialogHeader className="shrink-0">…</DialogHeader>
  <div className={dialogListClass}>…</div>
  <DialogFooter>…</DialogFooter>
</DialogContent>
```

`min-h-0` is what lets the list shrink — a flex item defaults to
`min-height: auto`, so without it the list keeps its content height, overruns
the sheet, and the sticky footer slices the last rows. A viewport-relative cap
cannot know what the other bands cost and gets this wrong at some size.

Two traps inside that rule:

- **`padding-bottom` is a floor on a flex item's height.** `min-h-0` cannot
  shrink a box below its own padding. To clear a floating band, append a
  **spacer element** at the end of the scroll content instead.
- A picker sheet should be **full height, not content height** (`h-…`, not
  just `max-h-…`): more rows is strictly better, and a sheet that resizes as
  you switch tabs reads as jumping.

**Let the footer's edge cut the content.** No fade, no gap: cancel the sheet's
gap on the scroll body (`-mb-2 sm:-mb-5`) and the footer's `mt-2`, so the list
runs right up to the bar. A strip of empty sheet between a half-row and the
bar looks like a mistake; the bar's edge doing the cutting does not.

## Spacing

| Token | Phone | `sm` (640) and up |
|---|---|---|
| Gutter (`p-…`) | 12px | 24px |
| Gap between bands | 8px | 20px |
| Distance to the window's sides | none, it is a sheet | at least 24px, from the width (`sm:w-[calc(100%-3rem)]`), so a dialog's own `sm:max-w-*` cannot lose it |
| Header height | `min-h-8` (matches the ✕) | same |
| ✕ offset | `top-3` | `sm:top-6` |

The gutter matches `--page-px` at phone width. A sheet spans the whole screen,
so a 24px gutter would cost 48px of a 320–375px width — enough to visibly
squeeze list rows. The footer's full-bleed negative margins must match the
gutter at **both** sizes (`-mx-3 sm:-mx-6`) or the bar stops short of the edges.

## Lists inside a sheet

```tsx
<div className={cn(dialogListClass, "gap-2")}>…</div>
```

`dialogListClass` is `flex flex-col min-w-0 flex-1 min-h-0 overflow-y-auto -mx-2` — and no matching
`px-2`. `MediaListItem` brings its own `pl-2`, so a symmetric padding would
push every cover 8px past the gutter and out of line with the title, the field
and the footer. Letting the rows' hover surface bleed into the gutter is the
point of the negative margin.

## The form sheet's bands

A bar over a body; only the body scrolls.

```tsx
<DialogContent mobile="form">
  <DialogActionBar
    leading={<DialogClose …><X /></DialogClose>}
    trailing={<Button>Create</Button>}
  >
    <DialogTitle>New Playlist</DialogTitle>
  </DialogActionBar>
  <DialogFormBody>…fields…</DialogFormBody>
</DialogContent>
```

- The popup itself is `overflow-hidden`. If it scrolled, a sticky action row
  would float **over** the body instead of the body ending above it — it
  covered the privacy toggle.
- `DialogActionBar` (`sticky top-0 shrink-0`) carries no rule underneath: the
  sheet is one surface, and a hairline right under the title reads as a header
  that isn't there. Same **frosted glass** as `MobileHeader` — it *is* a
  mobile header, for a modal — with the top safe-area inset, and `sm:hidden`.
- **54px tall: an 8px inset, a 40px control, 6px below it.** Every pixel here
  is one the content underneath does not get, so the bar was built at 40
  around 32px controls (`icon-sm`, `sm`) — the right arithmetic for a ✕ and
  the wrong one for what the trailing slot mostly holds now. Save, Done and
  "Add 12" are the only way FORWARD the screen has; 32px of that under a thumb
  is the one thing in this bar that cannot be spent, and it read as tiny
  because it was. Both slots are 40 now, so every bar is the same height
  whichever control it is showing. `min-h-10` remains as a floor for a bar
  with nothing in it, and **`--sheet-bar-h` in app.css must match the
  arithmetic** (54 at rest, 48 with the keyboard up — the bar gives up half
  its inset and keeps its control).
- **The 8px inset is concentric, and it is why the sheet's corner grew.** A
  `Button` is a pill: at 40px tall its radius is 20, and a 20px curve inside
  the sheet's old 18px one (`rounded-t-2xl`, `--radius` 12 + 6) cannot nest at
  any inset — it always reads as fighting the corner. Every bottom sheet's top
  corner is **28** now (`rounded-t-[28px]`), which leaves exactly the 8 the bar
  insets by: outer radius = inner radius + padding, 28 = 20 + 8, on both axes
  at once. That is also why the top inset stopped being a 2px hair. Move the
  button's height or the sheet's corner and this number moves with them.
- **Its glass is the SHEET's, not the page's** (`.sheet-glass`). The page's
  `.frosted-glass` mixes `--background` and carries a sheen and a grain, and
  over a `--popover` sheet that reads as a band across the top: a different
  colour, faintly textured, exactly as wide as the bar. `.sheet-glass` is 72%
  of `--popover` and a 12px blur — over the sheet's own surface that resolves
  to the surface, so the bar is invisible at rest and shows itself only by
  blurring what scrolls under it. Pass **`plain`** for a bar with nothing
  behind it at all (unlayered CSS, so a utility class cannot override either
  one).
- **In a bottom sheet the bar OVERLAYS the content, and that is the default.**
  `app.css` positions it — `[data-slot="dialog-content"][data-mobile="sheet"] >
  [data-slot="dialog-action-bar"]` — rather than each sheet writing
  `absolute inset-x-0 top-0 z-10` for itself, which two did and the release
  sheet did not. A bar in the FLOW sits above the scrolling band: nothing ever
  passes under it, so the translucency has nothing to do and the bar reads as
  a solid strip with a seam under it. Out of the flow it is the top of one
  continuous surface, with the content running full height beneath and
  blurring past the title — and the sheet keeps its rounded corner, because
  the corner belongs to the sheet rather than to a band pinned inside it.
  `absolute` and not `sticky`: the popup does not scroll (its bands do), so a
  sticky bar has nothing to stick to.
  The scrolling band pays for the overlay in `pt-[var(--sheet-bar-h)]` — which
  is why that variable has to track the bar's real height, and why a sheet
  that adds a bar must add the padding in the same edit.
- **`mobile="form"` sheets are excluded on purpose.** There the popup is
  `overflow-hidden` and the body is its own band between a bar and an action
  row, so the bar IS a band and belongs in the flow.
- **The confirming action is in the bar's trailing slot** (`Button`, 40px),
  with the ✕ in the leading one. It was a full-width 48px pill in
  `DialogFormActions` under the body, and that did not fit: on an iPhone in
  Brave ~180px show above the keyboard, and bar 48 + field 48 + toggle + the
  pill and its padding need ~200, so the field was squeezed and the toggle
  clipped. The bar costs no height and the keyboard cannot reach it. Never
  offered twice. The notes below on the pill are the history of that band,
  which has no call site now.
- **It is a floating pill, and its row has no surface of its own.** A lone
  control reads as an object rather than as a bar — the rule the find screen's
  lone search field follows in `AddMusicDialog` — and a band with its own fill
  draws a line under the form, turning one surface into two. `shadow-lg` on
  the button is what makes it float; `DialogFormActions` paints nothing.
- **This one went back and forth, and the reason is worth keeping.** The row
  was given `bg-popover` when the sheet still ENDED at `var(--kb)`: a
  transparent band then had the *page* showing through the strip between the
  sheet and the keyboard, ~60px of blurred backdrop that read as a seam under
  the form. The sheet reaches the bottom of the screen now and holds the
  keyboard off with padding, so what is behind the row is the sheet itself and
  the fill has nothing left to hide. The related repair travelled with it: the
  disabled pill needs an opaque colour rather than `opacity-50`, and that now
  lives on `Button`'s filled variants (`.disabled-solid`) instead of at this
  call site, where it kept being lost every time the pill moved.
- **With the keyboard up the pill sits ON it** — `padding-bottom: 0` under
  `data-kb="open"`, so the button's own edge is the last thing before the
  accessory bar. No safe-area term either: the home indicator is behind the
  keyboard, and reserving room for it only opens a gap. A gap under a floating
  action reads as the band it does not have.
- **Every bottom sheet draws a `SheetGrabber`** (`sheet.tsx`) — phones only,
  and never on a `mobile="form"` sheet, which fills the screen and is not
  dismissed by dragging. Overlaid rather than in the flow: these sheets open
  with a bar or a header across the top, and a band of its own would spend a
  row on a 4px pill. Centred, so it clears the bar's leading and trailing
  controls; above the bar's top inset, so it clears a centred title (measured
  at 375: grabber 7–11, title top 20). A sheet with a ✕ could go without one —
  a sheet whose only way out is the gesture cannot.
- **The action names the verb only** — "Create", not "Create playlist". The
  title beside it already says what is being made, and there is no
  second action to distinguish it from. The desktop footer keeps the long
  label, where it stands next to Cancel.
- `DialogFormBody` restores the gutter and a tighter `gap-3`: on a phone every
  gap competes with the keyboard for the same ~200px.
- **With the keyboard up it is not ~200px, it is ~170px.** Measured on an
  iPhone in Brave: 495px of layout viewport, 169px visible above the keyboard
  and its accessory bar. The bar (48) and the action band (72) would
  leave the 48px field 49px, and the field was clipped. So while
  `data-kb="open"` is set on the root — by `useKeyboardInset`, since no media
  query can see this squeeze — the three bands drop their padding: the bar to
  4px above and below its control (48 in total), the body to 8px (4px at the
  bottom, the band below
  carries the rest), the action band to 8px top and bottom. Only padding gives
  way; every control keeps its size.
- **No field label** where the placeholder carries it — every line costs space
  above the keyboard. Keep an `aria-label`.
- **Desktop is untouched**: the bar is `sm:hidden`, the body is `sm:contents`
  (it dissolves into the modal's ordinary grid), and the usual
  `DialogHeader` / `DialogFooter` render. Gate the two with `useIsMobile()` so
  there is never more than one `DialogTitle` in the DOM.
- **Focus goes straight to the field**, phones included — and as a FUNCTION,
  `initialFocus={() => inputRef.current}`, not as the ref. Opened by touch the
  popup's default is to focus itself so the virtual keyboard stays down, which
  is right for a picker and wrong for a form whose one job is to be typed into;
  returning the field for every interaction type overrides that. Naming is the
  only thing this sheet asks for, so the keyboard coming up with it saves a tap
  — and because the sheet is anchored top and pads itself off `--kb`, nothing it shows
  is behind the keyboard. (It used to park focus on the bar to keep the
  keyboard down; the full-screen presentation is what made that caution
  unnecessary.)
- **The confirming action refuses focus** (`onPointerDown` → `preventDefault`).
  A tap on a button moves focus to it, which closes the keyboard, which lets
  the sheet grow back to full height — and the button travels down out from
  under the finger before the click resolves, so the first tap does nothing
  and only the second lands. Keeping focus in the field keeps the keyboard,
  the height and the button where they were; the click still fires. Only the
  action needs this: the rows in a sheet are not focusable, so tapping one
  never moves focus, and a control anchored to the TOP of a sheet does not
  travel when the height changes.
- **iOS needs the keyboard opened inside the tap.** Focus alone is not enough:
  Safari raises the virtual keyboard only for a focus that happens during a
  user gesture, and the sheet's focus lands a frame or two later. So the
  control that STARTS the flow focuses a zero-sized stand-in input that is
  already in the document (`CreatePlaylistProvider`), and the keyboard then
  follows focus into the real field when the sheet mounts. The stand-in is
  transparent and `size-px` rather than `hidden`, because a `display: none`
  field cannot take focus; it is `tabIndex={-1}` and `aria-hidden`. Only
  primed on `(pointer: coarse)`.

Used by **Create playlist / Edit info** (`CreatePlaylistDialog`). Pickers and
lists stay bottom sheets.

## Picking is not committing

Two sheets in the product are "pick things from a list": Add-music (tracks into
a playlist) and Add-to-playlist (a track into playlists). They use **the same
row** — `MediaListItem` with a `SelectTrackButton` on the right — because a row
that COMMITS on tap while looking like a row that picks is a difference nobody
reads in advance.

So a tap toggles, the bar's trailing slot carries the commit (`Add 4`, `Done`)
and is dismissal until there is something to commit, and closing with picks in
hand asks first. One song can go into several playlists in one visit, which is
the point: the alternative is reopening the same sheet from the same "…" three
times to file a track in three places.

## The first scroll takes the gap

A bottom sheet opens at its content's height, and what is left above it is a
strip of dimmed page — the peek that says there is a page behind this. The
moment the reader scrolls, that strip has outlived its job: they are reading,
not glancing.

So the **first scroll grows the sheet to the full screen instead of
scrolling** — the scroll position is put back to where it was, and everything
after that is an ordinary scroll. Two detents, in the phrasing iOS uses, moved
between by the reader's own gesture rather than by a handle. It lives in
`DialogContent`, so every bottom sheet has it — unless the content passes
**`fixedHeight`**: a dialog that sets one height of its own and scrolls
inside it (the credits dialog, `h-[80svh]`) read the detent as the sheet
jumping to nearly full screen the moment it was scrolled. The detent is the
bottom sheet's alone: from `sm` the same popup is a centred dialog, and growing
it on the first scroll made a desktop dialog jump to the window's height.

**`fixedHeight="tabs"`** is the height for a dialog with tabs: the Dialog sets
`h-[80svh]` itself, on every screen, so it does not resize per tab. On desktop
that moved the footer under the pointer; on a phone the whole sheet jumped. The
detent is off, since the height is meant to stay. The keyboard is still handled:
the sheet's own cap (`100svh - var(--kb) - 8px`) is lower than the fixed height
once a keyboard is up, and wins. The release editor uses it; the credits dialog
holds the same 80svh in its own classes.

The growth animates from a MEASURED pixel height (CSS cannot interpolate from
`height: auto`) and lifts `max-height` with it — the cap is what made the gap,
so growing to the cap would be growing to where the sheet already is. Nothing
happens when there is nothing to take: a short sheet keeps its scroll, and so
does one already at the full height (`mobile="form"` never grows at all).

The pixel height is temporary. The moment the animation ends, both `height` and
`max-height` are handed back to a formula — `calc(100svh - var(--kb, 0px) -
8px)`, the same cap the class carries — because a grown sheet has to keep
following the keyboard. A sheet frozen at its measured 804px and anchored to
`bottom: var(--kb)` puts its own header 318px above the top of the screen the
moment a field is focused: the blank-sheet-with-a-field-at-the-bottom bug,
arriving through a different door. The measurement is taken against the same
formula too, so taking the detent while the keyboard is already up grows the
sheet to the space above it rather than to the whole window.

A dialog that sets its own `max-h` must scope it to `sm:` for the same reason:
`max-h-[90vh]` wins over the class (twMerge, last one), and 90% of the LAYOUT
viewport is not a number iOS shrinks for the keyboard.

## A sheet with a field in it may hold ONE band open

The arithmetic above the keyboard is unforgiving: ~169px on an iPhone in
Brave. A bottom sheet that keeps a header AND a footer out of the scroll
spends all of it on furniture — `EditReleaseDialog` held a 121px identity
header over a 61px footer and showed the two of them with nothing at all
between while a price field was focused.

So a sheet may pin the band the user must be able to REACH, and only that
one. Here that is the footer, because Save lives in it. The identity header —
cover, title, visibility — is a label saying which release this is, not a
control, so it goes inside the scrolling band and scrolls away with the form.
The ✕ is positioned on the popup rather than in the header, so the way out
stays where it was either way. Measured at 375 with `--kb: 635px`: sheet 169,
footer 61, scrolling band 94, and the focused field sits inside it.

If a sheet needs BOTH a pinned title and pinned actions while typing, it is
the wrong shape and wants `mobile="form"`, where the actions move into the top
bar and the keyboard can never reach them.

Better still, when the sheet has only ONE action: put it in the bar and keep
no pinned band at all. `EditReleaseDialog` renders a `DialogActionBar` whose
`trailing` is Save and whose title is empty — the identity 40px below carries
the one `DialogTitle` — and hides its `DialogFooter` under `sm`. The ✕ goes
with the footer (`showCloseButton={!isMobile}`): a bottom sheet is dismissed
by pulling it down, so a phone does not need a control that repeats the
gesture, and the corner it was sitting in is where iOS puts the confirming
action of a sheet. Chrome above the keyboard: 40px, all of it the bar.

## When the sheet shrinks, the focused field has to be found again

The browser scrolls a field into view when it is focused — and at that moment
the sheet is still its full height, so there is usually nothing to do and it
does nothing. The keyboard arrives a beat later, the sheet collapses to the
~170px above it, and the scrolling band keeps the offset it had. What is on
screen is then whatever happened to be at that offset: tapping a price field
showed the monetisation card two rows above it, with the caret somewhere
below the fold.

There is no event for "the keyboard finished opening", but there is one for
"this box changed size", and that is the thing that actually breaks the scroll
position. So `DialogContent` keeps a `ResizeObserver` on the popup: while a
field inside it holds focus, any change to the popup's height re-reveals that
field with `scrollIntoView({ block: "center" })` — centred, because a band
this short has no room for the browser's default nearest-edge answer, and the
field's own label belongs on screen with it. The scroll is deferred a frame,
since scrolling from inside a resize callback is both ignored and a
loop-detection warning, and the observer's first report (the size the sheet
opened at) is skipped.

## A sheet you can flick away is one you can flick away by accident

A bottom sheet holding work confirms before it closes. `AddMusicDialog`
intercepts `onOpenChange(false)` while anything is picked and raises an
[alert dialog](alertdialog.md) — "Discard 4 tracks?" · *Keep picking* /
*Discard* — with the sheet still mounted behind it, so cancelling returns to
the same screen, query and selection.

**The gesture is Base UI's.** Below `sm` a `mobile="sheet"` dialog renders as
a `Drawer`, so the pull-down, the release threshold and the spring-back come
from the primitive. There used to be two hundred lines of ours here; what they
had to get right is recorded in [gesture.md](gesture.md), because the
reasoning outlived the code.

**The backdrop thins as the sheet leaves.** The Drawer publishes its drag as
`--drawer-swipe-progress`, and both `[data-slot="dialog-overlay"]` and
`[data-slot="sheet-overlay"]` take `opacity: calc(1 - var(--drawer-swipe-progress, 0))`
— one rule now that both families are Drawers. The page brightening under the
finger is what makes the sheet feel attached to it rather than merely
following it.

Two things went wrong here and the first hid the second. Tailwind mangles
`opacity-[calc(1-var(--x,0))]` on the comma inside the var fallback, so the
backdrop was simply always transparent — plain CSS, not a utility. And Base UI
drops the swipe variable *before* the exit state, so `[data-closed]` and
`[data-ending-style]` need their own `opacity: 0` rule or the backdrop flashes
back to full on the way out.

The gesture and the confirmation have to agree: the sheet is carried out of
frame before the dialog is asked to close, so a refused close has to put it
back. Without that, answering "Keep picking" left a backdrop over an empty
screen with the sheet parked below the bottom edge. The Drawer handles it —
the dialog simply declines the `onOpenChange`, and the sheet returns.

It guards **every** exit, not just the gesture: the ✕, the backdrop and Escape
lose exactly as much as a pull-down does. That is the platform rule — iOS
bounces the swipe on a modal with unsaved input and asks; Material asks too —
and it is why the `mobile="form"` sheet takes the other half of the same rule
and has no gesture at all — it stays a `Dialog` rather than becoming a
`Drawer`, because a Drawer always carries a swipe and a downward flick over a
half-typed field should not discard it.

## Search inside a sheet is a screen, not a field

Focusing the search input switches the sheet to a **find screen**
(`AddMusicDialog`): the browse chrome steps aside and a back control appears
at the head of the bar. Three bands, and only the middle one moves — the same
shape as the form sheet, for the same reason.

- With **nothing to recall** — the first search of a new playlist — the empty
  state fills the space and is centred in it, rather than a line of grey text
  under the bar with a field at the far bottom, which reads as a sheet that
  failed to load. With a keyboard up it drops to the headline alone
  (`[data-kb="open"] [data-slot="find-empty"] > p + p`): ~60px is one line, and
  two would sit half behind the field.
- With no query it shows **the invitation and nothing else** — no recent
  searches. With a keyboard up this band is ~60px, one row: a history list
  there is a heading, a Clear and one stale query sitting exactly where the
  results are about to appear. The app's own search keeps its history
  (`SearchPanel`); a sheet you opened to add a track does not need one, and
  the store that backed this one is gone with it.
- The **title does not change**. What you're filling is the same job either
  way, and swapping in "Find" would drop the only context on screen.
- Move the **footer**, never the field: re-parenting the input remounts it and
  throws away the focus that opened the screen.
- **The popup cannot scroll, and is pinned to prove it.** `overflow-hidden`
  stops a finger, not the engine: focusing a field near the bottom makes the
  browser scroll the nearest scrollable ancestor to reveal the caret, and an
  `overflow: hidden` box still qualifies. Since the bands are positioned
  against the popup, all of them went up with it — a blank sheet with a field
  at the bottom, which is what the keyboard did to Add-music. `DialogContent`
  listens for `scroll` on the popup and puts it back to 0; there is no event
  to decline, so scrolling it back is the answer.
- **The popup does not scroll — the list does** (`overflow-hidden` on the
  content, `flex-1 min-h-0 overflow-y-auto` on the list). This is not a detail:
  the browser scrolls a focused field into view inside whatever box can
  scroll, so a scrolling popup carried the TITLE off the top when the keyboard
  opened, and scrolling the results then carried the FIELD off the bottom.
  With the popup fixed, both bands can be **absolute** and neither moves.
- **Both bands overlay the list, and the list runs full height under them**
  (`-my-3` over the sheet's padding, then `pt-[var(--sheet-bar-h)]` and
  `pb-[var(--sheet-band-h)]` — the two heights live in `app.css` next to the
  paddings they are made of, and shrink under `data-kb="open"`). Rows scroll
  *behind* the glass bar and *behind* the floating field, which is what makes
  a short list read as a list rather than as three stacked boxes. Anything
  that stops the rows short — a solid band, a band in the flow — cuts the
  results off instead.

**The find screen's band carries no surface** — `border-t-0 bg-transparent`,
with `bg-popover shadow-lg` on the FIELD instead. A field is an input, not a
bar; the surface belongs to the thing you type in, so the rows can pass under
it. It also sits as close to the keyboard as the padding allows (`max(4px, …)`
under `data-kb="open"`): the accessory bar is the next thing below it, and a
gap between the two reads as a stray band.

**On the find screen the confirming action moves into the BAR** — `Add 4` in
the trailing slot, where the ✕ sits the rest of the time (‹ is the way back
from Find, and the ✕ returns as soon as the picks are in). The band there
floats over the results, so a second control in it costs a row of a list that
is two rows tall with the keyboard up, while the bar is already on screen and
costs nothing. It also settles what a button under the field kept suggesting —
"show me these results" — so no gating on a submitted query is needed any more.

**While `Add n` is in the bar, the title steps out** (`sr-only`: still the
dialog's name for a screen reader, no longer drawn). The title is centred
with 80px kept free on each side, and `Add n` is wider than that: with a long
playlist name at 375 the two overlapped by 12px and the title was cut to
`Add to “Mobile created pl…` anyway. Here the screen is about the picks, and
the playlist was named on the screen before; at rest, with the ✕ back in the
slot, the title returns.

**One band on the browse screen.** The search field and the confirming action
share the footer
(`flex-col` so the field sits on top, `sm:flex-row`) — one edge of chrome, not
a pill hovering over a bar. Spotify and TIDAL avoid the question entirely: a
bottom field means no bottom confirm, because each row commits on tap.

Pinning a full-bleed footer with `absolute` needs `mx-0 mb-0` — negative
margins **add** to the insets of an absolutely positioned box, so the band
would otherwise hang 12px outside the sheet on every side.

## Exported class constants

| Constant | What it is |
|---|---|
| `dialogChromeClass` | surface, gutter, gap, radius |
| `dialogPositionClass` | bottom sheet on phones, centred modal from `sm` (640) |
| `dialogPreviewPhoneClass` | the sheet shape for the static `DialogPreview` when `useIsMobile()` says phone — in the design-system frame that is the window chip, so a "375" frame shows the sheet, edge to edge, top corners only (`!` because the live `sm:` classes still match on a desktop screen) |
| `dialogFormPositionClass` | the full-screen form presentation |
| `dialogHeaderClass` / `dialogHeaderStackClass` | the header column |
| `dialogTitleClass` | `text-small`, `font-medium` |
| `dialogListClass` | the scrolling list band |
| `dialogFooterClass` | full-bleed bar, sticky on phones |
| `dialogActionBarClass` / `dialogFormBodyClass` / `dialogFormActionsClass` | the form sheet's three bands |

`dialogHeaderSpacerClass` is **deprecated** — the header no longer centres its
title, so nothing has to be balanced against the ✕.

## Sizing

Reads the **window**, one step: **640** — `sm:` in the class strings and
`useIsMobile()` in `DialogPreview`, the same gate. Below it every dialog is a
bottom sheet (`inset-x-0 bottom-[var(--kb,0px)] max-w-full`, capped at
`100svh − --kb − 8px`, scrolling internally); from 640 it is a centred modal
at 384px (`sm:max-w-sm`) unless the dialog sets its own `sm:max-w-*`, and
`sm:max-h-none` unless it caps itself. The width is never the column's: a
sheet spans the window and a modal floats over it.

One dialog measures a box of its own — the [paywall](paywall.md), whose body
goes two-column at 760px of *dialog* width because the dialog is `80vw`.

Inside the design-system frame the chip is the window: `DialogPreview` reads
it through `useIsMobile()` and takes the sheet shape (`dialogPreviewPhoneClass`)
at 320–584, so a "375" frame shows the sheet without a click, while a live
trigger opens the real, portaled sheet at the bottom of the browser.

## Behaviour

- **Modal** (Base UI default): focus is trapped, page scroll is locked,
  pointer interaction outside is disabled.
- **Closes** on the ✕, any `DialogClose`, a click on the backdrop and
  `Escape` (`disablePointerDismissal` is left at its default, `false`).
  `onOpenChange(false)` fires for all of them, so a caller resets its own
  state there.
- **Keyboard.** On iOS the sheet rises with `--kb`; `scroll-padding-bottom:
  8rem` keeps a focused field clear of the sticky footer. A `mobile="form"`
  sheet focuses its field on open (`initialFocus` as a function, overriding
  the touch default), because it is anchored top and nothing it shows is
  behind the keyboard; the flow's trigger primes the keyboard inside the tap.
- **Backdrop** is `bg-black/10` with a light blur — the page stays legible
  behind a picker; the [alert dialog](alertdialog.md) darkens it to `/40`.

## Motion

**Colour changes fade through `state-fade`** — `color, background-color, border-color, outline-color, opacity` on `cubic-bezier(0.2,0,0,1)`, 440ms in and 100ms out. The split needs no second mechanism: the transition that runs on the way in is the one declared on `:hover`, the one on the way out is the one on the element. Prose links inside a `DialogDescription` carry it too, through `*:[a]:state-fade`.

**`DialogPreview` takes `phoneClassName`.** A dialog's own `max-sm:` classes answer the real window, and a DS frame set to 320 only pretends to be narrow, so a preview showed a different sheet than the one that opens. `phoneClassName` is applied after the phone defaults; a dialog with phone spacing of its own passes the same values there (Login does).

## Open questions

- `DialogFormActions` and `dialogFormActionsClass` have no call site since the form sheets moved their action into the bar. Remove them, or keep the band for a form with room for a full-width action?
- DESIGN_SYSTEM.md "Forms go full-screen" · says "don't autofocus the field on phones — park `initialFocus` on the bar" · `create-playlist-dialog.tsx:150` passes `initialFocus={inputRef}` and this doc says focus goes straight to the field. The DESIGN_SYSTEM bullet predates the top-anchored form sheet.
- DESIGN_SYSTEM.md, same section · says the `DialogActionBar` carries "`leading` Cancel (ghost) · `DialogTitle` (`text-base font-medium`)" · `dialog.tsx`: the bar's title is `dialogTitleClass` (`text-small`) and dismissal is the ✕ in `trailing`; there is no Cancel (this doc, "Header").
- dialog.tsx `dialogChromeClass` is `p-3 sm:p-6 gap-2 sm:gap-5`. A dialog that passes `p-0 gap-0` to own its bands (Purchase, Paywall, Checkout, Credits) cancels only the phone half: tailwind-merge keeps `sm:p-6 sm:gap-5` (a variant is a separate key), and at ≥768 the media-query rule outranks bare `p-0`. If a desktop screen shows 24px of chrome padding around those dialogs' own `px-6` sections, the fix is `sm:p-0 sm:gap-0` at each call site — not verified here (no browser).
- `dialogPreviewPhoneClass` forces `!p-3 !gap-2` on every preview at a phone chip, including the `p-0 gap-0` previews above, so a 375 chip shows them with a 12px gutter the live sheet does not have.

## The ✕ on a phone sheet — invisible, not removed (Nov 2026)

On a phone, a bottom sheet's ✕ is **visually hidden** (`max-sm:sr-only`)
but stays mounted, labelled ("Close"), in the tab order, and shows itself on
keyboard focus (`max-sm:focus-visible:not-sr-only`). The visible ways out are
the grabber, the pull-down, a tap on the backdrop and Escape.

- **Why hide it:** the 32px ✕ sat in the tightest corner of the sheet and
  competed with what the sheet is for — on the credits dialog it sat on the
  album cover. The big apps' content sheets show the grabber alone.
- **Why not remove it:** VoiceOver, Switch Control and a keyboard cannot
  drag. For them the ✕ is the one named way out, so it stays in the
  accessibility tree. The pull-down also closes the sheet by clicking the
  sheet's own close button (focus goes back where it came from).
- **Where it stays visible:** every desktop dialog (from 640), and side
  drawers (`Sheet side="left|right"`, no grabber). A `mobile="form"` sheet
  hides it outright (`max-sm:hidden`): its bar carries the way out, and the
  form sheet does not dismiss by dragging — a stray swipe would throw away
  what was typed.
- **Design-system previews** at a phone chip draw no ✕ either, so the frame
  shows the sheet that really opens.

**For development (Nevo):** this is a change in the **base components**, not
in a dialog: `DialogContent` (`src/components/ui/dialog.tsx`) and
`SheetContent` (`src/components/ui/sheet.tsx`, `side="bottom"`). Every bottom
sheet in the app inherits it with no call-site change. If production builds
its own dialog/sheet primitive, the same rule must go there: below 640 a
bottom sheet keeps a real, labelled, focusable close button, visually hidden
until it receives keyboard focus — not `display: none`, not removed.
