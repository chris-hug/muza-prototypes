# Component changes since 25 November 2026

What changed in the shared parts, why, and where it shows. Older state: commit [e1a63b3](https://github.com/chris-hug/muza-prototypes/commit/e1a63b3).

Each entry links the styleguide section, the source on GitHub, the commits, and the pages that use it. "Where" names the main places, not every call site.

## Sizes and alignment

### Label and icon position in every control

- **Styleguide:** [Button](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#button), [Chips](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#chips), [Tabs](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#tabs), [Toggle](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#toggle), [Select](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#select), [Combobox](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#combobox), [Date Picker](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#datepicker), [Multi Select](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#multi-select)
- **Code:** [control-size.ts](https://github.com/chris-hug/muza-prototypes/blob/main/src/lib/control-size.ts), [filter-button.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/filter-button.tsx)
- **Commits:** [faaef62](https://github.com/chris-hug/muza-prototypes/commit/faaef62) · [d762c6d](https://github.com/chris-hug/muza-prototypes/commit/d762c6d)
- **Changed:** The heights stay 32 / 40 / 48. The label lift, the icon inset (10 / 12 / 16px) and the icon nudge (0 / 1 / 1px) now come from one file. Labels in 40px chips, toggles, tabs and filter buttons moved up to the Button's line. Chevrons, search and calendar icons moved up 1px (2px at 32px height). The Select chevron no longer sits inside the curve at 48px.
- **Why:** Each component had its own numbers, so controls next to each other did not line up.
- **Where:** [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (filters, upload dialog), [Shop › Products](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=products) (filters, create listing), [Shop › Orders](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=orders), [Shop › Settings](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=settings), [Artist](https://muza.imjustsittingherelookingatprettycolours.help/?page=Artist) (discography filters), [Albums](https://muza.imjustsittingherelookingatprettycolours.help/?page=Albums), [Songs](https://muza.imjustsittingherelookingatprettycolours.help/?page=Songs), [Playlists](https://muza.imjustsittingherelookingatprettycolours.help/?page=Playlists), [Explore](https://muza.imjustsittingherelookingatprettycolours.help/?page=Explore)

### Icon stroke

- **Styleguide:** no section of its own
- **Code:** [root.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/app/root.tsx), [media-icons.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/media-icons.tsx)
- **Commits:** [d762c6d](https://github.com/chris-hug/muza-prototypes/commit/d762c6d)
- **Changed:** Icons no longer set their own stroke width; they take 1.5 from the app. The custom media icons are drawn to match.
- **Why:** Single icons carried their own value.
- **Where:** [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album) (player), [Artist](https://muza.imjustsittingherelookingatprettycolours.help/?page=Artist) (sort button), [Home](https://muza.imjustsittingherelookingatprettycolours.help/?page=Home)

### Text beside a picture (new rule)

- **Styleguide:** [Media Header](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#media-header), [Release Card](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#release-card)
- **Code:** [DESIGN_SYSTEM.md](https://github.com/chris-hug/muza-prototypes/blob/main/DESIGN_SYSTEM.md) ("Text beside a picture"), [media-header.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/media-header.tsx)
- **Commits:** [11969ea](https://github.com/chris-hug/muza-prototypes/commit/11969ea)
- **Changed:** Where text starts at the top of a picture, its capitals line up with the picture's top edge. Next to small pictures the text sits 2px lower.
- **Why:** The empty space above the letters made titles look lower than the picture.
- **Where:** [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album) (header, cart), [Artist › Shop](https://muza.imjustsittingherelookingatprettycolours.help/?page=Artist&artist-tab=products) (product dialog), [Shop › Orders](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=orders) (order items), [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (release editor)

## Tabs, chips, badges

### Tabs

- **Styleguide:** [Tabs](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#tabs)
- **Code:** [tabs.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/tabs.tsx)
- **Commits:** [faaef62](https://github.com/chris-hug/muza-prototypes/commit/faaef62) · [d762c6d](https://github.com/chris-hug/muza-prototypes/commit/d762c6d) · [7618086](https://github.com/chris-hug/muza-prototypes/commit/7618086) · [11969ea](https://github.com/chris-hug/muza-prototypes/commit/11969ea)
- **Changed:** Line tabs span the row and draw one line. Line and pill tabs fade at the end only where more tabs follow. The active tab scrolls to the middle reliably. Hovering the active pill no longer makes it lighter.
- **Why:** Two or three lines were stacked under the tabs, and on a phone nothing showed that the row scrolls.
- **Where:** Line: [Artist](https://muza.imjustsittingherelookingatprettycolours.help/?page=Artist), [Settings](https://muza.imjustsittingherelookingatprettycolours.help/?page=Settings), [Wallet](https://muza.imjustsittingherelookingatprettycolours.help/?page=Wallet), [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (release editor). Pill: [Shop › Products](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=products) (page tabs), [Analytics](https://muza.imjustsittingherelookingatprettycolours.help/?page=Analytics), [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album) (open player)

### Chips

- **Styleguide:** [Chips](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#chips)
- **Code:** [chip.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/chip.tsx)
- **Commits:** [d762c6d](https://github.com/chris-hug/muza-prototypes/commit/d762c6d)
- **Changed:** The 40px chip's label sits on the Button's line. The phone filter row uses 40px chips instead of 32px.
- **Why:** The filter row and the search field on the neighbouring tab had different heights.
- **Where:** [Albums](https://muza.imjustsittingherelookingatprettycolours.help/?page=Albums), [Playlists](https://muza.imjustsittingherelookingatprettycolours.help/?page=Playlists), [Songs](https://muza.imjustsittingherelookingatprettycolours.help/?page=Songs), [Explore](https://muza.imjustsittingherelookingatprettycolours.help/?page=Explore) (search results), [Artist › Shop](https://muza.imjustsittingherelookingatprettycolours.help/?page=Artist&artist-tab=products)

### Badge

- **Styleguide:** [Badge](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#badge)
- **Code:** [badge.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/badge.tsx)
- **Commits:** [5d58cd7](https://github.com/chris-hug/muza-prototypes/commit/5d58cd7) · [faaef62](https://github.com/chris-hug/muza-prototypes/commit/faaef62)
- **Changed:** Success badges use the new success colours. The count on an active pill tab is one step darker than the pill.
- **Why:** The count looked like a hole in the pill.
- **Where:** [Shop › Orders](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=orders) (status and tab count), [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (upload dialog)

## Fields and menus

### Select

- **Styleguide:** [Select](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#select)
- **Code:** [select.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/select.tsx)
- **Commits:** [faaef62](https://github.com/chris-hug/muza-prototypes/commit/faaef62)
- **Changed:** New `secondary` variant (filled pill). Options can have a second line that explains them.
- **Why:** The shop switcher needed a control for a bar, not a form field.
- **Where:** [Shop › Products](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=products) (shop switcher, create listing), [Shop › Settings](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=settings) (shop status)

### Combobox

- **Styleguide:** [Combobox](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#combobox)
- **Code:** [combobox.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/combobox.tsx)
- **Commits:** [beff8f3](https://github.com/chris-hug/muza-prototypes/commit/beff8f3) · [9a344b4](https://github.com/chris-hug/muza-prototypes/commit/9a344b4) · [faaef62](https://github.com/chris-hug/muza-prototypes/commit/faaef62) · [6d3eabe](https://github.com/chris-hug/muza-prototypes/commit/6d3eabe) · [7618086](https://github.com/chris-hug/muza-prototypes/commit/7618086)
- **Changed:** The list stays on its side and shrinks instead of flipping. Long lists scroll. A click on the label focuses the field. New `side` prop for fields at the bottom of a page.
- **Why:** Flipping froze Shop settings, and the country list could not be scrolled.
- **Where:** [Shop › Settings](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=settings) (tax residency, zones), [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (upload as), [Shop › Products](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=products) (create listing), [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album) (cart address)

### Date Picker

- **Styleguide:** [Date Picker](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#datepicker)
- **Code:** [date-picker.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/date-picker.tsx)
- **Commits:** [faaef62](https://github.com/chris-hug/muza-prototypes/commit/faaef62) · [d762c6d](https://github.com/chris-hug/muza-prototypes/commit/d762c6d)
- **Changed:** Arrows, Today and Clear align with the calendar's edge. 12px side margin on phones.
- **Why:** They sat further in than the calendar.
- **Where:** [Shop › Products](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=products) (create listing), [Shop › Settings](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=settings)

### Input

- **Styleguide:** [Input](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#input)
- **Code:** [input.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/input.tsx)
- **Commits:** [7618086](https://github.com/chris-hug/muza-prototypes/commit/7618086)
- **Changed:** The text in front of the value can be up to three characters.
- **Why:** Prices now read US$ instead of $.
- **Where:** [Shop › Settings](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=settings) (shipping rates), [Wallet](https://muza.imjustsittingherelookingatprettycolours.help/?page=Wallet) (transfer), [Artist › Shop](https://muza.imjustsittingherelookingatprettycolours.help/?page=Artist&artist-tab=products) (product dialog)

### Checkbox

- **Styleguide:** [Checkbox & Radio](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#checkbox)
- **Code:** [checkbox.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/checkbox.tsx)
- **Commits:** [11969ea](https://github.com/chris-hug/muza-prototypes/commit/11969ea)
- **Changed:** A checkbox with a label sits 4px lower, centred on the first line of its text.
- **Why:** It sat too high next to longer text.
- **Where:** [Settings](https://muza.imjustsittingherelookingatprettycolours.help/?page=Settings) (email notifications), [Shop › Settings](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=settings) (legal), [Shop › Orders](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=orders) (refund)

### Split Button (new)

- **Styleguide:** [Split Button](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#split-button)
- **Code:** [split-button.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/split-button.tsx)
- **Commits:** [faaef62](https://github.com/chris-hug/muza-prototypes/commit/faaef62)
- **Changed:** One main action, with a menu for the alternatives.
- **Why:** "Upload music" has a common case (release) and a rare one (catalog).
- **Where:** [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music)

### Menu

- **Styleguide:** [Menu](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#menu), [Detail Menu](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#detail-more-button)
- **Code:** [dropdown-menu.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/dropdown-menu.tsx), [detail-more-button.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/detail-more-button.tsx)
- **Commits:** [faaef62](https://github.com/chris-hug/muza-prototypes/commit/faaef62) · [d762c6d](https://github.com/chris-hug/muza-prototypes/commit/d762c6d)
- **Changed:** Entries can have a second line. On phones the icons stand on the shared 12px margin.
- **Why:** Phone sheets each had their own margin.
- **Where:** [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (upload menu), [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album) (⋯ menu), [Playlist](https://muza.imjustsittingherelookingatprettycolours.help/?page=Playlist) (⋯ menu), [Purchases](https://muza.imjustsittingherelookingatprettycolours.help/?page=Purchases)

## Dialogs and sheets

### Dialog

- **Styleguide:** [Dialog](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#dialog)
- **Code:** [dialog.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/dialog.tsx)
- **Commits:** [7618086](https://github.com/chris-hug/muza-prototypes/commit/7618086)
- **Changed:** New `fixedHeight="tabs"`: a dialog with tabs keeps 80% of the window height on every screen. On desktop a dialog no longer jumps to full height on first scroll.
- **Why:** The dialog resized on every tab change.
- **Where:** Tabs height: [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (release editor). Scroll fix: every desktop dialog

### Sheet and Alert Dialog

- **Styleguide:** [Drawer](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#drawer), [Alert Dialog](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#alertdialog)
- **Code:** [sheet.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/sheet.tsx), [alert-dialog.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/alert-dialog.tsx)
- **Commits:** [d762c6d](https://github.com/chris-hug/muza-prototypes/commit/d762c6d)
- **Changed:** 12px side margin on phones, 24px from 640.
- **Why:** Sheets sat further in than the page behind them.
- **Where:** [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album) (cart, song menu), [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (filters on a phone), [Shop › Settings](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=settings) (remove a zone)

### Separator

- **Styleguide:** [Separator](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#separator)
- **Code:** [separator.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/separator.tsx)
- **Commits:** [7618086](https://github.com/chris-hug/muza-prototypes/commit/7618086)
- **Changed:** The line is visible again.
- **Why:** A wrong selector left it 0px high.
- **Where:** [Artist › Shop](https://muza.imjustsittingherelookingatprettycolours.help/?page=Artist&artist-tab=products) (product dialog), [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album) (cart)

## Colours

### Status colours

- **Styleguide:** [Colors](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=tokens#colors)
- **Code:** [app.css](https://github.com/chris-hug/muza-prototypes/blob/main/app/app.css)
- **Commits:** [5d58cd7](https://github.com/chris-hug/muza-prototypes/commit/5d58cd7) · [faaef62](https://github.com/chris-hug/muza-prototypes/commit/faaef62)
- **Changed:** `success` and `warning` join `destructive`, each with a surface and a text colour and a full scale. The warning colour is now a clear amber.
- **Why:** Green and yellow were picked per place.
- **Where:** Warning: [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) ("Needs attention" dot), [Shop › Products](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=products) (low stock), [Shop › Settings](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=settings). Success: [Shop › Orders](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=orders), [Purchases](https://muza.imjustsittingherelookingatprettycolours.help/?page=Purchases). Toasts: all pages

## Media and header

### Media Header

- **Styleguide:** [Media Header](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#media-header)
- **Code:** [media-header.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/media-header.tsx)
- **Commits:** [7618086](https://github.com/chris-hug/muza-prototypes/commit/7618086)
- **Changed:** Nothing to build. The small buttons per physical format (vinyl, CD, cassette) under the meta line are removed again.
- **Why:** The idea was dropped. Linked products stay in the list below the tracks.
- **Where:** [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album)

### Upload preview

- **Styleguide:** [Media Header](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#media-header), [Song List Item](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#song-list-item)
- **Code:** [upload-music-dialog.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/upload-music-dialog.tsx)
- **Commits:** [f35a311](https://github.com/chris-hug/muza-prototypes/commit/f35a311)
- **Changed:** The preview uses the album page's own header, song rows and product cards, with the chosen price and linked products. Media Header shows a placeholder when there is no cover.
- **Why:** It was drawn by hand and had drifted from the real page.
- **Where:** [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (upload, step 4)

### Prices on cards

- **Styleguide:** [Album Card](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#album-card), [Product Card](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#product-card)
- **Code:** [album-card.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/album-card.tsx), [product-card.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/product-card.tsx)
- **Commits:** [7618086](https://github.com/chris-hug/muza-prototypes/commit/7618086) · [faaef62](https://github.com/chris-hug/muza-prototypes/commit/faaef62)
- **Changed:** Album cards show the price the buyer pays. Product cards can switch buying off.
- **Why:** EU buyers need the full price up front; a paused shop takes no orders.
- **Where:** [Albums](https://muza.imjustsittingherelookingatprettycolours.help/?page=Albums), [Artist › Shop](https://muza.imjustsittingherelookingatprettycolours.help/?page=Artist&artist-tab=products), [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album)

### Button Row (new)

- **Styleguide:** [Button](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#button)
- **Code:** [button.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/button.tsx) (`ButtonRow`)
- **Commits:** [5bdbf3b](https://github.com/chris-hug/muza-prototypes/commit/5bdbf3b)
- **Changed:** Buttons that share a line go in `ButtonRow`. They fill it in equal widths; when the labels do not fit they stack, the main action on top. No button gets narrower than its label plus padding.
- **Why:** On a narrow phone "Buy for US$ 36.11" ran to the edge of its button.
- **Where:** [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album&album=lanquidity) (click a product), [Purchases](https://muza.imjustsittingherelookingatprettycolours.help/?page=Purchases)

### Dialog: distance and sheet height

- **Styleguide:** [Dialog](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#dialog)
- **Code:** [dialog.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/dialog.tsx)
- **Commits:** [5bdbf3b](https://github.com/chris-hug/muza-prototypes/commit/5bdbf3b)
- **Changed:** A dialog keeps at least 24px to both sides of the window. On a phone, a sheet longer than the screen reaches to 8px below the top.
- **Why:** Wide dialogs touched the edges in a small window. Some sheets stopped early although they had more to show.
- **Where:** every dialog; [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album&album=lanquidity) (click a product) shows both

### Product Card: list row (new)

- **Styleguide:** [Product Card](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#product-card)
- **Code:** [product-card.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/product-card.tsx), [release-shop.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/release-shop.tsx)
- **Commits:** [11969ea](https://github.com/chris-hug/muza-prototypes/commit/11969ea)
- **Changed:** `layout="row"` shows a product as a line of a list, like the shop's list view: small picture, title, type, price, "Add to cart" on the right. On a phone there is no button, the line opens the product.
- **Why:** A release often has one or two products, and as tiles they left most of the row empty.
- **Where:** [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album&album=lanquidity) ("Shop this release"), [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (upload, preview)

### Release Card (new)

- **Styleguide:** [Release Card](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#release-card)
- **Code:** [release-card.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/release-card.tsx)
- **Commits:** [11969ea](https://github.com/chris-hug/muza-prototypes/commit/11969ea)
- **Changed:** The phone card for a release is its own component now. The picture sits at the top, and the title lines up with it.
- **Why:** It was built inside My Music, and the picture sat at a different height on every card.
- **Where:** [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (phone width only)

### Now-playing mark

- **Styleguide:** [Song List Item](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#song-list-item), [Cover Play Button](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#cover-play-button)
- **Code:** [playing-wave.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/playing-wave.tsx)
- **Commits:** [d762c6d](https://github.com/chris-hug/muza-prototypes/commit/d762c6d)
- **Changed:** The turning logo, drawn as SVG, moving only in the playing row.
- **Why:** The old version was blurry.
- **Where:** [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album), [Artist](https://muza.imjustsittingherelookingatprettycolours.help/?page=Artist), [Songs](https://muza.imjustsittingherelookingatprettycolours.help/?page=Songs), [Playlist](https://muza.imjustsittingherelookingatprettycolours.help/?page=Playlist)

### Mobile Header

- **Styleguide:** [Mobile Header](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#mobile-header)
- **Code:** [mobile-header.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/mobile-header.tsx)
- **Commits:** [d762c6d](https://github.com/chris-hug/muza-prototypes/commit/d762c6d)
- **Changed:** The title row is always 40px high, the search field is 40px, and Home shows the logo.
- **Why:** The title and avatar jumped when switching tabs.
- **Where:** [Home](https://muza.imjustsittingherelookingatprettycolours.help/?page=Home), [Albums](https://muza.imjustsittingherelookingatprettycolours.help/?page=Albums), [Explore](https://muza.imjustsittingherelookingatprettycolours.help/?page=Explore) (phone width)

### Offline Banner (new)

- **Styleguide:** [Offline Banner](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#offline-banner)
- **Code:** [offline-banner.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/offline-banner.tsx)
- **Commits:** [faaef62](https://github.com/chris-hug/muza-prototypes/commit/faaef62)
- **Changed:** A strip above the top bar while there is no connection.
- **Why:** It says what still works offline.
- **Where:** All app pages, only while offline

## Shared app parts without a styleguide section

### Filter Sheet (new)

- **Styleguide:** no section of its own
- **Code:** [filter-sheet.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/filter-sheet.tsx)
- **Commits:** [d762c6d](https://github.com/chris-hug/muza-prototypes/commit/d762c6d)
- **Changed:** On a phone, one button opens all filters.
- **Why:** The filter pills wrapped to three lines.
- **Where:** [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (phone width)

### Musicians Field (new)

- **Styleguide:** no section of its own
- **Code:** [musicians-field.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/musicians-field.tsx)
- **Commits:** [7618086](https://github.com/chris-hug/muza-prototypes/commit/7618086)
- **Changed:** One field to add and remove musicians.
- **Why:** Releases and vinyl listings ask for them the same way.
- **Where:** [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (release editor), [Shop › Products](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=products) (create listing)

### Seller Share (new)

- **Styleguide:** no section of its own
- **Code:** [seller-share.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/seller-share.tsx)
- **Commits:** [7618086](https://github.com/chris-hug/muza-prototypes/commit/7618086)
- **Changed:** A line under price fields: what the artist gets, what the buyer pays.
- **Why:** The buyer pays the service fee on top.
- **Where:** [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (upload, release editor), [Shop › Products](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=products) (create listing)

### Product Type Badge (new)

- **Styleguide:** no section of its own
- **Code:** [product-type-badge.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/product-type-badge.tsx)
- **Commits:** [faaef62](https://github.com/chris-hug/muza-prototypes/commit/faaef62)
- **Changed:** One icon and short label per product type.
- **Why:** The same type had two looks.
- **Where:** [Shop › Products](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=products), [Shop › Settings](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=settings) (shipping rates), [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (products tab)

### Animated logo

- **Styleguide:** no section of its own
- **Code:** [logo-animated.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/logo-animated.tsx), [logo-carousel.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/logo-carousel.tsx)
- **Commits:** [d762c6d](https://github.com/chris-hug/muza-prototypes/commit/d762c6d)
- **Changed:** The logo spins once on load and on page change.
- **Why:** New logo motion.
- **Where:** [Home](https://muza.imjustsittingherelookingatprettycolours.help/?page=Home); sidebar on every page

### Product Picker (new)

- **Styleguide:** no section of its own
- **Code:** [product-picker.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/product-picker.tsx)
- **Commits:** [7618086](https://github.com/chris-hug/muza-prototypes/commit/7618086) · [f35a311](https://github.com/chris-hug/muza-prototypes/commit/f35a311)
- **Changed:** The product list with search, type filter and check marks is one shared part.
- **Why:** A release can be linked to its products while uploading and later, the same way.
- **Where:** [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (upload step 2, release editor)

## Not committed yet

### Format is always a badge

- **Styleguide:** [Badge](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#badge), [Product Card](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#product-card)
- **Code:** [product-type-badge.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/product-type-badge.tsx)
- **Commits:** [5bdbf3b](https://github.com/chris-hug/muza-prototypes/commit/5bdbf3b)
- **Changed:** Vinyl, CD, Cassette, Apparel and Other always show as the badge with its icon. New: a `glass` version for dark panels.
- **Why:** Cart and purchases printed plain text, product cards and the shop table a badge without the icon.
- **Where:** product cards, product dialog, cart, purchase details

### Field text on one line

- **Styleguide:** [Input](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#input), [Select](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#select)
- **Code:** [control-size.ts](https://github.com/chris-hug/muza-prototypes/blob/main/src/lib/control-size.ts), [select.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/select.tsx), [qty-stepper.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/qty-stepper.tsx)
- **Commits:** [5bdbf3b](https://github.com/chris-hug/muza-prototypes/commit/5bdbf3b)
- **Changed:** The value, a "US$" in front of it, a colour dot and the stepper's number sit on the same line, in all three sizes.
- **Why:** The line height was taller than the field's inside, so some texts sat 1px higher than others.
- **Where:** every form, most visible in the cart

### Smaller prices and controls in cart and product dialog

- **Styleguide:** [Number Field](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#numberfield)
- **Code:** [cart-drawer.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/cart-drawer.tsx), [product-dialog.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/product-dialog.tsx)
- **Commits:** [5bdbf3b](https://github.com/chris-hug/muza-prototypes/commit/5bdbf3b)
- **Changed:** With a mouse, colour, size, price and quantity use the existing `sm` size. On touch they stay `lg`. The dialog's price has the size it has on the card. The dialog has no quantity any more, it is set in the cart; "Add to cart" and "Buy" are two equal buttons in one row, "Buy" on the right as in the album dialog. It lists every song of the linked release to play, with the player's waveform instead of a slider, and links to the album. The waveform can now be moved with the arrow keys, in the player too. The large picture shows the whole photo, not a square cut out of it; it is smaller, and so are the thumbnails.
- **Why:** The price was larger than anything around it, and the controls had different heights.
- **Where:** cart, [Artist › Shop](https://muza.imjustsittingherelookingatprettycolours.help/?page=Artist&artist=sun-ra&artist-tab=products) (click a product)

### Prices: a space after the currency

- **Code:** [cart.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/lib/cart.tsx)
- **Commits:** [5bdbf3b](https://github.com/chris-hug/muza-prototypes/commit/5bdbf3b)
- **Changed:** "US$ 34.00" instead of "US$34.00", everywhere. The space does not break across lines.
- **Why:** Price fields already had the space, text did not.
- **Where:** [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album), cart, [Shop](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop), [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music)

### Count badge

- **Styleguide:** [Badge](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#badge), [Tabs](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#tabs)
- **Code:** [badge.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/badge.tsx), [tabs.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/tabs.tsx)
- **Commits:** [5bdbf3b](https://github.com/chris-hug/muza-prototypes/commit/5bdbf3b)
- **Changed:** The number sits in the middle of the circle, and one digit makes a true circle.
- **Why:** It sat up to half a pixel too high.
- **Where:** [Shop › Orders](https://muza.imjustsittingherelookingatprettycolours.help/?page=Shop&shop-tab=orders)

### Signed-out top bar

- **Styleguide:** [Mobile Header](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#mobile-header)
- **Code:** [topbar.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/topbar.tsx), [mobile-app-header.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/mobile-app-header.tsx)
- **Commits:** [5bdbf3b](https://github.com/chris-hug/muza-prototypes/commit/5bdbf3b)
- **Changed:** Signed out, the bar shows a small "Log in" button. No cart, no profile.
- **Why:** There was no signed-out version.
- **Where:** [Home, signed out](https://muza.imjustsittingherelookingatprettycolours.help/?page=Home&signedout=1)

### Pre-order

- **Styleguide:** [Product Card](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#product-card)
- **Code:** [product-card.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/product-card.tsx), [product-facts.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/product-facts.tsx)
- **Commits:** [5bdbf3b](https://github.com/chris-hug/muza-prototypes/commit/5bdbf3b)
- **Changed:** Product cards show a "Pre-order" badge. The product dialog and the cart show the shipping date.
- **Why:** Buyers could not see that a product ships later.
- **Where:** [Artist › Shop](https://muza.imjustsittingherelookingatprettycolours.help/?page=Artist&artist=sun-ra&artist-tab=products)

### Product dialog: one layout for every product

- **Styleguide:** [Product Card](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#product-card)
- **Code:** [product-dialog.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/product-dialog.tsx)
- **Commits:** [5bdbf3b](https://github.com/chris-hug/muza-prototypes/commit/5bdbf3b)
- **Changed:** Same order for records, apparel and everything else: title, price, a muted panel with the choices or the songs, description, facts, buttons. The song player no longer repeats the title and time that stand in its list.
- **Why:** Apparel had its choices behind a rule at the end and looked like another dialog.
- **Where:** [Artist shop](https://muza.imjustsittingherelookingatprettycolours.help/?page=Artist&artist=sun-ra&artist-tab=products) (click a product)

### Gallery Dots (new)

- **Styleguide:** [Gallery Dots](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#gallery-dots)
- **Code:** [gallery-dots.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/gallery-dots.tsx)
- **Commits:** [5bdbf3b](https://github.com/chris-hug/muza-prototypes/commit/5bdbf3b)
- **Changed:** Small dots under pictures that show one at a time: how many there are, which one shows. A press on a dot goes to its picture. On hover the strip gets a light surface.
- **Why:** The highlighted product can have several pictures, and nothing said so.
- **Where:** [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album&album=lanquidity) ("Shop this release")

### Release Shop (new)

- **Styleguide:** [Release Shop](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#release-shop)
- **Rule:** a release page shows one highlight, however many products are linked. In stock before sold out, vinyl before CD before cassette, a limited edition before the plain repress. One or two others follow as list rows, three or four as normal product cards in one line, on a phone always as rows; from six products on, "All products" leads to the shop.
- **Code:** [product-highlight.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/product-highlight.tsx), [release-shop.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/release-shop.tsx)
- **Commits:** [5bdbf3b](https://github.com/chris-hug/muza-prototypes/commit/5bdbf3b)
- **Changed:** The first linked product on an album page is a large dark glass panel in the colours of its own picture. Any others follow below it. The section is called "Shop this release", whatever the formats. A long description is cut after three lines, the dialog shows all of it.
- **Why:** One slim row left most of the column empty and was easy to miss.
- **Where:** [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album&album=lanquidity) ("Shop this release"), [My Music](https://muza.imjustsittingherelookingatprettycolours.help/?page=Music) (upload, preview)
