"use client"

/*
 * Release Shop — one linked product with a long description. The panel cuts it
 * after three lines; click it, and the dialog has all of it. Description,
 * edition and the digital version show up only when the seller filled them in.
 */

import { ReleaseShop } from "@/components/app/release-shop"
import { FORMAT_PHOTOS } from "@/lib/artist-catalog"
import { getRichAlbums } from "@/lib/album-catalog"

const [ALBUM] = getRichAlbums()

export default function ReleaseShopBasicExample() {
  return (
    <ReleaseShop
      products={[{
        id: "ds-lp", title: ALBUM.title, artist: ALBUM.artist, artistImage: ALBUM.artistAvatar,
        kind: "Vinyl", release: ALBUM.title, price: 34, priceMode: "fixed",
        images: [{ src: ALBUM.cover }, ...FORMAT_PHOTOS.Vinyl],
        description: "We cut this one from the tapes without compression, at a level that leaves the quiet passages quiet. The sleeve is printed on uncoated board like the first edition, and the inner sleeve carries the session photos in full size.\n\nEvery copy is checked by hand before it goes out. If something is wrong with yours, write to us and we will replace it.",
        variant: "LP, 180g", edition: 500, stock: 120, includesDigital: true, shipsIn: "3 to 5 days",
      }]}
    />
  )
}
