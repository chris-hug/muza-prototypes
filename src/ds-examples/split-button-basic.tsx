"use client"

/*
 * Split Button — the main action on the pill, its siblings behind the
 * chevron. The menu rows use `DropdownMenuItem`'s `description`, since each
 * is a choice that needs a sentence.
 *
 * This file is a CALL SITE, not a copy: it renders the real `SplitButton`.
 */

import { Library, Upload } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { SplitButton } from "@/components/ui/split-button"

export default function SplitButtonBasicExample() {
  const menu = (
    <>
      <DropdownMenuItem description="One album, EP or single. We match it to MusicBrainz as you go.">
        <Upload />
        Upload a release
      </DropdownMenuItem>
      <DropdownMenuItem description="Hundreds of albums from a folder on your computer. You review everything before it uploads.">
        <Library />
        Import catalog
        <Badge variant="new" shape="square-xs">New</Badge>
      </DropdownMenuItem>
    </>
  )
  return (
    <div className="flex flex-wrap items-center gap-4">
      <SplitButton menu={menu} menuLabel="More upload options">
        <Upload />
        Upload music
      </SplitButton>
      <SplitButton variant="secondary" size="default" menu={menu} menuLabel="More upload options">
        Upload music
      </SplitButton>
      <SplitButton variant="outline" size="sm" menu={menu} menuLabel="More upload options">
        Upload music
      </SplitButton>
    </div>
  )
}
