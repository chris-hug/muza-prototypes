"use client"

/*
 * Gallery Dots — under a strip of pictures. The strip is a native scroller: a
 * swipe moves the dots, a press on a dot moves the strip.
 */

import { useRef, useState } from "react"

import { GalleryDots } from "@/components/ui/gallery-dots"
import { getRichAlbums } from "@/lib/album-catalog"

const PICTURES = getRichAlbums().slice(0, 4)

export default function GalleryDotsBasicExample() {
  const strip = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState(0)
  return (
    <div className="flex w-60 flex-col items-center gap-1">
      <div
        ref={strip}
        onScroll={e => setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-xs [scrollbar-width:none] motion-safe:scroll-smooth"
      >
        {PICTURES.map(p => <img key={p.id} src={p.cover} alt={p.title} className="aspect-square w-full shrink-0 snap-center object-cover" />)}
      </div>
      <GalleryDots
        count={PICTURES.length}
        current={current}
        onSelect={i => strip.current?.scrollTo({ left: i * strip.current.clientWidth })}
      />
    </div>
  )
}
