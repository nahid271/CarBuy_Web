"use client"

import { useEffect } from "react"
import { hostedAccount } from "@/lib/hosted-account"

export function HostedAccountRedirect() {
  useEffect(() => {
    const target = new URL(hostedAccount)
    target.search = window.location.search
    target.hash = window.location.hash
    window.location.replace(target.href)
  }, [])

  return <main className="mx-auto max-w-2xl flex-1 px-6 py-20 text-center">
    <h1 className="text-3xl font-semibold">Opening your CarBuy account</h1>
    <p className="mt-4 text-muted-foreground">Your sign-in and business details are handled on our secure account host.</p>
    <a className="mt-6 inline-block rounded-full border px-6 py-3" href={hostedAccount}>Continue to account</a>
  </main>
}
