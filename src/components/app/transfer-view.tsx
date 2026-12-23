"use client"

import { useState } from "react"
import { ArrowDownToLine, Send } from "lucide-react"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { FormItem, FormLabel, FormControl } from "@/components/ui/form"
import { Button } from "@/components/ui/button"

// ─── TransferView ─────────────────────────────────────────────────────────────

export function TransferView() {
  const [amount, setAmount] = useState("")
  const BALANCE = 2380.00

  return (
    <div className="flex flex-col items-center pt-8 pb-40 px-page">
      <div className="flex flex-col gap-6 w-full max-w-[490px]">

        {/* ── Card ──────────────────────────────────────────────────────── */}
        <div className="bg-background border border-border rounded-xl p-6 flex flex-col gap-10">

          {/* ── Segmented control ─────────────────────────────────────── */}
          <Tabs defaultValue="withdraw" className="w-full">
            <TabsList variant="default" size="lg" className="w-full">
              <TabsTrigger value="withdraw">
                <ArrowDownToLine className="size-4" />
                Withdraw
              </TabsTrigger>
              <TabsTrigger value="transfer">
                <Send className="size-4" />
                Transfer
              </TabsTrigger>
            </TabsList>

            {/* ── Withdraw fields ──────────────────────────────────────── */}
            <TabsContent value="withdraw" className="mt-10 flex flex-col gap-10">
              <div className="flex flex-col gap-6">
                {/* Amount */}
                <FormItem className="gap-2">
                  <FormLabel>How much?</FormLabel>
                  <div className="flex flex-col gap-2">
                    <FormControl><Input
                      startText="US$"
                      placeholder="00.00"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    /></FormControl>
                    <p className="text-xsmall text-muted-foreground">
                      You have US$&nbsp;{BALANCE.toFixed(2)} in your balance
                    </p>
                  </div>
                  <Button size="lg"
                    variant="secondary"
                    className="w-full"
                    onClick={() => setAmount(BALANCE.toFixed(2))}
                  >
                    Withdraw all your balance
                  </Button>
                </FormItem>

                {/* Connected account */}
                <FormItem className="gap-2">
        <FormLabel>Connected Account</FormLabel>
        <FormControl><Input
                      readOnly
                      value="Jane's Main Account  - Chase Saving (..8643)"
                    /></FormControl>
      </FormItem>

                {/* Note */}
                <Textarea
                  placeholder="Note to self (optional)"
                  rows={4}
                />
              </div>
            </TabsContent>

            {/* ── Transfer fields ──────────────────────────────────────── */}
            <TabsContent value="transfer" className="mt-10 flex flex-col gap-10">
              <div className="flex flex-col gap-6">
                <FormItem className="gap-2">
                  <FormLabel>How much?</FormLabel>
                  <div className="flex flex-col gap-2">
                    <FormControl><Input startText="US$" placeholder="00.00" /></FormControl>
                    <p className="text-xsmall text-muted-foreground">
                      You have US$&nbsp;{BALANCE.toFixed(2)} in your balance
                    </p>
                  </div>
                </FormItem>
                <FormItem className="gap-2">
        <FormLabel>Recipient</FormLabel>
        <FormControl><Input placeholder="Name or account" /></FormControl>
      </FormItem>
                <Textarea placeholder="Note (optional)" rows={4} />
              </div>
            </TabsContent>
          </Tabs>

          {/* ── Total row ─────────────────────────────────────────────── */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between pt-3 text-small">
              <span className="text-foreground">Total Transfer</span>
              <span className="font-medium text-foreground">
                US$&nbsp;{amount ? parseFloat(amount || "0").toFixed(2) : "00.00"}
              </span>
            </div>
          </div>
        </div>

        {/* ── Actions ───────────────────────────────────────────────────── */}
        <div className="flex gap-6 justify-end">
          <Button variant="outline" size="lg">Cancel</Button>
          <Button size="lg">Confirm Withdraw</Button>
        </div>
      </div>
    </div>
  )
}
