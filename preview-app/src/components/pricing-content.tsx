"use client"

import Link from "next/link"
import { hostedAccount } from "@/lib/hosted-account"
import Image from "next/image"
import { ArrowUpRight, Plus } from "lucide-react"
import { PricingEstimator } from "@/components/pricing-estimator"
import { useLanguage } from "@/lib/language-client"
import { priceQuestions } from "@/lib/pricing"
import { unsplash } from "@/lib/mock-listings"

export function PricingContent() {
  const language = useLanguage()
  const bn = language === "bn"
  const i = bn ? 1 : 0
  return <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 sm:px-8 lg:px-12" lang={language} translate="no">
    <nav aria-label={bn ? "পৃষ্ঠার অবস্থান" : "Breadcrumb"} className="flex gap-2 py-5 text-xs text-muted-foreground">
      <Link href="/" className="hover:underline">CarBuy</Link><span aria-hidden>/</span>
      <span aria-current="page">{bn ? "মূল্যতালিকা" : "Pricing"}</span>
    </nav>
    <header className="relative isolate overflow-hidden rounded-3xl bg-neutral-950 text-white">
      <Image src={unsplash("photo-1706117948438-826d8018505a")} alt="" fill sizes="(max-width: 640px) 100vw, 1050px"
        className="-z-20 object-cover object-[50%_58%] sm:ml-[24%] sm:!w-[76%]" />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-neutral-950 via-neutral-950/85 to-neutral-950/25" />
      <div className="max-w-xl px-6 py-10 sm:px-10 sm:py-14">
        <p className="mb-3 text-xs font-semibold tracking-widest text-lime-200">{bn ? "বাংলাদেশ · প্রস্তাবিত ফি" : "BANGLADESH · PROPOSED FEES"}</p>
        <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-6xl">{bn ? "মার্কেটপ্লেসের মূল্যতালিকা" : "Marketplace pricing"}</h1>
        <p className="mt-4 max-w-md text-pretty leading-relaxed text-neutral-200">{bn
          ? "একটি গাড়ির বিজ্ঞাপন, শোরুমের স্টক বা অকশন শিট যাচাইয়ের খরচ হিসাব করুন।"
          : "Work out the cost of listing a car, stocking your showroom or checking an auction sheet."}</p>
      </div>
    </header>
    <PricingEstimator />
    <Link href={hostedAccount+"#memberships"} className="mt-6 inline-flex rounded-full border px-5 py-3 text-sm font-semibold">{bn ? "বিনামূল্যে সদস্যতা ও শোরুম প্ল্যান দেখুন" : "Compare free membership and showroom plans"}</Link>
    <div className="mt-14 grid gap-8 border-t pt-10 md:grid-cols-[1fr_2fr]">
      <div><h2 className="text-2xl font-semibold tracking-tight">{bn ? "ফি ও ফেরতের নিয়ম" : "Fees and refunds"}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{bn ? "প্রস্তাবিত সেবার শর্তাবলি" : "Terms for the proposed services"}</p></div>
      <div className="divide-y border-y">{priceQuestions.map(q => <details key={q.title[0]} className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
          {q.title[i]}<Plus size={16} aria-hidden className="shrink-0 transition-transform group-open:rotate-45" />
        </summary><p className="max-w-prose pb-4 text-sm leading-6 text-muted-foreground">{q.answer[i]}</p>
      </details>)}</div>
    </div>
    <details className="mt-9 rounded-2xl border bg-card px-5 sm:px-7">
      <summary className="cursor-pointer py-5 font-semibold">{bn ? "বাংলাদেশের বাজারে প্রকাশিত দামের তুলনা" : "Compare published prices in Bangladesh"}</summary>
      <div className="space-y-4 pb-6 text-sm leading-relaxed text-muted-foreground">
        <p>{bn ? "১ ডিসেম্বর ২০২৬-এ পর্যালোচিত। প্রতিষ্ঠানভেদে সেবার ধরন ও মেয়াদ ভিন্ন।" : "Reviewed 1 December 2026. Compare the service and duration alongside each price."}</p>
        <ul className="grid gap-4 sm:grid-cols-2">
          {[
            ["GarirBazar", "https://www.garirbazar.com/en/advertising", "Free standard ad. A premium boost costs ৳500 for 30 days.", "সাধারণ বিজ্ঞাপন বিনামূল্যে। ৩০ দিনের প্রিমিয়াম প্রচার ৳৫০০।"],
            ["Bikroy", "https://bikroy.com/faq/97", "With an active Boost package, Pro Sales starts at a ৳150 daily budget and ৳5 per-click bid.", "সক্রিয় বুস্ট প্যাকেজ থাকলে প্রো সেলসে দৈনিক বাজেট শুরু ৳১৫০ এবং প্রতি ক্লিকে দর শুরু ৳৫।"],
            ["Garinen", "https://garinen.com/sell", "Free submission includes a review before the car goes live.", "বিনামূল্যে জমা দেওয়া বিজ্ঞাপন প্রকাশের আগে পর্যালোচনা করা হয়।"],
            ["Drive 4ward", "https://drive4ward.com.bd/auction-sheet-verification-service-in-bangladesh", "Its example Japanese auction-sheet lookup is advertised at ৳790.", "জাপানি অকশন শিট খোঁজার নমুনা সেবার প্রকাশিত মূল্য ৳৭৯০।"],
          ].map(([name, url, en, bengali]) => <li key={name}>
            <a href={url} className="inline-flex items-center gap-1 font-semibold text-foreground underline underline-offset-4">{name}<ArrowUpRight size={13} aria-hidden /></a>
            <p className="mt-1">{bn ? bengali : en}</p>
          </li>)}
        </ul>
        <a className="inline-flex items-center gap-2 text-foreground underline underline-offset-4" href="https://github.com/nahid271/CarBuy_Web/blob/main/docs/bangladesh-pricing-research.md">
          {bn ? "সম্পূর্ণ গবেষণা ও উৎস (ইংরেজি)" : "Read the full research and sources"}<ArrowUpRight size={14} aria-hidden />
        </a>
      </div>
    </details>
  </main>
}
