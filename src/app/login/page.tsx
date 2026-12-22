"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LockKeyhole, Building2, UserRound, ShieldCheck } from "lucide-react";
export default function Login() {
 const [company,setCompany]=useState(""); const [username,setUsername]=useState(""); const [password,setPassword]=useState("");
 const [showPassword,setShowPassword]=useState(false); const [error,setError]=useState(""); const [busy,setBusy]=useState(false); const router=useRouter();
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");try{const r=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({company:company.trim(),username:username.trim(),password})});const d=await r.json();if(!r.ok)throw new Error(d.error==="INVALID_CREDENTIALS"?"رمز الشركة أو اسم المستخدم أو كلمة المرور غير صحيحة":"تعذر تسجيل الدخول حالياً، حاول مرة أخرى");router.replace("/");router.refresh();}catch(x){setError(x instanceof Error?x.message:"حدث خطأ غير متوقع");}finally{setBusy(false);}}
 return <main className="min-h-screen grid lg:grid-cols-[1.05fr_.95fr] bg-[#f3f6f8]">
  <section className="hidden lg:flex relative overflow-hidden bg-[#10243a] text-white flex-col justify-between p-12">
   <div className="absolute -top-32 -left-28 w-96 h-96 rounded-full border border-white/10"/><div className="absolute -bottom-40 -right-20 w-[34rem] h-[34rem] rounded-full border border-white/10"/>
   <div className="relative flex items-center gap-4"><div className="w-14 h-14 rounded-2xl bg-[#0f766e] grid place-items-center text-2xl font-black tracking-tight">SWP</div><div><div className="text-2xl font-bold tracking-wide">SWP-STRADE</div><div className="text-sm text-slate-300">SMART TRADE MANAGEMENT</div></div></div>
   <div className="relative max-w-xl"><div className="text-teal-300 text-sm font-semibold mb-4">منصة واحدة لإدارة أعمالك</div><h1 className="text-4xl font-bold leading-[1.5]">إدارة أذكى.<br/>تشغيل أسرع.<br/>رؤية أوضح.</h1><p className="text-slate-300 text-lg leading-8 mt-5">حل متكامل لإدارة المبيعات والمخزون والمشتريات والحسابات، مصمم ليتناسب مع طبيعة نشاطك.</p><div className="flex flex-wrap gap-2 mt-8">{["الصيدليات","المطاعم","الكافيهات","السوبر ماركت"].map(x=><span key={x} className="border border-white/15 bg-white/5 rounded-full px-4 py-2 text-sm">{x}</span>)}</div></div>
   <div className="relative flex items-center gap-2 text-slate-400 text-xs"><ShieldCheck size={16}/> بيئة عمل محمية مع فصل بيانات كل شركة</div>
  </section>
  <section className="flex items-center justify-center p-4 sm:p-8">
   <form onSubmit={submit} className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-soft p-6 sm:p-9">
    <div className="lg:hidden flex items-center gap-3 mb-8"><div className="w-12 h-12 rounded-xl bg-[#10243a] text-white grid place-items-center font-black">SWP</div><div><b className="text-xl">SWP-STRADE</b><p className="text-xs text-slate-500">SMART TRADE MANAGEMENT</p></div></div>
    <div className="mb-7"><div className="text-[#0f766e] text-sm font-semibold mb-2">مرحباً بعودتك</div><h2 className="text-2xl font-bold text-[#152238]">تسجيل الدخول</h2><p className="text-slate-500 mt-2">أدخل بيانات حساب شركتك للمتابعة.</p></div>
    <label className="block text-sm font-semibold mb-2">رمز الشركة</label><div className="relative mb-4"><Building2 size={18} className="absolute right-3 top-3.5 text-slate-400"/><input required value={company} onChange={e=>setCompany(e.target.value)} className="w-full border border-slate-200 rounded-xl pr-10 pl-3 py-3 outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-teal-50" placeholder="أدخل رمز الشركة" autoComplete="organization"/></div>
    <label className="block text-sm font-semibold mb-2">اسم المستخدم</label><div className="relative mb-4"><UserRound size={18} className="absolute right-3 top-3.5 text-slate-400"/><input required value={username} onChange={e=>setUsername(e.target.value)} className="w-full border border-slate-200 rounded-xl pr-10 pl-3 py-3 outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-teal-50" placeholder="اسم المستخدم" autoComplete="username"/></div>
    <label className="block text-sm font-semibold mb-2">كلمة المرور</label><div className="relative mb-5"><LockKeyhole size={18} className="absolute right-3 top-3.5 text-slate-400"/><input required type={showPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} className="w-full border border-slate-200 rounded-xl pr-10 pl-11 py-3 outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-teal-50" placeholder="أدخل كلمة المرور" autoComplete="current-password"/><button type="button" onClick={()=>setShowPassword(v=>!v)} className="absolute left-3 top-3 text-slate-400 hover:text-slate-700" aria-label={showPassword?"إخفاء كلمة المرور":"إظهار كلمة المرور"}>{showPassword?<EyeOff size={19}/>:<Eye size={19}/>}</button></div>
    {error&&<div role="alert" className="mb-4 rounded-lg bg-red-50 border border-red-100 text-red-700 px-3 py-2 text-sm">{error}</div>}
    <button disabled={busy} className="w-full bg-[#0f766e] hover:bg-[#0b625c] text-white rounded-xl p-3.5 font-bold transition disabled:opacity-60">{busy?"جارٍ التحقق من البيانات...":"دخول إلى النظام"}</button>
    <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-400"><ShieldCheck size={15}/> تسجيل دخول آمن · بيانات شركتك مستقلة</div>
   </form>
  </section>
 </main>;
}
