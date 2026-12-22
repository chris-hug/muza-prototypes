"use client"

/*
 * ExperimentsView — a scratch page for in-progress ideas that aren't part of
 * the product yet (motion studies, alternative marks, interaction tests).
 * Reachable from the sidebar entry right under "Design system".
 *
 * Nothing here is production UI: each experiment gets a short heading + a note
 * on what it's exploring, so the page reads as a lab bench rather than a spec.
 */

import { LogoCarousel } from "@/components/app/logo-carousel"
import { AnimatedMark } from "@/components/ui/animated-mark"
import { LayeredMark } from "@/components/ui/layered-mark"
import { OrbitMark } from "@/components/ui/orbit-mark"

export function ExperimentsView() {
  return (
    <div className="flex-1 overflow-auto">
      <div className="mx-auto max-w-[1480px] min-[1920px]:max-w-[1716px] px-page pt-8 pb-24 flex flex-col gap-10">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xlarge font-medium text-foreground tracking-tight">Experiments</h1>
          <p className="text-small text-muted-foreground max-w-xl">
            Sketches and motion studies that aren’t part of the product yet.
          </p>
        </div>

        <Experiment
          title="Hero logo"
          note="The animated mark as it runs on Home. Four discs on a ring in perspective, drawn as SVG so the edges stay sharp; at rest it is the static logo mark exactly. Idle: a slow 180° swing that hits a wall at either end and sways once, each disc floating slightly on its own. The mouse tilts it; a click spins it on to the next disc."
        >
          <div className="py-8">
            <LogoCarousel size={200} />
          </div>
        </Experiment>

        {/* Archive — earlier attempts, kept for reference. They chased the
            mark in SVG with a different model (bars, or a fixed sphere with
            two discs); the hero logo above is what came of it. */}
        <div className="flex flex-col gap-10 border-t border-border pt-10">
          <div className="flex flex-col gap-1">
            <h2 className="text-xlarge font-medium text-foreground">Archive</h2>
            <p className="text-small text-muted-foreground max-w-xl">
              Earlier attempts at the mark. Not being developed further.
            </p>
          </div>

        <Experiment
          title="Animated mark — faux 3D"
          note="Vertical bars orbit a shared axis: x = sin(angle), width = cos(angle). The foreshortening plus back-to-front painting and a depth fade read as rotation — no 3D transforms and no blur, so the edges stay crisp. Rotates on its own; the pointer’s horizontal position nudges the spin."
        >
          <AnimatedMark className="size-40 text-foreground" />
        </Experiment>

        <Experiment
          title="A — Orbit, resolves to the logo"
          note="The logo read as one frame of a rotation: a sphere with two discs on a carousel around it. Disc angles and orbits are solved from the logo’s own paths, so it lands exactly on the mark. One eased turn, then a hold — the hold is where the brand shows. One opaque colour, no fades; a disc passing in front cuts a thin gap into the sphere."
        >
          <OrbitMark mode="loop" className="h-40 text-foreground" />
        </Experiment>

        <Experiment
          title="B — Orbit, at rest until touched"
          note="Same model, but it sits still as the logo. A pointer near the mark turns it on a spring, fading out with distance; a click or tap throws it one full turn toward the pressed side and it settles back on the mark. A disc passing in front cuts a thin gap into the sphere, so the turn stays readable in one colour."
        >
          <OrbitMark mode="pointer" className="h-40 text-foreground cursor-pointer" />
        </Experiment>

        <Experiment
          title="C — Bar carousel, cleaned up"
          note="The original idea with its faults fixed: bars vanish when edge-on instead of lingering as hairlines, the far side is one flat tone instead of stacked transparencies, and a perspective scale separates near from far."
        >
          <LayeredMark className="size-40 text-foreground" />
        </Experiment>
        </div>
      </div>
    </div>
  )
}

// One bench slot — heading + note on the left, the live thing on a plain
// surface. Uses the same card treatment as the rest of the app.
function Experiment({
  title, note, children,
}: {
  title: string
  note?: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-large font-medium text-foreground">{title}</h2>
        {note && <p className="text-small text-muted-foreground max-w-2xl">{note}</p>}
      </div>
      <div className="flex items-center justify-center rounded-2xl border border-border bg-card p-12">
        {children}
      </div>
    </section>
  )
}
