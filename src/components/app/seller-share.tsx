/*
 * SellerShare — the line under every field where an artist sets a price.
 *
 * The artist gets the amount they type; the buyer pays the service fee on top
 * (`buyerPrice` in lib/cart has the reason). The shop shows the price WITH the
 * fee, so without this line an artist who typed 32 would find 34.00 on their
 * own product and take it for a mistake.
 */

import { CURRENCIES, buyerPrice, formatMoney } from "@/lib/cart"
import { FormDescription } from "@/components/ui/form"

export function SellerShare({ price, currency = "USD" }: { price: string; currency?: string }) {
  const amount = parseFloat(price.replace(/[^\d.]/g, "")) || 0
  const money = CURRENCIES[currency] ?? { ...CURRENCIES.USD, code: currency, symbol: `${currency} ` }
  const fmt = (n: number) => formatMoney(n, money)

  return (
    <FormDescription>
      {amount === 0
        ? "Set what you get per sale, before tax. Buyers pay the service fee on top."
        : `You get ${fmt(amount)} before tax. Buyers pay ${fmt(buyerPrice(amount, money.rate))}, service fee included.`}
    </FormDescription>
  )
}
