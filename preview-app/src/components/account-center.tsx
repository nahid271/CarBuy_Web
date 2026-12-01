"use client"

import Link from "next/link"
import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import { Bookmark, Building2, Check, KeyRound, ShieldCheck, UserRound } from "lucide-react"
import { useLanguage, setLanguage } from "@/lib/language-client"
import { eligible, isDealer, memberRoles, memberships, type MemberRole, type Plan } from "../../../shared/membership"
import { districts } from "../../../shared/districts"

type Business = Record<string,string> & { revision: number }
interface Member {
 id:string; published:boolean; staff:{id:string;name:string;role:string}[]; workspaces:{owner:string;name:string;hours:string;role:string;about:string}[]
 name:string; handle:string|null; phone:string|null; email:string|null; google:boolean; district:string; role:MemberRole; lang:"en"|"bn"
 alerts:boolean; created:number; requestedPlan:Plan; business:Business|null; saved:{listing:string;note:string}[]
}
interface PublicProfile {name:string;district:string;created:number;phoneVerified:boolean;showroom:null|{name:string;category:MemberRole;about:string;hours:string;address:string;brands:string}}
type Server = { user:Member|null; google:boolean; sms:boolean }
const box="rounded-2xl border bg-card p-5 sm:p-7"
const field="mt-1.5 block w-full min-w-0 rounded-lg border bg-background px-3 py-2.5 text-base text-foreground"
const button="inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background disabled:opacity-50"
const secondary="inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
const api="/api/account/"
const remote=process.env.NEXT_PUBLIC_ACCOUNT_URL || "https://carbuy-member-accounts.sure-tuna-4930.chatgpt.site/account"
function Input({label,id,value="",required=false,type="text",max=200,auto}: {label:string;id:string;value?:string;required?:boolean;type?:string;max?:number;auto?:string}) {
 return <label className="block text-sm font-medium">{label}<input name={id} className={field} type={type} defaultValue={value} required={required} maxLength={max} autoComplete={auto} /></label>
}
function data(e:FormEvent<HTMLFormElement>) { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string> }
function Section({title,children}:{title:string;children:ReactNode}) {return <section className={box}><h2 className="mb-5 text-xl font-semibold">{title}</h2>{children}</section>}
const textErrors: Record<string,[string,string]> = {
 recovery_failed:["The recovery details did not match.","পুনরুদ্ধারের তথ্য মেলেনি।"],
 invalid_handle:["Use 4–32 characters for the username. Start with a Latin letter. Digits, dot, dash and underscore are allowed.","ইংরেজি অক্ষর দিয়ে শুরু করে ৪–৩২ অক্ষরের ইউজারনেম দিন। সংখ্যা, ডট, ড্যাশ ও আন্ডারস্কোর ব্যবহার করা যায়।"],
 invalid_password:["Use a password between 12 and 128 characters.","১২ থেকে ১২৮ অক্ষরের পাসওয়ার্ড দিন।"],
 handle_taken:["That username is taken. Choose another.","এই ইউজারনেম ব্যবহৃত হচ্ছে। অন্যটি নিন।"],
 login_failed:["The username or password did not match.","ইউজারনেম বা পাসওয়ার্ড মেলেনি।"],
 invalid_phone:["Enter a Bangladesh mobile beginning with 01 or +8801.","০১ বা +৮৮০১ দিয়ে শুরু হওয়া বাংলাদেশি মোবাইল নম্বর দিন।"],
 invalid_code:["Check the six-digit SMS code and try again.","এসএমএসের ছয় সংখ্যার কোড মিলিয়ে আবার দিন।"],
 sms_failed:["The SMS provider could not complete this request. Check the number or code.","এসএমএস অনুরোধ সফল হয়নি। নম্বর বা কোড পরীক্ষা করুন।"],
 expired_code:["Request a new code and use the same browser.","একই ব্রাউজারে নতুন কোড নিন।"],
 recent_login:["Sign out, sign in again and retry this account change within 10 minutes.","সাইন আউট করে আবার লগইন করুন এবং ১০ মিনিটের মধ্যে পরিবর্তনটি করুন।"],
 verify_mobile:["Verify your own Bangladesh mobile before submitting a showroom for review. You can save a draft now.","আবেদন পাঠানোর আগে নিজের বাংলাদেশি মোবাইল যাচাই করুন। এখন খসড়া রাখতে পারেন।"],
 missing_business:["Complete your member name, showroom address, district, phone, logo, hours and all three legal fields.","নাম, শোরুমের ঠিকানা, জেলা, ফোন, লোগো, সময়সূচি ও তিনটি আইনি তথ্য পূরণ করুন।"],
 invalid_tin:["Enter the 12-digit TIN.","১২ সংখ্যার টিআইএন দিন।"],invalid_nid:["Enter a 10-, 13- or 17-digit owner NID.","মালিকের ১০, ১৩ বা ১৭ সংখ্যার এনআইডি দিন।"],
 identity_in_use:["This identity is already linked to another account.","এই পরিচয় অন্য অ্যাকাউন্টে যুক্ত আছে।"],
 stale_draft:["Another edit was saved. Reload and review the latest showroom draft.","আরেকটি সম্পাদনা সংরক্ষিত হয়েছে। পেজ রিলোড করে সর্বশেষ খসড়া দেখুন।"],
 try_later:["Too many requests. Please try again later.","অনুরোধের সীমা শেষ। কিছুক্ষণ পর চেষ্টা করুন।"],
 profile_unavailable:["This public profile is unavailable.","এই প্রোফাইলটি প্রকাশিত নেই।"],invalid_invite:["This invitation expired or belongs to a different verified mobile.","আমন্ত্রণের মেয়াদ শেষ বা এটি অন্য যাচাইকৃত মোবাইলের জন্য।"],role_denied:["This action requires an authorised showroom role.","এই কাজের জন্য শোরুমের অনুমোদিত ভূমিকা প্রয়োজন।"],
 invalid_fields:["Check the required fields, district and contact details.","আবশ্যিক তথ্য, জেলা ও যোগাযোগের তথ্য মিলিয়ে নিন।"],
 google_failed:["Google sign-in was cancelled or expired. Start a new sign-in.","Google লগইন বাতিল হয়েছে বা মেয়াদ শেষ। আবার শুরু করুন।"],
 invalid_listing:["Open a vehicle detail page to save that car.","গাড়ি সংরক্ষণ করতে তার বিস্তারিত পৃষ্ঠা খুলুন।"],
}

export function AccountCenter() {
 const lang=useLanguage(), bn=lang==="bn", i=bn?1:0
 const t=(en:string,bengali:string)=>bn?bengali:en
 const [server,setServer]=useState<Server|null>(null),[offline,setOffline]=useState(false)
 const [invite,setInvite]=useState(""),[publicView,setPublicView]=useState<PublicProfile|null>(null)
 const [recovery,setRecovery]=useState(""),[destination,setDestination]=useState(remote)
 const [mode,setMode]=useState<"login"|"register"|"phone"|"recover">("login"),[smsSent,setSmsSent]=useState(false)
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[err,setErr]=useState("")
 const [listing,setListing]=useState(""),[audience,setAudience]=useState<MemberRole>("buyer")
 const u=server?.user
 async function refresh() {
  const response=await fetch(api+"me",{cache:"no-store",credentials:"same-origin"})
  if (!response.ok) throw Error("service_error")
  const next=await response.json() as Server
  setServer(next); setOffline(false)
  return next
 }
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search)
  async function start() {
   if(remote){const target=new URL(remote);for(const key of ["save","role","lang","mode"])if(params.has(key))target.searchParams.set(key,params.get(key)!);setDestination(target.toString())}
   if (params.get("mode")==="register") setMode("register")
   if (params.get("auth")==="failed") setErr("google_failed")
   if (params.get("save")) setListing((params.get("save")||"").slice(0,80))
   const role=params.get("role");if(role && Object.hasOwn(memberRoles,role))setAudience(role as MemberRole)
   if (location.hostname.endsWith(".github.io")) {setOffline(true);return}
   if(params.has("member")){
    try {const r=await fetch(api+"public/"+encodeURIComponent(params.get("member")||""),{cache:"no-store"});if(!r.ok)throw Error();setPublicView(await r.json());return}catch{setErr("profile_unavailable")}
   }
   try {const next=await refresh(); if(next.user && !params.has("lang"))setLanguage(next.user.lang)} catch {setOffline(true)}
  }
  void start()
 },[])
 async function run(path:string,values:object={},success="saved") {
  if(busy)return
  setBusy(true);setErr("");setNotice("")
  try {
   const headers = new Headers({ "Content-Type": "application/json" })
   if (server?.user) headers.set("X-CarBuy-Member", server.user.id)
   const response=await fetch(api+path,{method:"POST",credentials:"same-origin",headers,body:JSON.stringify(values)})
   const result=await response.json()
   if(!response.ok)throw Error(result.error || "service_error")
   if(result.invite)setInvite(result.invite);else if(path==="logout"||path==="delete")setInvite("")
   if(result.recovery)setRecovery(result.recovery);else if(path==="logout"||path==="delete")setRecovery("")
   if(path==="google"){window.location.assign(result.url);return}
   if(path==="export"){
    const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:"application/json"}))
    const a=document.createElement("a");a.href=url;a.download="carbuy-account.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
   }
   if(path==="logout"||path==="delete")setMode("login")
   if(path==="sms")setSmsSent(true)
   else {if(path==="sms-check" || path==="logout")setSmsSent(false);const next=await refresh()
    if (next.user && (path==="login" || path==="profile" || path==="sms-check"))setLanguage(next.user.lang)}
   setNotice(success)
  }catch(error){setErr(error instanceof Error?error.message:"service_error")}finally{setBusy(false)}
 }
 const feedback=err ? (textErrors[err]?.[i] || t("The request could not be completed. Check your connection and try again.","অনুরোধ সম্পন্ন হয়নি। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।")) :
  notice==="code"?t("Code sent. It expires in ten minutes.","কোড পাঠানো হয়েছে। ১০ মিনিটের মধ্যে দিন।"):notice==="plan"?t("Membership selection saved.","সদস্যতার পছন্দ সংরক্ষিত।"):notice?t("Done. Your account is up to date.","সম্পন্ন। অ্যাকাউন্ট হালনাগাদ হয়েছে।"):""
 const district=(value:string,required=true)=><label className="block text-sm font-medium">{t("District","জেলা")}<select className={field} name="district" defaultValue={value} required={required}><option value="">{t("Choose a district","জেলা বেছে নিন")}</option>{districts.map(d=><option key={d}>{d}</option>)}</select></label>
 const roleSelect=(value:MemberRole,name:string)=><label className="block text-sm font-medium">{t("Account type","অ্যাকাউন্টের ধরন")}<select className={field} defaultValue={value} name={name}>{Object.entries(memberRoles).map(([key,label])=><option key={key} value={key}>{label[i]}</option>)}</select></label>
 const phoneForm=<form className="grid gap-3" onSubmit={e=>void run(smsSent?"sms-check":"sms",data(e),smsSent?"saved":"code")}>
  {smsSent?<Input label={t("Six-digit SMS code","ছয় সংখ্যার এসএমএস কোড")} id="code" required max={6} auto="one-time-code"/>:<Input id="phone" label={t("Bangladesh mobile (+880)","বাংলাদেশি মোবাইল (+৮৮০)")} type="tel" required auto="tel"/>}
  <div className="flex gap-3"><button className={button} disabled={busy||!server?.sms}>{smsSent?t("Confirm code","কোড নিশ্চিত করুন"):t("Send SMS code","এসএমএস কোড নিন")}</button>
  {smsSent&&<button type="button" className={secondary} onClick={()=>setSmsSent(false)}>{t("New code","নতুন কোড")}</button>}</div>
  {!server?.sms&&<small>{t("SMS delivery awaits provider activation.","এসএমএস সেবা চালুর অপেক্ষায়।")}</small>}
 </form>
 const googleButton=<div><button disabled={busy||!server?.google} className={secondary+" w-full"} onClick={() => void run("google", {
   intent: u ? "link" : mode === "register" ? "signup" : "signin",
   role: u?.role ?? audience,
   lang,
  })}><span aria-hidden className="font-bold">G</span>{u?t("Link Google account","Google অ্যাকাউন্ট যুক্ত করুন"):t("Continue with Google","Google দিয়ে চালিয়ে যান")}</button>
 {!server?.google&&<small className="mt-2 block text-muted-foreground">{t("Google sign-in awaits the site's OAuth credentials.","সাইটের OAuth সংযোগ সম্পন্ন হলে Google লগইন চালু হবে।")}</small>}</div>

 if(publicView)return <main lang={lang} className="mx-auto w-full max-w-3xl flex-1 px-5 py-12" translate="no"><p className="text-sm text-muted-foreground">{t("Public seller profile","বিক্রেতার প্রকাশিত প্রোফাইল")}</p><h1 className="my-3 text-4xl font-semibold">{publicView.name}</h1><p>{publicView.district} · {t("Member since","সদস্য হয়েছেন")} {new Date(publicView.created*1000).toLocaleDateString(lang)}</p>{publicView.phoneVerified&&<p className="my-3 flex gap-2"><ShieldCheck/>{t("Mobile verified","মোবাইল যাচাইকৃত")}</p>}
 {publicView.showroom&&<section className={box+" mt-5"}><h2 className="text-2xl font-semibold">{publicView.showroom.name}</h2><p>{t("Verified showroom","যাচাইকৃত শোরুম")} · {memberRoles[publicView.showroom.category][i]}</p>{[publicView.showroom.about,publicView.showroom.address,publicView.showroom.hours,publicView.showroom.brands].map((v,j)=><p key={j} className="mt-2">{v}</p>)}</section>}<Link href="/cars" className={secondary+" mt-6"}>{t("Browse cars","গাড়ি দেখুন")}</Link></main>
 return <main lang={lang} translate="no" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 sm:py-12">
  <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b pb-7">
   <div><p className="mb-2 flex items-center gap-2 text-sm text-muted-foreground"><UserRound size={16}/>CarBuy / {t("Membership","সদস্যতা")}</p>
   <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{u?u.name||t("My account","আমার অ্যাকাউন্ট"):t("Your CarBuy account","আপনার কারবাই অ্যাকাউন্ট")}</h1>
   <p className="mt-3 text-muted-foreground">{u?t("Manage your profile, saved cars and membership.","প্রোফাইল, পছন্দের গাড়ি ও সদস্যতা পরিচালনা করুন।"):t("Buy privately, sell your car or register a showroom in Bangladesh.","গাড়ি কিনুন, নিজের গাড়ি বিক্রি করুন বা বাংলাদেশে শোরুম নিবন্ধন করুন।")}</p></div>
   {u&&<button disabled={busy} className={secondary} onClick={()=>void run("logout")}>{t("Sign out","সাইন আউট")}</button>}
  </div>
  {feedback&&<p role={err?"alert":"status"} className="sticky top-16 z-20 mb-5 rounded-xl border bg-background p-4 text-sm font-semibold shadow">{feedback}</p>}
  {!u&&<div className="grid items-start gap-5 md:grid-cols-[1.1fr_1fr]">
   <Section title={t("Member sign-in","সদস্য লগইন")}>
    {offline?<div className="space-y-4"><p>{t("Open your CarBuy account to continue.", "এগোতে আপনার কারবাই অ্যাকাউন্ট খুলুন।")}</p>
     <a href={destination} className={button}>{t("Go to sign-in","লগইন করুন")}</a></div>:
    !server?<p role="status">{t("Connecting…","সংযোগ হচ্ছে…")}</p>:<>
     <div className="mb-5 flex flex-wrap gap-2">{(["phone","login","register"] as const).map((m,index)=><button className={mode===m?button:secondary} aria-pressed={mode===m} key={m} onClick={()=>{setMode(m);setErr("");setNotice("")}}>{[t("Mobile code","মোবাইল কোড"),t("Password","পাসওয়ার্ড"),t("Create account","অ্যাকাউন্ট খুলুন")][index]}</button>)}</div>
     {mode==="phone"?phoneForm:<form key={mode} className="grid gap-4" onSubmit={e=>void run(mode,data(e))}>
      {mode==="register"&&<label className="block text-sm font-medium">
       {t("Account type", "অ্যাকাউন্টের ধরন")}
       <select className={field} name="role" value={audience} onChange={e=>setAudience(e.target.value as MemberRole)}>
        {Object.entries(memberRoles).map(([key,label])=><option key={key} value={key}>{label[i]}</option>)}
       </select>
      </label>}
      {mode==="register"&&<Input id="name" label={t("Display name","প্রদর্শিত নাম")} required max={80} auto="nickname"/>}
      <Input id="handle" label={t("Username (4–32 Latin characters)","ইউজারনেম (৪–৩২ লাতিন অক্ষর)")} required max={32} auto="username"/>
      {mode==="recover"&&<Input id="recovery" auto="off" type="password" required max={43} label={t("One-time recovery key","একবার ব্যবহারযোগ্য পুনরুদ্ধার চাবি")}/>}
      <Input id="password" label={(mode==="recover"?t("New password","নতুন পাসওয়ার্ড"):t("Password","পাসওয়ার্ড"))+(mode!=="login"?t(" · at least 12 characters"," · অন্তত ১২ অক্ষর"):"")} required max={128} type="password" auto={mode!=="login"?"new-password":"current-password"}/>
      <button className={button} disabled={busy}>{mode==="recover"?t("Reset password","পাসওয়ার্ড পুনরায় সেট করুন"):mode==="register"?t("Create free account","বিনামূল্যে অ্যাকাউন্ট খুলুন"):t("Sign in","লগইন করুন")}</button>
     </form>}
     <div className="mt-5 border-t pt-5">{googleButton}</div>
     <button className="mt-4 text-sm underline" onClick={()=>{setMode("recover");setErr("")}}>{t("Use a recovery key","পুনরুদ্ধার চাবি ব্যবহার করুন")}</button>
     <p className="mt-4 text-xs leading-5 text-muted-foreground">{t("Forgot your password? Sign in with a previously linked mobile or Google account, then set a new password in Security.","পাসওয়ার্ড ভুলে গেলে আগে যুক্ত করা মোবাইল বা Google দিয়ে লগইন করে নিরাপত্তা বিভাগে নতুন পাসওয়ার্ড দিন।")}</p>
    </>}
   </Section><div className="rounded-2xl bg-[#e9ede2] p-6 text-[#20271e] sm:p-8"><ShieldCheck size={26}/><h2 className="mt-4 text-2xl font-semibold">{t("One account for buying and selling","কেনা ও বিক্রির জন্য একটি অ্যাকাউন্ট")}</h2>
    {[t("Keep a shortlist with personal notes across devices.","বিভিন্ন ডিভাইসে পছন্দের গাড়ি ও নিজস্ব নোট রাখুন।"),t("Prepare your showroom profile and save it before applying.","আবেদনের আগে শোরুম প্রোফাইল তৈরি ও সংরক্ষণ করুন।"),t("Your mobile and legal documents stay private. A dealer badge requires review.","মোবাইল ও আইনি তথ্য ব্যক্তিগত থাকে। ডিলার ব্যাজের জন্য যাচাই প্রয়োজন।")].map(item=><p className="mt-4 flex items-start gap-3 text-sm leading-6" key={item}><Check size={16} className="mt-1 shrink-0"/>{item}</p>)}</div>
  </div>}
  {u&&recovery&&<section className={box+" mb-5"}><h2 className="font-semibold">{t("Keep your one-time recovery key","একবার ব্যবহারযোগ্য পুনরুদ্ধার চাবি রাখুন")}</h2><p className="my-2 text-sm">{t("Save this key in your password manager. It can recover your username account without SMS.","পাসওয়ার্ড ম্যানেজারে চাবিটি রাখুন। এসএমএস ছাড়াও ইউজারনেম অ্যাকাউন্ট ফিরে পাবেন।")}</p><code className="break-all select-all">{recovery}</code><button className={secondary+" ml-2"} onClick={()=>setRecovery("")}>{t("I saved it","সংরক্ষণ করেছি")}</button></section>}
  {u&&<div className="grid items-start gap-5 lg:grid-cols-2">
   <Section title={t("Member profile","সদস্য প্রোফাইল")}><form key={u.created} className="grid gap-4" onSubmit={e=>{const b=data(e);void run("profile",{...b,alerts:b.alerts==="on",published:b.published==="on"})}}>
    <Input id="name" value={u.name} required max={80} label={t("Display name","প্রদর্শিত নাম")}/>{district(u.district)}
    {roleSelect(u.role==="buyer"&&audience!=="buyer"?audience:u.role,"role")}
    <label className="text-sm">{t("Account language","অ্যাকাউন্টের ভাষা")}<select name="lang" defaultValue={u.lang} className={field}><option value="en">English</option><option value="bn">বাংলা</option></select></label>
    <label className="text-sm"><input type="checkbox" name="alerts" defaultChecked={u.alerts}/> {t("Receive marketplace updates when delivery is available","সেবা চালু হলে মার্কেটপ্লেস আপডেট নেব")}</label>
    <label className="text-sm"><input type="checkbox" name="published" defaultChecked={u.published}/> {t("Publish my name, district, member-since date and earned badges","আমার নাম, জেলা, সদস্য হওয়ার তারিখ ও অর্জিত ব্যাজ প্রকাশ করুন")}</label>
    {u.published&&<a href={"?member="+u.id} className="text-sm underline">{t("Open my shareable profile","শেয়ারযোগ্য প্রোফাইল দেখুন")}</a>}
    <button disabled={busy} className={button}>{t("Save profile","প্রোফাইল সংরক্ষণ")}</button></form></Section>
   <Section title={t("Security and recovery","নিরাপত্তা ও পুনরুদ্ধার")}><div className="grid gap-4 text-sm">
    <p><KeyRound className="mr-2 inline" size={16}/>{u.phone||t("Mobile unverified","মোবাইল যাচাই হয়নি")} · {u.google?t("Google linked","Google যুক্ত"):t("Google unlinked","Google যুক্ত নেই")}</p>
    {u.email&&<p>{t("Google-verified email","Google-যাচাইকৃত ইমেইল")} · {u.email}</p>}
    <details><summary className="cursor-pointer font-semibold">{t("Verify or change mobile","মোবাইল যাচাই বা পরিবর্তন")}</summary><div className="mt-4">{phoneForm}</div></details>
    {!u.google&&googleButton}
    <details><summary className="cursor-pointer font-semibold">{t("Set a password","পাসওয়ার্ড নির্ধারণ")}</summary><form className="mt-3 grid gap-3" onSubmit={e=>{const f=e.currentTarget;void run("password",data(e)).then(()=>f.reset())}}>
     {!u.handle&&<Input id="handle" required label={t("Username","ইউজারনেম")} max={32}/>}<Input id="password" required type="password" auto="new-password" max={128} label={t("New password · 12 or more characters","নতুন পাসওয়ার্ড · অন্তত ১২ অক্ষর")}/><button className={secondary} disabled={busy}>{t("Update password","পাসওয়ার্ড বদলান")}</button></form></details>
    {u.handle&&<button className={secondary} disabled={busy} onClick={()=>void run("recovery")}>{t("Replace recovery key","নতুন পুনরুদ্ধার চাবি নিন")}</button>}
    <button className={secondary} disabled={busy} onClick={()=>void run("export")}>{t("Download my account data","আমার তথ্য ডাউনলোড")}</button>
    <details><summary className="cursor-pointer">{t("Delete account","অ্যাকাউন্ট মুছুন")}</summary><form className="mt-3 space-y-3" onSubmit={e=>{e.preventDefault();void run("delete",{confirm:true})}}>
     <label className="block"><input type="checkbox" required/> {t("I understand access stops immediately and my data is purged after 30 days.","আমি বুঝেছি এখনই প্রবেশাধিকার বন্ধ হবে এবং ৩০ দিন পর তথ্য মুছে যাবে।")}</label><button className={secondary} disabled={busy}>{t("Confirm deletion","মুছে ফেলা নিশ্চিত করুন")}</button></form></details>
   </div></Section>
  </div>}
  {u && isDealer(u.role)&&<BusinessForm key={u.role} user={u} busy={busy} send={run} district={district} bn={bn}/>}
  {u&&<details className={box+" mt-5"}><summary className="cursor-pointer font-semibold">{t("Showroom team access","শোরুম টিমের প্রবেশাধিকার")}</summary><div className="mt-4 grid gap-4 text-sm">
   {u.business?.status==="verified"&&<><form className="grid gap-3 sm:grid-cols-3" onSubmit={e=>void run("team-invite",data(e))}><Input id="phone" type="tel" required label={t("Staff mobile","কর্মীর মোবাইল")}/><label>{t("Role","ভূমিকা")}<select name="role" className={field}><option value="sales">{t("Sales","বিক্রয়কর্মী")}</option><option value="manager">{t("Manager","ব্যবস্থাপক")}</option></select></label><button disabled={busy} className={secondary}>{t("Create invitation","আমন্ত্রণ তৈরি")}</button></form>
   {invite&&<p className="break-all">{t("Give this one-day code to the invited staff member","আমন্ত্রিত কর্মীকে এক দিন মেয়াদি কোড দিন")} · <code>{invite}</code></p>}
   {u.staff.map(m=><div key={m.id}>{m.name} · {m.role==="manager"?t("Manager","ব্যবস্থাপক"):t("Sales","বিক্রয়কর্মী")} <button disabled={busy} className={secondary} onClick={()=>void run("team-remove",{member:m.id})}>{t("Remove access","প্রবেশাধিকার সরান")}</button></div>)}</>}
   <form className="flex flex-wrap items-end gap-3" onSubmit={e=>void run("team-accept",data(e))}><Input id="invite" required label={t("Staff invitation code","কর্মীর আমন্ত্রণ কোড")} max={43}/><button disabled={busy} className={secondary}>{t("Join showroom","শোরুমে যোগ দিন")}</button></form>
   {u.workspaces.map(w=><div key={w.owner} className="rounded-xl border p-4"><p className="font-semibold">{w.name} · {w.role==="manager"?t("Manager","ব্যবস্থাপক"):t("Sales","বিক্রয়কর্মী")}</p><p>{w.hours}</p><p>{w.about}</p>{w.role==="manager"&&<form className="mt-3 grid gap-2" onSubmit={e=>void run("team-hours",{...data(e),owner:w.owner})}><Input id="hours" label={t("Showroom opening hours","শোরুম খোলার সময়")} required value={w.hours} max={120}/><button disabled={busy} className={secondary}>{t("Update hours","সময় বদলান")}</button></form>}</div>)}
  </div></details>}
  <section className="mt-9" id="memberships"><h2 className="text-2xl font-semibold">{t("Membership plans","সদস্যতার পরিকল্পনা")}</h2>
   <p className="mt-2 text-sm text-muted-foreground">{t("Free membership starts immediately. Paid pilot plans can be requested. Billing begins only after a separate checkout becomes available.","বিনামূল্যের সদস্যতা সঙ্গে সঙ্গে চালু হয়। পরীক্ষামূলক পেইড প্ল্যানের অনুরোধ রাখা যায়। পৃথক চেকআউট চালু হলে মূল্য পরিশোধ করা যাবে।")}</p>
   {!u&&<label className="mt-4 block max-w-xs text-sm">{t("Compare plans for","পরিকল্পনা তুলনা করুন")}<select value={audience} className={field} onChange={e=>setAudience(e.target.value as MemberRole)}>{Object.entries(memberRoles).map(([k,label])=><option key={k} value={k}>{label[i]}</option>)}</select></label>}
   <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{(Object.entries(memberships) as [Plan,typeof memberships[Plan]][]).filter(([key])=>eligible(u?.role||audience,key)).map(([key,p])=><article key={key} className={box}>
    <h3 className="font-semibold">{p.label[i]}</h3><p className="mt-2 text-3xl font-semibold">৳{p.fee.toLocaleString(bn?"bn-BD":"en-IN")} <span className="text-xs font-normal text-muted-foreground">{p.days?(p.days.toLocaleString(bn?"bn-BD":"en-IN")+t(" days"," দিন")):t("forever","আজীবন")}</span></p><p className="my-4 text-sm leading-6">{p.benefit[i]}</p>
    {u&&<button className={secondary} disabled={busy||u.requestedPlan===key} onClick={()=>void run("membership",{plan:key},"plan")}>{key==="free"?(u.requestedPlan==="free"?t("Active membership","চালু সদস্যতা"):t("Keep free only","শুধু ফ্রি রাখুন")):u.requestedPlan===key?t("Upgrade requested","অনুরোধ সংরক্ষিত"):t("Request plan","অনুরোধ করুন")}</button>}
   </article>)}</div><Link className="mt-4 inline-block text-sm underline" href="/pricing">{t("See listing fees and dealer credit packs","বিজ্ঞাপনের ফি ও ডিলার ক্রেডিট প্যাক দেখুন")}</Link>
  </section>
  {u&&<section className={box+" mt-6"}><h2 className="flex gap-2 text-xl font-semibold"><Bookmark/>{t("My saved cars","আমার পছন্দের গাড়ি")}</h2>
   {listing&&<form key={listing} className="my-4 grid gap-3" onSubmit={e=>void run("saved",{...data(e),listing})}><p>{listing}</p><Input id="note" max={500} label={t("Private note","ব্যক্তিগত নোট")} value={u.saved.find(s=>s.listing===listing)?.note}/><button disabled={busy} className={secondary}>{t("Save car and note","গাড়ি ও নোট রাখুন")}</button></form>}
   <ul className="divide-y">{u.saved.map(s=><li key={s.listing} className="flex flex-wrap items-center gap-3 py-3 text-sm"><Link className="underline" href={"/cars/"+s.listing}>{s.listing}</Link><span className="break-all">{s.note}</span><button className={secondary} onClick={()=>setListing(s.listing)}>{t("Edit note","নোট বদলান")}</button><button disabled={busy} className={secondary} onClick={()=>void run("saved",{listing:s.listing,remove:true})}>{t("Remove","সরান")}</button></li>)}</ul><Link href="/cars" className="mt-3 inline-block text-sm underline">{t("Browse cars to add to your shortlist","পছন্দের তালিকায় রাখতে গাড়ি দেখুন")}</Link>
  </section>}
 </main>
}

function BusinessForm({user,busy,send,district,bn}:{user:Member;busy:boolean;send:(path:string,values:object)=>Promise<void>;district:(v:string,required?:boolean)=>ReactNode;bn:boolean}) {
 const t=(en:string,b:string)=>bn?b:en
 const b=user.business, status=b?.status||"draft"
 const fields=[
  ["name","Showroom name","শোরুমের নাম",120],["area","Area","এলাকা",80],["address","Street address","শোরুমের ঠিকানা",240],
  ["phone","Business mobile","ব্যবসায়িক মোবাইল",32],["whatsapp","WhatsApp","হোয়াটসঅ্যাপ",32],["hours","Opening hours","খোলার সময়",120],
  ["brands","Brands carried","ব্র্যান্ডসমূহ",240],["specialty",user.role==="new"?"Distributor or franchise":user.role==="used"?"Trade-in and inspection services":"Import sources and auction houses",user.role==="new"?"পরিবেশক বা ফ্র্যাঞ্চাইজি":user.role==="used"?"ট্রেড-ইন ও পরিদর্শন সেবা":"আমদানির উৎস ও অকশন হাউস",240],
  ["logo","Showroom logo URL (HTTPS)","শোরুম লোগোর লিংক (HTTPS)",500],["map","Map URL (HTTPS)","মানচিত্রের লিংক (HTTPS)",500],
  ["barvida","BARVIDA member number, if held","বারভিডা সদস্য নম্বর, থাকলে",64],
 ] as const
 return <section className={box+" mt-5"}><h2 className="flex items-center gap-2 text-xl font-semibold"><Building2 size={20}/>{t("Showroom application","শোরুমের আবেদন")}</h2>
 <p className="my-3 text-sm text-muted-foreground">{t("Status","অবস্থা")} · {({draft:t("Draft","খসড়া"),pending:t("Awaiting review","যাচাইয়ের অপেক্ষায়"),verified:t("Verified","যাচাইকৃত"),rejected:t("Returned","ফেরত")})[status]} · {t("Save your work at any time. Submission requires a verified mobile and a visit or video review before approval.","যেকোনো সময় খসড়া রাখুন। আবেদনে যাচাইকৃত মোবাইল লাগে এবং অনুমোদনের আগে সরেজমিনে বা ভিডিওতে যাচাই হয়।")}</p>
 <form className="grid gap-4 sm:grid-cols-2" key={b?.revision||0} onSubmit={e=>{const submitter=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;void send("business",{...data(e),revision:b?.revision||0,submit:submitter.value==="review"})}}>
 {fields.map(([id,en,bengali,max])=><Input key={id} id={id} label={t(en,bengali)} max={max} required={id==="name"} value={b?.[id]||""}/>)}{district(b?.district||user.district,false)}
 <label className="sm:col-span-2 text-sm">{t("About the showroom","শোরুম সম্পর্কে")}<textarea name="about" className={field} rows={3} maxLength={1200} defaultValue={b?.about||""}/></label>
 <p className="sm:col-span-2 text-sm">{t("Private verification details are encrypted. Leave previously saved identifiers blank to retain them.","ব্যক্তিগত যাচাইয়ের তথ্য এনক্রিপ্ট করা হয়। আগের তথ্য রাখতে ঘরগুলো খালি রাখুন।")}</p>
 {([["licence","Trade licence number","ট্রেড লাইসেন্স নম্বর"],["tin","12-digit TIN","১২ সংখ্যার টিআইএন"],["nid","Owner NID","মালিকের এনআইডি"]] as const).map(([id,en,bengali])=><Input key={id} id={id} label={t(en,bengali)} type="password" auto="off" max={64}/>)}
 <div className="flex flex-wrap items-center gap-3 sm:col-span-2"><button value="draft" disabled={busy} className={secondary}>{t("Save private draft","ব্যক্তিগত খসড়া রাখুন")}</button><button value="review" disabled={busy} className={button}>{t("Submit for verification","যাচাইয়ের জন্য পাঠান")}</button></div>
 </form></section>
}
