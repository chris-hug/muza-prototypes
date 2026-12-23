/*
 * Design-system section → source file map.
 *
 * Purely STRUCTURAL: maps each DS section id to the file that backs
 * it, so `vite.config.ts` can ask git at build for the last commit that
 * touched it: date, subject and a link to the diff (injected as
 * `__SECTION_LAST_CHANGED__`). This is set-once-per-component wiring —
 * NOT date maintenance. Dates auto-update forever from git history.
 *
 * Keys are Section ids (the `idFor`/`titleToId` dasherised form).
 * Paths are repo-relative. Sections without an entry simply show no
 * "changed" date (graceful) — add a path here to light one up.
 *
 * Token sections (Colors, Typography) point at the stylesheet that
 * defines them. A section that is only PART of its file also needs an entry
 * in `SECTION_PART` below, or it takes the date of its neighbours.
 */
export const SECTION_SOURCE: Record<string, string> = {
  // Foundations
  colors:        "app/app.css",
  typography:    "app/app.css",

  // Controls
  button:        "src/components/ui/button.tsx",
  "split-button": "src/components/ui/split-button.tsx",
  toggle:        "src/components/ui/toggle.tsx",
  togglegroup:   "src/components/ui/toggle-group.tsx",
  toolbar:       "src/components/ui/toolbar.tsx",
  badge:               "src/components/ui/badge.tsx",
  "status-badge":      "src/components/ui/status-badge.tsx",
  "order-status-badge":"src/components/ui/order-status-badge.tsx",
  chips:         "src/components/ui/chip.tsx",
  "chip-input":  "src/components/ui/chip-input.tsx",
  input:         "src/components/ui/input.tsx",
  numberfield:   "src/components/ui/qty-stepper.tsx",
  select:        "src/components/ui/select.tsx",
  "multi-select": "src/components/ui/multi-select.tsx",
  "single-select":"src/components/ui/single-select.tsx",
  "filter-menu": "src/components/ui/filter-button.tsx",
  combobox:      "src/components/ui/combobox.tsx",
  menu:          "src/components/ui/dropdown-menu.tsx",
  "detail-more-button": "src/components/ui/detail-more-button.tsx",
  "nav-row":     "src/components/ui/nav-row.tsx",
  navigationmenu:"src/components/ui/navigation-menu.tsx",
  datepicker:    "src/components/ui/date-picker.tsx",
  checkbox:      "src/components/ui/checkbox.tsx",
  "select-track":"src/components/ui/select-track-button.tsx",
  "radio-card":  "src/components/ui/radio-card.tsx",
  switch:        "src/components/ui/switch.tsx",
  slider:        "src/components/ui/slider.tsx",

  // Indicators
  meter:           "src/components/ui/meter.tsx",
  progress:        "src/components/ui/progress.tsx",
  spinner:         "src/components/ui/spinner.tsx",
  "top-progress-bar": "src/components/ui/top-progress-bar.tsx",
  "offline-banner":   "src/components/ui/offline-banner.tsx",
  stepper:         "src/components/ui/stepper.tsx",
  separator:       "src/components/ui/separator.tsx",
  avatar:          "src/components/ui/avatar.tsx",
  "user-avatar":     "src/components/ui/user-avatar.tsx",
  "purchased-badge": "src/components/ui/purchased-badge.tsx",

  // Containers
  tabs:          "src/components/ui/tabs.tsx",
  tooltip:       "src/components/ui/tooltip.tsx",
  collapsible:   "src/components/ui/collapsible.tsx",
  accordion:     "src/components/ui/accordion.tsx",

  // Cards & lists
  "album-card":       "src/components/ui/album-card.tsx",
  "artist-card":      "src/components/ui/artist-card.tsx",
  "playlist-card":    "src/components/ui/playlist-card.tsx",
  "cover-play-button":"src/components/ui/cover-play-button.tsx",
  "song-list-item":   "src/components/ui/song-list-item.tsx",
  "card-rail":        "src/components/app/card-rail.tsx",
  "song-rail":        "src/components/app/song-rail.tsx",
  "product-card":     "src/components/ui/product-card.tsx",
  "release-card":     "src/components/ui/release-card.tsx",
  "release-shop":     "src/components/app/release-shop.tsx",
  "gallery-dots":     "src/components/ui/gallery-dots.tsx",
  "checkout-card":    "src/components/app/purchases-view.tsx",

  // Page composition
  "media-header": "src/components/ui/media-header.tsx",
  "artist-header": "src/components/app/artist-hero.tsx",
  "media-list-item": "src/components/ui/media-list-item.tsx",
  search:            "src/components/app/search-results-view.tsx",
  "mobile-header": "src/components/ui/mobile-header.tsx",
  "footer-nav":   "src/components/app/footer-nav.tsx",
  "page-section": "src/components/app/section.tsx",
  items:          "src/components/app/items-section.tsx",

  // Overlays
  alerts:                 "src/components/ui/alert.tsx",
  alertdialog:            "src/components/ui/alert-dialog.tsx",
  dialog:                 "src/components/ui/dialog.tsx",
  "purchase-album-dialog":"src/components/app/purchase-album-dialog.tsx",
  paywall:                "src/components/app/subscription-dialogs.tsx",
  login:                  "src/components/app/login-dialog.tsx",
  "credits-dialog":       "src/components/app/credits-dialog.tsx",
  drawer:                 "src/components/ui/sheet.tsx",
  toast:                  "src/components/ui/toast.tsx",

  // Utility
  skeleton:    "src/components/ui/skeleton.tsx",
  popover:     "src/components/ui/popover.tsx",
  table:       "src/components/ui/table.tsx",
  // A sort header IS a table part, so it lives in table.tsx.
  "sort-header": "src/components/ui/table.tsx",
  "file-field":  "src/components/ui/file-field.tsx",
  // A recipe over the Table parts, not a component: this file is the recipe.
  "list-table":"src/ds-examples/list-table-basic.tsx",
  "bulk-action-bar":"src/components/ui/bulk-action-bar.tsx",
  pagination:  "src/components/ui/pagination.tsx",
  command:     "src/components/ui/command.tsx",
  "otp-input": "src/components/ui/input-otp.tsx",
  form:        "src/components/ui/form.tsx",

  // Player — the live bar is player-bar-b.tsx.
  "player-bar":     "src/components/ui/player-bar-b.tsx",
  "player-overlay": "src/components/ui/player-overlay.tsx",
}

/*
 * Sections that are only part of their file. Without this, Typography read
 * "Changed 22 Dec" because the old logo animation was deleted from the same
 * stylesheet, three months after the type scale last moved.
 *
 *   lines    a `git log -L` range: the commits that touched those lines.
 *            End a function with `/^}$/`: a bare `/^}/` already stops at the
 *            `}: {` that closes its parameters, and misses the body
 *   changed  a `git log -G` pattern: the commits whose diff adds or removes a
 *            line that matches
 */
export const SECTION_PART: Record<string, { lines: string } | { changed: string }> = {
  colors:          { changed: "^ *--[a-z0-9-]+: *(oklch|#[0-9a-fA-F]|rgba?\\(|color-mix|var\\(--(color|neutral|blue|brown|mint|honey|muza))" },
  typography:      { changed: "^ *--(text|font|leading|tracking)[a-z0-9-]*:|FoundersGrotesk" },
  table:           { lines: "1,/^export function SortHeader/" },
  "sort-header":   { lines: "/^export function SortHeader/,/^}$/" },
  "checkout-card": { lines: "/^export function CheckoutCard/,/^}$/" },
}
