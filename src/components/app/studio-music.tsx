"use client"

import React, { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { BulkActionBar, BulkActionButton } from "@/components/ui/bulk-action-bar"
import { Badge, ContentTypeBadge } from "@/components/ui/badge"
import { SplitButton } from "@/components/ui/split-button"
import { useToast } from "@/components/ui/toast"
import { StatusBadge } from "@/components/ui/status-badge"
import { Checkbox } from "@/components/ui/checkbox"
import { ChipDismiss } from "@/components/ui/chip"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuLabel,
  DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { ReleaseMusician } from "@/components/app/musicians-field"
import { MUSIC_PRODUCTS } from "@/components/app/shop-my-products"
import { saveReleaseLinks, useReleaseLinks } from "@/lib/release-links"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { TableHead, SortHeader } from "@/components/ui/table"
import { filterTriggerCls, FilterChevron } from "@/components/ui/filter-button"
import { MultiSelect } from "@/components/ui/multi-select"
import {
  Settings2, ChevronDown,
  Download, Eye, Library, Pencil, Play, Search, Upload, X, Laptop, ChevronLeft } from "lucide-react"
import { UploadMusicDialog } from "@/components/app/upload-music-dialog"
import { FilterSheet, type FilterSection } from "@/components/app/filter-sheet"
import { EditReleaseDialog } from "@/components/app/edit-release-dialog"
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip"
import { getAlbumDetail, hasAlbumDetail, registerAlbums } from "@/lib/album-catalog"
import { slugify, useMediaNav } from "@/lib/media-nav"
import { publishVisibility } from "@/lib/release-visibility"
import { useIsMobile } from "@/lib/use-media-query"

// ─── Types ─────────────────────────────────────────────────────────────────────

type ContentType  = "album" | "single" | "ep"
type ReleaseStatus = "public" | "private"
type SortKey      = "id" | "title" | "artist" | "band" | "year" | "tracks" | "uploaded" | "label"
type SortDir      = "asc" | "desc"
type ColKey       = "id" | "cover" | "title" | "artist" | "band" | "year" | "tracks" | "uploaded" | "type" | "state" | "label" | "monetisation"

interface Release {
  id:      string
  catalog: string
  cover:   string
  title:   string
  artist:  string
  band?:   string
  year:    number
  tracks:  number
  type:    ContentType
  status:  ReleaseStatus
  /** True when the user uploaded an original work with no MusicBrainz match.
   *  Controls whether metadata fields in EditReleaseDialog are editable. */
  isNew?:  boolean
}

// ─── What a release still needs ───────────────────────────────────────────────
//
// Staging shows these as a column of amber tags ("No musicians", "Artist · no
// image"), two boxes a row on every second row: the loudest thing in the table
// for something that is not urgent, in raw Tailwind amber. The system's mark
// for "needs you, nothing lost" is the 6px `bg-warning` dot (LocalBadge, Shop
// settings), so a release that is missing something carries that dot after
// its title, says what in a tooltip, and can be filtered for.

type ReleaseIssue = "musicians" | "artist-image"

const ISSUE_LABELS: Record<ReleaseIssue, string> = {
  "musicians":    "No musicians",
  "artist-image": "Artist without image",
}

// Mock: which artists have no picture yet.
const ARTISTS_WITHOUT_IMAGE = new Set(["Lee Morgan", "Max Roach"])

// The instrument each leader is credited with, for releases that have no
// page in the album catalogue to take the line-up from.
const LEADER_INSTRUMENT: Record<string, string> = {
  "Miles Davis": "Trumpet", "John Coltrane": "Tenor saxophone", "Bill Evans": "Piano",
  "Herbie Hancock": "Piano", "Stan Getz": "Tenor saxophone", "Sonny Rollins": "Tenor saxophone",
  "Charles Mingus": "Double bass", "Wayne Shorter": "Tenor saxophone", "Thelonious Monk": "Piano",
  "Ornette Coleman": "Alto saxophone", "Lee Morgan": "Trumpet", "Oscar Peterson": "Piano",
  "Max Roach": "Drums", "Dave Brubeck": "Piano", "Cannonball Adderley": "Alto saxophone",
  "Art Blakey": "Drums",
}

/** Who plays on a release, before anyone edited it here: the album
 *  catalogue's line-up where the release has a page there, otherwise its
 *  leader — and nobody on every sixth one, so the list has releases that
 *  still need their musicians. */
export function seedMusicians(r: Release): ReleaseMusician[] {
  const album = CATALOGUED.has(r.id) ? getAlbumDetail(slugify(r.title)) : null
  if (album) return album.artistsOnAlbum.filter(p => p.role).map(p => ({ name: p.name, instrument: p.role! }))
  if (Number(r.id) % 6 === 0 || !LEADER_INSTRUMENT[r.artist]) return []
  return [{ name: r.artist, instrument: LEADER_INSTRUMENT[r.artist] }]
}

function releaseIssues(r: Release, musicians: ReleaseMusician[]): ReleaseIssue[] {
  const issues: ReleaseIssue[] = []
  if (musicians.length === 0) issues.push("musicians")
  if (ARTISTS_WITHOUT_IMAGE.has(r.artist)) issues.push("artist-image")
  return issues
}

/** One sentence per open point: what is missing, what that costs, where to
 *  fix it. The costs are staging's own wording for these two states. */
function issueText(issue: ReleaseIssue, r: Release): string {
  return issue === "musicians"
    ? "Nobody on this release is credited with an instrument or voice. Add them under Edit, then Musicians."
    : `${r.artist} has no image, so search and Explore leave it out. Add one in Studio, under Pages.`
}

/** The dot, with what it stands for. `inline` (the phone card) writes the
 *  labels out next to it: there is no hover on a touch screen. */
function IssueMark({ release, issues, inline }: { release: Release; issues: ReleaseIssue[]; inline?: boolean }) {
  if (issues.length === 0) return null
  const dot = <span className="size-1.5 shrink-0 rounded-full bg-warning" aria-hidden="true" />
  if (inline) {
    return (
      <p className="flex items-center gap-1.5 text-xsmall font-normal text-warning-ink">
        {dot}
        <span className="truncate">{issues.map(i => ISSUE_LABELS[i]).join(" · ")}</span>
      </p>
    )
  }
  return (
    <TooltipProvider delay={200}>
      <Tooltip>
        <TooltipTrigger
          render={<span role="img" aria-label={`Needs attention: ${issues.map(i => ISSUE_LABELS[i]).join(", ")}`} className="touch-target relative inline-flex shrink-0 items-center" />}
        >
          {dot}
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {issues.map(i => <span key={i} className="block">{issueText(i, release)}</span>)}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

function IssueMultiSelect({ selected, onChange }: {
  selected: Set<ReleaseIssue>
  onChange: (next: Set<ReleaseIssue>) => void
}) {
  return (
    <MultiSelect
      label="Needs attention"
      options={(Object.keys(ISSUE_LABELS) as ReleaseIssue[]).map(i => ({ value: i, label: ISSUE_LABELS[i] }))}
      selected={selected as Set<string>}
      onChange={next => onChange(next as Set<ReleaseIssue>)}
    />
  )
}

// ─── Column configuration ──────────────────────────────────────────────────────

const DEFAULT_WIDTHS: Record<ColKey, number> = {
  id: 64, cover: 44, title: 200, artist: 100, band: 100,
  year: 44, tracks: 68, uploaded: 88, type: 72, state: 88,
  label: 96, monetisation: 148 }

const MIN_WIDTHS: Record<ColKey, number> = {
  id: 48, cover: 44, title: 140, artist: 72, band: 72,
  year: 32, tracks: 60, uploaded: 72, type: 56, state: 80,
  label: 72, monetisation: 96 }

const COL_DEFS: { key: ColKey; label: string; required?: boolean }[] = [
  { key: "id",          label: "ID" },
  { key: "cover",       label: "Cover" },
  { key: "title",       label: "Title",       required: true },
  { key: "artist",      label: "Artist" },
  { key: "band",        label: "Band" },
  { key: "year",        label: "Year" },
  { key: "tracks",      label: "Tracks" },
  { key: "label",       label: "Label" },
  { key: "uploaded",    label: "Uploaded" },
  { key: "type",        label: "Type" },
  { key: "state",       label: "State",       required: true },
  { key: "monetisation",label: "Monetisation", required: true },
]

// Responsive column dropping — as the table container narrows, columns
// auto-hide in this order (widest threshold drops first): image → label →
// uploaded → type → monetisation → state. Title (+ the always-on identity
// columns) never drop; title carries a min width so it can't get too narrow.
// Thresholds are the table-container width (NOT viewport) below which each
// column drops — derived from cumulative column widths so a column only goes
// when it would otherwise stop fitting.
const COL_HIDE_THRESHOLD: Partial<Record<ColKey, number>> = {
  // Label goes first: with it on a 1040px list the titles were cut to four
  // letters ("Nigh…"), and the title is what the row is found by.
  label:        1160,
  cover:        940,
  uploaded:     800,
  type:         710,
  monetisation: 640,
  state:        500 }

// ─── Sort & upload date helpers ───────────────────────────────────────────────

/** Deterministic fake upload date derived from release id.
 *  id 47 = today (10 Apr 2026), spread ~12 days apart going backwards. */
function mockUploadDate(id: string): string {
  const n = parseInt(id, 10)
  const today = new Date(2026, 3, 10) // Apr 10 2026
  today.setDate(today.getDate() - (47 - n) * 12)
  return today.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" })
}

/** Derive record label name from catalog prefix */
export function mockLabel(catalog: string): string {
  if (catalog.startsWith("COL")) return "Columbia"
  if (catalog.startsWith("BN"))  return "Blue Note"
  if (catalog.startsWith("IMP")) return "Impulse!"
  if (catalog.startsWith("PR"))  return "Prestige"
  if (catalog.startsWith("RLP") || catalog.startsWith("RVG")) return "Riverside"
  if (catalog.startsWith("VER")) return "Verve"
  if (catalog.startsWith("ATL")) return "Atlantic"
  if (catalog.startsWith("CAN")) return "Candid"
  if (catalog.startsWith("TRK")) return "ECM"
  return "Independent"
}

type PriceType = "fixed" | "min"
type PricePoint = { priceType: PriceType; price: number }

type MonetisationState =
  | { kind: "streaming" }
  | { kind: "purchase";          purchase: PricePoint }
  | { kind: "purchase+download"; purchase: PricePoint; download: PricePoint }

/** Derive monetisation state from id — every release always has a plan */
function mockMonetisation(id: string, _status?: ReleaseStatus): MonetisationState {
  const n = parseInt(id, 10)
  if (n % 7 === 0) return { kind: "streaming" }
  const purchaseType: PriceType = n % 5 === 0 ? "min" : "fixed"
  const purchase: PricePoint = { priceType: purchaseType, price: 8.50 }
  if (n % 2 === 0) {
    const downloadType: PriceType = n % 4 === 0 ? "min" : "fixed"
    return { kind: "purchase+download", purchase, download: { priceType: downloadType, price: 10.50 } }
  }
  return { kind: "purchase", purchase }
}

function PriceTag({ point, icon }: { point: PricePoint; icon?: React.ReactNode }) {
  return (
    <span className="flex items-center gap-0.5 tabular-nums">
      {point.priceType === "min" && <span className="opacity-50">≥</span>}
      <span>US${point.price.toFixed(2)}</span>
      {icon && <span className="opacity-40">{icon}</span>}
    </span>
  )
}

function MonetisationCell({ state, dimmed }: { state: MonetisationState; dimmed?: boolean }) {
  // One notch darker than `muted-foreground` (which is opacity-based
  // and reads as a very light gray over the warm-olive background).
  // The solid neutral-600/dark:neutral-400 sits in the same family
  // but with full opacity, matching the album card pricing row.
  const cls = cn("text-xsmall", dimmed ? "text-muted-foreground/50" : "text-neutral-600 dark:text-neutral-400")
  if (state.kind === "streaming") {
    return <span className={cls}>Streaming</span>
  }
  if (state.kind === "purchase") {
    return <span className={cls}><PriceTag point={state.purchase} /></span>
  }
  // purchase+download
  return (
    <span className={cn("flex items-center gap-1.5 text-xsmall", dimmed ? "text-muted-foreground/50" : "text-neutral-600 dark:text-neutral-400")}>
      <PriceTag point={state.purchase} />
      <span className="opacity-30">·</span>
      <PriceTag point={state.download} icon={<Download className="size-3 shrink-0" />} />
    </span>
  )
}

function sortReleases(releases: Release[], key: SortKey, dir: SortDir): Release[] {
  return [...releases].sort((a, b) => {
    let cmp = 0
    switch (key) {
      case "id":       cmp = a.catalog.localeCompare(b.catalog); break
      case "title":    cmp = a.title.localeCompare(b.title); break
      case "artist":   cmp = a.artist.localeCompare(b.artist); break
      case "band":     cmp = (a.band ?? "").localeCompare(b.band ?? ""); break
      case "year":     cmp = a.year - b.year; break
      case "tracks":   cmp = a.tracks - b.tracks; break
      case "uploaded": cmp = parseInt(a.id) - parseInt(b.id); break
      case "label":    cmp = mockLabel(a.catalog).localeCompare(mockLabel(b.catalog)); break
    }
    return dir === "desc" ? -cmp : cmp
  })
}

/** Which ColKey maps to which SortKey (only sortable columns) */
const COL_SORT_KEY: Partial<Record<ColKey, SortKey>> = {
  id: "id", title: "title", artist: "artist",
  band: "band", year: "year", tracks: "tracks", uploaded: "uploaded", label: "label" }

// ─── Jazz mock data (30 releases) ─────────────────────────────────────────────

export const RELEASES: Release[] = [
  { id: "1",  catalog: "COL8163",  cover: "https://picsum.photos/seed/kob59/44/44",     title: "Kind of Blue",                        artist: "Miles Davis",         band: "Miles Davis Quintet",    year: 1959, tracks: 5,  type: "album",  status: "public", isNew: true  },
  { id: "2",  catalog: "IMP77",    cover: "https://picsum.photos/seed/als64/44/44",     title: "A Love Supreme",                      artist: "John Coltrane",       band: "Coltrane Quartet",       year: 1964, tracks: 4,  type: "album",  status: "public"  },
  { id: "3",  catalog: "COL1397",  cover: "https://picsum.photos/seed/brub59/44/44",    title: "Time Out",                            artist: "Dave Brubeck",        band: "Brubeck Quartet",        year: 1959, tracks: 6,  type: "album",  status: "public"  },
  { id: "4",  catalog: "ATL1311",  cover: "https://picsum.photos/seed/gsteps60/44/44",  title: "Giant Steps",                         artist: "John Coltrane",                                       year: 1960, tracks: 8,  type: "album",  status: "public"  },
  { id: "5",  catalog: "COL32731", cover: "https://picsum.photos/seed/hh73/44/44",      title: "Head Hunters",                        artist: "Herbie Hancock",                                      year: 1973, tracks: 4,  type: "ep",     status: "public"  },
  { id: "6",  catalog: "BN4195",   cover: "https://picsum.photos/seed/mv65/44/44",      title: "Maiden Voyage",                       artist: "Herbie Hancock",      band: "Hancock Quintet",        year: 1965, tracks: 6,  type: "album",  status: "public", isNew: true },
  { id: "7",  catalog: "RVG12291", cover: "https://picsum.photos/seed/wfd61/44/44",     title: "Waltz for Debby",                     artist: "Bill Evans",          band: "Bill Evans Trio",        year: 1961, tracks: 11, type: "album",  status: "public"  },
  { id: "8",  catalog: "PR7079",   cover: "https://picsum.photos/seed/saxroll56/44/44", title: "Saxophone Colossus",                  artist: "Sonny Rollins",                                       year: 1956, tracks: 5,  type: "album",  status: "public"  },
  { id: "9",  catalog: "BN4003",   cover: "https://picsum.photos/seed/blakey58/44/44",  title: "Moanin'",                             artist: "Art Blakey",          band: "Jazz Messengers",        year: 1958, tracks: 8,  type: "album",  status: "private" },
  { id: "10", catalog: "BN1577",   cover: "https://picsum.photos/seed/bluetr57/44/44",  title: "Blue Train",                          artist: "John Coltrane",       band: "Coltrane Sextet",        year: 1957, tracks: 5,  type: "album",  status: "public"  },
  { id: "11", catalog: "COL8271",  cover: "https://picsum.photos/seed/sos60/44/44",     title: "Sketches of Spain",                   artist: "Miles Davis",         band: "Miles Davis Orchestra",  year: 1960, tracks: 6,  type: "album",  status: "public"  },
  { id: "12", catalog: "ATL45s1",  cover: "https://picsum.photos/seed/sng32/44/44",     title: "Acknowledgement",                     artist: "John Coltrane",       band: "Coltrane Quartet",       year: 1964, tracks: 2,  type: "single", status: "public"  },
  { id: "13", catalog: "RLP1162",  cover: "https://picsum.photos/seed/pij59/44/44",     title: "Portrait in Jazz",                    artist: "Bill Evans",          band: "Bill Evans Trio",        year: 1959, tracks: 9,  type: "album",  status: "public"  },
  { id: "14", catalog: "RLP351",   cover: "https://picsum.photos/seed/exp61/44/44",     title: "Explorations",                        artist: "Bill Evans",          band: "Bill Evans Trio",        year: 1961, tracks: 7,  type: "album",  status: "private" },
  { id: "15", catalog: "VER8545",  cover: "https://picsum.photos/seed/gg64/44/44",      title: "Getz/Gilberto",                       artist: "Stan Getz",           band: "Getz/Gilberto",          year: 1964, tracks: 9,  type: "album",  status: "public"  },
  { id: "16", catalog: "PR45s3",   cover: "https://picsum.photos/seed/sng33/44/44",     title: "St. Thomas",                          artist: "Sonny Rollins",                                       year: 1956, tracks: 3,  type: "single", status: "public"  },
  { id: "17", catalog: "COL1370",  cover: "https://picsum.photos/seed/mau59/44/44",     title: "Mingus Ah Um",                        artist: "Charles Mingus",                                      year: 1959, tracks: 9,  type: "album",  status: "public"  },
  { id: "18", catalog: "IMP35",    cover: "https://picsum.photos/seed/bssl63/44/44",    title: "The Black Saint and the Sinner Lady", artist: "Charles Mingus",                                      year: 1963, tracks: 6,  type: "album",  status: "public" },
  { id: "19", catalog: "COL2184",  cover: "https://picsum.photos/seed/md63/44/44",      title: "Monk's Dream",                        artist: "Thelonious Monk",     band: "Monk Quartet",           year: 1963, tracks: 8,  type: "album",  status: "public"  },
  { id: "20", catalog: "BN45s4",   cover: "https://picsum.photos/seed/sng34/44/44",     title: "Watermelon Man",                      artist: "Herbie Hancock",                                      year: 1962, tracks: 4,  type: "ep",     status: "private" },
  { id: "21", catalog: "BN4157",   cover: "https://picsum.photos/seed/sw64/44/44",      title: "The Sidewinder",                      artist: "Lee Morgan",          band: "Lee Morgan Quintet",     year: 1964, tracks: 5,  type: "album",  status: "public"  },
  { id: "22", catalog: "BN4194",   cover: "https://picsum.photos/seed/sne66/44/44",     title: "Speak No Evil",                       artist: "Wayne Shorter",       band: "Shorter Quintet",        year: 1966, tracks: 6,  type: "album",  status: "public"  },
  { id: "23", catalog: "BN4175",   cover: "https://picsum.photos/seed/ei64/44/44",      title: "Empyrean Isles",                      artist: "Herbie Hancock",      band: "Hancock Quartet",        year: 1964, tracks: 4,  type: "ep",     status: "public"  },
  { id: "24", catalog: "RVG45s5",  cover: "https://picsum.photos/seed/sng35/44/44",     title: "Blue in Green",                       artist: "Bill Evans",          band: "Bill Evans Trio",        year: 1959, tracks: 2,  type: "single", status: "public"  },
  { id: "25", catalog: "COL1193",  cover: "https://picsum.photos/seed/mil58/44/44",     title: "Milestones",                          artist: "Miles Davis",         band: "Miles Davis Sextet",     year: 1958, tracks: 6,  type: "album",  status: "private" },
  { id: "26", catalog: "ATL1361",  cover: "https://picsum.photos/seed/mft61/44/44",     title: "My Favorite Things",                  artist: "John Coltrane",       band: "Coltrane Quartet",       year: 1961, tracks: 4,  type: "ep",     status: "public"  },
  { id: "27", catalog: "IMP9195",  cover: "https://picsum.photos/seed/cr65/44/44",      title: "Crescent",                            artist: "John Coltrane",       band: "Coltrane Quartet",       year: 1964, tracks: 5,  type: "ep",     status: "public"  },
  { id: "28", catalog: "CAN9002",  cover: "https://picsum.photos/seed/wi60/44/44",      title: "We Insist!",                          artist: "Max Roach",                                           year: 1960, tracks: 6,  type: "album",  status: "public"  },
  { id: "29", catalog: "VER6547",  cover: "https://picsum.photos/seed/pgb63/44/44",     title: "Night Has a Thousand Eyes",           artist: "Oscar Peterson",      band: "Oscar Peterson Trio",    year: 1963, tracks: 8,  type: "album",  status: "public"  },
  { id: "30", catalog: "ATL1260",  cover: "https://picsum.photos/seed/cl57/44/44",      title: "The Clown",                           artist: "Charles Mingus",                                      year: 1957, tracks: 4,  type: "ep",     status: "private" },
  { id: "31", catalog: "COL4s72",  cover: "https://picsum.photos/seed/sng31/44/44",     title: "So What",                             artist: "Miles Davis",         band: "Miles Davis Quintet",    year: 1959, tracks: 2,  type: "single", status: "public"  },
  { id: "32", catalog: "COL26",    cover: "https://picsum.photos/seed/bb70/44/44",      title: "Bitches Brew",                        artist: "Miles Davis",                                         year: 1970, tracks: 6,  type: "album",  status: "public"  },
  { id: "33", catalog: "COL45s7",  cover: "https://picsum.photos/seed/sng37/44/44",     title: "Freddie Freeloader",                  artist: "Miles Davis",         band: "Miles Davis Quintet",    year: 1959, tracks: 2,  type: "single", status: "public"  },
  { id: "34", catalog: "RLP226",   cover: "https://picsum.photos/seed/bc57/44/44",      title: "Brilliant Corners",                   artist: "Thelonious Monk",     band: "Monk Quintet",           year: 1957, tracks: 5,  type: "album",  status: "public"  },
  { id: "35", catalog: "IMP45s8",  cover: "https://picsum.photos/seed/sng38/44/44",     title: "Alabama",                             artist: "John Coltrane",       band: "Coltrane Quartet",       year: 1963, tracks: 2,  type: "single", status: "private" },
  { id: "36", catalog: "ATL1317",  cover: "https://picsum.photos/seed/sjtc59/44/44",    title: "The Shape of Jazz to Come",           artist: "Ornette Coleman",     band: "Coleman Quartet",        year: 1959, tracks: 6,  type: "album",  status: "public"  },
  { id: "37", catalog: "VER45s6",  cover: "https://picsum.photos/seed/sng36/44/44",     title: "The Girl from Ipanema",               artist: "Stan Getz",           band: "Getz/Gilberto",          year: 1963, tracks: 3,  type: "single", status: "public"  },
  { id: "38", catalog: "BN45s9",   cover: "https://picsum.photos/seed/sng39/44/44",     title: "The Sidewinder",                      artist: "Lee Morgan",          band: "Lee Morgan Quintet",     year: 1964, tracks: 3,  type: "single", status: "public"  },
  { id: "39", catalog: "COL45s10", cover: "https://picsum.photos/seed/sng40/44/44",     title: "Milestones",                          artist: "Miles Davis",                                         year: 1958, tracks: 2,  type: "single", status: "public"  },
  { id: "40", catalog: "BN1595",   cover: "https://picsum.photos/seed/se58/44/44",      title: "Somethin' Else",                      artist: "Cannonball Adderley", band: "Adderley Quintet",       year: 1958, tracks: 5,  type: "album",  status: "public"  },
  { id: "41", catalog: "PRep3",    cover: "https://picsum.photos/seed/ep43/44/44",      title: "Moving Out",                          artist: "Sonny Rollins",                                       year: 1954, tracks: 2,  type: "single", status: "private" },
  { id: "42", catalog: "COLep2",   cover: "https://picsum.photos/seed/ep42/44/44",      title: "Workin' with the Miles Davis Quintet",artist: "Miles Davis",         band: "Miles Davis Quintet",    year: 1956, tracks: 5,  type: "album",  status: "public"  },
  { id: "43", catalog: "ATLep4",   cover: "https://picsum.photos/seed/ep44/44/44",      title: "Tomorrow Is the Question!",           artist: "Ornette Coleman",                                     year: 1959, tracks: 2,  type: "single", status: "public"  },
  { id: "44", catalog: "IMPep5",   cover: "https://picsum.photos/seed/ep45/44/44",      title: "Duke Ellington & John Coltrane",      artist: "John Coltrane",                                       year: 1962, tracks: 6,  type: "album",  status: "public"  },
  { id: "45", catalog: "VERep6",   cover: "https://picsum.photos/seed/ep46/44/44",      title: "Focus",                               artist: "Stan Getz",                                           year: 1961, tracks: 5,  type: "ep",     status: "private" },
  { id: "46", catalog: "BNep1",    cover: "https://picsum.photos/seed/ep41/44/44",      title: "Interplay",                           artist: "Bill Evans",          band: "Bill Evans Trio",        year: 1962, tracks: 5,  type: "ep",     status: "public"  },
  { id: "47", catalog: "BNep7",    cover: "https://picsum.photos/seed/ep47/44/44",      title: "Night Dreamer",                       artist: "Wayne Shorter",       band: "Shorter Quartet",        year: 1964, tracks: 5,  type: "album",  status: "public"  },

]

// Which releases the catalogue already knew, before the rest are registered
// below: only those have a researched line-up to take musicians from.
const CATALOGUED = new Set(RELEASES.filter(r => hasAlbumDetail(slugify(r.title))).map(r => r.id))

const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  album: "Album", single: "Single", ep: "EP" }
const STATUS_LABELS: Record<ReleaseStatus, string> = {
  public: "Public", private: "Private" }

// ─── Shared filter UI primitives ──────────────────────────────────────────────

/** Separator + action button shown at the bottom of a filter popover/dropdown */
function FilterPopoverClearAll({ onClear, label = "Clear all" }: { onClear: () => void; label?: string }) {
  return (
    <>
      <div className="-mx-1 my-1 h-px bg-border" />
      <button
        type="button"
        onClick={e => { e.stopPropagation(); onClear() }}
        className="flex w-full items-center justify-center rounded-lg px-2.5 py-1.5 text-xsmall text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
      >
        {label}
      </button>
    </>
  )
}

/** The table's covers are 44px files; anything larger needs its own. */
const largeCover = (r: Release) => r.cover.replace(/\/\d+\/\d+$/, "/600/600")

// Every release gets a page. Most had none, and `?album=<unknown>` shows the
// default album, so "View page" would have opened somebody else's record.
registerAlbums(RELEASES.map(r => ({
  id: `studio-${r.id}`, title: r.title, artist: r.artist, year: r.year,
  cover: largeCover(r),
  format: CONTENT_TYPE_LABELS[r.type], trackCount: r.tracks, lineup: seedMusicians(r),
})))

// What was saved here, kept while the app is open. "View page" leaves this
// list, and a status or line-up saved on the way out was gone on the way back.
const KEPT: { statuses?: Record<string, ReleaseStatus>; musicians?: Record<string, ReleaseMusician[]> } = {}

/** Tells the listener's side what is private (lib/release-visibility). */
const publishStatuses = (statuses: Record<string, ReleaseStatus>) => publishVisibility(
  RELEASES.map(r => ({ title: r.title, artist: r.artist, isPrivate: (statuses[r.id] ?? r.status) === "private" })))
publishStatuses({})

// ─── ContentTypeMultiSelect ───────────────────────────────────────────────────

function ContentTypeMultiSelect({
  selected,
  onChange }: {
  selected: Set<ContentType>
  onChange: (next: Set<ContentType>) => void
}) {
  return (
    <MultiSelect
      label="Type"
      options={(["album", "single", "ep"] as ContentType[]).map(t => ({
        value: t,
        label: CONTENT_TYPE_LABELS[t] }))}
      selected={selected as Set<string>}
      onChange={next => onChange(next as Set<ContentType>)}
    />
  )
}

// ─── RadioIndicator — CSS-only radio visual (avoids nested <button>) ──────────

function RadioIndicator({ checked }: { checked: boolean }) {
  return (
    <span
      className={cn(
        "flex size-4 shrink-0 rounded-full border items-center justify-center transition-colors",
        checked
          ? "border-primary bg-primary"
          : "border-muted-foreground dark:bg-input/30",
      )}
    >
      {checked && (
        <span className="size-1.5 rounded-full bg-primary-foreground" />
      )}
    </span>
  )
}

// ─── FilterButton (single-select, uses DropdownMenu) ─────────────────────────

function FilterButton({ label, active, children }: {
  label: string; active: boolean; children: React.ReactNode
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={filterTriggerCls(active)}>
        {label}
        <FilterChevron />
      </DropdownMenuTrigger>
      {children}
    </DropdownMenu>
  )
}

// ─── ArtistMultiSelect ────────────────────────────────────────────────────────

function ArtistMultiSelect({
  options,
  selected,
  onChange }: {
  options: string[]
  selected: Set<string>
  onChange: (next: Set<string>) => void
}) {
  return (
    <MultiSelect
      label="Artist"
      searchable
      searchPlaceholder="Search artists…"
      minWidth="min-w-52"
      options={options.map(a => ({ value: a, label: a }))}
      selected={selected}
      onChange={onChange}
    />
  )
}

// ─── LabelMultiSelect ─────────────────────────────────────────────────────────

function LabelMultiSelect({
  options,
  selected,
  onChange }: {
  options: string[]
  selected: Set<string>
  onChange: (next: Set<string>) => void
}) {
  return (
    <MultiSelect
      label="Label"
      options={options.map(l => ({ value: l, label: l }))}
      selected={selected}
      onChange={onChange}
    />
  )
}

// ─── MonetisationMultiSelect ──────────────────────────────────────────────────

const MONETISATION_KINDS = ["streaming", "purchase", "purchase+download"] as const
type MonetisationKind = typeof MONETISATION_KINDS[number]
const MONETISATION_KIND_LABELS: Record<MonetisationKind, string> = {
  "streaming":          "Streaming",
  "purchase":           "Purchase",
  "purchase+download":  "Purchase + Files" }

function MonetisationMultiSelect({
  selected,
  onChange }: {
  selected: Set<MonetisationKind>
  onChange: (next: Set<MonetisationKind>) => void
}) {
  return (
    <MultiSelect
      label="Monetisation"
      options={MONETISATION_KINDS.map(kind => ({
        value: kind,
        label: MONETISATION_KIND_LABELS[kind] }))}
      selected={selected as Set<string>}
      onChange={next => onChange(next as Set<MonetisationKind>)}
    />
  )
}


// ─── MusicRow ─────────────────────────────────────────────────────────────────

function MusicRow({ release, issues, visibleCols, isSelected, onSelect, status, onStatusChange, onEdit, onView }: {
  release:        Release
  issues:         ReleaseIssue[]
  visibleCols:    Record<ColKey, boolean>
  isSelected:     boolean
  onSelect:       () => void
  status:         ReleaseStatus
  onStatusChange: (s: ReleaseStatus) => void
  onEdit:         (id: string) => void
  onView:         (r: Release) => void
}) {
  const [hovered, setHovered] = useState(false)
  const vis = visibleCols

  return (
    <tr
      className={cn("border-b border-border transition-colors cursor-pointer outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring/20", hovered || isSelected ? "bg-muted" : "bg-background")}
      style={{ height: 56 }}
      // The whole row opens the editor. It already showed a pointer and a
      // hover fill, and then only the 28px Edit pill that appears in the last
      // column did anything. A press on a control inside the row is that
      // control's (the checkbox, the status menu) — and the menu's items too:
      // they render in a portal, but a React click still bubbles to the row
      // through the component tree.
      onClick={e => {
        if ((e.target as Element).closest("button, a, input, [role=checkbox], [role=menu], [role=menuitem], [role=menuitemradio]")) return
        onEdit(release.id)
      }}
      // And by keyboard: the row is a tab stop and Enter / Space open it. The
      // Edit pill only exists while the row is hovered, so without this a
      // keyboard had no way into the editor at all. Only when the row itself
      // has focus — Enter on the checkbox or the status badge is theirs.
      // The offset is negative because an outline outside a table row is
      // clipped by the rows above and below it.
      tabIndex={0}
      onKeyDown={e => {
        if (e.target !== e.currentTarget) return
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onEdit(release.id) }
      }}
      onFocus={e => { if (e.target === e.currentTarget) setHovered(true) }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setHovered(false) }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Checkbox */}
      <td className="w-10 px-2 py-0">
        <div className={cn("flex items-center justify-center transition-opacity", hovered || isSelected ? "opacity-100" : "opacity-0 pointer-events-none")}>
          <Checkbox checked={isSelected} onCheckedChange={onSelect} onClick={e => e.stopPropagation()} className="after:hidden" />
        </div>
      </td>

      {/* ID */}
      <td className={cn("px-4 py-0 text-xsmall font-normal text-muted-foreground truncate", !vis.id && "hidden")}>
        {release.catalog}
      </td>

      {/* Cover */}
      <td className={cn("px-2 py-0", !vis.cover && "hidden")}>
        <div className="rounded-xs bg-neutral-200 overflow-hidden art-edge" style={{ width: 44, height: 44 }}>
          <img src={release.cover} alt={release.title} className="size-full object-cover" draggable={false} />
        </div>
      </td>

      {/* Title */}
      <td className="px-4 py-0 text-xsmall font-normal text-foreground truncate max-w-0">
        <span className="flex items-center gap-2 min-w-0">
          {/* After the title, not before: a leading dot indented the marked
              titles by 14px and broke the column's left edge. */}
          <span className="truncate">{release.title}</span>
          <IssueMark release={release} issues={issues} />
        </span>
      </td>

      {/* Artist */}
      <td className={cn("px-4 py-0 text-xsmall font-normal text-muted-foreground truncate", !vis.artist && "hidden")}>
        {release.artist}
      </td>

      {/* Band */}
      <td className={cn("px-4 py-0 text-xsmall font-normal text-muted-foreground truncate", !vis.band && "hidden")}>
        {release.band ?? "—"}
      </td>

      {/* Year */}
      <td className={cn("px-4 py-0 text-xsmall font-normal text-muted-foreground tabular-nums", !vis.year && "hidden")}>
        {release.year}
      </td>

      {/* Tracks */}
      <td className={cn("px-4 py-0 text-xsmall font-normal text-muted-foreground tabular-nums", !vis.tracks && "hidden")}>
        {release.tracks}
      </td>

      {/* Label */}
      <td className={cn("px-4 py-0 text-xsmall font-normal text-muted-foreground truncate", !vis.label && "hidden")}>
        {mockLabel(release.catalog)}
      </td>

      {/* Uploaded */}
      <td className={cn("px-4 py-0 text-xsmall font-normal text-muted-foreground tabular-nums", !vis.uploaded && "hidden")}>
        {mockUploadDate(release.id)}
      </td>

      {/* Type */}
      <td className={cn("px-4 py-0", !vis.type && "hidden")}>
        <ContentTypeBadge type={release.type} />
      </td>

      {/* State */}
      <td className={cn("px-4 py-0", !vis.state && "hidden")}>
        <StatusBadge status={status} onStatusChange={onStatusChange} />
      </td>

      {/* Monetisation */}
      <td className={cn("px-4 py-0", !vis.monetisation && "hidden")}>
        <div className="relative flex items-center">
          <div className={cn("transition-opacity duration-150", hovered ? "opacity-0" : "opacity-100")}>
            <MonetisationCell state={mockMonetisation(release.id)} dimmed={status === "private"} />
          </div>
          {hovered && (
            <div className="absolute inset-0 flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-7 gap-1.5 text-xsmall px-2.5"
                onClick={e => { e.stopPropagation(); onEdit(release.id) }}
              >
                <Pencil className="size-3" />
                Edit
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`${status === "public" ? "View" : "Preview"} page of ${release.title}`}
                title={status === "public" ? "View page" : "Preview page"}
                onClick={e => { e.stopPropagation(); onView(release) }}
              >
                <Eye />
              </Button>
            </div>
          )}
        </div>
      </td>
    </tr>
  )
}

// ─── MusicCard — mobile representation of a release ──────────────────────────
//
// Shown below the presentation gate (640) instead of a table row. Picks the most
// important metadata (title, artist, year, type, status, monetisation) and
// stacks it into a tappable card. The whole card opens the edit dialog —
// no hover-only affordances, no per-cell controls.
function MusicCard({
  release, issues, status, onEdit, onStatusChange }: {
  release: Release
  issues:  ReleaseIssue[]
  status:  ReleaseStatus
  onEdit:  (id: string) => void
  onStatusChange: (status: ReleaseStatus) => void
}) {
  const dimmed = status === "private"
  /* Not a `<button>` any more — the card holds one (the status badge is a
     menu trigger), and a button inside a button is invalid markup whose
     click behaviour is then anyone's guess. Same arrangement `SongListItem`
     uses for its rows: the card handles the click and DECLINES any press
     that landed on a control inside it. */
  const open = (e: React.MouseEvent) => {
    if ((e.target as Element).closest("button, a")) return
    onEdit(release.id)
  }
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={e => {
        if (e.target !== e.currentTarget) return
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onEdit(release.id) }
      }}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-3 rounded-xl border border-border bg-background text-left cursor-pointer",
        "transition-colors hover:bg-muted active:bg-muted",
        "outline-none focus-ring",
      )}
    >
      <img
        src={release.cover}
        alt=""
        draggable={false}
        className={cn(
          "size-14 shrink-0 rounded-xs object-cover transition-opacity",
          dimmed && "opacity-50",
        )}
      />
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <p className={cn(
          "text-small font-medium truncate",
          dimmed ? "text-muted-foreground" : "text-foreground",
        )}>
          {release.title}
        </p>
        <p className="text-xsmall text-muted-foreground truncate">
          {release.artist} · {release.year}
        </p>
        <IssueMark release={release} issues={issues} inline />
        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          <ContentTypeBadge type={release.type} />
          {/* Changeable from the overview. It was read-only here — the badge
              rendered without a handler, so its menu opened and did nothing,
              and the only way to publish a release was to open the sheet and
              find the switch. `touch-target` because the badge paints at
              ~22px and this is a phone. */}
          <StatusBadge
            status={status}
            onStatusChange={onStatusChange}
            className="relative touch-target"
          />
          <span className="text-2xsmall text-muted-foreground">
            <MonetisationCell state={mockMonetisation(release.id)} dimmed={dimmed} />
          </span>
        </div>
      </div>
    </div>
  )
}

// ─── StudioMusicView ──────────────────────────────────────────────────────────

// ─── Upload-on-desktop screen (mobile) ──────────────────────────────────────
// Releasing music is detailed, desktop-grade work; rather than cram the full
// upload flow onto a phone, the mobile upload action lands here — a warm note
// that nudges the user to finish on a computer.
function UploadOnDesktop({ onBack }: { onBack: () => void }) {
  return (
    <div className="flex flex-col h-full px-page">
      <div className="shrink-0 pt-4 pb-2">
        <Button variant="ghost" size="sm" onClick={onBack} className="-ml-3 gap-1.5 text-muted-foreground">
          <ChevronLeft className="size-4" />
          My Music
        </Button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center text-center gap-6 pb-24 max-w-sm mx-auto">
        <div className="flex items-center justify-center size-16 rounded-2xl bg-muted">
          <Laptop className="size-7 text-foreground" />
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="text-large font-medium text-foreground">Let’s do this on desktop</h2>
          <p className="text-small text-muted-foreground leading-relaxed">
            Your music deserves care — cover art, track details, pricing and
            rights, all in one place. We’ve kept the upload studio on desktop
            so you’ve got the room to get every detail right. Open muza on your
            computer to add your next release.
          </p>
        </div>
        <Button variant="secondary" onClick={onBack}>Back to My Music</Button>
      </div>
    </div>
  )
}

export function StudioMusicView({ onOpenUpload }: { onOpenUpload?: () => void }) {
  // Below the presentation gate (640px) the table is unusable — switch to a card list with a
  // simplified toolbar (no column manager, larger tap targets).
  const isMobile = useIsMobile()
  const { add: toast } = useToast()

  // Lifted release statuses
  const [statuses, setStatuses] = useState<Record<string, ReleaseStatus>>(
    () => KEPT.statuses ?? Object.fromEntries(RELEASES.map(r => [r.id, r.status]))
  )

  function setReleaseStatus(id: string, s: ReleaseStatus) {
    setStatuses(prev => ({ ...prev, [id]: s }))
  }

  // Edit dialog — holds id of the release being edited (null = closed).
  const [editingId, setEditingId] = useState<string | null>(null)
  const { openPreview } = useMediaNav()
  const viewPage = (r: Release) => openPreview(slugify(r.title))
  // Musicians saved in the editor, by release. What the dot and the filter
  // read, so adding the musicians a release was missing clears its dot.
  const [savedMusicians, setSavedMusicians] = useState<Record<string, ReleaseMusician[]>>(KEPT.musicians ?? {})
  useEffect(() => { KEPT.statuses = statuses; KEPT.musicians = savedMusicians; publishStatuses(statuses) }, [statuses, savedMusicians])
  const musiciansOf = (r: Release) => savedMusicians[r.id] ?? seedMusicians(r)
  // Shop products per release. By id where the link was made here; the demo
  // products only know a title.
  const releaseLinks = useReleaseLinks()
  const productIdsOf = (r: Release) => MUSIC_PRODUCTS
    .filter(p => p.id in releaseLinks ? releaseLinks[p.id]?.id === r.id : p.muzaLink === r.title)
    .map(p => p.id)
  const issuesOf = (r: Release) => releaseIssues(r, musiciansOf(r))
  const editingRelease = editingId
    ? (() => {
        const r = RELEASES.find(r => r.id === editingId)
        // `statuses`, not the record's own `status`: the lifted store is what
        // the badge, the bulk actions and the sheet's own Save all write to,
        // so seeding the sheet from the static row would open it showing the
        // visibility the release had before anything was changed.
        if (!r) return null
        // Songs come from the album catalogue where the release has a page
        // there. The table itself only knows how many tracks a release has,
        // so the rest get that many untitled rows.
        const album = hasAlbumDetail(slugify(r.title)) ? getAlbumDetail(slugify(r.title)) : null
        return {
          ...r, cover: largeCover(r), status: statuses[r.id] ?? r.status, label: mockLabel(r.catalog),
          trackList: album
            ? album.tracks.map(t => ({ title: t.title, duration: t.duration }))
            : Array.from({ length: r.tracks }, () => ({ title: "", duration: "" })),
          musicians: musiciansOf(r),
          productIds: productIdsOf(r),
        }
      })()
    : null

  // Row selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  function toggleSelect(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // Multi-select filters
  const [typeFilters,         setTypeFilters]         = useState<Set<ContentType>>(new Set())
  const [statusFilter,        setStatusFilter]        = useState<ReleaseStatus | "all">("all")
  const [issueFilters,        setIssueFilters]        = useState<Set<ReleaseIssue>>(new Set())
  const [artistFilters,       setArtistFilters]       = useState<Set<string>>(new Set())
  const [labelFilters,        setLabelFilters]        = useState<Set<string>>(new Set())
  const [monetisationFilters, setMonetisationFilters] = useState<Set<MonetisationKind>>(new Set())

  const [searchQuery, setSearchQuery] = useState("")
  const [sortKey, setSortKey]         = useState<SortKey>("uploaded")
  const [sortDir, setSortDir]         = useState<SortDir>("desc")

  const [visibleCols,    setVisibleCols]    = useState<Record<ColKey, boolean>>({
    id: false, cover: true, title: true, artist: true, band: false,
    year: false, tracks: false, uploaded: true, type: true, state: true,
    label: true, monetisation: true })
  // Container width drives responsive column dropping (see COL_HIDE_THRESHOLD).
  // Starts at Infinity so nothing auto-hides until the first measurement.
  const [containerW, setContainerW] = useState(Infinity)

  const tableWrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = tableWrapRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setContainerW(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  function toggleCol(key: ColKey) {
    const def = COL_DEFS.find(c => c.key === key)
    if (def?.required) return
    setVisibleCols(prev => ({ ...prev, [key]: !prev[key] }))
  }

  function handleSortChange(key: SortKey) {
    if (key === sortKey) setSortDir(d => d === "asc" ? "desc" : "asc")
    else { setSortKey(key); setSortDir("asc") }
  }


  // Which columns the narrow container is currently forcing hidden.
  const autoHidden = Object.fromEntries(
    COL_DEFS.map(({ key }) => {
      const t = COL_HIDE_THRESHOLD[key]
      return [key, t !== undefined && containerW < t]
    }),
  ) as Record<ColKey, boolean>

  // Effective visibility = the user's choice AND not force-hidden by width.
  const effectiveVis = Object.fromEntries(
    COL_DEFS.map(({ key }) => [key, visibleCols[key] && !autoHidden[key]]),
  ) as Record<ColKey, boolean>

  const isColsModified = COL_DEFS.some(({ key }) => !visibleCols[key])

  const artists = Array.from(new Set(RELEASES.map(r => r.artist))).sort()
  const labels  = Array.from(new Set(RELEASES.map(r => mockLabel(r.catalog)))).sort()

  const q = searchQuery.trim().toLowerCase()
  const filtered = sortReleases(
    RELEASES.filter(r => {
      if (typeFilters.size > 0         && !typeFilters.has(r.type))                            return false
      if (statusFilter !== "all"        && (statuses[r.id] ?? r.status) !== statusFilter)        return false
      if (artistFilters.size > 0       && !artistFilters.has(r.artist))                        return false
      if (labelFilters.size > 0        && !labelFilters.has(mockLabel(r.catalog)))             return false
      if (monetisationFilters.size > 0 && !monetisationFilters.has(mockMonetisation(r.id).kind as MonetisationKind)) return false
      if (issueFilters.size > 0        && !issuesOf(r).some(i => issueFilters.has(i)))          return false
      if (q && !`${r.title} ${r.artist} ${r.band ?? ""}`.toLowerCase().includes(q))           return false
      return true
    }),
    sortKey,
    sortDir,
  )

  function clearFilters() {
    setTypeFilters(new Set()); setStatusFilter("all"); setArtistFilters(new Set())
    setLabelFilters(new Set()); setMonetisationFilters(new Set()); setIssueFilters(new Set())
  }

  const anyFilter =
    typeFilters.size > 0 || statusFilter !== "all" || artistFilters.size > 0 ||
    labelFilters.size > 0 || monetisationFilters.size > 0 || issueFilters.size > 0 || q.length > 0

  const allSelected = filtered.length > 0 && filtered.every(r => selectedIds.has(r.id))
  const someSelected = filtered.some(r => selectedIds.has(r.id))

  function toggleSelectAll() {
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filtered.map(r => r.id)))
    }
  }

  // Uploading a release is detailed, desktop-grade work. On mobile we route
  // the upload action to a friendly "continue on desktop" screen instead of
  // cramming the full upload dialog onto a phone.
  const [desktopOnly, setDesktopOnly] = useState(false)
  const requestUpload = () => { if (isMobile) setDesktopOnly(true); else onOpenUpload?.() }
  const uploadMenu = (
    <>
      <DropdownMenuItem
        onClick={requestUpload}
        description="One album, EP or single. We match it to MusicBrainz as you go."
      >
        <Upload />
        Upload a release
      </DropdownMenuItem>
      <DropdownMenuItem
        onClick={() => toast({ type: "info", title: "Import catalog is not in the prototype yet" } as never)}
        description="Hundreds of albums from a folder on your computer. You review everything before it uploads."
      >
        <Library />
        Import catalog
        <Badge variant="new" shape="square-xs">New</Badge>
      </DropdownMenuItem>
    </>
  )

  // The same six filters as the desktop row, as sections of the phone's
  // filter sheet: short lists first, the artists (the longest) last.
  const toggled = <T extends string>(set: Set<T>, v: string) => {
    const next = new Set(set)
    if (!next.delete(v as T)) next.add(v as T)
    return next
  }
  const filterSections: FilterSection[] = [
    {
      label: "Needs attention",
      options: (Object.keys(ISSUE_LABELS) as ReleaseIssue[]).map(i => ({ value: i, label: ISSUE_LABELS[i] })),
      selected: issueFilters,
      onToggle: v => setIssueFilters(prev => toggled(prev, v)),
    },
    {
      label: "Type",
      options: (["album", "single", "ep"] as ContentType[]).map(t => ({ value: t, label: CONTENT_TYPE_LABELS[t] })),
      selected: typeFilters,
      onToggle: v => setTypeFilters(prev => toggled(prev, v)),
    },
    {
      // Single-select, as on desktop: a release is public or private.
      label: "Status",
      options: (["public", "private"] as ReleaseStatus[]).map(v => ({ value: v, label: STATUS_LABELS[v] })),
      selected: new Set(statusFilter === "all" ? [] : [statusFilter]),
      onToggle: v => setStatusFilter(prev => prev === v ? "all" : v as ReleaseStatus),
    },
    {
      label: "Monetisation",
      options: MONETISATION_KINDS.map(k => ({ value: k, label: MONETISATION_KIND_LABELS[k] })),
      selected: monetisationFilters,
      onToggle: v => setMonetisationFilters(prev => toggled(prev, v)),
    },
    {
      label: "Label",
      options: labels.map(l => ({ value: l, label: l })),
      selected: labelFilters,
      onToggle: v => setLabelFilters(prev => toggled(prev, v)),
    },
    {
      label: "Artist",
      options: artists.map(a => ({ value: a, label: a })),
      selected: artistFilters,
      onToggle: v => setArtistFilters(prev => toggled(prev, v)),
    },
  ]

  const searchProps = {
    value: searchQuery,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value),
    onClear: () => setSearchQuery(""),
    placeholder: "Search your music",
    "aria-label": "Search your music",
    startIcon: <Search />,
  }

  if (desktopOnly) return <UploadOnDesktop onBack={() => setDesktopOnly(false)} />

  return (
    <div ref={tableWrapRef} className="relative flex flex-col h-full">

      {/* ── Page header ──────────────────────────────────────────────── */}
      <div className="shrink-0 flex items-center justify-between gap-3 px-page pt-4 sm:pt-8 pb-6">
        <div className="flex min-w-0 items-baseline gap-3">
          {/* Hidden on mobile — the frosted MobileAppHeader already shows
               the "Music" page title, so this would be a redundant second
               title. The release count stays for context. */}
          <h1 className="hidden sm:block text-2xlarge font-medium tracking-tight text-balance">My Music</h1>
          {/* Beside the title, not a line under it: a line of its own pushed
               the button off the title's axis and left the page with five
               stacked rows before the first release. */}
          <p className="text-small font-normal text-muted-foreground">
            {RELEASES.length} releases
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {/* A split button: the pill uploads a release (what almost
              everybody is here for), the chevron opens both ways in. Entries
              and copy as on staging. Import catalog has no flow in the
              prototype yet, so it says so instead of opening something empty.

              On a phone there is NO menu: uploading is not possible there at
              all, so the one button says so and goes to the "open this on a
              computer" notice (`requestUpload`). It was a bare upload icon,
              which promised an upload and only explained after the tap. A
              sheet offering two ways to do something neither of which works
              would be a longer road to the same notice. */}
          {isMobile ? (
            <Button onClick={requestUpload}>
              <Upload />
              Upload on desktop
            </Button>
          ) : (
            <SplitButton onClick={requestUpload} menu={uploadMenu} menuLabel="More upload options">
              <Upload />
              Upload music
            </SplitButton>
          )}
        </div>
      </div>

      {/* ── Toolbar ──────────────────────────────────────────────────── */}
      <div className="shrink-0 flex flex-col gap-3 px-page pb-4">
      {/* Keyword search */}
      {/* The catalogue's `Input`, not a hand-built pill: it already owns the
           leading glyph (`startIcon`), the ✕ (`onClear`), the border and focus
           states and the size ladder. Orders, Shop and this view each
           carried their own copy of the same field, which is how one of them
           ends up a step behind the other two.

           Above the filters, and as tall as they are (40px): search the list,
           then narrow it. Under them it sat 48 beside 40, and "Set columns"
           ended up two rows away from the columns it sets.

           A row of its own, the toolbar's full width. The Input's wrapper is
           `w-full`, so inside the filter group it always wrapped onto a second
           line — and sat there as a 192px pill that cut its own placeholder
           ("Search your musi"). Widened in place it stopped where the filter
           group stops, short of "Set columns" and of the table's right edge;
           out here it lines up with both edges of the table. */}
      {/* On a phone the filters are one button at the end of this row, both
          40 tall (see `FilterSheet`), and the filter row below is gone. What
          is picked stays readable in the chips. */}
      <div className="flex items-center gap-2">
        <Input {...searchProps} size="default" />
        {isMobile && (
          <FilterSheet
            sections={filterSections}
            onClear={clearFilters}
            resultLabel={`Show ${filtered.length} ${filtered.length === 1 ? "release" : "releases"}`}
          />
        )}
      </div>
      <div className="hidden items-start gap-3 sm:flex">

        {/* LEFT — filters */}
        <div className="flex items-start gap-2 flex-1 flex-wrap">

          {!isMobile && (
            <>
              {/* Status — single-select, radio visual */}
              <FilterButton label="Status" active={statusFilter !== "all"}>
                <DropdownMenuContent align="start">
                  {(["public", "private"] as ReleaseStatus[]).map(s => (
                    <div
                      key={s}
                      role="option"
                      aria-selected={statusFilter === s}
                      tabIndex={0}
                      onClick={() => setStatusFilter(prev => prev === s ? "all" : s)}
                      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") setStatusFilter(prev => prev === s ? "all" : s) }}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xsmall text-foreground hover:bg-accent hover:text-accent-foreground transition-colors cursor-default select-none"
                    >
                      <RadioIndicator checked={statusFilter === s} />
                      {STATUS_LABELS[s]}
                    </div>
                  ))}
                </DropdownMenuContent>
              </FilterButton>

              {/* Monetisation — multi-select */}
              <MonetisationMultiSelect
                selected={monetisationFilters}
                onChange={setMonetisationFilters}
              />

              {/* Artist — multi-select combobox */}
              <ArtistMultiSelect
                options={artists}
                selected={artistFilters}
                onChange={setArtistFilters}
              />

              {/* Label — multi-select */}
              <LabelMultiSelect
                options={labels}
                selected={labelFilters}
                onChange={setLabelFilters}
              />

              {/* Content Type — multi-select */}
              <ContentTypeMultiSelect
                selected={typeFilters}
                onChange={setTypeFilters}
              />

              {/* What still needs the uploader — see `ReleaseIssue` */}
              <IssueMultiSelect selected={issueFilters} onChange={setIssueFilters} />
            </>
          )}

        </div>


        {/* RIGHT — table controls (desktop only — Set columns has no purpose
             on a card list with a fixed layout) */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          {/* Columns */}
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" className="font-normal" />}>
              <Settings2 className="size-4" />
              Set columns
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="font-normal">Toggle columns</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {COL_DEFS.map(({ key, label, required }) => {
                  // Force-hidden by the narrow container → show it as off and
                  // un-toggleable, so it never reads as "active" while absent.
                  const forced = autoHidden[key]
                  return (
                    <DropdownMenuItem
                      key={key}
                      onClick={() => toggleCol(key)}
                      closeOnClick={false}
                      className={cn("text-foreground text-xsmall", (required || forced) && "opacity-40 pointer-events-none")}
                    >
                      <Checkbox
                        checked={effectiveVis[key]}
                        onCheckedChange={() => {}}
                        tabIndex={-1}
                        className="pointer-events-none shrink-0 after:hidden"
                      />
                      {label}
                      {forced
                        ? <span className="ml-auto text-2xsmall text-muted-foreground">hidden — narrow</span>
                        : required && <span className="ml-auto text-2xsmall text-muted-foreground">required</span>}
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuGroup>
              {isColsModified && (
                <FilterPopoverClearAll
                  label="Reset"
                  onClear={() => setVisibleCols({
                    id: false, cover: true, title: true, artist: true, band: false,
                    year: false, tracks: false, uploaded: true, type: true, state: true,
                    label: true, monetisation: true })}
                />
              )}
            </DropdownMenuContent>
          </DropdownMenu>

        </div>
      </div>

      </div>

      {/* ── Active filter chips ──────────────────────────────────────── */}
      {anyFilter && (
        <div className="shrink-0 flex items-center gap-1.5 px-page pb-3 flex-wrap">
          <button
            onClick={() => { clearFilters(); setSearchQuery("") }}
            className="text-xsmall font-normal text-muted-foreground hover:text-foreground transition-colors mr-1 shrink-0"
          >
            Clear all
          </button>
          {[...typeFilters].map(t => (
            <ChipDismiss
              key={t}
              onDismiss={() => {
                const next = new Set(typeFilters)
                next.delete(t)
                setTypeFilters(next)
              }}
            >
              {CONTENT_TYPE_LABELS[t]}
            </ChipDismiss>
          ))}
          {statusFilter !== "all" && (
            <ChipDismiss onDismiss={() => setStatusFilter("all")}>
              {STATUS_LABELS[statusFilter]}
            </ChipDismiss>
          )}
          {[...issueFilters].map(i => (
            <ChipDismiss
              key={i}
              onDismiss={() => {
                const next = new Set(issueFilters)
                next.delete(i)
                setIssueFilters(next)
              }}
            >
              {ISSUE_LABELS[i]}
            </ChipDismiss>
          ))}
          {[...artistFilters].map(a => (
            <ChipDismiss
              key={a}
              onDismiss={() => {
                const next = new Set(artistFilters)
                next.delete(a)
                setArtistFilters(next)
              }}
            >
              {a}
            </ChipDismiss>
          ))}
          {[...labelFilters].map(l => (
            <ChipDismiss
              key={l}
              onDismiss={() => {
                const next = new Set(labelFilters)
                next.delete(l)
                setLabelFilters(next)
              }}
            >
              {l}
            </ChipDismiss>
          ))}
          {[...monetisationFilters].map(k => (
            <ChipDismiss
              key={k}
              onDismiss={() => {
                const next = new Set(monetisationFilters)
                next.delete(k)
                setMonetisationFilters(next)
              }}
            >
              {MONETISATION_KIND_LABELS[k]}
            </ChipDismiss>
          ))}
          {searchQuery && (
            <ChipDismiss onDismiss={() => setSearchQuery("")}>
              &ldquo;{searchQuery}&rdquo;
            </ChipDismiss>
          )}
        </div>
      )}

      {/* ── Body — table on desktop, card list on mobile ─────────────── */}
      {isMobile ? (
        <div className="flex-1 overflow-auto px-page pb-10">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-2">
              <p className="text-small font-normal text-muted-foreground">No releases match the current filters.</p>
              {anyFilter && (
                <button
                  onClick={() => { clearFilters(); setSearchQuery("") }}
                  className="text-xsmall font-normal text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {/* No inline "Upload music" card on mobile — the header already
                   carries the upload action (which routes to the
                   continue-on-desktop screen), so this would be redundant. */}
              {filtered.map(r => (
                <MusicCard
                  key={r.id}
                  release={r}
                  issues={issuesOf(r)}
                  status={statuses[r.id] ?? r.status}
                  onEdit={setEditingId}
                  onStatusChange={next => setReleaseStatus(r.id, next)}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
      <div className="flex-1 overflow-auto px-page">
        <table className="w-full">

          {/* Sticky header */}
          <thead className="sticky top-0 z-10 bg-background [&_tr]:border-b [&_tr]:border-border [&_tr]:hover:bg-transparent">
            <tr>
              <TableHead resizable={false} className="w-10 px-2">
                <div className="flex items-center justify-center">
                  <Checkbox checked={allSelected} indeterminate={!allSelected && someSelected} onCheckedChange={toggleSelectAll} className="after:hidden" />
                </div>
              </TableHead>
              <TableHead className={cn(!effectiveVis.id && "hidden")} style={{ width: DEFAULT_WIDTHS.id }} minWidth={MIN_WIDTHS.id}>ID</TableHead>
              <TableHead resizable={false} className={cn("px-2", !effectiveVis.cover && "hidden")} style={{ width: DEFAULT_WIDTHS.cover }} />
              <TableHead style={{ width: DEFAULT_WIDTHS.title, minWidth: MIN_WIDTHS.title }} minWidth={MIN_WIDTHS.title}>
                {(() => { const sk = COL_SORT_KEY["title"]!; const isActive = sk === sortKey; return (
                  <SortHeader
                    label="Title"
                    active={isActive}
                    dir={sortDir}
                    onClick={() => handleSortChange(sk)}
                  />
                ) })()}
              </TableHead>
              {(["artist", "band", "year", "tracks", "label", "uploaded", "type", "state", "monetisation"] as ColKey[]).map(key => {
                const sk = COL_SORT_KEY[key]
                const isActive = sk !== undefined && sk === sortKey
                const labels: Record<string, string> = { artist: "Main Artist", band: "Band", year: "Year", tracks: "Tracks", label: "Label", uploaded: "Uploaded", type: "Type", state: "State", monetisation: "Monetisation" }
                return (
                  <TableHead
                    key={key}
                    className={cn(!effectiveVis[key] && "hidden")}
                    style={{ width: DEFAULT_WIDTHS[key] }}
                    minWidth={MIN_WIDTHS[key]}
                  >
                    {sk ? (
                      <SortHeader
                    label={labels[key]}
                    active={isActive}
                    dir={sortDir}
                    onClick={() => handleSortChange(sk)}
                  />
                    ) : (
                      <span className="text-xsmall font-normal text-muted-foreground">{labels[key]}</span>
                    )}
                  </TableHead>
                )
              })}
            </tr>
          </thead>

          {/* Empty state */}
          {filtered.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={13} className="h-40 text-center">
                  <div className="flex flex-col items-center justify-center h-full gap-2">
                    <p className="text-small font-normal text-muted-foreground">No releases match the current filters.</p>
                    {anyFilter && (
                      <button
                        onClick={() => { clearFilters(); setSearchQuery("") }}
                        className="text-xsmall font-normal text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors"
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            </tbody>
          ) : (
            <tbody className="[&_tr:last-child]:border-0">
              {filtered.map(r => (
                <MusicRow
                  key={r.id}
                  release={r}
                  issues={issuesOf(r)}
                  visibleCols={effectiveVis}
                  isSelected={selectedIds.has(r.id)}
                  onSelect={() => toggleSelect(r.id)}
                  status={statuses[r.id] ?? r.status}
                  onStatusChange={s => setReleaseStatus(r.id, s)}
                  onEdit={setEditingId}
                  onView={viewPage}
                />
              ))}
            </tbody>
          )}
        </table>
      </div>
      )}

      <BulkActionBar count={selectedIds.size} onClear={() => setSelectedIds(new Set())}>
        <BulkActionButton onClick={() => { selectedIds.forEach(id => setReleaseStatus(id, "public")); setSelectedIds(new Set()) }}>
          Make public
        </BulkActionButton>
        <BulkActionButton onClick={() => { selectedIds.forEach(id => setReleaseStatus(id, "private")); setSelectedIds(new Set()) }}>
          Make private
        </BulkActionButton>
      </BulkActionBar>

      {/* Edit-release dialog — opens when `editingId` is set (triggered by
          the Edit button on any release row). */}
      <EditReleaseDialog
        release={editingRelease}
        open={editingRelease !== null}
        // A release with nobody on it opens where that is fixed; every other
        // one opens on Pricing, what this list is edited for.
        initialTab={editingRelease && editingRelease.musicians.length === 0 ? "musicians" : "pricing"}
        onOpenChange={open => { if (!open) setEditingId(null) }}
        onViewPage={() => { const r = RELEASES.find(r => r.id === editingId); if (r) viewPage(r) }}
        onSave={patch => {
          const edited = RELEASES.find(r => r.id === editingId)
          if (edited) {
            const before = productIdsOf(edited)
            const link = { id: edited.id, title: edited.title }
            saveReleaseLinks({
              ...Object.fromEntries(before.filter(id => !patch.productIds.includes(id)).map(id => [id, null])),
              ...Object.fromEntries(patch.productIds.filter(id => !before.includes(id)).map(id => [id, link])),
            })
          }
          if (editingId) setSavedMusicians(m => ({ ...m, [editingId]: patch.musicians }))
          // Persist privacy change via the same lifted status store; the
          // other fields are mock-demo and logged.
          if (editingId) setReleaseStatus(editingId, patch.status)
          console.log("EditReleaseDialog save", editingId, patch)
        }}
      />

    </div>
  )
}
