"use client"

/*
 * ProductList — a release's physical products under a section title: one
 * `ProductCard layout="row"` per product, each as wide as the column.
 *
 * Used by the album page and by the upload flow's preview of it. A list and
 * not a `CardRail`, because a release has one or two of these: a rail is
 * built for a row that runs past the edge, and one 220px tile in it left the
 * rest of the row empty. Title and spacing are the rail's own, so the section
 * sits in a page of rails without standing out.
 */

export function ProductList({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-4 pt-8">
      <h2 className="text-base font-medium text-foreground truncate min-w-0">{title}</h2>
      <ul className="flex flex-col gap-2">{children}</ul>
    </section>
  )
}
