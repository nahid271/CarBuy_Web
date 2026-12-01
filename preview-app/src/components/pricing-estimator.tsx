"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, CarFront, Check, Link2, Search, Store } from "lucide-react"
import { useLanguage } from "@/lib/language-client"
import {
  dealerPacks, extraDescriptions, extras, priceEstimate, priceHypothesesBdt as fees,
  productNames, readPlan, sharePlan, type PricePlan,
} from "@/lib/pricing"

const choiceIcons = { private: CarFront, dealer: Store, buyer: Search }
const control = "mt-2 w-full rounded-lg border bg-background px-3 py-2.5 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2"

function CreditInput({ label, value, onChange, lang, min, max }: {
  label: string; value: number; onChange: (quantity: number) => void; lang: string; min: number; max: number
}) {
  // Allow an empty field while editing and accept both Bengali and Latin digits.
  const visible = Number.isNaN(value) ? "" : value.toLocaleString(lang, { useGrouping: false })
  return <label className="block text-sm font-medium">{label}
    <input className={control} type="text" inputMode="numeric" value={visible} maxLength={5}
      aria-invalid={Number.isNaN(value) || value > max || value < min}
      onChange={e => {
        const raw = e.target.value.replace(/[০-৯]/g, digit => String("০১২৩৪৫৬৭৮৯".indexOf(digit)))
        if (/^\d*$/.test(raw)) onChange(raw === "" ? NaN : Number(raw))
      }} />
  </label>
}

export function PricingEstimator() {
  const language = useLanguage()
  const bn = language === "bn"
  const i = bn ? 1 : 0
  const locale = bn ? "bn-BD" : "en-IN"
  const n = (value: number) => value.toLocaleString(locale)
  const money = (value: number) => "৳" + n(value)
  const t = (en: string, bengali: string) => bn ? bengali : en
  const [plan, setPlan] = useState(() => readPlan(new URLSearchParams()))
  const [shared, setShared] = useState<null | { url: string; copied: boolean }>(null)

  useEffect(() => {
    const restore = () => {
      setPlan(readPlan(new URLSearchParams(window.location.search)))
      setShared(null)
    }
    const frame = window.requestAnimationFrame(restore)
    window.addEventListener("popstate", restore)
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener("popstate", restore) }
  }, [])

  function update(changes: Partial<PricePlan>) {
    setPlan(previous => ({ ...previous, ...changes }))
    setShared(null)
  }

  function setCars(value: number) {
    const addOns = { ...plan.addOns }
    for (const key of extras) addOns[key] = Math.min(value, addOns[key])
    update({ cars: value, addOns })
  }

  async function copyEstimate() {
    const url = new URL(window.location.href)
    url.search = sharePlan(plan, language).toString()
    url.hash = ""
    const link = url.toString()
    try {
      await navigator.clipboard.writeText(link)
      setShared({ url: link, copied: true })
    } catch {
      setShared({ url: link, copied: false })
    }
  }

  const valid = plan.audience !== "dealer" || (Number.isInteger(plan.stock) && plan.stock >= 1 &&
    plan.stock <= 1000 && Number.isInteger(plan.balance) && plan.balance >= 0 && plan.balance <= 6000)
  const quote = valid ? priceEstimate(plan) : null
  const sharedCurrent = shared && new URL(shared.url).searchParams.toString() === sharePlan(plan, language).toString()
  const labels = {
    private: t("Private seller", "ব্যক্তিগত বিক্রেতা"),
    dealer: t("Dealer", "ডিলার"),
    buyer: t("Buyer", "ক্রেতা"),
  }
  const paths = {
    private: ["/post-ad", t("Start a car ad", "গাড়ির বিজ্ঞাপন দিন")],
    dealer: [`/account?role=reconditioned&lang=${language}`, t("Open showroom account", "শোরুম অ্যাকাউন্ট খুলুন")],
    buyer: ["/cars", t("Browse cars", "গাড়ি দেখুন")],
  }
  const choicePrices = {
    private: money(fees.private_listing),
    dealer: money(fees.dealer_200 / 200),
    buyer: money(0),
  }
  const choiceTerms = {
    private: t("per car · 60 days", "প্রতি গাড়ি · ৬০ দিন"),
    dealer: t("per credit in a 200-pack", "২০০টির প্যাকে প্রতি ক্রেডিট"),
    buyer: t("to browse and contact sellers", "গাড়ি দেখা ও যোগাযোগ"),
  }

  return <section aria-label={t("Estimate marketplace fees", "মার্কেটপ্লেস ফি হিসাব করুন")} className="mt-8">
    <fieldset><legend className="mb-3 text-sm font-semibold">{t("Choose your role", "আপনার ভূমিকা বেছে নিন")}</legend>
      <div className="grid gap-2 sm:grid-cols-3 sm:gap-4">{(["private", "dealer", "buyer"] as const).map(role => {
        const Icon = choiceIcons[role]
        const active = role === plan.audience
        return <label key={role} className={`relative flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-colors has-focus-visible:ring-2 sm:block sm:p-5 ${active ? "border-foreground bg-muted/70" : "bg-card hover:border-foreground/45"}`}>
          <input type="radio" name="pricing-role" value={role} checked={active} onChange={() => update({ audience: role })} className="sr-only" />
          <span className="flex items-center gap-2 text-sm font-semibold"><Icon size={17} aria-hidden />{labels[role]}</span>
          <span className="flex flex-wrap items-baseline justify-end gap-x-1.5 text-right sm:mt-4 sm:justify-start sm:text-left">
            <strong className="text-xl font-semibold tracking-tight sm:text-2xl">{choicePrices[role]}</strong>
            <span className="text-xs text-muted-foreground">{choiceTerms[role]}</span>
          </span>
          {active && <Check className="absolute right-4 top-4 hidden sm:block" size={15} aria-hidden />}
        </label>
      })}</div>
    </fieldset>

    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="min-w-0 rounded-2xl border bg-card p-5 sm:p-7">
        {plan.audience === "private" && <>
          <h2 className="text-2xl font-semibold tracking-tight">{t("Plan your listings", "বিজ্ঞাপনের খরচ হিসাব করুন")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("One publication per car. A private owner can have up to three active ads.", "প্রতি গাড়ির জন্য একটি বিজ্ঞাপন। ব্যক্তিগত বিক্রেতা একসঙ্গে সর্বোচ্চ তিনটি বিজ্ঞাপন চালাতে পারবেন।")}</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <label className="text-sm font-medium">{t("Cars to list", "গাড়ির সংখ্যা")}
              <select value={plan.cars} onChange={e => setCars(Number(e.target.value))} className={control}>
                {[1,2,3].map(v => <option value={v} key={v}>{n(v)}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium">{t("Listing period", "বিজ্ঞাপনের মেয়াদ")}
              <select value={Number(plan.renew)} onChange={e => update({ renew: e.target.value === "1" })} className={control}>
                <option value={0}>{t("60 days", "৬০ দিন")}</option><option value={1}>{t("120 days · one renewal", "১২০ দিন · একবার নবায়ন")}</option>
              </select>
            </label>
          </div>
          <h3 className="mt-7 font-semibold">{t("Optional services", "ঐচ্ছিক সেবা")}</h3>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">{t("Choose how many cars receive each service once. Paid placements carry a label.", "প্রতিটি সেবা একবার করে কতটি গাড়িতে নেবেন বেছে নিন। অর্থের বিনিময়ে প্রচার চিহ্নিত থাকবে।")}</p>
          <div className="mt-3 divide-y border-y">{extras.map(key =>
            <label key={key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3.5">
              <span><span className="text-sm font-semibold">{productNames[key][i]}</span>
                <span className="ml-2 whitespace-nowrap text-sm tabular-nums text-muted-foreground">{money(fees[key])}</span>
                <span className="mt-1 block max-w-md text-xs leading-5 text-muted-foreground">{extraDescriptions[key][i]}</span>
              </span>
              <select aria-label={productNames[key][i]} value={plan.addOns[key]} className="rounded-lg border bg-background px-2 py-2 text-sm"
                onChange={e => update({ addOns: { ...plan.addOns, [key]: Number(e.target.value) } })}>
                {Array.from({length: plan.cars + 1}, (_, count) =>
                  <option key={count} value={count}>{count === 0 ? t("None", "নেব না") : t(n(count) + (count === 1 ? " car" : " cars"), n(count) + "টি গাড়ি")}</option>)}
              </select>
            </label>)}</div>
        </>}
        {plan.audience === "dealer" && <>
          <h2 className="text-2xl font-semibold tracking-tight">{t("Plan showroom stock", "শোরুমের স্টকের খরচ")}</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{t("One credit keeps one car live for 30 days. Used, reconditioned and brand new dealers use the same rates.", "একটি ক্রেডিটে একটি গাড়ির বিজ্ঞাপন ৩০ দিন চলে। ব্যবহৃত, রিকন্ডিশন্ড ও নতুন গাড়ির ডিলারদের জন্য একই হার।")}</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <CreditInput label={t("Cars in stock", "স্টকে গাড়ি")} min={1} max={1000} value={plan.stock} onChange={stock => update({stock})} lang={locale} />
            <label className="text-sm font-medium">{t("30-day terms", "৩০ দিনের মেয়াদ")}
              <select value={plan.terms} onChange={e => update({ terms: Number(e.target.value) })} className={control}>
                {[1,2,3,4,5,6].map(v => <option key={v} value={v}>{n(v)}</option>)}
              </select></label>
            <CreditInput label={t("Credits you hold", "হাতে থাকা ক্রেডিট")} value={plan.balance} min={0} max={6000} onChange={balance => update({balance})} lang={locale} />
          </div>
          {!valid && <p role="alert" className="mt-3 text-sm">{t("Enter 1–1,000 cars and 0–6,000 available credits.", "১–১,০০০টি গাড়ি ও ০–৬,০০০টি ক্রেডিট লিখুন।")}</p>}
          <table className="mt-6 w-full text-left text-sm tabular-nums"><caption className="mb-3 text-left font-semibold">{t("Available packs", "ক্রেডিট প্যাক")}</caption>
            <thead className="text-xs text-muted-foreground"><tr>
              {[t("Credits", "ক্রেডিট"),t("Pack price", "প্যাকের দাম"),t("Per credit", "প্রতি ক্রেডিট")].map(h => <th className="pb-2 font-medium last:text-right" key={h}>{h}</th>)}
            </tr></thead>
            <tbody>{dealerPacks.map(p => <tr className="border-t" key={p.id}><th scope="row" className="py-3 font-medium">{n(p.credits)}</th>
              <td>{money(fees[p.product])}</td><td className="text-right">{money(fees[p.product]/p.credits)}</td></tr>)}</tbody>
          </table>
          <p className="mt-5 rounded-xl bg-muted p-4 text-sm leading-6">{t("Founding showroom? Include any credits already granted in your balance. The pilot proposes free credits for the first three months, with the allocation agreed at onboarding.", "শুরুর ডিলার হিসেবে বরাদ্দ পাওয়া ক্রেডিট হাতে থাকা ক্রেডিটের ঘরে দিন। প্রথম তিন মাস বিনামূল্যে ক্রেডিট দেওয়ার প্রস্তাব রয়েছে। নিবন্ধনের সময় বরাদ্দ নিশ্চিত হবে।")}</p>
        </>}
        {plan.audience === "buyer" && <>
          <h2 className="text-2xl font-semibold tracking-tight">{t("Buyer services", "ক্রেতার সেবা")}</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{t("Browse cars, save a shortlist and contact sellers for free. When considering a Japanese import, you can budget for a manual auction-sheet check.", "বিনামূল্যে গাড়ি খুঁজুন, পছন্দের তালিকায় রাখুন এবং বিক্রেতার সঙ্গে যোগাযোগ করুন। জাপান থেকে আমদানি করা গাড়ির জন্য চাইলে অকশন শিট যাচাইয়ের খরচ যোগ করুন।")}</p>
          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border p-4">
            <input type="checkbox" checked={plan.buyerSheet} onChange={e => update({buyerSheet: e.target.checked})} className="mt-1 size-4 accent-foreground" />
            <span className="flex-1"><strong className="text-sm">{productNames.auction_sheet[i]}</strong>
              <span className="mt-1 block text-xs leading-5 text-muted-foreground">{t("One chassis. Includes recorded grade, mileage and auction date when found.", "একটি চ্যাসিস। শিট পাওয়া গেলে নথিভুক্ত গ্রেড, মাইলেজ ও নিলামের তারিখ জানানো হবে।")}</span>
            </span><strong className="text-sm">{money(fees.auction_sheet)}</strong>
          </label>
          <Link href="/auction-sheets" className="mt-4 inline-block text-sm underline underline-offset-4">{t("How auction sheets work", "অকশন শিট সম্পর্কে জানুন")}</Link>
        </>}
      </div>
      <aside className="min-w-0 overflow-hidden rounded-2xl border border-stone-300 bg-[#f1f0e8] text-[#22251d] lg:sticky lg:top-20">
        <div className="p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-widest text-[#495740]">{t("YOUR ESTIMATE", "আপনার হিসাব")}</p>
          <div aria-live="polite" aria-atomic="true">
            <h2 className="mt-3 text-5xl font-semibold tracking-tight tabular-nums">{quote ? money(quote.total) : "—"}</h2>
            <p className="mt-1 text-sm text-[#53574b]">{t("Proposed subtotal before applicable VAT", "প্রযোজ্য ভ্যাটের আগে প্রস্তাবিত মোট")}</p>
            {quote && <div className="mt-6 space-y-3 border-y border-dashed border-[#b4b8a9] py-4">
              {plan.audience === "buyer" && <div className="flex justify-between gap-3 text-sm"><span>{t("Browse and contact sellers", "গাড়ি দেখা ও যোগাযোগ")}</span><span>{money(0)}</span></div>}
              {quote.lines.map(line => <div key={line.product} className="flex justify-between gap-3 text-sm">
                <span>{productNames[line.product][i]} × {n(line.quantity)}</span>
                <strong className="whitespace-nowrap font-medium tabular-nums">{money(fees[line.product] * line.quantity)}</strong>
              </div>)}
              {quote.credits && <div className="text-xs leading-5 text-[#53574b]">
                <p>{t("Lowest pack cost for this stock and period.", "এই স্টক ও মেয়াদের জন্য সর্বনিম্ন প্যাক খরচ।")}</p>
                <p>{t("Credits needed", "ক্রেডিট লাগবে")} {n(plan.stock * plan.terms)} · {t("To buy", "কিনবেন")} {n(quote.credits.bought)} · {t("Left over", "অবশিষ্ট")} {n(quote.credits.left)}</p>
              </div>}
              {plan.audience === "private" && plan.renew && <p className="text-xs text-[#53574b]">{t("Includes a second listing fee at renewal. Extras apply once.", "নবায়নের সময় আরেক দফা বিজ্ঞাপনের ফি ধরা হয়েছে। ঐচ্ছিক সেবা একবারের জন্য।")}</p>}
            </div>}
          </div>
          <p className="mt-4 text-xs leading-5 text-[#53574b]">{t("No payment is collected in this preview.", "এই প্রিভিউতে কোনো টাকা নেওয়া হয় না।")}</p>
          <Link href={paths[plan.audience][0]} className="mt-5 flex w-full items-center justify-between rounded-xl bg-[#25291f] px-4 py-3 text-sm font-semibold text-white hover:bg-black">
            {paths[plan.audience][1]}<ArrowRight size={16} aria-hidden />
          </Link>
          <button type="button" disabled={!quote} onClick={copyEstimate} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-medium hover:bg-black/5 disabled:opacity-45">
            <Link2 size={15} aria-hidden />{sharedCurrent && shared?.copied ? t("Estimate link copied", "হিসাবের লিংক কপি হয়েছে") : t("Share this estimate", "এই হিসাব শেয়ার করুন")}
          </button>
          {sharedCurrent && shared && <label className="mt-2 block text-xs">{t("Shareable link", "শেয়ার করার লিংক")}
            <input readOnly value={shared.url} onFocus={e => e.target.select()} className="mt-1 w-full rounded-md border border-stone-400 bg-transparent p-2" />
          </label>}
        </div>
      </aside>
    </div>
  </section>
}
