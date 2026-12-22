"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge, ContentTypeBadge, BADGE_MINT } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { FormItem, FormLabel, FormControl } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Combobox, ComboboxContent, ComboboxGroup, ComboboxGroupLabel,
  ComboboxItem, ComboboxSeparator, ComboboxTrigger,
} from "@/components/ui/combobox"
import { useToast } from "@/components/ui/toast"
import { MANAGED_SHOPS } from "@/lib/shop-settings"
import { Switch } from "@/components/ui/switch"
import { RadioCard, RadioCardGroup } from "@/components/ui/radio-card"
import { InputSelect } from "@/components/ui/input-select"
import { ChipDismiss, ChipGroup } from "@/components/ui/chip"
import { ChipInput } from "@/components/ui/chip-input"
import { SellerShare } from "@/components/app/seller-share"
import { CardRail } from "@/components/app/card-rail"
import { formatList, releaseFormats } from "@/components/app/release-formats"
import { MUSIC_PRODUCTS } from "@/components/app/shop-my-products"
import { MediaHeader } from "@/components/ui/media-header"
import { ProductCard } from "@/components/ui/product-card"
import { SongListItem } from "@/components/ui/song-list-item"
import { useCart } from "@/lib/cart"
import { ProductPicker } from "@/components/app/product-picker"
import { saveReleaseLinks } from "@/lib/release-links"
import { Stepper } from "@/components/ui/stepper"
import { cn } from "@/lib/utils"
import {
  Search, X, Check, CloudUpload, ImagePlus, Music2, Plus,
  FileAudio, Loader2, AlertTriangle, Trash2, Minimize2, Play, Info,
  CheckCircle2, Radio as RadioIcon, ShoppingBag,
} from "lucide-react"

// ─── Types ───────────────────────────────────────────────────────────────────

type ContentType      = "album" | "single" | "ep"
type Step             = 1 | 2 | 3 | 4
type SearchMode       = "idle" | "searching" | "results" | "not-found"
type MonetizationType = "streaming" | "purchase"

interface Entity { id: string; name: string; type: "artist" | "label"; initials: string }
interface Release {
  id: string; title: string; mainArtists: string[]; band?: string
  label?: string; catalogNumber?: string; type: ContentType
  recordingDate?: string; tracks: number; country?: string; year: number
  coverUrl?: string
}
interface ReleaseForm {
  title: string; mainArtists: string[]; band: string; label: string
  catalogNumber: string; type: ContentType; recordingDate: string
  tracks: string; country: string
}
interface UploadFile { id: string; name: string; size: string; progress: number; done: boolean }
interface TrackRow {
  id: string; fileName: string; trackName: string; composer: string; lyricist: string
  duration: string; matchScore: number; assignedFile: string | null
}
interface MusicianEntry {
  id: string; name: string; instrument: string; matched: boolean
}
// Each role can have multiple credits (e.g. two producers, three
// recording engineers). `linerNotes` stays a single freeform block.
interface AdditionalRoles {
  producer:   string[]
  recording:  string[]
  mixing:     string[]
  mastering:  string[]
  coverArt:   string[]
  linerNotes: string
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const CURRENCY_OPTIONS = [
  { value: "USD", label: "USD" },
  { value: "EUR", label: "EUR" },
  { value: "GBP", label: "GBP" },
  { value: "JPY", label: "JPY" },
]

/** The artists and labels this account manages: the same profiles a product is
 *  sold as (Shop › Create listing), so both ask with one list. */
const ENTITIES: Entity[] = MANAGED_SHOPS.map(s => ({
  id: s.id, name: s.name, type: s.kind,
  initials: s.name.split(" ").slice(0, 2).map(w => w[0]).join(""),
}))

const MOCK_RELEASES: Release[] = [
  { id: "r1",  title: "Space Is the Place",                mainArtists: ["Sun Ra"], band: "Sun Ra Arkestra", label: "Impulse!",          catalogNumber: "AS-9956",    type: "album",  tracks: 5,  country: "US", year: 1973, recordingDate: "1972", coverUrl: "https://picsum.photos/seed/sunra73/48/48" },
  { id: "r2",  title: "The Heliocentric Worlds of Sun Ra", mainArtists: ["Sun Ra"], band: "Sun Ra Arkestra", label: "ESP-Disk",           catalogNumber: "ESP-1014",   type: "album",  tracks: 6,  country: "US", year: 1965,                        coverUrl: "https://picsum.photos/seed/sunra65/48/48" },
  { id: "r3",  title: "Atlantis",                          mainArtists: ["Sun Ra"],                          label: "El Saturn Records", catalogNumber: "SaturnLP508", type: "album",  tracks: 6,               year: 1969,                        coverUrl: "https://picsum.photos/seed/sunra69/48/48" },
  { id: "r4",  title: "Nuclear War",                       mainArtists: ["Sun Ra"],                                                                                    type: "single", tracks: 2,               year: 1982,                        coverUrl: "https://picsum.photos/seed/sunra82/48/48" },
  { id: "r5",  title: "Outer Spaceways Incorporated",      mainArtists: ["Sun Ra"],                                                                                    type: "single", tracks: 2,               year: 1968,                        coverUrl: "https://picsum.photos/seed/sunra68/48/48" },
  { id: "r6",  title: "Sleeping Beauty",                   mainArtists: ["Sun Ra"],                          label: "Saturn Records",                                  type: "album",  tracks: 4,               year: 1979,                        coverUrl: "https://picsum.photos/seed/sunra79/48/48" },
  { id: "r7",  title: "Angels and Demons at Play",         mainArtists: ["Sun Ra"], band: "Sun Ra Arkestra", label: "El Saturn Records", catalogNumber: "ESR-507",     type: "album",  tracks: 8,  country: "US", year: 1965,                        coverUrl: "https://picsum.photos/seed/sunra65b/48/48" },
  { id: "r8",  title: "The Magic City",                    mainArtists: ["Sun Ra"],                          label: "El Saturn Records", catalogNumber: "ESR-408",     type: "album",  tracks: 2,               year: 1966,                        coverUrl: "https://picsum.photos/seed/sunra66/48/48" },
  { id: "r9",  title: "Lanquidity",                        mainArtists: ["Sun Ra"], band: "Sun Ra Arkestra", label: "Philly Jazz",       catalogNumber: "PJ-1001",     type: "album",  tracks: 6,  country: "US", year: 1978,                        coverUrl: "https://picsum.photos/seed/sunra78/48/48" },
  { id: "r10", title: "Strange Strings",                   mainArtists: ["Sun Ra"],                          label: "El Saturn Records",                               type: "album",  tracks: 4,               year: 1967,                        coverUrl: "https://picsum.photos/seed/sunra67/48/48" },
  { id: "r11", title: "Holiday for Soul Dance",            mainArtists: ["Sun Ra"],                          label: "El Saturn Records",                               type: "album",  tracks: 8,               year: 1970,                        coverUrl: "https://picsum.photos/seed/sunra70/48/48" },
  { id: "r12", title: "Sun Song",                          mainArtists: ["Sun Ra"], band: "Sun Ra Arkestra", label: "Transition",        catalogNumber: "J-10",        type: "album",  tracks: 10, country: "US", year: 1956,                        coverUrl: "https://picsum.photos/seed/sunra56/48/48" },
  { id: "r13", title: "Interstellar Low Ways",             mainArtists: ["Sun Ra"],                          label: "El Saturn Records",                               type: "album",  tracks: 7,               year: 1966,                        coverUrl: "https://picsum.photos/seed/sunra66b/48/48" },
  { id: "r14", title: "Discipline 27-II",                  mainArtists: ["Sun Ra"], band: "Sun Ra Arkestra", label: "El Saturn Records",                               type: "album",  tracks: 5,  country: "US", year: 1969,                        coverUrl: "https://picsum.photos/seed/sunra69b/48/48" },
  { id: "r15", title: "My Brother the Wind Vol. II",       mainArtists: ["Sun Ra"],                          label: "El Saturn Records",                               type: "album",  tracks: 6,               year: 1970,                        coverUrl: "https://picsum.photos/seed/sunra70b/48/48" },
  { id: "r16", title: "Astro Black",                       mainArtists: ["Sun Ra"], band: "Sun Ra Arkestra", label: "Impulse!",          catalogNumber: "AS-9255",     type: "album",  tracks: 6,  country: "US", year: 1973,                        coverUrl: "https://picsum.photos/seed/sunra73b/48/48" },
  { id: "r17", title: "Cosmos",                            mainArtists: ["Sun Ra"],                          label: "El Saturn Records",                               type: "ep",     tracks: 3,               year: 1976,                        coverUrl: "https://picsum.photos/seed/sunra76/48/48" },
  { id: "r18", title: "Sunrise in Different Dimensions",   mainArtists: ["Sun Ra"], band: "Sun Ra Arkestra", label: "hat HUT",           catalogNumber: "2R08",        type: "album",  tracks: 10, country: "CH", year: 1980,                        coverUrl: "https://picsum.photos/seed/sunra80/48/48" },
]

const MOCK_FILES: UploadFile[] = [
  { id: "f1", name: "SunRa_SpaceIsThePlace_Take01.wav",  size: "82.3 MB", progress: 100, done: true },
  { id: "f2", name: "SunRa_HelioCentricWorlds_01.wav",   size: "74.1 MB", progress: 100, done: true },
  { id: "f3", name: "SunRa_Atlantis_Side1_Master.wav",   size: "91.7 MB", progress: 100, done: true },
]

const MOCK_TRACKS: TrackRow[] = [
  { id: "t1", fileName: "SunRa_SpaceIsThePlace_Take01.wav", trackName: "Space Is the Place", composer: "Sun Ra", lyricist: "Sun Ra", duration: "4:54",  matchScore: 80, assignedFile: "f1" },
  { id: "t2", fileName: "SunRa_HelioCentricWorlds_01.wav",  trackName: "Heliocentric",        composer: "Sun Ra", lyricist: "",       duration: "12:18", matchScore: 80, assignedFile: "f2" },
  { id: "t3", fileName: "SunRa_Atlantis_Side1_Master.wav",  trackName: "Atlantis",            composer: "Sun Ra", lyricist: "",       duration: "8:37",  matchScore: 20, assignedFile: "f3" },
]

const TYPE_LABELS: Record<ContentType, string> = { album: "Album", single: "Single", ep: "EP" }
const STEP_LABELS = ["Release Info", "Monetisation", "Track matching", "Preview"]

// Table constants — exact My Music values
const COL_GAP  = 16
const GRIP_W   = 16
const NUM_W    = 24
const ACTION_W = 36

// ─── Shared primitives ────────────────────────────────────────────────────────

function EntityAvatar({ initials, size = "md" }: { initials: string; size?: "sm" | "md" | "lg" }) {
  return (
    <div className={cn(
      "rounded-full bg-secondary flex items-center justify-center shrink-0 font-medium text-secondary-foreground select-none",
      size === "sm" ? "size-7 text-xsmall"
        : size === "lg" ? "size-14 text-base"
        : "size-11 text-small"
    )}>
      {initials}
    </div>
  )
}


function MatchBadge({ score }: { score: number }) {
  const good = score >= 60
  return (
    <Badge className={cn(
      good ? BADGE_MINT : "bg-red-50 text-red-600 border-transparent"
    )}>
      {good ? <Check className="size-3" /> : <AlertTriangle className="size-3" />}
      {score}%
    </Badge>
  )
}

function CoverPlaceholder({ size = "sm", src }: { size?: "xs" | "sm"; src?: string }) {
  const sizeClass = size === "xs" ? "size-8" : "size-12"
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt="Release cover"
        className={cn("rounded-xs shrink-0 object-cover shadow-sm art-edge", sizeClass)}
      />
    )
  }
  return (
    <div className={cn(
      "rounded-xs bg-secondary shrink-0 flex items-center justify-center shadow-sm",
      sizeClass
    )}>
      <Music2 className={cn(
        "text-muted-foreground",
        size === "xs" ? "size-3" : "size-4"
      )} />
    </div>
  )
}

// Shared release summary row — 3 variants share the same inner layout
function ReleaseRow({ release }: { release: { title: string; mainArtists: string[]; year: number; type: ContentType; coverUrl?: string } }) {
  return (
    <>
      <CoverPlaceholder src={release.coverUrl} />
      <div className="flex flex-col gap-1 flex-1 min-w-0">
        <p className="text-small font-normal leading-none truncate">{release.title}</p>
        <div className="flex items-center gap-1.5">
          <ContentTypeBadge type={release.type} />
          <span className="text-small text-muted-foreground font-normal truncate">
            {release.mainArtists[0]} · {release.year}
          </span>
        </div>
      </div>
    </>
  )
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-xsmall text-muted-foreground font-normal">{label}</p>
      <p>{value}</p>
    </div>
  )
}

// ─── Top nav bar ──────────────────────────────────────────────────────────────

/*
 * The wizard chrome, in three parts — and the split is the point.
 *
 * This was ONE row: a stepper centred absolutely across the whole header with
 * Cancel / Next sitting on top of it at `ml-auto`. Centring on the header
 * rather than on the space left over meant the two collided below a 1088px
 * header (see the arithmetic in `stepper.tsx`) — a 1296px window, an ordinary
 * laptop. Nothing degraded; the labels simply ran under the buttons.
 *
 * Now: identity in the header, progress on its own row, actions in a footer.
 * Every design system that ships a modal wizard splits it this way — Carbon
 * and Atlassian both make header / body / footer the modal's three zones, and
 * PatternFly puts Back / Next / Cancel in the footer with the steps elsewhere.
 * The reason is not tidiness: progress and actions want opposite corners, so
 * sharing a row makes them fight for the same middle.
 */
function WizardHeader({ onMinimize, onCancel }: { onMinimize: () => void; onCancel: () => void }) {
  return (
    <header className="shrink-0 flex items-center gap-3 px-6 py-4 border-b border-border">
      <p className="text-base font-medium text-foreground">Upload music</p>
      <div className="ml-auto flex items-center gap-1">
        <Button variant="ghost" size="icon" onClick={onMinimize} aria-label="Minimise">
          <Minimize2 className="size-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={onCancel} aria-label="Close">
          <X className="size-4" />
        </Button>
      </div>
    </header>
  )
}

/* The stepper's own row. It can be centred honestly here because nothing
   else is in it. `onStepSelect` makes VISITED steps clickable — going back
   used to mean pressing Back once per step. */
function WizardSteps({ step, onStepSelect }: { step: Step; onStepSelect: (n: number) => void }) {
  return (
    <div className="shrink-0 px-6 py-4 border-b border-border">
      <Stepper steps={STEP_LABELS} current={step} onStepSelect={onStepSelect} />
    </div>
  )
}

/* Actions, bottom-right, where they are read AFTER the form rather than
   before it. Cancel stays for the whole flow: it used to be replaced by Back
   at step 2, so from there on the only way out was to minimise. */
function WizardFooter({
  step, onBack, onCancel, onContinue, canContinue, isLastStep,
}: {
  step: Step; onBack: () => void; onCancel: () => void
  onContinue: () => void; canContinue: boolean; isLastStep: boolean
}) {
  return (
    <footer className="shrink-0 flex items-center gap-2 px-6 py-4 border-t border-border">
      <Button size="lg" variant="ghost" onClick={onCancel}>Cancel</Button>
      <div className="ml-auto flex items-center gap-2">
        {step > 1 && <Button size="lg" variant="secondary" onClick={onBack}>Back</Button>}
        <Button size="lg" onClick={onContinue} disabled={!canContinue}>
          {isLastStep ? "Publish" : "Next"}
        </Button>
      </div>
    </footer>
  )
}

// ─── ReleaseSearchDropdown ────────────────────────────────────────────────────

function ReleaseSearchDropdown({
  searchQuery, onSearchChange, searchMode, searchResults,
  onSelectRelease, onCreateNew,
}: {
  searchQuery: string; onSearchChange: (q: string) => void
  searchMode: SearchMode; searchResults: Release[]
  onSelectRelease: (r: Release) => void; onCreateNew: () => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [focusedIndex, setFocusedIndex] = useState(-1)

  // total navigable items: search results + "create new" at the end
  const itemCount = (searchMode === "results" ? searchResults.length : 0) + 1
  const createNewIndex = searchMode === "results" ? searchResults.length : 0

  // reset focus when results change
  useEffect(() => { setFocusedIndex(-1) }, [searchResults, searchMode])

  // open dropdown when we have results or not-found, with 2+ chars (unless submitted)
  useEffect(() => {
    if (!submitted && searchQuery.length >= 2 && (searchMode === "results" || searchMode === "not-found")) {
      setOpen(true)
    } else if (searchQuery.length < 2) {
      setOpen(false)
      setSubmitted(false)
    }
  }, [searchQuery, searchMode, submitted])

  // close on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      onSearchChange("")
      setOpen(false)
      setSubmitted(false)
      setFocusedIndex(-1)
      return
    }
    const listVisible = (open && !submitted) || showInlineResults
    if (e.key === "ArrowDown") {
      e.preventDefault()
      if (listVisible) setFocusedIndex(i => Math.min(i + 1, itemCount - 1))
      return
    }
    if (e.key === "ArrowUp") {
      e.preventDefault()
      if (listVisible) setFocusedIndex(i => Math.max(i - 1, 0))
      return
    }
    if (e.key === "Enter" && searchQuery.length >= 2) {
      if (focusedIndex === createNewIndex && listVisible) {
        onCreateNew(); setOpen(false); setSubmitted(false); return
      }
      if (focusedIndex >= 0 && focusedIndex < createNewIndex && searchMode === "results" && listVisible) {
        onSelectRelease(searchResults[focusedIndex]); setOpen(false); setSubmitted(false); onSearchChange(""); return
      }
      // no focused item — submit search inline
      setSubmitted(true)
      setOpen(false)
    }
  }

  const showInlineResults = submitted && (searchMode === "results" || searchMode === "not-found" || searchMode === "searching")

  return (
    <div className="flex flex-col gap-2">
      {/* STILL BESPOKE, on purpose — and the reason is worth stating, because
           this looks like a plain field and is not one.
           
           It is a Combobox in everything but name: type two characters and an
           async lookup runs, a results popup opens, ↑/↓ walk it, Enter picks,
           Escape closes, and the field carries a spinner while the request is
           in flight and a ✕ once it is not. `Input` gives a leading glyph and
           a clear button; it has no slot for the spinner and no popup, so
           swapping it in would drop behaviour rather than share it.
           
           The honest fix is to make this an actual `Combobox` (or to give
           `Input` a trailing slot) — a behavioural change with keyboard and
           async state to re-verify, not a search-and-replace. Left as one
           deliberate exception, not an oversight. */}
      <div ref={containerRef} className="relative">
        <div className="flex items-center gap-2 h-12 px-4 rounded-full border border-border bg-background focus-within:border-ring focus-ring-within transition-colors">
          <Search className="size-4 text-muted-foreground shrink-0" />
          <input
            value={searchQuery}
            onChange={e => {
              onSearchChange(e.target.value)
              setSubmitted(false)
              setFocusedIndex(-1)
              if (e.target.value.length >= 2) setOpen(true)
            }}
            onFocus={() => {
              if (!submitted && searchQuery.length >= 2 && (searchMode === "results" || searchMode === "not-found")) setOpen(true)
            }}
            onKeyDown={handleKeyDown}
            placeholder="Enter title"
            className="flex-1 bg-transparent text-small font-normal outline-none text-foreground placeholder:text-muted-foreground"
          />
          {searchMode === "searching" && <Loader2 className="size-4 text-muted-foreground animate-spin shrink-0" />}
          {searchQuery && searchMode !== "searching" && (
            <button onClick={() => { onSearchChange(""); setOpen(false); setSubmitted(false); setFocusedIndex(-1) }} className="state-fade text-muted-foreground hover:text-foreground">
              <X className="size-4" />
            </button>
          )}
        </div>

        {/* Dropdown (only when not submitted) */}
        {open && !submitted && (
          <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-popover rounded-xl border border-border shadow-md overflow-hidden p-1">
            {searchMode === "results" && searchResults.map((r, i) => (
              <button
                key={r.id}
                onClick={() => { onSelectRelease(r); setOpen(false); onSearchChange("") }}
                className={`group relative flex items-center gap-3 w-full px-2.5 py-3 rounded-lg text-left transition-colors overflow-hidden ${focusedIndex === i ? "bg-accent" : "hover:bg-accent"}`}
              >
                <ReleaseRow release={r} />
                <div className={`pointer-events-none absolute right-0 top-0 h-full w-28 bg-gradient-to-l ${focusedIndex === i ? "from-accent" : "from-popover group-hover:from-accent"} to-transparent transition-colors`} />
              </button>
            ))}

            {searchMode === "not-found" && (
              <div className="px-3 py-3 text-xsmall text-muted-foreground font-normal">
                No releases found for "{searchQuery}"
              </div>
            )}

            {/* Separator + Create new — always at bottom */}
            <div className="border-t border-border mx-1 my-1" />
            <button
              onClick={() => { onCreateNew(); setOpen(false) }}
              className={`flex items-center gap-3 w-full px-2.5 py-3 rounded-lg bg-muted text-left transition-colors ${focusedIndex === createNewIndex ? "bg-accent" : "hover:bg-accent"}`}
            >
              <div className="size-12 rounded-xs bg-primary shrink-0 flex items-center justify-center">
                <Plus className="size-4 text-primary-foreground" />
              </div>
              <div className="flex flex-col gap-0 min-w-0">
                <p className="text-small font-medium text-foreground">Create new release</p>
                <p className="-mt-1 text-small text-muted-foreground font-normal">
                  {searchQuery ? `Add "${searchQuery}" manually` : "Add a release manually"}
                </p>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Inline results (after Enter) */}
      {showInlineResults && (
        <div className="flex flex-col">
          <p className="px-2.5 pt-1 pb-2 text-xsmall text-muted-foreground font-normal">
            {searchMode === "searching" ? `Searching for "${searchQuery}"…` : `Results for "${searchQuery}"`}
          </p>
          {searchMode === "searching" && (
            <div className="flex items-center gap-2 px-2.5 py-3 text-xsmall text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" /> Searching…
            </div>
          )}
          {searchMode === "results" && searchResults.map((r, i) => (
            <button
              key={r.id}
              onClick={() => { onSelectRelease(r); setSubmitted(false); onSearchChange("") }}
              className={`group relative flex items-center gap-3 w-full px-2.5 py-3 rounded-lg text-left transition-colors overflow-hidden ${focusedIndex === i ? "bg-accent" : "hover:bg-accent"}`}
            >
              <ReleaseRow release={r} />
              <div className={`pointer-events-none absolute right-0 top-0 h-full w-28 bg-gradient-to-l ${focusedIndex === i ? "from-accent" : "from-background group-hover:from-accent"} to-transparent transition-colors`} />
            </button>
          ))}
          {searchMode === "not-found" && (
            <div className="px-2.5 py-3 text-xsmall text-muted-foreground font-normal">
              No releases found for "{searchQuery}"
            </div>
          )}
          <button
            onClick={() => { onCreateNew(); setSubmitted(false) }}
            className={`flex items-center gap-3 w-full px-2.5 py-3 rounded-lg bg-muted text-left transition-colors ${focusedIndex === createNewIndex ? "bg-accent" : "hover:bg-accent"}`}
          >
            <div className="size-12 rounded-xs bg-primary shrink-0 flex items-center justify-center">
              <Plus className="size-4 text-primary-foreground" />
            </div>
            <div className="flex flex-col gap-0 min-w-0">
              <p className="text-small font-medium text-foreground">Create new release</p>
              <p className="-mt-1 text-small text-muted-foreground font-normal">
                {searchQuery ? `Add "${searchQuery}" manually` : "Add a release manually"}
              </p>
            </div>
          </button>
        </div>
      )}

      {/* Idle hint */}
      {searchMode === "idle" && (
        <p className="text-xsmall text-muted-foreground font-normal px-1">
          Details looked up from MusicBrainz and Discogs
        </p>
      )}
    </div>
  )
}

// ─── SelectedReleaseCard ─────────────────────────────────────────────────────

function SelectedReleaseCard({
  release, musicians, additionalRoles, onChangeRelease,
}: {
  release: Release
  musicians: MusicianEntry[]
  additionalRoles: AdditionalRoles
  onChangeRelease: () => void
}) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="rounded-2xl border border-border overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3">
        <ReleaseRow release={release} />
        <Button variant="secondary" size="sm" onClick={onChangeRelease} className="shrink-0">
          Change
        </Button>
      </div>

      {/* Release fields — always visible */}
      <div className="border-t border-border" />
      <div className="px-8 py-6 flex flex-col gap-4">
        <p className="text-small font-medium">General info</p>
        <div className="grid grid-cols-2 gap-x-8 gap-y-4">
          <InfoField label="Main Artist"     value={release.mainArtists.join(", ")} />
          <InfoField label="Band Name"       value={release.band ?? "—"} />
          <InfoField label="Release title"   value={release.title} />
          <InfoField label="Label"           value={release.label ?? "—"} />
          <InfoField label="Catalog Number"  value={release.catalogNumber ?? "—"} />
          <InfoField label="Release Type"    value={TYPE_LABELS[release.type]} />
          <InfoField label="Recording date"  value={release.recordingDate ?? String(release.year)} />
          <InfoField label="Tracks"          value={String(release.tracks)} />
          <InfoField label="Country"         value={release.country ?? "—"} />
        </div>
      </div>

      {/* Expanded credits */}
      {expanded && (
        <>
          <div className="border-t border-border" />
          <div className="px-8 py-6 flex flex-col gap-6">
            <p className="text-small font-medium">Credits</p>
            {/* Musicians */}
            {musicians.length > 0 && (
              <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                {musicians.map(m => (
                  <InfoField key={m.id} label="Musician" value={m.name || "—"} />
                ))}
              </div>
            )}
            {/* Additional roles */}
            <div className="grid grid-cols-2 gap-x-8 gap-y-4">
              <InfoField label="Producer"              value={additionalRoles.producer.join(", ")  || "—"} />
              <InfoField label="Recording engineer"    value={additionalRoles.recording.join(", ") || "—"} />
              <InfoField label="Mixing engineer"       value={additionalRoles.mixing.join(", ")    || "—"} />
              <InfoField label="Mastering engineer"    value={additionalRoles.mastering.join(", ") || "—"} />
              <InfoField label="Cover art"             value={additionalRoles.coverArt.join(", ")  || "—"} />
            </div>
            {additionalRoles.linerNotes && (
              <InfoField label="Liner notes" value={additionalRoles.linerNotes} />
            )}
          </div>
        </>
      )}

      {/* Show more / less */}
      <div className="border-t border-border flex justify-center py-3">
        <Button variant="ghost" size="sm" onClick={() => setExpanded(v => !v)}>
          {expanded ? "Show less" : "Show more"}
        </Button>
      </div>
    </div>
  )
}

// ─── AddMusicianRow ──────────────────────────────────────────────────────────
//
// Sticky add-row at the bottom of the musicians list. Two side-by-side
// inputs + a trailing "+ Add" button. Both fields required before the
// button enables; Enter on either also commits. Resets to empty on
// commit and refocuses the name field so the user can rattle through
// multiple musicians without grabbing the mouse.

function AddMusicianRow({ onAdd }: { onAdd: (name: string, instrument: string) => void }) {
  const [name,       setName]       = useState("")
  const [instrument, setInstrument] = useState("")
  const nameRef = useRef<HTMLInputElement>(null)
  const ready   = name.trim().length > 0 && instrument.trim().length > 0

  const commit = () => {
    if (!ready) return
    onAdd(name.trim(), instrument.trim())
    setName(""); setInstrument("")
    nameRef.current?.focus()
  }
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") { e.preventDefault(); commit() }
  }

  return (
    <div className="flex items-center gap-2">
      <Input
        ref={nameRef}
        value={name}
        onChange={e => setName(e.target.value)}
        onKeyDown={onKey}
        placeholder="Name"
      />
      <Input
        value={instrument}
        onChange={e => setInstrument(e.target.value)}
        onKeyDown={onKey}
        placeholder="Instrument"
      />
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={commit}
        disabled={!ready}
      >
        <Plus className="size-3.5" />
        Add
      </Button>
    </div>
  )
}

// ─── CreditsSection ───────────────────────────────────────────────────────────

function CreditsSection({
  musicians, onAddMusician, onRemoveMusician,
  additionalRoles, onAdditionalRolesChange,
}: {
  musicians: MusicianEntry[]
  onAddMusician: (name: string, instrument: string) => void
  onRemoveMusician: (id: string) => void
  additionalRoles: AdditionalRoles
  onAdditionalRolesChange: (r: AdditionalRoles) => void
}) {
  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-small font-medium">Credits</h2>

      {/* Musicians — simple list of name + instrument rows. Committed
           rows render as compact, muted pills so they read as "saved";
           the bottom add-row stays a regular input pair. Enter on
           either input (or clicking + Add) commits the pair when both
           are filled. No chip / commit gymnastics — this is just a
           table of musicians. */}
      <div className="flex flex-col gap-2">
        {/* Captions the whole musicians table — several rows of controls, so
            there is nothing for one `htmlFor` to point at. */}
        <p className="text-small leading-none font-normal text-foreground">Musicians</p>

        {/* Committed musicians — flat rows. Read as "in the system". */}
        {musicians.map(m => (
          <div key={m.id} className="flex items-center gap-2">
            <div className="flex-1 min-w-0 h-10 px-4 flex items-center text-small text-foreground truncate">
              {m.name}
            </div>
            <div className="flex-1 min-w-0 h-10 px-4 flex items-center text-small text-muted-foreground truncate">
              {m.instrument}
            </div>
            <button
              type="button"
              onClick={() => onRemoveMusician(m.id)}
              aria-label={`Remove ${m.name}`}
              className="size-8 shrink-0 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}

        {/* Add row — always present, single source of input. */}
        <AddMusicianRow onAdd={(name, instrument) => onAddMusician(name, instrument)} />
      </div>

      {/* Additional credits — each role accepts multiple names via the
           same chip pattern as Main Artists. Producer might be two
           people; recording could be split across studios. */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-small font-medium">Additional credits</h2>
          <p className="text-2xsmall text-muted-foreground">
            Everyone else involved in the record. Separate names with a comma, then press <span className="font-medium text-foreground">Enter</span> to add them.
          </p>
        </div>
        {(["producer", "recording", "mixing", "mastering", "coverArt"] as const).map(key => {
          const label = key === "coverArt" ? "Cover art" : key[0].toUpperCase() + key.slice(1)
          return (
            <div key={key} className="flex flex-col gap-1.5">
              <Label htmlFor={`credit-${key}`}>{label}</Label>
              {additionalRoles[key].length > 0 && (
                <ChipGroup className="mb-1">
                  {additionalRoles[key].map((name, i) => (
                    <ChipDismiss
                      key={`${name}-${i}`}
                      onDismiss={() => onAdditionalRolesChange({
                        ...additionalRoles,
                        [key]: additionalRoles[key].filter((_, j) => j !== i),
                      })}
                    >
                      {name}
                    </ChipDismiss>
                  ))}
                </ChipGroup>
              )}
              <ChipInput
                id={`credit-${key}`}
                placeholder={`Add ${label.toLowerCase()}…`}
                onCommit={(values) => onAdditionalRolesChange({
                  ...additionalRoles,
                  [key]: [...additionalRoles[key], ...values],
                })}
              />
            </div>
          )
        })}
        <FormItem>
        <FormLabel>Liner notes</FormLabel>
        <FormControl><Textarea
            value={additionalRoles.linerNotes}
            onChange={e => onAdditionalRolesChange({ ...additionalRoles, linerNotes: e.target.value })}
            placeholder="Liner notes text…"
            className="resize-none min-h-[80px] text-small font-normal"
          /></FormControl>
      </FormItem>
      </div>
    </div>
  )
}

// ─── NewReleaseForm ───────────────────────────────────────────────────────────

function NewReleaseForm({ form, onChange, entityName }: { form: ReleaseForm; onChange: (f: ReleaseForm) => void; entityName: string }) {
  return (
    <div className="flex flex-col gap-4">
      {/* 1. Main Artist(s) — chip pattern (matches vinyl-create-listing
           and Settings → Personal info). First chip is the uploading
           entity, locked. Additional artists render as dismissable
           chips; the single Input below accepts a name on Enter. */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="main-artists">Main Artist(s)</Label>
        <ChipGroup className="mb-1">
          <span className="inline-flex items-center rounded-full border border-border bg-muted px-3 h-8 text-2xsmall font-normal pb-px">
            {entityName}
          </span>
          {form.mainArtists.filter(a => a.trim()).map((a, i) => (
            <ChipDismiss
              key={`${a}-${i}`}
              onDismiss={() => onChange({
                ...form,
                mainArtists: form.mainArtists.filter((_, j) => {
                  // Find the i-th non-empty entry and drop it
                  const idxs = form.mainArtists
                    .map((v, k) => v.trim() ? k : -1)
                    .filter(k => k !== -1)
                  return j !== idxs[i]
                }),
              })}
            >
              {a}
            </ChipDismiss>
          ))}
        </ChipGroup>
        <ChipInput
          id="main-artists"
          placeholder="Add a collaborator…"
          onCommit={(values) => onChange({ ...form, mainArtists: [...form.mainArtists, ...values] })}
        />
        <p className="text-2xsmall text-muted-foreground">
          You're the primary artist. Separate collaborators with a comma, then press <span className="font-medium text-foreground">Enter</span> to add them.
        </p>
      </div>

      {/* 2. Release title — free-form, no validation */}
      <FormItem>
        <FormLabel>Release title</FormLabel>
        <FormControl><Input
          autoFocus
          value={form.title}
          onChange={e => onChange({ ...form, title: e.target.value })}
          placeholder="Title"
        /></FormControl>
      </FormItem>

      {/* 3. Band name — free-form */}
      <FormItem>
        <FormLabel>Band name</FormLabel>
        <FormControl><Input
          value={form.band}
          onChange={e => onChange({ ...form, band: e.target.value })}
          placeholder="Band / ensemble"
        /></FormControl>
      </FormItem>

      {/* 4. Label — free-form */}
      <FormItem>
        <FormLabel>Label</FormLabel>
        <FormControl><Input
          value={form.label}
          onChange={e => onChange({ ...form, label: e.target.value })}
          placeholder="Record label"
        /></FormControl>
      </FormItem>

      {/* 5. Catalog number — per artist/label, no expected format */}
      <FormItem>
        <FormLabel>Catalog number</FormLabel>
        <FormControl><Input
          value={form.catalogNumber}
          onChange={e => onChange({ ...form, catalogNumber: e.target.value })}
          placeholder="e.g. ABC-123"
        /></FormControl>
      </FormItem>

      {/* 6. Release type */}
      <FormItem>
        <FormLabel>Release type</FormLabel>
        <Select value={form.type} onValueChange={v => onChange({ ...form, type: v as ContentType })}>
          {/* The trigger, not the root: `Select` renders no DOM of its own. */}
          <FormControl><SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger></FormControl>
          <SelectContent>
            <SelectItem value="album">Album</SelectItem>
            <SelectItem value="single">Single</SelectItem>
            <SelectItem value="ep">EP</SelectItem>
          </SelectContent>
        </Select>
      </FormItem>

      {/* 7. Recording year */}
      <FormItem>
        <FormLabel>Recording year</FormLabel>
        <FormControl><Input
          value={form.recordingDate}
          onChange={e => onChange({ ...form, recordingDate: e.target.value })}
          placeholder="1973"
        /></FormControl>
      </FormItem>

      {/* 8. Tracks */}
      <FormItem>
        <FormLabel>Number of tracks</FormLabel>
        <FormControl><Input
          value={form.tracks}
          onChange={e => onChange({ ...form, tracks: e.target.value })}
          placeholder="12"
        /></FormControl>
      </FormItem>

      {/* 9. Country */}
      <FormItem>
        <FormLabel>Country</FormLabel>
        <FormControl><Input
          value={form.country}
          onChange={e => onChange({ ...form, country: e.target.value })}
          placeholder="e.g. US"
        /></FormControl>
      </FormItem>
    </div>
  )
}

// ─── StepRelease ──────────────────────────────────────────────────────────────

function StepRelease({
  entityId, onEntityChange,
  searchQuery, onSearchChange, searchMode, searchResults,
  selectedRelease, isCreatingNew, newForm, onNewFormChange,
  musicians, onAddMusician, onRemoveMusician,
  additionalRoles, onAdditionalRolesChange,
  onSelectRelease, onCreateNew, onChangeRelease,
}: {
  entityId: string; onEntityChange: (id: string) => void
  searchQuery: string; onSearchChange: (q: string) => void
  searchMode: SearchMode; searchResults: Release[]
  selectedRelease: Release | null; isCreatingNew: boolean; newForm: ReleaseForm
  onSelectRelease: (r: Release) => void; onCreateNew: () => void
  onChangeRelease: () => void; onNewFormChange: (f: ReleaseForm) => void
  musicians: MusicianEntry[]
  onAddMusician: (name: string, instrument: string) => void
  onRemoveMusician: (id: string) => void
  additionalRoles: AdditionalRoles
  onAdditionalRolesChange: (r: AdditionalRoles) => void
}) {
  // Visual mode within step 1
  type StepMode = "input" | "results" | "details" | "create"
  const [stepMode, setStepMode] = useState<StepMode>("input")
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [focusedIndex, setFocusedIndex] = useState(-1)
  const [confirmed, setConfirmed] = useState(false)
  const [collecting, setCollecting] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const hasTitle = searchQuery.trim().length > 0
  const suggestions = searchResults.slice(0, 5)

  // Reset to input if query cleared
  useEffect(() => {
    if (!searchQuery) { setStepMode("input"); setShowSuggestions(false) }
  }, [searchQuery])

  // Reset confirmed whenever query changes
  useEffect(() => { setConfirmed(false) }, [searchQuery])

  // Sync back when parent resets (e.g. onChangeRelease)
  useEffect(() => {
    if (!selectedRelease && !isCreatingNew) setStepMode("input")
  }, [selectedRelease, isCreatingNew])

  const [entityInputValue, setEntityInputValue] = useState(
    ENTITIES.find(e => e.id === entityId)?.name ?? ""
  )
  useEffect(() => {
    setEntityInputValue(ENTITIES.find(e => e.id === entityId)?.name ?? "")
  }, [entityId])

  function selectRelease(r: Release) {
    onSelectRelease(r)
    setStepMode("details")
    setShowSuggestions(false)
  }

  function goCreate() {
    onCreateNew()
    setStepMode("create")
    setShowSuggestions(false)
  }

  function goResults() {
    setStepMode("results")
    setShowSuggestions(false)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") { setShowSuggestions(false); setFocusedIndex(-1); return }
    if (e.key === "ArrowDown") { e.preventDefault(); setFocusedIndex(i => Math.min(i + 1, suggestions.length - 1)); return }
    if (e.key === "ArrowUp")   { e.preventDefault(); setFocusedIndex(i => Math.max(i - 1, 0)); return }
    if (e.key === "Enter" && hasTitle) {
      e.preventDefault()
      if (focusedIndex >= 0 && suggestions[focusedIndex]) {
        selectRelease(suggestions[focusedIndex])
      } else {
        setShowSuggestions(false)
        setFocusedIndex(-1)
        setCollecting(true)
        setTimeout(() => { setCollecting(false); goResults() }, 1200)
      }
    }
  }

  const EntityCombobox = (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="upload-as">Upload as</Label>
      <Combobox
        id="upload-as"
        value={entityId}
        onValueChange={(v) => {
          if (v) { onEntityChange(v as string); setEntityInputValue(ENTITIES.find(e => e.id === v)?.name ?? "") }
        }}
        inputValue={entityInputValue}
        onInputValueChange={(v) => {
          const entity = ENTITIES.find(e => e.id === v)
          setEntityInputValue(entity ? entity.name : v)
        }}
      >
        <ComboboxTrigger placeholder="Search artist or label…" showSearchIcon={false} />
        <ComboboxContent>
          <ComboboxGroup>
            <ComboboxGroupLabel>Upload as artist</ComboboxGroupLabel>
            {ENTITIES.filter(e => e.type === "artist").map(entity => (
              <ComboboxItem key={entity.id} value={entity.id} hideIndicator className="py-2.5 gap-3">
                <div className="size-11 rounded-full bg-secondary flex items-center justify-center shrink-0 font-medium text-secondary-foreground text-xsmall shadow-sm select-none">{entity.initials}</div>
                {entity.name}
              </ComboboxItem>
            ))}
          </ComboboxGroup>
          <ComboboxSeparator />
          <ComboboxGroup>
            <ComboboxGroupLabel>Upload as label</ComboboxGroupLabel>
            {ENTITIES.filter(e => e.type === "label").map(entity => (
              <ComboboxItem key={entity.id} value={entity.id} hideIndicator className="py-2.5 gap-3">
                <div className="size-11 rounded-full bg-secondary flex items-center justify-center shrink-0 font-medium text-secondary-foreground text-xsmall shadow-sm select-none">{entity.initials}</div>
                {entity.name}
              </ComboboxItem>
            ))}
          </ComboboxGroup>
        </ComboboxContent>
      </Combobox>
    </div>
  )

  // ── input mode ──────────────────────────────────────────────────────────────
  if (stepMode === "input") return (
    <div className="overflow-y-auto flex-1 px-16 pt-6 pb-8">
    <div className="flex flex-col gap-6 w-full">
      <div>
        <h1 className="text-xlarge font-medium">Release Info</h1>
        <p className="text-small text-muted-foreground font-normal mt-1">Details looked up from MusicBrainz and Discogs</p>
      </div>
      {EntityCombobox}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="release-title-search">Release title</Label>
        <div className="relative">
          <div className="flex items-center gap-2 h-12 px-4 rounded-full border border-border bg-background focus-within:border-ring focus-ring-within transition-colors">
            <Search className="size-4 text-muted-foreground shrink-0" />
            <input
              id="release-title-search"
              ref={inputRef}
              value={searchQuery}
              onChange={e => { onSearchChange(e.target.value); setShowSuggestions(true); setFocusedIndex(-1) }}
              onFocus={() => { if (hasTitle) setShowSuggestions(true) }}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              onKeyDown={handleKeyDown}
              placeholder="Enter your title"
              className="flex-1 bg-transparent text-small font-normal outline-none text-foreground placeholder:text-muted-foreground"
            />
            {searchMode === "searching" && <Loader2 className="size-4 text-muted-foreground animate-spin shrink-0" />}
            {searchQuery && <button onClick={() => { onSearchChange(""); setShowSuggestions(false) }} className="state-fade text-muted-foreground hover:text-foreground"><X className="size-4" /></button>}
          </div>
          {/* Suggestion dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-popover rounded-xl border border-border shadow-md overflow-hidden p-1">
              {suggestions.map((r, i) => (
                <button
                  key={r.id}
                  onMouseDown={() => selectRelease(r)}
                  className={cn("group relative flex items-center gap-3 w-full px-2.5 py-3 rounded-lg text-left transition-colors overflow-hidden", focusedIndex === i ? "bg-accent" : "hover:bg-accent")}
                >
                  <ReleaseRow release={r} />
                  <div className={cn("pointer-events-none absolute right-0 top-0 h-full w-28 bg-gradient-to-l to-transparent transition-colors", focusedIndex === i ? "from-accent" : "from-popover group-hover:from-accent")} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-3 pt-2">
        <Button size="lg" className="w-full" disabled={!hasTitle || collecting} onClick={() => {
          setCollecting(true)
          setTimeout(() => { setCollecting(false); goResults() }, 1200)
        }}>
          {collecting ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
          Collect release details
        </Button>
        <Button size="lg" className="w-full" variant="secondary" disabled={!hasTitle} onClick={goCreate}>
          <Plus className="size-4" /> Create new release
        </Button>
      </div>
    </div>
    </div>
  )

  // ── results mode ────────────────────────────────────────────────────────────
  if (stepMode === "results") return (
    <div className="relative flex-1 overflow-hidden">
      {/* Scrollable list */}
      <div className="overflow-y-auto h-full px-8 pt-6 pb-32">
        <div className="flex flex-col gap-6 w-full">
          <div>
            <h1 className="text-xlarge font-medium">Release Info</h1>
            <p className="text-small text-muted-foreground font-normal mt-1">Details looked up from MusicBrainz and Discogs</p>
          </div>
          {EntityCombobox}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="release-title-search-2">Release title</Label>
            <div className="flex items-center gap-2 h-12 px-4 rounded-full border border-border bg-background focus-within:border-ring focus-ring-within transition-colors">
              <Search className="size-4 text-muted-foreground shrink-0" />
              <input
              id="release-title-search-2"
                value={searchQuery}
                onChange={e => { onSearchChange(e.target.value); if (!e.target.value) setStepMode("input") }}
                placeholder="Enter your title"
                className="flex-1 bg-transparent text-small font-normal outline-none text-foreground placeholder:text-muted-foreground"
              />
              {searchMode === "searching" && <Loader2 className="size-4 text-muted-foreground animate-spin shrink-0" />}
              {searchQuery && <button onClick={() => { onSearchChange(""); setStepMode("input") }} className="state-fade text-muted-foreground hover:text-foreground"><X className="size-4" /></button>}
            </div>
          </div>
          <div className="flex flex-col">
            <p className="px-1 pb-2 text-xsmall text-muted-foreground font-normal">Results for "{searchQuery}"</p>
            {searchMode === "searching" && (
              <div className="flex items-center gap-2 px-2.5 py-3 text-xsmall text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" /> Searching…
              </div>
            )}
            {searchMode === "results" && searchResults.map(r => (
              <button
                key={r.id}
                onClick={() => selectRelease(r)}
                className="group relative flex items-center gap-3 w-full px-2.5 py-3 rounded-lg text-left hover:bg-accent transition-colors overflow-hidden"
              >
                <ReleaseRow release={r} />
                <div className="pointer-events-none absolute right-0 top-0 h-full w-28 bg-gradient-to-l from-background group-hover:from-accent to-transparent transition-colors" />
              </button>
            ))}
            {searchMode === "not-found" && (
              <div className="flex flex-col gap-3 pt-1">
                <p className="px-2.5 text-xsmall text-muted-foreground font-normal">No releases found for "{searchQuery}"</p>
                <Button size="lg" className="w-full" onClick={goCreate}>
                  <Plus className="size-4" /> Create new release
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
      {/* Glass footer — only when results exist */}
      {searchMode === "results" && (
        <div className="absolute bottom-0 inset-x-0 px-16 pt-8 pb-6 bg-gradient-to-t from-background via-background/90 to-transparent">
          <Button size="lg" className="w-full" onClick={goCreate}>
            <Plus className="size-4" /> Create new release
          </Button>
        </div>
      )}
    </div>
  )

  // ── details mode ────────────────────────────────────────────────────────────
  if (stepMode === "details" && selectedRelease) return (
    <div className="overflow-y-auto flex-1 px-16 pt-6 pb-8">
    <div className="flex flex-col gap-6 w-full">
      <div>
        <h1 className="text-xlarge font-medium">Release Info</h1>
        <p className="text-small text-muted-foreground font-normal mt-1">Details looked up from MusicBrainz and Discogs</p>
      </div>
      <SelectedReleaseCard
        release={selectedRelease}
        musicians={musicians}
        additionalRoles={additionalRoles}
        onChangeRelease={() => { onChangeRelease(); setStepMode("input") }}
      />
    </div>
    </div>
  )

  // ── create mode ─────────────────────────────────────────────────────────────
  return (
    <div className="overflow-y-auto flex-1 px-16 pt-6 pb-8">
    <div className="flex flex-col gap-6 w-full">
      <div>
        <h1 className="text-xlarge font-medium">Release Info</h1>
        <p className="text-small text-muted-foreground font-normal mt-1">Fill in the details for your new release</p>
      </div>
      <div className="rounded-2xl border border-border overflow-hidden">
        <div className="flex items-center gap-2 px-8 py-4">
          <div className="size-12 rounded-xs bg-secondary shrink-0 flex items-center justify-center shadow-sm">
            <Music2 className="size-4 text-muted-foreground" />
          </div>
          <div className="flex flex-col gap-1 flex-1 min-w-0">
            <p className="text-small font-normal leading-none truncate">{newForm.title || "New release"}</p>
            <div className="flex items-center gap-1.5">
              <ContentTypeBadge type={newForm.type} />
              <span className="text-small text-muted-foreground font-normal truncate">
                {ENTITIES.find(e => e.id === entityId)?.name ?? ""}
              </span>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => { onChangeRelease(); setStepMode("input") }} className="shrink-0">
            Change
          </Button>
        </div>
      </div>
      <NewReleaseForm form={newForm} onChange={onNewFormChange} entityName={ENTITIES.find(e => e.id === entityId)?.name ?? ""} />
      <CreditsSection
        musicians={musicians} onAddMusician={onAddMusician} onRemoveMusician={onRemoveMusician}
        additionalRoles={additionalRoles} onAdditionalRolesChange={onAdditionalRolesChange}
      />
    </div>
    </div>
  )
}

// ─── StepMonetisation ─────────────────────────────────────────────────────────

function StepMonetisation({
  monetization, onMonetizationChange,
  listenPrice, onListenPriceChange,
  downloadPrice, onDownloadPriceChange,
  nameYourPrice, onNameYourPriceChange,
  nameYourPriceDownload, onNameYourPriceDownloadChange,
  releaseTitle, productIds, onProductIdsChange,
}: {
  monetization: MonetizationType; onMonetizationChange: (t: MonetizationType) => void
  listenPrice: string; onListenPriceChange: (v: string) => void
  downloadPrice: string; onDownloadPriceChange: (v: string) => void
  nameYourPrice: boolean; onNameYourPriceChange: (v: boolean) => void
  nameYourPriceDownload: boolean; onNameYourPriceDownloadChange: (v: boolean) => void
  releaseTitle: string; productIds: string[]; onProductIdsChange: (ids: string[]) => void
}) {
  const [currency, setCurrency] = useState("USD")
  return (
    <div className="overflow-y-auto flex-1 px-16 pt-6 pb-8">
    <div className="flex flex-col gap-6 w-full">
      <div>
        <h1 className="text-xlarge font-medium">Monetisation</h1>
        <p className="text-small text-muted-foreground font-normal mt-1">Choose how listeners access this release</p>
      </div>

      <RadioCardGroup
        value={monetization}
        onValueChange={v => onMonetizationChange(v as MonetizationType)}
      >
        <RadioCard
          value="streaming"
          selected={monetization === "streaming"}
          onSelect={() => onMonetizationChange("streaming")}
          icon={<RadioIcon />}
          title="For streaming"
          description="Anyone on Muza can listen · per-stream royalties distributed monthly"
        />
        <RadioCard
          value="purchase"
          selected={monetization === "purchase"}
          onSelect={() => onMonetizationChange("purchase")}
          icon={<ShoppingBag />}
          title="For purchase"
          description="Fans pay to unlock · you set your price"
        >
          <FormItem className="gap-4">
            {/* `items-end`: the label may be two lines here — "(optional)"
                 sits above "Price for files" — and centring a two-line
                 block against a one-line toggle lifts the toggle into the gap
                 between them. Aligned at the bottom, the toggle sits on the
                 same line as the words it qualifies. */}
            <div className="flex items-end justify-between gap-4">
              <Label htmlFor="price-listen">Price for listening</Label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <span className="text-xsmall text-muted-foreground font-normal">Let fans pay more if they want</span>
                <Switch
                  size="sm"
                  checked={nameYourPrice}
                  onCheckedChange={onNameYourPriceChange}
                />
              </label>
            </div>
            <InputSelect
              id="price-listen"
              value={listenPrice}
              onChange={e => onListenPriceChange((e.target as HTMLInputElement).value)}
              placeholder={nameYourPrice ? "0.00 (leave blank for free)" : "1.00"}
              selectValue={currency}
              onSelectChange={setCurrency}
              options={CURRENCY_OPTIONS}
            />
            <SellerShare price={listenPrice} currency={currency} />
          </FormItem>

          <FormItem className="gap-4">
            <div className="flex items-end justify-between gap-4">
              {/* "(optional)" sits ABOVE the label, not beside it. Inline, it
                   was a third column in a row that already holds a label and a
                   toggle — at a dialog's width the label broke to two lines and
                   the qualifier ended up wedged between the two halves of its
                   own phrase. Above, it is a quiet line that the label reads
                   out from under. */}
              <Label htmlFor="price-download" className="flex-col items-start gap-0.5">
                <span className="text-xsmall font-normal text-muted-foreground leading-none">(optional)</span>
                Price for files
              </Label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <span className="text-xsmall text-muted-foreground font-normal">Let fans pay more if they want</span>
                <Switch
                  size="sm"
                  checked={nameYourPriceDownload}
                  onCheckedChange={onNameYourPriceDownloadChange}
                />
              </label>
            </div>
            <InputSelect
              id="price-download"
              value={downloadPrice}
              onChange={e => onDownloadPriceChange((e.target as HTMLInputElement).value)}
              placeholder="Leave blank to skip"
              selectValue={currency}
              onSelectChange={setCurrency}
              options={CURRENCY_OPTIONS}
            />
            <SellerShare price={downloadPrice} currency={currency} />
          </FormItem>
        </RadioCard>
      </RadioCardGroup>

      {/* Here and not in a step of its own: it is the other way this release
          earns money, and most releases have no pressing to link. Skipping
          it costs nothing; the release editor's Products tab does the same
          later. */}
      <section aria-labelledby="upload-products" className="flex flex-col gap-4 pt-4">
        <div>
          <h2 id="upload-products" className="text-large font-medium">Link products (optional)</h2>
          <p className="text-small text-muted-foreground font-normal mt-1">
            Already selling this release on vinyl, CD or cassette? Link it, and listeners can buy it on the release page. You can also do this later.
          </p>
        </div>
        <ProductPicker releaseTitle={releaseTitle} selected={productIds} onChange={onProductIdsChange} />
      </section>

    </div>
    </div>
  )
}

// ─── StepTrackMatching ────────────────────────────────────────────────────────

type TCol = "track" | "file" | "composer" | "lyricist"
const TM_MIN: Record<TCol, number> = { track: 100, file: 140, composer: 100, lyricist: 100 }
const TM_INIT: Record<TCol, number> = { track: 180, file: 260, composer: 140, lyricist: 140 }

function StepTrackMatching({
  release, isNew, newForm, tracks, onTracksChange, files,
}: {
  release: Release | null; isNew: boolean; newForm: ReleaseForm
  tracks: TrackRow[]; onTracksChange: (t: TrackRow[]) => void; files: UploadFile[]
}) {
  const matched = tracks.filter(t => t.matchScore >= 60).length
  const [colW, setColW] = useState<Record<TCol, number>>(TM_INIT)
  const resizeRef = useRef<{ col: TCol; startX: number; startW: number } | null>(null)

  function startResize(col: TCol, e: React.MouseEvent) {
    e.preventDefault()
    resizeRef.current = { col, startX: e.clientX, startW: colW[col] }
    const onMove = (ev: MouseEvent) => {
      if (!resizeRef.current) return
      const { col, startX, startW } = resizeRef.current
      setColW(prev => ({ ...prev, [col]: Math.max(TM_MIN[col], startW + ev.clientX - startX) }))
    }
    const onUp = () => {
      resizeRef.current = null
      document.removeEventListener("mousemove", onMove)
      document.removeEventListener("mouseup", onUp)
    }
    document.addEventListener("mousemove", onMove)
    document.addEventListener("mouseup", onUp)
  }

  function ResizableTh({ col, label, align = "left" }: { col: TCol; label: string; align?: string }) {
    return (
      <th
        className={`text-${align} text-xsmall font-normal text-muted-foreground pb-1.5 pl-2 relative overflow-hidden select-none group/th`}
        style={{ width: colW[col] }}
      >
        {label}
        <div
          className="absolute right-0 top-0 h-full w-3 flex items-center justify-center cursor-col-resize z-10"
          onMouseDown={e => startResize(col, e)}
        >
          <div className="w-px h-3/4 rounded-full bg-border opacity-0 group-hover/th:opacity-100 transition-opacity" />
        </div>
      </th>
    )
  }
  const title   = isNew ? (newForm.title || "Untitled") : (release?.title ?? "")
  const type    = isNew ? newForm.type : (release?.type ?? "album")

  return (
    <div className="flex flex-col gap-6 w-full">

      <h1 className="text-xlarge font-medium">Track matching</h1>

      {/* Release summary — variant 3 */}
      <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-muted">
        <ReleaseRow release={{
          title,
          mainArtists: isNew ? newForm.mainArtists.filter(Boolean) : (release?.mainArtists ?? []),
          year: isNew ? new Date().getFullYear() : (release?.year ?? new Date().getFullYear()),
          type,
          coverUrl: release?.coverUrl,
        }} />
        <Badge className={cn(
          "border-transparent",
          matched === tracks.length ? BADGE_MINT
            : matched > 0          ? "bg-warning-surface text-warning-ink"
                                   : "bg-red-50 text-red-600"
        )}>
          {matched}/{tracks.length} Matches
        </Badge>
      </div>

      {/* Table */}
      <div className="flex flex-col overflow-x-auto">
        <table className="border-collapse" style={{ minWidth: 600, tableLayout: "fixed", width: "100%" }}>
          <colgroup>
            <col style={{ width: 28 }} />
            <col style={{ width: colW.track }} />
            <col style={{ width: colW.file }} />
            <col style={{ width: colW.composer }} />
            <col style={{ width: colW.lyricist }} />
            <col style={{ width: 56 }} />
            <col style={{ width: 80 }} />
            <col style={{ width: ACTION_W }} />
          </colgroup>
          <thead>
            <tr className="border-b border-border">
              <th className="text-left text-xsmall font-normal text-muted-foreground pb-1.5 pl-2">#</th>
              <ResizableTh col="track" label="Track" />
              <ResizableTh col="file" label="File" />
              <ResizableTh col="composer" label="Composer" />
              <ResizableTh col="lyricist" label="Lyricist" />
              <th className="text-right text-xsmall font-normal text-muted-foreground pb-1.5 pr-2">Time</th>
              <th className="text-center text-xsmall font-normal text-muted-foreground pb-1.5">Match</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {tracks.map((track, i) => (
              <tr
                key={track.id}
                className="hover:bg-muted cursor-default transition-colors rounded-lg"
                style={{ height: 64 }}
              >
                {/* # */}
                <td className="text-xsmall font-normal text-muted-foreground pl-2">{i + 1}</td>

                {/* Track name */}
                <td className="pl-2 pr-2">
                  <span className="text-xsmall font-normal truncate block">{track.trackName}</span>
                </td>

                {/* File */}
                <td className="pl-2 pr-2">
                  <div className="flex items-center gap-2">
                    {/* 24px is below every step of the ladder, so this one stays a
                         bespoke box — but it takes its press and focus from the
                         system instead of inventing a hover. */}
                    <button
                      type="button"
                      aria-label="Preview track"
                      className="press-ripple relative size-6 rounded-full bg-secondary flex items-center justify-center shrink-0 state-fade hover:bg-secondary-hover [--press-fill:var(--press-on-secondary)] outline-none focus-ring after:absolute after:-inset-1.5 after:content-['']"
                    >
                      <Play className="size-3 ml-0.5 text-foreground" />
                    </button>
                    <Select
                      value={track.assignedFile}
                      onValueChange={fileId => onTracksChange(tracks.map((t, j) => j === i ? { ...t, assignedFile: fileId, fileName: files.find(f => f.id === fileId)?.name ?? t.fileName } : t))}
                    >
                      <SelectTrigger className="min-w-0 flex-1">
                        <span className="truncate">
                          {files.find(f => f.id === track.assignedFile)?.name ?? "—"}
                        </span>
                      </SelectTrigger>
                      <SelectContent className="min-w-64 [--anchor-width:max-content]">
                        {files.map(f => (
                          <SelectItem key={f.id} value={f.id}>
                            {f.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </td>

                {/* Composer */}
                <td className="pl-2 pr-2">
                  {isNew ? (
                    <Input
                      value={track.composer}
                      onChange={e => onTracksChange(tracks.map((t, j) => j === i ? { ...t, composer: e.target.value } : t))}
                      placeholder="Composer"
                    />
                  ) : (
                    <span className="text-small font-normal text-muted-foreground truncate block">{track.composer}</span>
                  )}
                </td>

                {/* Lyricist */}
                <td className="pl-2 pr-2">
                  {isNew ? (
                    <Input
                      value={track.lyricist}
                      onChange={e => onTracksChange(tracks.map((t, j) => j === i ? { ...t, lyricist: e.target.value } : t))}
                      placeholder="Lyricist"
                    />
                  ) : (
                    <span className="text-small font-normal text-muted-foreground truncate block">{track.lyricist}</span>
                  )}
                </td>

                {/* Duration */}
                <td className="text-xsmall font-normal text-muted-foreground text-right pr-2">{track.duration}</td>

                {/* Match */}
                <td className="text-center"><MatchBadge score={track.matchScore} /></td>

                {/* Action */}
                <td className="text-center">
                  {isNew && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onTracksChange(tracks.filter((_, j) => j !== i))}
                      className="mx-auto"
                    >
                      <Trash2 />
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>


    </div>
  )
}

// ─── StepConfirmation ─────────────────────────────────────────────────────────

/*
 * The release page as listeners will get it: the album page's own MediaHeader
 * and song rows, with the price and the products chosen in step 2. It used to
 * be a hand-drawn copy, and had drifted: a smaller cover, two-line rows, no
 * Buy button and no linked products.
 *
 * `inert`, because nothing here exists yet: saving, sharing or buying a
 * release that is not published has nothing to act on. A screen reader gets
 * the same facts from the label.
 */
function StepConfirmation({
  release, isNew, newForm, tracks, price, productIds,
}: {
  release: Release | null; isNew: boolean; newForm: ReleaseForm; tracks: TrackRow[]
  /** The listening price; undefined when the release streams for free. */
  price?: string
  productIds: string[]
}) {
  const buyer   = useCart()
  const title   = isNew ? (newForm.title || "Untitled") : (release?.title ?? "Untitled")
  const artists = isNew ? newForm.mainArtists.filter(Boolean).join(", ") : (release?.mainArtists.join(", ") ?? "")
  const type    = isNew ? newForm.type : (release?.type ?? "album")
  const year    = isNew ? newForm.recordingDate : release?.year
  const linked   = MUSIC_PRODUCTS.filter(p => productIds.includes(p.id)).map(p => ({ ...p, kind: p.type }))
  const products = linked.filter(p => p.status === "public")
  // Listeners never see a private product. Said out loud, or a product just
  // linked would be missing here without a reason.
  const hidden   = linked.filter(p => p.status !== "public")
  const formats  = releaseFormats(products, buyer, () => {})
  const buyingPrice = price ? buyer.priceText(price) : undefined

  return (
    <div className="flex flex-col gap-8 w-full">
      <div className="flex flex-col gap-1">
        <h1 className="text-xlarge font-medium">Preview</h1>
        <p className="text-small text-muted-foreground">This is how listeners will see your release.</p>
        {hidden.length > 0 && (
          <p className="text-small text-muted-foreground">
            {hidden.length === 1
              ? `“${hidden[0].title}” is private, so it isn't shown.`
              : `${hidden.length} linked products are private, so they aren't shown.`}
          </p>
        )}
      </div>

      <div
        role="img"
        aria-label={[
          title, artists, TYPE_LABELS[type], year, `${tracks.length} tracks`,
          buyingPrice && `Buy ${buyingPrice}`,
          ...formats.map(f => `${f.label} ${f.price}`),
        ].filter(Boolean).join(", ")}
      >
        <div inert className="flex flex-col gap-10">
          <MediaHeader
            variant="album"
            // The mock's covers are 48px thumbnails; this one is drawn at 268.
            cover={release?.coverUrl?.replace("/48/48", "/600/600") ?? ""}
            title={title}
            owner={artists}
            format={TYPE_LABELS[type]}
            year={year}
            hasBuyingOption={!!buyingPrice}
            buyingPrice={buyingPrice}
            formats={formats}
          />
          <ul className="flex flex-col gap-2">
            {tracks.map((t, i) => (
              <li key={t.id}>
                <SongListItem trackNumber={i + 1} title={t.trackName} duration={t.duration} hideGoToAlbum />
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* The album page's product rail. The cards are inert, the rail is not:
          with many products it still has to scroll. */}
      {products.length > 0 && (
        <div className="@container">
          <CardRail title={`Buy on ${formatList(products)}`} showAllLabel={null}>
            {products.map(p => (
              <li key={p.id} inert className="self-stretch">
                <ProductCard
                  cover={p.image.replace("/80/80", "/600/600")}
                  title={p.title}
                  price={buyer.format(buyer.price(p.price))}
                  priceLabel={p.priceMode === "min" ? "or more" : ""}
                  badge={p.kind}
                />
              </li>
            ))}
          </CardRail>
        </div>
      )}
    </div>
  )
}

// ─── FilePanel ────────────────────────────────────────────────────────────────

function FileRow({ file, onRemove }: { file: UploadFile; onRemove: () => void }) {
  return (
    <div className="flex items-center gap-3 py-2 px-1 group">
      <FileAudio className="size-4 text-muted-foreground shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-xsmall font-normal truncate">{file.name}</p>
        {!file.done && (
          <div className="mt-1 h-1 bg-secondary rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-[width] duration-300" style={{ width: `${file.progress}%` }} />
          </div>
        )}
      </div>
      <span className="text-xsmall text-muted-foreground font-normal shrink-0">{file.size}</span>
      {file.done
        ? <Check className="size-4 text-success shrink-0" />
        : <Loader2 className="size-4 text-muted-foreground animate-spin shrink-0" />
      }
      <button
        onClick={onRemove}
        className="size-6 flex items-center justify-center rounded-full hover:bg-muted text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <X className="size-3" />
      </button>
    </div>
  )
}

function FilePanel({
  files, onFilesChange, isDragging, onDragChange,
}: {
  files: UploadFile[]; onFilesChange: (f: UploadFile[]) => void
  isDragging: boolean; onDragChange: (v: boolean) => void
}) {
  const coverRef = useRef<HTMLInputElement>(null)
  const fileRef  = useRef<HTMLInputElement>(null)

  function addFiles(fileList: FileList) {
    const newFiles = Array.from(fileList).map((f, i) => ({
      id: `rp-${i}-${Date.now()}`,
      name: f.name,
      size: `${(f.size / 1024 / 1024).toFixed(1)} MB`,
      progress: 0,
      done: false,
    }))
    onFilesChange([...files, ...newFiles])
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Cover art — 120px */}
      <section className="flex flex-col items-center gap-2">
        <div
          onClick={() => coverRef.current?.click()}
          className="size-[120px] rounded-xl border border-dashed border-border bg-muted/30 flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:bg-muted/50 transition-colors"
        >
          <ImagePlus className="size-5 text-muted-foreground" />
        </div>
        <p className="text-xsmall text-muted-foreground font-normal text-center">
          Click to upload cover art<br />
          <span className="opacity-60">JPG · PNG · min. 1400×1400 px</span>
        </p>
        <input ref={coverRef} type="file" accept="image/*" className="hidden" />
      </section>

      {/* Audio files */}
      <section className="flex flex-col gap-2">
        <p className="text-xsmall font-medium">Audio files</p>

        {files.length === 0 ? (
          <div
            onDragOver={e => { e.preventDefault(); onDragChange(true) }}
            onDragLeave={() => onDragChange(false)}
            onDrop={e => { e.preventDefault(); onDragChange(false); addFiles(e.dataTransfer.files) }}
            onClick={() => fileRef.current?.click()}
            className={cn(
              "rounded-xl border border-dashed p-6 flex flex-col items-center gap-2 cursor-pointer transition-colors",
              isDragging ? "border-primary bg-primary/5" : "border-border bg-muted/30 hover:bg-muted/50"
            )}
          >
            <CloudUpload className="size-5 text-muted-foreground" />
            <p className="text-xsmall font-normal text-center text-muted-foreground">
              Drag audio files here<br />
              or <span className="text-primary-text underline underline-offset-2">browse files</span>
            </p>
            <p className="text-2xsmall text-muted-foreground font-normal opacity-60">WAV · FLAC · AIFF · up to 2 GB</p>
          </div>
        ) : (
          <div className="flex flex-col">
            {files.map(f => (
              <FileRow key={f.id} file={f} onRemove={() => onFilesChange(files.filter(x => x.id !== f.id))} />
            ))}
            <button
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-1.5 text-xsmall text-muted-foreground font-normal hover:text-foreground mt-2 px-1 transition-colors"
            >
              <Plus className="size-3.5" />Add more files
            </button>
          </div>
        )}

        <input
          ref={fileRef} type="file" multiple accept=".wav,.flac,.aiff,.mp3" className="hidden"
          onChange={e => e.target.files && addFiles(e.target.files)}
        />
      </section>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function UploadMusicDialog({
  onClose, onMinimize, onProgressChange,
}: {
  onClose: () => void; onMinimize: () => void; onProgressChange?: (pct: number) => void
}) {
  const { add } = useToast()
  const [step, setStep] = useState<Step>(1)
  const [published, setPublished] = useState(false)
  const leftPanelRef = useRef<HTMLDivElement>(null)

  // Step 1 state
  const [entityId,        setEntityId]        = useState(ENTITIES[0].id)
  const [searchQuery,     setSearchQuery]     = useState("")
  const [searchMode,      setSearchMode]      = useState<SearchMode>("idle")
  const [searchResults,   setSearchResults]   = useState<Release[]>([])
  const [selectedRelease, setSelectedRelease] = useState<Release | null>(null)
  const [isCreatingNew,   setIsCreatingNew]   = useState(false)
  const [newForm, setNewForm] = useState<ReleaseForm>({
    title: "", mainArtists: [], band: "", label: "",
    catalogNumber: "", type: "album", recordingDate: "", tracks: "", country: ""
  })

  // Credits state
  const [musicians, setMusicians] = useState<MusicianEntry[]>([])
  const [additionalRoles, setAdditionalRoles] = useState<AdditionalRoles>({
    producer: [], recording: [], mixing: [], mastering: [], coverArt: [], linerNotes: "",
  })

  // Step 2 state
  const [monetization,  setMonetization]  = useState<MonetizationType>("streaming")
  const [listenPrice,   setListenPrice]   = useState("1.00")
  const [downloadPrice, setDownloadPrice] = useState("")
  const [nameYourPrice,         setNameYourPrice]         = useState(false)
  const [nameYourPriceDownload, setNameYourPriceDownload] = useState(false)

  // Shop products to link; saved on Publish, so a cancelled upload links nothing.
  const [productIds, setProductIds] = useState<string[]>([])

  // File panel
  const [files,      setFiles]      = useState<UploadFile[]>([])
  const [isDragging, setIsDragging] = useState(false)

  // Step 3
  const [tracks, setTracks] = useState<TrackRow[]>(MOCK_TRACKS)

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Live search (debounced)
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    if (searchQuery.length < 2) { setSearchMode("idle"); setSearchResults([]); return }
    setSearchMode("searching")
    timerRef.current = setTimeout(() => {
      const q    = searchQuery.toLowerCase()
      const hits = MOCK_RELEASES.filter(r =>
        r.title.toLowerCase().includes(q) ||
        r.mainArtists.some(a => a.toLowerCase().includes(q))
      )
      setSearchResults(hits)
      setSearchMode(hits.length > 0 ? "results" : "not-found")
    }, 320)
    return () => { if (timerRef.current) clearTimeout(timerRef.current) }
  }, [searchQuery]) // eslint-disable-line

  // Upload progress simulation
  useEffect(() => {
    if (!files.some(f => !f.done)) return
    const iv = setInterval(() => {
      setFiles(prev => prev.map(f =>
        f.done ? f : { ...f, progress: Math.min(f.progress + 4, 100), done: f.progress >= 96 }
      ))
    }, 180)
    return () => clearInterval(iv)
  }, [files])

  // Report overall progress to parent
  useEffect(() => {
    if (!onProgressChange || files.length === 0) return
    const avg = files.reduce((sum, f) => sum + f.progress, 0) / files.length
    onProgressChange(Math.round(avg))
  }, [files, onProgressChange])

  const showDetails  = selectedRelease !== null || isCreatingNew
  const isFullWidth  = step === 3 || step === 4
  const canContinue  = true

  function handleNext() {
    if (step === 1 && files.length === 0) setFiles(MOCK_FILES)
    if (step < 4) setStep(s => (s + 1) as Step)
    else {
      const link = { id: `upload-${Date.now()}`, title: publishedTitle }
      saveReleaseLinks(Object.fromEntries(productIds.map(id => [id, link])))
      setPublished(true)
    }
  }

  function handleBack() {
    if (step > 1) setStep(s => (s - 1) as Step)
  }

  function handleSelectRelease(r: Release) {
    setSelectedRelease(r)
    setIsCreatingNew(false)
  }

  function handleCreateNew() {
    setIsCreatingNew(true)
    setSelectedRelease(null)
    setNewForm(f => ({ ...f, title: searchQuery.trim() }))
  }

  function handleChangeRelease() {
    setSelectedRelease(null)
    setIsCreatingNew(false)
  }

  // scroll left panel to top whenever the release selection state changes
  useEffect(() => {
    leftPanelRef.current?.scrollTo({ top: 0, behavior: "instant" })
  }, [isCreatingNew, selectedRelease])

  function addMusician(name: string, instrument: string) {
    const id = `m-${Date.now()}`
    setMusicians(prev => [...prev, { id, name, instrument, matched: false }])
    setTimeout(() => {
      setMusicians(prev => prev.map(m => m.id === id ? { ...m, matched: true } : m))
    }, 1000)
  }

  function removeMusician(id: string) {
    setMusicians(prev => prev.filter(m => m.id !== id))
  }

  const publishedTitle   = isCreatingNew ? (newForm.title || "Untitled") : (selectedRelease?.title ?? "Your release")
  const publishedArtist  = isCreatingNew ? newForm.mainArtists.filter(Boolean).join(", ") : (selectedRelease?.mainArtists.join(", ") ?? "")
  const publishedCover   = selectedRelease?.coverUrl

  return (
    <div className="relative flex flex-col h-full bg-background">
      <WizardHeader onMinimize={onMinimize} onCancel={onClose} />
      <WizardSteps step={step} onStepSelect={(n) => setStep(n as Step)} />

      {/* Body */}
      <div className="flex flex-1 min-h-0">
        {isFullWidth ? (
          /* Steps 3 & 4: full width, centered */
          <div className="flex-1 overflow-y-auto px-16 pt-6 pb-10">
              {step === 3 && (
                <StepTrackMatching
                  release={selectedRelease} isNew={isCreatingNew} newForm={newForm}
                  tracks={tracks} onTracksChange={setTracks} files={files}
                />
              )}
              {step === 4 && (
                <StepConfirmation
                  release={selectedRelease} isNew={isCreatingNew} newForm={newForm}
                  tracks={tracks} productIds={productIds}
                  price={monetization === "purchase" ? listenPrice : undefined}
                />
              )}
          </div>
        ) : (
          /* Steps 1 & 2: 50/50 split */
          <>
            <div ref={leftPanelRef} className="w-1/2 shrink-0 flex flex-col overflow-hidden">
              {step === 1 && (
                <StepRelease
                  entityId={entityId} onEntityChange={setEntityId}
                  searchQuery={searchQuery} onSearchChange={setSearchQuery}
                  searchMode={searchMode} searchResults={searchResults}
                  selectedRelease={selectedRelease} isCreatingNew={isCreatingNew} newForm={newForm}
                  onSelectRelease={handleSelectRelease} onCreateNew={handleCreateNew}
                  onChangeRelease={handleChangeRelease} onNewFormChange={setNewForm}
                  musicians={musicians} onAddMusician={addMusician} onRemoveMusician={removeMusician}
                  additionalRoles={additionalRoles} onAdditionalRolesChange={setAdditionalRoles}
                />
              )}
              {step === 2 && (
                <StepMonetisation
                  monetization={monetization} onMonetizationChange={setMonetization}
                  listenPrice={listenPrice} onListenPriceChange={setListenPrice}
                  downloadPrice={downloadPrice} onDownloadPriceChange={setDownloadPrice}
                  nameYourPrice={nameYourPrice} onNameYourPriceChange={setNameYourPrice}
                  nameYourPriceDownload={nameYourPriceDownload} onNameYourPriceDownloadChange={setNameYourPriceDownload}
                  releaseTitle={publishedTitle} productIds={productIds} onProductIdsChange={setProductIds}
                />
              )}
            </div>

            {/* Right: file panel */}
            <div className="w-1/2 shrink-0 border-l border-border px-16 pt-6 pb-8 overflow-y-auto">
              <FilePanel
                files={files} onFilesChange={setFiles}
                isDragging={isDragging} onDragChange={setIsDragging}
              />
            </div>
          </>
        )}
      </div>

      <WizardFooter
        step={step}
        onBack={handleBack}
        onCancel={onClose}
        onContinue={handleNext}
        canContinue={canContinue}
        isLastStep={step === 4}
      />

      {/* ── Published success modal ───────────────────────────────────── */}
      {published && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center backdrop-blur-md bg-background/60">
          <div className="flex flex-col items-center gap-6 text-center bg-background border border-border rounded-2xl shadow-xl px-page py-10 max-w-sm w-full mx-6">
            <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center">
              <CheckCircle2 className="size-8 text-primary-text" />
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="text-xlarge font-semibold">Your release is live.</h2>
              <p className="text-small text-muted-foreground font-normal">
                {publishedTitle}{publishedArtist ? ` by ${publishedArtist}` : ""} is now public on muza.
                {productIds.length > 0 && ` ${productIds.length} ${productIds.length === 1 ? "product is" : "products are"} linked to it.`}
              </p>
            </div>
            <Button size="lg" className="w-full" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
