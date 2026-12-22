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

## Tabs, chips, badges

### Tabs

- **Styleguide:** [Tabs](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#tabs)
- **Code:** [tabs.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/ui/tabs.tsx)
- **Commits:** [faaef62](https://github.com/chris-hug/muza-prototypes/commit/faaef62) · [d762c6d](https://github.com/chris-hug/muza-prototypes/commit/d762c6d) · [7618086](https://github.com/chris-hug/muza-prototypes/commit/7618086)
- **Changed:** Line tabs span the row and draw one line. Line and pill tabs fade at the end where more tabs follow. The active tab scrolls to the middle reliably. Hovering the active pill no longer makes it lighter.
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
- **Changed:** A small button per physical format, with its price, under the meta line.
- **Why:** The vinyl was only shown below the track list.
- **Where:** [Album](https://muza.imjustsittingherelookingatprettycolours.help/?page=Album)

### Upload preview

- **Styleguide:** [Media Header](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#media-header), [Song List Item](https://muza.imjustsittingherelookingatprettycolours.help/?page=DesignSystem&tab=components#song-list-item)
- **Code:** [release-formats.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/release-formats.tsx), [upload-music-dialog.tsx](https://github.com/chris-hug/muza-prototypes/blob/main/src/components/app/upload-music-dialog.tsx)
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
