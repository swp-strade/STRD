"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SetupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    tenantName: "",
    tenantSlug: "",
    ownerName: "",
    username: "",
    password: "",
    confirmPassword: "",
    businessType: "SUPERMARKET",
    setupKey: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) {
      setError("كلمتا المرور غير متطابقتين.");
      return;
    }
    if (form.password.length < 12) {
      setError("كلمة المرور يجب ألا تقل عن 12 حرفاً.");
      return;
    }
    if (form.setupKey.length < 32) {
      setError("أدخل مفتاح التهيئة الذي أُضيف في Cloudflare.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/setup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-platform-admin-secret": form.setupKey,
        },
        body: JSON.stringify({
          tenantName: form.tenantName,
          tenantSlug: form.tenantSlug.toLowerCase(),
          ownerName: form.ownerName,
          username: form.username,
          password: form.password,
          businessType: form.businessType,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.error === "INVALID_SETUP_KEY") throw new Error("مفتاح التهيئة غير صحيح.");
        if (result.error === "BOOTSTRAP_ALREADY_COMPLETED") throw new Error("تم إنشاء منشأة بالفعل. انتقل إلى تسجيل الدخول.");
        if (result.error === "INVALID_INPUT") throw new Error("راجع البيانات المدخلة؛ معرف المنشأة يجب أن يكون أحرفاً إنجليزية صغيرة أو أرقاماً أو شرطات.");
        throw new Error("تعذر إتمام التهيئة. راجع إعدادات قاعدة البيانات في Cloudflare.");
      }
      setSuccess(true);
      setForm((current) => ({ ...current, password: "", confirmPassword: "", setupKey: "" }));
      window.setTimeout(() => router.replace("/login"), 1800);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حدث خطأ غير متوقع.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#f3f6f8] flex items-center justify-center p-4 sm:p-8">
      <section className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-soft sm:p-9">
        <div className="mb-7">
          <div className="mb-2 text-sm font-semibold text-teal-700">SWP-STRADE · الإعداد الأولي</div>
          <h1 className="text-2xl font-bold text-[#152238]">تهيئة المنشأة وحساب المدير</h1>
          <p className="mt-2 leading-7 text-slate-500">هذه الصفحة لإنشاء أول منشأة ومدير نظام على قاعدة Neon. لا تستخدمها إذا كانت قاعدة البيانات تحتوي بالفعل على منشآت.</p>
        </div>

        {success ? (
          <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-800">
            تم إنشاء المنشأة وحساب المدير والمخزن الرئيسي بنجاح. سيتم تحويلك إلى صفحة تسجيل الدخول.
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">اسم المنشأة
                <input required maxLength={120} value={form.tenantName} onChange={(e) => update("tenantName", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal outline-none focus:border-teal-700" placeholder="شركة SWP التجريبية"/>
              </label>
              <label className="block text-sm font-semibold">معرّف المنشأة (بالإنجليزية)
                <input required minLength={3} maxLength={80} pattern="[a-z0-9][a-z0-9-]*" value={form.tenantSlug} onChange={(e) => update("tenantSlug", e.target.value.toLowerCase())} dir="ltr" className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-left font-normal outline-none focus:border-teal-700" placeholder="swp-company"/>
              </label>
              <label className="block text-sm font-semibold">اسم مدير النظام
                <input required maxLength={100} value={form.ownerName} onChange={(e) => update("ownerName", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal outline-none focus:border-teal-700"/>
              </label>
              <label className="block text-sm font-semibold">اسم المستخدم
                <input required minLength={3} maxLength={100} value={form.username} onChange={(e) => update("username", e.target.value)} dir="ltr" autoComplete="username" className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-left font-normal outline-none focus:border-teal-700"/>
              </label>
              <label className="block text-sm font-semibold">نوع النشاط
                <select value={form.businessType} onChange={(e) => update("businessType", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 font-normal">
                  <option value="SUPERMARKET">تجارة / سوبر ماركت</option>
                  <option value="RESTAURANT">مطعم</option>
                  <option value="CAFE">كافيه</option>
                  <option value="PHARMACY">صيدلية</option>
                </select>
              </label>
              <label className="block text-sm font-semibold">كلمة مرور المدير (12 حرفاً على الأقل)
                <input required minLength={12} maxLength={200} type="password" autoComplete="new-password" value={form.password} onChange={(e) => update("password", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal outline-none focus:border-teal-700"/>
              </label>
              <label className="block text-sm font-semibold">تأكيد كلمة المرور
                <input required minLength={12} maxLength={200} type="password" autoComplete="new-password" value={form.confirmPassword} onChange={(e) => update("confirmPassword", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal outline-none focus:border-teal-700"/>
              </label>
            </div>
            <label className="block text-sm font-semibold">مفتاح التهيئة السري من Cloudflare
              <input required minLength={32} type="password" autoComplete="off" value={form.setupKey} onChange={(e) => update("setupKey", e.target.value)} dir="ltr" className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-left font-normal outline-none focus:border-teal-700"/>
              <span className="mt-1 block text-xs font-normal text-slate-500">يُستخدم للتحقق فقط، ولا يُحفظ في قاعدة البيانات أو يعرض على الشاشة بعد الإرسال.</span>
            </label>
            {error && <div role="alert" className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
            <button disabled={busy} className="w-full rounded-xl bg-[#0f766e] p-3.5 font-bold text-white hover:bg-[#0b625c] disabled:opacity-60">{busy ? "جارٍ إنشاء المنشأة..." : "إنشاء المنشأة وحساب المدير"}</button>
          </form>
        )}
        <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-400">
          لا تشارك مفتاح التهيئة أو كلمة المرور مع أي شخص.
        </div>
      </section>
    </main>
  );
}
