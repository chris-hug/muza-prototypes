/*
 * The logo as a ring of four discs: the geometry, and nothing that moves it.
 *
 * Two components draw from it: `LogoCarousel` (the hero and the chrome mark)
 * and `PlayingWave` (the now-playing mark). They used to be two separate CSS
 * 3D builds that only resembled each other; here a disc's place, size and
 * outline are worked out once, so both show the logo at every quarter turn.
 */

export const DISCS = 4
export const STEP = 360 / DISCS
// Perspective distance and the front disc's orbit, × size. Both are the
// original's at its default size (950px and 0.6 at 240px).
const PERSPECTIVE = 950 / 240
const ORBIT = 0.6

/** How much larger than its box the front disc is drawn: the perspective's
 *  magnification at the front slot. A caller that needs the circle at an
 *  exact pixel size divides by this. */
export const LOGO_MAGNIFICATION = PERSPECTIVE / (PERSPECTIVE - ORBIT)

/* ── The rest pose, solved from the logo ─────────────────────────────────────
   LogoMark's three shapes (logo.tsx, viewBox 581 × 407): the circle, and the
   two side ellipses as [centre x, rx, ry]. */
const MARK = {
  circle: { cx: 265.863, r: 203.449 },
  left: { cx: 47.701, rx: 47.701, ry: 153.794 },
  right: { cx: 510.118, rx: 70.346, ry: 153.794 },
}

type Slot = { angle: number; orbit: number; size: number }

/** Where a disc lands on screen: centre x, width, height — in front-disc
 *  diameters, so it compares straight against the mark. Angle in radians,
 *  orbit and size × logo size. A circle turned about the vertical axis
 *  projects to an upright ellipse, so these three numbers are all of it. */
function project({ angle, orbit, size }: Slot) {
  const front = PERSPECTIVE / (PERSPECTIVE - ORBIT)    // the front disc's own magnification
  const r = size / 2
  const q = PERSPECTIVE - orbit * Math.cos(angle)      // viewer's distance to the disc's centre
  const k = r * Math.sin(angle)                        // how much nearer its near edge is
  const xa = ((orbit * Math.sin(angle) + r * Math.cos(angle)) * PERSPECTIVE) / (q + k)
  const xb = ((orbit * Math.sin(angle) - r * Math.cos(angle)) * PERSPECTIVE) / (q - k)
  return [(xa + xb) / 2 / front, Math.abs(xa - xb) / front, (2 * r * PERSPECTIVE) / Math.sqrt(q * q - k * k) / front]
}

/** Newton's method on (angle, orbit, size) until the projection is the
 *  ellipse. Three unknowns, three targets; converges in a handful of steps.
 *  There are two answers per side — the disc turned a little toward the
 *  viewer (≈ 55–65° round) or a little away (≈ 100–105°). The start value
 *  picks "away": it is the one next to the original's 90°, so the ring stays
 *  close to evenly spaced and the discs close to one size. */
function solve(ellipse: { cx: number; rx: number; ry: number }): Slot {
  const d = MARK.circle.r * 2
  const target = [(ellipse.cx - MARK.circle.cx) / d, (ellipse.rx * 2) / d, (ellipse.ry * 2) / d]
  const side = Math.sign(target[0])
  let x = [side * 1.8, 0.7, 0.9]
  const at = (v: number[]) => project({ angle: v[0], orbit: v[1], size: v[2] })
  const det = (m: number[][]) =>
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  for (let step = 0; step < 30; step++) {
    const here = at(x)
    const miss = here.map((v, i) => target[i] - v)
    // Jacobian by finite differences: column j = effect of nudging unknown j.
    const cols = x.map((_, j) => {
      const nudged = at(x.map((v, i) => (i === j ? v + 1e-6 : v)))
      return nudged.map((v, i) => (v - here[i]) / 1e-6)
    })
    const J = [0, 1, 2].map((i) => cols.map((c) => c[i]))
    const D = det(J)
    // Cramer's rule — a 3 × 3 does not need more.
    x = x.map((v, j) => v + det(J.map((row, i) => row.map((c, n) => (n === j ? miss[i] : c)))) / D)
  }
  return { angle: (x[0] * 180) / Math.PI, orbit: x[1], size: x[2] }
}

// The four places on the ring, clockwise from the front. Front and back are
// the original's; the sides come out near −99° / +107°, sizes near 0.91 / 0.93.
const RIGHT = solve(MARK.right)
const LEFT = solve(MARK.left)
const SLOTS: Slot[] = [
  { angle: 0, orbit: ORBIT, size: 1 },
  RIGHT,
  { angle: 180, orbit: ORBIT, size: 1 },
  { ...LEFT, angle: LEFT.angle + 360 },
]

/** A disc's shape at ring position `deg` (0 = front, 90 = right …). Each
 *  property is the one smooth curve through its four slot values (a constant
 *  plus the first two harmonics) — exact at every slot, no kink between.
 *  Straight-line blending was the obvious thing and would have shown: the
 *  discs would change speed abruptly each time they passed a slot. */
function shapeAt(deg: number): Slot {
  const a = (deg * Math.PI) / 180
  const curve = (f: number, r: number, b: number, l: number) =>
    (f + r + b + l) / 4 + ((f - b) / 2) * Math.cos(a) + ((r - l) / 2) * Math.sin(a) + ((f + b - r - l) / 4) * Math.cos(2 * a)
  const [f, r, b, l] = SLOTS
  return {
    // Blend how far each slot sits off the even 90° grid, not the raw angle:
    // angles wrap, offsets do not.
    angle: deg + curve(0, r.angle - 90, 0, l.angle - 270),
    orbit: curve(f.orbit, r.orbit, b.orbit, l.orbit),
    size: curve(f.size, r.size, b.size, l.size),
  }
}

// Drawing units per logo size. The viewBox is centred on the logo's box.
export const UNIT = 1000
// Points per disc outline. 72 was within a sixth of a pixel of a true ellipse
// on the hero's largest disc (≈ 360px across) — close, but the corners of the
// polygon could still be made out on the big front circle. At 180 the error
// is under 0.03px, below what anti-aliasing can show; a real <ellipse> would
// be no smoother, since the browser flattens curves to about this tolerance
// itself.
const POINTS = 180
/** The unit circle as `points` corners. */
export function rim(points: number) {
  return Array.from({ length: points }, (_, n) => {
    const t = (n / points) * 2 * Math.PI
    return [Math.cos(t), Math.sin(t)]
  })
}
const RIM = rim(POINTS)

/** One disc as an SVG path, plus its depth (1 facing the viewer, −1 at the
 *  back). This is the CSS chain `perspective · rotateX(tiltX) ·
 *  rotateY(tiltY) · rotateY(angle) · translateZ(orbit) · scale(size)` done by
 *  hand, on the rim of the circle. `lift` (the float) and `shift` (sideways)
 *  move it after projection, in sizes. `corners` is the rim to draw with:
 *  a small mark needs far fewer than the hero. */
export function outline(deg: number, scale = 1, tiltX = 0, tiltY = 0, lift = 0, shift = 0, corners = RIM) {
  const { angle, orbit, size } = shapeAt(deg)
  const r = (size * scale) / 2
  const turn = ((angle + tiltY) * Math.PI) / 180
  const pitch = (tiltX * Math.PI) / 180
  const cosT = Math.cos(turn), sinT = Math.sin(turn)
  const cosP = Math.cos(pitch), sinP = Math.sin(pitch)
  let d = ""
  for (let n = 0; n < corners.length; n++) {
    const x0 = corners[n][0] * r, y0 = corners[n][1] * r
    const x = x0 * cosT + orbit * sinT            // rotateY
    const z1 = -x0 * sinT + orbit * cosT
    const y = y0 * cosP - z1 * sinP               // rotateX
    const z = y0 * sinP + z1 * cosP
    const f = (PERSPECTIVE / (PERSPECTIVE - z)) * UNIT
    d += `${n ? "L" : "M"}${((x + shift) * f).toFixed(1)} ${((y + lift) * f).toFixed(1)}`
  }
  return { d: d + "Z", depth: Math.cos((angle * Math.PI) / 180) }
}
