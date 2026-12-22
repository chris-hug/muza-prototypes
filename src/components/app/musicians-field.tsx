"use client"

/*
 * MusiciansField — who plays or sings on a record: a list to remove from and a
 * row to add to. The release editor and the vinyl listing both use it, so a
 * record entered by hand asks for its musicians the same way a release does.
 * `readOnly` is a listing linked to a release: the names are the release's and
 * are changed there.
 */

import { useState } from "react"
import { Plus, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

/** Someone who plays or sings on the release. */
export interface ReleaseMusician { name: string; instrument: string }

export function MusiciansField({ musicians, onChange, readOnly = false, emptyText }: {
  musicians: ReleaseMusician[]
  onChange:  (m: ReleaseMusician[]) => void
  readOnly?: boolean
  emptyText?: string
}) {
  const [name, setName] = useState("")
  const [instrument, setInstrument] = useState("")
  const add = () => {
    if (!name.trim() || !instrument.trim()) return
    onChange([...musicians, { name: name.trim(), instrument: instrument.trim() }])
    setName(""); setInstrument("")
  }
  const addOnEnter = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") { e.preventDefault(); add() }
  }

  return (
    <div className="flex flex-col gap-4">
      {musicians.length === 0 ? (
        emptyText && <p className="text-xsmall font-normal text-muted-foreground">{emptyText}</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {musicians.map((m, i) => (
            <li key={`${m.name}-${i}`} className="flex items-center gap-2 text-small">
              <span className="min-w-0 flex-1 truncate text-foreground">{m.name}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{m.instrument}</span>
              {!readOnly && (
                <Button
                  variant="ghost" size="icon-sm"
                  aria-label={`Remove ${m.name}`}
                  onClick={() => onChange(musicians.filter((_, j) => j !== i))}
                >
                  <X />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {/* Two fields and a button do not fit one row at 375: the fields came
          out 96px wide ("Instrum") beside a 138px Add. On a phone the fields
          share a row and Add takes the next. */}
      {!readOnly && (
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Input
            aria-label="Musician's name" placeholder="Name"
            value={name} onChange={e => setName(e.target.value)} onKeyDown={addOnEnter}
          />
          <Input
            aria-label="Instrument" placeholder="Instrument"
            value={instrument} onChange={e => setInstrument(e.target.value)} onKeyDown={addOnEnter}
          />
          <Button variant="secondary" size="lg" className="col-span-2 sm:shrink-0" onClick={add} disabled={!name.trim() || !instrument.trim()}>
            <Plus /> Add
          </Button>
        </div>
      )}
    </div>
  )
}
