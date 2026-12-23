"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"

import { cn } from "@/lib/utils"
import { SheetGrabber } from "@/components/ui/sheet"
import { useIsMobile } from "@/lib/use-media-query"
import { Button } from "@/components/ui/button"
import { XIcon } from "lucide-react"

/** Two refs, one element — the popup is both ours (the drag) and the
 *  caller's. React 19 passes `ref` as a plain prop, so it can be forwarded
 *  by hand like any other. */
function useMergedRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return React.useCallback((node: T | null) => {
    for (const r of refs) {
      if (typeof r === "function") r(node)
      else if (r) (r as React.RefObject<T | null>).current = node
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, refs)
}

// ─── Shared chrome class strings ─────────────────────────────────────────────
//
// Single source of truth for Dialog visuals. Both the live `DialogContent`
// (rendered through the portal) and the static `DialogPreview` (rendered
// inline for kitchen-sink / docs) consume the same constants — change one,
// both update.
//
// `dialogChromeClass` is everything that's NOT the fixed-positioning of the
// modal itself (size, surface, padding, typography). `dialogPositionClass`
// is the centred-fixed positioning. The live Popup uses both; the inline
// preview uses only the chrome.

export const dialogChromeClass =
  // `overflow-hidden` is the safety-net: it keeps any inner content
  // (long item titles, wide tables) from pushing the dialog past its
  // `max-w` cap and dragging the footer's negative margins with it.
  // Gutter is 12px on phones (matching `--page-px` at that width), 24px from
  // `sm` (640) up. A bottom sheet spans the whole screen, so a 24px gutter costs
  // 48px of a 320–375px width — enough to squeeze list rows noticeably.
  // Desktop dialogs are narrow and floating, where 24 still reads right.
  // 8px between bands on a phone, 20px from `sm` (640) up. A sheet is the whole
  // screen and its bands already read as separate — the title, the tabs,
  // the list — so the gap only has to keep them from touching; anything
  // more is rows the list doesn't get. Desktop modals are small and
  // floating, where the wider rhythm still reads.
  // From `sm` up the WIDTH keeps 24px to the window on both sides. It was the
  // `max-w-[calc(100%-2rem)]` alone, and every dialog that sets its own
  // `sm:max-w-*` replaced that: at 960px a 1000px dialog touched both edges.
  // A dialog sets its widest size; the distance is not its business.
  "grid w-full sm:w-[calc(100%-3rem)] max-w-[calc(100%-2rem)] gap-2 sm:gap-5 rounded-xl sm:rounded-2xl bg-popover p-3 sm:p-6 text-small text-popover-foreground border border-border outline-none overflow-hidden sm:max-w-sm"

// App-wide rule: every Dialog is a BOTTOM SHEET on mobile and a centered
// modal on desktop (sm+, 640). Mobile → pinned to the bottom edge, full-width,
// top-rounded, slides up. Desktop → centered, zooms in. Baked in here so
// every Dialog gets it for free; individual dialogs only override their
// desktop width (`sm:max-w-*`) / height. Applied AFTER `dialogChromeClass`
// in `DialogContent` so this positioning + the mobile rounding/width win
// over the chrome's defaults (twMerge: last wins).
const dialogDesktopPositionClass =
  // desktop (sm+, 640) → centered modal
  "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:max-w-sm sm:rounded-2xl sm:max-h-none sm:overflow-hidden " +
  "sm:[scroll-padding-top:0px] sm:[scroll-padding-bottom:0px] " +
  "sm:data-open:slide-in-from-bottom-0 sm:data-open:zoom-in-95"

export const dialogPositionClass =
  "fixed z-50 duration-100 " +
  // mobile → bottom sheet, sitting ON TOP of the on-screen keyboard (`--kb`,
  // published by `useKeyboardInset`; 0 when there is none) and capped to the
  // space that leaves, scrolling internally. Anchoring to `bottom: 0` would
  // park the sheet BEHIND the keyboard on iOS (it shrinks the visual
  // viewport, not the layout one).
  //
  // This is the right shape for pickers and lists. It is the WRONG shape for
  // a form whose primary action lives in the footer: on a phone with browser
  // chrome the keyboard leaves ~200px, which title + field + footer do not
  // fit in. Forms use `mobile="form"` (`dialogFormPositionClass`) instead.
  // `rounded-t-[28px]`, not `rounded-t-2xl` (18): the bar's controls are 40px
  // pills, radius 20, and a 20px curve inside an 18px one cannot be nested at
  // any inset — it always reads as fighting the corner. 28 leaves exactly the
  // 8px the bar insets by. See `dialogActionBarBase`.
  "inset-x-0 bottom-[var(--kb,0px)] top-auto translate-x-0 translate-y-0 max-w-full rounded-b-none rounded-t-[28px] " +
  // `svh`, NOT `dvh`: on iOS the DYNAMIC viewport unit reports the height
  // with the browser chrome COLLAPSED, so while the URL bar is expanded a
  // sheet sized to `100dvh` overflows the top of the screen and its header
  // scrolls off under the chrome. `svh` is the small (chrome-visible)
  // viewport, which always fits.
  "max-h-[calc(100svh-var(--kb,0px)-8px)] overflow-y-auto " +
  // The sticky footer floats OVER the scrolling content, so the browser's
  // "scroll the focused field into view" would park a field underneath it.
  // `scroll-padding-bottom` reserves the footer's height for that scroll.
  "[scroll-padding-bottom:8rem] " +
  dialogDesktopPositionClass

/* The phone sheet's enter, for the DIALOG rendering only.
 *
 * Below `sm` a sheet is a Drawer, and a Drawer moves by transition — the
 * library drives `--drawer-swipe-movement-y` and expects to interpolate it. A
 * CSS animation beats an inline transform in the cascade, so leaving these on
 * pinned the popup at its starting keyframe: the sheet mounted, sat one
 * screen-height below the fold, and never came up. Hence two classes, applied
 * to the two families, rather than one class with an override on top. */
const dialogAnimationClass =
  "transition-none data-open:animate-in data-open:fade-in-0 " +
  "data-open:slide-in-from-bottom-4 data-open:zoom-in-100"

/* …and the Drawer's equivalent: follow the finger, transition rather than
   animate, and hold still while the finger is down. Mirrors
   `SIDE_CLASSES.bottom` in `sheet.tsx`, which is the same surface reached
   through the other component family. */
const dialogDrawerMotionClass =
  /* The Viewport covers the screen and is `pointer-events: none`, so that the
     backdrop underneath still takes a tap. The popup has to opt back IN, or
     the sheet renders perfectly and nothing inside it can be clicked — every
     press falls through to the backdrop and closes it. `Sheet` carries the
     same class for the same reason. */
  "pointer-events-auto " +
  "[transform:translateY(var(--drawer-swipe-movement-y,0px))] " +
  "transition-[transform,opacity] duration-[240ms] ease-[cubic-bezier(0.2,0,0,1)] " +
  "data-swiping:transition-none " +
  "data-starting-style:[transform:translateY(100%)] " +
  "data-ending-style:[transform:translateY(100%)]"

// `mobile="form"` — the full-screen FORM sheet (Apple Music "New Playlist").
// Anchored to the TOP of the screen and filling it, with the actions in a
// `DialogActionBar` along the top edge where the keyboard can never reach
// them; the field sits near the top; the body scrolls under the bar. The
// sheet still ends at `--kb`, so the browser's scroll-focused-field-into-view
// has a real box to scroll within while the keyboard is up. This removes the
// height budget instead of negotiating with it.
//
// The chrome's padding/gap are zeroed on mobile: the bar is full-bleed and
// `DialogFormBody` re-applies the 12px gutter. Desktop is the same centered
// modal as everything else — the bar hides, the ordinary header/footer show.
export const dialogFormPositionClass =
  "fixed z-50 duration-100 " +
  // The sheet reaches the bottom of the screen and holds the keyboard off with
  // PADDING, rather than ending at `bottom: var(--kb)`. Same content position
  // either way, but the surface keeps going: iOS draws its accessory bar as a
  // floating pill with transparent margins around it, and a sheet that stopped
  // at the keyboard's edge let the page show through those margins as a strip
  // of blurred backdrop under the sheet.
  "inset-x-0 top-0 bottom-0 max-sm:pb-[var(--kb,0px)] translate-x-0 translate-y-0 max-w-full max-h-none rounded-none " +
  // `overflow-hidden`, NOT `auto`: the sheet is three bands — sticky bar,
  // scrolling body, action row — and only the BODY scrolls. If the popup
  // itself scrolled, a sticky action row would overlay whatever passed under
  // it (it covered the privacy toggle) instead of the body ending above it.
  "flex flex-col gap-0 p-0 overflow-hidden " +
  "[scroll-padding-top:4rem] [scroll-padding-bottom:1rem] " +
  "sm:grid sm:gap-5 sm:p-6 " +
  dialogDesktopPositionClass

// The form sheet's top bar: Cancel · title · primary action. Same frosted
// glass as `MobileHeader` (it IS a mobile header, for a modal), sticky so
// the actions stay put while the body scrolls beneath. Mobile only.
// No rule under the bar: the sheet is one surface, and a hairline right under
// the title reads as a header that isn't there.
const dialogActionBarBase =
  "sticky top-0 z-10 shrink-0 " +
  // 54px: an 8px inset, a 40px control, 6px under it. `min-h-10` is only the
  // floor for a bar with nothing in it.
  //
  // The controls used to be 32 (`icon-sm`/`sm`) and the bar 40, which is the
  // right arithmetic for a ✕ and the wrong one for what the trailing slot
  // mostly holds: Save, Done and "Add 12" are the only way FORWARD the screen
  // has, and 32px of that under a thumb is the one thing in this bar that
  // cannot be spent.
  //
  // The 8px is CONCENTRIC, not a guess. A `Button` is a pill — at 40px tall
  // its corner radius is 20 — and the sheet's top corner is 28
  // (`rounded-t-[28px]`). Outer radius = inner radius + padding, so the only
  // inset at which the two curves are parallel is 28 − 20 = 8, on both axes
  // at once, which is why the top inset is a real number now and not the
  // 2px hair it was. Change the sheet's corner or the button's height and
  // this number moves with them.
  //
  // `--sheet-bar-h` in app.css must match the total.
  "flex items-center justify-between gap-2 min-h-10 px-2 pt-[max(8px,env(safe-area-inset-top))] pb-1.5 " +
  "sm:hidden"

/* `.sheet-glass`, not `.frosted-glass`: the page's glass mixes `--background`
   and carries a sheen, which over a `--popover` sheet shows as a band the
   width of the bar. The sheet's own glass is its own colour, so it disappears
   into the surface and only shows itself by blurring what scrolls under. */
export const dialogActionBarClass = "sheet-glass " + dialogActionBarBase

// Body of a form sheet on mobile: restores the chrome's gutter + gap that
// `dialogFormPositionClass` zeroed, clears the home indicator at the bottom.
// On desktop it dissolves into the modal's own grid (`display: contents`).
export const dialogFormBodyClass =
  // `flex-1 min-h-0 overflow-y-auto` — the body is the only scrolling band.
  // `gap-3` (not the desktop 20px): on a phone every gap competes with the
  // keyboard for the same ~200px.
  // `overflow-x-hidden`: base-ui's Switch hides its real input as a 1px fixed
  // box, which is enough to give the scroll box a horizontal scrollbar of its
  // own — a grey rule across the sheet, right above the action.
  "flex flex-col gap-3 flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-3 sm:contents sm:overflow-visible"

// The form sheet's action row: the confirming button pinned below the body,
// never overlapping it (the body scrolls, this doesn't).
//
// NO surface of its own. The action is a floating pill on the sheet, not a
// bar bolted across the bottom of it — a band with its own fill draws a line
// under the form and turns one surface into two.
//
// It carried `bg-popover` for a while, and the reason was real at the time:
// the sheet then ENDED at `var(--kb)`, so a transparent action band had the
// page showing through the strip between the sheet and the keyboard, which
// read as a seam. The sheet reaches the bottom of the screen now and holds
// the keyboard off with padding, so what is behind this band is the sheet
// itself — and the fill it was given to hide the page has nothing left to
// hide. The pill's shadow is what makes it float.
//
// Mobile only — desktop uses the ordinary `DialogFooter`.
export const dialogFormActionsClass =
  "shrink-0 px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:hidden"

/*
 * The scrolling list band of a sheet. `-mx-2` (and NO matching padding):
 * `MediaListItem` brings its own `pl-2`, so a symmetric `px-2` would push
 * every cover 8px past the gutter and out of line with the title, the
 * field and the footer. Letting the rows' hover surface bleed into the
 * gutter is the point of the negative margin.
 *
 * Height comes from flex — `flex-1 min-h-0` inside a `flex flex-col`
 * sheet — never a `vh` cap, which can't know what the other bands cost.
 */
export const dialogListClass =
  "flex flex-col min-w-0 flex-1 min-h-0 overflow-y-auto -mx-2"

// The one height of a dialog with tabs: 80% of the window, phone and desktop.
// One that followed its content resized on every tab change — on desktop the
// footer moved under the pointer, on a phone the whole sheet jumped and took
// the tabs with it. The credits dialog found the value (and holds it in its own
// classes); the release editor uses it through `fixedHeight="tabs"`.
// The keyboard needs nothing here: the sheet's own `max-h` is
// `100svh - var(--kb) - 8px`, so the height gives way when that is less.
// Whole pixels, and on desktop placed at a whole 10svh rather than translated
// by half its height: 80svh is fractional, the base centring then puts the
// dialog on a half pixel, and anything sticky inside wobbles 1–2px as the
// panel scrolls.
export const dialogTabsHeightClass =
  "h-[round(down,80svh,1px)] sm:top-[round(down,10svh,1px)] sm:translate-y-0"

// `text-small` (19px): a sheet title sits on the same line as the ✕ and
// reads as a label for the screen, not a headline — 21px crowded it.
export const dialogTitleClass =
  "font-heading text-small leading-none font-medium"

export const dialogDescriptionClass =
  "text-small text-muted-foreground *:[a]:state-fade *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground"

/*
 * Header: [leading control] then the title stack, both starting on the
 * sheet's gutter line — the same left edge as the rows, the field and the
 * footer below it. A back control takes its OWN line rather than sitting
 * beside the title: inline it would indent the title by its own width and
 * nothing underneath would line up.
 *
 * Everything is left-aligned, phones included. A centred title reads as a
 * screen header, but it breaks the one vertical edge the sheet otherwise
 * holds, and a title that grows then shifts against fixed content below.
 */
// `min-h-8` matches the close button, so a title-only header is exactly as
// tall as one with a control in it — and no more: on a phone the space
// above the title is rows the list doesn't get.
export const dialogHeaderClass = "flex flex-col items-start gap-1 min-w-0 min-h-8 justify-center"
// `pr-8` keeps a long title clear of the ✕, which is positioned absolutely
// in the sheet's corner and so takes no space of its own.
export const dialogHeaderStackClass = "w-full min-w-0 flex flex-col gap-1.5 pr-8"
export const dialogHeaderSpacerClass = "size-8 shrink-0 sm:hidden"

// Negative margins must match the chrome's padding at BOTH sizes, or the
// full-bleed footer stops reaching the edges. `pb` also clears the iOS home
// indicator, so the actions sit at the bottom of the sheet without the OS
// handle overlapping them.
export const dialogFooterClass =
  "-mx-3 -mb-3 sm:-mx-6 sm:-mb-6 mt-2 flex flex-col-reverse gap-2 rounded-b-xl sm:rounded-b-2xl border-t bg-muted " +
  // Sticky on mobile so the actions never scroll out of reach when the sheet
  // is short. `bottom` cancels the footer's own negative margin so it parks
  // flush with the sheet's edge. The sheet itself already clears the keyboard,
  // so no `--kb` here. Desktop doesn't scroll: static.
  "sticky bottom-[-0.75rem] z-10 sm:static " +
  "px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:p-6 sm:flex-row sm:justify-end"

// ─── Live Dialog (portal-rendered, modal) ────────────────────────────────────

/*
 * A bottom sheet on a phone is a DRAWER, and says so to the library.
 *
 * Below `sm` a `mobile="sheet"` dialog renders Base UI's `Drawer` instead of
 * its `Dialog`: same markup, same classes, but the pull-down gesture comes
 * from the primitive rather than from 200 lines of ours. `useSheetDrag` — the
 * hook that used to supply it — is gone with this, and half of `gesture.ts`
 * with it.
 *
 * Why the two families cannot simply be mixed: every part reads its own
 * root's context, so a `Dialog.Title` inside a `Drawer.Root` finds nothing.
 * The root therefore has to know the presentation BEFORE the content renders,
 * which is why `mobile` moved from `DialogContent` up to `Dialog` — where it
 * arguably belonged anyway. How a dialog is presented is a property of the
 * dialog, not of the box inside it.
 *
 * `mobile="form"` stays a Dialog on purpose. It is the full-screen form sheet,
 * and a Drawer always carries a swipe: a downward flick over a half-filled
 * form is not a gesture that should discard it.
 */
/* The two families take the same props at runtime and different ones in the
   types — the event-detail objects are named differently and nothing else
   diverges. Loosening the COMPONENT rather than the props keeps every call
   site's props checked against the Dialog types, which is where the app's
   own API lives. */
type AnyPart = React.ComponentType<Record<string, unknown>>
function pick(drawer: boolean, a: unknown, b: unknown) {
  return (drawer ? a : b) as AnyPart
}

interface DialogMode {
  mobile: "sheet" | "form"
  /** True when this dialog is currently rendering as a Drawer. */
  asDrawer: boolean
}
const DialogModeContext = React.createContext<DialogMode>({ mobile: "sheet", asDrawer: false })
const useDialogMode = () => React.useContext(DialogModeContext)

function Dialog({
  mobile = "sheet",
  ...props
}: DialogPrimitive.Root.Props & {
  /** Phone presentation. `sheet` (default) — a bottom sheet, which below `sm`
   *  is a Base UI `Drawer` and answers a pull-down. `form` — the full-screen
   *  sheet anchored to the top, actions in a `DialogActionBar`; use it for
   *  anything with a text field whose primary action must survive the
   *  keyboard. Desktop is identical either way. */
  mobile?: "sheet" | "form"
}) {
  const isMobile = useIsMobile()
  const asDrawer = isMobile && mobile === "sheet"
  const Root = DrawerPrimitive.Root as AnyPart
  const mode = React.useMemo(() => ({ mobile, asDrawer }), [mobile, asDrawer])
  return (
    <DialogModeContext.Provider value={mode}>
      {asDrawer
        /* `down`, and on the ROOT: the popup reads the direction from context,
           so it cannot be derived from what the content declares. */
        /* The two roots take the same props with differently-named event
           detail types; the runtime shape is identical, so the cast is the
           honest way to say "same call, different family". */
        ? <Root data-slot="dialog" swipeDirection="down" {...props} />
        : <DialogPrimitive.Root data-slot="dialog" {...props} />}
    </DialogModeContext.Provider>
  )
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  const { asDrawer } = useDialogMode()
  const P = pick(asDrawer, DrawerPrimitive.Trigger, DialogPrimitive.Trigger)
  return <P data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  const { asDrawer } = useDialogMode()
  const P = pick(asDrawer, DrawerPrimitive.Portal, DialogPrimitive.Portal)
  return <P data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  const { asDrawer } = useDialogMode()
  const P = pick(asDrawer, DrawerPrimitive.Close, DialogPrimitive.Close)
  return <P data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  const { asDrawer } = useDialogMode()
  const Backdrop = pick(asDrawer, DrawerPrimitive.Backdrop, DialogPrimitive.Backdrop)
  return (
    <Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0",
        // Thins as a sheet is dragged away (`--sheet-drag-progress`, published
        // by `useSheetDrag`), the same coupling Base UI's Drawer gives its own
        // backdrop. The page brightening under the finger is what makes the
        // sheet feel attached to it.
        // Opacity and its coupling to the drag live in `app.css` — a Tailwind
        // arbitrary value cannot hold `calc(1 - var(--x, 0))`. Here: timing.
        "transition-opacity duration-150 ease-[cubic-bezier(0.2,0,0,1)]",
        className
      )}
      {...props}
    />
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  fixedHeight = false,
  ref,
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean
  /** The content sets its own height and keeps it: no grow-on-first-scroll
   *  detent. For a dialog with a fixed height and its own inner scroller
   *  (the credits dialog), where the detent read as the sheet jumping to
   *  nearly the full screen the moment the reader scrolled.
   *
   *  `"tabs"`: the Dialog sets the height itself, 80% of the window on every
   *  screen (`dialogTabsHeightClass`). For a dialog with tabs, whose height
   *  must not follow the tab. */
  fixedHeight?: boolean | "tabs"
}) {
  /* The presentation is the ROOT's, not the content's — see `Dialog`. A
     content component cannot choose it, because by the time it renders the
     family is already decided. */
  const { mobile, asDrawer } = useDialogMode()
  const Popup = pick(asDrawer, DrawerPrimitive.Popup, DialogPrimitive.Popup)
  const form = mobile === "form"
  const sheet = useIsMobile()

  /* Pull-down-to-dismiss. A `Sheet` inherits this from Base UI's Drawer; a
     Dialog presented as a bottom sheet by CSS has to be given it, or the only
     way out on a phone is a 32px ✕ in the far corner. Bottom sheets only —
     the form sheet fills the screen and is a form, where a stray downward
     drag would throw away what was typed. The hook closes by clicking the
     dialog's own close button, so focus goes back where it came from. */
  const [popupEl, setPopupEl] = React.useState<HTMLDivElement | null>(null)

  /* A sheet opened at its content's height leaves a strip of dimmed page
     above it — the peek that says there is a page behind this. The moment the
     reader scrolls, that strip has outlived its job: they are reading, not
     glancing. So the FIRST scroll grows the sheet to the full screen instead
     of scrolling, the scroll position is put back, and everything after that
     is an ordinary scroll. Two detents, in the phrasing iOS uses, moved
     between by the reader's own gesture rather than a handle.

     Bottom sheets only — a form sheet already fills the screen — and only
     when there is something to take: a short sheet, or one that opened at the
     cap already because its content is long, returns `false` and keeps the
     scroll.

     The growth is animated from a MEASURED pixel height, since CSS cannot
     interpolate from `height: auto`; `max-height` is lifted with it, or the
     sheet animates into the very cap that made the gap. */
  React.useEffect(() => {
    // `!sheet`: on desktop the same popup is a centred dialog, and growing it
    // to the window on first scroll made a 680px dialog jump to full height
    // the moment its band scrolled. The detent belongs to the bottom sheet.
    if (!popupEl || form || fixedHeight || !sheet) return
    let grown = false

    /* Where the grown sheet lives once the animation is over: the same cap the
       class already carries, as a value rather than a pixel count. A grown
       sheet that kept its measured `height` stayed that tall when the keyboard
       came up — anchored to `bottom: var(--kb)`, a 804px sheet in the 486px
       above a keyboard puts its own header 318px off the top of the screen,
       which is the blank-sheet-with-a-field-at-the-bottom bug again, arriving
       by a different door. */
    const CAP = "calc(100svh - var(--kb, 0px) - 8px)"

    const grow = () => {
      const from = popupEl.getBoundingClientRect().height
      // Measure against the space the KEYBOARD leaves, not the window: the
      // detent can be taken while a field is focused.
      const kb = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue("--kb"),
      ) || 0
      const to = Math.round(window.innerHeight - kb - 8)
      if (to <= from + 8) return false
      popupEl.style.height = `${Math.round(from)}px`
      void popupEl.offsetHeight
      popupEl.style.transition = "height 280ms cubic-bezier(0.2, 0, 0, 1)"
      popupEl.style.height = `${to}px`
      popupEl.style.maxHeight = `${to}px`
      const done = () => {
        popupEl.style.transition = ""
        // Hand the height back to a formula, so the sheet keeps following the
        // keyboard for the rest of its life.
        popupEl.style.height = CAP
        popupEl.style.maxHeight = CAP
        popupEl.removeEventListener("transitionend", done)
      }
      popupEl.addEventListener("transitionend", done)
      return true
    }

    // Capture, because the scroll happens on a descendant and scroll does not
    // bubble. The popup's own scroll is pinned elsewhere, so anything arriving
    // here is a band inside it.
    const onScroll = (e: Event) => {
      if (grown) return
      const box = e.target as HTMLElement
      if (!box || box === popupEl || box.scrollTop <= 0) return
      grown = true
      if (grow()) box.scrollTop = 0
    }

    popupEl.addEventListener("scroll", onScroll, { capture: true, passive: true })
    return () => popupEl.removeEventListener("scroll", onScroll, { capture: true })
  }, [popupEl, form, fixedHeight, sheet])

  /* When the sheet SHRINKS, the focused field has to be found again.
     
     The browser scrolls a field into view when it is focused — and at that
     moment the sheet is still its full height, so usually there is nothing to
     do and it does nothing. The keyboard arrives a beat later, the sheet
     collapses to the ~170px above it, and the scrolling band keeps the
     offset it had: what is now on screen is whatever happened to be at that
     offset, which is not the field. Tapping a price field showed the
     monetisation card two rows above it, with the caret somewhere below.
     
     There is no event for "the keyboard finished opening", but there is one
     for "this box changed size", and that is the thing that actually breaks
     the scroll position. So: while a field inside the popup holds focus, any
     change to the popup's height re-reveals it. `block: "center"` because a
     band this short has no room for the browser's default nearest-edge
     answer, and the field's own label belongs on screen with it.
     
     Skipped for the first measurement, which is the observer reporting the
     size the sheet opened at. */
  React.useEffect(() => {
    if (!popupEl) return
    let first = true
    let frame = 0
    const observer = new ResizeObserver(() => {
      if (first) { first = false; return }
      const el = document.activeElement as HTMLElement | null
      if (!el || el === popupEl || !popupEl.contains(el)) return
      if (!el.matches("input, textarea, select, [contenteditable]")) return
      // Next frame: the observer fires DURING layout, and scrolling from
      // inside it is both ignored and a loop-detection warning.
      if (frame) cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        el.scrollIntoView({ block: "center" })
      })
    })
    observer.observe(popupEl)
    return () => { observer.disconnect(); if (frame) cancelAnimationFrame(frame) }
  }, [popupEl])

  /* A sheet's own box must never scroll. `overflow-hidden` stops a FINGER
     from scrolling it, but not the browser: focusing a field near the bottom
     makes the engine scroll the nearest scrollable ancestor to reveal the
     caret, and an `overflow: hidden` box still qualifies. That is what took
     the title bar off the top of the Add-music sheet the moment the keyboard
     opened — the bands are positioned against the popup, so all of them went
     up with it, leaving a blank sheet with a field at the bottom.
     Scrolling it back is the only reliable answer: the engine does this
     without an event we can decline. */
  React.useEffect(() => {
    if (!popupEl) return
    const pin = () => {
      if (popupEl.scrollTop !== 0) popupEl.scrollTop = 0
      if (popupEl.scrollLeft !== 0) popupEl.scrollLeft = 0
    }
    popupEl.addEventListener("scroll", pin, { passive: true })
    return () => popupEl.removeEventListener("scroll", pin)
  }, [popupEl])
  const closeRef = React.useRef<HTMLButtonElement>(null)
  return (
    <DialogPortal>
      <DialogOverlay />
      {/* The keyboard skirt: the sheet's surface, continued down behind the
          keyboard. iOS draws the accessory bar as a floating pill with
          transparent margins, and a sheet that simply ends at the keyboard's
          edge lets the page show through them — a strip of blurred backdrop
          wedged between the sheet and the bar. Its own element rather than
          padding on the popup, because the popup is also the SCROLL box here
          and its footer positions against the padding edge; the form sheet,
          which scrolls in a band instead, pads itself and needs none of this.
          Zero-height (so invisible) whenever there is no keyboard. */}
      {!form && (
        <div
          aria-hidden="true"
          data-slot="dialog-keyboard-skirt"
          className="fixed inset-x-0 bottom-0 z-50 h-[var(--kb,0px)] bg-popover sm:hidden"
        />
      )}
      {/* `Drawer.Viewport` is where the swipe lives — the popup alone does not
          carry it. Fixed and inert, so it covers the screen for the gesture
          without taking pointer events from the page behind. */}
      <MaybeViewport on={asDrawer}>
      <Popup
        ref={useMergedRefs(setPopupEl, ref)}
        data-slot="dialog-content"
        data-mobile={mobile}
        className={cn(
          dialogChromeClass,
          form ? dialogFormPositionClass : dialogPositionClass,
          asDrawer ? dialogDrawerMotionClass : dialogAnimationClass,
          fixedHeight === "tabs" && dialogTabsHeightClass,
          className,
        )}
        {...props}
      >
        {children}
        {/* The pull-down, drawn. Bottom sheets only — a `mobile="form"` sheet
            fills the screen and is not dismissed by dragging — and phones
            only, since the desktop presentation is a centred modal.

            OVERLAID rather than in the flow: these sheets open with either a
            bar or a header across the top, and a band of its own would cost a
            row for a 4px pill. It is centred, so it clears the bar's leading
            and trailing controls, and it sits above the bar's own top inset,
            so it clears a centred title too.

            This is the piece that was missing once Save took the ✕'s corner
            in the release editor: the sheet had no ✕ and nothing at all
            saying it could be left by pulling it down. */}
        {!form && <SheetGrabber className="absolute left-1/2 top-1.5 z-20 -translate-x-1/2 sm:hidden" />}
        {/* The gesture's own exit door: always mounted, even when the visible
            ✕ is not, so a pull-down works on a sheet that hides its ✕. */}
        <DialogClose ref={closeRef} className="hidden" aria-hidden="true" tabIndex={-1} />
        {showCloseButton && (
          <DialogClose
            data-slot="dialog-close"
            render={
              <Button
                variant="ghost"
                // Vertically centred on the HEADER ROW, not on the sheet's
                // corner — it sits at the gutter, exactly where the row
                // starts, so title and ✕ share a centre line. `right-2`
                // keeps it nearer the edge than the gutter, where a 32px
                // target wants to be.
                /* One inset, both axes, both breakpoints. It was
                   `top-3 right-2 sm:top-6` — three different numbers, so the
                   ✕ measured 25px from the top and 9px from the right and sat
                   visibly low and tight in the corner. A corner control has
                   exactly one distance to get right, and it is the same one
                   twice. */
                /* On a phone the ✕ of a bottom sheet is INVISIBLE but still
                   there (Nov 2026): the grabber, the pull-down, the backdrop
                   and Escape close it, and a visible ✕ in the tightest
                   corner competed with the content. It stays in the
                   accessibility tree and the tab order — VoiceOver, Switch
                   Control and a keyboard have no drag — and shows itself
                   when focused from the keyboard. The form sheet hides it
                   outright: its bar carries the way out. Desktop: always
                   visible. */
                className={cn(
                  "absolute top-4 right-4",
                  form
                    ? "max-sm:hidden"
                    : "max-sm:sr-only max-sm:focus-visible:not-sr-only max-sm:focus-visible:absolute",
                )}
                size="icon-sm"
              />
            }
          >
            <XIcon
            />
            <span className="sr-only">Close</span>
          </DialogClose>
        )}
      </Popup>
      </MaybeViewport>
    </DialogPortal>
  )
}

/* The Drawer's swipe surface, and nothing at all when the dialog is a Dialog.
   A wrapper rather than a branch around the whole tree, so the popup and its
   children are written once. */
function MaybeViewport({ on, children }: { on: boolean; children: React.ReactNode }) {
  if (!on) return children
  return (
    <DrawerPrimitive.Viewport className="fixed inset-0 z-50 pointer-events-none">
      {children}
    </DrawerPrimitive.Viewport>
  )
}

function DialogHeader({
  className, children, leading, ...props
}: React.ComponentProps<"div"> & {
  /** Optional control at the left edge — a back chevron on a drilled-in
   *  step. Without one the slot still holds its width on a phone, so the
   *  title doesn't shift when a step gains or loses it. */
  leading?: React.ReactNode
}) {
  return (
    <div data-slot="dialog-header" className={cn(dialogHeaderClass, className)} {...props}>
      {/* Optical, not box, alignment: an icon button is 32px around a 16px
          glyph, so its box hangs 8px left for the glyph to land on the same
          line as the content below. */}
      {leading && <span className="shrink-0 -ml-2">{leading}</span>}
      <div className={dialogHeaderStackClass}>{children}</div>
    </div>
  )
}

/*
 * DialogActionBar — the top bar of a `mobile="form"` sheet on phones:
 * `leading` (Cancel) · title · `trailing` (the primary action, as a text
 * button). Hidden from `sm` (640) up, where the ordinary DialogHeader / DialogFooter
 * take over — so a form renders BOTH, gated by `useIsMobile()`, never two
 * `DialogTitle`s at once.
 */
function DialogActionBar({
  className,
  leading,
  trailing,
  children,
  plain = false,
  ...props
}: React.ComponentProps<"div"> & {
  leading?: React.ReactNode
  trailing?: React.ReactNode
  /** Drop the glass entirely — for a bar with nothing behind it at all.
   *  Rarely what you want now that the glass is the sheet's own colour
   *  (`.sheet-glass`) and therefore invisible at rest; it was the answer when
   *  the bar wore the PAGE's glass and showed as a band. Unlayered CSS either
   *  way, so a utility class cannot override it — the bar has to leave it
   *  off. */
  plain?: boolean
}) {
  return (
    <div
      data-slot="dialog-action-bar"
      className={cn(plain ? dialogActionBarBase : dialogActionBarClass, className)}
      {...props}
    >
      <div className="flex min-w-0 shrink-0 items-center">{leading}</div>
      {/* Title centred on the bar, not between the two buttons, so it
          doesn't drift when Cancel and the action differ in width. */}
      <div className="absolute inset-x-0 pointer-events-none flex justify-center px-20">
        {children}
      </div>
      <div className="flex min-w-0 shrink-0 items-center justify-end">{trailing}</div>
    </div>
  )
}

function DialogFormBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-form-body"
      className={cn(dialogFormBodyClass, className)}
      {...props}
    />
  )
}

/**
 * DialogFormActions — the confirming action of a `mobile="form"` sheet,
 * pinned below the scrolling body. Renders nothing on desktop, where
 * `DialogFooter` does the job.
 */
function DialogFormActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-form-actions"
      className={cn(dialogFormActionsClass, className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(dialogFooterClass, className)}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          Close
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(dialogTitleClass, className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(dialogDescriptionClass, className)}
      {...props}
    />
  )
}

// ─── Static preview (kitchen-sink + design docs) ─────────────────────────────
//
// Renders the same visual chrome as a live Dialog, but as an inline styled
// div — no portal, no backdrop, no fixed positioning. Use to show every
// dialog variant at a glance in documentation. Shares the chrome class
// constants with the live components, so chrome changes update both.
//
// Inside, you compose with `DialogPreviewHeader` / `DialogPreviewTitle` /
// `DialogPreviewDescription` / `DialogPreviewFooter` — these are plain
// elements styled with the same class constants the real components use.

// What the preview looks like when `useIsMobile()` says phone — inside the
// design system's frame that is the window CHIP, not the browser. The live
// dialog gets this shape from `sm:` classes, which read the real browser and
// so cannot follow a chip; the preview therefore restates the phone half with
// `!` so it beats the `sm:` half that still matches on a desktop screen:
// full width, top corners only, the 12px sheet gutter and 8px band gap.
export const dialogPreviewPhoneClass =
  "!w-full !max-w-full !rounded-t-[28px] !rounded-b-none !p-3 !gap-2 " +
  "[&_[data-slot=dialog-preview-title]]:!text-small"

/*
 * The bottom-sheet recipe for an ANCHORED popup — a Select list, a DatePicker
 * calendar — below the 640 presentation gate.
 *
 * It lives here, with the rest of the sheet vocabulary, because more than one
 * component needs it: it was private to `select.tsx`, and the DatePicker then
 * had to either copy it or stay a floating popover on a phone. Two copies of
 * a shape is how two surfaces stop matching.
 *
 * Tailwind v4 marks a utility important with a TRAILING `!`, not with
 * `!important` inside the brackets — the latter silently produces no rule.
 * The important is load-bearing: Base UI writes the anchored position as an
 * inline style, and an inline style loses only to `!important`.
 */
export const sheetPositionerClass =
  "[position:fixed]! [inset:auto_0_0_0]! [transform:none]! " +
  "[min-width:0]! [max-width:100%]! [width:100%]!"

export const sheetPopupClass =
  "[width:100%]! [max-width:100%]! [max-height:75svh]! " +
  "rounded-b-none rounded-t-[28px] border-t border-border p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] " +
  "shadow-[0_-8px_32px_rgba(0,0,0,0.18)]"

function DialogPreview({
  className,
  phoneClassName,
  children,
  showCloseButton = true,
}: {
  className?: string
  /** Classes the dialog sets for itself on a phone, applied after the
   *  phone preview defaults. A dialog's own `max-sm:` classes cannot reach
   *  the preview: they answer the real window, and the frame only pretends
   *  to be narrow. Pass the same values here, or the preview shows a
   *  different sheet than the one that opens. */
  phoneClassName?: string
  children: React.ReactNode
  showCloseButton?: boolean
}) {
  const phone = useIsMobile()
  return (
    <div
      data-slot="dialog-preview"
      data-mobile={phone ? "sheet" : undefined}
      className={cn("relative", dialogChromeClass, className, phone && dialogPreviewPhoneClass, phone && phoneClassName)}
    >
      {children}
      {/* No ✕ in the phone preview: the real bottom sheet hides it (see
          DialogContent). */}
      {showCloseButton && !phone && (
        <Button
          variant="ghost"
          size="icon-sm"
          className="absolute top-4 right-4"
          aria-label="Close (preview)"
        >
          <XIcon />
        </Button>
      )}
    </div>
  )
}

function DialogPreviewHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn(dialogHeaderClass, className)} {...props}>
      <div className={dialogHeaderStackClass}>{children}</div>
    </div>
  )
}

function DialogPreviewTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <h2 data-slot="dialog-preview-title" className={cn(dialogTitleClass, className)} {...props} />
}

function DialogPreviewDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn(dialogDescriptionClass, className)} {...props} />
}

function DialogPreviewFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn(dialogFooterClass, className)} {...props} />
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogActionBar,
  DialogFormBody,
  DialogFormActions,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  // Preview helpers (static, inline)
  DialogPreview,
  DialogPreviewHeader,
  DialogPreviewTitle,
  DialogPreviewDescription,
  DialogPreviewFooter,
}
