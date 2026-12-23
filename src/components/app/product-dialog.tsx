"use client"

/*
 * ProductDialog — the buyer's view of one product, opened from a
 * `ProductCard` on the artist page. Figma: MUSA Layouts & Flows › Product
 * Modal (7510:237525 fixed price, 7531:244071 apparel at a chosen price,
 * 7510:239020 record linked to a song, 7531:245070 record at a fixed price).
 *
 * A dialog rather than a page, as designed: buying merch is a short detour
 * from the artist, and closing it returns to the same place in the grid.
 * Below `sm` the Dialog is a bottom sheet (see dialog.md), so on a phone this
 * is a sheet you pull down to leave.
 *
 * Built only from the system's parts: Dialog, Avatar, Badge,
 * Input, Chip, Button. The four Figma frames are one layout with
 * rows switched on by the product (see `shop-product.ts`), not four screens.
 * The order never changes: title, price, what to choose, songs, description,
 * facts, buttons.
 */

import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, ShoppingCart } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button, ButtonRow } from "@/components/ui/button"
import { Chip } from "@/components/ui/chip"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Waveform } from "@/components/ui/waveform"
import { PauseFilledAlt, PlayFilledAlt } from "@/components/ui/transport-icons"
import { useToast } from "@/components/ui/toast"
import { CartDrawer } from "@/components/app/cart-drawer"
import { ColorDot } from "@/components/app/color-dot"
import { ProductFacts } from "@/components/app/product-facts"
import { ProductTypeBadge } from "@/components/app/product-type-badge"
import { useCart } from "@/lib/cart"
import { usePlayer } from "@/lib/player"
import { slugify, useMediaNav } from "@/lib/media-nav"
import { hasArtistProfile } from "@/lib/artist-catalog"
import { getAlbumDetail, hasAlbumDetail } from "@/lib/album-catalog"
import { useUserAccount } from "@/lib/user-account"
import { PlayingWave } from "@/components/ui/playing-wave"
import { useSearchParams } from "react-router"
import { cropStyle, discountPercent, type ProductImage, type ShopProduct } from "@/lib/shop-product"
import { cn } from "@/lib/utils"
import { useCoarsePointer } from "@/lib/use-media-query"
import { useShopStatus, returnLabel } from "@/lib/shop-status"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import { CirclePause } from "lucide-react"

export function ProductDialog({
  product, onOpenChange, onOpenArtist,
}: {
  /** The product to show; `null` closes the dialog. */
  product: ShopProduct | null
  onOpenChange: (open: boolean) => void
  /** Replaces going to the artist's page, for the page that already is it:
   *  its tab lives in state, so the same address again changed nothing. */
  onOpenArtist?: () => void
}) {
  const [cartOpen, setCartOpen] = useState(false)
  // Kept while the dialog animates out, so its content does not vanish
  // before the sheet does.
  const [shown, setShown] = useState(product)
  useEffect(() => { if (product) setShown(product) }, [product])

  return (
    <>
      <Dialog open={!!product} onOpenChange={onOpenChange}>
        {/* No top padding of its own on the phone sheet: the picture sits 12px
             from the top as from the sides, and the grabber lies in that gutter.
             It was 48px for a close ✕ the sheet does not have, then 28px.
             Desktop has 48px on every side, as designed. */}
        {/* `fixedHeight`: the body below sets the height and does the
             scrolling. The Dialog pins its own box to the top (dialog.tsx), so
             a sheet that relied on scrolling itself could not be scrolled at
             all, and on a phone the buy buttons of a shirt were out of reach. */}
        <DialogContent fixedHeight className="sm:max-w-[1000px] sm:p-12">
          {shown && (
            <ProductBody
              key={shown.id}
              product={shown}
              onDone={() => onOpenChange(false)}
              onOpenArtist={onOpenArtist}
              onBuyNow={() => { onOpenChange(false); setCartOpen(true) }}
            />
          )}
        </DialogContent>
      </Dialog>
      <CartDrawer open={cartOpen} onOpenChange={setCartOpen} />
    </>
  )
}

function ProductBody({
  product, onDone, onBuyNow, onOpenArtist,
}: {
  product: ShopProduct
  onOpenArtist?: () => void
  onDone: () => void
  onBuyNow: () => void
}) {
  const cart = useCart()
  const detailsRef = useScrollEdges()
  const { openArtist } = useMediaNav()
  const status = useShopStatus()
  const open = status.status === "open"
  const { add: toast } = useToast()
  const fixed = product.priceMode === "fixed"

  const [color, setColor] = useState(product.colors?.[0]?.name)
  const [size, setSize] = useState(product.sizes?.find(s => !s.soldOut)?.label)
  const [priceDraft, setPriceDraft] = useState(cart.price(product.price).toFixed(2))
  // What the buyer types is what they pay, tax and fee included, so the field
  // and the button agree. The cart stores the artist's side of it.
  const ask = cart.price(product.price)
  const chosenPrice = Math.max(ask, parseFloat(priceDraft.replace(/[^\d.]/g, "")) || 0)

  const discount = discountPercent(product)
  const song = previewSong(product)

  const artist = (
    <>
      <Avatar size="sm">
        {product.artistImage && <AvatarImage src={product.artistImage} alt="" />}
        <AvatarFallback>{product.artist.slice(0, 1)}</AvatarFallback>
      </Avatar>
      <span className="truncate font-medium">{product.artist}</span>
    </>
  )

  // Colour, size and price are one set, so they are one height: small beside a
  // mouse, as on the cart line, and full size for a finger.
  const small = !useCoarsePointer()
  const choices = !!product.colors || !!product.sizes || !fixed

  const addLine = () => {
    // One line per variant, so a black M and a cream L are two lines.
    const lineId = ["product", product.id, color, size].filter(Boolean).join("-")
    cart.add({
      id:           lineId,
      shopId:       slugify(product.artist),
      shopName:     product.artist,
      productTitle: product.title,
      format:       product.kind === "Apparel" || product.kind === "Other" ? undefined : product.kind === "Compact Disc" ? "CD" : product.kind,
      image:        product.images[0]?.src ?? "",
      kind:         "physical",
      variants:     product.colors || product.sizes
        ? { colors: product.colors?.map(c => c.name), sizes: product.sizes?.map(s => s.label) }
        : undefined,
      selected:     { color, size },
      minPrice:     product.price,
      unitPrice:    fixed ? product.price : cart.toSeller(chosenPrice),
      fixedPrice:   fixed,
      preorderShipDate: product.preorder?.ships,
      qty: 1,
    })
  }

  return (
    // From `md` up the height is the content's, never less than the picture
    // beside it, up to 820px (less in a short window). One fixed height for
    // every product was wrong at both ends: a listing without a description
    // was half empty, and a record with its songs and a price field scrolled
    // its title away. The picture
    // stands still: only the details beside it scroll, and the buy buttons
    // stay in view under them.
    //
    // Below `md` this box is the scroller, picture and all. As a sheet it
    // reaches to 8px under the top of the screen, as every sheet may, less the
    // Dialog's own padding and the keyboard when it is up. It stopped at 90%
    // once: a tenth of the phone showed the blurred page instead of the record.
    // The buy buttons stick to its bottom edge: the way to buy is on screen
    // from the first moment, however long the details are.
    <div className="grid gap-4 max-md:-m-1 max-md:scroll-pb-24 max-md:max-h-[calc(100svh-var(--kb,0px)-26px-env(safe-area-inset-top))] max-md:overflow-y-auto max-md:overscroll-contain max-md:p-1 max-md:sm:max-h-[calc(90vh-90px)] md:max-h-[min(820px,calc(90vh-98px))] md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:grid-rows-[minmax(0,1fr)] md:gap-12">
      <ProductGallery images={product.images} title={product.title} />

      <div className="flex min-h-0 min-w-0 flex-col justify-between gap-5 md:gap-6">
        {/* `p-1 -m-1`: room for the focus rings inside the scroller; wider on
             the right, so the scrollbar runs beside the fields, not on them.
             Where there is more to scroll to, that edge fades (as a tab strip
             does), so a row cut by the buttons reads as "goes on" and not as
             broken. At the end of the scroll the edge is sharp. */}
        <div
          ref={detailsRef}
          className={cn(
            "flex flex-col gap-5 md:[@media(min-height:720px)]:gap-6 md:-m-1 md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain md:p-1 md:-mt-2.5 md:pt-2.5 md:-mr-5 md:pr-5",
            "[--fade-top:0px] [--fade-bottom:0px] md:data-[more-top]:[--fade-top:32px] md:data-[more-bottom]:[--fade-bottom:32px]",
            "md:[mask-image:linear-gradient(to_bottom,transparent,#000_var(--fade-top),#000_calc(100%-var(--fade-bottom)),transparent)]",
          )}
        >
          <div className="flex flex-col gap-4">
            {/* One block, in the order the release page reads: what it is,
                 then whose and which format on one line. The format is the
                 Badge it is on every card and list. Both used to stand above
                 the title, as far from it as the price was, so the head read
                 as three loose rows.

                 The sizes, weights and gaps are MediaHeader's, the head of the
                 release page: a record and its release are one step apart, and
                 the same title in two cuts looked like two systems. Change
                 them there and here together. That includes the capitals on
                 the picture's top edge; the scroller above starts 10px higher
                 so it does not cut the dots off an Ä. */}
            <div className="flex flex-col gap-3">
              <DialogTitle className="text-large md:text-2xlarge font-semibold leading-[1.2] text-foreground text-balance md:[text-box:trim-start_cap_alphabetic]">
                {product.title}
              </DialogTitle>
              <div className="flex min-w-0 items-center gap-3 text-small leading-none text-muted-foreground">
                {/* Always a way to the artist, on touch too. It closes the
                     dialog first: on the artist's own page nothing would
                     change and the link would look dead. An artist
                     without a page stays text, so nothing here is dead. */}
                {hasArtistProfile(slugify(product.artist)) ? (
                  <button
                    type="button"
                    onClick={() => { onDone(); if (onOpenArtist) onOpenArtist(); else openArtist(slugify(product.artist)) }}
                    className="relative touch-target focus-ring flex min-w-0 cursor-pointer items-center gap-1.5 rounded-full outline-none transition-colors hover:text-foreground"
                  >
                    {artist}
                  </button>
                ) : <span className="flex min-w-0 items-center gap-1.5">{artist}</span>}
                <ProductTypeBadge type={product.kind} />
              </div>
            </div>
            <DialogDescription className="sr-only">
              {cart.format(ask)}{fixed ? "" : " or more"}. {cart.priceTerms}
            </DialogDescription>

            {/* One block: the terms explain the figure right above them. A
                 minimum price stands here too, read as on the card, and the
                 field to pay more is among the choices. */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
              {/* The size it has on the card the buyer came from. Larger, it
                   competed with the title, and the button repeats it. */}
              <span className="text-small font-medium leading-none text-foreground tabular-nums">{cart.format(ask)}</span>
              {!fixed && <span className="-ml-1.5 text-xsmall leading-none text-muted-foreground">or more</span>}
              {discount > 0 && (
                <>
                  <span className="text-xsmall leading-none text-muted-foreground line-through tabular-nums">{cart.format(cart.price(product.compareAt!))}</span>
                  {/* `new` is the Mint pair from the avatar palette (src/lib/avatar.ts):
                       the system's soft green. `success` is a saturated
                       mint for "Beta"-type flags and shouted next to a
                       price. */}
                  <Badge variant="new">{discount}% off</Badge>
                </>
              )}
              <PriceTerms className="basis-full leading-5" />
            </div>

            {/* What there is to choose, on the same ground as the songs of a
                 record: every product has its one working part in this place,
                 a shirt its sizes, a record its player. The choices stood at the end
                 behind a rule before, and a cap looked like another dialog.
                 Every label sits on its control and everything starts on one
                 left edge: first which one (colour, size), then how much. */}
            {choices && (
              <div className="my-1 flex flex-col gap-4 rounded-xl bg-muted p-4">
                {product.colors && (
                  <Option label="Color">
                    <div role="group" aria-label="Color" className="flex flex-wrap gap-2">
                      {product.colors.map(c => (
                        // `activeStyle="outline"`: Figma marks the chosen colour
                        // with a ring, not a fill. A primary fill would also
                        // paint over the swatch, the one thing the chip is
                        // there to show. Sizes keep the fill, as designed.
                        <Chip
                          key={c.name}
                          size={small ? "sm" : "md"}
                          activeStyle="outline"
                          selected={c.name === color}
                          aria-pressed={c.name === color}
                          onClick={() => setColor(c.name)}
                        >
                          <ColorDot name={c.name} value={c.value} />
                          {c.name}
                        </Chip>
                      ))}
                    </div>
                  </Option>
                )}

                {product.sizes && (
                  <Option label="Size">
                    <div role="group" aria-label="Size" className="flex flex-wrap gap-2">
                      {product.sizes.map(s => (
                        <Chip
                          key={s.label}
                          size={small ? "sm" : "md"}
                          selected={s.label === size}
                          aria-pressed={s.label === size}
                          disabled={s.soldOut}
                          aria-label={s.soldOut ? `${s.label}, sold out` : undefined}
                          onClick={() => setSize(s.label)}
                          className="min-w-14 justify-center"
                        >
                          {s.label}
                        </Chip>
                      ))}
                    </div>
                  </Option>
                )}

                {!fixed && (
                  <Option label={<label htmlFor={`price-${product.id}`}>Choose price</label>}>
                    <Input
                      id={`price-${product.id}`}
                      inputMode="decimal"
                      size={small ? "sm" : "lg"}
                      startText={cart.currency.symbol}
                      value={priceDraft}
                      onChange={e => setPriceDraft(e.target.value)}
                      onBlur={() => setPriceDraft(chosenPrice.toFixed(2))}
                      className="tabular-nums"
                    />
                  </Option>
                )}
              </div>
            )}

            {song && <AlbumPreview song={song} onLeave={onDone} />}
            {product.description && <p className="text-small text-muted-foreground text-pretty whitespace-pre-line">{product.description}</p>}
            <ProductFacts product={product} />
          </div>
        </div>

        {/* A paused shop (lib/shop-status): the product stays visible, the
            buttons do not take orders, and the seller's message says why
            and until when. */}
        {status.status !== "open" && (
          <Alert role="status">
            <CirclePause aria-hidden="true" />
            <AlertTitle>
              This shop is paused{returnLabel(status.returnDate) ? ` · ${returnLabel(status.returnDate)}` : ""}
            </AlertTitle>
            {status.pauseMessage && <AlertDescription>{status.pauseMessage}</AlertDescription>}
          </Alert>
        )}

        {/* Two buttons of one size in one row; `ButtonRow` stacks them when
             a long price leaves no room. No quantity
             here: a stepper beside them was a third size and a third shape in
             the one place that has to be simple, and nearly everyone buys one.
             The cart, one tap further, has it on every line. On a phone the
             row sticks to the sheet's bottom edge, with a short fade above it
             where the details slide under. */}
        <ButtonRow className="shrink-0 max-md:sticky max-md:-bottom-1 max-md:z-10 max-md:-mx-1 max-md:bg-popover max-md:px-1 max-md:pb-1 max-md:before:pointer-events-none max-md:before:absolute max-md:before:inset-x-0 max-md:before:bottom-full max-md:before:h-5 max-md:before:bg-linear-to-t max-md:before:from-popover max-md:before:to-transparent">
          {/* Buy stands last, on the right, as "Confirm and pay" does in the
               album's dialog: the main action closes the row. Add to cart is
               the second path, for someone still shopping. */}
          <Button
            size="lg"
            variant="secondary"
            disabled={!open}
            onClick={() => {
              addLine()
              toast({ title: "Added to cart", description: product.title, type: "success" })
              onDone()
            }}
          >
            <ShoppingCart />
            Add to cart
          </Button>
          {/* The amount on the button is the chosen price, never under the
               minimum, so it moves as they type. */}
          <Button size="lg" className="tabular-nums" disabled={!open} onClick={() => { addLine(); onBuyNow() }}>
            {product.preorder ? "Pre-order" : "Buy"} for {cart.format(fixed ? ask : chosenPrice)}
          </Button>
        </ButtonRow>
      </div>
    </div>
  )
}

/** Marks a vertical scroller with `data-more-top` / `data-more-bottom` while
 *  there is content past that edge. Attributes set directly, not state: this
 *  runs on every scroll event. */
function useScrollEdges() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const mark = () => {
      el.toggleAttribute("data-more-top", el.scrollTop > 1)
      el.toggleAttribute("data-more-bottom", el.scrollTop + el.clientHeight < el.scrollHeight - 1)
    }
    mark()
    el.addEventListener("scroll", mark, { passive: true })
    const ro = new ResizeObserver(mark)
    ro.observe(el)
    for (const child of el.children) ro.observe(child)
    return () => { el.removeEventListener("scroll", mark); ro.disconnect() }
  }, [])
  return ref
}

/** Stands with the price wherever a product is bought: whether tax is in it,
 *  and that shipping is not. */
function PriceTerms({ className }: { className?: string }) {
  const cart = useCart()
  return <p className={cn("text-2xsmall text-muted-foreground", className)}>{cart.priceTerms}</p>
}

/** One choice: its label, 4px above its control. What belongs together stands
 *  together: the gap to the NEXT choice is 32px, eight times that, so each
 *  label reads with its own control. At 6 and 16 the rows ran into one block.
 *  On a phone, and in a window under 720px, the choices close up to 20px, so
 *  more of a shirt fits without scrolling. */
function Option({ label, className, children }: {
  label: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div className="text-xsmall text-foreground">{label}</div>
      {children}
    </div>
  )
}

/*
 * AlbumPreview — listen before buying, inside the dialog: every song of the
 * record, and a small player over them. The app's player bar is behind the
 * dialog's scrim, so starting a song there gave no sign that anything was
 * playing and no way to stop it. This one drives the SAME player state, so a
 * song left running when the dialog closes is found again in the real bar.
 *
 * Only a product whose music is on muza has it (`previewSong`). One song was all there was before:
 * a buyer of an album had no way to hear the rest.
 *
 * The free plays count here as on the album page, or the dialog would be the
 * way round them.
 */
const SHORT_LIST = 6

/** The song the player starts on. The release decides, not `linkedSong`: a
 *  product linked in the Studio carries only the release, and showed no songs
 *  at all. `linkedSong` picks the song when it is from that release. */
function previewSong(product: ShopProduct): ShopProduct["linkedSong"] {
  const { release, linkedSong } = product
  if (!release || linkedSong?.album === release || !hasAlbumDetail(slugify(release))) return linkedSong
  const album = getAlbumDetail(slugify(release))
  const first = album.tracks[0]
  return first && { title: first.title, duration: first.duration, artist: album.artist, album: album.title, year: album.year, cover: album.cover }
}

function AlbumPreview({ song, onLeave }: { song: NonNullable<ShopProduct["linkedSong"]>; onLeave: () => void }) {
  const player = usePlayer()
  const account = useUserAccount()
  const { add: toast } = useToast()
  const { openAlbum } = useMediaNav()
  const [params] = useSearchParams()
  const [all, setAll] = useState(false)

  const key = slugify(song.album)
  const hasPage = hasAlbumDetail(key)
  const tracks = hasPage ? getAlbumDetail(key).tracks : [{ id: slugify(song.title), title: song.title, duration: song.duration ?? "" }]
  const isLoaded = (t: { title: string }) => player.track?.album === song.album && player.track.title === t.title
  const loaded = tracks.find(isLoaded)
  const shown = loaded ?? tracks.find(t => t.title === song.title) ?? tracks[0]
  const playing = !!loaded && player.playing
  // The bar's own duration is 0 when the track was started without one.
  const duration = (loaded && player.duration) || parseTime(shown.duration)
  const elapsed = loaded ? player.elapsed : 0
  // Six fit whole; a longer record shows five and says how many there are.
  const listed = all || tracks.length <= SHORT_LIST ? tracks : tracks.slice(0, SHORT_LIST - 1)
  const named = tracks.length > 1 && listed.includes(shown)
  // On the album's own page the link would lead to where they already are.
  const onItsPage = params.get("page") === "Album" && slugify(getAlbumDetail(params.get("album")).title) === key

  /** Play a song, or pause and resume the one that is loaded. */
  const press = (t: typeof shown) => {
    if (isLoaded(t)) { player.toggle(); return true }
    if (!account.canListen(t.id).allowed) {
      toast({ title: "No free plays left for this song", description: "Subscribe to keep listening." })
      return false
    }
    account.recordPlay(t.id)
    player.play({ title: t.title, artist: song.artist, album: song.album, image: song.cover, totalTime: t.duration }, song.album)
    return true
  }
  const seek = (t: number) => {
    if (!loaded && !press(shown)) return
    player.seek(Math.min(Math.max(t, 0), duration))
  }

  return (
    // On the recessive surface: it plays something, everything around it is
    // read. Without a ground it ran into the description under it.
    <div className="my-1 flex flex-col gap-2 rounded-xl bg-muted p-2">
      <div className="flex items-center gap-3 px-2 pt-1">
        <Button size="icon" aria-label={playing ? "Pause" : "Play"} onClick={() => press(shown)} className="shrink-0">
          {playing ? <PauseFilledAlt className="size-4" /> : <PlayFilledAlt className="size-4" />}
        </Button>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          {/* Only when the list does not name it: a single, or a song further
               down than the short list goes. Otherwise it stood there twice. */}
          {!named && (
            <div className="flex min-w-0 items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-small text-foreground">{shown.title}</span>
              <span className="shrink-0 text-2xsmall text-muted-foreground tabular-nums">
                {formatTime(elapsed)} / {formatTime(duration)}
              </span>
            </div>
          )}
          {/* The player bar's own waveform, so a song looks the same wherever
               it plays. Seeking before it has started starts it there. */}
          <Waveform height={32} duration={Math.max(duration, 1)} currentTime={elapsed} onSeek={seek} label={`Position in ${shown.title}`} />
        </div>
      </div>
      {tracks.length > 1 && (
        <ol>
          {listed.map((t, i) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => press(t)}
                aria-label={`${isLoaded(t) && playing ? "Pause" : "Play"} ${t.title}`}
                aria-current={t === shown || undefined}
                className={cn(
                  "focus-ring flex h-8 w-full cursor-pointer items-center gap-3 rounded-md px-2 text-left text-xsmall leading-5 outline-none hover:bg-accent pointer-coarse:h-11",
                  t === shown ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {/* The number sits under the play button's middle. */}
                <span className="flex w-10 shrink-0 justify-center tabular-nums">
                  {isLoaded(t) && playing ? <PlayingWave size={20} active /> : i + 1}
                </span>
                <span className="min-w-0 flex-1 truncate">{t.title}</span>
                <span className="shrink-0 text-2xsmall text-muted-foreground tabular-nums">{isLoaded(t) && `${formatTime(elapsed)} / `}{t.duration}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      {(listed.length < tracks.length || (hasPage && !onItsPage)) && (
        <div className="flex justify-between gap-2">
          {listed.length < tracks.length && <Button variant="ghost" size="sm" className="touch-target" onClick={() => setAll(true)}>Show all {tracks.length} songs</Button>}
          {hasPage && !onItsPage && <Button variant="ghost" size="sm" className="touch-target ml-auto" onClick={() => { onLeave(); openAlbum(key) }}>Go to album</Button>}
        </div>
      )}
    </div>
  )
}

function parseTime(label?: string): number {
  if (!label) return 0
  return label.split(":").map(Number).reduce((acc, n) => acc * 60 + (Number.isNaN(n) ? 0 : n), 0)
}

function formatTime(s: number): string {
  const t = Math.max(0, Math.floor(s))
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`
}

/*
 * ProductGallery — the main image and a row of every thumbnail, the row
 * cut off at the edge when there are more than four. One strip of every
 * image underneath the main frame: a
 * native scroll-snap scroller, so a finger gets the platform's own swipe, the
 * chevrons and thumbnails step it, and the strip's scroll position decides
 * which image is current. There is no second "selected" state to keep in
 * step with where the strip actually is.
 *
 * The chevrons are `Button variant="secondary" size="icon-sm"`; they appear
 * only where a pointer can hover, because a phone swipes.
 */
function ProductGallery({ images, title }: { images: ProductImage[]; title: string }) {
  const stripRef = useRef<HTMLDivElement>(null)
  const thumbRowRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const count = images.length

  // Keep the current thumb in view, however the image changed — swipe,
  // chevron or thumb — AND half of its neighbour on whichever side has more.
  // Bringing only the current thumb into view parked it flush against the
  // edge, so at the fifth of six images the row looked complete and the
  // sixth was nowhere: the cut-off thumb is the only sign there is more, so
  // it has to survive every move. Scrolls the ROW only, as far as needed.
  useEffect(() => {
    const row = thumbRowRef.current
    const thumb = row?.children[active] as HTMLElement | undefined
    if (!row || !thumb || row.scrollWidth <= row.clientWidth) return
    const peek = thumb.offsetWidth / 2
    const left = thumb.offsetLeft - row.offsetLeft - (active > 0 ? peek : 0)
    const right = thumb.offsetLeft - row.offsetLeft + thumb.offsetWidth + (active < count - 1 ? peek : 0)
    if (left < row.scrollLeft) row.scrollTo({ left, behavior: "smooth" })
    else if (right > row.scrollLeft + row.clientWidth) row.scrollTo({ left: right - row.clientWidth, behavior: "smooth" })
  }, [active, count])

  useEffect(() => {
    const strip = stripRef.current
    if (!strip) return
    const onScroll = () => {
      const i = Math.round(strip.scrollLeft / Math.max(strip.clientWidth, 1))
      setActive(Math.min(Math.max(i, 0), count - 1))
    }
    strip.addEventListener("scroll", onScroll, { passive: true })
    return () => strip.removeEventListener("scroll", onScroll)
  }, [count])

  const show = (i: number) => {
    const strip = stripRef.current
    if (!strip) return
    const next = (i + count) % count
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    strip.scrollTo({ left: next * strip.clientWidth, behavior: reduce ? "auto" : "smooth" })
  }


  return (
    // Square from `md` up, like the covers it mostly shows. The photo stands in
    // it WHOLE, on the muted ground, and without the seller's crop: that is for
    // the tiles, and this is the one place a buyer can see the picture that was
    // uploaded. It used to fill the square, so a wide photo lost its sides here
    // while the thumbnail under it showed more of them. In a short window
    // the picture gives up height, never the thumbnails.
    <div className="flex min-h-0 min-w-0 flex-col gap-2 md:gap-4">
      <div className="relative aspect-[3/2] min-h-0 w-full md:aspect-square">
        <div
          ref={stripRef}
          role="group"
          aria-roledescription="carousel"
          aria-label={`${title}, ${count} ${count === 1 ? "image" : "images"}`}
          className="flex size-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-xl sm:rounded-2xl border border-border bg-muted [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((img, i) => (
            <div key={`${img.src}-${i}`} className="h-full w-full shrink-0 snap-center overflow-hidden">
              <img
                src={img.src}
                alt={`${title}, image ${i + 1} of ${count}`}
                draggable={false}
                loading={i === 0 ? "eager" : "lazy"}
                className="size-full object-contain"
              />
            </div>
          ))}
        </div>
        {count > 1 && (
          <>
            <Button
              variant="secondary"
              size="icon-sm"
              aria-label="Previous image"
              onClick={() => show(active - 1)}
              className="absolute left-2 top-1/2 -translate-y-1/2 hidden [@media(hover:hover)]:inline-flex"
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="secondary"
              size="icon-sm"
              aria-label="Next image"
              onClick={() => show(active + 1)}
              className="absolute right-2 top-1/2 -translate-y-1/2 hidden [@media(hover:hover)]:inline-flex"
            >
              <ChevronRight />
            </Button>
          </>
        )}
      </div>

      {count > 1 && (
        // Every image, as one row of small squares: they pick a picture, the
        // one above shows it. Eight are more than the row holds, so it scrolls
        // and the last one is cut at the edge, which says there are more. It
        // replaced a fourth tile reading "+3": a tile with no picture that
        // then looked selected whenever the gallery was past image three.
        // `p-0.5 -m-0.5`: room for the focus ring inside the scroller.
        <div
          ref={thumbRowRef}
          className={cn(
            "flex shrink-0 gap-2 p-0.5 -m-0.5",
            "overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          )}
        >
          {images.map((img, i) => (
            <button
              key={`${img.src}-${i}`}
              type="button"
              onClick={() => show(i)}
              aria-label={`Show image ${i + 1} of ${count}`}
              aria-current={active === i || undefined}
              className={cn(
                "relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted outline-none focus-ring cursor-pointer",
                // The current thumb is the one at full strength; the rest sit
                // at half and come up on hover. Replaced a 2px ink ring that
                // lay ON the picture: heavy, and it covered the edge of the
                // very image it pointed at.
                "transition-opacity duration-200 ease-[cubic-bezier(0.2,0,0,1)]",
                // Plus a 0.5px ink line round the current one (one device pixel
                // on a retina screen; 1px read as a frame), drawn inside so it
                // never needs room in the row.
                active === i
                  ? "opacity-100 after:absolute after:inset-0 after:rounded-lg after:ring-[0.5px] after:ring-inset after:ring-foreground"
                  : "opacity-50 hover:opacity-100",
              )}
            >
              <img src={img.src} alt="" draggable={false} loading="lazy" style={cropStyle(img.crop)} className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
