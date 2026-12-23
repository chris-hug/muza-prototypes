"use client"

/*
 * ProductHighlight — ONE of a release's products, given room: dark glass
 * coloured by the product's own picture, one picture, one action. The
 * others follow as `ProductCard`s; `arrangeProducts` decides.
 *
 * The page is near-white, so its one dark surface is what the eye finds first.
 * `dark` scopes the tokens, so every part keeps its semantic colour. The
 * button is `secondary` in the light scope: the brightest thing on the panel.
 *
 * The whole card opens the product (the title button is stretched over it), so
 * there is no "Details" beside the cart button. The pictures are the dialog's,
 * one at a time with dots; its thumbnails would be a second row to read.
 */

import { useRef, useState } from "react"
import { ShoppingCart } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { GalleryDots } from "@/components/ui/gallery-dots"
import { productFacts } from "@/components/app/product-facts"
import { ProductTypeBadge, TYPE_LABEL } from "@/components/app/product-type-badge"
import { useCart } from "@/lib/cart"
import { cropStyle, discountPercent, type ProductImage, type ShopProduct } from "@/lib/shop-product"

type HighlightProduct = Pick<ShopProduct, "title" | "kind" | "images" | "price" | "priceMode"> & Partial<ShopProduct>

/**
 * The product's picture in its own shape. A cover is square, a photo of a
 * record, a tape or a CD mostly is not, and a square crop cuts the object off.
 * A wide one gets the cover's AREA (`--side` squared), so it does not look
 * bigger; a tall one gets its height, so it stays on the stage. Between 4:5 and 3:2 it is
 * shown whole; past that it is cropped around the seller's focal point.
 */
function Picture({ image }: { image?: ProductImage }) {
  const [ratio, setRatio] = useState(1)
  const measure = (img: HTMLImageElement | null) => {
    if (img?.naturalWidth) setRatio(Math.min(1.5, Math.max(0.8, img.naturalWidth / img.naturalHeight)))
  }
  return (
    <div
      style={{ aspectRatio: ratio, width: `calc(var(--side) * ${(ratio < 1 ? ratio : Math.sqrt(ratio)).toFixed(3)})` }}
      className="max-w-full overflow-hidden rounded-xs shadow-2xl transition-transform duration-500 ease-out motion-safe:group-hover/glass:-translate-y-1"
    >
      {/* `ref` as well as `onLoad`: a cached picture is done before React listens. */}
      <img ref={measure} onLoad={e => measure(e.currentTarget)} src={image?.src} alt="" loading="lazy" draggable={false} style={cropStyle(image?.crop)} className="size-full object-cover art-edge" />
    </div>
  )
}

/**
 * All pictures of the product, one at a time: swipe, or press a dot. A native
 * scroller, so a finger and a trackpad work without code of ours.
 *
 * The stage is as high as a cover, whatever shape the picture has, so nothing
 * under it moves while swiping. The dots count half for the centring on
 * the text: not at all made the card bottom-heavy, fully pushed the picture too
 * far up. They are small on purpose, a hint and not a control bar.
 * The padding is room for the shadow, which a scroller would cut off.
 */
function Pictures({ images, onOpen }: { images: ProductImage[]; onOpen: () => void }) {
  const track = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState(0)
  if (images.length < 2) return <div className="flex justify-center"><Picture image={images[0]} /></div>
  return (
    // `flow-root`: else the track's negative margins leak out and the dots
    // hang that much too low.
    <div className="relative z-10 flow-root">
      {/* Above the title's stretched button, or a finger could not swipe; so
          it opens the product itself. Keyboards have the title and the dots. */}
      <div
        ref={track}
        tabIndex={-1}
        onClick={onOpen}
        onScroll={e => setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="-my-10 flex cursor-pointer snap-x snap-mandatory overflow-x-auto overscroll-x-contain py-10 outline-none [scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_right,transparent,#000_16px,#000_calc(100%-16px),transparent)]"
      >
        {images.map((image, i) => (
          <div key={i} className="flex h-(--side) w-full shrink-0 snap-center snap-always items-center justify-center">
            <Picture image={image} />
          </div>
        ))}
      </div>
      {/* `relative`: over the track's shadow padding, which took the clicks. */}
      <GalleryDots
        count={images.length}
        current={current}
        onSelect={i => track.current?.scrollTo({ left: i * track.current.clientWidth })}
        className="relative mx-auto mt-1 -mb-5"
      />
    </div>
  )
}

export function ProductHighlight({ product, onOpen, disabled }: {
  product: HighlightProduct
  onOpen: () => void
  /** The shop is paused: the product can be looked at, not bought. */
  disabled?: boolean
}) {
  const cart = useCart()
  const off = product.priceMode === "fixed" && product.compareAt ? discountPercent(product as ShopProduct) : 0
  const cover = product.images[0]
  const { about: facts } = productFacts(product)
  const flag = product.preorder ? "Pre-order" : product.isNew ? "New" : null
  // The badge names the format, so "CD, gatefold sleeve" goes on without it.
  const variant = product.variant?.replace(new RegExp(`^${TYPE_LABEL[product.kind]}, `), "")
  const quiet = "text-xsmall text-foreground/85"
  // Three things, each with its own parts close together: what it is, what is
  // special about it, and what buying it means. When it ships is left to the
  // dialog: it decides nothing here, and the panel stays calm without it.
  const name = (
    <div className="flex min-w-0 flex-col gap-2.5">
      <h3 className="text-large font-medium leading-snug text-balance">
        <button type="button" onClick={onOpen} aria-label={product.title} className="cursor-pointer text-left outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring">
          {product.title}
        </button>
      </h3>
      <div className="flex flex-wrap items-center gap-1.5">
        <ProductTypeBadge type={product.kind} variant="glass" />
        {flag && <Badge variant="glass">{flag}</Badge>}
        {variant && <span className={`${quiet} ml-1.5 first-letter:uppercase inline-block`}>{variant}</span>}
      </div>
    </div>
  )
  const special = facts.filter(f => f.text !== product.variant)
  // The seller's own words, then the facts from the listing's other fields,
  // with the dialog's icons: as plain text they read as a second sentence of
  // the description, which the dialog then did not have. Three lines
  // of description at most; the dialog has all of it.
  const about = (product.description || special.length > 0) && (
    <div className="flex max-w-[52ch] flex-col gap-3">
      {product.description && <p className={`${quiet} text-pretty line-clamp-3`}>{product.description}</p>}
      {special.length > 0 && (
        <ul className={`${quiet} flex flex-wrap gap-x-5 gap-y-1.5`}>
          {special.map(({ icon: Icon, text }) => (
            <li key={String(text)} className="flex items-center gap-2">
              <Icon aria-hidden="true" className="size-4 shrink-0 text-foreground/60" />
              <span>{text}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
  const price = (
    <div className="flex flex-col gap-0.5">
      <p className="flex flex-wrap items-baseline gap-x-2 text-small tabular-nums">
        <span className="font-medium">{cart.format(cart.price(product.price))}</span>
        {off > 0 && <s className="text-xsmall text-foreground/85">{cart.format(cart.price(product.compareAt!))}</s>}
        {product.priceMode === "min" && <span className={quiet}>or more</span>}
      </p>
      <p className="text-2xsmall text-foreground/85">{cart.priceTerms}</p>
    </div>
  )
  // `light` inside `dark`: the system's quiet button, pale on the dark panel.
  const buy = (
    <div className="light relative z-10 w-full @min-[640px]/glass:w-auto @min-[640px]/glass:self-start @min-[900px]/glass:self-auto">
      <Button size="lg" variant="secondary" className="w-full" disabled={disabled} onClick={onOpen}><ShoppingCart />Add to cart</Button>
    </div>
  )
  return (
    <article className="dark group/glass relative isolate overflow-hidden rounded-2xl bg-background text-foreground shadow-lg">
      {/* The picture itself is dimmed: a heavier veil would grey its colour
          out. Both keep the quiet text readable over a white cover. The veil
          thins towards one corner, so the picture's colour glows there. */}
      <img src={cover?.src} alt="" aria-hidden="true" draggable={false}
        className="pointer-events-none absolute inset-0 -z-20 size-full scale-150 object-cover opacity-80 blur-3xl brightness-50 saturate-200" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-radial-[at_100%_100%] from-background/20 to-background/70 to-65%" />
      {/* The top bar's grain, twice: on a surface this dark one pass is lost. */}
      <div aria-hidden="true" className="glass-grain pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden="true" className="glass-grain pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 rounded-2xl bg-linear-to-b from-foreground/5 to-transparent to-40% ring-1 ring-inset ring-foreground/15" />

      {/* Hover dims the whole surface: picture and button stand out more. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-background/50 opacity-0 transition-opacity duration-300 ease-out group-hover/glass:opacity-100" />

      <div className="@container/glass">
        <div className="grid gap-8 p-6 @min-[640px]/glass:grid-cols-[240px_minmax(0,1fr)] @min-[640px]/glass:items-center @min-[640px]/glass:gap-10 @min-[640px]/glass:p-10 @min-[900px]/glass:grid-cols-[340px_minmax(0,1fr)] @min-[900px]/glass:gap-14 @min-[900px]/glass:px-14 @min-[900px]/glass:py-18">
          <div className="min-w-0 py-6 [--side:180px] @min-[640px]/glass:py-0 @min-[900px]/glass:[--side:240px]">
            <Pictures images={product.images} onOpen={onOpen} />
          </div>
          <div className="flex min-w-0 flex-col gap-10">
            <div className="flex flex-col gap-5">{name}{about}</div>
            <div className="flex flex-col gap-x-6 gap-y-5 @min-[900px]/glass:flex-row-reverse @min-[900px]/glass:items-center @min-[900px]/glass:justify-end">{price}{buy}</div>
          </div>
        </div>
      </div>
    </article>
  )
}
