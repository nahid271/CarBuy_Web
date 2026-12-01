import { SiteHeader } from "@/components/home/site-header"
import { SiteFooter } from "@/components/home/site-footer"
import { AccountCenter } from "@/components/account-center"

export const metadata = { title: "Member account & showrooms | CarBuy", description: "Sign in, save cars, register a Bangladesh showroom and choose a membership." }
export default function MemberPage() {
 return <><SiteHeader /><AccountCenter /><SiteFooter /></>
}
