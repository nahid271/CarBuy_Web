export const memberRoles = {
 buyer: ["Buyer", "ক্রেতা"], private: ["Private seller", "ব্যক্তিগত বিক্রেতা"],
 reconditioned: ["Reconditioned dealer", "রিকন্ডিশন্ড গাড়ির ডিলার"],
 used: ["Used car dealer", "ব্যবহৃত গাড়ির ডিলার"], new: ["Brand new dealer", "নতুন গাড়ির ডিলার"],
} as const
export const memberships = {
 free: { label: ["Free member", "ফ্রি সদস্য"], fee: 0, days: 0, audience: "all", benefit: ["Save cars and private notes, export your profile, and prepare a showroom application.", "পছন্দের গাড়ি ও ব্যক্তিগত নোট রাখুন, প্রোফাইল ডাউনলোড করুন এবং শোরুমের আবেদন তৈরি করুন।"] },
 owner: { label: ["Seller Plus", "সেলার প্লাস"], fee: 500, days: 60, audience: "private", benefit: ["One 60-day private listing and one 7-day Top placement.", "৬০ দিনের একটি ব্যক্তিগত বিজ্ঞাপন ও ৭ দিনের একটি টপ প্লেসমেন্ট।"] },
 starter: { label: ["Showroom Starter", "শোরুম স্টার্টার"], fee: 1100, days: 30, audience: "dealer", benefit: ["Five 30-day vehicle listings. ৳220 per car when fully used.", "৩০ দিনের পাঁচটি গাড়ির বিজ্ঞাপন। সব ব্যবহার করলে প্রতি গাড়ি ৳২২০।"] },
 growth: { label: ["Showroom Growth", "শোরুম গ্রোথ"], fee: 4000, days: 30, audience: "dealer", benefit: ["Twenty 30-day vehicle listings. ৳200 per car when fully used.", "৩০ দিনের বিশটি গাড়ির বিজ্ঞাপন। সব ব্যবহার করলে প্রতি গাড়ি ৳২০০।"] },
} as const
export type MemberRole = keyof typeof memberRoles
export type Plan = keyof typeof memberships
export function isDealer(role: string) { return ["reconditioned", "used", "new"].includes(role) }
export function eligible(role: string, plan: string): plan is Plan {
 if (!Object.hasOwn(memberships, plan)) return false
 const audience = memberships[plan as Plan].audience
 return audience === "all" || audience === role || (audience === "dealer" && isDealer(role))
}
