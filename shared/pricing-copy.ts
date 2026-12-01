// Both storefronts render these labels in the selected language.
export const productNames = {
  private_listing: ['60-day listing', '৬০ দিনের বিজ্ঞাপন'],
  top_7d: ['Top placement', 'সার্চের শীর্ষে'],
  featured_7d: ['Featured placement', 'ফিচার্ড বিজ্ঞাপন'],
  urgent_7d: ['Urgent badge', 'জরুরি ব্যাজ'],
  auction_sheet: ['Auction-sheet check', 'অকশন শিট যাচাই'],
  dealer_10: ['10-credit pack', '১০ ক্রেডিটের প্যাক'],
  dealer_25: ['25-credit pack', '২৫ ক্রেডিটের প্যাক'],
  dealer_50: ['50-credit pack', '৫০ ক্রেডিটের প্যাক'],
  dealer_200: ['200-credit pack', '২০০ ক্রেডিটের প্যাক'],
} as const

export const extraDescriptions = {
  top_7d: ['Pin a car in search results for 7 days.', '৭ দিন সার্চ ফলাফলের শীর্ষে গাড়িটি দেখান।'],
  featured_7d: ['Highlight a car in search and on the homepage for 7 days.', '৭ দিন সার্চ ও হোমপেজে গাড়িটি বিশেষভাবে দেখান।'],
  urgent_7d: ['Add an urgent-sale label for 7 days.', '৭ দিনের জন্য দ্রুত বিক্রির ব্যাজ যোগ করুন।'],
  auction_sheet: ['One manual check of a Japanese auction record by chassis number.', 'চ্যাসিস নম্বর দিয়ে জাপানি নিলামের রেকর্ড একবার যাচাই।'],
} as const

export const priceQuestions = [
  { title: ['When does a private listing renew?', 'ব্যক্তিগত বিজ্ঞাপন কখন নবায়ন হয়?'],
    answer: ['The proposed fee covers one car for 60 days from publication. A further 60 days costs the listing fee again. Each optional boost covers its own seven-day run.', 'প্রস্তাবিত ফিতে প্রকাশের দিন থেকে একটি গাড়ির বিজ্ঞাপন ৬০ দিন চলবে। আরও ৬০ দিনের জন্য আবার বিজ্ঞাপনের ফি লাগবে। প্রতিটি ঐচ্ছিক প্রচার আলাদাভাবে ৭ দিন চলে।'] },
  { title: ['What happens if my ad is rejected?', 'বিজ্ঞাপন বাতিল হলে কী হবে?'],
    answer: ['Under the planned policy, a rejected private listing gets an automatic listing-fee refund. If a reviewer requests changes, the payment stays with the ad while you correct and resubmit it.', 'প্রস্তাবিত নিয়মে ব্যক্তিগত বিজ্ঞাপন বাতিল হলে বিজ্ঞাপনের ফি স্বয়ংক্রিয়ভাবে ফেরত পাবেন। সংশোধন চাওয়া হলে একই ফিতে বিজ্ঞাপন ঠিক করে আবার জমা দিতে পারবেন।'] },
  { title: ['Which dealers can use credits?', 'কোন ডিলাররা ক্রেডিট ব্যবহার করতে পারবেন?'],
    answer: ['Used, reconditioned and brand new showrooms use the same packs. Each publication or renewal uses one credit for 30 days. The founding-dealer pilot proposes free credits during the first three months. The allocation is confirmed at onboarding.', 'ব্যবহৃত, রিকন্ডিশন্ড ও নতুন গাড়ির শোরুম একই প্যাক ব্যবহার করবে। বিজ্ঞাপন প্রকাশ বা নবায়নে ৩০ দিনের জন্য একটি ক্রেডিট লাগে। শুরুর ডিলারদের প্রথম তিন মাস বিনামূল্যে ক্রেডিট দেওয়ার প্রস্তাব রয়েছে। বরাদ্দ নিবন্ধনের সময় নিশ্চিত হবে।'] },
  { title: ['What does an auction-sheet check cover?', 'অকশন শিট যাচাইয়ে কী পাব?'],
    answer: ['A buyer or seller can request a manual lookup. A matched record reports auction grade, recorded mileage and auction date. If the team cannot find the sheet, the planned service automatically refunds the check fee. A mechanical inspection is a separate service.', 'ক্রেতা বা বিক্রেতা চ্যাসিস নম্বর দিয়ে শিট খোঁজার অনুরোধ করতে পারবেন। মিল পাওয়া গেলে নিলামের গ্রেড, নথিভুক্ত মাইলেজ ও নিলামের তারিখ জানানো হবে। শিট না পেলে যাচাই ফি স্বয়ংক্রিয়ভাবে ফেরত দেওয়ার পরিকল্পনা রয়েছে। যান্ত্রিক পরিদর্শন আলাদা সেবা।'] },
  { title: ['How will payment, coupons and VAT work?', 'পেমেন্ট, কুপন ও ভ্যাট কীভাবে কাজ করবে?'],
    answer: ['This preview only calculates estimates. At launch, the planned web checkout supports bKash, Nagad, Rocket and cards. It will show eligible coupon discounts, applicable VAT and the final amount before payment. Receipts will be available in order history.', 'এই প্রিভিউতে শুধু খরচের হিসাব দেখা যায়। চালুর পর ওয়েব পেমেন্টে বিকাশ, নগদ, রকেট ও কার্ড রাখার পরিকল্পনা আছে। টাকা দেওয়ার আগে প্রযোজ্য কুপন ছাড়, ভ্যাট ও চূড়ান্ত মূল্য দেখা যাবে। অর্ডারের ইতিহাসে রসিদ থাকবে।'] },
] as const
