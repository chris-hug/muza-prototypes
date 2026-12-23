/*
 * sample-products — mock products for release pages nobody wrote any for.
 *
 * "Shop this release" was only to be seen on a handful of albums, all filled
 * in with the same care. Sellers are not like that: one lists a single tape
 * without a word, the next a whole range with an essay. So the samples differ
 * in what they are, how many there are and how much is said about them, and
 * one range in fourteen is empty.
 *
 * A range is what a label would really offer side by side: a limited pressing
 * and the plain repress, a CD and its deluxe edition. Never the same thing
 * twice; formats drawn at random gave three identical LPs at one price. What
 * sets two editions of one format apart is in the title, because that is all
 * a list row shows beside the format.
 *
 * Everything follows from the title, so a page looks the same on every visit.
 * The texts speak of the pressing and never of the recording: the albums are
 * real, the pressings are not.
 */

import type { ProductDetails, ProductImage, ShopProduct } from "@/lib/shop-product"

const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  // The low bits of this hash alone barely differ between similar titles.
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13
  return h >>> 0
}
const pick = <T,>(from: T[], h: number) => from[h % from.length]

type Format = "Vinyl" | "Compact Disc" | "Cassette"
interface Edition {
  kind: Format
  /** Follows the release's title. */
  suffix?: string
  variants: (string | undefined)[]
  prices: number[]
  runs?: number[]
  /** From nothing to more than any panel should show. */
  texts: (string | undefined)[]
}

const EDITIONS = {
  limited: {
    kind: "Vinyl", suffix: " (Limited Coloured Vinyl)", prices: [38, 42], runs: [300, 500],
    variants: ["LP, teal vinyl, numbered", "LP, clear blue vinyl"],
    texts: [
      "One pressing on coloured vinyl, numbered by hand. When these are gone we go back to black.",
      "A single run on coloured vinyl. We went back to the best tape we could find and cut it without compression, at a level that leaves the quiet passages quiet. The sleeve is printed on uncoated board like the first edition, and the inner sleeve carries the session photos in full size. Every copy is numbered and checked by hand before it goes out.",
    ],
  },
  repress: {
    kind: "Vinyl", prices: [24, 26, 28],
    variants: ["LP, black vinyl", "LP, 180g", undefined],
    texts: [
      "The standard black pressing.",
      undefined,
      "Our regular pressing, always in print. Black vinyl, single sleeve, printed inner sleeve.",
      "This repress took us two years. The lacquers were cut from the tapes in one pass, and we rejected two test pressings before the third one was right.\n\nThe records come in poly-lined inner sleeves. The outer sleeve is a heavy tip-on jacket, printed in the original colours. Inside is a 16-page booklet with photos, the session notes and a new essay about how the record was made.\n\nSmall marks on the label or the edge are part of the process and do not affect the sound. If something is wrong with yours, write to us and we will replace it.",
    ],
  },
  audiophile: {
    kind: "Vinyl", suffix: " (45 rpm Edition)", prices: [54, 58], runs: [1000],
    variants: ["2LP, 180g, gatefold sleeve"],
    texts: ["The album spread over two records at 45 rpm. Wider grooves give the bass more room and keep the last song on each side as clean as the first. Heavy gatefold sleeve with photos from the sessions."],
  },
  box: {
    kind: "Vinyl", suffix: " (Box Set)", prices: [110, 120], runs: [250],
    variants: ["4LP box, 180g"],
    texts: ["Four records in a cloth-bound box: the album, the alternate takes and two sides that were never on vinyl before. With a 60-page book of photos, session notes and interviews. We made one run and will not make another."],
  },
  cd: {
    kind: "Compact Disc", prices: [12, 14, 15],
    variants: ["CD, gatefold sleeve", undefined, "CD, jewel case"],
    texts: ["The album on CD, with a 12-page booklet.", undefined, "Comes in a card sleeve made like a small LP jacket. The booklet has the original liner notes and the full line-up for every track. No plastic anywhere in the package."],
  },
  deluxeCd: {
    kind: "Compact Disc", suffix: " (Deluxe Edition)", prices: [22, 24],
    variants: ["2CD, 40-page booklet"],
    texts: ["The album and a second disc of alternate takes, in a hardcover book."],
  },
  tape: {
    kind: "Cassette", prices: [9, 11], runs: [100, 150, 200],
    variants: ["White shell", "Gold shell, fold-out sleeve", undefined],
    texts: ["Dubbed in real time, in a small run.", undefined, "The whole album on tape, with a fold-out sleeve. We dub every copy ourselves on two decks, so an order can take a day longer when many come in at once."],
  },
} satisfies Record<string, Edition>

type EditionName = keyof typeof EDITIONS
const RANGES: EditionName[][] = [
  ["repress"], ["limited", "repress"], ["cd"], ["limited", "repress", "cd"],
  ["repress", "cd"], ["limited"], ["limited", "repress", "cd", "tape"], [],
  ["audiophile", "repress", "deluxeCd"], ["tape"], ["cd", "deluxeCd"],
  ["box", "limited", "repress", "cd", "tape"], ["repress", "tape"], ["audiophile"],
]

const detailsOf = (e: Edition, h: number): ProductDetails => {
  const edition = e.runs && pick(e.runs, h)
  return {
    description: pick(e.texts, h >>> 4),
    variant: pick(e.variants, h >>> 9),
    edition,
    stock: edition && (h >>> 13) % 4 === 0 ? 4 : 60,
    includesDigital: (h >>> 16) % 4 !== 0,
    shipsIn: "3 to 5 days",
  }
}

/** What a seller may have filled in for the plain edition of a format, for the
 *  products that exist already and only have a name and a price. */
export function sampleDetails(kind: Format, title: string): ProductDetails {
  return detailsOf(EDITIONS[kind === "Vinyl" ? "repress" : kind === "Compact Disc" ? "cd" : "tape"], hash(`${title}/${kind}`))
}

export function sampleProducts(
  album: { title: string; artist: string; artistAvatar?: string; cover: string },
  photos: Record<Format, ProductImage[]>,
  range: EditionName[] = pick(RANGES, hash(album.title)),
): ShopProduct[] {
  return range.map((name): ShopProduct => {
    const e: Edition = EDITIONS[name]
    const h = hash(`${album.title}/${name}`)
    const price = pick(e.prices, h >>> 6)
    // The plain editions go on sale now and then; nobody discounts a new run.
    const sale = !e.runs && h % 6 === 0
    // Coloured vinyl and tapes get photographed, a repress is its sleeve.
    const shots = name === "limited" ? photos.Vinyl : name === "repress" ? [] : photos[e.kind].slice(-1)
    return {
      id: `sample-${hash(album.title)}-${name}`, title: album.title + (e.suffix ?? ""),
      artist: album.artist, artistImage: album.artistAvatar, kind: e.kind, release: album.title,
      images: name === "tape" ? [...photos.Cassette] : [{ src: album.cover }, ...shots],
      price, priceMode: name === "tape" ? "min" : "fixed", compareAt: sale ? Math.round(price * 1.25) : undefined,
      isNew: name === "limited" && h % 3 === 0,
      ...detailsOf(e, h),
    }
  })
}
